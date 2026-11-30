// Automatización del inicio de sesión con Selenium WebDriver y Page Object Model.
// Requiere el frontend en TEST_APP_URL (npm run dev:e2e) conectado a la API de QA.
// Las credenciales se leen de frontend/.env.e2e (ver tests/e2e/e2e.env.example).
import { createBrowser } from './pages/BasePage.js';
import { LoginPage } from './pages/LoginPage.js';
import { DashboardPage } from './pages/DashboardPage.js';

const {
  TEST_APP_URL,
  TEST_API_URL,
  TEST_ADMIN_EMAIL,
  TEST_ADMIN_PASSWORD,
  TEST_ADMIN_NAME = 'Administrador',
  TEST_RECEPTION_EMAIL,
  TEST_RECEPTION_PASSWORD,
  TEST_RECEPTION_NAME = 'Recepción',
} = process.env;

const INVALID_CREDENTIALS_MESSAGE = 'Correo o contraseña incorrectos';
const firstName = name => name.trim().split(/\s+/)[0];

let driver;
let loginPage;
let dashboard;

beforeAll(async () => {
  driver = await createBrowser();
  loginPage = new LoginPage(driver);
  dashboard = new DashboardPage(driver);
});

afterAll(async () => {
  if (driver) await driver.quit();
});

beforeEach(async () => {
  await loginPage.openClean(TEST_APP_URL);
});

describe('Pantalla de inicio de sesión', () => {
  test('presenta los campos, sus etiquetas y el botón de acceso habilitado', async () => {
    expect(await loginPage.isDisplayed()).toBe(true);
    expect(await loginPage.titleText()).toBe('Tu operación, bajo control.');
    expect(await loginPage.fieldLabels()).toEqual({ email: 'Correo electrónico', password: 'Contraseña' });
    expect(await loginPage.formState()).toEqual({
      emailDisplayed: true,
      passwordDisplayed: true,
      submitDisplayed: true,
      toggleDisplayed: true,
      emailEnabled: true,
      passwordEnabled: true,
      submitEnabled: true,
      submitText: 'Iniciar sesión →',
    });
    expect(await loginPage.hasFeedback()).toBe(false);
  });

  test('los campos son obligatorios y el correo se valida como correo', async () => {
    expect(await loginPage.fieldAttributes('email')).toEqual({
      type: 'email', required: true, autocomplete: 'username', placeholder: 'usuario@hotel.com',
    });
    expect(await loginPage.fieldAttributes('password')).toEqual({
      type: 'password', required: true, autocomplete: 'current-password', placeholder: 'Ingresa tu contraseña',
    });
  });

  test('muestra y oculta la contraseña sin enviar el formulario', async () => {
    await loginPage.typePassword('Clave-Visible-123');
    expect(await loginPage.passwordVisibility()).toEqual({
      inputType: 'password', toggleText: 'Mostrar', toggleLabel: 'Mostrar contraseña', pressed: 'false',
    });

    await loginPage.togglePasswordVisibility();
    expect(await loginPage.passwordVisibility()).toEqual({
      inputType: 'text', toggleText: 'Ocultar', toggleLabel: 'Ocultar contraseña', pressed: 'true',
    });
    expect(await loginPage.fieldValue('password')).toBe('Clave-Visible-123');

    await loginPage.togglePasswordVisibility();
    expect((await loginPage.passwordVisibility()).inputType).toBe('password');
    expect(await loginPage.hasFeedback()).toBe(false);
    expect(await loginPage.sessionToken()).toBeNull();
  });
});

