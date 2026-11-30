# Evidencias de pruebas — Hotel Boutique

Este documento reúne los resultados de las pruebas del sistema y enlaza los reportes que están en el repositorio. Cada resultado indica **cuándo se obtuvo**. Lo que no se volvió a ejecutar para esta entrega aparece como evidencia previa.

**Fecha de la verificación de entrega:** 30 de noviembre de 2026, sobre la rama `main` actualizada (incluye HB-46 y HB-47).

## Resumen

| Nivel | Herramienta | Resultado | Fecha |
|---|---|---|---|
| Unitarias y HTTP del backend | Jest + Supertest | ✅ **223 / 223** aprobadas (20 suites) | 30/11/2026 |
| Componentes del frontend | Jest + Testing Library | ✅ **53 / 53** aprobadas (8 suites) | 30/11/2026 |
| Configuración segura de Selenium y UAT | `node --test` | ✅ **6 / 6** aprobadas (1 + 5) | 30/11/2026 |
| E2E: inicio de sesión | Selenium + Jest | ✅ **7 / 7** | 30/11/2026 |
| E2E: habitaciones y disponibilidad | Selenium + Jest | ✅ **17 / 17** | 30/11/2026 |
| E2E: flujo de recepción | Selenium + Jest | ✅ **15 / 15** | 30/11/2026 |
| E2E: gestión del administrador | Selenium + Jest | ✅ **23 / 23** | 30/11/2026 |
| API Big Bang | Postman / Newman | ✅ **78 / 78** solicitudes, **447 / 447** validaciones | 23/11/2026 (evidencia previa) |
| Rendimiento (estrés) | Apache JMeter | ✅ **110 / 110** solicitudes exitosas, 10 usuarios concurrentes | 26/10/2026 (evidencia previa) |
| Integración con MongoDB real | Jest + MongoDB 8 replica set | Se ejecuta en GitHub Actions (job `integration`) | — |
| UAT local (smoke y sanity) | Selenium + Jest | ⚠️ No ejecutado en esta verificación | — |

**Total ejecutado el 30/11/2026: 344 pruebas automatizadas aprobadas y 0 fallidas** (223 + 53 + 6 + 62).

---

## 1. Pruebas unitarias y HTTP del backend

```bash
cd backend
npm run test:report
```

| Métrica | Valor |
|---|---|
| Suites | 20 aprobadas / 20 |
| Pruebas | 223 aprobadas / 223 |
| Cobertura de *statements* | 87,73 % |
| Cobertura de *branches* | 72,36 % |
| Cobertura de funciones | 86,07 % |
| Cobertura de líneas | 87,54 % |

**Qué cubren:** servicios (reservaciones, consumos, pagos, comprobantes, habitaciones, productos, reportes diarios, de ingresos y de ocupación), modelos (`User`, `Reservation`), middlewares de autenticación y errores, controladores, tipos de habitación y cálculo de fechas. También prueban cada router con Supertest: validaciones, códigos HTTP y permisos por rol.

Archivos: `backend/src/unit-tests/`, `backend/src/services/*.test.js`, `backend/src/routes/*.test.js` y `backend/src/utils/*.test.js`.

## 2. Pruebas de componentes del frontend

```bash
cd frontend
npm run test:unit:report
```

| Métrica | Valor |
|---|---|
| Suites | 8 aprobadas / 8 |
| Pruebas | 53 aprobadas / 53 |
| Cobertura de *statements* | 30,16 % |
| Cobertura de líneas | 30,80 % |

**Qué cubren:** inicio de sesión (`App`), disponibilidad, reservaciones, habitaciones, catálogo de productos, pagos, comprobantes y el componente de comprobante de pago. La API está simulada, así que estas pruebas no tocan datos reales.

La cobertura del frontend es menor porque el comportamiento de la interfaz se valida sobre todo con las pruebas E2E de Selenium (sección 3).

## 3. Pruebas E2E con Selenium

Las pruebas E2E usan el patrón **Page Object Model**: hay un objeto por pantalla en `frontend/tests/e2e/pages/`. Se ejecutaron contra el frontend local (`npm run dev:e2e`) conectado a la **API de QA** en Render, con cuentas exclusivas de QA. Los datos que crean son únicos en cada corrida y quedan desactivados al terminar.

```bash
cd frontend
npm run dev:e2e                 # en otra terminal
npm run test:e2e:login
npm run test:e2e:rooms
npm run test:e2e:reception
npm run test:e2e:admin
```

| Suite | Archivo | Bloques | Resultado |
|---|---|---|---|
| Inicio de sesión | `login.e2e.test.js` | Credenciales válidas · Credenciales inválidas · Validaciones del formulario | 7 / 7 |
| Habitaciones y disponibilidad | `rooms-availability.e2e.test.js` | Listado de habitaciones · Búsqueda de disponibilidad por fechas | 17 / 17 |
| Flujo de recepción (HB-46) | `reception-flow.e2e.test.js` | Reservación · Check-in · Consumo · Pago y check-out · Después del check-out | 15 / 15 |
| Gestión del administrador (HB-47) | `admin-management.e2e.test.js` | Habitaciones · Productos · Usuarios · Reportes | 23 / 23 |
| **Total** | | | **62 / 62** |

> **Nota sobre el límite de solicitudes.** La API de QA permite 100 solicitudes y 10 inicios de sesión cada 15 minutos por IP. Si se corren las cuatro suites juntas (`npm run test:e2e:suite`) justo después de otras corridas, la API responde `429 Too Many Requests` y las pruebas fallan por esa razón, no por errores del sistema. Por eso se ejecutaron una por una.

