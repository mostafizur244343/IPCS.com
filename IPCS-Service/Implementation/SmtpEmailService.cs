using System.Net;
using System.Net.Mail;
using IPCS_Service.Interfaces;
using Microsoft.Extensions.Configuration;

namespace IPCS_Service.Implementation
{
    /// <summary>
    /// SMTP email sender (Gmail: smtp.gmail.com:587, TLS).
    /// Reads everything from IConfiguration["Smtp:*"] — in production these are
    /// environment variables (Smtp__Host, Smtp__Port, Smtp__EnableSsl,
    /// Smtp__From, Smtp__User, Smtp__AppPassword). The Gmail password is an
    /// app password, never the account password, and never hard-coded.
    /// For local development only, Smtp:DeliveryMethod=PickupDirectory with
    /// Smtp:PickupDirectory writes the message to a .eml file instead of
    /// sending it — that is how the OTP flow is verified without real email.
    /// </summary>
    public class SmtpEmailService : IEmailService
    {
        private readonly IConfiguration _configuration;

        public SmtpEmailService(IConfiguration configuration)
        {
            _configuration = configuration;
        }

        public async Task SendEmailAsync(string to, string subject, string body)
        {
            var section = _configuration.GetSection("Smtp");
            var deliveryMethod = section["DeliveryMethod"] ?? "Network";

            using var message = new MailMessage
            {
                From = new MailAddress(section["From"] ?? section["User"] ?? "no-reply@ipcs.local"),
                Subject = subject,
                Body = body,
                IsBodyHtml = false,
            };
            message.To.Add(to);

            using var client = new SmtpClient();

            if (deliveryMethod.Equals("PickupDirectory", StringComparison.OrdinalIgnoreCase))
            {
                var pickupDirectory = section["PickupDirectory"];
                if (string.IsNullOrWhiteSpace(pickupDirectory))
                {
                    throw new InvalidOperationException("Smtp:PickupDirectory is not configured.");
                }
                Directory.CreateDirectory(pickupDirectory);
                client.DeliveryMethod = SmtpDeliveryMethod.SpecifiedPickupDirectory;
                client.PickupDirectoryLocation = pickupDirectory;
                await client.SendMailAsync(message);
                return;
            }

            var host = section["Host"];
            var user = section["User"];
            var appPassword = section["AppPassword"];
            if (string.IsNullOrWhiteSpace(host) || string.IsNullOrWhiteSpace(user) || string.IsNullOrWhiteSpace(appPassword))
            {
                throw new InvalidOperationException(
                    "SMTP is not configured. Set Smtp__Host, Smtp__User and Smtp__AppPassword " +
                    "(Gmail app password) in the environment.");
            }

            client.Host = host;
            client.Port = int.TryParse(section["Port"], out var port) ? port : 587;
            client.EnableSsl = !bool.TryParse(section["EnableSsl"], out var enableSsl) || enableSsl;
            client.DeliveryMethod = SmtpDeliveryMethod.Network;
            client.UseDefaultCredentials = false;
            client.Credentials = new NetworkCredential(user, appPassword);

            await client.SendMailAsync(message);
        }
    }
}
