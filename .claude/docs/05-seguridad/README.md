# Seguridad

## Resumen

| Aspecto | Implementacion |
|---------|----------------|
| Autenticacion | JWT (Access + Refresh tokens) |
| Password Hash | Argon2id |
| Algoritmo JWT | RS256 (asimetrico) |
| Multi-tenant | TenantId en cada tabla + filtros EF |
| Rate Limiting | Por IP y por usuario |
| Protecciones | CORS, CSRF, XSS, SQL Injection |

---

## Flujos de Autenticacion

### 1. Registro de Tenant (Nuevo Cliente)

```
┌─────────────────────────────────────────────────────────────────────────┐
│                         REGISTRO NUEVO TENANT                            │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                          │
│  ┌────────────────────────────────────────────────────────────────────┐ │
│  │  1. DATOS DEL NEGOCIO                                              │ │
│  │                                                                     │ │
│  │  Nombre del negocio *    [____________________________]            │ │
│  │  NIT (opcional)          [____________________________]            │ │
│  │                                                                     │ │
│  │  2. DATOS DEL ADMINISTRADOR                                        │ │
│  │                                                                     │ │
│  │  Nombre completo *       [____________________________]            │ │
│  │  Email *                 [____________________________]            │ │
│  │  Telefono *              [____________________________]            │ │
│  │  Contrasena *            [____________________________]            │ │
│  │  Confirmar contrasena *  [____________________________]            │ │
│  │                                                                     │ │
│  │  [ ] Acepto terminos y condiciones                                 │ │
│  │                                                                     │ │
│  │                    [ Crear cuenta gratis ]                          │ │
│  └────────────────────────────────────────────────────────────────────┘ │
│                                                                          │
│  Ya tienes cuenta? [Iniciar sesion]                                     │
└─────────────────────────────────────────────────────────────────────────┘
```

**Flujo backend:**

```
1. POST /auth/registro
   Body: { negocio, nit, nombre, email, telefono, password }

2. Validaciones:
   - Email no existe en ningun tenant
   - Password cumple politicas
   - Campos requeridos

3. Crear en transaccion:
   a. INSERT Tenants (Codigo auto-generado: MVP-0001)
   b. INSERT Usuarios (rol: admin, emailVerificado: false)
   c. INSERT Suscripciones (plan: gratuito, estado: activa)
   d. INSERT TenantModulos (modulos del plan gratuito)

4. Generar token verificacion email (UUID, expira 24h)

5. Enviar email de verificacion

6. Response: { mensaje: "Verifica tu email para continuar" }
```

**Endpoint:**

```typescript
// POST /auth/registro
interface RegistroRequest {
    negocio: string;
    nit?: string;
    nombre: string;
    email: string;
    telefono: string;
    password: string;
}

interface RegistroResponse {
    mensaje: string;
    tenantId: number;  // Para tracking interno
}
```

**Codigo Tenant auto-generado:**

```sql
-- Formato: MVP-XXXX (secuencial)
DECLARE @Secuencial INT = (SELECT ISNULL(MAX(Id), 0) + 1 FROM Tenants);
SET @Codigo = 'MVP-' + RIGHT('0000' + CAST(@Secuencial AS VARCHAR), 4);
-- Resultado: MVP-0001, MVP-0002, etc.
```

---

### 2. Verificacion de Email

**Email enviado:**

```
Asunto: Verifica tu cuenta - MVP

Hola [Nombre],

Gracias por registrarte en MVP.

Para activar tu cuenta, haz clic en el siguiente enlace:

[Verificar mi cuenta]
https://app.ejemplo.com/verificar?token=abc123...

Este enlace expira en 24 horas.

Si no creaste esta cuenta, ignora este mensaje.

---
MVP - Sistema de Inventario
```

**Flujo:**

```
1. Usuario hace clic en enlace

2. GET /auth/verificar-email?token=abc123

3. Backend:
   a. Buscar usuario por token
   b. Verificar token no expirado (24h)
   c. UPDATE Usuarios SET EmailVerificado = 1, ResetPasswordToken = NULL

4. Redirigir a /login?verificado=true

5. Mostrar: "Email verificado. Ya puedes iniciar sesion."
```

**Si el token expiro:**

```
1. Mostrar: "El enlace ha expirado"

2. Opcion: [Reenviar email de verificacion]

3. POST /auth/reenviar-verificacion { email }

4. Generar nuevo token, enviar email
```

---

### 3. Login

```
┌─────────────────────────────────────────────────────────────────────────┐
│                            INICIAR SESION                                │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                          │
│  ┌────────────────────────────────────────────────────────────────────┐ │
│  │                                                                     │ │
│  │         [ G  Continuar con Google ]                                │ │
│  │                                                                     │ │
│  │         ─────────────── o ───────────────                          │ │
│  │                                                                     │ │
│  │  Email                   [____________________________]            │ │
│  │                                                                     │ │
│  │  Contrasena              [____________________________]  [👁]      │ │
│  │                                                                     │ │
│  │  [ ] Recordarme en este dispositivo                                │ │
│  │                                                                     │ │
│  │                       [ Iniciar sesion ]                            │ │
│  │                                                                     │ │
│  │  [Olvide mi contrasena]                                            │ │
│  └────────────────────────────────────────────────────────────────────┘ │
│                                                                          │
│  No tienes cuenta? [Registrate gratis]                                  │
└─────────────────────────────────────────────────────────────────────────┘
```

**Nota:** El boton de Google funciona tanto para login como registro automatico.

