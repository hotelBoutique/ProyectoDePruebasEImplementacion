# Manual de usuario — Hotel Boutique

Este manual explica cómo usar Hotel Boutique, la aplicación web para la operación diaria del hotel. Está escrito para el personal del hotel y no requiere conocimientos técnicos.

> Las capturas se tomaron en el ambiente de pruebas (QA), con datos ficticios.

## Contenido

1. [Antes de empezar](#1-antes-de-empezar)
2. [Iniciar y cerrar sesión](#2-iniciar-y-cerrar-sesión)
3. [Partes de la pantalla](#3-partes-de-la-pantalla)
4. [Guía del administrador](#4-guía-del-administrador)
5. [Guía del recepcionista](#5-guía-del-recepcionista)
6. [Mi perfil y modo oscuro](#6-mi-perfil-y-modo-oscuro)
7. [Estados que verás en el sistema](#7-estados-que-verás-en-el-sistema)
8. [Mensajes frecuentes y cómo resolverlos](#8-mensajes-frecuentes-y-cómo-resolverlos)

---

## 1. Antes de empezar

**Qué necesitas**

- Un navegador actualizado: Chrome, Edge o Firefox.
- La dirección web del sistema. Te la entrega el administrador.
- Una cuenta con correo y contraseña. El administrador crea las cuentas; no existe registro público.

**Roles**

El sistema tiene dos tipos de cuenta. Cada uno ve un menú distinto.

| Rol | Para quién es | Qué puede hacer |
|---|---|---|
| **Administrador** | Gerencia o responsable del hotel | Crear cuentas, configurar habitaciones y productos, ver todas las reservaciones, liquidaciones y pagos, y consultar reportes de ocupación, ingresos y ventas. |
| **Recepcionista** | Personal de recepción | Consultar disponibilidad, crear y modificar reservaciones, registrar check-in, consumos, pagos y check-out, emitir comprobantes y consultar reportes del día. |

---

## 2. Iniciar y cerrar sesión

![Pantalla de inicio de sesión](img/00-inicio-sesion.png)

**Iniciar sesión**

1. Abre la dirección del sistema en el navegador.
2. Escribe tu **correo electrónico** y tu **contraseña**. Con **Mostrar** puedes ver la contraseña mientras la escribes.
3. Pulsa **Iniciar sesión**.
4. Se abre el panel que corresponde a tu rol.

**Cerrar sesión**

Pulsa **Cerrar sesión**, abajo en el menú lateral. Al hacerlo, tu cuenta se cierra en todos los dispositivos donde estuviera abierta.

**Ten en cuenta**

- Si escribes mal los datos, verás *"Correo o contraseña incorrectos"*.
- Después de **10 intentos en 15 minutos**, el sistema bloquea temporalmente el inicio de sesión. Espera 15 minutos y vuelve a intentarlo.
- Si tu cuenta fue desactivada, el sistema no te deja entrar. Habla con el administrador.

---

## 3. Partes de la pantalla

![Panel principal del administrador](img/admin-01-panel.png)

| Zona | Qué muestra |
|---|---|
| **Menú lateral (izquierda)** | Tu rol (ADMIN o RECEPCIONISTA) y las secciones agrupadas por tema: Usuarios, Habitaciones, Reservaciones, Consumos, Liquidaciones y Reportes. |
| **Barra superior** | La sección en la que estás y tu nombre. |
| **Área central** | El contenido de la sección: listados, formularios o reportes. |
| **Pie del menú** | **Modo oscuro**, **Mi perfil** y **Cerrar sesión**. |

En celulares y pantallas pequeñas, el menú se abre y se cierra con el botón **☰**.

Los mensajes de éxito aparecen en verde y los de error en rojo, cerca del formulario que usaste.

---

## 4. Guía del administrador

### 4.1 Usuarios

**Ver el listado.** Ve a **Usuarios → Listado de usuarios**. Arriba verás cuántas cuentas hay en total, cuántas están activas y cuántas inactivas. En la tabla aparecen el nombre, el correo, el estado y la fecha de creación de cada cuenta.

![Listado de recepcionistas](img/admin-02-usuarios.png)

**Crear un recepcionista**

1. Ve a **Usuarios → Crear recepcionista**.
2. Completa **Nombre completo**, **Correo electrónico** y **Contraseña** (mínimo 8 caracteres).
3. Pulsa el botón para guardar. La cuenta queda activa de inmediato.

![Crear recepcionista](img/admin-03-crear-recepcionista.png)

**Crear un administrador.** Usa **Usuarios → Crear administrador**. Los campos son los mismos.

**Editar una cuenta.** En el listado, pulsa **Editar**. Puedes cambiar el nombre, el correo, la contraseña, el rol y el estado.

**Desactivar o activar una cuenta.** Pulsa **Desactivar** o **Activar** en la fila de la cuenta. Una cuenta desactivada no puede iniciar sesión, pero sus datos se conservan. Las cuentas de administrador no se pueden desactivar desde aquí.

> El correo debe ser único. Si ya existe, verás *"El correo ya está registrado"*.

### 4.2 Habitaciones

**Ver el inventario.** Ve a **Habitaciones → Listado de habitaciones**. Puedes filtrar por tipo, capacidad mínima y rango de precio.

![Listado de habitaciones](img/admin-04-habitaciones.png)

**Registrar una habitación**

1. Ve a **Habitaciones → Registrar habitación**.
2. Completa los campos obligatorios:
   - **Número de habitación**: debe ser único.
   - **Tipo de habitación**: Sencilla, Doble, Triple, Familiar o Suite.
   - **Precio por noche**.
3. Si quieres, agrega **Descripción** y **Capacidad (personas)**. La capacidad debe ser un número entero, mínimo 1.
4. Pulsa el botón para registrar. La habitación queda en estado **disponible**.

![Registrar habitación](img/admin-05-registrar-habitacion.png)

**Editar una habitación.** En el listado, pulsa **Editar**. Puedes cambiar la tarifa, la descripción, la capacidad y el estado.

**Sacar una habitación de servicio.** Cámbiale el estado a **fuera de servicio**. La habitación sigue en el inventario, pero ya no aparece como disponible para reservar. Para volver a usarla, cámbiale el estado a uno operativo, por ejemplo **disponible**.

**Disponibilidad.** En **Habitaciones → Disponibilidad**, elige las fechas de check-in y check-out para ver qué habitaciones están libres en ese periodo.

![Disponibilidad](img/admin-06-disponibilidad.png)

### 4.3 Reservaciones

- **Todas las reservaciones**: muestra todas las reservaciones del hotel. Puedes filtrarlas por fechas, habitación, tipo y estado. El administrador las consulta, pero no las crea; eso lo hace recepción.
- **Cancelaciones administrativas**: sirve para cancelar una reservación que todavía no tiene check-in. Debes escribir un **motivo** de entre 3 y 500 caracteres.

![Todas las reservaciones](img/admin-07-reservaciones.png)

### 4.4 Productos y consumos

**Catálogo de productos.** Ve a **Consumos → Catálogo de productos**. Ahí están los productos que se pueden cargar a la cuenta de un huésped, como minibar o servicios. Puedes buscarlos por nombre y filtrarlos por categoría. El administrador también ve los productos inactivos.

![Catálogo de productos](img/admin-08-catalogo-productos.png)

**Registrar un producto**

1. Ve a **Consumos → Registrar producto**.
2. Completa:
   - **Nombre**: único, entre 2 y 100 caracteres.
   - **Categoría**.
   - **Precio de venta (COP)**: no puede ser negativo.
   - **Existencias**: número entero, no negativo.
   - **Descripción**: opcional.
3. Pulsa el botón para registrar.

![Registrar producto](img/admin-09-registrar-producto.png)

**Editar o desactivar un producto.** En el catálogo, pulsa **Editar**. Desde ahí puedes cambiar sus datos o su **Estado**. Un producto inactivo ya no se puede cargar en nuevos consumos.

**Historial de consumos.** Muestra los consumos de las estancias ya pagadas. Puedes filtrarlo por fecha de pago.

![Historial de consumos](img/admin-10-historial-consumos.png)

### 4.5 Liquidaciones y pagos

- **Historial de liquidaciones**: muestra las estancias finalizadas y pagadas, con el detalle de alojamiento, consumos y cargos adicionales. Puedes buscar por huésped, identificación, habitación o pago.
- **Pagos realizados**: muestra todos los pagos. Puedes filtrarlos por fechas, **método de pago** (efectivo, tarjeta o transferencia) y estado. Al abrir un pago ves su detalle.

![Historial de liquidaciones](img/admin-11-liquidaciones.png)
![Pagos realizados](img/admin-12-pagos.png)

### 4.6 Reportes

En los tres reportes eliges un rango de fechas (**Desde** y **Hasta**) y pulsas **Generar reporte**.

| Reporte | Qué muestra |
|---|---|
| **Reporte de ocupación** | El porcentaje de ocupación del hotel en el periodo. |
| **Reporte de ingresos** | Los ingresos por alojamiento, venta de productos y cargos adicionales. |
| **Ventas de productos** | Qué productos se vendieron, en qué cantidad y por cuánto dinero. |

![Reporte de ocupación](img/admin-13-reporte-ocupacion.png)
![Reporte de ingresos](img/admin-14-reporte-ingresos.png)
![Ventas de productos](img/admin-15-reporte-ventas.png)

---

## 5. Guía del recepcionista

### El ciclo de una estancia

```mermaid
flowchart LR
    A[Consultar disponibilidad] --> B[Crear reservación]
    B --> C[Registrar check-in]
    C --> D[Registrar consumos]
    D --> E[Pago y check-out]
    E --> F[Comprobante de pago]
    B -.-> X[Cancelar reservación]
```

### 5.1 Panel de recepción

Al iniciar sesión verás un resumen del día: ocupación actual, llegadas y salidas de hoy, dinero recaudado, consumos y reservaciones creadas. Cada tarjeta tiene un enlace a la tarea correspondiente, por ejemplo **Gestionar llegadas**. Con **Actualizar** recargas las cifras.

![Panel de recepción](img/recepcion-01-panel.png)

### 5.2 Habitaciones y disponibilidad

- **Listado de habitaciones**: muestra el inventario y el estado de cada habitación. Recepción solo puede consultarlo.
- **Consultar disponibilidad**: escribe el **Check-in** y el **Check-out**. Si quieres, filtra por tipo, número de huéspedes y precio máximo por noche. Desde el resultado puedes empezar una reservación.

![Consultar disponibilidad](img/recepcion-03-disponibilidad.png)

### 5.3 Crear una reservación

1. Ve a **Reservaciones → Nueva reservación**.
2. Escribe las fechas de **Check-in** y **Check-out**. El check-out debe ser posterior al check-in.
3. Elige una **Habitación** disponible. El sistema propone la **Tarifa por noche**, y puedes ajustarla si se acordó otra.
4. Completa los datos del huésped: **Nombre completo**, **Correo electrónico**, **Teléfono** e **Identificación**.
5. Pulsa **Confirmar reservación**. El sistema calcula las noches y el total, y muestra un comprobante.

![Nueva reservación](img/recepcion-05-nueva-reservacion.png)

> Si otra persona reservó la misma habitación en esas fechas al mismo tiempo, verás *"La habitación no está disponible para el periodo seleccionado"*. Elige otra habitación.

**Consultar y modificar reservaciones.** En **Consultar reservaciones** puedes filtrar y abrir una reservación. Mientras no tenga check-in, puedes cambiar sus fechas, la habitación, la tarifa o los datos del huésped.

![Consultar reservaciones](img/recepcion-04-reservaciones.png)

**Cancelar una reservación.** Ve a **Cancelar reservaciones**, elige la reservación, escribe el **Motivo de cancelación** y pulsa **Confirmar cancelación**. Solo se pueden cancelar las reservaciones que todavía no tienen check-in.

![Cancelar reservación](img/recepcion-06-cancelar-reservacion.png)

### 5.4 Registrar el check-in

1. Ve a **Reservaciones → Registrar check-in**. Verás las reservaciones que tienen llegada pendiente.
2. Busca al huésped y confirma su ingreso.
3. La reservación pasa a **ocupada** y la habitación también.

![Registrar check-in](img/recepcion-07-check-in.png)

### 5.5 Consumos

**Registrar un consumo**

1. Ve a **Consumos → Registrar consumo**.
2. Elige la estancia activa, el **Producto** y la **Cantidad** (de 1 a 1000).
3. Pulsa **Registrar consumo**. El sistema descuenta las existencias del producto.

![Registrar consumo](img/recepcion-08-registrar-consumo.png)

**Consumos por habitación.** Aquí ves los consumos de cada estancia. Mientras la cuenta siga abierta puedes:

- **Corregir** un consumo: cambiar el concepto, la cantidad o el precio unitario.
- **Anular** un consumo, con un **Motivo de anulación** de entre 3 y 500 caracteres. Un consumo anulado no se cobra.

![Consumos por habitación](img/recepcion-09-consumos-habitacion.png)

> Si no hay existencias suficientes, verás *"No hay stock suficiente para registrar este consumo"*.

### 5.6 Pago y check-out

1. Ve a **Liquidaciones → Cuentas abiertas** para ver las estancias activas y su saldo, o entra directo a **Registrar pago y check-out**.
2. Elige la estancia. El sistema muestra las noches, el valor del alojamiento y los consumos.
3. Si hay **cargos adicionales**, agrégalos con **Concepto**, **Cantidad** y **Precio unitario (COP)**. Puedes agregar hasta 20.
4. Elige el **Método de pago**: efectivo, tarjeta o transferencia.
5. Pulsa **Confirmar pago y check-out**.
6. La estancia queda **finalizada**, la habitación vuelve a **disponible** y se genera el comprobante.

![Cuentas abiertas](img/recepcion-10-cuentas-abiertas.png)
![Pago y check-out](img/recepcion-11-check-out.png)

### 5.7 Comprobantes de pago

En **Comprobantes de pago** puedes buscar por huésped, habitación o número, por fechas o por método de pago. Abre el comprobante para verlo o imprimirlo. Solo las estancias finalizadas y pagadas tienen comprobante.

![Comprobantes](img/recepcion-12-comprobantes.png)

### 5.8 Reportes de recepción

| Reporte | Qué muestra |
|---|---|
| **Reporte diario** | Un resumen del día: llegadas, salidas y ocupación. |
| **Llegadas programadas** | Los huéspedes que deben llegar en la fecha elegida. |
| **Salidas previstas** | Los huéspedes que deben salir en la fecha elegida. |
| **Ocupación actual** | Las habitaciones ocupadas en este momento y quién está en cada una. |

![Reporte diario](img/recepcion-13-reporte-diario.png)
![Ocupación actual](img/recepcion-14-ocupacion-actual.png)

---

## 6. Mi perfil y modo oscuro

- **Mi perfil**, abajo en el menú: puedes cambiar tu nombre y tu correo. Para cambiar la contraseña, escribe tu **contraseña actual** y la **nueva contraseña**.
- **Modo oscuro / Modo claro**: cambia los colores de la pantalla. El sistema recuerda tu elección.

---

## 7. Estados que verás en el sistema

**Habitaciones**

| Estado | Significado |
|---|---|
| disponible | Libre. Se puede reservar. |
| ocupada | Tiene un huésped con check-in. |
| limpieza / desinfeccion | En preparación. |
| mantenimiento | En reparación. |
| fuera de servicio | Desactivada. No aparece en la disponibilidad. |

**Reservaciones**

| Estado | Significado |
|---|---|
| reservada | Confirmada, pero el huésped todavía no llega. |
| ocupada | El huésped hizo check-in. La cuenta está abierta. |
| finalizada | Check-out hecho y estancia pagada. |
| cancelada | Anulada antes del check-in. |

---

## 8. Mensajes frecuentes y cómo resolverlos

| Mensaje | Qué hacer |
|---|---|
| Correo o contraseña incorrectos | Revisa los datos. Si no recuerdas la contraseña, pide al administrador que la cambie. |
| La cuenta está desactivada | Pide al administrador que la active. |
| No puedes iniciar sesión aunque tus datos son correctos | Puede que hayas superado el límite de 10 intentos. Espera 15 minutos. |
| Ya existe una habitación con ese número | Usa otro número o edita la habitación que ya existe. |
| Ya existe un producto con ese nombre | Usa otro nombre o edita el producto que ya existe. |
| La habitación no está disponible para el periodo seleccionado | Cambia las fechas o elige otra habitación. |
| No se puede cancelar: ya se registró el check-in | La estancia ya empezó. Ciérrala con el check-out. |
| No hay stock suficiente para registrar este consumo | Pide al administrador que actualice las existencias del producto. |
| Solo se pueden registrar consumos durante una estancia activa | El huésped debe tener check-in y la cuenta debe seguir abierta. |
| La reservación cambió de estado; actualice e intente nuevamente | Otra persona la modificó al mismo tiempo. Pulsa actualizar y repite la acción. |
