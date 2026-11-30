// HB-80 · Automatización de la creación de reservas desde la interfaz, con Selenium WebDriver
// y Page Object Model (ReservationsPage), contra el frontend conectado a la API de QA.
//
// Escenario: una recepcionista busca habitaciones para una estadía futura de 3 noches, elige la
// habitación de prueba E2E-C01, ingresa los datos del huésped con una tarifa negociada y confirma.
// Antes de confirmar se comprueba que la interfaz no deja guardar sin cada dato requerido.
// El resultado se verifica en el comprobante, en la API, en la disponibilidad y en el listado.
//
// Antes de abrir el navegador se prepara por API la habitación E2E-C01 y se cancelan sus reservas
// pendientes; al terminar se cancela la reserva creada, para que la corrida se pueda repetir.
import { createBrowser } from './pages/BasePage.js';
import { LoginPage } from './pages/LoginPage.js';
import { DashboardPage } from './pages/DashboardPage.js';
import { ReservationsPage } from './pages/ReservationsPage.js';
import {
  CREATION_ROOM,
  apiGet,
  apiLogin,
  apiLogout,
  cancelCreationReservations,
  creationGuest,
  dateOnly,
  prepareReservationCreation,
  roomReservations,
} from './support/qaData.js';

const { TEST_APP_URL, TEST_RECEPTION_EMAIL, TEST_RECEPTION_PASSWORD } = process.env;

// Estadía futura de 3 noches, lejos de las ventanas que usan las demás suites.
const CHECK_IN = dateOnly(90);
const CHECK_OUT = dateOnly(93);
const NIGHTS = 3;
const NEGOTIATED_RATE = 600000;
const TOTAL = NEGOTIATED_RATE * NIGHTS;
const ROOM_LABEL = `${CREATION_ROOM.number} · ${CREATION_ROOM.type}`;

// Mismos formatos que usa la página: pesos sin decimales y fechas largas en UTC.
const normalize = (text) => String(text).replace(/\s/g, ' ');
const cop = (value) => normalize(new Intl.NumberFormat('es-CO', {
  style: 'currency', currency: 'COP', maximumFractionDigits: 0,
}).format(value));
const longDate = (value) => normalize(new Intl.DateTimeFormat('es-CO', {
  day: '2-digit', month: 'long', year: 'numeric', timeZone: 'UTC',
}).format(new Date(`${value}T00:00:00.000Z`)));
const normalizeValues = (object) => Object.fromEntries(
  Object.entries(object).map(([key, value]) => [normalize(key), normalize(value)]),
);

let driver;
let token;
let room;
let dashboard;
let page;
const guest = creationGuest();
const completed = {};

function requireStep(step) {
  if (!completed[step]) throw new Error(`Se omite: no se completó el paso previo "${step}".`);
}

// El aviso de error se reemplaza en cada intento; espera a que muestre el mensaje esperado.
async function errorNotice(expected) {
  try {
    return await page.waitFor(async () => normalize(await page.feedbackNotice('error')), (text) => text === expected, '', 15000);
  } catch {
    return page.feedbackNotice('error').then(normalize).catch(() => '(sin mensaje)');
  }
}

async function openNewReservation() {
  await dashboard.navigate('Nueva reservación');
  await page.waitForPage();
}

async function searchAndSelectRoom() {
  await page.setDates(CHECK_IN, CHECK_OUT);
  await page.searchRooms();
  await page.selectRoom(CREATION_ROOM.number);
}

beforeAll(async () => {
  token = await apiLogin(TEST_RECEPTION_EMAIL, TEST_RECEPTION_PASSWORD);
  room = await prepareReservationCreation(token);

  driver = await createBrowser();
  dashboard = new DashboardPage(driver);
  page = new ReservationsPage(driver);
  await new LoginPage(driver).openWithSession(TEST_APP_URL, token);
  await dashboard.waitForDashboard();
  expect(await dashboard.role()).toBe('ROL: RECEPCIONISTA');
});

