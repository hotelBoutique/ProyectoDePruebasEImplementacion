import React from 'react';
import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ReservationsPage from '../../src/pages/ReservationsPage.jsx';

jest.mock('../../src/services/api.js', () => ({
  cancelReservation: jest.fn(),
  createReservation: jest.fn(),
  getAvailableRooms: jest.fn(),
  getReservation: jest.fn(),
  getReservations: jest.fn(),
  getRooms: jest.fn(),
  updateReservation: jest.fn(),
}));

import {
  cancelReservation,
  createReservation,
  getAvailableRooms,
  getReservation,
  getReservations,
  getRooms,
} from '../../src/services/api.js';

const AVAILABLE_ROOM = { _id: 'r1', number: '301', type: 'Doble', capacity: 2, price: 240000 };

const VALID_GUEST = {
  fullName: 'Prueba Usuario',
  email: 'prueba@example.test',
  phone: '3000000000',
  identification: '900000001',
};

const GUEST_LABELS = {
  fullName: /Nombre completo/i,
  email: /Correo electrónico/i,
  phone: /Teléfono/i,
  identification: /Identificación/i,
};

const RESERVATIONS = [
  {
    _id: 'res-1', guest: { fullName: 'Ana Gómez' }, roomNumber: '101', roomType: 'Doble',
    checkIn: '2026-12-10T00:00:00.000Z', checkOut: '2026-12-12T00:00:00.000Z',
    status: 'reservada', totalAmount: 360000,
  },
  {
    _id: 'res-2', guest: { fullName: 'Luis Pérez' }, roomNumber: '202', roomType: 'Suite',
    checkIn: '2026-12-01T00:00:00.000Z', checkOut: '2026-12-03T00:00:00.000Z',
    status: 'ocupada', totalAmount: 900000,
  },
];

const RESERVATION_DETAIL = {
  ...RESERVATIONS[0],
  guest: { fullName: 'Ana Gómez', email: 'ana@example.test', phone: '3001234567', identification: '1020304050' },
  room: 'r-101',
  nights: 2,
  nightlyRate: 180000,
};

const LIST_ROOMS = [{ _id: 'r-101', number: '101', type: 'Doble', price: 180000, status: 'disponible' }];

