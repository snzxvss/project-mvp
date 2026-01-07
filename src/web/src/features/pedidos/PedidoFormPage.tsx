import { useState, useCallback } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  Save,
  Search,
  Plus,
  Minus,
  Trash2,
  ShoppingCart,
  User,
  UserCheck,
  UserPlus,
  Loader2,
} from 'lucide-react';
import { pedidoService } from '@/services/pedidoService';
import { clienteService } from '@/services/clienteService';
import { productoService } from '@/services/productoService';
import { queryKeys } from '@/lib/queryClient';
import { PedidoCrearDto, PedidoDetalleCrearDto, ClienteDto, ProductoDto } from '@/types';
import { getErrorMessage } from '@/lib/api';
import { notificar } from '@/lib/toast';

interface ItemCarrito extends PedidoDetalleCrearDto {
  producto: ProductoDto;
}

interface DatosClienteInline {
  tipoCliente: string;
  tipoDocumento: string;
  documento: string;
  nombre: string;
  telefono: string;
  direccion: string;
}

export function PedidoFormPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  // Estado del cliente
  const [documentoBusqueda, setDocumentoBusqueda] = useState('');
  const [buscandoCliente, setBuscandoCliente] = useState(false);
  const [clienteEncontrado, setClienteEncontrado] = useState<ClienteDto | null>(null);
  const [clienteNuevo, setClienteNuevo] = useState(false);
  const [datosCliente, setDatosCliente] = useState<DatosClienteInline>({
    tipoCliente: 'persona',
    tipoDocumento: 'CC',
    documento: '',
    nombre: '',
    telefono: '',
    direccion: '',
  });

  // Productos
  const [productoBusqueda, setProductoBusqueda] = useState('');
  const [mostrarProductos, setMostrarProductos] = useState(false);

  // Carrito
  const [items, setItems] = useState<ItemCarrito[]>([]);
  const [notas, setNotas] = useState('');

  // Queries
  const { data: productosData } = useQuery({
    queryKey: ['productos-busqueda-pedido', productoBusqueda],
    queryFn: () => productoService.obtenerTodos({ tamanoPagina: 50 }),
    enabled: mostrarProductos,
  });

  const crearMutation = useMutation({
    mutationFn: (dto: PedidoCrearDto) => pedidoService.crear(dto),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.pedidos });
      await queryClient.invalidateQueries({ queryKey: queryKeys.productos });
      notificar.exito('Pedido creado exitosamente');
      navigate('/pedidos');
    },
    onError: (error) => {
      notificar.error(getErrorMessage(error));
    },
  });

  // Buscar cliente por documento
  const buscarClientePorDocumento = useCallback(async () => {
    if (!documentoBusqueda.trim()) return;

    setBuscandoCliente(true);
    try {
      const cliente = await clienteService.obtenerPorDocumento(documentoBusqueda.trim());
      if (cliente) {
        setClienteEncontrado(cliente);
        setClienteNuevo(false);
        // Pre-llenar datos del cliente encontrado
        setDatosCliente({
          tipoCliente: cliente.tipoCliente || 'persona',
          tipoDocumento: cliente.tipoDocumento || 'CC',
          documento: cliente.documento || documentoBusqueda,
          nombre: cliente.nombre,
          telefono: cliente.telefono || '',
          direccion: cliente.direccion || '',
        });
      } else {
        setClienteEncontrado(null);
        setClienteNuevo(true);
        // Preparar para nuevo cliente
        setDatosCliente((prev) => ({
          ...prev,
          documento: documentoBusqueda.trim(),
        }));
      }
    } catch {
      setClienteEncontrado(null);
      setClienteNuevo(true);
    } finally {
      setBuscandoCliente(false);
    }
  }, [documentoBusqueda]);

  const limpiarCliente = () => {
    setDocumentoBusqueda('');
    setClienteEncontrado(null);
    setClienteNuevo(false);
    setDatosCliente({
      tipoCliente: 'persona',
      tipoDocumento: 'CC',
      documento: '',
      nombre: '',
      telefono: '',
      direccion: '',
    });
  };

  const handleDatosClienteChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setDatosCliente((prev) => ({ ...prev, [name]: value }));
  };

  const agregarProducto = (producto: ProductoDto) => {
    const existente = items.find((i) => i.productoId === producto.id);
    if (existente) {
      setItems(
        items.map((i) =>
          i.productoId === producto.id ? { ...i, cantidad: i.cantidad + 1 } : i
        )
      );
    } else {
      setItems([
        ...items,
        {
          productoId: producto.id,
          cantidad: 1,
          precioUnitario: producto.precioVenta,
          descuento: 0,
          producto,
        },
      ]);
    }
    setProductoBusqueda('');
    setMostrarProductos(false);
  };

  const actualizarCantidad = (productoId: number, cantidad: number) => {
    if (cantidad <= 0) {
      setItems(items.filter((i) => i.productoId !== productoId));
    } else {
      setItems(
        items.map((i) => (i.productoId === productoId ? { ...i, cantidad } : i))
      );
    }
  };

  const eliminarItem = (productoId: number) => {
    setItems(items.filter((i) => i.productoId !== productoId));
  };

  const calcularSubtotal = () => {
    return items.reduce(
      (acc, item) => acc + (item.precioUnitario || 0) * item.cantidad - (item.descuento || 0),
      0
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (items.length === 0) return;

    const dto: PedidoCrearDto = {
      // Si hay cliente encontrado, usar su ID
      clienteId: clienteEncontrado?.id,
      // Si es cliente nuevo, enviar datos inline
      ...(clienteNuevo && {
        tipoCliente: datosCliente.tipoCliente,
        tipoDocumento: datosCliente.tipoDocumento,
        documento: datosCliente.documento || undefined,
        clienteNombre: datosCliente.nombre || undefined,
        clienteTelefono: datosCliente.telefono || undefined,
        clienteDireccion: datosCliente.direccion || undefined,
      }),
      direccionEntrega: datosCliente.direccion || undefined,
      notas: notas || undefined,
      detalles: items.map((i) => ({
        productoId: i.productoId,
        cantidad: i.cantidad,
        precioUnitario: i.precioUnitario,
        descuento: i.descuento,
      })),
    };

    crearMutation.mutate(dto);
  };

  const formatCurrency = (value: number) =>
    new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      minimumFractionDigits: 0,
    }).format(value);

  const productosFiltrados = productosData?.items.filter(
    (p) =>
      (p.nombre.toLowerCase().includes(productoBusqueda.toLowerCase()) ||
        p.codigo.toLowerCase().includes(productoBusqueda.toLowerCase())) &&
      p.stockActual > 0
  );

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link
          to="/pedidos"
          className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
        >
          <ArrowLeft size={20} />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Nuevo Pedido</h1>
          <p className="text-gray-600">Crea un nuevo pedido para un cliente</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Cliente */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <User size={20} />
            Cliente
          </h2>

          {/* Busqueda por documento */}
          {!clienteEncontrado && !clienteNuevo && (
            <div className="space-y-4">
              <div className="flex gap-2">
                <div className="flex-1">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Cedula / NIT
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={documentoBusqueda}
                      onChange={(e) => setDocumentoBusqueda(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), buscarClientePorDocumento())}
                      placeholder="Ingresa cedula o NIT..."
                      className="flex-1 px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                    <button
                      type="button"
                      onClick={buscarClientePorDocumento}
                      disabled={buscandoCliente || !documentoBusqueda.trim()}
                      className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 flex items-center gap-2"
                    >
                      {buscandoCliente ? (
                        <Loader2 size={18} className="animate-spin" />
                      ) : (
                        <Search size={18} />
                      )}
                      Buscar
                    </button>
                  </div>
                </div>
              </div>
              <p className="text-sm text-gray-500">
                Busca un cliente existente por su cedula/NIT o deja vacio para cliente ocasional
              </p>
              <button
                type="button"
                onClick={() => setClienteNuevo(true)}
                className="text-sm text-blue-600 hover:text-blue-700 flex items-center gap-1"
              >
                <UserPlus size={16} />
                Crear cliente nuevo sin documento
              </button>
            </div>
          )}

          {/* Cliente encontrado */}
          {clienteEncontrado && (
            <div className="space-y-4">
              <div className="flex items-center justify-between p-4 bg-green-50 border border-green-200 rounded-lg">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 bg-green-100 rounded-full flex items-center justify-center">
                    <UserCheck size={20} className="text-green-600" />
                  </div>
                  <div>
                    <p className="font-medium text-gray-900">{clienteEncontrado.nombre}</p>
                    <p className="text-sm text-gray-600">
                      {clienteEncontrado.tipoDocumento}: {clienteEncontrado.documento}
                      {clienteEncontrado.telefono && ` | Tel: ${clienteEncontrado.telefono}`}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={limpiarCliente}
                  className="px-3 py-1 text-sm text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                >
                  Cambiar
                </button>
              </div>
            </div>
          )}

          {/* Formulario cliente nuevo */}
          {clienteNuevo && !clienteEncontrado && (
            <div className="space-y-4">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2 text-blue-600">
                  <UserPlus size={18} />
                  <span className="font-medium">Nuevo cliente</span>
                </div>
                <button
                  type="button"
                  onClick={limpiarCliente}
                  className="text-sm text-gray-500 hover:text-gray-700"
                >
                  Cancelar
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Tipo de cliente
                  </label>
                  <select
                    name="tipoCliente"
                    value={datosCliente.tipoCliente}
                    onChange={handleDatosClienteChange}
                    className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  >
                    <option value="persona">Persona Natural</option>
                    <option value="empresa">Empresa</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Tipo de documento
                  </label>
                  <select
                    name="tipoDocumento"
                    value={datosCliente.tipoDocumento}
                    onChange={handleDatosClienteChange}
                    className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  >
                    <option value="CC">Cedula de Ciudadania (CC)</option>
                    <option value="NIT">NIT</option>
                    <option value="CE">Cedula de Extranjeria (CE)</option>
                    <option value="PAS">Pasaporte</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Numero de documento
                  </label>
                  <input
                    type="text"
                    name="documento"
                    value={datosCliente.documento}
                    onChange={handleDatosClienteChange}
                    placeholder="Numero de documento..."
                    className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Nombre completo *
                  </label>
                  <input
                    type="text"
                    name="nombre"
                    value={datosCliente.nombre}
                    onChange={handleDatosClienteChange}
                    placeholder="Nombre del cliente..."
                    className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    required={clienteNuevo}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Telefono
                  </label>
                  <input
                    type="tel"
                    name="telefono"
                    value={datosCliente.telefono}
                    onChange={handleDatosClienteChange}
                    placeholder="Numero de telefono..."
                    className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Direccion
                  </label>
                  <input
                    type="text"
                    name="direccion"
                    value={datosCliente.direccion}
                    onChange={handleDatosClienteChange}
                    placeholder="Direccion de entrega..."
                    className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Productos */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <ShoppingCart size={20} />
            Productos
          </h2>

          {/* Buscar producto */}
          <div className="relative mb-4">
            <div className="flex items-center gap-2 border border-gray-300 rounded-lg px-3 py-2">
              <Search size={18} className="text-gray-400" />
              <input
                type="text"
                value={productoBusqueda}
                onChange={(e) => setProductoBusqueda(e.target.value)}
                onFocus={() => setMostrarProductos(true)}
                placeholder="Buscar producto por nombre o codigo..."
                className="flex-1 border-none outline-none text-sm"
              />
            </div>
            {mostrarProductos && productosFiltrados && (
              <div className="absolute z-10 w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg max-h-64 overflow-auto">
                {productosFiltrados.length === 0 ? (
                  <p className="p-3 text-sm text-gray-500">No se encontraron productos</p>
                ) : (
                  productosFiltrados.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => agregarProducto(p)}
                      className="w-full px-3 py-2 text-left hover:bg-gray-50 flex items-center justify-between"
                    >
                      <div>
                        <p className="font-medium text-gray-900">{p.nombre}</p>
                        <p className="text-sm text-gray-500">{p.codigo}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-medium text-gray-900">
                          {formatCurrency(p.precioVenta)}
                        </p>
                        <p className="text-sm text-gray-500">Stock: {p.stockActual}</p>
                      </div>
                    </button>
                  ))
                )}
              </div>
            )}
          </div>

          {/* Items del carrito */}
          {items.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-gray-500">
              <ShoppingCart size={48} className="mb-4 opacity-50" />
              <p>No hay productos en el pedido</p>
              <p className="text-sm">Busca y agrega productos arriba</p>
            </div>
          ) : (
            <div className="space-y-3">
              {items.map((item) => (
                <div
                  key={item.productoId}
                  className="flex items-center gap-4 p-3 bg-gray-50 rounded-lg"
                >
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-gray-900 truncate">
                      {item.producto.nombre}
                    </p>
                    <p className="text-sm text-gray-500">
                      {formatCurrency(item.precioUnitario || 0)} x {item.cantidad}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => actualizarCantidad(item.productoId, item.cantidad - 1)}
                      className="p-1 text-gray-500 hover:text-gray-700 hover:bg-gray-200 rounded"
                    >
                      <Minus size={16} />
                    </button>
                    <span className="w-8 text-center font-medium">{item.cantidad}</span>
                    <button
                      type="button"
                      onClick={() => actualizarCantidad(item.productoId, item.cantidad + 1)}
                      disabled={item.cantidad >= item.producto.stockActual}
                      className="p-1 text-gray-500 hover:text-gray-700 hover:bg-gray-200 rounded disabled:opacity-50"
                    >
                      <Plus size={16} />
                    </button>
                  </div>

                  <div className="text-right min-w-24">
                    <p className="font-semibold text-gray-900">
                      {formatCurrency((item.precioUnitario || 0) * item.cantidad)}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => eliminarItem(item.productoId)}
                    className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg"
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              ))}

              {/* Total */}
              <div className="flex items-center justify-between pt-4 border-t border-gray-200">
                <span className="text-lg font-semibold text-gray-900">Total</span>
                <span className="text-2xl font-bold text-gray-900">
                  {formatCurrency(calcularSubtotal())}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Notas */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Notas</h2>
          <textarea
            value={notas}
            onChange={(e) => setNotas(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            placeholder="Observaciones o instrucciones especiales..."
            rows={3}
          />
        </div>

        {/* Error */}
        {crearMutation.isError && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
            <p className="text-red-600 text-sm">{getErrorMessage(crearMutation.error)}</p>
          </div>
        )}

        {/* Actions */}
        <div className="flex justify-end gap-3">
          <Link
            to="/pedidos"
            className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
          >
            Cancelar
          </Link>
          <button
            type="submit"
            disabled={crearMutation.isPending || items.length === 0}
            className="inline-flex items-center gap-2 px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
          >
            {crearMutation.isPending ? (
              <Loader2 size={18} className="animate-spin" />
            ) : (
              <Save size={18} />
            )}
            {crearMutation.isPending ? 'Creando...' : 'Crear Pedido'}
          </button>
        </div>
      </form>
    </div>
  );
}