**Flujo backend:**

```
1. POST /auth/login
   Body: { email, password, recordarme }

2. Validaciones:
   a. Usuario existe
   b. Email verificado (si no: "Verifica tu email primero")
   c. Usuario no bloqueado
   d. Tenant activo
   e. Password correcto (Argon2id verify)

3. Si password incorrecto:
   a. Incrementar IntentosFallidos
   b. Si intentos >= 5: bloquear 15 minutos
   c. Response: 401 "Credenciales invalidas" (no revelar cual fallo)

4. Si exitoso:
   a. Resetear IntentosFallidos = 0
   b. Generar Access Token (1 hora)
   c. Generar Refresh Token (7 dias, o 30 si "recordarme")
   d. Guardar Refresh Token en BD
   e. UPDATE Usuarios SET UltimoAcceso = GETDATE()

5. Response: { accessToken, refreshToken, expiresIn, user }
```

**Endpoint:**

```typescript
// POST /auth/login
interface LoginRequest {
    email: string;
    password: string;
    recordarme?: boolean;
}

interface LoginResponse {
    accessToken: string;
    refreshToken: string;
    expiresIn: number;        // segundos hasta expiracion
    user: {
        id: number;
        nombre: string;
        email: string;
        rol: string;
        tenant: {
            id: number;
            nombre: string;
            plan: string;
        };
        permisos: string[];
    };
}
```

---

### 3.1 Login/Registro con Google (OAuth 2.0)

**Flujo unificado:** Si el usuario no existe, se registra automaticamente. Si existe, hace login.

```
┌─────────────────────────────────────────────────────────────────────────┐
│                        FLUJO GOOGLE OAUTH                                │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                          │
│  ┌──────────┐     ┌──────────┐     ┌──────────┐     ┌──────────┐       │
│  │ Frontend │────▶│  Google  │────▶│ Frontend │────▶│ Backend  │       │
│  │          │     │  OAuth   │     │ (token)  │     │          │       │
│  └──────────┘     └──────────┘     └──────────┘     └──────────┘       │
│       │                                                   │             │
│       │  1. Click "Continuar con Google"                  │             │
│       │  2. Popup Google Login                            │             │
│       │  3. Usuario autoriza                              │             │
│       │  4. Google retorna id_token                       │             │
│       │  5. Frontend envia token al backend ──────────────┤             │
│       │  6. Backend verifica con Google                   │             │
│       │  7. Si email existe → Login                       │             │
│       │     Si NO existe → Registro automatico            │             │
│       │  8. Retorna JWT propios                           │             │
│       ▼                                                   ▼             │
│  ┌─────────────────────────────────────────────────────────────────┐   │
│  │                    Usuario autenticado                          │   │
│  └─────────────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────────────┘
```

**Configuracion Google Cloud Console:**

```
1. Ir a console.cloud.google.com
2. Crear proyecto o seleccionar existente
3. APIs & Services > Credentials
4. Create Credentials > OAuth Client ID
5. Application type: Web application
6. Authorized JavaScript origins:
   - http://localhost:5173 (desarrollo)
   - https://app.ejemplo.com (produccion)
7. Authorized redirect URIs:
   - http://localhost:5173/auth/google/callback
   - https://app.ejemplo.com/auth/google/callback
8. Guardar Client ID y Client Secret
```

**Variables de entorno:**

```bash
GOOGLE_CLIENT_ID=123456789.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=GOCSPX-xxxxx
```

**Endpoint backend:**

```typescript
// POST /auth/google
interface GoogleAuthRequest {
    idToken: string;        // Token que retorna Google
    crearTenant?: boolean;  // true si viene de pantalla registro (pide datos negocio)
    datosNegocio?: {        // Solo si crearTenant = true
        nombre: string;
        nit?: string;
    };
}

interface GoogleAuthResponse {
    accessToken: string;
    refreshToken: string;
    expiresIn: number;
    user: UserInfo;
    esNuevo: boolean;       // true si se acaba de registrar
}
```

**Flujo backend detallado:**

