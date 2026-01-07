import { useEffect, useRef, useState, useCallback } from 'react';
import { CreditCard, Shield, X, Loader2, RefreshCw, Check } from 'lucide-react';
import { WompiCheckoutDto } from '@/types';
import {
  visaLogo,
  mastercardLogo,
  amexLogo,
  pseLogo,
  nequiLogo,
  bancolombiaLogo,
  efectyLogo,
  daviplataLogo,
} from '@/assets/payment-methods';

interface WompiCheckoutProps {
  datos: WompiCheckoutDto;
  referencia: string;
  descripcion: string;
  onExito: (transaccionId: string, referencia: string) => void;
  onCancelar: () => void;
  onError: (mensaje: string) => void;
}

declare global {
  interface Window {
    WidgetCheckout?: new (config: WompiWidgetConfig) => WompiWidget;
  }
}

interface WompiWidgetConfig {
  currency: string;
  amountInCents: number;
  reference: string;
  publicKey: string;
  redirectUrl?: string;
  signature?: {
    integrity: string;
  };
  onClosed?: () => void;
}

interface WompiWidget {
  open: (callback: (result: WompiResult) => void) => void;
}

interface WompiResult {
  transaction?: {
    id: string;
    status: string;
    reference: string;
  };
}

export function WompiCheckout({
  datos,
  referencia,
  descripcion,
  onExito,
  onCancelar,
  onError,
}: WompiCheckoutProps) {
  const [cargando, setCargando] = useState(true);
  const [widgetListo, setWidgetListo] = useState(false);
  const [errorCarga, setErrorCarga] = useState(false);
  const widgetRef = useRef<WompiWidget | null>(null);
  const intentosRef = useRef(0);

  const inicializarWidget = useCallback(() => {
    if (!window.WidgetCheckout) {
      console.log('WidgetCheckout no disponible aun');
      return false;
    }

    try {
      // Configuracion base del widget
      const config: WompiWidgetConfig = {
        currency: datos.currency,
        amountInCents: datos.amountInCents,
        reference: datos.reference,
        publicKey: datos.publicKey,
        signature: {
          integrity: datos.signature,
        },
      };

      // Solo agregar redirectUrl si NO es localhost (Wompi rechaza localhost)
      if (datos.redirectUrl && !datos.redirectUrl.includes('localhost')) {
        config.redirectUrl = datos.redirectUrl;
      }

      widgetRef.current = new window.WidgetCheckout(config);
      console.log('Widget Wompi inicializado correctamente');
      setWidgetListo(true);
      return true;
    } catch (error) {
      console.error('Error inicializando Wompi:', error);
      return false;
    }
  }, [datos]);

  // Cargar script de Wompi
  useEffect(() => {
    const cargarScript = () => {
      // Si ya existe el script, intentar inicializar directamente
      const existingScript = document.getElementById('wompi-widget');

      if (existingScript && window.WidgetCheckout) {
        setCargando(false);
        inicializarWidget();
        return;
      }

      // Si existe el script pero no el widget, esperar
      if (existingScript) {
        const esperarWidget = setInterval(() => {
          intentosRef.current++;
          if (window.WidgetCheckout) {
            clearInterval(esperarWidget);
            setCargando(false);
            inicializarWidget();
          } else if (intentosRef.current > 20) {
            clearInterval(esperarWidget);
            setCargando(false);
            setErrorCarga(true);
          }
        }, 200);
        return;
      }

      // Crear y cargar el script
      const script = document.createElement('script');
      script.id = 'wompi-widget';
      script.src = 'https://checkout.wompi.co/widget.js';
      script.async = true;

      script.onload = () => {
        // Esperar un momento para que se registre el widget
        setTimeout(() => {
          setCargando(false);
          if (!inicializarWidget()) {
            // Reintentar un par de veces
            let reintentos = 0;
            const intervalo = setInterval(() => {
              reintentos++;
              if (inicializarWidget() || reintentos > 5) {
                clearInterval(intervalo);
                if (reintentos > 5 && !widgetRef.current) {
                  setErrorCarga(true);
                }
              }
            }, 300);
          }
        }, 500);
      };

      script.onerror = () => {
        setCargando(false);
        setErrorCarga(true);
        onError('Error cargando el sistema de pagos');
      };

      document.body.appendChild(script);
    };

    cargarScript();
  }, [inicializarWidget, onError]);

  const handleAbrirWidget = () => {
    if (!widgetRef.current) {
      // Intentar inicializar una vez mas
      if (!inicializarWidget()) {
        onError('El sistema de pagos no esta listo. Por favor recarga la pagina.');
        return;
      }
    }

    widgetRef.current!.open((result: WompiResult) => {
      if (result.transaction) {
        const { id, status, reference: ref } = result.transaction;

        if (status === 'APPROVED') {
          onExito(id, ref);
        } else if (status === 'DECLINED' || status === 'ERROR') {
          onError('El pago fue rechazado. Por favor intenta con otro metodo de pago.');
        } else if (status === 'PENDING') {
          onExito(id, ref);
        }
      }
    });
  };

  const handleReintentar = () => {
    setErrorCarga(false);
    setCargando(true);
    intentosRef.current = 0;

    // Remover script existente y recargar
    const existingScript = document.getElementById('wompi-widget');
    if (existingScript) {
      existingScript.remove();
    }

    setTimeout(() => {
      window.location.reload();
    }, 100);
  };

  const formatearPrecio = (centavos: number) => {
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      minimumFractionDigits: 0,
    }).format(centavos / 100);
  };

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-2">
          <CreditCard className="text-blue-600" size={24} />
          <h3 className="text-lg font-bold text-gray-900">Procesar pago</h3>
        </div>
        <button
          onClick={onCancelar}
          className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
        >
          <X size={20} />
        </button>
      </div>

      {/* Resumen del pago */}
      <div className="bg-gray-50 rounded-lg p-4 mb-6">
        <p className="text-sm text-gray-600 mb-1">{descripcion}</p>
        <p className="text-2xl font-bold text-gray-900">
          {formatearPrecio(datos.amountInCents)}
        </p>
        <p className="text-xs text-gray-500 mt-2">
          Referencia: {referencia}
        </p>
      </div>

      {/* Estado del widget */}
      {cargando ? (
        <div className="flex items-center justify-center py-8">
          <Loader2 className="animate-spin text-blue-600" size={32} />
          <span className="ml-2 text-gray-600">Cargando sistema de pagos...</span>
        </div>
      ) : errorCarga ? (
        <div className="text-center py-6">
          <p className="text-red-600 mb-4">No se pudo cargar el sistema de pagos</p>
          <button
            onClick={handleReintentar}
            className="inline-flex items-center gap-2 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200"
          >
            <RefreshCw size={16} />
            Reintentar
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          <button
            onClick={handleAbrirWidget}
            disabled={!widgetListo}
            className="w-full py-3 px-4 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            <Shield size={20} />
            {widgetListo ? 'Pagar ahora' : 'Preparando...'}
          </button>

          {/* Modo desarrollo: simular pago exitoso */}
          {import.meta.env.DEV && (
            <button
              onClick={() => {
                // Simular transaccion exitosa para pruebas
                const fakeTransactionId = `SANDBOX-${Date.now()}`;
                onExito(fakeTransactionId, referencia);
              }}
              className="w-full py-2 px-4 bg-green-600 text-white rounded-lg text-sm font-medium hover:bg-green-700 transition-colors flex items-center justify-center gap-2"
            >
              <Check size={16} />
              [DEV] Simular pago exitoso
            </button>
          )}
        </div>
      )}

      {/* Metodos de pago */}
      <div className="mt-6 pt-6 border-t border-gray-200">
        <p className="text-xs text-gray-500 text-center mb-3">
          Metodos de pago aceptados
        </p>
        <div className="flex flex-wrap items-center justify-center gap-2">
          <img src={visaLogo} alt="Visa" className="h-8 rounded" />
          <img src={mastercardLogo} alt="Mastercard" className="h-8 rounded" />
          <img src={amexLogo} alt="American Express" className="h-8 rounded" />
          <img src={pseLogo} alt="PSE" className="h-8 rounded" />
          <img src={nequiLogo} alt="Nequi" className="h-8 rounded" />
          <img src={bancolombiaLogo} alt="Bancolombia" className="h-8 rounded" />
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2 mt-2">
          <img src={efectyLogo} alt="Efecty" className="h-8 rounded" />
          <img src={daviplataLogo} alt="Daviplata" className="h-8 rounded" />
        </div>
      </div>

      {/* Seguridad */}
      <div className="mt-4 flex items-center justify-center gap-2 text-xs text-gray-500">
        <Shield size={14} />
        <span>Pago seguro procesado por Wompi</span>
      </div>

      {/* Info de prueba (solo en desarrollo) */}
      {import.meta.env.DEV && (
        <div className="mt-6 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
          <p className="text-xs font-medium text-yellow-800 mb-2">
            Modo Sandbox - Tarjetas de prueba:
          </p>
          <ul className="text-xs text-yellow-700 space-y-1">
            <li><strong>Aprobada:</strong> 4242 4242 4242 4242</li>
            <li><strong>Declinada:</strong> 4111 1111 1111 1111</li>
            <li><strong>CVV:</strong> 123 | <strong>Fecha:</strong> Cualquier futura</li>
          </ul>
        </div>
      )}
    </div>
  );
}
