import { useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Mail, Lock, CheckCircle, XCircle, Loader2, ArrowLeft } from 'lucide-react';
import { usuarioService } from '@/services/usuarioService';
import { getErrorMessage } from '@/lib/api';
import { notificar } from '@/lib/toast';

export function RecuperarPasswordPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');

  // Si hay token, mostrar formulario de nueva contraseña
  if (token) {
    return <NuevaPasswordForm token={token} />;
  }

  // Si no hay token, mostrar formulario de solicitud
  return <SolicitarRecuperacionForm />;
}

function SolicitarRecuperacionForm() {
  const [email, setEmail] = useState('');
  const [enviado, setEnviado] = useState(false);

  const solicitarMutation = useMutation({
    mutationFn: () => usuarioService.solicitarRecuperacion({ email }),
    onSuccess: () => {
      setEnviado(true);
    },
    onError: (error) => {
      const mensaje = getErrorMessage(error);
      // Manejar el rate limiting
      if (mensaje.includes('ESPERA_PARA_REENVIAR')) {
        const minutos = mensaje.split(':')[1];
        notificar.error(`Por favor espera ${minutos} minutos antes de solicitar otro email`);
      } else {
        notificar.error(mensaje);
      }
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    solicitarMutation.mutate();
  };

  if (enviado) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
        <div className="max-w-md w-full bg-white rounded-xl shadow-lg p-8 text-center">
          <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Mail className="w-8 h-8 text-green-600" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Email enviado</h1>
          <p className="text-gray-600 mb-6">
            Si existe una cuenta con el email <strong>{email}</strong>, recibiras instrucciones
            para recuperar tu contraseña.
          </p>
          <p className="text-sm text-gray-500 mb-6">
            Revisa tu bandeja de entrada y carpeta de spam.
          </p>
          <Link
            to="/login"
            className="inline-flex items-center gap-2 text-blue-600 hover:text-blue-700"
          >
            <ArrowLeft size={18} />
            Volver al login
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <div className="max-w-md w-full bg-white rounded-xl shadow-lg p-8">
        <div className="text-center mb-6">
          <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Mail className="w-8 h-8 text-blue-600" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Recuperar contraseña</h1>
          <p className="text-gray-600">
            Ingresa tu email y te enviaremos instrucciones para recuperar tu contraseña
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              placeholder="tu@email.com"
              required
            />
          </div>

          <button
            type="submit"
            disabled={solicitarMutation.isPending}
            className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
          >
            {solicitarMutation.isPending ? 'Enviando...' : 'Enviar instrucciones'}
          </button>

          <div className="text-center">
            <Link
              to="/login"
              className="inline-flex items-center gap-2 text-sm text-gray-600 hover:text-gray-800"
            >
              <ArrowLeft size={16} />
              Volver al login
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}

function NuevaPasswordForm({ token }: { token: string }) {
  const [password, setPassword] = useState('');
  const [confirmarPassword, setConfirmarPassword] = useState('');
  const [cambiado, setCambiado] = useState(false);

  const { data: tokenValido, isLoading: validando } = useQuery({
    queryKey: ['validar-token-recuperacion', token],
    queryFn: () => usuarioService.validarTokenRecuperacion(token),
    enabled: !!token,
    retry: false,
  });

  const recuperarMutation = useMutation({
    mutationFn: () => usuarioService.recuperarPassword({ token, passwordNuevo: password }),
    onSuccess: () => {
      setCambiado(true);
      notificar.exito('Contraseña actualizada exitosamente');
    },
    onError: (error) => {
      notificar.error(getErrorMessage(error));
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (password.length < 6) {
      notificar.error('La contraseña debe tener al menos 6 caracteres');
      return;
    }

    if (password !== confirmarPassword) {
      notificar.error('Las contraseñas no coinciden');
      return;
    }

    recuperarMutation.mutate();
  };

  // Validando token
  if (validando) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
        <div className="max-w-md w-full bg-white rounded-xl shadow-lg p-8 text-center">
          <Loader2 className="w-12 h-12 text-blue-600 animate-spin mx-auto mb-4" />
          <h1 className="text-xl font-semibold text-gray-900">Verificando enlace...</h1>
        </div>
      </div>
    );
  }

  // Token invalido o expirado
  if (!tokenValido) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
        <div className="max-w-md w-full bg-white rounded-xl shadow-lg p-8 text-center">
          <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <XCircle className="w-8 h-8 text-red-600" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Enlace expirado</h1>
          <p className="text-gray-600 mb-6">
            El enlace de recuperacion ha expirado o ya fue utilizado. Solicita un nuevo enlace.
          </p>
          <Link
            to="/recuperar-password"
            className="inline-block px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            Solicitar nuevo enlace
          </Link>
        </div>
      </div>
    );
  }

  // Contraseña cambiada exitosamente
  if (cambiado) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
        <div className="max-w-md w-full bg-white rounded-xl shadow-lg p-8 text-center">
          <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <CheckCircle className="w-8 h-8 text-green-600" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Contraseña actualizada</h1>
          <p className="text-gray-600 mb-6">
            Tu contraseña ha sido actualizada exitosamente. Ya puedes iniciar sesion.
          </p>
          <Link
            to="/login"
            className="inline-block px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            Iniciar sesion
          </Link>
        </div>
      </div>
    );
  }

  // Formulario para nueva contraseña
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <div className="max-w-md w-full bg-white rounded-xl shadow-lg p-8">
        <div className="text-center mb-6">
          <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Lock className="w-8 h-8 text-blue-600" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Nueva contraseña</h1>
          <p className="text-gray-600">Establece tu nueva contraseña</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Nueva contraseña
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              placeholder="Minimo 6 caracteres"
              minLength={6}
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Confirmar contraseña
            </label>
            <input
              type="password"
              value={confirmarPassword}
              onChange={(e) => setConfirmarPassword(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              placeholder="Repite la contraseña"
              minLength={6}
              required
            />
          </div>

          <button
            type="submit"
            disabled={recuperarMutation.isPending}
            className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
          >
            {recuperarMutation.isPending ? 'Guardando...' : 'Cambiar contraseña'}
          </button>
        </form>
      </div>
    </div>
  );
}
