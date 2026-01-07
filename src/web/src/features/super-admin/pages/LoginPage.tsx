import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Shield, Eye, EyeOff, Key, Mail, Lock, AlertCircle } from 'lucide-react';
import { useSuperAdminAuth } from '../context/SuperAdminAuthContext';

type LoginStep = 'license' | 'credentials';

export function LoginPage() {
  const navigate = useNavigate();
  const { login, validarLicencia } = useSuperAdminAuth();

  const [step, setStep] = useState<LoginStep>('license');
  const [licencia, setLicencia] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleValidarLicencia = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (licencia.length !== 32) {
      setError('La licencia debe tener exactamente 32 caracteres');
      return;
    }

    setLoading(true);
    try {
      const esValida = await validarLicencia(licencia);
      if (esValida) {
        setStep('credentials');
      } else {
        setError('Licencia invalida');
      }
    } catch {
      setError('Error al validar licencia');
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await login({ email, password, licencia });
      navigate('/super-admin');
    } catch (err: unknown) {
      const error = err as { response?: { data?: { mensaje?: string } } };
      setError(error.response?.data?.mensaje || 'Credenciales invalidas');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-900 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-purple-600 rounded-xl mb-4">
            <Shield className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-white">Super Admin</h1>
          <p className="text-gray-400 mt-1">Panel de Administracion Global</p>
        </div>

        {/* Card */}
        <div className="bg-gray-800 rounded-xl p-8 shadow-xl border border-gray-700">
          {/* Steps indicator */}
          <div className="flex items-center justify-center gap-4 mb-8">
            <div className={`flex items-center gap-2 ${step === 'license' ? 'text-purple-400' : 'text-gray-500'}`}>
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                step === 'license' ? 'bg-purple-600 text-white' : 'bg-gray-700 text-gray-400'
              }`}>
                1
              </div>
              <span className="text-sm">Licencia</span>
            </div>
            <div className="w-8 h-px bg-gray-700" />
            <div className={`flex items-center gap-2 ${step === 'credentials' ? 'text-purple-400' : 'text-gray-500'}`}>
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                step === 'credentials' ? 'bg-purple-600 text-white' : 'bg-gray-700 text-gray-400'
              }`}>
                2
              </div>
              <span className="text-sm">Credenciales</span>
            </div>
          </div>

          {/* Error message */}
          {error && (
            <div className="mb-6 p-4 bg-red-900/30 border border-red-700 rounded-lg flex items-center gap-3 text-red-400">
              <AlertCircle size={20} />
              <span className="text-sm">{error}</span>
            </div>
          )}

          {/* Step 1: License */}
          {step === 'license' && (
            <form onSubmit={handleValidarLicencia}>
              <div className="mb-6">
                <label htmlFor="licencia" className="block text-sm font-medium text-gray-300 mb-2">
                  Licencia de Acceso
                </label>
                <div className="relative">
                  <Key className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" size={20} />
                  <input
                    id="licencia"
                    type="text"
                    value={licencia}
                    onChange={(e) => setLicencia(e.target.value.toUpperCase())}
                    className="w-full bg-gray-700 border border-gray-600 rounded-lg py-3 pl-10 pr-4 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent font-mono text-sm tracking-wider"
                    placeholder="XXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX"
                    maxLength={32}
                    required
                    autoFocus
                  />
                </div>
                <p className="mt-2 text-xs text-gray-500">
                  {licencia.length}/32 caracteres
                </p>
              </div>

              <button
                type="submit"
                disabled={loading || licencia.length !== 32}
                className="w-full bg-purple-600 hover:bg-purple-700 disabled:bg-purple-800 disabled:cursor-not-allowed text-white font-medium py-3 px-4 rounded-lg transition-colors flex items-center justify-center gap-2"
              >
                {loading ? (
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <>
                    Validar Licencia
                    <Key size={18} />
                  </>
                )}
              </button>
            </form>
          )}

          {/* Step 2: Credentials */}
          {step === 'credentials' && (
            <form onSubmit={handleLogin}>
              <div className="mb-4">
                <label htmlFor="email" className="block text-sm font-medium text-gray-300 mb-2">
                  Email
                </label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" size={20} />
                  <input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full bg-gray-700 border border-gray-600 rounded-lg py-3 pl-10 pr-4 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                    placeholder="admin@ejemplo.com"
                    required
                    autoFocus
                  />
                </div>
              </div>

              <div className="mb-6">
                <label htmlFor="password" className="block text-sm font-medium text-gray-300 mb-2">
                  Contrasena
                </label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" size={20} />
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full bg-gray-700 border border-gray-600 rounded-lg py-3 pl-10 pr-12 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                    placeholder="••••••••"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-400"
                  >
                    {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                  </button>
                </div>
              </div>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setStep('license');
                    setError('');
                  }}
                  className="flex-1 bg-gray-700 hover:bg-gray-600 text-white font-medium py-3 px-4 rounded-lg transition-colors"
                >
                  Atras
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-1 bg-purple-600 hover:bg-purple-700 disabled:bg-purple-800 disabled:cursor-not-allowed text-white font-medium py-3 px-4 rounded-lg transition-colors flex items-center justify-center gap-2"
                >
                  {loading ? (
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    'Ingresar'
                  )}
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Footer */}
        <p className="text-center text-gray-600 text-sm mt-6">
          MVP Super Admin Panel v1.0
        </p>
      </div>
    </div>
  );
}
