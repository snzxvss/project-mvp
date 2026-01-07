// Context
export { SuperAdminAuthProvider, useSuperAdminAuth } from './context/SuperAdminAuthContext';

// Layout
export { SuperAdminLayout } from './components/layout/SuperAdminLayout';
export { SuperAdminSidebar } from './components/layout/SuperAdminSidebar';
export { SuperAdminHeader } from './components/layout/SuperAdminHeader';

// Pages
export {
  LoginPage as SuperAdminLoginPage,
  DashboardPage as SuperAdminDashboardPage,
  TenantsPage as SuperAdminTenantsPage,
  TenantDetailPage as SuperAdminTenantDetailPage,
  PlanesPage as SuperAdminPlanesPage,
  PagosPage as SuperAdminPagosPage,
  BrightDataPage as SuperAdminBrightDataPage,
  WhatsAppPage as SuperAdminWhatsAppPage,
  AuditPage as SuperAdminAuditPage,
} from './pages';

// Types
export type * from './types';

// Services
export * from './services/superAdminApi';