afterAll(async () => {
  if (driver) await driver.quit();
  if (token) {
    // Cancela la reserva creada (o cualquiera que haya quedado) para poder repetir la corrida.
    if (room) await cancelCreationReservations(token, room).catch(() => {});
    await apiLogout(token);
  }
});

describe('1. Fechas de la estadía', () => {
  beforeAll(openNewReservation);

  test('no busca habitaciones con un check-in en el pasado', async () => {
    await page.setDates(dateOnly(-1), CHECK_OUT);
    await page.searchRooms();

    expect(await errorNotice('La fecha de check-in no puede estar en el pasado.'))
      .toBe('La fecha de check-in no puede estar en el pasado.');
    expect(await page.isGuestFormDisplayed()).toBe(false);
  });

  test('no busca habitaciones si el check-out no es posterior al check-in', async () => {
    await page.setDates(CHECK_IN, CHECK_IN);
    await page.searchRooms();

    expect(await errorNotice('El check-out debe ser posterior al check-in.'))
      .toBe('El check-out debe ser posterior al check-in.');
    expect(await page.isGuestFormDisplayed()).toBe(false);
  });

  test('con fechas válidas ofrece la habitación de prueba con su tarifa', async () => {
    await page.setDates(CHECK_IN, CHECK_OUT);
    await page.searchRooms();
    await page.waitForAvailableRooms();

    const option = (await page.availableRoomTexts()).map(normalize)
      .find((text) => text.includes(`Habitación ${CREATION_ROOM.number}`));
    expect(option).toBeDefined();
    expect(option).toContain(CREATION_ROOM.type);
    expect(option).toContain(`${cop(CREATION_ROOM.price)} / noche`);
    completed.search = true;
  });
});

describe('2. Datos requeridos del huésped', () => {
  beforeAll(async () => {
    requireStep('search');
    await page.selectRoom(CREATION_ROOM.number);
  });

  test('al elegir la habitación aparece el formulario con la tarifa propuesta', async () => {
    expect(await page.isGuestFormDisplayed()).toBe(true);
    expect(await page.nightlyRateValue()).toBe(String(CREATION_ROOM.price));
    completed.selection = true;
  });

  test('sin ningún dato pide los cuatro datos obligatorios', async () => {
    requireStep('selection');
    await page.confirm();

    const expected = 'Completa los datos obligatorios del huésped: nombre completo, correo electrónico, teléfono, identificación.';
    expect(await errorNotice(expected)).toBe(expected);
  });

  test.each([
    ['fullName', 'nombre completo'],
    ['email', 'correo electrónico'],
    ['phone', 'teléfono'],
    ['identification', 'identificación'],
  ])('si falta "%s" lo pide y no confirma', async (field, label) => {
    requireStep('selection');
    await page.fillGuest({ ...guest, [field]: '' });
    await page.confirm();

    const expected = `Completa los datos obligatorios del huésped: ${label}.`;
    expect(await errorNotice(expected)).toBe(expected);
    expect(await page.hasReceipt()).toBe(false);
  });

  test.each([
    ['un correo sin dominio', { email: 'huesped@' }, 'Ingresa un correo válido para el huésped.'],
    ['un teléfono de 6 dígitos', { phone: '300123' }, 'El teléfono debe tener entre 7 y 25 caracteres.'],
    ['una identificación de 3 caracteres', { identification: 'E2E' }, 'La identificación debe tener entre 4 y 30 caracteres.'],
  ])('rechaza %s', async (_case, override, expected) => {
    requireStep('selection');
    await page.fillGuest({ ...guest, ...override });
    await page.confirm();

    expect(await errorNotice(expected)).toBe(expected);
    expect(await page.hasReceipt()).toBe(false);
  });

  test('rechaza una tarifa negativa', async () => {
    requireStep('selection');
    await page.fillGuest(guest);
    await page.setNightlyRate('-1');
    await page.confirm();

    const expected = 'La tarifa por noche debe ser un número mayor o igual a 0.';
    expect(await errorNotice(expected)).toBe(expected);
  });

  test('ningún intento con datos incompletos o inválidos llegó a guardar una reserva', async () => {
    requireStep('selection');
    expect(await roomReservations(token, room, 'reservada')).toEqual([]);
    completed.validation = true;
  });
});

