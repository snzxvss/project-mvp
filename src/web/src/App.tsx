import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'sonner';
import { queryClient } from '@/lib/queryClient';
import { AuthProvider, ProtectedRoute, LoginPage, RegistroPage, VerificarEmailPage, EmailEnviadoPage, ActivarCuentaPage, RecuperarPasswordPage } from '@/features/auth';
import { LandingPage } from '@/features/landing';
import { MainLayout } from '@/components/layout';
import { DashboardPage } from '@/features/dashboard';
import { ProductosPage, ProductoFormPage } from '@/features/productos';
import { CategoriasPage } from '@/features/categorias';
import { InventarioPage } from '@/features/inventario/InventarioPage';
import { ClientesPage, ClienteFormPage, ClienteDetallePage } from '@/features/clientes';
import { PedidosPage, PedidoFormPage, PedidoDetallePage } from '@/features/pedidos';
import { UsuariosPage, PerfilPage } from '@/features/usuarios';
import { ConfiguracionPage } from '@/features/configuracion';
import { ChatPage } from '@/features/chat';

// Super Admin imports
import {
  SuperAdminAuthProvider,
  SuperAdminLayout,
  SuperAdminLoginPage,
  SuperAdminDashboardPage,
  SuperAdminTenantsPage,
  SuperAdminTenantDetailPage,
  SuperAdminPlanesPage,
  SuperAdminPagosPage,
  SuperAdminBrightDataPage,
  SuperAdminWhatsAppPage,
  SuperAdminAuditPage,
} from '@/features/super-admin';

// Paginas placeholder para modulos pendientes
function PlaceholderPage({ title }: { title: string }) {
  return (
    <div className="flex flex-col items-center justify-center h-64">
      <h1 className="text-2xl font-bold text-gray-900 mb-2">{title}</h1>
      <p className="text-gray-500">Esta seccion esta en desarrollo</p>
    </div>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <Toaster
        position="top-right"
        richColors
        closeButton
        toastOptions={{
          duration: 3000,
        }}
      />
      <BrowserRouter>
        <AuthProvider>
          <Routes>
            {/* Landing Page publica */}
            <Route path="/" element={<LandingPage />} />

            {/* Rutas publicas de auth */}
            <Route path="/login" element={<LoginPage />} />
            <Route path="/registro" element={<RegistroPage />} />
            <Route path="/verificar-email" element={<VerificarEmailPage />} />
            <Route path="/email-enviado" element={<EmailEnviadoPage />} />
            <Route path="/activar-cuenta" element={<ActivarCuentaPage />} />
            <Route path="/recuperar-password" element={<RecuperarPasswordPage />} />

            {/* Rutas protegidas */}
            <Route
              element={
                <ProtectedRoute>
                  <MainLayout />
                </ProtectedRoute>
              }
            >
              <Route path="dashboard" element={<DashboardPage />} />
              <Route path="productos" element={<ProductosPage />} />
              <Route path="productos/nuevo" element={<ProductoFormPage />} />
              <Route path="productos/:id" element={<ProductoFormPage />} />
              <Route path="categorias" element={<CategoriasPage />} />
              <Route path="clientes" element={<ClientesPage />} />
              <Route path="clientes/nuevo" element={<ClienteFormPage />} />
              <Route path="clientes/:id" element={<ClienteFormPage />} />
              <Route path="clientes/:id/detalle" element={<ClienteDetallePage />} />
              <Route path="pedidos" element={<PedidosPage />} />
              <Route path="pedidos/nuevo" element={<PedidoFormPage />} />
              <Route path="pedidos/:id" element={<PedidoDetallePage />} />
              <Route path="inventario" element={<InventarioPage />} />
              <Route path="chat" element={<ChatPage />} />
              <Route path="perfil" element={<PerfilPage />} />

              {/* Admin routes */}
              <Route
                path="usuarios"
                element={
                  <ProtectedRoute roles={['admin', 'superadmin']}>
                    <UsuariosPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="configuracion"
                element={
                  <ProtectedRoute roles={['admin', 'superadmin']}>
                    <ConfiguracionPage />
                  </ProtectedRoute>
                }
              />
            </Route>

            {/* Not found */}
            <Route path="/no-autorizado" element={<PlaceholderPage title="No Autorizado" />} />

            {/* Super Admin Routes */}
            <Route
              path="/super-admin/login"
              element={
                <SuperAdminAuthProvider>
                  <SuperAdminLoginPage />
                </SuperAdminAuthProvider>
              }
            />
            <Route
              path="/super-admin"
              element={
                <SuperAdminAuthProvider>
                  <SuperAdminLayout />
                </SuperAdminAuthProvider>
              }
            >
              <Route index element={<SuperAdminDashboardPage />} />
              <Route path="tenants" element={<SuperAdminTenantsPage />} />
              <Route path="tenants/:id" element={<SuperAdminTenantDetailPage />} />
              <Route path="planes" element={<SuperAdminPlanesPage />} />
              <Route path="pagos" element={<SuperAdminPagosPage />} />
              <Route path="brightdata" element={<SuperAdminBrightDataPage />} />
              <Route path="whatsapp" element={<SuperAdminWhatsAppPage />} />
              <Route path="audit" element={<SuperAdminAuditPage />} />
            </Route>

            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </AuthProvider>
      </BrowserRouter>
    </QueryClientProvider>
  );
}

export default App;
