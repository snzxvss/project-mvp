// Pagina principal del Chat IA

import { useState } from 'react';
import { Plus, Sparkles, Zap, X, Check, Users, Package, TrendingUp, ArrowRight, Calendar, Bot, Search, ShoppingCart, BarChart3, Crown } from 'lucide-react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/features/auth/AuthContext';
import { useChat } from './hooks/useChat';
import { ChatMessage, ChatInput, ChatWelcome, ChatLoading } from './components';
import { suscripcionService } from '@/services/suscripcionService';
import { queryKeys } from '@/lib/queryClient';
import { getErrorMessage } from '@/lib/api';
import { notificar } from '@/lib/toast';
import { WompiCheckout } from '@/features/configuracion/components/WompiCheckout';
import type { PlanDisponibleDto, ResumenCambioDto, CambiarPlanResponseDto } from '@/types';

export function ChatPage() {
  const { usuario, refrescarUsuario } = useAuth();
  const { messages, isLoading, enviarMensaje, nuevaSesion, messagesEndRef } = useChat();
  const queryClient = useQueryClient();

  // Estado para modal de planes
  const [mostrarModalPlanes, setMostrarModalPlanes] = useState(false);
  const [periodoFacturacion, setPeriodoFacturacion] = useState<'mensual' | 'anual'>('mensual');
  const [planSeleccionado, setPlanSeleccionado] = useState<PlanDisponibleDto | null>(null);
  const [resumenCambio, setResumenCambio] = useState<ResumenCambioDto | null>(null);
  const [datosPago, setDatosPago] = useState<CambiarPlanResponseDto | null>(null);
  const [mostrarCheckout, setMostrarCheckout] = useState(false);
  const [mostrarConfirmacion, setMostrarConfirmacion] = useState(false);

  // Query para obtener planes
  const { data: planesData, isLoading: cargandoPlanes } = useQuery({
    queryKey: [...queryKeys.suscripcion, 'planes'],
    queryFn: suscripcionService.obtenerPlanesDisponibles,
    enabled: mostrarModalPlanes,
  });

  // Mutations
  const resumenMutation = useMutation({
    mutationFn: ({ planId, periodo }: { planId: number; periodo: string }) =>
      suscripcionService.obtenerResumenCambio(planId, periodo),
    onSuccess: (data) => {
      setResumenCambio(data);
      setMostrarConfirmacion(true);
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
        notificar.exito(data.mensaje);
        cerrarModal();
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
        cerrarModal();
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

  const handleEnviar = (texto: string) => {
    if (texto.trim() && !isLoading) {
      enviarMensaje(texto);
    }
  };

  const handleSeleccionarPlan = (plan: PlanDisponibleDto) => {
    if (plan.esPlanActual) return;
    setPlanSeleccionado(plan);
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

  const cerrarModal = () => {
    setMostrarModalPlanes(false);
    setPlanSeleccionado(null);
    setResumenCambio(null);
    setDatosPago(null);
    setMostrarCheckout(false);
    setMostrarConfirmacion(false);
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

  // Verificar acceso segun plan (solo Pro y Enterprise tienen acceso)
  const planUsuario = usuario?.tenantPlan?.toLowerCase() || '';
  const tieneAcceso = planUsuario === 'pro' || planUsuario === 'enterprise';

  const planes = planesData?.planes || [];

  // Caracteristicas del asistente IA
  const caracteristicasIA = [
    {
      icon: Search,
      titulo: 'Consultas inteligentes',
      descripcion: 'Busca productos por nombre, codigo o descripcion usando lenguaje natural'
    },
    {
      icon: ShoppingCart,
      titulo: 'Crea pedidos por chat',
      descripcion: 'Genera pedidos completos solo conversando con el asistente'
    },
    {
      icon: BarChart3,
      titulo: 'Analisis de inventario',
      descripcion: 'Obtén reportes de stock bajo, productos mas vendidos y tendencias'
    },
    {
      icon: Bot,
      titulo: 'Respuestas instantaneas',
      descripcion: 'Consulta precios, existencias y datos de clientes en segundos'
    }
  ];

  if (!tieneAcceso) {
    return (
      <>
        <div className="h-full bg-gray-50 overflow-auto">
          {/* Hero Section */}
          <div className="bg-blue-600 text-white">
            <div className="max-w-4xl mx-auto px-6 py-12 text-center">
              <div className="inline-flex items-center gap-2 px-4 py-2 bg-blue-500 rounded-full text-sm font-medium mb-6">
                <Crown className="h-4 w-4" />
                Funcionalidad Premium
              </div>
              <h1 className="text-3xl md:text-4xl font-bold mb-4">
                Asistente IA para tu Inventario
              </h1>
              <p className="text-lg text-blue-100 max-w-2xl mx-auto mb-8">
                Consulta stock, crea pedidos y analiza tu negocio usando lenguaje natural.
                Tu asistente personal que entiende tu inventario.
              </p>
              <button
                onClick={() => setMostrarModalPlanes(true)}
                className="inline-flex items-center gap-2 px-8 py-4 bg-white text-blue-600 rounded-xl font-bold text-lg hover:bg-blue-50 transition-colors shadow-lg"
              >
                <Zap className="h-5 w-5" />
                Actualizar a Pro
              </button>
              <p className="text-sm text-blue-200 mt-4">
                Disponible en planes Pro y Enterprise
              </p>
            </div>
          </div>

          {/* Features Grid */}
          <div className="max-w-4xl mx-auto px-6 py-12">
            <h2 className="text-xl font-bold text-gray-900 text-center mb-8">
              ¿Que puedes hacer con el Asistente IA?
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {caracteristicasIA.map((feature, idx) => (
                <div
                  key={idx}
                  className="bg-white rounded-xl border border-gray-200 p-6 hover:shadow-md transition-shadow"
                >
                  <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center mb-4">
                    <feature.icon className="h-6 w-6 text-blue-600" />
                  </div>
                  <h3 className="font-bold text-gray-900 mb-2">{feature.titulo}</h3>
                  <p className="text-gray-600 text-sm">{feature.descripcion}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Example Chat Preview */}
          <div className="bg-gray-100 border-t border-gray-200">
            <div className="max-w-4xl mx-auto px-6 py-12">
              <h2 className="text-xl font-bold text-gray-900 text-center mb-8">
                Asi de facil es usarlo
              </h2>
              <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden max-w-lg mx-auto">
                {/* Chat mockup */}
                <div className="bg-gray-50 px-4 py-3 border-b border-gray-200 flex items-center gap-2">
                  <Bot className="h-5 w-5 text-blue-600" />
                  <span className="font-medium text-gray-900">Asistente IA</span>
                </div>
                <div className="p-4 space-y-4">
                  {/* User message */}
                  <div className="flex justify-end">
                    <div className="bg-blue-600 text-white px-4 py-2 rounded-xl rounded-br-md max-w-[80%]">
                      ¿Cuanto cemento tengo en stock?
                    </div>
                  </div>
                  {/* Bot response */}
                  <div className="flex justify-start">
                    <div className="bg-gray-100 text-gray-800 px-4 py-2 rounded-xl rounded-bl-md max-w-[80%]">
                      Tienes 145 bultos de Cemento Argos x50kg en stock. El precio actual es $28,500 COP.
                    </div>
                  </div>
                  {/* User message */}
                  <div className="flex justify-end">
                    <div className="bg-blue-600 text-white px-4 py-2 rounded-xl rounded-br-md max-w-[80%]">
                      Crea un pedido de 20 bultos para Juan Perez
                    </div>
                  </div>
                  {/* Bot response */}
                  <div className="flex justify-start">
                    <div className="bg-gray-100 text-gray-800 px-4 py-2 rounded-xl rounded-bl-md max-w-[80%]">
                      Pedido #1247 creado para Juan Perez. Total: $570,000 COP. ¿Deseas confirmarlo?
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom CTA */}
          <div className="max-w-4xl mx-auto px-6 py-12 text-center">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">
              Empieza a usar el Asistente IA hoy
            </h2>
            <p className="text-gray-600 mb-6">
              Mejora tu productividad y atiende a tus clientes mas rapido
            </p>
            <button
              onClick={() => setMostrarModalPlanes(true)}
              className="inline-flex items-center gap-2 px-8 py-4 bg-blue-600 text-white rounded-xl font-bold text-lg hover:bg-blue-700 transition-colors"
            >
              <Sparkles className="h-5 w-5" />
              Ver planes y precios
            </button>
          </div>
        </div>

        {/* Modal de planes */}
        {mostrarModalPlanes && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
              {!mostrarConfirmacion && !mostrarCheckout ? (
                <>
                  {/* Header del modal */}
                  <div className="p-6 border-b border-gray-200 flex items-center justify-between sticky top-0 bg-white">
                    <div>
                      <h2 className="text-xl font-bold text-gray-900">Elige tu plan</h2>
                      <p className="text-sm text-gray-500 mt-1">
                        Desbloquea el Asistente IA y mas funcionalidades
                      </p>
                    </div>
                    <button
                      onClick={cerrarModal}
                      className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg"
                    >
                      <X size={20} />
                    </button>
                  </div>

                  {/* Toggle periodo */}
                  <div className="flex justify-center py-4 border-b border-gray-100">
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
                  <div className="p-6">
                    {cargandoPlanes ? (
                      <div className="flex items-center justify-center py-12">
                        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-blue-600"></div>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        {planes.map((plan) => {
                          const esPlanConIA = plan.codigo === 'pro' || plan.codigo === 'enterprise';
                          return (
                            <div
                              key={plan.id}
                              className={`relative bg-white rounded-xl border-2 transition-all ${
                                plan.esPlanActual
                                  ? 'border-blue-600 shadow-md'
                                  : esPlanConIA
                                  ? 'border-blue-200 hover:border-blue-400 hover:shadow-md'
                                  : 'border-gray-200 hover:border-gray-300'
                              }`}
                            >
                              {plan.esPlanActual && (
                                <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-1 bg-blue-600 text-white text-xs font-medium rounded-full">
                                  Plan actual
                                </div>
                              )}
                              {esPlanConIA && !plan.esPlanActual && (
                                <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-1 bg-green-600 text-white text-xs font-medium rounded-full flex items-center gap-1">
                                  <Sparkles size={12} />
                                  Con IA
                                </div>
                              )}

                              <div className="p-5">
                                <h3 className="text-lg font-bold text-gray-900 mb-1">{plan.nombre}</h3>
                                <p className="text-sm text-gray-500 mb-4 line-clamp-2">{plan.descripcion}</p>

                                <div className="mb-4">
                                  <span className="text-2xl font-bold text-gray-900">
                                    {formatearPrecio(
                                      periodoFacturacion === 'anual' ? plan.precioAnual / 12 : plan.precioMensual
                                    )}
                                  </span>
                                  <span className="text-gray-500 text-sm">/mes</span>
                                  {periodoFacturacion === 'anual' && plan.ahorroAnual > 0 && (
                                    <p className="text-xs text-green-600 font-medium mt-1">
                                      Ahorras {formatearPrecio(plan.ahorroAnual)}/ano
                                    </p>
                                  )}
                                </div>

                                <ul className="space-y-2 mb-4 text-sm">
                                  <li className="flex items-center gap-2 text-gray-600">
                                    <Users size={14} className="text-gray-400" />
                                    {plan.maxUsuarios ? `${plan.maxUsuarios} usuarios` : 'Ilimitados'}
                                  </li>
                                  <li className="flex items-center gap-2 text-gray-600">
                                    <Package size={14} className="text-gray-400" />
                                    {plan.maxProductos ? `${plan.maxProductos} productos` : 'Ilimitados'}
                                  </li>
                                  {plan.modulos.slice(0, 3).map((modulo, idx) => (
                                    <li key={idx} className="flex items-center gap-2 text-gray-600">
                                      <Check size={14} className="text-green-500" />
                                      {modulo}
                                    </li>
                                  ))}
                                  {plan.modulos.length > 3 && (
                                    <li className="text-xs text-blue-600 font-medium pl-5">
                                      +{plan.modulos.length - 3} mas
                                    </li>
                                  )}
                                </ul>

                                {plan.esPlanActual ? (
                                  <button
                                    disabled
                                    className="w-full py-2 px-4 bg-gray-100 text-gray-500 rounded-lg text-sm font-medium cursor-not-allowed"
                                  >
                                    Plan actual
                                  </button>
                                ) : (
                                  <button
                                    onClick={() => handleSeleccionarPlan(plan)}
                                    disabled={resumenMutation.isPending}
                                    className={`w-full py-2 px-4 rounded-lg text-sm font-medium flex items-center justify-center gap-2 transition-colors ${
                                      esPlanConIA
                                        ? 'bg-blue-600 text-white hover:bg-blue-700'
                                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                                    }`}
                                  >
                                    {resumenMutation.isPending && planSeleccionado?.id === plan.id ? (
                                      'Cargando...'
                                    ) : (
                                      <>
                                        <TrendingUp size={16} />
                                        {plan.esUpgrade ? 'Mejorar' : 'Seleccionar'}
                                      </>
                                    )}
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </>
              ) : mostrarConfirmacion && !mostrarCheckout ? (
                /* Confirmacion de cambio */
                <>
                  <div className="p-6 border-b border-gray-200 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Sparkles className="text-blue-600" size={24} />
                      <h3 className="text-lg font-bold text-gray-900">Confirmar cambio de plan</h3>
                    </div>
                    <button
                      onClick={cerrarModal}
                      className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg"
                    >
                      <X size={20} />
                    </button>
                  </div>

                  <div className="p-6 space-y-4">
                    {resumenCambio && (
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
                      </>
                    )}
                  </div>

                  <div className="p-6 border-t border-gray-200 flex gap-3">
                    <button
                      onClick={() => {
                        setMostrarConfirmacion(false);
                        setPlanSeleccionado(null);
                        setResumenCambio(null);
                      }}
                      className="flex-1 py-2.5 px-4 border border-gray-300 text-gray-700 rounded-lg font-medium hover:bg-gray-50"
                    >
                      Volver
                    </button>
                    <button
                      onClick={handleConfirmarCambio}
                      disabled={cambiarPlanMutation.isPending}
                      className="flex-1 py-2.5 px-4 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 disabled:opacity-50"
                    >
                      {cambiarPlanMutation.isPending ? 'Procesando...' : 'Continuar al pago'}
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
                    onCancelar={cerrarModal}
                    onError={(error) => notificar.error(error)}
                  />
                )
              )}
            </div>
          </div>
        )}
      </>
    );
  }

  return (
    <div className="flex flex-col h-[calc(100vh-8rem)] min-h-[500px] bg-white rounded-xl border border-gray-200 overflow-hidden">
      {/* Toolbar */}
      {messages.length > 0 && (
        <div className="flex-shrink-0 px-4 py-2 border-b border-gray-100 flex justify-end">
          <button
            onClick={nuevaSesion}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <Plus className="h-4 w-4" />
            Nueva conversacion
          </button>
        </div>
      )}

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto">
        {messages.length === 0 ? (
          <ChatWelcome onSuggestionClick={handleEnviar} />
        ) : (
          <div className="px-4 lg:px-6 py-4 space-y-4">
            {messages.map((msg) => (
              <ChatMessage key={msg.id} message={msg} />
            ))}
            {isLoading && <ChatLoading />}
            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* Input Area */}
      <div className="flex-shrink-0">
        <ChatInput onSend={handleEnviar} disabled={isLoading} />
        {/* Aviso de beta sutil */}
        <div className="px-4 py-2 text-center text-xs text-gray-400">
          Version beta - Verifica la informacion importante
        </div>
      </div>
    </div>
  );
}