**Capturas de la interfaz:** las 30 pantallas del sistema, con datos de QA, están en [`docs/img/`](img/) y se usan en el [manual de usuario](manual-usuario.md).

## 4. Pruebas de API (Postman / Newman)

| Elemento | Detalle |
|---|---|
| Colección | [`Hotel-Boutique-API.postman_collection.json`](../backend/postman/Hotel-Boutique-API.postman_collection.json) |
| Solicitudes | 78, en 10 carpetas: salud (1), autenticación y sesiones (10), administración y reportes (4), recepción y reportes (5), usuarios (7), habitaciones (3), productos (4), reservaciones y ciclo de estancia (22), seguridad y validaciones (20), cierre de sesión (2) |
| Resultado | **78/78 solicitudes y 447/447 validaciones aprobadas**, 0 fallidas, 244 ms de respuesta promedio |
| Ambientes | API de QA en Render y API local, ambas con la base aislada `proyectoSemestre_pruebas` |

**Reportes guardados**

- [Reporte HTML (Newman htmlextra, Render)](../backend/postman/reportes/reporte-postman-render.html)
- [Resultados JSON (Postman Runner)](../backend/postman/reportes/reporte-postman-hotel-boutique.json)
- Capturas:

| Resumen | Aprobadas | Sin fallos | Historial |
|---|---|---|---|
| ![](../backend/postman/reportes/01-resumen-ejecucion.jpeg) | ![](../backend/postman/reportes/02-pruebas-aprobadas.jpeg) | ![](../backend/postman/reportes/03-sin-pruebas-fallidas.jpeg) | ![](../backend/postman/reportes/04-historial-ejecuciones.jpeg) |

En CI, el job `newman` vuelve a ejecutar la colección en cada PR contra una API y una base de datos efímeras.

## 5. Pruebas de rendimiento (JMeter)

| Elemento | Detalle |
|---|---|
| Plan | [`performance/bluehorizon_stress_test.jmx`](../performance/bluehorizon_stress_test.jmx) |
| Resultados | [`performance/bluehorizon_stress.csv`](../performance/bluehorizon_stress.csv) |
| Configuración | 10 hilos (usuarios concurrentes), *ramp-up* de 15 s, 1 iteración, contra la API local |
| Duración | ≈ 34 s (26/10/2026) |

| Endpoint | Muestras | Éxito | Promedio (ms) | P90 (ms) | Máximo (ms) |
|---|---:|---:|---:|---:|---:|
| POST Login | 10 | 100 % | 255 | 287 | 287 |
| GET Health | 10 | 100 % | 1 | 2 | 2 |
| GET Mi perfil | 10 | 100 % | 6 | 7 | 8 |
| GET Dashboard recepción | 10 | 100 % | 6 | 6 | 20 |
| GET Habitaciones | 10 | 100 % | 6 | 7 | 8 |
| GET Productos | 10 | 100 % | 7 | 9 | 10 |
| GET Categorías | 10 | 100 % | 5 | 6 | 6 |
| GET Reservaciones | 10 | 100 % | 6 | 7 | 9 |
| GET Comprobantes | 10 | 100 % | 13 | 11 | 45 |
| GET Check-ins pendientes | 10 | 100 % | 6 | 8 | 10 |
| GET Check-outs pendientes | 10 | 100 % | 6 | 7 | 8 |

**Lectura:** ninguna solicitud falló. El login es la operación más lenta (≈ 255 ms) y eso se espera, porque bcrypt es costoso a propósito para proteger las contraseñas. Las consultas responden en menos de 50 ms con 10 usuarios concurrentes.

## 6. Integración continua

El workflow [`ci.yml`](../.github/workflows/ci.yml) se ejecuta en cada PR a `main` con cuatro jobs: Jest del backend, integración con MongoDB real, Jest del frontend y Newman. Los resultados quedan como artefactos de cada ejecución en la pestaña **Actions** de GitHub (`backend-jest-reports`, `backend-integration-results`, `frontend-jest-reports` y `newman-resultados`).

## 7. Pendientes y observaciones

| Tema | Estado |
|---|---|
| UAT local (smoke 3 pruebas, sanity 4 pruebas) | No se ejecutó en esta verificación porque necesita MongoDB local como replica set y una base `*_test`. La configuración sí se validó (5/5). Instrucciones: `README_PRUEBAS.md`, sección *UAT local*. |
| Integración local con MongoDB | Si MongoDB corre como *standalone*, la creación de reservaciones responde 503 (no hay transacciones). En CI se ejecuta con replica set. |
| Suite E2E completa en una sola corrida | Choca con el límite de solicitudes de QA. Se recomienda correrla por suite o esperar 15 minutos entre corridas. |

## Cómo reproducir esta verificación

1. `git checkout main && git pull`
2. Backend: `cd backend && npm ci && npm run test:report`
3. Frontend: `cd frontend && npm ci && npm run test:unit:report && npm run test:e2e:config && npm run test:uat:config`
4. E2E: configura `frontend/.env.e2e` a partir de `tests/e2e/e2e.env.example`, ejecuta `npm run dev:e2e` y luego cada suite `npm run test:e2e:<suite>` por separado.
5. Postman: abre `/health` de QA y ejecuta la colección con el botón **Run in Postman** del README principal.
