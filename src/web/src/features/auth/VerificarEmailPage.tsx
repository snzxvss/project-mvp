import { useEffect, useState, useRef } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { authService } from '@/services/authService';
import { CheckCircleIcon, XCircleIcon, ArrowPathIcon } from '@heroicons/react/24/outline';

export function VerificarEmailPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  const [estado, setEstado] = useState<'verificando' | 'exito' | 'error'>('verificando');
  const [mensaje, setMensaje] = useState('');
  const verificacionIniciada = useRef(false);

  useEffect(() => {
    // Evitar doble ejecucion en React StrictMode
    if (verificacionIniciada.current) return;
    verificacionIniciada.current = true;

    const verificar = async () => {
      if (!token) {
        setEstado('error');
        setMensaje('Token de verificacion no proporcionado');
        return;
      }

      try {
        await authService.verificarEmail(token);
        setEstado('exito');
        setMensaje('Tu correo electronico ha sido verificado exitosamente. Ya puedes iniciar sesion.');
      } catch {
        setEstado('error');
        setMensaje('El enlace de verificacion es invalido o ha expirado.');
      }
    };

    verificar();
  }, [token]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full">
        <div className="bg-white rounded-lg shadow-lg p-8 text-center">
          {estado === 'verificando' && (
            <>
              <ArrowPathIcon className="mx-auto h-16 w-16 text-blue-500 animate-spin" />
              <h2 className="mt-4 text-xl font-semibold text-gray-900">Verificando tu correo...</h2>
              <p className="mt-2 text-gray-600">Por favor espera un momento</p>
            </>
          )}

          {estado === 'exito' && (
            <>
              <CheckCircleIcon className="mx-auto h-16 w-16 text-green-500" />
              <h2 className="mt-4 text-xl font-semibold text-gray-900">Email verificado</h2>
              <p className="mt-2 text-gray-600">{mensaje}</p>
              <Link
                to="/login"
                className="mt-6 inline-flex items-center justify-center px-6 py-3 border border-transparent text-base font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 transition-colors"
              >
                Iniciar sesion
              </Link>
            </>
          )}

          {estado === 'error' && (
            <>
              <XCircleIcon className="mx-auto h-16 w-16 text-red-500" />
              <h2 className="mt-4 text-xl font-semibold text-gray-900">Error de verificacion</h2>
              <p className="mt-2 text-gray-600">{mensaje}</p>
              <div className="mt-6 space-y-3">
                <Link
                  to="/login"
                  className="block w-full px-6 py-3 border border-gray-300 text-base font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 transition-colors"
                >
                  Ir al login
                </Link>
                <Link
                  to="/registro"
                  className="block w-full px-6 py-3 border border-transparent text-base font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 transition-colors"
                >
                  Crear nueva cuenta
                </Link>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
