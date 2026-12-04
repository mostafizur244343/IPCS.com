namespace IPCS_Service.Interfaces
{
    /// <summary>
    /// Sends transactional email (currently only the forgot-password OTP).
    /// Uses the SendGrid HTTPS API when a SendGrid API key is configured
    /// ("SendGrid:ApiKey", env var SendGrid__ApiKey — required on Render's
    /// free tier, which blocks outbound SMTP on ports 25/465/587), otherwise
    /// SMTP ("Smtp" section, env vars Smtp__Host, Smtp__Port, Smtp__EnableSsl,
    /// Smtp__From, Smtp__User, Smtp__AppPassword). No credential is ever
    /// hard-coded or stored in the repository.
    /// </summary>
    public interface IEmailService
    {
        /// <summary>Sends a plain-text email. Throws if no email transport is configured.</summary>
        Task SendEmailAsync(string to, string subject, string body);
    }
}
