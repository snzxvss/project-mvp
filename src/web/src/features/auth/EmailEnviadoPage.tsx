import { useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { authService } from '@/services/authService';
import { EnvelopeIcon, ArrowPathIcon } from '@heroicons/react/24/outline';
import { notificar } from '@/lib/toast';

export function EmailEnviadoPage() {
  const [searchParams] = useSearchParams();
  const email = searchParams.get('email') || '';
  const [enviando, setEnviando] = useState(false);
  const [enviado, setEnviado] = useState(false);

  const handleReenviar = async () => {
    if (!email) {
      notificar.error('No se encontro el email');
      return;
    }

    setEnviando(true);
    try {
      await authService.reenviarVerificacion(email);
      setEnviado(true);
      notificar.exito('Se ha reenviado el correo de verificacion');
    } catch {
      notificar.error('Error al reenviar el correo');
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full">
        <div className="bg-white rounded-lg shadow-lg p-8 text-center">
          <div className="mx-auto w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center">
            <EnvelopeIcon className="h-8 w-8 text-blue-600" />
          </div>

          <h2 className="mt-6 text-2xl font-bold text-gray-900">
            Revisa tu correo electronico
          </h2>

          <p className="mt-4 text-gray-600">
            Hemos enviado un enlace de verificacion a:
          </p>

          <p className="mt-2 text-lg font-medium text-gray-900">
            {email || 'tu correo'}
          </p>

          <p className="mt-4 text-sm text-gray-500">
            Haz clic en el enlace del correo para verificar tu cuenta y poder iniciar sesion.
            El enlace expira en 24 horas.
          </p>

          <div className="mt-8 space-y-3">
            <button
              onClick={handleReenviar}
              disabled={enviando || enviado}
              className="w-full flex items-center justify-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {enviando ? (
                <>
                  <ArrowPathIcon className="h-4 w-4 mr-2 animate-spin" />
                  Enviando...
                </>
              ) : enviado ? (
                'Correo reenviado'
              ) : (
                'Reenviar correo de verificacion'
              )}
            </button>

            <Link
              to="/login"
              className="block w-full px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 transition-colors"
            >
              Volver al login
            </Link>
          </div>

          <p className="mt-6 text-xs text-gray-400">
            No recibiste el correo? Revisa tu carpeta de spam o solicita un nuevo enlace.
          </p>
        </div>
      </div>
    </div>
  );
}