describe('3. Creación de la reserva', () => {
  test('con todos los datos y una tarifa negociada confirma y muestra el comprobante', async () => {
    requireStep('validation');
    await page.fillGuest(guest);
    await page.setNightlyRate(NEGOTIATED_RATE);
    await page.confirm();

    expect(normalize(await page.feedbackNotice('success'))).toBe('La reservación se confirmó correctamente');
    expect(normalizeValues(await page.receiptDetails())).toEqual({
      Huésped: guest.fullName,
      Habitación: ROOM_LABEL,
      'Check-in': CHECK_IN,
      'Check-out': CHECK_OUT,
      Noches: String(NIGHTS),
      'Tarifa por noche': cop(NEGOTIATED_RATE),
      Total: cop(TOTAL),
    });
    completed.creation = true;
  });

  test('la API guardó la reserva exactamente con los datos ingresados', async () => {
    requireStep('creation');
    // El listado de la API resume al huésped; el detalle trae todos sus datos y la tarifa.
    const matches = (await roomReservations(token, room, 'reservada'))
      .filter((reservation) => reservation.guest?.fullName === guest.fullName);
    expect(matches).toHaveLength(1);

    const saved = (await apiGet(`/reservations/${matches[0]._id}`, token)).data.reservation;
    expect(saved).toMatchObject({
      guest,
      roomNumber: CREATION_ROOM.number,
      roomType: CREATION_ROOM.type,
      nights: NIGHTS,
      nightlyRate: NEGOTIATED_RATE,
      totalAmount: TOTAL,
      status: 'reservada',
    });
    expect(saved.checkIn.slice(0, 10)).toBe(CHECK_IN);
    expect(saved.checkOut.slice(0, 10)).toBe(CHECK_OUT);
  });

  test('la habitación deja de ofrecerse para las mismas fechas', async () => {
    requireStep('creation');
    // Tras confirmar, la página vuelve a consultar la disponibilidad del mismo periodo.
    const rooms = await page.waitFor(
      async () => (await page.availableRoomTexts()).map(normalize),
      (texts) => !texts.some((text) => text.includes(`Habitación ${CREATION_ROOM.number}`)),
      'La habitación reservada siguió apareciendo como disponible',
    );
    expect(rooms.some((text) => text.includes(`Habitación ${CREATION_ROOM.number}`))).toBe(false);
  });

  test('el formulario queda listo para una nueva reserva', async () => {
    requireStep('creation');
    expect(await page.isGuestFormDisplayed()).toBe(false);
  });
});

describe('4. La reserva en "Consultar reservaciones"', () => {
  beforeAll(async () => {
    requireStep('creation');
    await dashboard.navigate('Consultar reservaciones');
    await page.waitForList();
    await page.filterList({ roomId: room._id, status: 'reservada' });
  });

  test('aparece con huésped, habitación, estadía, estado y total', async () => {
    const row = await page.waitForListRow(guest.fullName);

    expect(normalizeValues(row)).toMatchObject({
      guest: guest.fullName,
      room: ROOM_LABEL,
      stay: `${longDate(CHECK_IN)} – ${longDate(CHECK_OUT)}`,
      status: 'Reservada',
      total: cop(TOTAL),
    });
    expect(row.code).toMatch(/^[a-f0-9]{24}$/);
  });

  test('es la única reserva pendiente de la habitación de prueba', async () => {
    const rows = await page.listRowsData();
    expect(rows.map((row) => row.guest)).toEqual([guest.fullName]);
  });
});
