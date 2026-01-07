# Super Admin

Dashboard de administracion central del sistema SaaS.

## Roles del Sistema

```
┌─────────────────────────────────────────────────────────────────┐
│                         SUPER ADMIN                              │
│  (Tu - dueño del SaaS)                                          │
│  - Gestiona todos los tenants                                   │
│  - Ve ingresos y metricas                                       │
│  - Administra planes y precios                                  │
│  - Gestiona pool de proxies                                     │
└─────────────────────────────────────────────────────────────────┘
                              │
           ┌──────────────────┼──────────────────┐
           ▼                  ▼                  ▼
┌─────────────────┐ ┌─────────────────┐ ┌─────────────────┐
│    TENANT 1     │ │    TENANT 2     │ │    TENANT N     │
│  (Cliente tuyo) │ │  (Cliente tuyo) │ │  (Cliente tuyo) │
│                 │ │                 │ │                 │
│  Admin Tenant   │ │  Admin Tenant   │ │  Admin Tenant   │
│  Vendedores     │ │  Vendedores     │ │  Vendedores     │
│  Bodegueros     │ │  Bodegueros     │ │  Bodegueros     │
└─────────────────┘ └─────────────────┘ └─────────────────┘
```

## Dashboard Principal

```
┌──────────────────────────────────────────────────────────────────────────┐
│  MVP ADMIN                                        [@superadmin] [Salir]  │
├────────────┬─────────────────────────────────────────────────────────────┤
│            │                                                             │
│  Dashboard │  RESUMEN                                     Enero 2025    │
│  ────────  │  ┌────────────┐ ┌────────────┐ ┌────────────┐ ┌──────────┐ │
│  Clientes  │  │ Clientes   │ │ Activos    │ │ MRR        │ │ Nuevos   │ │
│  Planes    │  │    156     │ │    142     │ │ $4,250,000 │ │   +12    │ │
│  Ingresos  │  └────────────┘ └────────────┘ └────────────┘ └──────────┘ │
│  Proxies   │                                                             │
│  Config    │  INGRESOS ULTIMOS 6 MESES                                  │
│            │  ┌─────────────────────────────────────────────────────┐   │
│            │  │ $5M ┤                                          ▄▄   │   │
│            │  │     │                                     ▄▄   ██   │   │
│            │  │ $4M ┤                                ▄▄   ██   ██   │   │
│            │  │     │                           ▄▄   ██   ██   ██   │   │
│            │  │ $3M ┤                      ▄▄   ██   ██   ██   ██   │   │
│            │  │     │                 ▄▄   ██   ██   ██   ██   ██   │   │
│            │  │     └─────┴─────┴─────┴─────┴─────┴─────┴─────┴────│   │
│            │  │       Ago   Sep   Oct   Nov   Dic   Ene             │   │
│            │  └─────────────────────────────────────────────────────┘   │
│            │                                                             │
│            │  DISTRIBUCION POR PLAN                                     │
│            │  ┌──────────────────────────────────────────┐              │
│            │  │ Gratuito  ████████████████████  45 (29%) │              │
│            │  │ Pro       ████████████████████████  78 (50%) │          │
│            │  │ Enterprise ██████████  33 (21%)          │              │
│            │  └──────────────────────────────────────────┘              │
│            │                                                             │
└────────────┴─────────────────────────────────────────────────────────────┘
```

## Gestion de Clientes (Tenants)

```
┌──────────────────────────────────────────────────────────────────────────┐
│  CLIENTES                                    [+ Nuevo Cliente] [Exportar]│
├──────────────────────────────────────────────────────────────────────────┤
│                                                                          │
│  Filtros: [Todos ▼] [Activos ▼] [Plan: Todos ▼]    Buscar: [________]   │
│                                                                          │
│  ┌────────────────────────────────────────────────────────────────────┐ │
│  │ Empresa          │ Plan       │ Estado  │ MRR      │ Usuarios │ ⚙  │ │
│  ├────────────────────────────────────────────────────────────────────┤ │
│  │ Ferreteria Lopez │ Enterprise │ ● Activo│ $150,000 │ 8        │ ⚙  │ │
│  │ Distrib. ABC     │ Pro        │ ● Activo│ $80,000  │ 4        │ ⚙  │ │
│  │ Comercial XYZ    │ Gratuito   │ ● Activo│ $0       │ 2        │ ⚙  │ │
│  │ Almacen Central  │ Pro        │ ○ Suspendido│ $80,000│ 3       │ ⚙  │ │
│  │ MiniMarket Don J │ Enterprise │ ● Activo│ $150,000 │ 12       │ ⚙  │ │
│  └────────────────────────────────────────────────────────────────────┘ │
│                                                                          │
│  Mostrando 1-20 de 156                              [<] [1] [2] [3] [>] │
└──────────────────────────────────────────────────────────────────────────┘
```

## Detalle de Cliente

