// Tipos comunes de respuesta API
export interface RespuestaDto<T> {
  exito: boolean;
  mensaje?: string;
  data?: T;
  errores?: string[];
}

export interface PaginacionParametros {
  pagina?: number;
  tamanoPagina?: number;
  ordenarPor?: string;
  ascendente?: boolean;
}

export interface PaginacionResultado<T> {
  items: T[];
  totalItems: number;
  totalPaginas: number;
  paginaActual: number;
  tamanoPagina: number;
}

// Auth
export interface LoginDto {
  email: string;
  password: string;
}

export interface RegistroDto {
  nombre: string;
  email: string;
  password: string;
  telefono?: string;
  nombreEmpresa: string;
  nit?: string;
}

export interface AuthRespuestaDto {
  token: string;
  refreshToken: string;
  expiracion: string;
  usuario: UsuarioAutenticado;
}

export interface UsuarioAutenticado {
  id: number;
  email: string;
  nombre: string;
  rol: string;
  avatarUrl?: string;
  tenantId: number;
  tenantNombre: string;
  tenantPlan?: string;
  permisos: string[];
}

export interface RefreshTokenDto {
  refreshToken: string;
}

export interface RegistroRespuestaDto {
  exitoso: boolean;
  mensaje: string;
  email: string;
}

// Productos
export interface ProductoDto {
  id: number;
  codigo: string;
  nombre: string;
  descripcion?: string;
  marca?: string;
  categoriaId?: number;
  categoriaNombre?: string;
  unidadMedida: string;
  precioCosto: number;
  precioVenta: number;
  porcentajeIVA?: number;
  stockActual: number;
  stockMinimo: number;
  stockMaximo?: number;
  imagenUrl?: string;
  estado: string;
  fechaCreacion: string;
}

export interface ProductoCrearDto {
  codigo: string;
  nombre: string;
  descripcion?: string;
  categoriaId: number;
  unidadMedida: string;
  precioCosto: number;
  precioVenta: number;
  stockMinimo: number;
  stockMaximo?: number;
  imagen?: string;
}

export interface ProductoActualizarDto extends ProductoCrearDto {}

// Categorias
export interface CategoriaDto {
  id: number;
  codigo: string;
  nombre: string;
  descripcion?: string;
  orden: number;
  activa: boolean;
  cantidadProductos: number;
}

export interface CategoriaCrearDto {
  codigo: string;
  nombre: string;
  descripcion?: string;
  orden?: number;
}

export interface CategoriaActualizarDto {
  codigo: string;
  nombre: string;
  descripcion?: string;
  orden: number;
  activa?: boolean;
}

// Clientes
export interface ClienteDto {
  id: number;
  tipoDocumento?: string;
  documento?: string;
  nombre: string;
  telefono?: string;
  whatsapp?: string;
  email?: string;
  direccion?: string;
  tipoCliente: string;
  limiteCredito: number;
  saldoPendiente: number;
  activo: boolean;
  fechaCreacion: string;
  ultimaCompra?: string;
}

export interface ClienteCrearDto {
  tipoDocumento?: string;
  documento?: string;
  nombre: string;
  telefono?: string;
  whatsapp?: string;
  email?: string;
  direccion?: string;
  tipoCliente?: string;
  limiteCredito?: number;
}

export interface ClienteSelectDto {
  id: number;
  nombre: string;
  documento?: string;
  telefono?: string;
}

// Pedidos
export interface PedidoDto {
  id: number;
  numeroPedido: string;
  estado: string;
  subtotal: number;
  iva: number;
  descuento: number;
  total: number;
  notas?: string;
  direccionEntrega?: string;
  fechaPedido: string;
  fechaEntrega?: string;
  clienteId?: number;
  clienteNombre?: string;
  clienteTelefono?: string;
  vendedorId?: number;
  vendedorNombre?: string;
  detalles: PedidoDetalleDto[];
}

export interface PedidoDetalleDto {
  id: number;
  productoId: number;
  productoCodigo: string;
  productoNombre: string;
  cantidad: number;
  precioUnitario: number;
  descuento: number;
  subtotal: number;
}

export interface PedidoListadoDto {
  id: number;
  numeroPedido: string;
  estado: string;
  total: number;
  clienteNombre?: string;
  fechaPedido: string;
  cantidadItems: number;
}

export interface PedidoCrearDto {
  // Cliente existente (opcional)
  clienteId?: number;

  // Datos del cliente inline (si no existe, se busca o crea)
  tipoCliente?: string;  // "persona" o "empresa"
  tipoDocumento?: string; // "CC", "NIT", "CE", etc.
  documento?: string;
  clienteNombre?: string;
  clienteTelefono?: string;
  clienteDireccion?: string;

  // Datos del pedido
  direccionEntrega?: string;
  notas?: string;
  detalles: PedidoDetalleCrearDto[];
}

export interface PedidoDetalleCrearDto {
  productoId: number;
  cantidad: number;
  precioUnitario?: number;
  descuento?: number;
}

// Alias para compatibilidad
export type PedidoItemCrearDto = PedidoDetalleCrearDto;

// Movimientos
export interface MovimientoDto {
  id: number;
  tipoMovimiento: string;
  cantidad: number;
  stockAnterior: number;
  stockNuevo: number;
  costoUnitario?: number;
  referencia?: string;
  notas?: string;
  fechaMovimiento: string;
  productoId: number;
  productoCodigo: string;
  productoNombre: string;
  usuarioId?: number;
  usuarioNombre?: string;
  bodegaId?: number;
  bodegaNombre?: string;
}

export interface MovimientoEntradaDto {
  productoId: number;
  cantidad: number;
  costoUnitario?: number;
  referencia?: string;
  notas?: string;
  bodegaId?: number;
}

