# Entrega final — Hotel Boutique

**Asignatura:** Pruebas de Software e Implementación · Tercer corte · 2026-2
**Repositorio:** [github.com/hotelBoutique/ProyectoDePruebasEImplementacion](https://github.com/hotelBoutique/ProyectoDePruebasEImplementacion)
**Fecha de entrega:** 30 de noviembre de 2026

**Equipo**

- Manuel Zuñiga
- Dayra Quenguan
- Edwin Bolaños
- Paula Ayala

**Sistema publicado:** [hotel-boutique-b61q.onrender.com](https://hotel-boutique-b61q.onrender.com)

---

## 1. Resumen

Hotel Boutique es una aplicación web para administrar un hotel pequeño. El personal la usa para gestionar habitaciones, reservaciones, check-in, consumos, pagos, check-out y comprobantes, y para consultar reportes de ocupación, ingresos y ventas. Tiene dos roles, administrador y recepcionista, y cada uno ve solo lo que le corresponde.

Además del sistema, el proyecto entrega una estrategia de pruebas automatizada que cubre todos los niveles: unitarias, HTTP, integración, API, E2E con Selenium, aceptación y rendimiento. Todo corre en integración continua con GitHub Actions.

## 2. Alcance entregado

| Módulo | Funcionalidad | Rol |
|---|---|---|
| Acceso | Inicio y cierre de sesión con JWT, revocación de sesiones, bloqueo de cuentas inactivas, límite de intentos, perfil propio y cambio de contraseña | Ambos |
| Usuarios | Crear recepcionistas y administradores, editarlos, activarlos y desactivarlos | Administrador |
| Habitaciones | Registrar, editar, cambiar estado y sacar de servicio. Inventario con filtros | Administrador (gestión), ambos (consulta) |
| Disponibilidad | Consulta por rango de fechas, con control de concurrencia | Ambos |
| Reservaciones | Crear, modificar antes del check-in, cancelar con motivo y consultar con filtros | Recepcionista (cancelación también el administrador) |
| Estancia | Check-in, consumos con control de existencias, corrección y anulación de consumos | Recepcionista |
| Liquidación | Check-out con cargos adicionales, tres métodos de pago y comprobante numerado | Recepcionista |
| Productos | Catálogo con categorías, precio y existencias. Activar y desactivar | Administrador (gestión), ambos (consulta) |
| Finanzas | Historial de liquidaciones, pagos y consumos | Administrador |
| Reportes | Ocupación, ingresos y ventas (administrador). Reporte diario, llegadas, salidas y ocupación actual (recepción) | Según el rol |

## 3. Entregables

| # | Entregable | Ubicación | Estado |
|---|---|---|---|
| 1 | Código fuente del backend (API REST) | [`backend/`](../backend) | ✅ |
| 2 | Código fuente del frontend | [`frontend/`](../frontend) | ✅ |
| 3 | Manual de usuario, con capturas | [`docs/manual-usuario.md`](manual-usuario.md) | ✅ |
| 4 | Documentación técnica (arquitectura, datos, API, seguridad, despliegue) | [`docs/documentacion-tecnica.md`](documentacion-tecnica.md) | ✅ |
| 5 | Evidencias de pruebas | [`docs/evidencias.md`](evidencias.md) | ✅ |
| 6 | Guía de pruebas y estrategia de regresión | [`README_PRUEBAS.md`](../README_PRUEBAS.md) | ✅ |
| 7 | Colección Postman y reportes | [`backend/postman/`](../backend/postman) | ✅ |
| 8 | Suites Selenium (Page Object Model) y UAT | [`frontend/tests/e2e/`](../frontend/tests/e2e) | ✅ |
| 9 | Plan y resultados de JMeter | [`performance/`](../performance) | ✅ |
| 10 | Pipeline de integración continua | [`.github/workflows/ci.yml`](../.github/workflows/ci.yml) | ✅ |

## 4. Resultados de calidad

Verificación del 30/11/2026. El detalle está en [evidencias.md](evidencias.md).

| Nivel | Resultado |
|---|---|
| Backend (unitarias y HTTP) | 223/223 · cobertura de líneas 87,5 % |
| Frontend (componentes) | 53/53 |
| E2E con Selenium (4 suites) | 62/62 |
| Configuración segura de Selenium y UAT | 6/6 |
| API Postman | 78 solicitudes · 447/447 validaciones |
| Estrés con JMeter (10 usuarios) | 110/110 exitosas · consultas por debajo de 50 ms |

## 5. Ambientes

| Ambiente | URL | Uso |
|---|---|---|
| API de QA | https://hotel-boutique-api-pruebas.onrender.com (`/health` para comprobar) | Pruebas y demostración. Base aislada `proyectoSemestre_pruebas`. |
| API de producción | https://hotel-boutique-api.onrender.com | Operación. No se usa para pruebas. |
| Frontend | https://hotel-boutique-b61q.onrender.com | Interfaz web publicada. |

**Cuentas de demostración:** usa las cuentas de QA que aparecen en el README principal (sección *API de pruebas desplegada*). Solo existen en la base de pruebas. No compartas credenciales de producción en documentos de entrega.

> Render duerme el servicio tras 15 minutos sin uso. Antes de una demostración, abre `/health` y espera a que responda, lo que puede tardar hasta un minuto.

## 6. Cómo revisar el proyecto

1. **Ver el sistema funcionando:** sigue la sección 10 de la [documentación técnica](documentacion-tecnica.md#10-instalación-y-ejecución-local) o usa el ambiente de QA.
2. **Recorrer las funciones:** usa el [manual de usuario](manual-usuario.md) como guía para cada rol.
3. **Ejecutar las pruebas:** sigue *Cómo reproducir esta verificación* en [evidencias.md](evidencias.md#cómo-reproducir-esta-verificación).
4. **Ejecutar la API sin instalar nada:** pulsa el botón **Run in Postman** del [README](../README.md).

## 7. Limitaciones y trabajo futuro

- Recuperación de contraseña por correo.
- Facturación electrónica.
- Ejecutar Selenium dentro de CI con un ambiente efímero.
- Más cobertura de pruebas unitarias en el frontend (hoy ≈ 30 %; la interfaz se cubre sobre todo con E2E).
- Separar el límite de solicitudes por usuario en QA, para que la suite E2E completa pueda correr de una sola vez.
