# Documentación técnica — Hotel Boutique

Este documento describe la arquitectura, el modelo de datos, la API, la seguridad, la instalación y el despliegue del sistema. Algunos temas ya tienen una guía más detallada en el repositorio; en esos casos se enlaza:

- [backend/README.md](../backend/README.md): capas del backend y autenticación paso a paso.
- [frontend/README.md](../frontend/README.md): cómo levantar la interfaz.
- [README_PRUEBAS.md](../README_PRUEBAS.md): guía completa de pruebas.

## Contenido

1. [Visión general](#1-visión-general)
2. [Arquitectura](#2-arquitectura)
3. [Tecnologías](#3-tecnologías)
4. [Estructura del repositorio](#4-estructura-del-repositorio)
5. [Modelo de datos](#5-modelo-de-datos)
6. [Reglas de negocio](#6-reglas-de-negocio)
7. [API REST](#7-api-rest)
8. [Seguridad](#8-seguridad)
9. [Frontend](#9-frontend)
10. [Instalación y ejecución local](#10-instalación-y-ejecución-local)
11. [Variables de entorno](#11-variables-de-entorno)
12. [Ambientes y despliegue](#12-ambientes-y-despliegue)
13. [Integración continua](#13-integración-continua)
14. [Estrategia de pruebas](#14-estrategia-de-pruebas)
15. [Limitaciones conocidas](#15-limitaciones-conocidas)

---

## 1. Visión general

Hotel Boutique es una aplicación web para la operación de un hotel pequeño. Cubre todo el ciclo de una estancia: reservación, check-in, consumos, liquidación, pago, check-out y comprobante. También incluye la administración de usuarios, habitaciones y productos, y reportes operativos y financieros.

Tiene dos roles: `ADMIN` y `RECEPCIONISTA`. Cada uno tiene su propio menú y sus propios permisos en la API.

## 2. Arquitectura

```mermaid
flowchart LR
    U[Navegador] --> F[Frontend<br/>React 19 + Vite 7]
    F -->|/api/v1 · JSON · JWT Bearer| B[API REST<br/>Node.js + Express 5]
    B --> M[(MongoDB<br/>replica set)]
    subgraph Pruebas
      J[Jest / Supertest]
      S[Selenium WebDriver]
      P[Postman / Newman]
      JM[JMeter]
    end
    J --> B
    J --> F
    S --> F
    P --> B
    JM --> B
```

El backend está organizado en capas. Cada capa tiene una sola responsabilidad:

```text
Ruta → Middleware (JWT, rol, validación) → Controlador → Servicio → Modelo (Mongoose) → MongoDB
```

| Capa | Carpeta | Responsabilidad |
|---|---|---|
| Rutas | `backend/src/routes` | Definen los endpoints, los permisos por rol y las validaciones con `express-validator`. |
| Middlewares | `backend/src/middlewares` | `protect` verifica el JWT, `restrictTo` revisa el rol, `validate` responde 400 si los datos no son válidos y `errorHandler` centraliza los errores. |
| Controladores | `backend/src/controllers` | Traducen la petición HTTP en una llamada al servicio y arman la respuesta. |
| Servicios | `backend/src/services` | Contienen la lógica de negocio, las transacciones y los cálculos. |
| Modelos | `backend/src/models` | Esquemas de Mongoose: `User`, `Room`, `Product`, `Reservation` y `Counter`. |
| Utilidades | `backend/src/utils` | `AppError`, `catchAsync`, `logger` y el manejo de fechas de reservaciones. |

## 3. Tecnologías

| Capa | Tecnología |
|---|---|
| Frontend | React 19, Vite 7, JavaScript, CSS propio |
| Backend | Node.js (CI usa la versión 24), Express 5, Mongoose |
| Base de datos | MongoDB 8 como replica set, necesario para las transacciones |
| Seguridad | JWT (`jsonwebtoken`), `bcryptjs`, `helmet`, `cors`, `express-rate-limit`, `express-validator` |
| Pruebas | Jest, Supertest, Testing Library, Selenium WebDriver, Postman/Newman, Apache JMeter |
| CI | GitHub Actions |
| Hosting | Render, tanto para la API de QA como para la de producción |

## 4. Estructura del repositorio

```text
ProyectoDePruebasEImplementacion/
├── .github/workflows/ci.yml      # Pipeline de integración continua
├── backend/
│   ├── src/
│   │   ├── config/               # env.js, database.js
│   │   ├── constants/            # roles, tipos de habitación, datos del hotel
│   │   ├── controllers/
│   │   ├── middlewares/
│   │   ├── models/
│   │   ├── routes/               # + pruebas HTTP *.test.js
│   │   ├── services/             # + pruebas unitarias *.test.js
│   │   ├── scripts/              # seedAdmin.js, migrateUserRoles.js
│   │   ├── unit-tests/
│   │   ├── integration-tests/    # MongoDB real (replica set)
│   │   ├── app.js                # Configuración de Express
│   │   └── server.js             # Punto de entrada
│   └── postman/                  # Colección, entorno y reportes
├── frontend/
│   ├── src/
│   │   ├── App.jsx               # Login, menú por rol y navegación
│   │   ├── pages/                # Una página por opción del menú
│   │   ├── components/
│   │   └── services/api.js       # Cliente HTTP de la API
│   └── tests/
│       ├── unit/                 # Jest + Testing Library
│       └── e2e/                  # Selenium (Page Object Model) y UAT
├── performance/                  # Plan JMeter y resultados
├── docs/                         # Documentación de entrega (esta carpeta)
├── README.md
└── README_PRUEBAS.md
```

## 5. Modelo de datos

```mermaid
erDiagram
    USER ||--o{ RESERVATION : "crea (createdBy)"
    ROOM ||--o{ RESERVATION : "se asigna a"
    RESERVATION ||--o{ CONSUMPTION : "contiene"
    PRODUCT ||--o{ CONSUMPTION : "se carga como"
    RESERVATION ||--o| SETTLEMENT : "se liquida en"
    RESERVATION ||--o| CANCELLATION : "puede tener"

    USER {
        string name
        string email UK
        string password "bcrypt, select:false"
        string role "ADMIN | RECEPCIONISTA"
        bool isActive
        number tokenVersion "revocación de sesiones"
    }
    ROOM {
        string number UK
        string type "Sencilla|Doble|Triple|Familiar|Suite"
        string description
        number capacity "entero >= 1"
        number price ">= 0"
        string status
    }
    PRODUCT {
        string name UK
        string category
        string description
        number price ">= 0"
        number stock "entero >= 0"
        bool isActive
    }
    RESERVATION {
        object guest "nombre, correo, teléfono, identificación"
        string roomNumber "copia"
        string roomType "copia"
        date checkIn
        date checkOut
        number nights
        number nightlyRate "tarifa acordada"
        number totalAmount
        string status "reservada|ocupada|cancelada|finalizada"
        date checkInAt
        date checkOutAt
    }
    CONSUMPTION {
        string description
        number quantity
        number unitPrice
        number subtotal
        string status "registrado|anulado"
        string voidReason
    }
    SETTLEMENT {
        number actualNights
        number roomSubtotal
        number consumptionsTotal
        number additionalChargesTotal
        number totalAmount
        string paymentMethod "efectivo|tarjeta|transferencia"
        date paidAt
        string receiptNumber UK
    }
```

Los consumos, la liquidación (`settlement`) y la cancelación son subdocumentos que se guardan dentro de la reservación. La reservación guarda una copia del número, el tipo y la tarifa de la habitación. Así, si la habitación cambia después, el historial no se altera. `Counter` genera los números consecutivos de los comprobantes.

**Índices relevantes**

- `Reservation { room, status, checkIn, checkOut }`: consulta de disponibilidad.
- `Reservation { status, settlement.status, settlement.paidAt }`: pagos y reportes.
- `Reservation { settlement.receiptNumber }`: único y *sparse*.

## 6. Reglas de negocio

### Ciclo de vida de la reservación

```mermaid
stateDiagram-v2
    [*] --> reservada: POST /reservations (recepción)
    reservada --> reservada: PATCH (fechas, habitación, tarifa, huésped)
    reservada --> cancelada: POST /:id/cancel (motivo 3–500)
    reservada --> ocupada: POST /:id/check-in
    ocupada --> ocupada: consumos (registrar, corregir, anular)
    ocupada --> finalizada: POST /:id/check-out (pago + liquidación)
    cancelada --> [*]
    finalizada --> [*]
```

| Regla | Detalle |
|---|---|
| Disponibilidad | Se calcula sobre el rango `[checkIn, checkOut)`. Excluye las habitaciones fuera de servicio y las que tienen reservaciones activas que se cruzan con el rango. |
| Concurrencia | Crear, modificar, hacer check-in, consumir y hacer check-out se ejecutan dentro de transacciones de MongoDB, con comprobación del estado anterior. Dos solicitudes simultáneas no pueden asignar la misma habitación. |
| Fechas | Formato `AAAA-MM-DD`. El check-out debe ser posterior al check-in. |
| Tarifa | `nightlyRate` se guarda como copia de lo acordado. El total es noches × tarifa. |
| Modificar reservación | Solo se permite en estado `reservada`. |
| Cancelar | Solo antes del check-in. Exige un motivo de 3 a 500 caracteres. |
| Check-in | La reservación debe estar `reservada` y la habitación `disponible`. Las dos pasan a `ocupada`. |
| Consumos | Solo con estancia `ocupada`. El producto debe estar activo y tener existencias; las existencias se descuentan. La cantidad va de 1 a 1000. Se pueden corregir o anular (con motivo) mientras la cuenta siga abierta. |
| Check-out | Cobra el alojamiento por las noches reales, los consumos registrados y hasta 20 cargos adicionales. El método de pago puede ser efectivo, tarjeta o transferencia. La reservación pasa a `finalizada`, la habitación a `disponible` y se asigna un número de comprobante. |
| Comprobante | Solo se emite para estancias finalizadas y pagadas. |
| Usuarios | Los correos son únicos. La API de recepcionistas solo opera sobre cuentas `RECEPCIONISTA`. Una cuenta inactiva no puede iniciar sesión y sus tokens dejan de valer. |
| Habitaciones y productos | El número de habitación y el nombre de producto son únicos; un duplicado responde 409. Desactivar significa cambiar el estado, nunca borrar. |

## 7. API REST

- **URL base:** `/api/v1`.
- **Formato:** JSON.
- **Autenticación:** encabezado `Authorization: Bearer <JWT>`.
- **Salud:** `GET /health`, sin autenticación.

La colección [Postman](../backend/postman/Hotel-Boutique-API.postman_collection.json) documenta cada endpoint con ejemplos ejecutables: 78 solicitudes y 447 validaciones.

### Autenticación — `/api/v1/auth`

| Método | Ruta | Rol | Descripción |
|---|---|---|---|
| POST | `/login` | Público | Inicia sesión y devuelve un JWT. Límite: 10 intentos por 15 min. |
| POST | `/logout` | Autenticado | Revoca todos los tokens del usuario. |
| GET | `/me` | Autenticado | Devuelve el usuario actual. |
| PATCH | `/me` | Autenticado | Actualiza el perfil propio. Para cambiar la contraseña exige la actual. |
| POST | `/register` | ADMIN | Ruta antigua para crear recepcionistas. Se mantiene por compatibilidad. |

### Usuarios — `/api/v1/users` (solo ADMIN)

| Método | Ruta | Descripción |
|---|---|---|
| GET | `/` | Lista los recepcionistas, activos e inactivos. |
| POST | `/` | Crea un recepcionista. |
| POST | `/admin` | Crea un administrador. |
| PATCH | `/:id` | Edita una cuenta. |
| PATCH | `/:id/status` | Activa o desactiva una cuenta: `{ "isActive": false }`. |

### Habitaciones — `/api/v1/rooms`

| Método | Ruta | Rol | Descripción |
|---|---|---|---|
| GET | `/` | ADMIN, RECEPCIONISTA | Inventario con filtros. |
| POST | `/` | ADMIN | Registra una habitación (201; duplicado 409). |
| PATCH | `/:id` | ADMIN | Edita una habitación o cambia su estado. |

### Productos — `/api/v1/products`

| Método | Ruta | Rol | Descripción |
|---|---|---|---|
| GET | `/` | ADMIN, RECEPCIONISTA | Catálogo. |
| GET | `/categories` | ADMIN, RECEPCIONISTA | Categorías que existen. |
| POST | `/` | ADMIN | Registra un producto. |
| PATCH | `/:id` | ADMIN | Edita, activa o desactiva un producto. |

### Reservaciones — `/api/v1/reservations`

| Método | Ruta | Rol | Descripción |
|---|---|---|---|
| GET | `/availability?checkIn&checkOut` | ADMIN, RECEPCIONISTA | Habitaciones disponibles en el rango. |
| GET | `/` | ADMIN, RECEPCIONISTA | Lista reservaciones con filtros. |
| GET | `/:id` | ADMIN, RECEPCIONISTA | Detalle de una reservación. |
| POST | `/` | RECEPCIONISTA | Crea una reservación (201). |
| PATCH | `/:id` | RECEPCIONISTA | Modifica una reservación en estado `reservada`. |
| POST | `/:id/cancel` | ADMIN, RECEPCIONISTA | Cancela con motivo. |
| GET | `/check-ins/pending` | RECEPCIONISTA | Llegadas pendientes. |
| POST | `/:id/check-in` | RECEPCIONISTA | Registra el ingreso. |
| GET | `/:id/consumptions` | RECEPCIONISTA | Consumos de la estancia. |
| POST | `/:id/consumptions` | RECEPCIONISTA | Registra un consumo. |
| PATCH | `/:id/consumptions/:consumptionId` | RECEPCIONISTA | Corrige un consumo. |
| POST | `/:id/consumptions/:consumptionId/void` | RECEPCIONISTA | Anula un consumo. |
| GET | `/check-outs/pending` | RECEPCIONISTA | Estancias activas por cerrar. |
| POST | `/:id/check-out` | RECEPCIONISTA | Liquida, cobra y finaliza la estancia. |
| GET | `/:id/receipt` | ADMIN, RECEPCIONISTA | Comprobante de pago. |
| GET | `/receipts` | ADMIN, RECEPCIONISTA | Busca comprobantes. |
| GET | `/payments` | ADMIN | Lista pagos con filtros. |
| GET | `/payments/:id` | ADMIN | Detalle de un pago. |
| GET | `/settlements/history` | ADMIN | Historial de liquidaciones. |

### Administración — `/api/v1/admin` (solo ADMIN)

| Método | Ruta | Descripción |
|---|---|---|
| GET | `/dashboard` | Datos del panel del administrador. |
| GET | `/reports/occupancy` | Reporte de ocupación por rango de fechas. |
| GET | `/reports/income` | Reporte de ingresos (alojamiento, productos y cargos). |
| GET | `/reports/sales` | Ventas de productos. |

### Recepción — `/api/v1/reception` (ADMIN, RECEPCIONISTA)

| Método | Ruta | Descripción |
|---|---|---|
| GET | `/dashboard` | Datos del panel de recepción. |
| GET | `/reports/daily?date` | Reporte del día. |
| GET | `/reports/arrivals?date` | Llegadas programadas. |
| GET | `/reports/departures?date` | Salidas previstas. |
| GET | `/reports/occupancy` | Ocupación actual. |

### Códigos de respuesta

| Código | Cuándo |
|---|---|
| 200 / 201 | Operación exitosa o recurso creado. |
| 400 | Datos inválidos: validación o formato de fechas. |
| 401 | Falta el token, es inválido o expiró, o las credenciales son incorrectas. |
| 403 | El rol no tiene permiso, o la cuenta está desactivada. |
| 404 | El recurso o la ruta no existen. |
| 409 | Conflicto: duplicado, habitación no disponible o cambio de estado concurrente. |
| 429 | Se superó el límite de solicitudes. |
| 503 | MongoDB no admite transacciones porque no está configurado como replica set. |

## 8. Seguridad

| Control | Implementación |
|---|---|
| Contraseñas | Hash con bcrypt (costo 12) y `select: false`. Nunca aparecen en las respuestas. |
| Sesión | JWT firmado. `JWT_SECRET` debe tener al menos 32 bytes. El token incluye `ver`: al cerrar sesión, `tokenVersion` se incrementa y todos los tokens anteriores dejan de valer. |
| Autorización | `protect` y `restrictTo(...roles)` en cada ruta. Las cuentas inactivas se bloquean en el login y en cada petición. |
| Validación | `express-validator` en cada endpoint. Un cuerpo JSON no puede superar 10 kB. |
| Cabeceras | `helmet`. Se elimina el encabezado `x-powered-by`. |
| CORS | Solo se acepta el origen definido en `CORS_ORIGIN`. |
| Límite de solicitudes | 100 por IP cada 15 min en `/api`, y `AUTH_LOGIN_RATE_LIMIT_MAX` (10) para el login. En producción se activa `trust proxy` para que Render entregue la IP real. |
| Secretos | Los archivos `.env*` reales no se versionan. Solo se suben las plantillas `.env.example`. |
| Datos de prueba | QA usa una base aislada (`proyectoSemestre_pruebas`) con cuentas exclusivas de QA. |

## 9. Frontend

- `App.jsx` maneja el inicio de sesión, guarda el token en `sessionStorage` (`estancia.session.token`) y muestra el menú según el rol (`ADMIN_NAV_GROUPS` o `RECEPTION_NAV_GROUPS`).
- Cada opción del menú tiene su página en `src/pages/`. Por ejemplo: `RoomsPage`, `ReservationsPage`, `CheckInPage`, `ConsumptionPage`, `CheckOutPage`, `ReceiptsPage` y los reportes.
- `src/services/api.js` centraliza las llamadas HTTP a `/api/v1` y envía el JWT.
- En desarrollo, Vite redirige `/api` y `/health` al backend. El destino se configura con `VITE_BACKEND_URL`.
- El tema claro u oscuro se guarda en `localStorage`.
- Los formularios tienen etiquetas y atributos `aria-*`. Selenium aprovecha esa accesibilidad para encontrar los elementos.

## 10. Instalación y ejecución local

**Requisitos:** Node.js 20.19 o superior (22 o 24 recomendado), npm, MongoDB 8 como replica set y Google Chrome para Selenium.

**1. MongoDB como replica set**

Las reservaciones necesitan transacciones. Con Docker:

```bash
docker run -d --name mongo -p 27017:27017 mongo:8.0 --replSet rs0 --bind_ip_all
docker exec mongo mongosh --eval "rs.initiate({_id:'rs0',members:[{_id:0,host:'127.0.0.1:27017'}]})"
```

**2. Backend**

```bash
cd backend
npm ci
cp .env.example .env.development     # completa MONGODB_URI y JWT_SECRET
npm run seed:admin                   # crea el administrador inicial (ADMIN_EMAIL / ADMIN_PASSWORD)
npm run dev                          # http://localhost:3000
```

**3. Frontend**

```bash
cd frontend
npm ci
npm run dev                          # http://localhost:5173
```

**Comandos útiles**

| Dónde | Comando | Para qué |
|---|---|---|
| backend | `npm start` | Inicia la API en modo producción. |
| backend | `npm run migrate:roles` | Migra roles antiguos (`admin` y `user`) a `ADMIN` y `RECEPCIONISTA`. |
| frontend | `npm run build` / `npm run preview` | Genera y sirve el build de producción (`dist/`). |

## 11. Variables de entorno

**Backend** (`backend/.env.<NODE_ENV>`)

| Variable | Obligatoria | Ejemplo | Uso |
|---|---|---|---|
| `PORT` | No | `3000` | Puerto HTTP. |
| `MONGODB_URI` | Sí | `mongodb://127.0.0.1:27017/hotel?replicaSet=rs0` | Conexión a MongoDB. |
| `JWT_SECRET` | Sí | 64 caracteres hexadecimales | Firma de los tokens (mínimo 32 bytes). |
| `JWT_EXPIRES_IN` | No | `1d` | Vigencia del token. |
| `CORS_ORIGIN` | No | `http://localhost:5173` | Origen permitido. |
| `AUTH_LOGIN_RATE_LIMIT_MAX` | No | `10` | Intentos de login por 15 min. |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | Para `seed:admin` | — | Administrador inicial. |

**Frontend** (`frontend/.env.local`)

| Variable | Uso |
|---|---|
| `VITE_BACKEND_URL` | Destino del proxy de Vite. Por defecto, `http://localhost:3000`. |
| `VITE_API_BASE_URL` | Ruta base de la API. Por defecto, `/api/v1`. |

Para las variables de las pruebas E2E y UAT, consulta `frontend/tests/e2e/e2e.env.example` y `uat.local.env.example`.

## 12. Ambientes y despliegue

| Ambiente | API | Base de datos | Uso |
|---|---|---|---|
| Local | `http://localhost:3000` | MongoDB local | Desarrollo. |
| CI | `http://localhost:3000`, dentro del runner | MongoDB efímero en Docker | Pruebas automáticas en cada push o PR a `main`. |
| QA | `https://hotel-boutique-api-pruebas.onrender.com` | `proyectoSemestre_pruebas` (aislada) | Postman, Selenium y UAT. |
| Producción | `https://hotel-boutique-api.onrender.com` | Base de producción | Operación real. **Nunca se prueba contra producción.** |
| Frontend publicado | `https://hotel-boutique-b61q.onrender.com` | — | Interfaz web en Render. |

**Despliegue en Render**

- **Backend:** servicio web Node con *build* `npm ci` y *start* `npm start`, ejecutado desde `backend/`. Configura `NODE_ENV=production`, `MONGODB_URI` (MongoDB Atlas u otro replica set), `JWT_SECRET` y `CORS_ORIGIN` con la URL del frontend.
- **Frontend (recomendado):** el repositorio no incluye configuración de despliegue del frontend. La forma sugerida es un sitio estático: se ejecuta `npm run build` en `frontend/` y se publica `frontend/dist`. Para que el navegador llegue a la API, se define `VITE_API_BASE_URL` con la URL completa de la API (por ejemplo, `https://<api>/api/v1`) antes del build, o se agrega un *rewrite* de `/api/*` hacia el backend. La URL del frontend debe quedar en `CORS_ORIGIN` del backend.
- En el plan gratuito, Render duerme el servicio tras 15 minutos sin uso. La primera solicitud puede tardar cerca de un minuto. Antes de una demostración, abre `GET /health`.

## 13. Integración continua

[`.github/workflows/ci.yml`](../.github/workflows/ci.yml) se ejecuta en cada *push* o *pull request* a `main`, y también a mano:

| Job | Qué hace | Artefacto |
|---|---|---|
| `jest` | Pruebas unitarias y HTTP del backend, con cobertura | `backend-jest-reports` |
| `integration` | Integración con MongoDB 8 real en replica set | `backend-integration-results` |
| `frontend` | Jest y Testing Library, más la verificación de la configuración segura de Selenium | `frontend-jest-reports` |
| `newman` | Levanta la API con un administrador *seed* y ejecuta la colección Postman | `newman-resultados` (JUnit) |

Selenium no corre en Actions: necesita Chrome, credenciales de QA y datos preparados. Se ejecuta en local contra QA.

## 14. Estrategia de pruebas

El detalle completo está en [README_PRUEBAS.md](../README_PRUEBAS.md) y los resultados en [evidencias.md](evidencias.md).

| Nivel | Herramienta | Alcance |
|---|---|---|
| Unitarias | Jest | Servicios, modelos, middlewares, controladores y utilidades. |
| HTTP de rutas | Supertest con stubs | Contrato, validaciones y permisos de cada endpoint. |
| Integración | Jest + MongoDB real | Usuarios, reservaciones, seguridad, consumos y pagos con transacciones. |
| Componentes frontend | Jest + Testing Library | Páginas con la API simulada. |
| API Big Bang | Postman / Newman | 78 solicitudes y 447 validaciones del sistema completo. |
| E2E | Selenium WebDriver + Page Object Model | Login, habitaciones y disponibilidad, flujo completo de recepción y gestión del administrador. |
| Aceptación (UAT) | Selenium (smoke y sanity) | Verificación rápida del ambiente desplegado. |
| Rendimiento | Apache JMeter | Estrés con 10 usuarios concurrentes sobre los endpoints principales. |

## 15. Limitaciones conocidas

- **Transacciones:** MongoDB debe ser un replica set. En una instancia *standalone*, crear reservaciones responde 503.
- **Límite de solicitudes:** con 100 solicitudes cada 15 min por IP, correr todas las suites E2E seguidas contra QA puede recibir 429. Conviene correrlas por separado o esperar a que se libere el límite.
- **Render:** la API puede tardar cerca de un minuto en despertar.
- **Funciones no incluidas:** no hay recuperación de contraseña por correo, no se pueden eliminar usuarios (solo desactivarlos) y no se emite facturación electrónica.