```typescript
async function googleAuth(req: GoogleAuthRequest): Promise<GoogleAuthResponse> {
    // 1. Verificar token con Google
    const ticket = await googleClient.verifyIdToken({
        idToken: req.idToken,
        audience: process.env.GOOGLE_CLIENT_ID
    });

    const payload = ticket.getPayload();
    const { email, name, picture, email_verified } = payload;

    if (!email_verified) {
        throw new Error('Email de Google no verificado');
    }

    // 2. Buscar si el usuario ya existe
    const usuarioExistente = await db.usuarios.findOne({ email });

    if (usuarioExistente) {
        // ─────────────────────────────────────────────────────
        // CASO A: Usuario existe → Login directo
        // ─────────────────────────────────────────────────────

        // Verificar tenant activo
        const tenant = await db.tenants.findOne({ id: usuarioExistente.tenantId });
        if (tenant.estado !== 'activo') {
            throw new Error('Tu cuenta esta suspendida');
        }

        // Actualizar avatar si cambio en Google
        if (picture && picture !== usuarioExistente.avatar) {
            await db.usuarios.update(usuarioExistente.id, { avatar: picture });
        }

        // Generar tokens
        const tokens = await generarTokens(usuarioExistente);

        return {
            ...tokens,
            user: mapearUsuario(usuarioExistente),
            esNuevo: false
        };

    } else {
        // ─────────────────────────────────────────────────────
        // CASO B: Usuario NO existe → Registro automatico
        // ─────────────────────────────────────────────────────

        // Crear tenant + usuario en transaccion
        const resultado = await db.transaction(async (trx) => {

            // Crear tenant
            const tenant = await trx.tenants.create({
                codigo: generarCodigoTenant(),  // MVP-0001
                nombre: req.datosNegocio?.nombre || name,  // Nombre del negocio o nombre de Google
                nit: req.datosNegocio?.nit,
                email: email,
                estado: 'activo'
            });

            // Crear usuario admin
            const usuario = await trx.usuarios.create({
                tenantId: tenant.id,
                email: email,
                passwordHash: null,          // NULL porque usa Google
                nombre: name,
                avatar: picture,
                rol: 'admin',
                estado: 'activo',
                emailVerificado: true,       // Google ya lo verifico
                providerAuth: 'google',      // Indica que usa OAuth
                providerUserId: payload.sub  // ID unico de Google
            });

            // Crear suscripcion gratuita
            await trx.suscripciones.create({
                tenantId: tenant.id,
                planId: 1,  // Gratuito
                estado: 'activa',
                fechaInicio: new Date()
            });

            // Asignar modulos del plan gratuito
            const modulosGratuitos = await trx.planModulos.find({ planId: 1 });
            for (const mod of modulosGratuitos) {
                await trx.tenantModulos.create({
                    tenantId: tenant.id,
                    moduloId: mod.moduloId,
                    habilitado: true
                });
            }

            return { tenant, usuario };
        });

        // Generar tokens
        const tokens = await generarTokens(resultado.usuario);

        return {
            ...tokens,
            user: mapearUsuario(resultado.usuario),
            esNuevo: true  // Frontend puede mostrar bienvenida/onboarding
        };
    }
}
```

**Campos adicionales en tabla Usuarios:**

```sql
ALTER TABLE Usuarios ADD
    ProviderAuth VARCHAR(20),         -- NULL, 'google', 'microsoft' (futuro)
    ProviderUserId VARCHAR(200);      -- ID unico del provider

CREATE INDEX IX_Usuarios_Provider ON Usuarios(ProviderAuth, ProviderUserId);
```

**Frontend - Componente Google Login:**

```typescript
// components/GoogleLoginButton.tsx
import { GoogleLogin } from '@react-oauth/google';

function GoogleLoginButton({ onSuccess, onError }) {
    const handleSuccess = async (credentialResponse) => {
        try {
            // Enviar token al backend
            const response = await api.post('/auth/google', {
                idToken: credentialResponse.credential
            });

            // Guardar tokens
            localStorage.setItem('accessToken', response.accessToken);
            localStorage.setItem('refreshToken', response.refreshToken);

            // Si es nuevo usuario, mostrar onboarding
            if (response.esNuevo) {
                navigate('/bienvenida');
            } else {
                navigate('/dashboard');
            }

            onSuccess?.(response);
        } catch (error) {
            onError?.(error);
        }
    };

    return (
        <GoogleLogin
            onSuccess={handleSuccess}
            onError={() => onError?.('Error al conectar con Google')}
            text="continue_with"
            shape="rectangular"
            width="100%"
        />
    );
}

// Uso en Login.tsx
function LoginPage() {
    return (
        <div>
            <GoogleLoginButton
                onSuccess={(data) => console.log('Login exitoso', data)}
                onError={(err) => toast.error(err)}
            />

            <Divider>o</Divider>

            <form onSubmit={handleEmailLogin}>
                {/* Formulario tradicional */}
            </form>
        </div>
    );
}
```

**Provider en App.tsx:**

```typescript
// main.tsx o App.tsx
import { GoogleOAuthProvider } from '@react-oauth/google';

function App() {
    return (
        <GoogleOAuthProvider clientId={import.meta.env.VITE_GOOGLE_CLIENT_ID}>
            <Router>
                {/* ... */}
            </Router>
        </GoogleOAuthProvider>
    );
}
```

**Pantalla de Bienvenida (usuario nuevo via Google):**

```
┌─────────────────────────────────────────────────────────────────────────┐
│                         BIENVENIDO A MVP                                 │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                          │
│  Hola Juan! Tu cuenta fue creada exitosamente.                          │
│                                                                          │
│  Para completar tu perfil, necesitamos algunos datos de tu negocio:     │
│                                                                          │
│  ┌────────────────────────────────────────────────────────────────────┐ │
│  │                                                                     │ │
│  │  Nombre del negocio *   [____________________________]             │ │
│  │                                                                     │ │
│  │  NIT (opcional)         [____________________________]             │ │
│  │                                                                     │ │
│  │  Telefono               [____________________________]             │ │
│  │                                                                     │ │
│  │                                                                     │ │
│  │                [ Completar despues ]  [ Guardar y continuar ]       │ │
│  └────────────────────────────────────────────────────────────────────┘ │
│                                                                          │
└─────────────────────────────────────────────────────────────────────────┘
```

**Vincular cuenta Google a usuario existente:**

Si un usuario se registro con email/password y luego quiere vincular Google:

```
POST /auth/vincular-google
Header: Authorization: Bearer {token}
Body: { idToken }

1. Verificar token Google
2. Verificar email coincide con usuario logueado
3. UPDATE Usuarios SET ProviderAuth = 'google', ProviderUserId = {sub}
4. Response: { mensaje: "Google vinculado correctamente" }
```

**UI en Configuracion > Cuenta:**

