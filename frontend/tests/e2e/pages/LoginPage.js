import { By, until } from 'selenium-webdriver';
import { BasePage } from './BasePage.js';

export const SESSION_TOKEN_KEY = 'estancia.session.token';

// Page Object de la pantalla de inicio de sesión (App.jsx → LoginScreen).
// Centraliza los campos, el botón de acceso, el botón de mostrar contraseña y los mensajes:
// los de la aplicación (.auth-feedback) y los de validación nativa del navegador (required, type="email").
export class LoginPage extends BasePage {
  constructor(driver) {
    super(driver);
    // Formulario
    this.title = By.id('login-title');
    this.heading = By.xpath("//form[contains(@class,'auth-form')]");
    // Campos
    this.email = By.id('admin-email');
    this.password = By.id('admin-password');
    this.fields = { email: this.email, password: this.password };
    this.labels = {
      email: By.css('label[for="admin-email"] .field-label'),
      password: By.css('label[for="admin-password"]'),
    };
    // Botones
    this.submit = By.css('.auth-submit');
    this.passwordToggle = By.css('.password-toggle');
    // Mensajes de la aplicación
    this.feedback = By.css('.auth-feedback');
    this.feedbackMessage = By.css('.auth-feedback .feedback-message');
  }

  // --- Navegación -----------------------------------------------------------

  async open(url) {
    await super.open(url);
    await this.visible(this.email);
  }

  // Abre la app sin sesión previa: borra el token guardado y recarga.
  async openClean(url) {
    await super.open(url);
    await this.driver.executeScript('window.sessionStorage.clear();');
    await this.open(url);
  }

  // Abre la app con una sesión ya iniciada (token obtenido por la API). El login por la
  // interfaz se prueba en login.e2e.test.js; las demás suites lo reutilizan así para no
  // gastar intentos del límite de inicios de sesión de la API.
  async openWithSession(url, token) {
    await super.open(url);
    await this.driver.executeScript(`window.sessionStorage.setItem('${SESSION_TOKEN_KEY}', arguments[0]);`, token);
    await super.open(url);
  }

  // --- Acciones -------------------------------------------------------------

  async typeEmail(value) {
    await this.type(this.email, value);
  }

  async typePassword(value) {
    await this.type(this.password, value);
  }

  async submitForm() {
    await this.click(this.submit);
  }

  async login(email, password) {
    await this.typeEmail(email);
    await this.typePassword(password);
    await this.submitForm();
  }

  async togglePasswordVisibility() {
    await this.click(this.passwordToggle);
  }

  async waitUntilEnabled(timeout = 15000) {
    const button = await this.visible(this.submit, timeout);
    await this.driver.wait(until.elementIsEnabled(button), timeout);
  }

  // --- Lectura del formulario ----------------------------------------------

  async isDisplayed() {
    const forms = await this.driver.findElements(this.heading);
    return forms.length > 0 && forms[0].isDisplayed();
  }

  async titleText() {
    return (await this.text(this.title)).replace(/\s+/g, ' ');
  }

  // Estado visible de los controles: si se muestran, si están habilitados y el texto del botón.
  async formState() {
    const [email, password, submit, toggle] = await Promise.all(
      [this.email, this.password, this.submit, this.passwordToggle].map((locator) => this.visible(locator)),
    );
    return {
      emailDisplayed: await email.isDisplayed(),
      passwordDisplayed: await password.isDisplayed(),
      submitDisplayed: await submit.isDisplayed(),
      toggleDisplayed: await toggle.isDisplayed(),
      emailEnabled: await email.isEnabled(),
      passwordEnabled: await password.isEnabled(),
      submitEnabled: await submit.isEnabled(),
      submitText: (await submit.getText()).replace(/\s+/g, ' ').trim(),
    };
  }

  // Textos de las etiquetas de los campos: { email: 'Correo electrónico', password: 'Contraseña' }.
  async fieldLabels() {
    return {
      email: (await this.text(this.labels.email)).trim(),
      password: (await this.text(this.labels.password)).trim(),
    };
  }

  // Atributos que definen la validación nativa de cada campo.
  async fieldAttributes(field) {
    const element = await this.visible(this.fields[field]);
    const [type, required, autocomplete, placeholder] = await Promise.all([
      element.getAttribute('type'),
      element.getAttribute('required'),
      element.getAttribute('autocomplete'),
      element.getAttribute('placeholder'),
    ]);
    return { type, required: required !== null, autocomplete, placeholder };
  }

  async fieldValue(field) {
    const element = await this.visible(this.fields[field]);
    return element.getAttribute('value');
  }

  // Estado del botón "Mostrar/Ocultar" y del tipo de la contraseña ('password' u 'text').
  async passwordVisibility() {
    const [input, toggle] = await Promise.all([this.visible(this.password), this.visible(this.passwordToggle)]);
    return {
      inputType: await input.getAttribute('type'),
      toggleText: (await toggle.getText()).trim(),
      toggleLabel: await toggle.getAttribute('aria-label'),
      pressed: await toggle.getAttribute('aria-pressed'),
    };
  }

  // --- Mensajes de validación del navegador --------------------------------

  // Estado de validación nativa del navegador para un campo (required, type="email").
  async validity(field) {
    const element = await this.visible(this.fields[field]);
    return this.driver.executeScript(
      'const v = arguments[0].validity; return { valid: v.valid, valueMissing: v.valueMissing, typeMismatch: v.typeMismatch };',
      element,
    );
  }

  // Mensaje que el navegador mostraría junto al campo; depende del idioma del navegador.
  async validationMessage(field) {
    const element = await this.visible(this.fields[field]);
    return this.driver.executeScript('return arguments[0].validationMessage;', element);
  }

  // Campos que el navegador marca como inválidos en este momento.
  async invalidFields() {
    const invalid = [];
    for (const field of Object.keys(this.fields)) {
      if (!(await this.validity(field)).valid) invalid.push(field);
    }
    return invalid;
  }

  // --- Mensajes de la aplicación -------------------------------------------

  // Espera a que aparezca el mensaje de la app (no solo el contenedor vacío).
  async waitForFeedback(timeout = 15000) {
    return this.text(this.feedbackMessage, timeout);
  }

  async feedbackTone(timeout = 15000) {
    const element = await this.visible(this.feedbackMessage, timeout);
    const className = await element.getAttribute('class');
    return (className.match(/feedback-(error|success|warning|info)/) || [])[1];
  }

  async hasFeedback() {
    const messages = await this.driver.findElements(this.feedbackMessage);
    return messages.length > 0;
  }

  async sessionToken() {
    return this.driver.executeScript(`return window.sessionStorage.getItem('${SESSION_TOKEN_KEY}');`);
  }
}
