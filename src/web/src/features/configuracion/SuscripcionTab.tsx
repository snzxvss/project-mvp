import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Crown,
  Check,
  AlertTriangle,
  ArrowRight,
  Calendar,
  Users,
  Package,
  Sparkles,
  TrendingUp,
  TrendingDown,
} from 'lucide-react';
import { useAuth } from '@/features/auth/AuthContext';
import { suscripcionService } from '@/services/suscripcionService';
import { queryKeys } from '@/lib/queryClient';
import { getErrorMessage } from '@/lib/api';
import { notificar } from '@/lib/toast';
import {
  PlanDisponibleDto,
  ResumenCambioDto,
  CambiarPlanResponseDto,
} from '@/types';
import { WompiCheckout } from './components/WompiCheckout';

export function SuscripcionTab() {
  const { refrescarUsuario } = useAuth();
  const queryClient = useQueryClient();
  const [periodoFacturacion, setPeriodoFacturacion] = useState<'mensual' | 'anual'>('mensual');
  const [planSeleccionado, setPlanSeleccionado] = useState<PlanDisponibleDto | null>(null);
  const [resumenCambio, setResumenCambio] = useState<ResumenCambioDto | null>(null);
  const [datosPago, setDatosPago] = useState<CambiarPlanResponseDto | null>(null);
  const [mostrarModal, setMostrarModal] = useState(false);
  const [mostrarCheckout, setMostrarCheckout] = useState(false);

  const { data: planesData, isLoading } = useQuery({
    queryKey: [...queryKeys.suscripcion, 'planes'],
    queryFn: suscripcionService.obtenerPlanesDisponibles,
  });

  const resumenMutation = useMutation({
    mutationFn: ({ planId, periodo }: { planId: number; periodo: string }) =>
      suscripcionService.obtenerResumenCambio(planId, periodo),
    onSuccess: (data) => {
      setResumenCambio(data);
    },
    onError: (error) => {
      notificar.error(getErrorMessage(error));
    },
  });

  const cambiarPlanMutation = useMutation({
    mutationFn: suscripcionService.iniciarCambioPlan,
    onSuccess: async (data) => {
      setDatosPago(data);
      if (data.requierePago && data.datosCheckout) {
        setMostrarCheckout(true);
      } else {
        // Cambio sin pago (downgrade diferido o plan gratuito)
        notificar.exito(data.mensaje);
        setMostrarModal(false);
        queryClient.invalidateQueries({ queryKey: queryKeys.suscripcion });
        // Refrescar usuario para obtener el nuevo plan
        await refrescarUsuario();
      }
    },
    onError: (error) => {
      notificar.error(getErrorMessage(error));
    },
  });

  const confirmarMutation = useMutation({
    mutationFn: suscripcionService.confirmarCambioPlan,
    onSuccess: async (data) => {
      if (data.exitoso) {
        notificar.exito(data.mensaje);
        setMostrarModal(false);
        setMostrarCheckout(false);
        queryClient.invalidateQueries({ queryKey: queryKeys.suscripcion });
        // Refrescar usuario para obtener el nuevo plan
        await refrescarUsuario();
      } else {
        notificar.error(data.mensaje);
      }
    },
    onError: (error) => {
      notificar.error(getErrorMessage(error));
    },
  });

  const handleSeleccionarPlan = async (plan: PlanDisponibleDto) => {
    if (plan.esPlanActual) return;
    setPlanSeleccionado(plan);
    setMostrarModal(true);
    resumenMutation.mutate({ planId: plan.id, periodo: periodoFacturacion });
  };

  const handleConfirmarCambio = () => {
    if (!planSeleccionado) return;
    cambiarPlanMutation.mutate({
      nuevoPlanId: planSeleccionado.id,
      periodoFacturacion,
    });
  };

  const handlePagoExitoso = (transaccionId: string, referencia: string) => {
    confirmarMutation.mutate({ transaccionId, referencia });
  };

  const handleCerrarModal = () => {
    setMostrarModal(false);
    setPlanSeleccionado(null);
    setResumenCambio(null);
    setDatosPago(null);
    setMostrarCheckout(false);
  };

  const formatearPrecio = (precio: number) => {
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      minimumFractionDigits: 0,
    }).format(precio);
  };

  const formatearFecha = (fecha: string) => {
    return new Date(fecha).toLocaleDateString('es-CO', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  const suscripcion = planesData?.suscripcionActual;
  const planes = planesData?.planes || [];

  return (
    <div className="space-y-8">
      {/* Plan actual */}
      <div className="bg-gradient-to-r from-blue-600 to-blue-700 rounded-xl p-6 text-white">
        <div className="flex items-start justify-between">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Crown size={24} />
              <span className="text-sm font-medium opacity-80">Plan actual</span>
            </div>
            <h2 className="text-2xl font-bold mb-1">{suscripcion?.planNombre}</h2>
            <p className="opacity-80">
              {formatearPrecio(suscripcion?.precioActual || 0)} / {suscripcion?.periodoFacturacion}
            </p>
          </div>
          <div className="text-right">
            <div className="flex items-center gap-2 text-sm opacity-80 mb-1">
              <Calendar size={16} />
              <span>Proximo cobro</span>
            </div>
            <p className="font-medium">
              {suscripcion?.fechaProximoCobro
                ? formatearFecha(suscripcion.fechaProximoCobro)
                : 'N/A'}
            </p>
          </div>
        </div>

        {/* Uso actual */}
        <div className="grid grid-cols-2 gap-4 mt-6 pt-6 border-t border-white/20">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-white/20 rounded-lg flex items-center justify-center">
              <Users size={20} />
            </div>
            <div>
              <p className="text-sm opacity-80">Usuarios</p>
              <p className="font-semibold">
                {suscripcion?.usuariosActuales}
                {suscripcion?.maxUsuarios ? ` / ${suscripcion.maxUsuarios}` : ' / Ilimitado'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-white/20 rounded-lg flex items-center justify-center">
              <Package size={20} />
            </div>
            <div>
              <p className="text-sm opacity-80">Productos</p>
              <p className="font-semibold">
                {suscripcion?.productosActuales}
                {suscripcion?.maxProductos ? ` / ${suscripcion.maxProductos}` : ' / Ilimitado'}
              </p>
            </div>
          </div>
        </div>

        {/* Cambio pendiente */}
        {suscripcion?.planPendienteNombre && (
          <div className="mt-4 p-3 bg-yellow-500/20 rounded-lg flex items-center gap-2">
            <AlertTriangle size={18} />
            <span className="text-sm">
              Cambio a <strong>{suscripcion.planPendienteNombre}</strong> programado para el proximo ciclo
            </span>
          </div>
        )}
      </div>

      {/* Toggle periodo */}
      <div className="flex justify-center">
        <div className="bg-gray-100 p-1 rounded-lg inline-flex">
          <button
            onClick={() => setPeriodoFacturacion('mensual')}
            className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
              periodoFacturacion === 'mensual'
                ? 'bg-white text-gray-900 shadow-sm'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            Mensual
          </button>
          <button
            onClick={() => setPeriodoFacturacion('anual')}
            className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
              periodoFacturacion === 'anual'
                ? 'bg-white text-gray-900 shadow-sm'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            Anual
            <span className="ml-1 text-xs text-green-600 font-semibold">-17%</span>
          </button>
        </div>
      </div>

      {/* Grid de planes */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {planes.map((plan) => (
          <div
            key={plan.id}
            className={`relative bg-white rounded-xl border-2 transition-all ${
              plan.esPlanActual
                ? 'border-blue-600 shadow-lg shadow-blue-100'
                : 'border-gray-200 hover:border-gray-300 hover:shadow-md'
            }`}
          >
            {plan.esPlanActual && (
              <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-1 bg-blue-600 text-white text-xs font-medium rounded-full">
                Plan actual
              </div>
            )}

            <div className="p-6">
              <h3 className="text-lg font-bold text-gray-900 mb-1">{plan.nombre}</h3>
              <p className="text-sm text-gray-500 mb-4">{plan.descripcion}</p>

              <div className="mb-6">
                <span className="text-3xl font-bold text-gray-900">
                  {formatearPrecio(
                    periodoFacturacion === 'anual' ? plan.precioAnual / 12 : plan.precioMensual
                  )}
                </span>
                <span className="text-gray-500">/mes</span>
                {periodoFacturacion === 'anual' && plan.ahorroAnual > 0 && (
                  <p className="text-sm text-green-600 font-medium mt-1">
                    Ahorras {formatearPrecio(plan.ahorroAnual)} al ano
                  </p>
                )}
              </div>

              <ul className="space-y-3 mb-6">
                <li className="flex items-center gap-2 text-sm text-gray-600">
                  <Users size={16} className="text-gray-400" />
                  {plan.maxUsuarios ? `${plan.maxUsuarios} usuarios` : 'Usuarios ilimitados'}
                </li>
                <li className="flex items-center gap-2 text-sm text-gray-600">
                  <Package size={16} className="text-gray-400" />
                  {plan.maxProductos ? `${plan.maxProductos} productos` : 'Productos ilimitados'}
                </li>
                {plan.modulos.slice(0, 4).map((modulo, idx) => (
                  <li key={idx} className="flex items-center gap-2 text-sm text-gray-600">
                    <Check size={16} className="text-green-500" />
                    {modulo}
                  </li>
                ))}
                {plan.modulos.length > 4 && (
                  <li className="text-sm text-blue-600 font-medium">
                    +{plan.modulos.length - 4} modulos mas
                  </li>
                )}
              </ul>

              {plan.esPlanActual ? (
                <button
                  disabled
                  className="w-full py-2.5 px-4 bg-gray-100 text-gray-500 rounded-lg font-medium cursor-not-allowed"
                >
                  Plan actual
                </button>
              ) : (
                <button
                  onClick={() => handleSeleccionarPlan(plan)}
                  className={`w-full py-2.5 px-4 rounded-lg font-medium flex items-center justify-center gap-2 transition-colors ${
                    plan.esUpgrade
                      ? 'bg-blue-600 text-white hover:bg-blue-700'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  {plan.esUpgrade ? (
                    <>
                      <TrendingUp size={18} />
                      Mejorar plan
                    </>
                  ) : (
                    <>
                      <TrendingDown size={18} />
                      Cambiar plan
                    </>
                  )}
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Modal de confirmacion */}
      {mostrarModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl max-w-md w-full max-h-[90vh] overflow-y-auto">
            {!mostrarCheckout ? (
              <>
                <div className="p-6 border-b border-gray-200">
                  <div className="flex items-center gap-2 mb-2">
                    <Sparkles className="text-blue-600" size={24} />
                    <h3 className="text-lg font-bold text-gray-900">Confirmar cambio de plan</h3>
                  </div>
                  <p className="text-sm text-gray-500">
                    {planSeleccionado?.esUpgrade
                      ? 'Vas a mejorar tu plan'
                      : 'Vas a cambiar a un plan diferente'}
                  </p>
                </div>

                <div className="p-6 space-y-4">
                  {resumenMutation.isPending ? (
                    <div className="flex items-center justify-center py-8">
                      <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-blue-600"></div>
                    </div>
                  ) : resumenCambio ? (
                    <>
                      {/* Resumen del cambio */}
                      <div className="flex items-center gap-4 p-4 bg-gray-50 rounded-lg">
                        <div className="text-center flex-1">
                          <p className="text-sm text-gray-500">Actual</p>
                          <p className="font-semibold">{resumenCambio.planActual}</p>
                          <p className="text-sm text-gray-600">
                            {formatearPrecio(resumenCambio.precioActual)}
                          </p>
                        </div>
                        <ArrowRight className="text-gray-400" size={24} />
                        <div className="text-center flex-1">
                          <p className="text-sm text-gray-500">Nuevo</p>
                          <p className="font-semibold text-blue-600">{resumenCambio.nuevoPlan}</p>
                          <p className="text-sm text-gray-600">
                            {formatearPrecio(resumenCambio.precioNuevo)}
                          </p>
                        </div>
                      </div>

                      {/* Diferencia */}
                      {resumenCambio.diferencia !== null && resumenCambio.diferencia !== 0 && (
                        <div
                          className={`p-3 rounded-lg ${
                            resumenCambio.diferencia > 0
                              ? 'bg-blue-50 text-blue-700'
                              : 'bg-green-50 text-green-700'
                          }`}
                        >
                          <p className="text-sm font-medium">
                            {resumenCambio.diferencia > 0
                              ? `Pagaras ${formatearPrecio(resumenCambio.diferencia)} adicionales`
                              : `Ahorraras ${formatearPrecio(Math.abs(resumenCambio.diferencia))}`}
                          </p>
                        </div>
                      )}

                      {/* Fecha efectiva */}
                      <div className="flex items-center gap-2 text-sm text-gray-600">
                        <Calendar size={16} />
                        <span>
                          {resumenCambio.tipoOperacion === 'downgrade'
                            ? `El cambio aplicara el ${formatearFecha(resumenCambio.fechaEfectiva)}`
                            : 'El cambio aplicara inmediatamente'}
                        </span>
                      </div>

                      {/* Beneficios nuevos */}
                      {resumenCambio.beneficiosNuevos.length > 0 && (
                        <div>
                          <p className="text-sm font-medium text-gray-700 mb-2">
                            Nuevos beneficios:
                          </p>
                          <ul className="space-y-1">
                            {resumenCambio.beneficiosNuevos.map((b, i) => (
                              <li key={i} className="flex items-center gap-2 text-sm text-green-600">
                                <Check size={14} />
                                {b}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {/* Beneficios perdidos */}
                      {resumenCambio.beneficiosPerdidos.length > 0 && (
                        <div>
                          <p className="text-sm font-medium text-gray-700 mb-2">
                            Perderas acceso a:
                          </p>
                          <ul className="space-y-1">
                            {resumenCambio.beneficiosPerdidos.map((b, i) => (
                              <li key={i} className="flex items-center gap-2 text-sm text-red-600">
                                <AlertTriangle size={14} />
                                {b}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {/* Advertencias */}
                      {resumenCambio.advertencias.length > 0 && (
                        <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                          <p className="text-sm font-medium text-yellow-800 mb-2">
                            Ten en cuenta:
                          </p>
                          <ul className="space-y-1">
                            {resumenCambio.advertencias.map((a, i) => (
                              <li key={i} className="flex items-start gap-2 text-sm text-yellow-700">
                                <AlertTriangle size={14} className="mt-0.5 flex-shrink-0" />
                                {a}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </>
                  ) : null}
                </div>

                <div className="p-6 border-t border-gray-200 flex gap-3">
                  <button
                    onClick={handleCerrarModal}
                    className="flex-1 py-2.5 px-4 border border-gray-300 text-gray-700 rounded-lg font-medium hover:bg-gray-50 transition-colors"
                  >
                    Cancelar
                  </button>
                  <button
                    onClick={handleConfirmarCambio}
                    disabled={cambiarPlanMutation.isPending || !resumenCambio}
                    className="flex-1 py-2.5 px-4 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition-colors disabled:opacity-50"
                  >
                    {cambiarPlanMutation.isPending ? 'Procesando...' : 'Continuar'}
                  </button>
                </div>
              </>
            ) : (
              /* Checkout de Wompi */
              datosPago?.datosCheckout && (
                <WompiCheckout
                  datos={datosPago.datosCheckout}
                  referencia={datosPago.referenciaTransaccion || ''}
                  descripcion={datosPago.descripcionCargo || `Upgrade a ${planSeleccionado?.nombre}`}
                  onExito={handlePagoExitoso}
                  onCancelar={handleCerrarModal}
                  onError={(error) => notificar.error(error)}
                />
              )
            )}
          </div>
        </div>
      )}
    </div>
  );
}
