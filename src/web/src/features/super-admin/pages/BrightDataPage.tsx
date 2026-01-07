import { useEffect, useState } from 'react';
import {
  Globe,
  Key,
  Eye,
  EyeOff,
  Save,
  TestTube,
  CheckCircle,
  XCircle,
  AlertCircle,
  RefreshCw,
  Plus,
  Trash2,
  Shield,
  Server,
} from 'lucide-react';

// TODO: Conectar con el backend cuando se implemente SuperAdminConfigService
// Por ahora usamos estado local para demostrar la UI

interface BrightDataConfig {
  customerId: string;
  zone: string;
  apiKey: string;
  proxyPassword: string;
  defaultCountry: string;
  isConfigured: boolean;
}

interface AllowlistIp {
  ip: string;
  addedAt: string;
}

export function BrightDataPage() {
  const [config, setConfig] = useState<BrightDataConfig>({
    customerId: 'hl_907987cf',
    zone: 'datacenter_proxy1',
    apiKey: '',
    proxyPassword: '',
    defaultCountry: 'co',
    isConfigured: false,
  });
  const [allowlist, setAllowlist] = useState<AllowlistIp[]>([]);
  const [showApiKey, setShowApiKey] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [newIp, setNewIp] = useState('');
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null);
  const [error, setError] = useState('');

  // Simular carga de datos
  useEffect(() => {
    // TODO: Cargar desde API
    // const data = await superAdminConfigApi.getBrightData();
    // setConfig(data);
  }, []);

  const handleSave = async () => {
    setSaving(true);
    setError('');
    try {
      // TODO: Guardar en API
      // await superAdminConfigApi.updateBrightData(config);
      await new Promise((r) => setTimeout(r, 1000)); // Simular
      setConfig((prev) => ({ ...prev, isConfigured: true }));
    } catch {
      setError('Error al guardar configuracion');
    } finally {
      setSaving(false);
    }
  };

  const handleTest = async () => {
    setTesting(true);
    setTestResult(null);
    try {
      // TODO: Probar conexion
      // const result = await superAdminConfigApi.testBrightData();
      await new Promise((r) => setTimeout(r, 2000)); // Simular
      // Simular resultado aleatorio para demo
      const success = Math.random() > 0.3;
      setTestResult({
        success,
        message: success ? 'Conexion exitosa con Bright Data' : 'Error: API Key invalida',
      });
    } catch {
      setTestResult({ success: false, message: 'Error de conexion' });
    } finally {
      setTesting(false);
    }
  };

  const handleAddIp = () => {
    if (!newIp.trim()) return;
    // Validar formato IP
    const ipRegex = /^(\d{1,3}\.){3}\d{1,3}$/;
    if (!ipRegex.test(newIp)) {
      setError('Formato de IP invalido');
      return;
    }
    // TODO: Agregar via API
    setAllowlist((prev) => [...prev, { ip: newIp, addedAt: new Date().toISOString() }]);
    setNewIp('');
  };

  const handleRemoveIp = (ip: string) => {
    // TODO: Eliminar via API
    setAllowlist((prev) => prev.filter((item) => item.ip !== ip));
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-3">
            <Globe className="text-purple-400" />
            Bright Data
          </h1>
          <p className="text-gray-400">Configuracion de proxy para WhatsApp</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handleTest}
            disabled={testing || !config.apiKey}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-800 disabled:cursor-not-allowed text-white px-4 py-2 rounded-lg transition-colors"
          >
            {testing ? (
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <TestTube size={18} />
            )}
            Probar Conexion
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex items-center gap-2 bg-purple-600 hover:bg-purple-700 disabled:bg-purple-800 text-white px-4 py-2 rounded-lg transition-colors"
          >
            {saving ? (
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <Save size={18} />
            )}
            Guardar
          </button>
        </div>
      </div>

      {/* Test Result */}
      {testResult && (
        <div
          className={`p-4 rounded-lg flex items-center gap-3 ${
            testResult.success
              ? 'bg-green-900/30 border border-green-700 text-green-400'
              : 'bg-red-900/30 border border-red-700 text-red-400'
          }`}
        >
          {testResult.success ? <CheckCircle size={20} /> : <XCircle size={20} />}
          <span>{testResult.message}</span>
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="bg-red-900/30 border border-red-700 rounded-lg p-4 flex items-center gap-3 text-red-400">
          <AlertCircle size={20} />
          <span>{error}</span>
          <button onClick={() => setError('')} className="ml-auto hover:text-red-300">
            <XCircle size={18} />
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Configuration Form */}
        <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
          <h2 className="text-lg font-medium text-white mb-6 flex items-center gap-2">
            <Key size={20} className="text-purple-400" />
            Credenciales
          </h2>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Customer ID
              </label>
              <input
                type="text"
                value={config.customerId}
                onChange={(e) => setConfig((prev) => ({ ...prev, customerId: e.target.value }))}
                className="w-full bg-gray-700 border border-gray-600 rounded-lg py-2.5 px-4 text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                placeholder="hl_xxxxxxxx"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Zone
              </label>
              <input
                type="text"
                value={config.zone}
                onChange={(e) => setConfig((prev) => ({ ...prev, zone: e.target.value }))}
                className="w-full bg-gray-700 border border-gray-600 rounded-lg py-2.5 px-4 text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                placeholder="datacenter_proxy1"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                API Key
              </label>
              <div className="relative">
                <input
                  type={showApiKey ? 'text' : 'password'}
                  value={config.apiKey}
                  onChange={(e) => setConfig((prev) => ({ ...prev, apiKey: e.target.value }))}
                  className="w-full bg-gray-700 border border-gray-600 rounded-lg py-2.5 px-4 pr-12 text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  onClick={() => setShowApiKey(!showApiKey)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-400"
                >
                  {showApiKey ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Proxy Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={config.proxyPassword}
                  onChange={(e) => setConfig((prev) => ({ ...prev, proxyPassword: e.target.value }))}
                  className="w-full bg-gray-700 border border-gray-600 rounded-lg py-2.5 px-4 pr-12 text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                  placeholder="••••••••"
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

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Pais por Defecto
              </label>
              <select
                value={config.defaultCountry}
                onChange={(e) => setConfig((prev) => ({ ...prev, defaultCountry: e.target.value }))}
                className="w-full bg-gray-700 border border-gray-600 rounded-lg py-2.5 px-4 text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
              >
                <option value="co">Colombia (CO)</option>
                <option value="us">Estados Unidos (US)</option>
                <option value="mx">Mexico (MX)</option>
                <option value="ar">Argentina (AR)</option>
                <option value="br">Brasil (BR)</option>
              </select>
            </div>
          </div>

          {/* Status */}
          <div className="mt-6 p-4 bg-gray-700/50 rounded-lg">
            <div className="flex items-center gap-3">
              <div className={`w-3 h-3 rounded-full ${config.isConfigured ? 'bg-green-400' : 'bg-yellow-400'}`} />
              <span className="text-gray-300">
                {config.isConfigured ? 'Configurado correctamente' : 'Pendiente de configuracion'}
              </span>
            </div>
          </div>
        </div>

        {/* Allowlist */}
        <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
          <h2 className="text-lg font-medium text-white mb-6 flex items-center gap-2">
            <Shield size={20} className="text-green-400" />
            IP Allowlist
          </h2>

          <p className="text-gray-400 text-sm mb-4">
            IPs autorizadas para usar el proxy. Agrega las IPs de tus servidores.
          </p>

          {/* Add IP */}
          <div className="flex gap-2 mb-4">
            <input
              type="text"
              value={newIp}
              onChange={(e) => setNewIp(e.target.value)}
              placeholder="Ej: 192.168.1.1"
              className="flex-1 bg-gray-700 border border-gray-600 rounded-lg py-2 px-4 text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
              onKeyDown={(e) => e.key === 'Enter' && handleAddIp()}
            />
            <button
              onClick={handleAddIp}
              className="flex items-center gap-2 bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg transition-colors"
            >
              <Plus size={18} />
              Agregar
            </button>
          </div>

          {/* IP List */}
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {allowlist.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                <Server size={32} className="mx-auto mb-2 opacity-50" />
                <p>No hay IPs en la allowlist</p>
              </div>
            ) : (
              allowlist.map((item) => (
                <div
                  key={item.ip}
                  className="flex items-center justify-between p-3 bg-gray-700/50 rounded-lg"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-2 h-2 bg-green-400 rounded-full" />
                    <span className="text-white font-mono">{item.ip}</span>
                  </div>
                  <button
                    onClick={() => handleRemoveIp(item.ip)}
                    className="p-1 text-gray-500 hover:text-red-400 transition-colors"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Connection Info */}
      <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
        <h2 className="text-lg font-medium text-white mb-4">Informacion de Conexion</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-gray-700/50 rounded-lg p-4">
            <p className="text-xs text-gray-500 uppercase tracking-wider mb-1">Proxy Host</p>
            <p className="text-white font-mono">brd.superproxy.io</p>
          </div>
          <div className="bg-gray-700/50 rounded-lg p-4">
            <p className="text-xs text-gray-500 uppercase tracking-wider mb-1">Puerto</p>
            <p className="text-white font-mono">33335</p>
          </div>
          <div className="bg-gray-700/50 rounded-lg p-4 md:col-span-2">
            <p className="text-xs text-gray-500 uppercase tracking-wider mb-1">Username Template</p>
            <p className="text-white font-mono text-sm break-all">
              brd-customer-{config.customerId}-zone-{config.zone}-session-{'<SESSION_ID>'}-country-{config.defaultCountry}
            </p>
          </div>
        </div>
        <p className="text-gray-500 text-sm mt-4">
          Documentacion: <a href="https://brightdata.com/docs" target="_blank" rel="noopener noreferrer" className="text-purple-400 hover:underline">brightdata.com/docs</a>
        </p>
      </div>
    </div>
  );
}
