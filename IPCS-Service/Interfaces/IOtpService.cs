namespace IPCS_Service.Interfaces
{
    /// <summary>
    /// Forgot-password email OTP flow:
    /// RequestOtpAsync -> (email with 6-digit code) -> VerifyOtpAsync
    /// -> reset token -> ResetPasswordAsync.
    /// RequestOtpAsync returns false (no exception) when the email has no
    /// account, so callers can answer with the same generic message either
    /// way and never reveal whether an account exists.
    /// </summary>
    public interface IOtpService
    {
        /// <summary>
        /// Creates a fresh OTP for the email and sends it.
        /// Returns false when no (active) account exists for the email.
        /// Throws when the request is rate-limited or email sending fails.
        /// </summary>
        Task<bool> RequestPasswordResetOtpAsync(string email);

        /// <summary>
        /// Verifies the 6-digit code. On success returns the reset token
        /// that reset-password requires. Throws on wrong/expired code or
        /// too many attempts.
        /// </summary>
        Task<string> VerifyOtpAsync(string email, string code);

        /// <summary>Sets a new password using a verified reset token.</summary>
        Task ResetPasswordAsync(string email, string resetToken, string newPassword);
    }
}
