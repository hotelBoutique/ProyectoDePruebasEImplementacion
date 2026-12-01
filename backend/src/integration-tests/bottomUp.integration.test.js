// HB-85 · Integración Bottom-up con Drivers.
//
// Integra las capas de abajo hacia arriba contra MongoDB real (base terminada en _test, replica set):
//   Nivel 1 · Modelos + MongoDB      → el driver es la propia prueba, que llama a los modelos Mongoose.
//   Nivel 2 · Servicios + Modelos    → el driver llama a las funciones de servicio, sin rutas ni HTTP.
//   Nivel 3 · Controladores + capas  → el driver arma req/res/next a mano e invoca el controlador,
//                                      sin Express ni middleware de autenticación.
// Cada nivel usa solo componentes reales ya validados en el nivel anterior; no hay stubs.
// El flujo completo por HTTP (rutas reales) lo cubren las otras suites de integración y Newman (Big Bang).
const { randomUUID } = require('crypto');
const os = require('os');
const mongoose = require('mongoose');

jest.mock('../utils/logger', () => ({
    error: jest.fn(),
    info: jest.fn(),
    warn: jest.fn()
}));

const User = require('../models/user');
const Room = require('../models/room');
const Reservation = require('../models/reservation');
const roomService = require('../services/roomService');
const reservationService = require('../services/reservationService');
const roomController = require('../controllers/roomController');
const reservationController = require('../controllers/reservationController');
const AppError = require('../utils/AppError');
const { getTodayDateOnly } = require('../utils/reservationDates');
const { ROLES } = require('../constants/roles');

const runId = randomUUID().replace(/-/g, '').slice(0, 12);
const roomNumber = suffix => `BU-${runId}-${suffix}`;
const guestEmail = suffix => `bu-${runId}-${suffix}@example.test`;
const createdRoomNumbers = [];
const guestEmails = [];
let receptionist;

const addDays = (dateOnly, days) => {
    const date = new Date(`${dateOnly}T00:00:00.000Z`);
    date.setUTCDate(date.getUTCDate() + days);
    return date.toISOString().slice(0, 10);
};

const guest = suffix => {
    const email = guestEmail(suffix);
    guestEmails.push(email);
    return {
        fullName: `Huésped Bottom-up ${suffix}`,
        email,
        phone: '3001234567',
        identification: `BU-${runId}-${suffix}`
    };
};

const roomData = (suffix, overrides = {}) => {
    const number = roomNumber(suffix);
    createdRoomNumbers.push(number);
    return {
        number,
        type: 'Doble',
        description: 'Habitación para integración Bottom-up',
        capacity: 2,
        price: 150000,
        status: 'disponible',
        ...overrides
    };
};

// Driver del nivel 3: simula lo que Express entrega a un controlador y captura la respuesta.
const runController = (handler, req) => new Promise((resolve, reject) => {
    const res = {
        statusCode: null,
        body: null,
        status(code) {
            this.statusCode = code;
            return this;
        },
        json(body) {
            this.body = body;
            resolve({ res: this, error: null });
            return this;
        }
    };
    const next = error => resolve({ res, error });
    try {
        handler({ params: {}, query: {}, body: {}, ...req }, res, next);
    } catch (error) {
        reject(error);
    }
});

beforeAll(async () => {
    await mongoose.connect(process.env.MONGODB_URI, {
        serverSelectionTimeoutMS: 10000,
        // MongoDB Node driver 7.6 necesita el adaptador de OS dentro de la VM de Jest.
        runtimeAdapters: { os }
    });
    await Promise.all([User.init(), Room.init(), Reservation.init()]);
    receptionist = await User.create({
        name: 'Recepcionista Bottom-up',
        email: guestEmail('recepcion'),
        password: 'BottomUp-Integration-123',
        role: ROLES.RECEPCIONISTA
    });
});

afterAll(async () => {
    if (mongoose.connection.readyState === 1) {
        await Reservation.deleteMany({ 'guest.email': { $in: guestEmails } });
        await Room.deleteMany({ number: { $in: createdRoomNumbers } });
        if (receptionist?._id) {
            await User.deleteOne({ _id: receptionist._id });
        }
    }
    await mongoose.disconnect();
});

describe('Nivel 1 · Modelos + MongoDB (driver: la prueba llama a los modelos)', () => {
    it('persiste una habitación y el índice único rechaza un número repetido', async () => {
        const data = roomData('m1');
        const room = await Room.create(data);

        const stored = await Room.findById(room._id).lean();
        expect(stored).toMatchObject({ number: data.number, type: 'Doble', capacity: 2, price: 150000 });

        await expect(Room.create({ ...data })).rejects.toMatchObject({ code: 11000 });
    });

    it('el esquema de reservación exige huésped y habitación antes de llegar a la base', async () => {
        const invalid = new Reservation({ checkIn: new Date(), checkOut: new Date() });
        const error = invalid.validateSync();

        expect(error.errors).toHaveProperty('guest');
        expect(error.errors).toHaveProperty('room');
    });
});