function dateOffset(days) {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

// Busca habitaciones y elige la 301 para que aparezca el formulario del huésped.
async function selectAvailableRoom(user) {
  await user.click(screen.getByRole('button', { name: 'Buscar habitaciones' }));
  await user.click(await screen.findByRole('button', { name: /Habitación 301/i }));
}

async function fillGuest(user, guest) {
  for (const [field, value] of Object.entries(guest)) {
    if (value) await user.type(screen.getByLabelText(GUEST_LABELS[field]), value);
  }
}

function notice() {
  return document.querySelector('.rooms-notice');
}

async function findReservationRow(guestName) {
  return (await screen.findByText(guestName)).closest('tr');
}

describe('ReservationsPage — creación de reservaciones', () => {
  beforeEach(() => {
    getAvailableRooms.mockResolvedValue({ data: { rooms: [AVAILABLE_ROOM] } });
  });

  describe('flujo de búsqueda y selección', () => {
    test('no muestra el formulario del huésped hasta elegir una habitación', async () => {
      const user = userEvent.setup();

      render(<ReservationsPage token="test-token" mode="create" />);

      expect(screen.queryByLabelText(GUEST_LABELS.fullName)).not.toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'Confirmar reservación' })).not.toBeInTheDocument();

      await user.click(screen.getByRole('button', { name: 'Buscar habitaciones' }));
      await screen.findByRole('button', { name: /Habitación 301/i });
      expect(screen.queryByLabelText(GUEST_LABELS.fullName)).not.toBeInTheDocument();

      await user.click(screen.getByRole('button', { name: /Habitación 301/i }));
      expect(screen.getByLabelText(GUEST_LABELS.fullName)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Confirmar reservación' })).toBeInTheDocument();
    });

    test('consulta la disponibilidad con el token y las fechas del formulario', async () => {
      const user = userEvent.setup();

      render(<ReservationsPage token="test-token" mode="create" />);
      await user.click(screen.getByRole('button', { name: 'Buscar habitaciones' }));

      await screen.findByRole('button', { name: /Habitación 301/i });
      expect(getAvailableRooms).toHaveBeenCalledWith('test-token', { checkIn: dateOffset(0), checkOut: dateOffset(1) });
    });

    test('marca la habitación elegida y propone su tarifa como tarifa aplicada', async () => {
      const user = userEvent.setup();

      render(<ReservationsPage token="test-token" mode="create" />);
      await selectAvailableRoom(user);

      expect(screen.getByRole('button', { name: /Habitación 301/i })).toHaveAttribute('aria-pressed', 'true');
      expect(screen.getByLabelText(/Tarifa aplicada por noche/i)).toHaveValue(240000);
    });

    test('al cambiar las fechas descarta la búsqueda anterior y la habitación elegida', async () => {
      const user = userEvent.setup();

      render(<ReservationsPage token="test-token" mode="create" />);
      await selectAvailableRoom(user);

      fireEvent.change(screen.getByLabelText(/Check-out/), { target: { value: dateOffset(3) } });

      expect(screen.queryByRole('button', { name: /Habitación 301/i })).not.toBeInTheDocument();
      expect(screen.queryByLabelText(GUEST_LABELS.fullName)).not.toBeInTheDocument();
    });

    test('corre el check-out al día siguiente si el nuevo check-in lo alcanza', () => {
      render(<ReservationsPage token="test-token" mode="create" />);

      fireEvent.change(screen.getByLabelText(/Check-in/), { target: { value: dateOffset(5) } });

      expect(screen.getByLabelText(/Check-out/)).toHaveValue(dateOffset(6));
    });

    test('informa cuando no hay habitaciones disponibles para el periodo', async () => {
      getAvailableRooms.mockResolvedValue({ data: { rooms: [] } });
      const user = userEvent.setup();

      render(<ReservationsPage token="test-token" mode="create" />);
      await user.click(screen.getByRole('button', { name: 'Buscar habitaciones' }));

      expect(await screen.findByText('No hay habitaciones disponibles para el periodo seleccionado.')).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: /Habitación \d+/i })).not.toBeInTheDocument();
    });

    test('muestra el error cuando falla la búsqueda de habitaciones', async () => {
      const error = new Error('Solicitud inválida');
      error.details = ['El check-out debe ser posterior al check-in'];
      getAvailableRooms.mockRejectedValue(error);
      const user = userEvent.setup();

      render(<ReservationsPage token="test-token" mode="create" />);
      await user.click(screen.getByRole('button', { name: 'Buscar habitaciones' }));

      expect(await screen.findByText('El check-out debe ser posterior al check-in')).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: /Habitación \d+/i })).not.toBeInTheDocument();
    });
  });

  describe('validación de fechas', () => {
    test('rechaza un check-in en el pasado sin consultar la API', async () => {
      const user = userEvent.setup();

      render(<ReservationsPage token="test-token" mode="create" />);
      fireEvent.change(screen.getByLabelText(/Check-in/), { target: { value: dateOffset(-1) } });
      await user.click(screen.getByRole('button', { name: 'Buscar habitaciones' }));

      expect(notice()).toHaveTextContent('La fecha de check-in no puede estar en el pasado.');
      expect(notice()).toHaveClass('feedback-error');
      expect(getAvailableRooms).not.toHaveBeenCalled();
    });

    test('rechaza un check-out igual o anterior al check-in sin consultar la API', async () => {
      const user = userEvent.setup();

      render(<ReservationsPage token="test-token" mode="create" />);
      fireEvent.change(screen.getByLabelText(/Check-out/), { target: { value: dateOffset(0) } });
      await user.click(screen.getByRole('button', { name: 'Buscar habitaciones' }));

      expect(notice()).toHaveTextContent('El check-out debe ser posterior al check-in.');
      expect(getAvailableRooms).not.toHaveBeenCalled();
    });

    test('exige ambas fechas antes de buscar', async () => {
      const user = userEvent.setup();

      render(<ReservationsPage token="test-token" mode="create" />);
      fireEvent.change(screen.getByLabelText(/Check-out/), { target: { value: '' } });
      await user.click(screen.getByRole('button', { name: 'Buscar habitaciones' }));

      expect(notice()).toHaveTextContent('Selecciona las fechas de check-in y check-out.');
      expect(getAvailableRooms).not.toHaveBeenCalled();
    });
  });

  describe('validación de campos obligatorios del huésped', () => {
    test('valida datos obligatorios antes de confirmar', async () => {
      const user = userEvent.setup();

      render(<ReservationsPage token="test-token" mode="create" />);
      await selectAvailableRoom(user);
      await user.click(screen.getByRole('button', { name: 'Confirmar reservación' }));

      expect(await screen.findByText(/Completa los datos obligatorios del huésped/i)).toBeInTheDocument();
      expect(createReservation).not.toHaveBeenCalled();
    });

    test('con el formulario vacío lista los cuatro datos que faltan', async () => {
      const user = userEvent.setup();

      render(<ReservationsPage token="test-token" mode="create" />);
      await selectAvailableRoom(user);
      await user.click(screen.getByRole('button', { name: 'Confirmar reservación' }));

      expect(notice()).toHaveTextContent(
        'Completa los datos obligatorios del huésped: nombre completo, correo electrónico, teléfono, identificación.',
      );
      expect(notice()).toHaveClass('feedback-error');
    });

    test.each([
      ['fullName', 'nombre completo'],
      ['email', 'correo electrónico'],
      ['phone', 'teléfono'],
      ['identification', 'identificación'],
    ])('si solo falta "%s" lo nombra y no envía la reservación', async (missingField, label) => {
      const user = userEvent.setup();

      render(<ReservationsPage token="test-token" mode="create" />);
      await selectAvailableRoom(user);
      await fillGuest(user, { ...VALID_GUEST, [missingField]: '' });
      await user.click(screen.getByRole('button', { name: 'Confirmar reservación' }));

      expect(notice()).toHaveTextContent(`Completa los datos obligatorios del huésped: ${label}.`);
      expect(createReservation).not.toHaveBeenCalled();
    });

    test('trata los campos con solo espacios como vacíos', async () => {
      const user = userEvent.setup();

      render(<ReservationsPage token="test-token" mode="create" />);
      await selectAvailableRoom(user);
      await fillGuest(user, { ...VALID_GUEST, fullName: '   ', phone: '   ' });
      await user.click(screen.getByRole('button', { name: 'Confirmar reservación' }));

      expect(notice()).toHaveTextContent('Completa los datos obligatorios del huésped: nombre completo, teléfono.');
      expect(createReservation).not.toHaveBeenCalled();
    });

    test.each([
      ['un nombre de una letra', { fullName: 'A' }, 'El nombre completo debe tener entre 2 y 100 caracteres.'],
      ['un correo sin dominio', { email: 'prueba@' }, 'Ingresa un correo válido para el huésped.'],
      ['un correo sin arroba', { email: 'prueba.example.test' }, 'Ingresa un correo válido para el huésped.'],
      ['un teléfono de 6 dígitos', { phone: '300000' }, 'El teléfono debe tener entre 7 y 25 caracteres.'],
      ['una identificación de 3 caracteres', { identification: '123' }, 'La identificación debe tener entre 4 y 30 caracteres.'],
    ])('rechaza %s sin enviar la reservación', async (_case, override, message) => {
      const user = userEvent.setup();

      render(<ReservationsPage token="test-token" mode="create" />);
      await selectAvailableRoom(user);
      await fillGuest(user, { ...VALID_GUEST, ...override });
      await user.click(screen.getByRole('button', { name: 'Confirmar reservación' }));

      expect(notice()).toHaveTextContent(message);
      expect(createReservation).not.toHaveBeenCalled();
    });

    test.each([
      ['vacía', ''],
      ['negativa', '-1'],
    ])('rechaza una tarifa aplicada %s', async (_case, rate) => {
      const user = userEvent.setup();

      render(<ReservationsPage token="test-token" mode="create" />);
      await selectAvailableRoom(user);
      await fillGuest(user, VALID_GUEST);
      const rateInput = screen.getByLabelText(/Tarifa aplicada por noche/i);
      await user.clear(rateInput);
      if (rate) await user.type(rateInput, rate);
      await user.click(screen.getByRole('button', { name: 'Confirmar reservación' }));

      expect(notice()).toHaveTextContent('La tarifa por noche debe ser un número mayor o igual a 0.');
      expect(createReservation).not.toHaveBeenCalled();
    });

    test('pide repetir la búsqueda si las fechas cambiaron después de consultar', async () => {
      getAvailableRooms.mockResolvedValue({ data: { rooms: [AVAILABLE_ROOM] } });
      const user = userEvent.setup();

      render(<ReservationsPage token="test-token" mode="create" />);
      await selectAvailableRoom(user);
      await fillGuest(user, VALID_GUEST);

      // El cambio de fecha oculta el formulario; se envía igual para comprobar la guarda.
      const form = screen.getByRole('button', { name: 'Confirmar reservación' }).closest('form');
      fireEvent.change(screen.getByLabelText(/Check-out/), { target: { value: dateOffset(4) } });
      fireEvent.submit(form);

      expect(notice()).toHaveTextContent('Consulta nuevamente la disponibilidad antes de confirmar la reservación.');
      expect(createReservation).not.toHaveBeenCalled();
    });
  });

  describe('envío y respuesta de la API', () => {
    test('envía a la API los datos del huésped sin espacios sobrantes', async () => {
      createReservation.mockResolvedValue({ data: { receipt: null } });
      const user = userEvent.setup();

      render(<ReservationsPage token="test-token" mode="create" />);
      await selectAvailableRoom(user);
      await fillGuest(user, {
        fullName: '  Prueba Usuario  ',
        email: ' prueba@example.test ',
        phone: ' 3000000000 ',
        identification: ' 900000001 ',
      });
      await user.click(screen.getByRole('button', { name: 'Confirmar reservación' }));

      await screen.findByText('La reservación se confirmó correctamente.');
      expect(createReservation).toHaveBeenCalledWith('test-token', {
        guest: VALID_GUEST,
        roomId: 'r1',
        checkIn: dateOffset(0),
        checkOut: dateOffset(1),
        nightlyRate: 240000,
      });
    });

    test('presenta el resultado cuando la API confirma la reservación', async () => {
      createReservation.mockResolvedValue({
        message: 'La reservación se confirmó correctamente.',
        data: { receipt: {
          guest: { fullName: 'Prueba Usuario' }, roomNumber: '301', roomType: 'Doble',
          checkIn: '2026-11-24', checkOut: '2026-11-25', nights: 1,
          nightlyRate: 240000, totalAmount: 240000,
        } },
      });
      const user = userEvent.setup();

      render(<ReservationsPage token="test-token" mode="create" />);
      await selectAvailableRoom(user);
      await fillGuest(user, VALID_GUEST);
      await user.click(screen.getByRole('button', { name: 'Confirmar reservación' }));

      expect(await screen.findByText('Reservación registrada')).toBeInTheDocument();
    });

    test('el comprobante muestra huésped, habitación, fechas, noches, tarifa y total', async () => {
      createReservation.mockResolvedValue({
        data: { receipt: {
          guest: { fullName: 'Prueba Usuario' }, roomNumber: '301', roomType: 'Doble',
          checkIn: '2026-12-10T00:00:00.000Z', checkOut: '2026-12-13T00:00:00.000Z', nights: 3,
          nightlyRate: 240000, totalAmount: 720000,
        } },
      });
      const user = userEvent.setup();

      render(<ReservationsPage token="test-token" mode="create" />);
      await selectAvailableRoom(user);
      await fillGuest(user, VALID_GUEST);
      await user.click(screen.getByRole('button', { name: 'Confirmar reservación' }));

      const receipt = (await screen.findByText('Reservación registrada')).closest('section');
      const value = (term) => within(receipt).getByText(term).nextElementSibling;
      expect(value('Huésped')).toHaveTextContent('Prueba Usuario');
      expect(value('Habitación')).toHaveTextContent('301 · Doble');
      expect(value('Check-in')).toHaveTextContent('2026-12-10');
      expect(value('Check-out')).toHaveTextContent('2026-12-13');
      expect(value('Noches')).toHaveTextContent('3');
      expect(value('Tarifa por noche')).toHaveTextContent(/\$\s*240\.000/);
      expect(value('Total')).toHaveTextContent(/\$\s*720\.000/);
    });

    test('muestra los errores de validación que devuelve la API', async () => {
      const error = new Error('Datos inválidos');
      error.status = 400;
      error.details = ['El correo del huésped no es válido', 'La identificación es obligatoria'];
      createReservation.mockRejectedValue(error);
      const user = userEvent.setup();

      render(<ReservationsPage token="test-token" mode="create" />);
      await selectAvailableRoom(user);
      await fillGuest(user, VALID_GUEST);
      await user.click(screen.getByRole('button', { name: 'Confirmar reservación' }));

      expect(await screen.findByText('El correo del huésped no es válido. La identificación es obligatoria')).toBeInTheDocument();
      expect(screen.queryByText('Reservación registrada')).not.toBeInTheDocument();
      expect(getAvailableRooms).toHaveBeenCalledTimes(1);
    });

    test('muestra el conflicto si la habitación se ocupó y actualiza la disponibilidad', async () => {
      getAvailableRooms
        .mockResolvedValueOnce({ data: { rooms: [AVAILABLE_ROOM] } })
        .mockResolvedValueOnce({ data: { rooms: [] } });
      const conflict = new Error('Conflicto');
      conflict.status = 409;
      conflict.details = ['La habitación ya tiene una reservación en esas fechas'];
      createReservation.mockRejectedValue(conflict);
      const user = userEvent.setup();

      render(<ReservationsPage token="test-token" mode="create" />);
      await selectAvailableRoom(user);
      await fillGuest(user, VALID_GUEST);
      await user.click(screen.getByRole('button', { name: 'Confirmar reservación' }));

      expect(await screen.findByText('La habitación ya tiene una reservación en esas fechas')).toBeInTheDocument();
      expect(getAvailableRooms).toHaveBeenCalledTimes(2);
      expect(screen.queryByText('Reservación registrada')).not.toBeInTheDocument();
      expect(screen.queryByRole('button', { name: /Habitación 301/i })).not.toBeInTheDocument();
    });
  });
});