export interface MovimientoSalidaDto {
  productoId: number;
  cantidad: number;
  referencia?: string;
  notas?: string;
  bodegaId?: number;
}

export interface MovimientoAjusteDto {
  productoId: number;
  nuevoStock: number;
  motivo: string;
  notas?: string;
  bodegaId?: number;
}

// Bodegas
export interface BodegaDto {
  id: number;
  codigo: string;
  nombre: string;
  direccion?: string;
  telefono?: string;
  responsable?: string;
  esPrincipal: boolean;
  activa: boolean;
  cantidadProductos: number;
}

export interface BodegaCrearDto {
  codigo: string;
  nombre: string;
  direccion?: string;
  telefono?: string;
  responsable?: string;
  esPrincipal?: boolean;
}

export interface BodegaActualizarDto {
  codigo: string;
  nombre: string;
  direccion?: string;
  telefono?: string;
  responsable?: string;
  esPrincipal: boolean;
  activa: boolean;
}

export interface BodegaSelectDto {
  id: number;
  nombre: string;
  esPrincipal: boolean;
}

// Dashboard
export interface DashboardResumenDto {
  ventasHoy: number;
  ventasMes: number;
  pedidosPendientes: number;
  productosStockBajo: number;
  clientesNuevosMes: number;
  productosMasVendidos: ProductoVendidoDto[];
  alertas: AlertaDto[];
}

export interface ProductoVendidoDto {
  productoId: number;
  productoNombre: string;
  cantidadVendida: number;
  totalVentas: number;
}

export interface AlertaDto {
  tipo: string;
  mensaje: string;
  productoId?: number;
  productoNombre?: string;
  stock?: number;
  stockMinimo?: number;
}

// Usuarios
export interface UsuarioDto {
  id: number;
  email: string;
  nombre: string;
  telefono?: string;
  avatar?: string;
  rol: string;
  estado: string;
  emailVerificado: boolean;
  ultimoAcceso?: string;
  creadoEn: string;
}

export interface UsuarioCrearDto {
  email: string;
  password: string;
  nombre: string;
  telefono?: string;
  rol: string;
}

export interface CambiarPasswordDto {
  passwordActual: string;
  passwordNuevo: string;
}

// Activacion y recuperacion
export interface ActivarCuentaDto {
  token: string;
  password: string;
}

export interface SolicitarRecuperacionDto {
  email: string;
}

export interface RecuperarPasswordDto {
  token: string;
  passwordNuevo: string;
}

// Inventario / Stock
export interface StockProductoDto {
  id: number;
  codigo: string;
  nombre: string;
  descripcion?: string;
  marca?: string;
  unidadMedida: string;
  precioCosto: number;
  precioVenta: number;
  imagenUrl?: string;
  categoriaId?: number;
  categoriaNombre?: string;
  stockActual: number;
  stockMinimo: number;
  estadoStock: 'ok' | 'bajo' | 'agotado';
}

export interface StockContadoresDto {
  totalProductos: number;
  productosOk: number;
  productosBajo: number;
  productosAgotados: number;
}

export interface StockResultadoDto {
  items: StockProductoDto[];
  totalCount: number;
  pageNumber: number;
  pageSize: number;
  totalPages: number;
  hasPreviousPage: boolean;
  hasNextPage: boolean;
  contadores: StockContadoresDto;
}

// Suscripciones
export interface SuscripcionActualDto {
  id: number;
  planId: number;
  planNombre: string;
  estado: string;
  periodoFacturacion: string;
  fechaInicio: string;
  fechaFin?: string;
  fechaProximoCobro?: string;
  precioActual: number;
  descuentoPorcentaje?: number;
  planPendienteId?: number;
  planPendienteNombre?: string;
  caracteristicas: string[];
  maxUsuarios?: number;
  maxProductos?: number;
  usuariosActuales: number;
  productosActuales: number;
}

export interface PlanDisponibleDto {
  id: number;
  nombre: string;
  descripcion: string;
  precioMensual: number;
  precioAnual: number;
  maxUsuarios?: number;
  maxProductos?: number;
  modulos: string[];
  caracteristicas: string[];
  esPlanActual: boolean;
  esUpgrade: boolean;
  esDowngrade: boolean;
  ahorroAnual: number;
  porcentajeAhorroAnual: number;
}

export interface PlanesDisponiblesDto {
  suscripcionActual: SuscripcionActualDto;
  planes: PlanDisponibleDto[];
}

export interface CambiarPlanRequestDto {
  nuevoPlanId: number;
  periodoFacturacion: string;
}

export interface CambiarPlanResponseDto {
  tipoOperacion: string;
  requierePago: boolean;
  montoAPagar?: number;
  descripcionCargo?: string;
  cambioDiferido: boolean;
  fechaEfectiva: string;
  datosCheckout?: WompiCheckoutDto;
  referenciaTransaccion?: string;
  mensaje: string;
  advertencias: string[];
}

export interface ConfirmarCambioRequestDto {
  transaccionId: string;
  referencia: string;
}

export interface ConfirmarCambioResponseDto {
  exitoso: boolean;
  mensaje: string;
  nuevaSuscripcion?: SuscripcionActualDto;
}

export interface ResumenCambioDto {
  planActual: string;
  nuevoPlan: string;
  tipoOperacion: string;
  precioActual: number;
  precioNuevo: number;
  diferencia?: number;
  periodoFacturacion: string;
  fechaEfectiva: string;
  beneficiosNuevos: string[];
  beneficiosPerdidos: string[];
  advertencias: string[];
}

// Wompi
export interface WompiCheckoutDto {
  publicKey: string;
  amountInCents: number;
  reference: string;
  currency: string;
  redirectUrl: string;
  signature: string;
}