```
┌──────────────────────────────────────────────────────────────────────────┐
│  ← Volver                                     FERRETERIA LOPEZ           │
├──────────────────────────────────────────────────────────────────────────┤
│                                                                          │
│  INFORMACION                              SUSCRIPCION                    │
│  ┌─────────────────────────────┐         ┌─────────────────────────────┐│
│  │ Codigo: FERRET-001          │         │ Plan: Enterprise            ││
│  │ NIT: 900.123.456-7          │         │ Estado: Activo              ││
│  │ Contacto: Juan Lopez        │         │ Precio: $150,000/mes        ││
│  │ Email: juan@ferreteria.com  │         │ Proximo cobro: 15 Feb 2025  ││
│  │ Telefono: 300 123 4567      │         │ Metodo: Tarjeta ****4532    ││
│  │ Creado: 15 Mar 2024         │         │                             ││
│  └─────────────────────────────┘         │ [Cambiar Plan] [Cancelar]   ││
│                                          └─────────────────────────────┘│
│  USUARIOS (8)                             WHATSAPP                      │
│  ┌─────────────────────────────┐         ┌─────────────────────────────┐│
│  │ juan@... │ Admin   │ Activo │         │ Estado: ● Conectado         ││
│  │ maria@...│ Vendedor│ Activo │         │ Numero: +57 300 111 2222    ││
│  │ pedro@...│ Bodeguer│ Activo │         │ Proxy: 1.2.3.4 (IPRoyal)    ││
│  │ [+ Agregar Usuario]         │         │ Mensajes hoy: 45            ││
│  └─────────────────────────────┘         │ [Desvincular] [Rotar Proxy] ││
│                                          └─────────────────────────────┘│
│  HISTORIAL DE PAGOS                                                     │
│  ┌────────────────────────────────────────────────────────────────────┐ │
│  │ Fecha       │ Concepto              │ Monto     │ Estado           │ │
│  │ 15 Ene 2025 │ Enterprise - Enero    │ $150,000  │ ✓ Pagado         │ │
│  │ 15 Dic 2024 │ Enterprise - Diciembre│ $150,000  │ ✓ Pagado         │ │
│  │ 15 Nov 2024 │ Upgrade Pro→Enterprise│ $70,000   │ ✓ Pagado         │ │
│  └────────────────────────────────────────────────────────────────────┘ │
│                                                                          │
│  [Suspender Cuenta]  [Eliminar Cuenta]                                  │
└──────────────────────────────────────────────────────────────────────────┘
```

## Gestion de Ingresos

```
┌──────────────────────────────────────────────────────────────────────────┐
│  INGRESOS                                              [Exportar Excel]  │
├──────────────────────────────────────────────────────────────────────────┤
│                                                                          │
│  Periodo: [Enero 2025 ▼]                                                │
│                                                                          │
│  RESUMEN DEL MES                                                        │
│  ┌────────────┐ ┌────────────┐ ┌────────────┐ ┌────────────┐            │
│  │ MRR        │ │ Cobrado    │ │ Pendiente  │ │ Fallido    │            │
│  │ $4,250,000 │ │ $3,890,000 │ │ $280,000   │ │ $80,000    │            │
│  └────────────┘ └────────────┘ └────────────┘ └────────────┘            │
│                                                                          │
│  TRANSACCIONES                                                          │
│  ┌────────────────────────────────────────────────────────────────────┐ │
│  │ Fecha       │ Cliente          │ Plan       │ Monto    │ Estado    │ │
│  ├────────────────────────────────────────────────────────────────────┤ │
│  │ 15 Ene 2025 │ Ferreteria Lopez │ Enterprise │ $150,000 │ ✓ Exitoso │ │
│  │ 15 Ene 2025 │ Distrib. ABC     │ Pro        │ $80,000  │ ✓ Exitoso │ │
│  │ 15 Ene 2025 │ Almacen Central  │ Pro        │ $80,000  │ ✗ Fallido │ │
│  │ 14 Ene 2025 │ Comercial 123    │ Pro        │ $80,000  │ ✓ Exitoso │ │
│  └────────────────────────────────────────────────────────────────────┘ │
│                                                                          │
│  METRICAS                                                               │
│  ┌──────────────────────────────────────────────────────────────────┐   │
│  │ Churn Rate (mensual): 2.3%                                       │   │
│  │ LTV Promedio: $1,450,000                                         │   │
│  │ ARPU: $38,200                                                    │   │
│  │ Tasa de conversion Free→Pro: 12%                                 │   │
│  └──────────────────────────────────────────────────────────────────┘   │
└──────────────────────────────────────────────────────────────────────────┘
```

## Configuracion de Planes

```
┌──────────────────────────────────────────────────────────────────────────┐
│  PLANES                                                   [+ Nuevo Plan] │
├──────────────────────────────────────────────────────────────────────────┤
│                                                                          │
│  ┌─────────────────────┐ ┌─────────────────────┐ ┌─────────────────────┐│
│  │      GRATUITO       │ │        PRO          │ │     ENTERPRISE      ││
│  │                     │ │                     │ │                     ││
│  │    $0 /mes          │ │   $80,000 /mes      │ │  $150,000 /mes      ││
│  │                     │ │                     │ │                     ││
│  │ ✓ Inventario        │ │ ✓ Todo Gratuito     │ │ ✓ Todo Pro          ││
│  │ ✓ 2 usuarios        │ │ ✓ 5 usuarios        │ │ ✓ Usuarios ilimit.  ││
│  │ ✓ 100 productos     │ │ ✓ Productos ilimit. │ │ ✓ WhatsApp Bot      ││
│  │ ✗ IA                │ │ ✓ IA Vendedores     │ │ ✓ Multi-bodega      ││
│  │ ✗ WhatsApp          │ │ ✗ WhatsApp          │ │ ✓ Soporte priorit.  ││
│  │                     │ │                     │ │                     ││
│  │ Clientes: 45        │ │ Clientes: 78        │ │ Clientes: 33        ││
│  │                     │ │                     │ │                     ││
│  │ [Editar]            │ │ [Editar]            │ │ [Editar]            ││
│  └─────────────────────┘ └─────────────────────┘ └─────────────────────┘│
└──────────────────────────────────────────────────────────────────────────┘
```
