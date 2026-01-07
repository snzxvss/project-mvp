namespace MVP.Core.DTOs.Common;

/// <summary>
/// Respuesta estandar de la API
/// </summary>
public class RespuestaDto<T>
{
    public bool Exito { get; set; }
    public string? Mensaje { get; set; }
    public T? Data { get; set; }
    public List<string>? Errores { get; set; }

    public static RespuestaDto<T> Ok(T data, string? mensaje = null)
    {
        return new RespuestaDto<T>
        {
            Exito = true,
            Mensaje = mensaje,
            Data = data
        };
    }

    public static RespuestaDto<T> Error(string mensaje, List<string>? errores = null)
    {
        return new RespuestaDto<T>
        {
            Exito = false,
            Mensaje = mensaje,
            Errores = errores
        };
    }
}