describe('Inicio de sesión con credenciales válidas', () => {
  test('el administrador accede a su panel y se guarda la sesión', async () => {
    await loginPage.login(TEST_ADMIN_EMAIL, TEST_ADMIN_PASSWORD);

    await dashboard.waitForDashboard();
    expect(await dashboard.role()).toBe('ROL: ADMIN');
    expect(await dashboard.greeting()).toBe(`Hola, ${firstName(TEST_ADMIN_NAME)}.`);
    expect(await loginPage.sessionToken()).toEqual(expect.any(String));
    expect(await loginPage.isDisplayed()).toBe(false);
  });

  test('la recepcionista accede a su panel con el rol correcto', async () => {
    await loginPage.login(TEST_RECEPTION_EMAIL, TEST_RECEPTION_PASSWORD);

    await dashboard.waitForDashboard();
    expect(await dashboard.role()).toBe('ROL: RECEPCIONISTA');
    expect(await dashboard.greeting()).toBe(`Hola, ${firstName(TEST_RECEPTION_NAME)}.`);
    expect(await loginPage.sessionToken()).toEqual(expect.any(String));
  });

  test('cerrar sesión vuelve al login y el servidor revoca el token', async () => {
    await loginPage.login(TEST_ADMIN_EMAIL, TEST_ADMIN_PASSWORD);
    await dashboard.waitForDashboard();
    const token = await loginPage.sessionToken();

    await dashboard.logout();

    expect(await loginPage.waitForFeedback()).toBe('Sesión cerrada correctamente.');
    expect(await loginPage.feedbackTone()).toBe('success');
    expect(await loginPage.sessionToken()).toBeNull();
    expect(await dashboard.isDisplayed()).toBe(false);

    const response = await fetch(`${TEST_API_URL}/api/v1/auth/me`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(response.status).toBe(401);
  });
});

describe('Inicio de sesión con credenciales inválidas', () => {
  test('rechaza una contraseña incorrecta y permite reintentar con el correo escrito', async () => {
    await loginPage.login(TEST_ADMIN_EMAIL, 'Clave-Incorrecta-123');

    expect(await loginPage.waitForFeedback()).toBe(INVALID_CREDENTIALS_MESSAGE);
    expect(await loginPage.feedbackTone()).toBe('error');
    expect(await loginPage.sessionToken()).toBeNull();
    expect(await dashboard.isDisplayed()).toBe(false);

    await loginPage.waitUntilEnabled();
    expect(await loginPage.fieldValue('email')).toBe(TEST_ADMIN_EMAIL);
    expect(await loginPage.fieldValue('password')).toBe('');
    expect((await loginPage.formState()).submitText).toBe('Iniciar sesión →');
  });

  test('rechaza un correo que no está registrado con el mismo mensaje', async () => {
    await loginPage.login('no.registrado@hotelboutique.test', 'Cualquier-Clave-123');

    expect(await loginPage.waitForFeedback()).toBe(INVALID_CREDENTIALS_MESSAGE);
    expect(await loginPage.feedbackTone()).toBe('error');
    expect(await loginPage.sessionToken()).toBeNull();
  });
});

describe('Validaciones del formulario antes de llamar a la API', () => {
  test('no envía el formulario con los campos vacíos', async () => {
    await loginPage.submitForm();

    expect(await loginPage.validity('email')).toMatchObject({ valid: false, valueMissing: true });
    expect(await loginPage.validity('password')).toMatchObject({ valid: false, valueMissing: true });
    expect(await loginPage.invalidFields()).toEqual(['email', 'password']);
    // El texto depende del idioma del navegador; basta con que exista un mensaje.
    expect(await loginPage.validationMessage('email')).not.toBe('');
    expect(await loginPage.validationMessage('password')).not.toBe('');
    expect(await loginPage.hasFeedback()).toBe(false);
    expect(await loginPage.isDisplayed()).toBe(true);
  });

  test('no envía el formulario si solo falta la contraseña', async () => {
    await loginPage.typeEmail(TEST_ADMIN_EMAIL);
    await loginPage.submitForm();

    expect(await loginPage.invalidFields()).toEqual(['password']);
    expect(await loginPage.validationMessage('password')).not.toBe('');
    expect(await loginPage.hasFeedback()).toBe(false);
    expect(await loginPage.sessionToken()).toBeNull();
  });

  test('no envía el formulario con un correo sin formato válido', async () => {
    await loginPage.login('correo-sin-arroba', 'Cualquier-Clave-123');

    expect(await loginPage.validity('email')).toMatchObject({ valid: false, typeMismatch: true });
    expect(await loginPage.invalidFields()).toEqual(['email']);
    expect(await loginPage.validationMessage('email')).not.toBe('');
    expect(await loginPage.hasFeedback()).toBe(false);
    expect(await dashboard.isDisplayed()).toBe(false);
  });
});