```
┌─────────────────────────────────────────────────────────────────────────┐
│  CONFIGURACION > MI CUENTA                                               │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                          │
│  Metodos de inicio de sesion:                                           │
│                                                                          │
│  Email y contrasena          [ Activo ]                                 │
│  juan@empresa.com                                                        │
│                                                                          │
│  Google                      [ Vincular ]                                │
│  No vinculado                                                            │
│                                                                          │
└─────────────────────────────────────────────────────────────────────────┘

-- Si ya esta vinculado:

│  Google                      [ Vinculado ]  [Desvincular]               │
│  juan@gmail.com                                                          │
```

**Casos especiales:**

| Escenario | Comportamiento |
|-----------|---------------|
| Usuario Google intenta login con email/pass | "Esta cuenta usa Google. Haz clic en 'Continuar con Google'" |
| Usuario email/pass intenta vincular Google con otro email | Error: "El email de Google debe coincidir con tu cuenta" |
| Usuario desvincula Google y no tiene password | Forzar a crear password primero |

---

### 4. JWT Tokens

**Access Token (1 hora):**

```json
{
  "sub": "123",
  "tenant_id": 456,
  "email": "usuario@empresa.com",
  "nombre": "Juan Perez",
  "rol": "admin",
  "permisos": ["inventory:*", "orders:*", "customers:*", "settings:*"],
  "iat": 1705127056,
  "exp": 1705130656,
  "iss": "mvp-api",
  "aud": "mvp-app"
}
```

**Refresh Token:**

```sql
-- Almacenado en BD para poder revocar
CREATE TABLE RefreshTokens (
    Id INT PRIMARY KEY IDENTITY,
    UsuarioId INT NOT NULL REFERENCES Usuarios(Id) ON DELETE CASCADE,
    Token VARCHAR(500) NOT NULL UNIQUE,    -- UUID o hash
    Expira DATETIME NOT NULL,
    Revocado BIT DEFAULT 0,
    CreadoEn DATETIME DEFAULT GETDATE(),
    CreadoDesdeIP VARCHAR(50),
    ReemplazadoPor VARCHAR(500)            -- Token rotacion
);
```

**Configuracion:**

| Parametro | Valor |
|-----------|-------|
| Access Token TTL | 1 hora |
| Refresh Token TTL | 7 dias (30 con "recordarme") |
| Algoritmo | RS256 (clave publica/privada) |
| Issuer | mvp-api |
| Audience | mvp-app |

---

### 5. Refresh Token

```
1. Access token expira (o esta por expirar)

2. POST /auth/refresh
   Body: { refreshToken }

3. Backend:
   a. Buscar refresh token en BD
   b. Verificar no revocado
   c. Verificar no expirado
   d. Verificar usuario activo

4. Rotacion de tokens (seguridad):
   a. Revocar token actual (Revocado = 1)
   b. Generar NUEVO refresh token
   c. Guardar nuevo token (ReemplazadoPor = nuevo)
   d. Generar nuevo access token

5. Response: { accessToken, refreshToken, expiresIn }
```

**Deteccion de robo de tokens:**

```
Si alguien intenta usar un refresh token ya rotado:
1. El token existe pero Revocado = 1
2. Esto indica posible robo
3. REVOCAR TODA LA CADENA de tokens del usuario
4. Response: 401 "Sesion comprometida, inicia sesion nuevamente"
5. Notificar al usuario por email
```

---

### 6. Logout

```
1. POST /auth/logout
   Header: Authorization: Bearer {accessToken}
   Body: { refreshToken }

2. Backend:
   a. Revocar refresh token actual
   b. (Opcional) Agregar access token a blacklist en Redis (TTL = tiempo restante)

3. Response: { mensaje: "Sesion cerrada" }

4. Frontend:
   a. Eliminar tokens de localStorage/memoria
   b. Redirigir a /login
```

**Logout de todos los dispositivos:**

```
POST /auth/logout-all

1. Revocar TODOS los refresh tokens del usuario
2. Util si usuario sospecha que su cuenta fue comprometida
```

---

### 7. Recuperacion de Contrasena

**Paso 1 - Solicitar reset:**

```
┌─────────────────────────────────────────────────────────────────────────┐
│                       RECUPERAR CONTRASENA                               │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                          │
│  Ingresa tu email y te enviaremos instrucciones para                    │
│  restablecer tu contrasena.                                             │
│                                                                          │
│  Email    [____________________________]                                │
│                                                                          │
│           [ Enviar instrucciones ]                                       │
│                                                                          │
│  [Volver a iniciar sesion]                                              │
└─────────────────────────────────────────────────────────────────────────┘
```

**Flujo:**

```
1. POST /auth/recuperar-password
   Body: { email }

2. Backend (SIEMPRE responder igual para no revelar si email existe):
   a. Buscar usuario por email
   b. Si existe Y email verificado:
      - Generar token (UUID)
      - UPDATE Usuarios SET ResetPasswordToken = token, ResetPasswordExpira = +1hora
      - Enviar email
   c. Si no existe: no hacer nada (pero responder igual)

3. Response: { mensaje: "Si el email existe, recibiras instrucciones" }
```

**Email enviado:**

```
Asunto: Restablecer contrasena - MVP

Hola [Nombre],

Recibimos una solicitud para restablecer tu contrasena.

Haz clic aqui para crear una nueva contrasena:

[Restablecer contrasena]
https://app.ejemplo.com/reset-password?token=xyz789...

Este enlace expira en 1 hora.

Si no solicitaste esto, ignora este mensaje.
Tu contrasena no cambiara hasta que crees una nueva.

---
MVP - Sistema de Inventario
```

