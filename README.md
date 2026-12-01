<div align="center">

# Hotel Boutique

### Plataforma web para la administración hotelera

[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-7-646CFF?logo=vite)](https://vite.dev/)
[![Node.js](https://img.shields.io/badge/Node.js-Express-339933?logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose-47A248?logo=mongodb)](https://www.mongodb.com/)
[![Jest](https://img.shields.io/badge/Jest-Pruebas-C21325?logo=jest)](https://jestjs.io/)
[![CI](https://img.shields.io/badge/GitHub_Actions-CI-2088FF?logo=githubactions)](.github/workflows/ci.yml)

<img src="repository_Sources/hotelVid.gif" alt="Demostración de Hotel Boutique" width="850">

</div>

## Descripción

Hotel Boutique es una aplicación web para administrar habitaciones, reservaciones, estancias, consumos, pagos y reportes operativos. La interfaz está construida con React y Vite; la API REST usa Node.js, Express y MongoDB.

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

## Estructura

```text
ProyectoDePruebasEImplementacion/
├── backend/          # API, modelos y pruebas
├── frontend/         # Interfaz web y pruebas E2E
├── documentacion/    # Manuales, guías, evidencias y procedimientos
├── performance/      # Plan y resultados de JMeter
└── .github/          # Integración continua
```

## Aplicación publicada

[Hotel Boutique](https://hotel-boutique-b61q.onrender.com)

## Documentación

La guía central está en [`documentacion/indice-documentacion.docx`](documentacion/indice-documentacion.docx). Allí están el manual de usuario, la documentación técnica, las pruebas, evidencias, métricas, validación postdespliegue y rollback.
