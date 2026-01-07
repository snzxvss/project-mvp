import { Link } from 'react-router-dom';
import {
  Package,
  ShoppingCart,
  Users,
  BarChart3,
  Bell,
  MessageSquare,
  Check,
  ArrowRight,
  Shield,
  Zap,
} from 'lucide-react';

const features = [
  {
    name: 'Gestion de Inventario',
    description: 'Control total de productos, categorias, stock y alertas de inventario bajo.',
    icon: Package,
  },
  {
    name: 'Ventas y Pedidos',
    description: 'Crea pedidos rapidamente, gestiona estados y lleva control de tus ventas.',
    icon: ShoppingCart,
  },
  {
    name: 'Clientes',
    description: 'Administra tu base de clientes con historial de compras y contacto.',
    icon: Users,
  },
  {
    name: 'Reportes',
    description: 'Dashboard con metricas en tiempo real y reportes personalizados.',
    icon: BarChart3,
  },
  {
    name: 'Notificaciones',
    description: 'Alertas automaticas de stock bajo y pedidos pendientes.',
    icon: Bell,
  },
  {
    name: 'Chat con IA',
    description: 'Asistente inteligente para consultas rapidas sobre tu inventario.',
    icon: MessageSquare,
  },
];

const planes = [
  {
    name: 'Basico',
    price: 'Gratis',
    description: 'Ideal para empezar',
    features: [
      'Hasta 100 productos',
      '1 usuario',
      'Gestion basica de inventario',
      'Reportes simples',
    ],
    cta: 'Comenzar gratis',
    destacado: false,
  },
  {
    name: 'Pro',
    price: '$49.900',
    periodo: '/mes',
    description: 'Para negocios en crecimiento',
    features: [
      'Productos ilimitados',
      'Hasta 5 usuarios',
      'Multiples bodegas',
      'Reportes avanzados',
      'Chat con IA',
      'Soporte prioritario',
    ],
    cta: 'Comenzar prueba',
    destacado: true,
  },
  {
    name: 'Enterprise',
    price: '$149.900',
    periodo: '/mes',
    description: 'Para grandes operaciones',
    features: [
      'Todo de Pro',
      'Usuarios ilimitados',
      'API personalizada',
      'Integracion WhatsApp',
      'Soporte 24/7',
    ],
    cta: 'Contactar',
    destacado: false,
  },
];

