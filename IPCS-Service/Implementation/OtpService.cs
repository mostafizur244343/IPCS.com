using System.Security.Cryptography;
using System.Text;
using IPCS_Model.Entities;
using IPCS_Model.Identity;
using IPCS_Repo.Data;
using IPCS_Service.Interfaces;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;

namespace IPCS_Service.Implementation
{
    /// <summary>
    /// Forgot-password email OTP: 6-digit code, valid 10 minutes, 5 attempts.
    /// Only the SHA-256 hash of the code is stored. A successful verify
    /// issues a 15-minute reset token; reset-password accepts only that
    /// token, so the OTP code alone can never reset a password.
    /// </summary>
    public class OtpService : IOtpService
    {
        private static readonly TimeSpan OtpLifetime = TimeSpan.FromMinutes(10);
        private static readonly TimeSpan ResetTokenLifetime = TimeSpan.FromMinutes(15);
        private const int MaxAttempts = 5;
        private const int MaxRequestsPerHour = 3;
        private static readonly TimeSpan RequestCooldown = TimeSpan.FromSeconds(60);

        private readonly IPCSDBContext _db;
        private readonly UserManager<User> _userManager;
        private readonly IEmailService _emailService;
        private readonly ILogger<OtpService> _logger;

        public OtpService(IPCSDBContext db, UserManager<User> userManager, IEmailService emailService, ILogger<OtpService> logger)
        {
            _db = db;
            _userManager = userManager;
            _emailService = emailService;
            _logger = logger;
        }

        public async Task<bool> RequestPasswordResetOtpAsync(string email)
        {
            var normalizedEmail = NormalizeEmail(email);

            // No account (or deactivated): pretend success, send nothing.
            // This keeps the endpoint from revealing which emails exist.
            var user = await _userManager.FindByEmailAsync(normalizedEmail);
            if (user == null || !user.IsActive)
            {
                return false;
            }

            var now = DateTime.UtcNow;

            // Rate limit: at most 3 codes per hour per email.
            var recentCount = await _db.PasswordResetOtps
                .CountAsync(o => o.Email == normalizedEmail && o.CreatedAtUtc >= now.AddHours(-1));
            if (recentCount >= MaxRequestsPerHour)
            {
                throw new Exception("Too many reset requests. Please try again after an hour.");
            }

            // Cooldown: one code per minute per email.
            var latest = await _db.PasswordResetOtps
                .Where(o => o.Email == normalizedEmail)
                .OrderByDescending(o => o.CreatedAtUtc)
                .FirstOrDefaultAsync();
            if (latest != null && now - latest.CreatedAtUtc < RequestCooldown)
            {
                throw new Exception("A code was just sent. Please wait a minute before requesting another.");
            }

            // A fresh code invalidates any older unused codes for this email.
            var stale = await _db.PasswordResetOtps
                .Where(o => o.Email == normalizedEmail && !o.IsUsed)
                .ToListAsync();
            foreach (var old in stale)
            {
                old.IsUsed = true;
            }

            // 6-digit code, crypto-random. Only its hash is stored.
            var code = RandomNumberGenerator.GetInt32(100000, 1000000).ToString();
            var otp = new PasswordResetOtp
            {
                Email = normalizedEmail,
                CodeHash = HashCode(code),
                ExpiresAtUtc = now.Add(OtpLifetime),
                Attempts = 0,
                IsUsed = false,
                IsVerified = false,
                CreatedAtUtc = now,
            };
            _db.PasswordResetOtps.Add(otp);
            await _db.SaveChangesAsync();

            try
            {
                await _emailService.SendEmailAsync(
                    normalizedEmail,
                    "IPCS — Password reset code",
                    "Your IPCS password reset code is: " + code + "\n" +
                    "It is valid for 10 minutes. Do not share this code with anyone.\n\n" +
                    "আপনার IPCS পাসওয়ার্ড রিসেট কোড: " + code + "\n" +
                    "কোডটি ১০ মিনিটের জন্য বৈধ। কোডটি কারও সাথে শেয়ার করবেন না।");
            }
            catch (Exception ex)
            {
                // The code row stays, but the user never received it — remove it
                // so a later request is not blocked by the cooldown, and surface
                // a plain error (the controller still answers generically).
                _db.PasswordResetOtps.Remove(otp);
                await _db.SaveChangesAsync();
                _logger.LogError(ex, "Failed to send password reset OTP to {Email}", normalizedEmail);
                throw new Exception("We could not send the reset code right now. Please try again later.");
            }

            return true;
        }