**Paso 2 - Crear nueva contrasena:**

```
┌─────────────────────────────────────────────────────────────────────────┐
│                       NUEVA CONTRASENA                                   │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                          │
│  Nueva contrasena        [____________________________]                 │
│                                                                          │
│  Confirmar contrasena    [____________________________]                 │
│                                                                          │
│  Requisitos:                                                            │
│  [✓] Minimo 8 caracteres                                                │
│  [✓] Al menos una mayuscula                                             │
│  [✓] Al menos un numero                                                 │
│  [ ] Al menos un caracter especial                                      │
│                                                                          │
│               [ Guardar nueva contrasena ]                               │
└─────────────────────────────────────────────────────────────────────────┘
```

**Flujo:**

```
1. POST /auth/reset-password
   Body: { token, nuevaPassword }

2. Backend:
   a. Buscar usuario por token
   b. Verificar token no expirado
   c. Validar nueva password cumple politicas
   d. Hash nueva password con Argon2id
   e. UPDATE Usuarios SET
        PasswordHash = nuevo_hash,
        ResetPasswordToken = NULL,
        ResetPasswordExpira = NULL
   f. Revocar todos los refresh tokens (forzar re-login)

3. Response: { mensaje: "Contrasena actualizada" }

4. Redirigir a /login?password-reset=true
```

---

### 8. Registro de Usuarios (por Admin del Tenant)

Solo el admin del tenant puede crear usuarios adicionales.

```
┌─────────────────────────────────────────────────────────────────────────┐
│  CONFIGURACION > USUARIOS                               [ + Nuevo ]      │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                          │
│  | Nombre        | Email              | Rol        | Estado  | Acc    | │
│  |---------------|--------------------|-----------:|---------|--------| │
│  | Juan Perez    | juan@empresa.com   | Admin      | Activo  | [...]  | │
│  | Maria Lopez   | maria@empresa.com  | Vendedor   | Activo  | [...]  | │
│  | Pedro Gomez   | pedro@empresa.com  | Bodeguero  | Inactivo| [...]  | │
│                                                                          │
│  Usuarios: 3 de 5 (Plan Pro)                                            │
└─────────────────────────────────────────────────────────────────────────┘
```

**Modal crear usuario:**

```
┌─────────────────────────────────────────────────────────────────────────┐
│  NUEVO USUARIO                                                    [X]   │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                          │
│  Nombre *          [____________________________]                       │
│  Email *           [____________________________]                       │
│  Telefono          [____________________________]                       │
│                                                                          │
│  Rol *             [▼ Seleccionar rol          ]                       │
│                      - Admin                                            │
│                      - Vendedor                                         │
│                      - Bodeguero                                        │
│                      - Visualizador                                     │
│                                                                          │
│  [ ] Enviar email de invitacion (el usuario creara su contrasena)      │
│                                                                          │
│                    [ Cancelar ]  [ Crear usuario ]                       │
└─────────────────────────────────────────────────────────────────────────┘
```

**Flujo:**

```
1. POST /usuarios
   Header: Authorization: Bearer {token}
   Body: { nombre, email, telefono, rol, enviarInvitacion }

2. Validaciones:
   a. Usuario autenticado es admin del tenant
   b. Limite de usuarios del plan no excedido
   c. Email no existe en el tenant
   d. Rol valido

3. Backend:
   a. INSERT Usuarios (TenantId del token, EmailVerificado = false)
   b. Si enviarInvitacion:
      - Generar token de invitacion
      - Enviar email con link para crear contrasena
   c. Si no enviarInvitacion:
      - Admin debera compartir contrasena temporal manualmente

4. Response: { usuario, mensaje }
```

**Email de invitacion:**

```
Asunto: Te invitaron a MVP - [Nombre Empresa]

Hola [Nombre],

[Admin] te invito a unirte a [Nombre Empresa] en MVP.

Tu rol sera: [Vendedor]

Para comenzar, crea tu contrasena:

[Crear mi contrasena]
https://app.ejemplo.com/invitacion?token=abc123...

Este enlace expira en 48 horas.

---
MVP - Sistema de Inventario
```

---

### 9. Bloqueo por Intentos Fallidos

**Configuracion:**

| Parametro | Valor |
|-----------|-------|
| Max intentos | 5 |
| Tiempo bloqueo | 15 minutos |
| Reset intentos | Login exitoso |

**Campos en tabla Usuarios:**

```sql
ALTER TABLE Usuarios ADD
    IntentosFallidos INT DEFAULT 0,
    BloqueadoHasta DATETIME NULL;
```

**Logica:**

```typescript
async function validarLogin(email: string, password: string) {
    const usuario = await getUsuario(email);

    // Verificar si esta bloqueado
    if (usuario.BloqueadoHasta && usuario.BloqueadoHasta > new Date()) {
        const minutosRestantes = Math.ceil(
            (usuario.BloqueadoHasta - new Date()) / 60000
        );
        throw new Error(`Cuenta bloqueada. Intenta en ${minutosRestantes} minutos`);
    }

    // Verificar password
    const passwordValido = await argon2.verify(usuario.PasswordHash, password);

    if (!passwordValido) {
        // Incrementar intentos
        usuario.IntentosFallidos++;

        if (usuario.IntentosFallidos >= 5) {
            usuario.BloqueadoHasta = addMinutes(new Date(), 15);
            await guardarUsuario(usuario);
            throw new Error('Cuenta bloqueada por 15 minutos');
        }

        await guardarUsuario(usuario);
        throw new Error(`Credenciales invalidas. ${5 - usuario.IntentosFallidos} intentos restantes`);
    }

    // Login exitoso - resetear
    usuario.IntentosFallidos = 0;
    usuario.BloqueadoHasta = null;
    await guardarUsuario(usuario);

    return usuario;
}
```

