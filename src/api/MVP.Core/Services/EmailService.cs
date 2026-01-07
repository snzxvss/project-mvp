using System.Net;
using System.Net.Mail;
using Microsoft.Extensions.Configuration;
using MVP.Core.Services.Interfaces;

namespace MVP.Core.Services;

public class EmailService : IEmailService
{
    private readonly IConfiguration _configuration;

    public EmailService(IConfiguration configuration)
    {
        _configuration = configuration;
    }

    public async Task EnviarEmailAsync(string destinatario, string asunto, string cuerpoHtml)
    {
        var smtpHost = _configuration["Email:SmtpHost"] ?? "smtp.gmail.com";
        var smtpPort = int.Parse(_configuration["Email:SmtpPort"] ?? "587");
        var smtpUser = _configuration["Email:SmtpUser"] ?? "";
        var smtpPassword = _configuration["Email:SmtpPassword"] ?? "";
        var fromEmail = _configuration["Email:FromEmail"] ?? smtpUser;
        var fromName = _configuration["Email:FromName"] ?? "MVP Inventario";

        using var client = new SmtpClient(smtpHost, smtpPort)
        {
            EnableSsl = true,
            Credentials = new NetworkCredential(smtpUser, smtpPassword)
        };

        var mailMessage = new MailMessage
        {
            From = new MailAddress(fromEmail, fromName),
            Subject = asunto,
            Body = cuerpoHtml,
            IsBodyHtml = true
        };
        mailMessage.To.Add(destinatario);

        await client.SendMailAsync(mailMessage);
    }

    public async Task EnviarVerificacionEmailAsync(string destinatario, string nombreUsuario, string token)
    {
        var baseUrl = _configuration["App:BaseUrl"] ?? "http://localhost:5173";
        var linkVerificacion = $"{baseUrl}/verificar-email?token={token}";

        var asunto = "Verifica tu correo electronico - MVP Inventario";
        var cuerpoHtml = $@"
<!DOCTYPE html>
<html>
<head>
    <meta charset='utf-8'>
    <style>
        body {{ font-family: Arial, sans-serif; line-height: 1.6; color: #333; }}
        .container {{ max-width: 600px; margin: 0 auto; padding: 20px; }}
        .header {{ background: #2563eb; color: white; padding: 20px; text-align: center; border-radius: 8px 8px 0 0; }}
        .content {{ background: #f9fafb; padding: 30px; border-radius: 0 0 8px 8px; }}
        .button {{ display: inline-block; background: #2563eb; color: white; padding: 12px 30px; text-decoration: none; border-radius: 6px; margin: 20px 0; }}
        .footer {{ text-align: center; margin-top: 20px; font-size: 12px; color: #666; }}
    </style>
</head>
<body>
    <div class='container'>
        <div class='header'>
            <h1>MVP Inventario</h1>
        </div>
        <div class='content'>
            <h2>Hola {nombreUsuario},</h2>
            <p>Gracias por registrarte en MVP Inventario. Para completar tu registro y acceder a tu cuenta, por favor verifica tu correo electronico haciendo clic en el siguiente boton:</p>
            <p style='text-align: center;'>
                <a href='{linkVerificacion}' class='button'>Verificar mi correo</a>
            </p>
            <p>O copia y pega el siguiente enlace en tu navegador:</p>
            <p style='word-break: break-all; background: #e5e7eb; padding: 10px; border-radius: 4px; font-size: 14px;'>
                {linkVerificacion}
            </p>
            <p>Este enlace expirara en 24 horas.</p>
            <p>Si no creaste una cuenta en MVP Inventario, puedes ignorar este mensaje.</p>
        </div>
        <div class='footer'>
            <p>Este es un mensaje automatico, por favor no respondas a este correo.</p>
            <p>&copy; {DateTime.Now.Year} MVP Inventario. Todos los derechos reservados.</p>
        </div>
    </div>
</body>
</html>";

        await EnviarEmailAsync(destinatario, asunto, cuerpoHtml);
    }

    public async Task EnviarRecuperacionPasswordAsync(string destinatario, string nombreUsuario, string token)
    {
        var baseUrl = _configuration["App:BaseUrl"] ?? "http://localhost:5173";
        var linkRecuperacion = $"{baseUrl}/restablecer-password?token={token}";

        var asunto = "Recupera tu contrasena - MVP Inventario";
        var cuerpoHtml = $@"
<!DOCTYPE html>
<html>
<head>
    <meta charset='utf-8'>
    <style>
        body {{ font-family: Arial, sans-serif; line-height: 1.6; color: #333; }}
        .container {{ max-width: 600px; margin: 0 auto; padding: 20px; }}
        .header {{ background: #2563eb; color: white; padding: 20px; text-align: center; border-radius: 8px 8px 0 0; }}
        .content {{ background: #f9fafb; padding: 30px; border-radius: 0 0 8px 8px; }}
        .button {{ display: inline-block; background: #2563eb; color: white; padding: 12px 30px; text-decoration: none; border-radius: 6px; margin: 20px 0; }}
        .footer {{ text-align: center; margin-top: 20px; font-size: 12px; color: #666; }}
    </style>
</head>
<body>
    <div class='container'>
        <div class='header'>
            <h1>MVP Inventario</h1>
        </div>
        <div class='content'>
            <h2>Hola {nombreUsuario},</h2>
            <p>Recibimos una solicitud para restablecer la contrasena de tu cuenta. Haz clic en el siguiente boton para crear una nueva contrasena:</p>
            <p style='text-align: center;'>
                <a href='{linkRecuperacion}' class='button'>Restablecer contrasena</a>
            </p>
            <p>O copia y pega el siguiente enlace en tu navegador:</p>
            <p style='word-break: break-all; background: #e5e7eb; padding: 10px; border-radius: 4px; font-size: 14px;'>
                {linkRecuperacion}
            </p>
            <p>Este enlace expirara en 1 hora.</p>
            <p>Si no solicitaste restablecer tu contrasena, puedes ignorar este mensaje.</p>
        </div>
        <div class='footer'>
            <p>Este es un mensaje automatico, por favor no respondas a este correo.</p>
            <p>&copy; {DateTime.Now.Year} MVP Inventario. Todos los derechos reservados.</p>
        </div>
    </div>
</body>
</html>";

        await EnviarEmailAsync(destinatario, asunto, cuerpoHtml);
    }
}