describe('ReservationsPage — visualización de reservaciones', () => {
  beforeEach(() => {
    getReservations.mockResolvedValue({ data: { reservations: RESERVATIONS } });
    getRooms.mockResolvedValue({ data: { rooms: LIST_ROOMS } });
  });

  describe('listado', () => {
    test('consulta reservaciones y habitaciones al abrir el listado', async () => {
      render(<ReservationsPage token="test-token" mode="list" />);

      await findReservationRow('Ana Gómez');
      expect(getReservations).toHaveBeenCalledWith('test-token', {});
      expect(getRooms).toHaveBeenCalledWith('test-token');
    });

    test('muestra un indicador de carga mientras la API responde', async () => {
      render(<ReservationsPage token="test-token" mode="list" />);

      expect(screen.getByText('Cargando reservaciones…')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Actualizando…' })).toBeDisabled();

      await findReservationRow('Ana Gómez');
      expect(screen.queryByText('Cargando reservaciones…')).not.toBeInTheDocument();
    });

    test('muestra encabezados y una fila por reservación con el total de resultados', async () => {
      render(<ReservationsPage token="test-token" mode="list" />);

      const table = (await findReservationRow('Ana Gómez')).closest('table');
      const headers = within(table).getAllByRole('columnheader').map((header) => header.textContent);
      expect(headers).toEqual(['Huésped', 'Habitación', 'Estadía', 'Estado', 'Total', 'Acciones']);
      expect(within(table).getAllByRole('row')).toHaveLength(3);
      expect(screen.getByText('2 resultados')).toBeInTheDocument();
    });

    test('presenta huésped, código, habitación, estadía, estado y total de cada reservación', async () => {
      render(<ReservationsPage token="test-token" mode="list" />);

      const cells = within(await findReservationRow('Ana Gómez')).getAllByRole('cell');
      expect(cells[0]).toHaveTextContent('Ana Gómez');
      expect(cells[0]).toHaveTextContent('res-1');
      expect(cells[1]).toHaveTextContent('101 · Doble');
      expect(cells[2]).toHaveTextContent(/10 de diciembre de 2026.*12 de diciembre de 2026/);
      expect(cells[3]).toHaveTextContent('Reservada');
      expect(cells[4]).toHaveTextContent(/\$\s*360\.000/);
      expect(within(cells[5]).getByRole('button', { name: 'Ver detalles' })).toBeInTheDocument();
    });

    test.each([
      ['reservada', 'Reservada'],
      ['ocupada', 'Ocupada'],
      ['cancelada', 'Cancelada'],
      ['finalizada', 'Finalizada'],
    ])('traduce el estado "%s" a "%s"', async (status, label) => {
      getReservations.mockResolvedValue({ data: { reservations: [{ ...RESERVATIONS[0], status }] } });

      render(<ReservationsPage token="test-token" mode="list" />);

      const statusCell = within(await findReservationRow('Ana Gómez')).getAllByRole('cell')[3];
      expect(statusCell).toHaveTextContent(label);
      expect(statusCell.firstChild).toHaveClass(`reservation-status-${status}`);
    });

    test('usa "Huésped" cuando la reservación no trae el nombre', async () => {
      getReservations.mockResolvedValue({ data: { reservations: [{ ...RESERVATIONS[0], guest: undefined }] } });

      render(<ReservationsPage token="test-token" mode="list" />);

      const row = await screen.findByText('res-1');
      expect(row.closest('td')).toHaveTextContent(/^Huéspedres-1$/);
    });

    test('muestra el estado vacío cuando no hay reservaciones', async () => {
      getReservations.mockResolvedValue({ data: { reservations: [] } });

      render(<ReservationsPage token="test-token" mode="list" />);

      expect(await screen.findByText('No hay reservaciones para mostrar')).toBeInTheDocument();
      expect(screen.getByText('0 resultados')).toBeInTheDocument();
      expect(screen.queryByRole('table')).not.toBeInTheDocument();
    });

    test('muestra el error de la API sin inventar reservaciones', async () => {
      getReservations.mockRejectedValue(new Error('No fue posible conectar con el servidor'));

      render(<ReservationsPage token="test-token" mode="list" />);

      expect(await screen.findByRole('alert')).toHaveTextContent('No fue posible conectar con el servidor');
      expect(screen.queryByRole('table')).not.toBeInTheDocument();
      expect(screen.queryByText('No hay reservaciones para mostrar')).not.toBeInTheDocument();
    });

    test('ofrece crear una reservación solo cuando el rol puede hacerlo', async () => {
      const onNavigate = jest.fn();
      const user = userEvent.setup();

      const { unmount } = render(<ReservationsPage token="test-token" mode="list" canCreate onNavigate={onNavigate} />);
      await findReservationRow('Ana Gómez');
      await user.click(screen.getByRole('button', { name: /Nueva reservación/ }));
      expect(onNavigate).toHaveBeenCalledWith('reception-reservations-create');
      unmount();

      render(<ReservationsPage token="test-token" mode="list" canCreate={false} />);
      await findReservationRow('Ana Gómez');
      expect(screen.queryByRole('button', { name: /Nueva reservación/ })).not.toBeInTheDocument();
    });
  });

  describe('filtros', () => {
    test('envía los filtros elegidos a la API', async () => {
      getReservations
        .mockResolvedValueOnce({ data: { reservations: RESERVATIONS } })
        .mockResolvedValueOnce({ data: { reservations: [RESERVATIONS[1]] } });
      const user = userEvent.setup();

      render(<ReservationsPage token="test-token" mode="list" />);
      await findReservationRow('Ana Gómez');

      fireEvent.change(screen.getByLabelText('Check-in desde'), { target: { value: '2026-12-01' } });
      await user.selectOptions(screen.getByLabelText('Estado'), 'ocupada');
      await user.selectOptions(screen.getByLabelText('Tipo de habitación'), 'Suite');
      await user.click(screen.getByRole('button', { name: 'Aplicar filtros' }));

      expect(await screen.findByText('1 resultado')).toBeInTheDocument();
      expect(getReservations).toHaveBeenLastCalledWith('test-token', {
        checkInFrom: '2026-12-01', checkInTo: '', roomId: '', roomType: 'Suite', status: 'ocupada',
      });
      expect(screen.queryByText('Ana Gómez')).not.toBeInTheDocument();
    });

    test('lista las habitaciones del inventario en el filtro de habitación', async () => {
      render(<ReservationsPage token="test-token" mode="list" />);
      await findReservationRow('Ana Gómez');

      const options = within(screen.getByLabelText('Habitación')).getAllByRole('option').map((option) => option.textContent);
      expect(options).toEqual(['Todas las habitaciones', '101 · Doble']);
    });

    test('rechaza un rango de check-in invertido sin consultar la API', async () => {
      const user = userEvent.setup();

      render(<ReservationsPage token="test-token" mode="list" />);
      await findReservationRow('Ana Gómez');

      fireEvent.change(screen.getByLabelText('Check-in desde'), { target: { value: '2026-12-10' } });
      fireEvent.change(screen.getByLabelText('Check-in hasta'), { target: { value: '2026-12-01' } });
      await user.click(screen.getByRole('button', { name: 'Aplicar filtros' }));

      expect(screen.getByRole('alert')).toHaveTextContent('La fecha final debe ser igual o posterior a la fecha inicial.');
      expect(getReservations).toHaveBeenCalledTimes(1);
    });
  });

  describe('detalle de una reservación', () => {
    test('muestra los datos completos del huésped y de la estadía', async () => {
      getReservation.mockResolvedValue({ data: { reservation: RESERVATION_DETAIL } });
      const user = userEvent.setup();

      render(<ReservationsPage token="test-token" mode="list" />);
      await user.click(within(await findReservationRow('Ana Gómez')).getByRole('button', { name: 'Ver detalles' }));

      const dialog = await screen.findByRole('dialog');
      await within(dialog).findByText('Confirmación');
      const value = (term) => within(dialog).getByText(term).nextElementSibling;
      expect(getReservation).toHaveBeenCalledWith('test-token', 'res-1');
      expect(value('Confirmación')).toHaveTextContent('res-1');
      expect(value('Estado')).toHaveTextContent('Reservada');
      expect(value('Identificación')).toHaveTextContent('1020304050');
      expect(value('Correo')).toHaveTextContent('ana@example.test');
      expect(value('Teléfono')).toHaveTextContent('3001234567');
      expect(value('Noches')).toHaveTextContent('2');
      expect(value('Tarifa por noche')).toHaveTextContent(/\$\s*180\.000/);
      expect(value('Total')).toHaveTextContent(/\$\s*360\.000/);
    });

    test('muestra el error de la API si no se puede cargar el detalle', async () => {
      getReservation.mockRejectedValue(new Error('La reservación no existe'));
      const user = userEvent.setup();

      render(<ReservationsPage token="test-token" mode="list" />);
      await user.click(within(await findReservationRow('Ana Gómez')).getByRole('button', { name: 'Ver detalles' }));

      const dialog = await screen.findByRole('dialog');
      expect(await within(dialog).findByRole('alert')).toHaveTextContent('La reservación no existe');
      expect(within(dialog).queryByText('Confirmación')).not.toBeInTheDocument();
    });

    test('permite modificar solo reservaciones pendientes de check-in', async () => {
      getReservation
        .mockResolvedValueOnce({ data: { reservation: RESERVATION_DETAIL } })
        .mockResolvedValueOnce({ data: { reservation: { ...RESERVATION_DETAIL, _id: 'res-2', status: 'ocupada' } } });
      const user = userEvent.setup();

      render(<ReservationsPage token="test-token" mode="list" canEdit />);
      await user.click(within(await findReservationRow('Ana Gómez')).getByRole('button', { name: 'Ver detalles' }));
      expect(await screen.findByRole('button', { name: 'Modificar reservación' })).toBeInTheDocument();

      await user.click(screen.getByRole('button', { name: 'Cerrar detalle' }));
      await user.click(within(await findReservationRow('Luis Pérez')).getByRole('button', { name: 'Ver detalles' }));
      await within(await screen.findByRole('dialog')).findByText('Ocupada');
      expect(screen.queryByRole('button', { name: 'Modificar reservación' })).not.toBeInTheDocument();
    });

    test('valida en la edición que el check-out sea posterior al check-in', async () => {
      getReservation.mockResolvedValue({ data: { reservation: RESERVATION_DETAIL } });
      const user = userEvent.setup();

      render(<ReservationsPage token="test-token" mode="list" canEdit />);
      await user.click(within(await findReservationRow('Ana Gómez')).getByRole('button', { name: 'Ver detalles' }));
      await user.click(await screen.findByRole('button', { name: 'Modificar reservación' }));

      const dialog = screen.getByRole('dialog');
      fireEvent.change(within(dialog).getByLabelText(/Check-out/), { target: { value: '2026-12-10' } });
      await user.click(within(dialog).getByRole('button', { name: 'Guardar cambios' }));

      expect(within(dialog).getByRole('alert')).toHaveTextContent('El check-out debe ser posterior al check-in.');
    });

    test('no envía la edición si no hay cambios', async () => {
      getReservation.mockResolvedValue({ data: { reservation: RESERVATION_DETAIL } });
      const user = userEvent.setup();

      render(<ReservationsPage token="test-token" mode="list" canEdit />);
      await user.click(within(await findReservationRow('Ana Gómez')).getByRole('button', { name: 'Ver detalles' }));
      await user.click(await screen.findByRole('button', { name: 'Modificar reservación' }));
      await user.click(screen.getByRole('button', { name: 'Guardar cambios' }));

      expect(screen.getByRole('alert')).toHaveTextContent('No hay cambios para guardar.');
    });
  });

  describe('modo cancelaciones', () => {
    test('muestra solo las reservaciones pendientes de check-in', async () => {
      getReservations.mockResolvedValue({ data: { reservations: [] } });

      render(<ReservationsPage token="test-token" mode="cancellations" />);

      expect(await screen.findByText('No hay reservaciones pendientes de check-in')).toBeInTheDocument();
      expect(getReservations).toHaveBeenCalledWith('test-token', expect.objectContaining({ status: 'reservada' }));
      expect(screen.getByRole('heading', { name: 'Cancelar reservaciones' })).toBeInTheDocument();
    });

    test('exige un motivo de al menos 3 caracteres para cancelar', async () => {
      getReservations.mockResolvedValue({ data: { reservations: [RESERVATIONS[0]] } });
      getReservation.mockResolvedValue({ data: { reservation: RESERVATION_DETAIL } });
      const user = userEvent.setup();

      render(<ReservationsPage token="test-token" mode="cancellations" />);
      await user.click(within(await findReservationRow('Ana Gómez')).getByRole('button', { name: 'Ver detalles' }));
      await user.click(await screen.findByRole('button', { name: 'Cancelar reservación' }));
      await user.type(screen.getByLabelText(/Motivo de cancelación/), 'no');
      await user.click(screen.getByRole('button', { name: 'Confirmar cancelación' }));

      expect(screen.getByText('El motivo debe tener entre 3 y 500 caracteres.')).toBeInTheDocument();
      expect(cancelReservation).not.toHaveBeenCalled();
    });

    test('cancela con motivo y retira la reservación del listado de pendientes', async () => {
      getReservations.mockResolvedValue({ data: { reservations: [RESERVATIONS[0]] } });
      getReservation.mockResolvedValue({ data: { reservation: RESERVATION_DETAIL } });
      cancelReservation.mockResolvedValue({
        data: { reservation: { ...RESERVATION_DETAIL, status: 'cancelada', cancellation: { reason: 'Cliente desistió' } } },
      });
      const user = userEvent.setup();

      render(<ReservationsPage token="test-token" mode="cancellations" />);
      await user.click(within(await findReservationRow('Ana Gómez')).getByRole('button', { name: 'Ver detalles' }));
      await user.click(await screen.findByRole('button', { name: 'Cancelar reservación' }));
      await user.type(screen.getByLabelText(/Motivo de cancelación/), '  Cliente desistió  ');
      await user.click(screen.getByRole('button', { name: 'Confirmar cancelación' }));

      expect(await screen.findByText('La reservación se canceló. La habitación quedó disponible para estas fechas.')).toBeInTheDocument();
      expect(cancelReservation).toHaveBeenCalledWith('test-token', 'res-1', 'Cliente desistió');
      const dialog = screen.getByRole('dialog');
      expect(within(dialog).getByText('Motivo de cancelación').nextElementSibling).toHaveTextContent('Cliente desistió');
      expect(screen.getByText('No hay reservaciones pendientes de check-in')).toBeInTheDocument();
    });
  });
});