**Respuesta al usuario:**

```
Intento 1-4: "Credenciales invalidas"
Intento 5:   "Cuenta bloqueada por 15 minutos. ¿Olvidaste tu contrasena?"
Durante bloqueo: "Cuenta bloqueada. Intenta en X minutos"
```

---

### 10. Politicas de Contrasena

**Requisitos:**

| Requisito | Valor |
|-----------|-------|
| Longitud minima | 8 caracteres |
| Mayuscula | Al menos 1 |
| Minuscula | Al menos 1 |
| Numero | Al menos 1 |
| Caracter especial | Recomendado (no obligatorio) |
| No igual al email | Si |
| No igual a anterior | Si (al cambiar) |

**Validacion backend:**

```typescript
function validarPassword(password: string, email: string): ValidationResult {
    const errores: string[] = [];

    if (password.length < 8) {
        errores.push('Minimo 8 caracteres');
    }
    if (!/[A-Z]/.test(password)) {
        errores.push('Al menos una mayuscula');
    }
    if (!/[a-z]/.test(password)) {
        errores.push('Al menos una minuscula');
    }
    if (!/[0-9]/.test(password)) {
        errores.push('Al menos un numero');
    }
    if (password.toLowerCase().includes(email.split('@')[0].toLowerCase())) {
        errores.push('No puede contener tu nombre de usuario');
    }

    // Advertencias (no bloquean)
    const advertencias: string[] = [];
    if (!/[!@#$%^&*(),.?":{}|<>]/.test(password)) {
        advertencias.push('Recomendamos agregar un caracter especial');
    }

    return {
        valido: errores.length === 0,
        errores,
        advertencias,
        fortaleza: calcularFortaleza(password)  // debil, media, fuerte
    };
}
```

**UI indicador de fortaleza:**

```
Contrasena: [abc12345___________]

Fortaleza: [████░░░░░░] Debil
           [██████░░░░] Media
           [██████████] Fuerte
```

---

### 11. Permisos RBAC

**Roles predefinidos:**

| Rol | Descripcion |
|-----|-------------|
| admin | Control total del tenant |
| vendedor | Pedidos, clientes, consultas IA |
| bodeguero | Inventario, movimientos |
| visualizador | Solo lectura |

**Matriz de permisos:**

| Permiso | Admin | Vendedor | Bodeguero | Visualizador |
|---------|:-----:|:--------:|:---------:|:------------:|
| inventory:read | x | x | x | x |
| inventory:write | x | | x | |
| inventory:delete | x | | | |
| orders:read | x | x | x | x |
| orders:write | x | x | | |
| orders:delete | x | | | |
| customers:read | x | x | | x |
| customers:write | x | x | | |
| customers:delete | x | | | |
| reports:basic | x | x | x | x |
| reports:advanced | x | | | |
| reports:export | x | x | | |
| ai:use | x | x | | |
| whatsapp:view | x | x | | |
| whatsapp:config | x | | | |
| settings:read | x | | | |
| settings:write | x | | | |
| users:read | x | | | |
| users:write | x | | | |

**Middleware de autorizacion:**

```csharp
[AttributeUsage(AttributeTargets.Method | AttributeTargets.Class)]
public class RequierePermisoAttribute : Attribute, IAuthorizationFilter
{
    private readonly string _permiso;

    public RequierePermisoAttribute(string permiso)
    {
        _permiso = permiso;
    }

    public void OnAuthorization(AuthorizationFilterContext context)
    {
        var permisos = context.HttpContext.User.Claims
            .Where(c => c.Type == "permisos")
            .Select(c => c.Value);

        // Verificar permiso exacto o wildcard
        var tienePermiso = permisos.Any(p =>
            p == _permiso ||
            p.EndsWith(":*") && _permiso.StartsWith(p.Replace(":*", ""))
        );

        if (!tienePermiso)
        {
            context.Result = new ForbidResult();
        }
    }
}

// Uso en controllers
[ApiController]
[Route("api/productos")]
public class ProductosController : ControllerBase
{
    [HttpGet]
    [RequierePermiso("inventory:read")]
    public async Task<IActionResult> Listar() { }

    [HttpPost]
    [RequierePermiso("inventory:write")]
    public async Task<IActionResult> Crear() { }

    [HttpDelete("{id}")]
    [RequierePermiso("inventory:delete")]
    public async Task<IActionResult> Eliminar(int id) { }
}
```

---

### 12. Multi-Tenant

**Principio:** Cada tabla tiene `TenantId`. Nunca se accede a datos de otro tenant.

**Flujo de aislamiento:**

```
1. Request llega con JWT
2. Middleware extrae tenant_id del token
3. Setea TenantContext (scoped service)
4. EF Core aplica filtros globales automaticamente
5. Toda query incluye WHERE TenantId = @current
```

**Implementacion EF Core:**

