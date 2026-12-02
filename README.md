<div align="center">

# Hotel Boutique

### Plataforma web para la administración hotelera

[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-7-646CFF?logo=vite)](https://vite.dev/)
[![Node.js](https://img.shields.io/badge/Node.js-Express-339933?logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose-47A248?logo=mongodb)](https://www.mongodb.com/)
[![Jest](https://img.shields.io/badge/Jest-Pruebas-C21325?logo=jest)](https://jestjs.io/)
[![Selenium](https://img.shields.io/badge/Selenium-E2E-43B02A?logo=selenium&logoColor=white)](https://www.selenium.dev/)
[![Postman](https://img.shields.io/badge/Postman-API-FF6C37?logo=postman&logoColor=white)](https://www.postman.com/)
[![JMeter](https://img.shields.io/badge/JMeter-Performance-D22128?logo=apachejmeter&logoColor=white)](https://jmeter.apache.org/)
[![CI](https://img.shields.io/badge/GitHub_Actions-CI-2088FF?logo=githubactions)](.github/workflows/ci.yml)

<img src="repository_Sources/hotelVid.gif" alt="Demostración de Hotel Boutique" width="850">

</div>

## Descripción

Hotel Boutique es una aplicación web para administrar habitaciones, reservaciones, estancias, consumos, pagos y reportes operativos. La interfaz está construida con React y Vite; la API REST usa Node.js, Express y MongoDB.

El sistema centraliza las operaciones administrativas y de recepción del hotel, incorporando mecanismos de seguridad, integridad de datos y pruebas automatizadas para garantizar la calidad del software.

## Funcionalidades

- Acceso con roles de administrador y recepcionista.
- Gestión de habitaciones, usuarios y productos.
- Reservaciones, disponibilidad, check-in, consumos, pagos, check-out y comprobantes.
- Reportes de ocupación, ingresos, ventas y operación diaria.

## Arquitectura

```mermaid
flowchart LR
    Browser[Navegador] --> Frontend[React y Vite]
    Frontend -->|API REST| Backend[Express y Node.js]
    Backend --> MongoDB[(MongoDB)]
    CI[GitHub Actions] --> Backend
    CI --> Frontend
```

El proyecto utiliza una arquitectura cliente-servidor bajo el stack MERN. El backend se organiza por capas, separando rutas, controladores, servicios, modelos y middlewares para facilitar el mantenimiento, la escalabilidad y las pruebas.

La comunicación entre el frontend y el backend se realiza mediante una API REST versionada bajo el prefijo `/api/v1`.

## Stack tecnológico

| Capa | Tecnologías |
| :--- | :--- |
| Frontend | React 19, Vite 7, JavaScript, CSS |
| Backend | Node.js, Express 5 |
| Base de datos | MongoDB, Mongoose |
| Seguridad | JWT, Bcrypt, Helmet, CORS, Express Validator |
| Pruebas automatizadas | Jest, Supertest, React Testing Library, Selenium |
| Pruebas de API | Postman, Newman |
| Pruebas de rendimiento | Apache JMeter |
| Integración continua | GitHub Actions |
| Despliegue | Render |

## Estructura

```text
ProyectoDePruebasEImplementacion/
├── backend/          # API, modelos y pruebas
├── frontend/         # Interfaz web y pruebas E2E
├── documentacion/    # Manuales, guías, evidencias y procedimientos
├── performance/      # Plan y resultados de JMeter
└── .github/          # Integración continua
```

## Instalación y ejecución local

### Requisitos previos

- Node.js 24 y npm.
- MongoDB Atlas o MongoDB configurado como replica set.
- Git.

### Clonar el repositorio

```bash
git clone https://github.com/hotelBoutique/ProyectoDePruebasEImplementacion.git
cd ProyectoDePruebasEImplementacion
```

### Backend

```bash
cd backend
npm ci
```

Configurar el archivo `.env.development` con las variables de entorno correspondientes:

```env
PORT=3000
MONGODB_URI=<mongodb_connection_string>
JWT_SECRET=<secret_key>
JWT_EXPIRES_IN=1d
CORS_ORIGIN=http://localhost:5173
ADMIN_EMAIL=<admin_email>
ADMIN_PASSWORD=<admin_password>
```

Crear el administrador inicial e iniciar el servidor:

```bash
npx cross-env NODE_ENV=development npm run seed:admin
npm run dev
```

> El secreto JWT debe tener al menos 32 bytes. Las credenciales y variables de entorno no deben publicarse en el repositorio.

### Frontend

Desde otra terminal, ubicada en la raíz del proyecto:

```bash
cd frontend
npm ci
npm run dev
```

### Servicios locales

| Servicio | URL |
| :--- | :--- |
| Frontend | http://localhost:5173 |
| Backend | http://localhost:3000 |
| API REST | http://localhost:3000/api/v1 |
| Health Check | http://localhost:3000/health |

## Seguridad y persistencia

- Autenticación mediante JWT y hash de contraseñas con Bcrypt.
- Control de acceso basado en roles (RBAC).
- Validación de datos y limitación de solicitudes HTTP.
- Manejo centralizado de errores y variables de entorno.
- Transacciones en MongoDB para mantener la consistencia de los datos.
- Control de concurrencia en reservaciones y disponibilidad de habitaciones.
- Separación de ambientes de desarrollo, pruebas y producción.

## Pruebas y aseguramiento de la calidad

El proyecto incorpora diferentes niveles de pruebas para validar la lógica de negocio, la integración entre componentes, los flujos de usuario y el rendimiento de la aplicación.

| Tipo de prueba | Herramientas |
| :--- | :--- |
| Unitarias | Jest, React Testing Library |
| Integración | Jest, Supertest, MongoDB |
| API REST | Postman, Newman |
| End-to-End (E2E) | Selenium WebDriver |
| Aceptación (UAT) | Smoke Testing, Sanity Testing |
| Rendimiento | Apache JMeter |

Las pruebas E2E implementan el patrón **Page Object Model (POM)** para facilitar la reutilización y el mantenimiento de los escenarios automatizados.

### Pruebas del backend

```bash
npm run test:unit
npm run test:integration
npm run test:report
```

### Pruebas del frontend

```bash
npm run test:unit
npm run test:unit:report
npm run test:e2e
npm run test:uat
```

Los comandos deben ejecutarse desde su respectivo directorio y con los ambientes de prueba configurados.

Las pruebas de integración utilizan una base de datos independiente cuyo nombre debe finalizar en `_test`, evitando afectar los datos de otros ambientes.

Los procedimientos, resultados y evidencias se encuentran en [documentacion/](documentacion/) y [performance/](performance/).

## Integración continua

[![CI](https://github.com/hotelBoutique/ProyectoDePruebasEImplementacion/actions/workflows/ci.yml/badge.svg)](https://github.com/hotelBoutique/ProyectoDePruebasEImplementacion/actions/workflows/ci.yml)

El proyecto utiliza GitHub Actions para automatizar la validación del código mediante un pipeline de integración continua.

```mermaid
flowchart LR
    A[Push / Pull Request] --> B[GitHub Actions]
    B --> C[Backend]
    B --> D[Frontend]
    C --> E[Pruebas automatizadas]
    D --> E
    E --> F[Reportes y artefactos]
```

El pipeline contempla la instalación de dependencias, ejecución de pruebas automatizadas, validación de la API y generación de reportes.

La configuración se encuentra en [`.github/workflows/ci.yml`](.github/workflows/ci.yml).

## Aplicación publicada

[Hotel Boutique](https://hotel-boutique-b61q.onrender.com)

## Documentación

La guía central está en [`documentacion/indice-documentacion.docx`](documentacion/indice-documentacion.docx). Allí están el manual de usuario, la documentación técnica, las pruebas, evidencias, métricas, validación postdespliegue y rollback.

| Recurso | Ubicación |
| :--- | :--- |
| Código del backend | [backend/](backend/) |
| Código del frontend | [frontend/](frontend/) |
| Documentación y evidencias | [documentacion/](documentacion/) |
| Pruebas de rendimiento | [performance/](performance/) |
| Integración continua | [.github/workflows/](.github/workflows/) |

---

<div align="center">

**Hotel Boutique**

Proyecto de Pruebas e Implementación de Software

Desarrollado con el stack MERN y un enfoque en calidad de software.

</div>
