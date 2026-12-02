<div align="center">

# Hotel Boutique

### Plataforma web para la administración hotelera

[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-7-646CFF?logo=vite)](https://vite.dev/)
[![Node.js](https://img.shields.io/badge/Node.js-Express-339933?logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose-47A248?logo=mongodb)](https://www.mongodb.com/)
[![Jest](https://img.shields.io/badge/Jest-Testing-C21325?logo=jest)](https://jestjs.io/)
[![Selenium](https://img.shields.io/badge/Selenium-WebDriver-43B02A?logo=selenium&logoColor=white)](https://www.selenium.dev/)
[![Run in Postman](https://img.shields.io/badge/Run_in-Postman-FF6C37?logo=postman&logoColor=white)](https://app.getpostman.com/run-collection/53469956-ef359668-d070-46f1-9223-41779f0be83b?action=collection%2Ffork&source=rip_markdown&collection-url=entityId%3D53469956-ef359668-d070-46f1-9223-41779f0be83b%26entityType%3Dcollection%26workspaceId%3Daf4caedf-9f34-4bff-a86c-be32128652ac)
[![JMeter](https://img.shields.io/badge/JMeter-Performance-D22128?logo=apachejmeter&logoColor=white)](https://jmeter.apache.org/)
[![CI](https://img.shields.io/badge/GitHub_Actions-CI-2088FF?logo=githubactions&logoColor=white)](.github/workflows/ci.yml)

<img src="repository_Sources/hotelVid.gif" alt="Demostración de Hotel Boutique" width="850">


</div>

## Descripción

Hotel Boutique es una aplicación web para administrar habitaciones, reservaciones, estancias, consumos, pagos y reportes operativos. La interfaz está construida con React y Vite; la API REST usa Node.js, Express y MongoDB.

El proyecto incorpora mecanismos de seguridad, integridad de datos y diferentes niveles de pruebas automatizadas, orientados al aseguramiento de la calidad del software.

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

El proyecto utiliza una arquitectura cliente-servidor bajo el stack MERN. El backend está organizado por capas, separando rutas, controladores, servicios, modelos y middlewares.

La comunicación entre el frontend y el backend se realiza mediante una API REST versionada bajo el prefijo `/api/v1`.

## Stack tecnológico

| Capa | Tecnologías |
| :--- | :--- |
| Frontend | React 19, Vite 7, JavaScript, CSS |
| Backend | Node.js, Express 5 |
| Base de datos | MongoDB, Mongoose |
| Seguridad | JWT, Bcrypt, Helmet, CORS, Express Validator |
| Pruebas automatizadas | Jest, Supertest, React Testing Library |
| Pruebas E2E | Selenium WebDriver |
| Pruebas de API | Postman, Newman, HTMLExtra |
| Rendimiento | Apache JMeter |
| Integración continua | GitHub Actions |
| Despliegue | Render |

## Estructura

```text
ProyectoDePruebasEImplementacion/
├── backend/             # API, modelos y pruebas
├── frontend/            # Interfaz web y pruebas E2E
├── documentacion/       # Manuales, guías y evidencias
├── performance/         # Plan y resultados de JMeter
├── repository_Sources/  # Recursos visuales del repositorio
└── .github/             # Integración continua
```

## Instalación y ejecución local

### Requisitos previos

- Node.js 24 y npm.
- MongoDB Atlas o MongoDB configurado como replica set.
- Git.
- Google Chrome para pruebas E2E.
- Postman o Newman para pruebas de API.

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

Configurar las variables de entorno correspondientes en `.env.development` siguiendo la [documentación del backend](backend/README.md).

Crear el administrador inicial e iniciar el servidor:

```bash
npx cross-env NODE_ENV=development npm run seed:admin
npm run dev
```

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
- Validación de datos, cabeceras de seguridad y limitación de solicitudes.
- Manejo centralizado de errores y variables de entorno.
- Transacciones en MongoDB y control de concurrencia.
- Separación de ambientes de desarrollo, pruebas y producción.

## Pruebas y aseguramiento de la calidad

El proyecto implementa diferentes niveles de pruebas para validar la lógica de negocio, la integración entre componentes, los flujos de usuario y el rendimiento del sistema.

| Tipo de prueba | Herramientas |
| :--- | :--- |
| Unitarias | Jest, React Testing Library |
| Integración | Jest, Supertest, MongoDB |
| API REST | Postman, Newman |
| End-to-End (E2E) | Selenium WebDriver |
| Aceptación (UAT) | Smoke Testing, Sanity Testing |
| Rendimiento | Apache JMeter |

Las pruebas E2E utilizan el patrón **Page Object Model (POM)** para facilitar la reutilización y el mantenimiento de los escenarios automatizados.

### Backend

```bash
npm run test:unit
npm run test:integration
npm run test:report
```

### Frontend

```bash
npm run test:unit
npm run test:unit:report
npm run test:e2e
npm run test:uat
```

### API REST

```bash
npx --yes newman run backend/postman/Hotel-Boutique-API.postman_collection.json --environment backend/postman/Hotel-Boutique-Local.postman_environment.example.json
```

Los comandos de pruebas del backend y frontend deben ejecutarse desde sus respectivos directorios. Las pruebas con Newman se ejecutan desde la raíz del repositorio.

Las pruebas de integración utilizan una base de datos independiente cuyo nombre debe finalizar en `_test`.

## Integración continua

[![CI](https://github.com/hotelBoutique/ProyectoDePruebasEImplementacion/actions/workflows/ci.yml/badge.svg)](https://github.com/hotelBoutique/ProyectoDePruebasEImplementacion/actions/workflows/ci.yml)

El proyecto utiliza GitHub Actions para automatizar la instalación de dependencias, validación del código, ejecución de pruebas y generación de reportes.

```mermaid
flowchart LR
    A[Push / Pull Request] --> B[GitHub Actions]
    B --> C[Backend]
    B --> D[Frontend]
    C --> E[Pruebas automatizadas]
    D --> E
    E --> F[Reportes y artefactos]
```

La configuración del pipeline se encuentra en [`.github/workflows/ci.yml`](.github/workflows/ci.yml).

## Aplicación publicada

| Servicio | Enlace |
| :--- | :--- |
| Aplicación web | [Hotel Boutique](https://hotel-boutique-b61q.onrender.com) |
| API de pruebas (QA) | [Hotel Boutique API](https://hotel-boutique-api-pruebas.onrender.com) |

## API de pruebas desplegada

La colección de Postman permite validar los endpoints de la API sin necesidad de ejecutar el proyecto localmente, utilizando un ambiente QA independiente de producción.

1. Pulsa el botón **Run in Postman** al inicio del README.
2. Selecciona **Fork Collection** y elige tu workspace.
3. Configura el entorno **Hotel Boutique QA (Render)** siguiendo la guía de Postman.
4. Ejecuta la colección.

> Utilizar exclusivamente el ambiente QA para las pruebas automatizadas. No utilizar credenciales ni datos de producción.

### Recursos

- [Guía de Postman y Newman](backend/postman/README.md)
- [Colección de la API](backend/postman/Hotel-Boutique-API.postman_collection.json)
- [Plantilla de entorno](backend/postman/Hotel-Boutique-Local.postman_environment.example.json)
- [Reportes y evidencias](backend/postman/reportes/)

## Documentación

La guía central está en [`documentacion/indice-documentacion.docx`](documentacion/indice-documentacion.docx). Allí están el manual de usuario, la documentación técnica, las pruebas, evidencias, métricas, validación postdespliegue y rollback.

| Recurso | Ubicación |
| :--- | :--- |
| Documentación del backend | [backend/README.md](backend/README.md) |
| Documentación del frontend | [frontend/README.md](frontend/README.md) |
| Documentación general | [documentacion/](documentacion/) |
| Pruebas de API | [backend/postman/](backend/postman/) |
| Pruebas de rendimiento | [performance/](performance/) |
| Integración continua | [.github/workflows/](.github/workflows/) |

---

<div align="center">

**Hotel Boutique**

Proyecto de Pruebas e Implementación de Software

Desarrollado con el stack MERN y un enfoque en calidad de software.

</div>
