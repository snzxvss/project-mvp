namespace MVP.Core.Services.Interfaces;

public interface IEmailService
{
    Task EnviarEmailAsync(string destinatario, string asunto, string cuerpoHtml);
    Task EnviarVerificacionEmailAsync(string destinatario, string nombreUsuario, string token);
    Task EnviarRecuperacionPasswordAsync(string destinatario, string nombreUsuario, string token);
}