```csharp
// TenantContext.cs
public interface ITenantContext
{
    int TenantId { get; }
}

public class TenantContext : ITenantContext
{
    public int TenantId { get; set; }
}

// MVPContext.cs
public class MVPContext : DbContext
{
    private readonly ITenantContext _tenant;

    public MVPContext(DbContextOptions options, ITenantContext tenant)
        : base(options)
    {
        _tenant = tenant;
    }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        // Filtros globales para TODAS las entidades con TenantId
        modelBuilder.Entity<Producto>()
            .HasQueryFilter(p => p.TenantId == _tenant.TenantId);

        modelBuilder.Entity<Cliente>()
            .HasQueryFilter(c => c.TenantId == _tenant.TenantId);

        modelBuilder.Entity<Pedido>()
            .HasQueryFilter(p => p.TenantId == _tenant.TenantId);

        // ... todas las entidades
    }

    // Override SaveChanges para auto-asignar TenantId
    public override int SaveChanges()
    {
        foreach (var entry in ChangeTracker.Entries())
        {
            if (entry.State == EntityState.Added)
            {
                var tenantProp = entry.Entity.GetType().GetProperty("TenantId");
                if (tenantProp != null)
                {
                    tenantProp.SetValue(entry.Entity, _tenant.TenantId);
                }
            }
        }
        return base.SaveChanges();
    }
}
```

**Middleware:**

```csharp
public class TenantMiddleware
{
    public async Task InvokeAsync(HttpContext context, ITenantContext tenantContext)
    {
        var tenantId = context.User.FindFirst("tenant_id")?.Value;

        if (int.TryParse(tenantId, out var id))
        {
            ((TenantContext)tenantContext).TenantId = id;
        }

        await _next(context);
    }
}
```

**Aislamiento por componente:**

| Componente | Estrategia |
|------------|------------|
| SQL Server | `TenantId` en cada tabla + filtros EF |
| Redis | Prefijo `tenant:{id}:` en todas las keys |
| WhatsApp Sessions | Carpeta `/sessions/{tenantId}/` |
| MCP Context | Key `mcp:{tenantId}:{sessionId}` |
| Uploads | Path `/uploads/{tenantId}/` |

---

### 13. Super Admin

**Diferente al admin de tenant.** El Super Admin gestiona la plataforma completa.

**Autenticacion separada:**

```
URL: /superadmin/login (diferente al /login normal)
Tabla: SuperAdmins (separada de Usuarios)
JWT: claim "tipo": "superadmin"
```

**Tabla SuperAdmins:**

```sql
CREATE TABLE SuperAdmins (
    Id INT PRIMARY KEY IDENTITY,
    Email VARCHAR(200) NOT NULL UNIQUE,
    PasswordHash VARCHAR(500) NOT NULL,
    Nombre VARCHAR(200) NOT NULL,
    Rol VARCHAR(50) DEFAULT 'admin',      -- admin, soporte, readonly
    Estado VARCHAR(20) DEFAULT 'activo',
    UltimoAcceso DATETIME,
    CreadoEn DATETIME DEFAULT GETDATE()
);
```

**Permisos Super Admin:**

| Accion | Admin | Soporte | Readonly |
|--------|:-----:|:-------:|:--------:|
| Ver dashboard | x | x | x |
| Ver tenants | x | x | x |
| Editar tenants | x | x | |
| Suspender tenants | x | | |
| Ver pagos | x | x | x |
| Reembolsar pagos | x | | |
| Gestionar proxies | x | x | |
| Gestionar planes | x | | |
| Crear super admins | x | | |

**Middleware Super Admin:**

```csharp
[AttributeUsage(AttributeTargets.Class | AttributeTargets.Method)]
public class SuperAdminOnlyAttribute : Attribute, IAuthorizationFilter
{
    public void OnAuthorization(AuthorizationFilterContext context)
    {
        var tipo = context.HttpContext.User.FindFirst("tipo")?.Value;

        if (tipo != "superadmin")
        {
            context.Result = new ForbidResult();
        }
    }
}

// Controllers de admin
[ApiController]
[Route("api/admin")]
[SuperAdminOnly]
public class AdminController : ControllerBase
{
    [HttpGet("tenants")]
    public async Task<IActionResult> ListarTenants() { }

    [HttpPost("tenants/{id}/suspender")]
    public async Task<IActionResult> SuspenderTenant(int id) { }
}
```

---

### 14. Rate Limiting

**Por IP (no autenticado):**

| Endpoint | Limite | Ventana |
|----------|--------|---------|
| /auth/login | 10 | 15 min |
| /auth/registro | 5 | 1 hora |
| /auth/recuperar-password | 3 | 1 hora |

**Por Usuario (autenticado):**

| Endpoint | Limite | Ventana |
|----------|--------|---------|
| API general | 1000 | 1 min |
| /mcp/message (IA) | 60 | 1 min |
| /wa/send | 30 | 1 hora |

**Implementacion con Redis:**

```csharp
public class RateLimitMiddleware
{
    public async Task InvokeAsync(HttpContext context, IRedis redis)
    {
        var key = GetRateLimitKey(context);
        var config = GetRateLimitConfig(context.Request.Path);

        var count = await redis.IncrementAsync(key);

        if (count == 1)
        {
            await redis.ExpireAsync(key, config.Ventana);
        }

        if (count > config.Limite)
        {
            context.Response.StatusCode = 429;
            context.Response.Headers["Retry-After"] = config.Ventana.TotalSeconds.ToString();
            await context.Response.WriteAsJsonAsync(new {
                error = "Demasiadas solicitudes",
                retryAfter = config.Ventana.TotalSeconds
            });
            return;
        }

        // Headers informativos
        context.Response.Headers["X-RateLimit-Limit"] = config.Limite.ToString();
        context.Response.Headers["X-RateLimit-Remaining"] = (config.Limite - count).ToString();

        await _next(context);
    }

    private string GetRateLimitKey(HttpContext context)
    {
        var userId = context.User.FindFirst("sub")?.Value;

        if (userId != null)
        {
            return $"ratelimit:user:{userId}:{context.Request.Path}";
        }

        var ip = context.Connection.RemoteIpAddress;
        return $"ratelimit:ip:{ip}:{context.Request.Path}";
    }
}
```

