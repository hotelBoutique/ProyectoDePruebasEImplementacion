# Pruebas E2E con Page Object Model

Las pruebas de interfaz usan **Selenium WebDriver** con el patrón **Page Object Model (POM)**. Cada pantalla de la aplicación tiene una clase que sabe cómo encontrar sus elementos y cómo interactuar con ella. Los casos de prueba solo describen el escenario y verifican el resultado.

Con esta separación:

- **Mantenimiento:** si cambia el HTML de una pantalla, se corrige un solo archivo de `pages/`, no todas las pruebas que la usan.
- **Reutilización:** varias suites usan la misma acción. Por ejemplo, `ReservationsPage.selectRoom()` la usan la suite de recepción, la de UAT y el runner manual.
- **Legibilidad:** una prueba se lee como los pasos de un usuario: `login.login(correo, clave)`, `dashboard.navigate('Nueva reservación')`.

## Estructura

```text
tests/e2e/
├── pages/                         # Page Objects: una clase por pantalla
│   ├── BasePage.js                # Acciones comunes y creación del navegador
│   ├── LoginPage.js
│   ├── DashboardPage.js
│   └── ...                        # Una clase por pantalla (ver la tabla)
├── support/                       # Datos y llamadas a la API para preparar o limpiar escenarios
│   ├── qaData.js
│   ├── runConfig.js
│   └── localUatConfig.cjs
├── setup/                         # Carga de variables y verificación del entorno antes de correr
├── uat/                           # Pruebas de aceptación (smoke y sanity)
├── *.e2e.test.js                  # Casos de prueba (suites formales con Jest)
├── run.js                         # Runner manual con reporte JSON
└── pageObjectModel.test.js        # Verifica que se respete esta estructura
```

```mermaid
flowchart LR
    S[Casos de prueba<br/>*.e2e.test.js · uat/] -->|usan| P[Page Objects<br/>pages/*.js]
    S -->|preparan datos| D[support/qaData.js<br/>API de QA]
    P -->|heredan de| B[BasePage]
    B -->|Selenium WebDriver| C[Chrome]
```

## Capas y responsabilidades

| Capa | Qué contiene | Qué NO contiene |
|---|---|---|
| `pages/BasePage.js` | Acciones genéricas: `open`, `visible`, `text`, `click`, `type`, `setValue`, `feedbackNotice`, `definitions`, `waitFor`, más `createBrowser()` | Lógica de una pantalla concreta |
| `pages/<Pantalla>Page.js` | Los **localizadores** (`By`) en el constructor y las **acciones** de la pantalla (`login`, `selectRoom`, `confirm`…). Las lecturas devuelven datos simples (texto, objetos) | Aserciones (`expect`) ni datos de prueba |
| `*.e2e.test.js`, `uat/*.test.js`, `run.js` | El escenario, los datos de entrada y las verificaciones con `expect` | `By`, `until` ni importaciones de `selenium-webdriver` |
| `support/` | Preparación y limpieza de datos por API, fechas, credenciales | Interacción con el navegador |

## Page Objects disponibles

| Clase | Pantalla | Se usa en |
|---|---|---|
| `LoginPage` | Inicio de sesión | Todas las suites |
| `DashboardPage` | Menú lateral, rol, saludo y cierre de sesión | Todas las suites |
| `RoomsPage` | Listado, registro, edición y desactivación de habitaciones | Habitaciones, administrador, recepción, UAT |
| `AvailabilityPage` | Consulta de disponibilidad | Habitaciones, UAT |
| `ReservationsPage` | Nueva reservación y comprobante | Recepción, UAT, runner manual |
| `CheckInPage` | Registro de ingreso | Recepción |
| `ConsumptionPage` | Registro de consumos | Recepción |
| `CheckOutPage` | Pago y check-out | Recepción |
| `ReceiptsPage` | Comprobantes de pago | Recepción |
| `ProductCatalogPage` | Catálogo y registro de productos | Administrador |
| `ReceptionistsPage` | Gestión de usuarios | Administrador |
| `AdminReportPage` | Reportes de ocupación, ingresos y ventas | Administrador |

## Ejemplo

Page Object:

```js
// pages/LoginPage.js
export class LoginPage extends BasePage {
  constructor(driver) {
    super(driver);
    this.email = By.id('admin-email');          // localizadores
    this.password = By.id('admin-password');
    this.submit = By.css('.auth-submit');
  }

  async login(email, password) {                // acción de la pantalla
    await this.type(this.email, email);
    await this.type(this.password, password);
    await this.click(this.submit);
  }
}
```

Caso de prueba:

```js
// login.e2e.test.js
test('el administrador accede a su panel', async () => {
  await loginPage.login(TEST_ADMIN_EMAIL, TEST_ADMIN_PASSWORD);   // sin selectores

  await dashboard.waitForDashboard();
  expect(await dashboard.role()).toBe('ROL: ADMIN');            // la verificación vive aquí
});
```

## Cómo agregar una pantalla nueva

1. Crea `pages/<Nombre>Page.js` con una clase `<Nombre>Page extends BasePage`.
2. En el constructor llama a `super(driver)` y define cada elemento como un `By`. Prefiere, en este orden: `id`, atributos `name` o `aria-*` y, al final, clases CSS.
3. Agrega métodos con nombres de acciones del usuario (`registrar`, `buscar`, `confirm`…) que devuelvan datos simples, sin `expect`.
4. Úsala desde una suite. Si la página no se usa en ninguna suite, la verificación de estructura falla.
5. Ejecuta `npm run test:e2e:config` para comprobar la estructura.

## Verificación automática de la estructura

`pageObjectModel.test.js` revisa estas reglas sin abrir el navegador. Corre con `npm run test:e2e:config` y en GitHub Actions (job *Tests unitarios frontend*):

1. Cada archivo de `pages/` exporta una clase con su mismo nombre que hereda de `BasePage`.
2. Cada Page Object guarda el driver y todas sus propiedades son localizadores `By`.
3. Cada Page Object tiene acciones propias y ninguna aserción.
4. Los casos de prueba no importan `selenium-webdriver` ni usan `By.` o `until.`.
5. Los casos de prueba importan Page Objects que existen, y cada Page Object se usa en alguna suite.

## Ejecutar

```bash
cd frontend
npm run test:e2e:config        # estructura POM y configuración segura (no necesita navegador)
npm run dev:e2e                # en otra terminal: frontend conectado a la API de QA
npm run test:e2e:login         # una suite
npm run test:e2e:suite         # todas las suites formales
```

La configuración de credenciales y el detalle de cada suite están en [README_PRUEBAS.md](../../../README_PRUEBAS.md).
