using System.Net.Http.Headers;
using System.Text;
using System.Text.Json;
using IPCS_Service.Interfaces;
using Microsoft.Extensions.Configuration;

namespace IPCS_Service.Implementation
{
    /// <summary>
    /// Sends transactional email through the SendGrid v3 mail API over HTTPS
    /// (POST https://api.sendgrid.com/v3/mail/send). Render's free tier blocks
    /// outbound SMTP (ports 25/465/587), so Gmail SMTP cannot send from the
    /// hosted service — the HTTPS API on port 443 is not blocked.
    /// Reads everything from IConfiguration["SendGrid:*"] — in production these
    /// are environment variables (SendGrid__ApiKey, SendGrid__From). The From
    /// address falls back to Smtp:From / Smtp:User, so only the API key is new.
    /// The From address must be a SendGrid-verified Single Sender (or a
    /// verified domain). No credential is ever hard-coded or stored in the
    /// repository.
    /// </summary>
    public class SendGridEmailService : IEmailService
    {
        private static readonly Uri SendGridMailUri = new("https://api.sendgrid.com/v3/mail/send");
        private readonly IConfiguration _configuration;
        private readonly HttpClient _httpClient;

        public SendGridEmailService(IConfiguration configuration, HttpClient httpClient)
        {
            _configuration = configuration;
            _httpClient = httpClient;
        }

        public async Task SendEmailAsync(string to, string subject, string body)
        {
            var section = _configuration.GetSection("SendGrid");
            var apiKey = section["ApiKey"];
            if (string.IsNullOrWhiteSpace(apiKey))
            {
                throw new InvalidOperationException(
                    "SendGrid is not configured. Set SendGrid__ApiKey in the environment.");
            }

            var from = section["From"]
                ?? _configuration["Smtp:From"]
                ?? _configuration["Smtp:User"]
                ?? throw new InvalidOperationException(
                    "SendGrid sender is not configured. Set SendGrid__From (or Smtp__From) in the environment.");

            var payload = new
            {
                personalizations = new[]
                {
                    new { to = new[] { new { email = to } } }
                },
                from = new { email = from, name = "IPCS PharmaCare" },
                subject,
                content = new[]
                {
                    new { type = "text/plain", value = body }
                }
            };

            using var request = new HttpRequestMessage(HttpMethod.Post, SendGridMailUri)
            {
                Content = new StringContent(JsonSerializer.Serialize(payload), Encoding.UTF8, "application/json")
            };
            request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", apiKey);

            using var timeout = new CancellationTokenSource(TimeSpan.FromSeconds(30));
            using var response = await _httpClient.SendAsync(request, timeout.Token);
            if (!response.IsSuccessStatusCode)
            {
                var detail = await response.Content.ReadAsStringAsync(timeout.Token);
                throw new InvalidOperationException(
                    $"SendGrid rejected the email (HTTP {(int)response.StatusCode}). {detail}");
            }
        }
    }
}