describe('Nivel 2 · Servicios + Modelos (driver: la prueba llama a los servicios)', () => {
    let room;
    const checkIn = addDays(getTodayDateOnly(), 10);
    const checkOut = addDays(checkIn, 3);

    beforeAll(async () => {
        room = await roomService.createRoom(roomData('s1', { number: `  ${roomNumber('s1')}  ` }));
    });

    it('roomService normaliza el número y rechaza duplicados con AppError 409', async () => {
        expect(room.number).toBe(roomNumber('s1'));

        await expect(roomService.createRoom(roomData('s1-dup', { number: roomNumber('s1') })))
            .rejects.toMatchObject({ statusCode: 409 });
    });

    it('reservationService crea la reserva con totales calculados y la habitación deja de estar disponible', async () => {
        const before = await reservationService.getAvailableRooms(checkIn, checkOut, room._id);
        expect(before.map(r => String(r._id))).toEqual([String(room._id)]);

        const reservation = await reservationService.createReservation({
            guest: guest('s1'),
            roomId: room._id,
            checkIn,
            checkOut,
            nightlyRate: 150000,
            createdBy: receptionist._id
        });

        expect(reservation).toMatchObject({
            roomNumber: room.number,
            nights: 3,
            nightlyRate: 150000,
            totalAmount: 450000,
            status: 'reservada'
        });
        expect(await Reservation.countDocuments({ _id: reservation._id })).toBe(1);

        const during = await reservationService.getAvailableRooms(checkIn, checkOut, room._id);
        expect(during).toHaveLength(0);

        const after = await reservationService.getAvailableRooms(checkOut, addDays(checkOut, 1), room._id);
        expect(after.map(r => String(r._id))).toEqual([String(room._id)]);
    });

    it('reservationService rechaza una reserva solapada en la misma habitación', async () => {
        await expect(reservationService.createReservation({
            guest: guest('s1-overlap'),
            roomId: room._id,
            checkIn: addDays(checkIn, 1),
            checkOut: addDays(checkOut, 1),
            nightlyRate: 150000,
            createdBy: receptionist._id
        })).rejects.toMatchObject({ statusCode: 409 });

        expect(await Reservation.countDocuments({ 'guest.email': guestEmail('s1-overlap') })).toBe(0);
    });

    it('reservationService registra el check-in de una reserva de hoy y la deja ocupada', async () => {
        const todayRoom = await roomService.createRoom(roomData('s2'));
        const today = getTodayDateOnly();
        const reservation = await reservationService.createReservation({
            guest: guest('s2'),
            roomId: todayRoom._id,
            checkIn: today,
            checkOut: addDays(today, 1),
            nightlyRate: 150000,
            createdBy: receptionist._id
        });

        const checkedIn = await reservationService.checkInReservation(reservation._id);

        expect(checkedIn.status).toBe('ocupada');
        expect((await Reservation.findById(reservation._id).lean()).status).toBe('ocupada');
    });
});

describe('Nivel 3 · Controladores + Servicios + Modelos (driver: req/res/next simulados)', () => {
    let room;
    const checkIn = addDays(getTodayDateOnly(), 20);
    const checkOut = addDays(checkIn, 2);

    beforeAll(async () => {
        room = await roomService.createRoom(roomData('c1', { type: 'Suite', capacity: 4, price: 300000 }));
    });

    it('roomController.getRooms responde 200 con la habitación filtrada desde MongoDB', async () => {
        const { res, error } = await runController(roomController.getRooms, {
            query: { type: 'Suite', minCapacity: '4' }
        });

        expect(error).toBeNull();
        expect(res.statusCode).toBe(200);
        expect(res.body.data.rooms.map(r => r.number)).toContain(room.number);
    });

    it('reservationController.createReservation responde 201 y guarda la reserva con el usuario del token', async () => {
        const { res, error } = await runController(reservationController.createReservation, {
            body: {
                guest: guest('c1'),
                roomId: String(room._id),
                checkIn,
                checkOut,
                nightlyRate: 300000
            },
            user: { _id: receptionist._id }
        });

        expect(error).toBeNull();
        expect(res.statusCode).toBe(201);
        expect(res.body.data.receipt).toMatchObject({ roomNumber: room.number, nights: 2, totalAmount: 600000 });

        const stored = await Reservation.findById(res.body.data.reservation._id).lean();
        expect(String(stored.createdBy)).toBe(String(receptionist._id));
    });

    it('un error de la capa de servicio llega al controlador y se entrega a next() como AppError 409', async () => {
        const { res, error } = await runController(reservationController.createReservation, {
            body: {
                guest: guest('c1-overlap'),
                roomId: String(room._id),
                checkIn,
                checkOut,
                nightlyRate: 300000
            },
            user: { _id: receptionist._id }
        });

        expect(res.statusCode).toBeNull();
        expect(error).toBeInstanceOf(AppError);
        expect(error.statusCode).toBe(409);
    });
});
