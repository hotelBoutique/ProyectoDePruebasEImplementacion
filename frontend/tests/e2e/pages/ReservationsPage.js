import { By } from 'selenium-webdriver';
import { BasePage } from './BasePage.js';

export class ReservationsPage extends BasePage {
  constructor(driver) {
    super(driver);
    this.title = By.id('reservations-title');
    this.checkIn = By.css('.reservation-date-grid .form-field:first-child input[type="date"]');
    this.checkOut = By.css('.reservation-date-grid .form-field:nth-child(2) input[type="date"]');
    this.searchButton = By.css('.reservation-search-footer button[type="button"]');
    this.availableRoomsTitle = By.id('available-rooms-title');
    this.roomOptions = By.css('button.reservation-room-option');
    this.emptyRooms = By.css('.reservation-empty-state');
    this.guestFields = {
      fullName: By.css('input[name="fullName"]'),
      email: By.css('input[name="email"]'),
      phone: By.css('input[name="phone"]'),
      identification: By.css('input[name="identification"]'),
    };
    this.nightlyRate = By.css('input[name="nightlyRate"]');
    this.confirmButton = By.css('form.receptionist-form-card button[type="submit"]');
    this.receipt = By.css('.reservation-receipt');
    this.notice = By.css('.rooms-notice');
    this.inlineError = By.css('.reservation-inline-error');
    // Listado "Consultar reservaciones"
    this.listTitle = By.id('reservation-list-heading');
    this.listFilters = {
      roomId: By.id('reservation-filter-room'),
      status: By.id('reservation-filter-status'),
    };
    this.applyFiltersButton = By.css('.reservation-filter-form button[type="submit"]');
    this.resultCount = By.css('.reservation-result-count');
    this.listRows = By.css('.reservations-table tbody tr');
  }

  async waitForPage() {
    await this.visible(this.title);
  }

  async setDates(checkIn, checkOut) {
    await this.setValue(this.checkIn, checkIn);
    await this.setValue(this.checkOut, checkOut);
  }

  async searchRooms() {
    await this.click(this.searchButton);
  }

  async waitForAvailableRooms(timeout = 30000) {
    return this.visible(this.availableRoomsTitle, timeout);
  }

  async availableRoomTexts() {
    const options = await this.driver.findElements(this.roomOptions);
    return Promise.all(options.map((option) => option.getText()));
  }

  async emptyRoomsText(timeout = 10000) {
    return this.text(this.emptyRooms, timeout);
  }

  async selectRoom(roomNumber) {
    await this.waitForAvailableRooms();
    const options = await this.driver.findElements(this.roomOptions);
    const option = roomNumber == null
      ? options[0]
      : await this.findRoomOption(options, roomNumber);

    if (!option) {
      const target = roomNumber == null ? 'No hay habitaciones disponibles para seleccionar' : `No se encontró la habitación ${roomNumber}`;
      throw new Error(target);
    }
    await this.clickElement(option);
  }

  async findRoomOption(options, roomNumber) {
    for (const option of options) {
      const text = await option.getText();
      if (text.includes(`Habitación ${roomNumber}`)) return option;
    }
    return null;
  }

  async selectFirstRoom() {
    await this.selectRoom();
  }

  // Escribe los datos del huésped. Un valor vacío deja el campo vacío, para probar datos faltantes.
  async fillGuest({ fullName, email, phone, identification }) {
    await this.fillGuestField('fullName', fullName);
    await this.fillGuestField('email', email);
    await this.fillGuestField('phone', phone);
    await this.fillGuestField('identification', identification);
  }

  // clear() de Selenium no avisa a React; por eso primero se vacía el campo con setValue
  // (que dispara el evento que React escucha) y luego se escribe como lo haría un usuario.
  async fillGuestField(field, value) {
    const locator = this.guestFields[field];
    await this.setValue(locator, '');
    if (value) await this.type(locator, value);
  }

  async setNightlyRate(value) {
    await this.setValue(this.nightlyRate, value);
  }

  async confirm() {
    await this.click(this.confirmButton);
  }

  async confirmationText() {
    return this.text(this.receipt);
  }

  // Datos del comprobante "Reservación registrada" como { Huésped, Habitación, Check-in, ... }.
  async receiptDetails(timeout = 30000) {
    return this.definitions(this.receipt, timeout);
  }

  async nightlyRateValue() {
    const input = await this.visible(this.nightlyRate);
    return input.getAttribute('value');
  }

  // El formulario del huésped solo aparece después de elegir una habitación disponible.
  async isGuestFormDisplayed() {
    const fields = await this.driver.findElements(this.guestFields.fullName);
    return fields.length > 0;
  }

  async hasReceipt() {
    const receipts = await this.driver.findElements(this.receipt);
    return receipts.length > 0;
  }

  // --- Listado "Consultar reservaciones" -----------------------------------

  async waitForList(timeout = 30000) {
    await this.visible(this.listTitle, timeout);
    await this.waitFor(() => this.text(this.resultCount), (text) => !text.includes('Consultando'), 'El listado de reservaciones no terminó de cargar', timeout);
  }

  // Filtra el listado; los valores son los de las listas (id de habitación, estado en minúsculas).
  async filterList({ roomId = '', status = '' } = {}) {
    await this.setValue(this.listFilters.roomId, roomId);
    await this.setValue(this.listFilters.status, status);
    // La barra superior es fija: se centra el botón para que no quede debajo de ella.
    const button = await this.visible(this.applyFiltersButton);
    await this.driver.executeScript("arguments[0].scrollIntoView({ block: 'center' });", button);
    await this.click(this.applyFiltersButton);
    await this.waitForList();
  }

  // Filas del listado como { guest, code, room, stay, status, total }.
  async listRowsData() {
    const rows = await this.driver.findElements(this.listRows);
    return Promise.all(rows.map(async (row) => {
      const cell = async (label) => (await row.findElement(By.css(`td[data-label="${label}"]`)).getText()).trim();
      const guestCell = await row.findElement(By.css('td[data-label="Huésped"]'));
      return {
        guest: (await guestCell.findElement(By.css('strong')).getText()).trim(),
        code: (await guestCell.findElement(By.css('span')).getText()).trim(),
        room: await cell('Habitación'),
        stay: await cell('Estadía'),
        status: await cell('Estado'),
        total: await cell('Total'),
      };
    }));
  }

  // Espera a que el listado tenga la reservación del huésped indicado y devuelve su fila.
  async waitForListRow(guestName, timeout = 30000) {
    const rows = await this.waitFor(
      () => this.listRowsData(),
      (current) => current.some((row) => row.guest === guestName),
      `La reservación de ${guestName} no apareció en el listado`,
      timeout,
    );
    return rows.find((row) => row.guest === guestName);
  }

  async errorText(timeout = 10000) {
    return this.waitFor(async () => {
      for (const locator of [this.notice, this.inlineError]) {
        const elements = await this.driver.findElements(locator);
        if (elements.length) {
          const text = await elements[0].getText();
          if (text.trim()) return text;
        }
      }
      return '';
    }, Boolean, 'No apareció el mensaje de error de la reservación', timeout);
  }
}
