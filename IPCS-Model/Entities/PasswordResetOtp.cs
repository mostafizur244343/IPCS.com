using System.ComponentModel.DataAnnotations;

namespace IPCS_Model.Entities
{
    /// <summary>
    /// One-time code for the forgot-password flow (email OTP).
    /// Only the SHA-256 hash of the 6-digit code is stored — the plain code
    /// is never persisted. A code is valid for 10 minutes and 5 attempts.
    /// After a successful verify, a short-lived reset token is issued; the
    /// reset-password endpoint only accepts that token, never the OTP itself.
    /// </summary>
    public class PasswordResetOtp
    {
        public int Id { get; set; }

        /// <summary>Normalized email (trimmed, lower-case) the code was sent to.</summary>
        [Required, MaxLength(256)]
        public string Email { get; set; } = string.Empty;

        /// <summary>SHA-256 hex hash of the 6-digit code. Never the plain code.</summary>
        [Required, MaxLength(128)]
        public string CodeHash { get; set; } = string.Empty;

        public DateTime ExpiresAtUtc { get; set; }

        /// <summary>Failed verify attempts. At 5 the code is invalidated.</summary>
        public int Attempts { get; set; }

        /// <summary>True once the code is used or invalidated.</summary>
        public bool IsUsed { get; set; }

        /// <summary>True once the code was verified correctly.</summary>
        public bool IsVerified { get; set; }

        /// <summary>Reset token issued after a successful verify (Guid, no dashes).</summary>
        [MaxLength(128)]
        public string? ResetToken { get; set; }

        public DateTime? ResetTokenExpiresAtUtc { get; set; }

        public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;
    }
}
