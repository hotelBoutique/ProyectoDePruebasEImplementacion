import React from 'react';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import RoomsPage from '../../src/pages/RoomsPage.jsx';

jest.mock('../../src/services/api.js', () => ({
  getRooms: jest.fn(),
  createRoom: jest.fn(),
  updateRoom: jest.fn(),
}));

import { getRooms, updateRoom } from '../../src/services/api.js';

const NO_FILTERS = { status: '', type: '', minCapacity: '', minPrice: '', maxPrice: '' };

const ROOMS = [
  { _id: 'r1', number: '101', type: 'Doble', description: 'Vista al jardín', capacity: 2, price: 180000, status: 'disponible' },
  { _id: 'r2', number: '202', type: 'Suite', description: '', capacity: null, price: 450000, status: 'mantenimiento' },
  { _id: 'r3', number: '303', type: 'Sencilla', capacity: 1, price: 95000, status: 'fuera de servicio' },
];

function roomsResponse(rooms) {
  return { data: { rooms } };
}

// Devuelve una promesa que la prueba resuelve o rechaza cuando quiere,
// para observar la pantalla mientras la API todavía no responde.
function deferred() {
  let resolve;
  let reject;
  const promise = new Promise((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

async function findRow(number) {
  const cell = await screen.findByRole('cell', { name: number });
  return cell.closest('tr');
}

describe('RoomsPage', () => {
  describe('visualización del inventario', () => {
    test('presenta habitaciones devueltas por la API', async () => {
      getRooms.mockResolvedValue({
        data: { rooms: [{ _id: 'r1', number: '101', type: 'Doble', description: 'Vista al jardín', capacity: 2, price: 180000, status: 'disponible' }] },
      });

      render(<RoomsPage token="test-token" />);

      expect(await screen.findByText('101')).toBeInTheDocument();
      expect(screen.getAllByText('Doble').length).toBeGreaterThan(0);
    });

    test('consulta la API con el token de sesión y sin filtros al abrir el listado', async () => {
      getRooms.mockResolvedValue(roomsResponse(ROOMS));

      render(<RoomsPage token="test-token" />);

      await findRow('101');
      expect(getRooms).toHaveBeenCalledTimes(1);
      expect(getRooms).toHaveBeenCalledWith('test-token', NO_FILTERS);
    });

    test('muestra los encabezados de la tabla de habitaciones', async () => {
      getRooms.mockResolvedValue(roomsResponse(ROOMS));

      render(<RoomsPage token="test-token" />);

      const table = (await findRow('101')).closest('table');
      const headers = within(table).getAllByRole('columnheader').map((header) => header.textContent);
      expect(headers).toEqual(['Número', 'Tipo y descripción', 'Capacidad', 'Tarifa por noche', 'Estado', 'Acciones']);
    });

    test('muestra una fila por habitación, en el orden recibido de la API', async () => {
      getRooms.mockResolvedValue(roomsResponse(ROOMS));

      render(<RoomsPage token="test-token" />);

      const table = (await findRow('101')).closest('table');
      const rows = within(table).getAllByRole('row').slice(1);
      expect(rows).toHaveLength(3);
      expect(rows.map((row) => within(row).getAllByRole('cell')[0].textContent)).toEqual(['101', '202', '303']);
    });

    test('presenta número, tipo, descripción, capacidad, tarifa en pesos y estado de cada habitación', async () => {
      getRooms.mockResolvedValue(roomsResponse(ROOMS));

      render(<RoomsPage token="test-token" />);

      const cells = within(await findRow('101')).getAllByRole('cell');
      expect(cells[0]).toHaveTextContent('101');
      expect(cells[1]).toHaveTextContent('Doble');
      expect(cells[1]).toHaveTextContent('Vista al jardín');
      expect(cells[2]).toHaveTextContent('2 personas');
      expect(cells[3]).toHaveTextContent(/\$\s*180\.000/);
      expect(cells[4]).toHaveTextContent('Disponible');
    });

    test('muestra un guion cuando la habitación no tiene capacidad y omite la descripción vacía', async () => {
      getRooms.mockResolvedValue(roomsResponse(ROOMS));

      render(<RoomsPage token="test-token" />);

      const row = await findRow('202');
      const cells = within(row).getAllByRole('cell');
      expect(cells[1]).toHaveTextContent(/^Suite$/);
      expect(row.querySelector('.room-description')).toBeNull();
      expect(cells[2]).toHaveTextContent('—');
      expect(cells[3]).toHaveTextContent(/\$\s*450\.000/);
    });

    test.each([
      ['disponible', 'Disponible'],
      ['ocupada', 'Ocupada'],
      ['mantenimiento', 'Mantenimiento'],
      ['fuera de servicio', 'Fuera de servicio'],
      ['limpieza', 'En limpieza'],
      ['desinfeccion', 'En desinfección'],
    ])('traduce el estado "%s" a la etiqueta "%s"', async (status, label) => {
      getRooms.mockResolvedValue(roomsResponse([{ ...ROOMS[0], status }]));

      render(<RoomsPage token="test-token" />);

      const statusCell = within(await findRow('101')).getAllByRole('cell')[4];
      expect(statusCell).toHaveTextContent(label);
    });

    test('muestra el valor original cuando la API devuelve un estado desconocido', async () => {
      getRooms.mockResolvedValue(roomsResponse([{ ...ROOMS[0], status: 'reservada' }]));

      render(<RoomsPage token="test-token" />);

      const statusCell = within(await findRow('101')).getAllByRole('cell')[4];
      expect(statusCell).toHaveTextContent('reservada');
    });

    test('resalta como activa solo la habitación disponible', async () => {
      getRooms.mockResolvedValue(roomsResponse(ROOMS));

      render(<RoomsPage token="test-token" />);

      const available = within(await findRow('101')).getByText('Disponible');
      const maintenance = within(await findRow('202')).getByText('Mantenimiento');
      expect(available).toHaveClass('receptionist-status-active');
      expect(maintenance).toHaveClass('receptionist-status-inactive');
    });
  });

  describe('acciones según el rol', () => {
    test('recepción solo consulta: no ve acciones de edición ni de registro', async () => {
      getRooms.mockResolvedValue(roomsResponse(ROOMS));

      render(<RoomsPage token="test-token" canCreate={false} canManage={false} />);

      await findRow('101');
      expect(screen.queryByRole('button', { name: 'Editar' })).not.toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'Desactivar' })).not.toBeInTheDocument();
      expect(screen.queryByRole('button', { name: /Registrar habitación/ })).not.toBeInTheDocument();
    });

    test('el administrador ve editar en todas las filas y desactivar solo en las que siguen en servicio', async () => {
      getRooms.mockResolvedValue(roomsResponse(ROOMS));

      render(<RoomsPage token="test-token" canCreate canManage onNavigate={jest.fn()} />);

      expect(within(await findRow('101')).getByRole('button', { name: 'Desactivar' })).toBeInTheDocument();
      expect(within(await findRow('202')).getByRole('button', { name: 'Desactivar' })).toBeInTheDocument();
      expect(within(await findRow('303')).queryByRole('button', { name: 'Desactivar' })).not.toBeInTheDocument();
      expect(screen.getAllByRole('button', { name: 'Editar' })).toHaveLength(3);
    });

    test('el administrador puede ir a registrar una habitación desde el encabezado', async () => {
      const onNavigate = jest.fn();
      getRooms.mockResolvedValue(roomsResponse(ROOMS));
      const user = userEvent.setup();

      render(<RoomsPage token="test-token" canCreate canManage onNavigate={onNavigate} />);

      await findRow('101');
      await user.click(screen.getByRole('button', { name: /Registrar habitación/ }));
      expect(onNavigate).toHaveBeenCalledWith('rooms-create');
    });
  });

  describe('inventario vacío', () => {
    test('muestra el estado vacío cuando aún no hay habitaciones', async () => {
      getRooms.mockResolvedValue({ data: { rooms: [] } });

      render(<RoomsPage token="test-token" />);

      expect(await screen.findByText('Aún no hay habitaciones')).toBeInTheDocument();
      expect(screen.getByText('Registra una habitación para comenzar a administrar el inventario.')).toBeInTheDocument();
      expect(getRooms).toHaveBeenCalledWith('test-token', expect.any(Object));
    });

    test('trata una respuesta sin lista de habitaciones como inventario vacío', async () => {
      getRooms.mockResolvedValue({ data: {} });

      render(<RoomsPage token="test-token" />);

      expect(await screen.findByText('Aún no hay habitaciones')).toBeInTheDocument();
    });

    test('no muestra la tabla cuando el inventario está vacío', async () => {
      getRooms.mockResolvedValue(roomsResponse([]));

      render(<RoomsPage token="test-token" />);

      await screen.findByText('Aún no hay habitaciones');
      expect(screen.queryByRole('table')).not.toBeInTheDocument();
    });

    test('ofrece registrar la primera habitación solo a quien puede crearla', async () => {
      const onNavigate = jest.fn();
      getRooms.mockResolvedValue(roomsResponse([]));
      const user = userEvent.setup();

      const { unmount } = render(<RoomsPage token="test-token" canCreate onNavigate={onNavigate} />);

      const emptyState = (await screen.findByText('Aún no hay habitaciones')).parentElement;
      await user.click(within(emptyState).getByRole('button', { name: 'Registrar habitación' }));
      expect(onNavigate).toHaveBeenCalledWith('rooms-create');
      unmount();

      render(<RoomsPage token="test-token" canCreate={false} />);
      const readOnlyEmptyState = (await screen.findByText('Aún no hay habitaciones')).parentElement;
      expect(within(readOnlyEmptyState).queryByRole('button')).not.toBeInTheDocument();
    });
  });

  describe('carga y errores de la API', () => {
    test('muestra un indicador de carga mientras la API responde', async () => {
      const request = deferred();
      getRooms.mockReturnValue(request.promise);

      render(<RoomsPage token="test-token" />);

      expect(screen.getByText('Cargando habitaciones…')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Cargando…' })).toBeDisabled();
      expect(screen.getByRole('button', { name: 'Filtrar' })).toBeDisabled();

      request.resolve(roomsResponse(ROOMS));

      await findRow('101');
      expect(screen.queryByText('Cargando habitaciones…')).not.toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Actualizar listado' })).toBeEnabled();
    });

    test('muestra el error de carga sin inventar datos', async () => {
      getRooms.mockRejectedValue(new Error('No fue posible consultar el inventario'));

      render(<RoomsPage token="test-token" />);

      expect(await screen.findByText('No fue posible consultar el inventario')).toBeInTheDocument();
      expect(screen.getByText('No fue posible cargar el inventario')).toBeInTheDocument();
      expect(screen.queryByText('Aún no hay habitaciones')).not.toBeInTheDocument();
    });

    test('usa un mensaje genérico cuando el error de la API no trae descripción', async () => {
      getRooms.mockRejectedValue(new Error(''));

      render(<RoomsPage token="test-token" />);

      expect(await screen.findByText('No fue posible cargar las habitaciones.')).toBeInTheDocument();
      expect(screen.queryByRole('table')).not.toBeInTheDocument();
    });

    test('muestra el mensaje de sesión vencida que devuelve la API', async () => {
      getRooms.mockRejectedValue(Object.assign(new Error('Token inválido o expirado'), { status: 401 }));

      render(<RoomsPage token="token-vencido" />);

      expect(await screen.findByText('Token inválido o expirado')).toBeInTheDocument();
      expect(screen.queryByRole('table')).not.toBeInTheDocument();
    });

    test('se recupera del error al pulsar "Actualizar listado"', async () => {
      getRooms
        .mockRejectedValueOnce(new Error('La API no respondió'))
        .mockResolvedValueOnce(roomsResponse(ROOMS));
      const user = userEvent.setup();

      render(<RoomsPage token="test-token" />);

      expect(await screen.findByText('La API no respondió')).toBeInTheDocument();
      await user.click(screen.getByRole('button', { name: 'Actualizar listado' }));

      expect(await findRow('101')).toBeInTheDocument();
      expect(screen.queryByText('La API no respondió')).not.toBeInTheDocument();
      expect(screen.queryByText('No fue posible cargar el inventario')).not.toBeInTheDocument();
      expect(getRooms).toHaveBeenCalledTimes(2);
    });

    test('reemplaza el listado anterior por el error si la actualización falla', async () => {
      getRooms
        .mockResolvedValueOnce(roomsResponse(ROOMS))
        .mockRejectedValueOnce(new Error('Servicio no disponible'));
      const user = userEvent.setup();

      render(<RoomsPage token="test-token" />);

      await findRow('101');
      await user.click(screen.getByRole('button', { name: 'Actualizar listado' }));

      expect(await screen.findByText('Servicio no disponible')).toBeInTheDocument();
      expect(screen.queryByRole('table')).not.toBeInTheDocument();
    });

    test('informa el error de la API cuando no se puede desactivar una habitación y conserva su estado', async () => {
      getRooms.mockResolvedValue(roomsResponse(ROOMS));
      updateRoom.mockRejectedValue(new Error('No tienes permiso para realizar esta acción'));
      const user = userEvent.setup();

      render(<RoomsPage token="test-token" canManage />);

      const row = await findRow('101');
      await user.click(within(row).getByRole('button', { name: 'Desactivar' }));

      expect(await screen.findByRole('status')).toHaveTextContent('No tienes permiso para realizar esta acción');
      expect(screen.getByRole('status')).toHaveClass('feedback-error');
      expect(within(row).getByText('Disponible')).toBeInTheDocument();
      expect(within(row).getByRole('button', { name: 'Desactivar' })).toBeEnabled();
      expect(updateRoom).toHaveBeenCalledWith('test-token', 'r1', { status: 'fuera de servicio' });
    });

    test('actualiza la fila cuando la API confirma la desactivación', async () => {
      getRooms.mockResolvedValue(roomsResponse(ROOMS));
      updateRoom.mockResolvedValue({ data: { room: { ...ROOMS[0], status: 'fuera de servicio' } } });
      const user = userEvent.setup();

      render(<RoomsPage token="test-token" canManage />);

      const row = await findRow('101');
      await user.click(within(row).getByRole('button', { name: 'Desactivar' }));

      expect(await screen.findByText('La habitación 101 quedó fuera de servicio y ya no figura como disponible.')).toBeInTheDocument();
      expect(within(row).getByText('Fuera de servicio')).toBeInTheDocument();
      expect(within(row).queryByRole('button', { name: 'Desactivar' })).not.toBeInTheDocument();
    });
  });

  describe('filtros del listado', () => {
    test('envía los filtros a la API y resume cuántas habitaciones coinciden', async () => {
      getRooms
        .mockResolvedValueOnce(roomsResponse(ROOMS))
        .mockResolvedValueOnce(roomsResponse([ROOMS[1]]));
      const user = userEvent.setup();

      render(<RoomsPage token="test-token" />);

      await findRow('101');
      await user.selectOptions(screen.getByLabelText('Tipo'), 'Suite');
      await user.type(screen.getByLabelText('Precio desde'), '400000');
      await user.click(screen.getByRole('button', { name: 'Filtrar' }));

      expect(await screen.findByText('1 habitación coincide con los filtros.')).toBeInTheDocument();
      expect(getRooms).toHaveBeenLastCalledWith('test-token', { ...NO_FILTERS, type: 'Suite', minPrice: '400000' });
      expect(screen.queryByRole('cell', { name: '101' })).not.toBeInTheDocument();
      expect(screen.getByRole('cell', { name: '202' })).toBeInTheDocument();
    });

    test('distingue "ninguna coincide" del inventario vacío y permite limpiar los filtros', async () => {
      getRooms
        .mockResolvedValueOnce(roomsResponse(ROOMS))
        .mockResolvedValueOnce(roomsResponse([]))
        .mockResolvedValueOnce(roomsResponse(ROOMS));
      const user = userEvent.setup();

      render(<RoomsPage token="test-token" />);

      await findRow('101');
      await user.selectOptions(screen.getByLabelText('Estado'), 'ocupada');
      await user.click(screen.getByRole('button', { name: 'Filtrar' }));

      expect(await screen.findByText('Ninguna habitación coincide')).toBeInTheDocument();
      expect(screen.queryByText('Aún no hay habitaciones')).not.toBeInTheDocument();

      await user.click(screen.getByRole('button', { name: 'Limpiar filtros' }));

      expect(await findRow('101')).toBeInTheDocument();
      expect(getRooms).toHaveBeenLastCalledWith('test-token', NO_FILTERS);
    });

    test.each([
      ['Capacidad mínima', '0', 'La capacidad mínima debe ser un número entero mayor o igual a 1.'],
      ['Precio desde', '-1', 'Los precios deben ser números mayores o iguales a 0.'],
    ])('rechaza el filtro inválido "%s = %s" sin consultar la API', async (label, value, message) => {
      getRooms.mockResolvedValue(roomsResponse(ROOMS));
      const user = userEvent.setup();

      render(<RoomsPage token="test-token" />);

      await findRow('101');
      await user.type(screen.getByLabelText(label), value);
      await user.click(screen.getByRole('button', { name: 'Filtrar' }));

      expect(screen.getByRole('alert')).toHaveTextContent(message);
      expect(getRooms).toHaveBeenCalledTimes(1);
    });

    test('rechaza un rango de precios invertido sin consultar la API', async () => {
      getRooms.mockResolvedValue(roomsResponse(ROOMS));
      const user = userEvent.setup();

      render(<RoomsPage token="test-token" />);

      await findRow('101');
      await user.type(screen.getByLabelText('Precio desde'), '300000');
      await user.type(screen.getByLabelText('Precio hasta'), '100000');
      await user.click(screen.getByRole('button', { name: 'Filtrar' }));

      expect(screen.getByRole('alert')).toHaveTextContent('El precio máximo debe ser mayor o igual al precio mínimo.');
      expect(getRooms).toHaveBeenCalledTimes(1);
    });

    test('muestra el error de la API también cuando falla una búsqueda filtrada', async () => {
      getRooms
        .mockResolvedValueOnce(roomsResponse(ROOMS))
        .mockRejectedValueOnce(new Error('Filtro no admitido por la API'));
      const user = userEvent.setup();

      render(<RoomsPage token="test-token" />);

      await findRow('101');
      await user.selectOptions(screen.getByLabelText('Tipo'), 'Doble');
      await user.click(screen.getByRole('button', { name: 'Filtrar' }));

      expect(await screen.findByText('Filtro no admitido por la API')).toBeInTheDocument();
      expect(screen.queryByText(/coincide/)).not.toBeInTheDocument();
    });
  });
});