export function LandingPage() {
  return (
    <div className="bg-white min-h-screen">
      {/* Header */}
      <header className="fixed top-0 left-0 right-0 z-50 bg-white/95 backdrop-blur-sm border-b border-gray-100">
        <nav className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center gap-2">
              <div className="w-9 h-9 rounded-lg bg-blue-600 flex items-center justify-center">
                <Package className="w-5 h-5 text-white" />
              </div>
              <span className="text-lg font-semibold text-gray-900">MVP Inventario</span>
            </div>
            <div className="flex items-center gap-3">
              <Link
                to="/login"
                className="text-gray-600 hover:text-gray-900 font-medium text-sm px-3 py-2"
              >
                Iniciar sesion
              </Link>
              <Link
                to="/registro"
                className="bg-blue-600 text-white px-4 py-2 rounded-lg font-medium text-sm hover:bg-blue-700 transition-colors"
              >
                Registrarse
              </Link>
            </div>
          </div>
        </nav>
      </header>

      {/* Hero */}
      <section className="pt-28 pb-16 px-4 sm:px-6">
        <div className="max-w-4xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-blue-50 text-blue-700 text-sm font-medium mb-6">
            <Zap className="w-4 h-4" />
            Sistema de gestion para PYMEs
          </div>

          <h1 className="text-4xl sm:text-5xl font-bold text-gray-900 leading-tight">
            Gestiona tu inventario de forma{' '}
            <span className="text-blue-600">simple y eficiente</span>
          </h1>

          <p className="mt-5 text-lg text-gray-600 max-w-2xl mx-auto">
            Control de productos, ventas, clientes y reportes en una sola plataforma.
            Diseñado para ferreterias, distribuidoras y comercios.
          </p>

          <div className="mt-8 flex flex-col sm:flex-row gap-3 justify-center">
            <Link
              to="/registro"
              className="inline-flex items-center justify-center gap-2 bg-blue-600 text-white px-6 py-3 rounded-lg font-medium hover:bg-blue-700 transition-colors"
            >
              Comenzar gratis
              <ArrowRight className="w-4 h-4" />
            </Link>
            <a
              href="#caracteristicas"
              className="inline-flex items-center justify-center px-6 py-3 border border-gray-200 text-gray-700 rounded-lg font-medium hover:bg-gray-50 transition-colors"
            >
              Ver caracteristicas
            </a>
          </div>

          <p className="mt-5 text-sm text-gray-500 flex items-center justify-center gap-1.5">
            <Shield className="w-4 h-4" />
            30 dias gratis. Sin tarjeta de credito.
          </p>
        </div>

        {/* Hero Image - Simple Dashboard Preview */}
        <div className="mt-12 max-w-5xl mx-auto">
          <div className="bg-gray-50 rounded-xl border border-gray-200 p-2 shadow-sm">
            <div className="bg-white rounded-lg border border-gray-100 overflow-hidden">
              {/* Mock Dashboard */}
              <div className="p-4 border-b border-gray-100 flex items-center gap-3">
                <div className="w-3 h-3 rounded-full bg-gray-200"></div>
                <div className="w-3 h-3 rounded-full bg-gray-200"></div>
                <div className="w-3 h-3 rounded-full bg-gray-200"></div>
              </div>
              <div className="p-6 grid grid-cols-4 gap-4">
                <div className="bg-blue-50 rounded-lg p-4">
                  <p className="text-xs text-gray-500 mb-1">Ventas hoy</p>
                  <p className="text-xl font-bold text-gray-900">$2.4M</p>
                </div>
                <div className="bg-green-50 rounded-lg p-4">
                  <p className="text-xs text-gray-500 mb-1">Pedidos</p>
                  <p className="text-xl font-bold text-gray-900">24</p>
                </div>
                <div className="bg-amber-50 rounded-lg p-4">
                  <p className="text-xs text-gray-500 mb-1">Stock bajo</p>
                  <p className="text-xl font-bold text-gray-900">8</p>
                </div>
                <div className="bg-purple-50 rounded-lg p-4">
                  <p className="text-xs text-gray-500 mb-1">Clientes</p>
                  <p className="text-xl font-bold text-gray-900">156</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="py-12 bg-gray-50 border-y border-gray-100">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
            <div>
              <p className="text-3xl font-bold text-gray-900">500+</p>
              <p className="text-sm text-gray-500 mt-1">Empresas activas</p>
            </div>
            <div>
              <p className="text-3xl font-bold text-gray-900">1M+</p>
              <p className="text-sm text-gray-500 mt-1">Productos gestionados</p>
            </div>
            <div>
              <p className="text-3xl font-bold text-gray-900">99.9%</p>
              <p className="text-sm text-gray-500 mt-1">Uptime</p>
            </div>
            <div>
              <p className="text-3xl font-bold text-gray-900">24/7</p>
              <p className="text-sm text-gray-500 mt-1">Soporte</p>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="caracteristicas" className="py-20 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-gray-900">
              Todo lo que necesitas
            </h2>
            <p className="mt-3 text-gray-600 max-w-xl mx-auto">
              Herramientas completas para gestionar tu negocio de forma eficiente
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((feature) => (
              <div
                key={feature.name}
                className="bg-white border border-gray-200 rounded-xl p-6 hover:border-gray-300 hover:shadow-sm transition-all"
              >
                <div className="w-11 h-11 bg-blue-50 rounded-lg flex items-center justify-center mb-4">
                  <feature.icon className="w-5 h-5 text-blue-600" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                  {feature.name}
                </h3>
                <p className="text-gray-600 text-sm leading-relaxed">
                  {feature.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="py-20 px-4 sm:px-6 bg-gray-50">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-gray-900">
              Comienza en 3 pasos
            </h2>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {[
              { step: '1', title: 'Crea tu cuenta', desc: 'Registrate gratis en menos de 2 minutos' },
              { step: '2', title: 'Configura tu negocio', desc: 'Importa productos o crealos manualmente' },
              { step: '3', title: 'Gestiona todo', desc: 'Controla inventario y ventas desde cualquier lugar' },
            ].map((item, index) => (
              <div key={item.step} className="text-center">
                <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-blue-600 text-white font-bold text-lg mb-4">
                  {item.step}
                </div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">{item.title}</h3>
                <p className="text-gray-600 text-sm">{item.desc}</p>
                {index < 2 && (
                  <div className="hidden md:block absolute mt-6 ml-full">
                    <ArrowRight className="w-5 h-5 text-gray-300" />
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="precios" className="py-20 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-gray-900">
              Planes simples y transparentes
            </h2>
            <p className="mt-3 text-gray-600">
              Comienza gratis y escala cuando lo necesites
            </p>
          </div>

          <div className="grid lg:grid-cols-3 gap-6 max-w-5xl mx-auto">
            {planes.map((plan) => (
              <div
                key={plan.name}
                className={`rounded-xl p-6 ${
                  plan.destacado
                    ? 'bg-blue-600 text-white ring-2 ring-blue-600 ring-offset-2'
                    : 'bg-white border border-gray-200'
                }`}
              >
                {plan.destacado && (
                  <span className="inline-block bg-blue-500 text-white text-xs font-medium px-2.5 py-1 rounded-full mb-4">
                    Mas popular
                  </span>
                )}
                <h3 className={`text-lg font-semibold ${plan.destacado ? 'text-white' : 'text-gray-900'}`}>
                  {plan.name}
                </h3>
                <p className={`text-sm mt-1 ${plan.destacado ? 'text-blue-100' : 'text-gray-500'}`}>
                  {plan.description}
                </p>
                <div className="mt-4 mb-6">
                  <span className={`text-4xl font-bold ${plan.destacado ? 'text-white' : 'text-gray-900'}`}>
                    {plan.price}
                  </span>
                  {plan.periodo && (
                    <span className={plan.destacado ? 'text-blue-100' : 'text-gray-500'}>
                      {plan.periodo}
                    </span>
                  )}
                </div>

                <ul className="space-y-3 mb-6">
                  {plan.features.map((feature) => (
                    <li key={feature} className="flex items-start gap-2 text-sm">
                      <Check className={`w-4 h-4 mt-0.5 shrink-0 ${plan.destacado ? 'text-blue-200' : 'text-green-500'}`} />
                      <span className={plan.destacado ? 'text-blue-50' : 'text-gray-600'}>
                        {feature}
                      </span>
                    </li>
                  ))}
                </ul>

                <Link
                  to="/registro"
                  className={`block w-full py-2.5 px-4 rounded-lg text-center font-medium text-sm transition-colors ${
                    plan.destacado
                      ? 'bg-white text-blue-600 hover:bg-blue-50'
                      : 'bg-gray-100 text-gray-900 hover:bg-gray-200'
                  }`}
                >
                  {plan.cta}
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-16 px-4 sm:px-6 bg-blue-600">
        <div className="max-w-3xl mx-auto text-center">
          <h2 className="text-2xl sm:text-3xl font-bold text-white">
            Empieza a gestionar tu inventario hoy
          </h2>
          <p className="mt-3 text-blue-100">
            Unete a cientos de negocios que ya usan MVP Inventario
          </p>
          <Link
            to="/registro"
            className="mt-6 inline-flex items-center gap-2 bg-white text-blue-600 px-6 py-3 rounded-lg font-medium hover:bg-blue-50 transition-colors"
          >
            Crear cuenta gratis
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-10 px-4 sm:px-6 bg-gray-50 border-t border-gray-100">
        <div className="max-w-6xl mx-auto">
          <div className="flex flex-col md:flex-row justify-between items-center gap-6">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center">
                <Package className="w-4 h-4 text-white" />
              </div>
              <span className="font-semibold text-gray-900">MVP Inventario</span>
            </div>

            <div className="flex items-center gap-6 text-sm">
              <a href="#caracteristicas" className="text-gray-600 hover:text-gray-900">
                Caracteristicas
              </a>
              <a href="#precios" className="text-gray-600 hover:text-gray-900">
                Precios
              </a>
              <Link to="/login" className="text-gray-600 hover:text-gray-900">
                Iniciar sesion
              </Link>
            </div>
          </div>

          <div className="mt-8 pt-6 border-t border-gray-200 text-center">
            <p className="text-sm text-gray-500">
              &copy; {new Date().getFullYear()} MVP Inventario. Todos los derechos reservados.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
