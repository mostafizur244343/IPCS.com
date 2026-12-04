namespace IPCS_Service.Interfaces
{
    /// <summary>
    /// Sends transactional email (currently only the forgot-password OTP).
    /// All SMTP settings come from the "Smtp" configuration section, which is
    /// fed by environment variables in production (Smtp__Host, Smtp__Port,
    /// Smtp__EnableSsl, Smtp__From, Smtp__User, Smtp__AppPassword).
    /// No credential is ever hard-coded or stored in the repository.
    /// </summary>
    public interface IEmailService
    {
        /// <summary>Sends a plain-text email. Throws if SMTP is not configured.</summary>
        Task SendEmailAsync(string to, string subject, string body);
    }
}