---

### 15. Protecciones de Seguridad

**CORS:**

```csharp
builder.Services.AddCors(options =>
{
    options.AddPolicy("Production", policy =>
    {
        policy.WithOrigins(
            "https://app.ejemplo.com",
            "https://admin.ejemplo.com"
        )
        .AllowAnyHeader()
        .AllowAnyMethod()
        .AllowCredentials();
    });
});
```

**Headers de seguridad:**

```csharp
app.Use(async (context, next) =>
{
    context.Response.Headers.Add("X-Content-Type-Options", "nosniff");
    context.Response.Headers.Add("X-Frame-Options", "DENY");
    context.Response.Headers.Add("X-XSS-Protection", "1; mode=block");
    context.Response.Headers.Add("Referrer-Policy", "strict-origin-when-cross-origin");
    context.Response.Headers.Add("Content-Security-Policy",
        "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'");

    await next();
});
```

**Validacion de entrada:**

```csharp
// Usar DataAnnotations + FluentValidation
public class CrearProductoRequest
{
    [Required]
    [StringLength(200)]
    public string Nombre { get; set; }

    [Required]
    [StringLength(50)]
    [RegularExpression(@"^[a-zA-Z0-9-]+$")]  // Solo alfanumerico
    public string Codigo { get; set; }

    [Range(0, 999999999.99)]
    public decimal PrecioVenta { get; set; }
}
```

**SQL Injection - Prevenido por EF Core:**

```csharp
// BIEN - Parametrizado automaticamente
var productos = await _db.Productos
    .Where(p => p.Nombre.Contains(busqueda))
    .ToListAsync();

// MAL - Nunca hacer esto
var productos = await _db.Productos
    .FromSqlRaw($"SELECT * FROM Productos WHERE Nombre LIKE '%{busqueda}%'")
    .ToListAsync();
```

**XSS - Sanitizacion:**

```csharp
// En el frontend: React escapa por defecto
// En el backend: sanitizar HTML si se permite
public static string SanitizarHtml(string input)
{
    var sanitizer = new HtmlSanitizer();
    return sanitizer.Sanitize(input);
}
```

---

### 16. Endpoints de Autenticacion

| Metodo | Endpoint | Descripcion | Auth |
|--------|----------|-------------|------|
| POST | /auth/registro | Registrar nuevo tenant | No |
| POST | /auth/login | Iniciar sesion | No |
| POST | /auth/google | Login/Registro con Google | No |
| POST | /auth/vincular-google | Vincular Google a cuenta existente | Si |
| DELETE | /auth/desvincular-google | Desvincular Google | Si |
| POST | /auth/refresh | Renovar tokens | No (refresh token) |
| POST | /auth/logout | Cerrar sesion | Si |
| POST | /auth/logout-all | Cerrar todas las sesiones | Si |
| GET | /auth/verificar-email | Verificar email (link) | No (token) |
| POST | /auth/reenviar-verificacion | Reenviar email verificacion | No |
| POST | /auth/recuperar-password | Solicitar reset password | No |
| POST | /auth/reset-password | Crear nueva password | No (token) |
| GET | /auth/me | Obtener usuario actual | Si |
| PUT | /auth/me | Actualizar perfil | Si |
| PUT | /auth/cambiar-password | Cambiar password (logueado) | Si |

---

### 17. Flujo Visual Completo

```
                          ┌─────────────────────────────────────┐
                          │           REGISTRO                   │
                          │  POST /auth/registro                 │
                          └──────────────┬──────────────────────┘
                                         │
                                         ▼
                          ┌─────────────────────────────────────┐
                          │      EMAIL VERIFICACION              │
                          │  GET /auth/verificar-email?token=   │
                          └──────────────┬──────────────────────┘
                                         │
                                         ▼
┌───────────────────┐     ┌─────────────────────────────────────┐
│ RECUPERAR         │     │           LOGIN                      │
│ PASSWORD          │◄────│  POST /auth/login                    │
│                   │     └──────────────┬──────────────────────┘
│ POST /recuperar   │                    │
│ POST /reset       │                    ▼
└───────────────────┘     ┌─────────────────────────────────────┐
                          │     ACCESS TOKEN (1h)                │
                          │     REFRESH TOKEN (7d)               │
                          └──────────────┬──────────────────────┘
                                         │
                          ┌──────────────┼──────────────┐
                          │              │              │
                          ▼              ▼              ▼
                   ┌───────────┐  ┌───────────┐  ┌───────────┐
                   │  API      │  │  REFRESH  │  │  LOGOUT   │
                   │  Calls    │  │  Token    │  │           │
                   │           │  │           │  │  POST     │
                   │  Bearer   │  │  POST     │  │  /logout  │
                   │  token    │  │  /refresh │  │           │
                   └───────────┘  └───────────┘  └───────────┘
```