        public async Task<string> VerifyOtpAsync(string email, string code)
        {
            var normalizedEmail = NormalizeEmail(email);
            var now = DateTime.UtcNow;

            var otp = await _db.PasswordResetOtps
                .Where(o => o.Email == normalizedEmail && !o.IsUsed && o.ExpiresAtUtc > now)
                .OrderByDescending(o => o.CreatedAtUtc)
                .FirstOrDefaultAsync();

            if (otp == null)
            {
                throw new Exception("Invalid or expired code. Please request a new one.");
            }

            if (otp.Attempts >= MaxAttempts)
            {
                otp.IsUsed = true;
                await _db.SaveChangesAsync();
                throw new Exception("Too many wrong attempts. Please request a new code.");
            }

            if (!MatchesHash(code, otp.CodeHash))
            {
                otp.Attempts++;
                if (otp.Attempts >= MaxAttempts)
                {
                    otp.IsUsed = true;
                }
                await _db.SaveChangesAsync();
                throw new Exception($"Incorrect code. You have {MaxAttempts - otp.Attempts} attempts left.");
            }

            otp.IsVerified = true;
            otp.ResetToken = Guid.NewGuid().ToString("N");
            otp.ResetTokenExpiresAtUtc = now.Add(ResetTokenLifetime);
            await _db.SaveChangesAsync();

            return otp.ResetToken!;
        }

        public async Task ResetPasswordAsync(string email, string resetToken, string newPassword)
        {
            var normalizedEmail = NormalizeEmail(email);
            var now = DateTime.UtcNow;

            var otp = await _db.PasswordResetOtps
                .Where(o => o.Email == normalizedEmail
                    && o.IsVerified && !o.IsUsed
                    && o.ResetToken == resetToken
                    && o.ResetTokenExpiresAtUtc != null
                    && o.ResetTokenExpiresAtUtc > now)
                .OrderByDescending(o => o.CreatedAtUtc)
                .FirstOrDefaultAsync();

            if (otp == null)
            {
                throw new Exception("Reset session expired or invalid. Please request a new code.");
            }

            var user = await _userManager.FindByEmailAsync(normalizedEmail);
            if (user == null)
            {
                throw new Exception("User not found.");
            }

            // Identity's own reset path: it validates the new password
            // (length, digit, upper/lower case) BEFORE changing anything,
            // so a rejected password never leaves the account password-less.
            var identityToken = await _userManager.GeneratePasswordResetTokenAsync(user);
            var resetResult = await _userManager.ResetPasswordAsync(user, identityToken, newPassword);
            if (!resetResult.Succeeded)
            {
                throw new Exception("Could not set new password: " +
                    string.Join("; ", resetResult.Errors.Select(e => e.Description)));
            }

            // A successful reset consumes the token, clears any lockout and
            // invalidates every other code for this email.
            otp.IsUsed = true;
            var others = await _db.PasswordResetOtps
                .Where(o => o.Email == normalizedEmail && !o.IsUsed && o.Id != otp.Id)
                .ToListAsync();
            foreach (var other in others)
            {
                other.IsUsed = true;
            }
            await _db.SaveChangesAsync();

            await _userManager.ResetAccessFailedCountAsync(user);
            await _userManager.SetLockoutEndDateAsync(user, null);
        }

        private static string NormalizeEmail(string email) => email.Trim().ToLowerInvariant();

        private static string HashCode(string code)
        {
            var bytes = SHA256.HashData(Encoding.UTF8.GetBytes(code));
            return Convert.ToHexString(bytes);
        }

        private static bool MatchesHash(string code, string hash)
        {
            var candidate = SHA256.HashData(Encoding.UTF8.GetBytes(code));
            var expected = Convert.FromHexString(hash);
            return CryptographicOperations.FixedTimeEquals(candidate, expected);
        }
    }
}
