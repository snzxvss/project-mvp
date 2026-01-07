import { QueryClient } from '@tanstack/react-query';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 30, // 30 segundos - datos mas frescos
      gcTime: 1000 * 60 * 10, // 10 minutos de cache
      retry: 1,
      refetchOnWindowFocus: true, // Refrescar al volver a la pestaña
    },
    mutations: {
      retry: 0,
    },
  },
});

// Keys de queries para invalidación
export const queryKeys = {
  // Auth
  auth: ['auth'] as const,
  usuario: ['usuario'] as const,

  // Productos
  productos: ['productos'] as const,
  producto: (id: number) => ['productos', id] as const,

  // Categorias
  categorias: ['categorias'] as const,
  categoria: (id: number) => ['categorias', id] as const,

  // Clientes
  clientes: ['clientes'] as const,
  cliente: (id: number) => ['clientes', id] as const,

  // Pedidos
  pedidos: ['pedidos'] as const,
  pedido: (id: number) => ['pedidos', id] as const,

  // Movimientos
  movimientos: ['movimientos'] as const,
  movimiento: (id: number) => ['movimientos', id] as const,

  // Dashboard
  dashboard: ['dashboard'] as const,

  // Usuarios
  usuarios: ['usuarios'] as const,
  usuarioPerfil: ['usuario', 'perfil'] as const,

  // Bodegas
  bodegas: ['bodegas'] as const,
  bodega: (id: number) => ['bodegas', id] as const,
  bodegasActivas: ['bodegas', 'activas'] as const,

  // Inventario / Stock
  inventario: ['inventario'] as const,
  stock: ['inventario', 'stock'] as const,
  stockContadores: ['inventario', 'stock', 'contadores'] as const,

  // Configuracion
  configuracion: ['configuracion'] as const,
  empresa: ['configuracion', 'empresa'] as const,
  preferencias: ['configuracion', 'preferencias'] as const,

  // Suscripcion
  suscripcion: ['suscripcion'] as const,
};
