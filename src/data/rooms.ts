export interface Room {
  id: string;
  name: string;
  floor: number;
  capacity: number;
  hasVideoConference: boolean;
  hasCoffeeMachine: boolean;
  hasPhone: boolean;
  hasTV: boolean;
}

export interface Booking {
  id: string;
  roomId: string;
  responsible: string;
  participants: number;
  guests: string[];
  date: string;
  startTime: string;
  endTime: string;
  meetingType: "internal" | "external";
  isHybrid: boolean;
  vcLink?: string;
  vcId?: string;
  attachments?: string[];
  notes?: string;
  createdAt: string;
}

export const ROOMS: Room[] = [
  { id: "sala-21", name: "Sala 21", floor: 2, capacity: 16, hasVideoConference: true, hasCoffeeMachine: true, hasPhone: true, hasTV: true },
  { id: "sala-22", name: "Sala 22", floor: 2, capacity: 4, hasVideoConference: false, hasCoffeeMachine: false, hasPhone: true, hasTV: true },
  { id: "sala-23", name: "Sala 23", floor: 2, capacity: 4, hasVideoConference: false, hasCoffeeMachine: true, hasPhone: true, hasTV: true },
  { id: "sala-25", name: "Sala 25", floor: 2, capacity: 4, hasVideoConference: false, hasCoffeeMachine: false, hasPhone: true, hasTV: true },
  { id: "sala-42", name: "Sala 42", floor: 4, capacity: 12, hasVideoConference: true, hasCoffeeMachine: true, hasPhone: true, hasTV: true },
  { id: "sala-43", name: "Sala 43", floor: 4, capacity: 14, hasVideoConference: false, hasCoffeeMachine: true, hasPhone: true, hasTV: true },
  { id: "sala-44", name: "Sala 44", floor: 4, capacity: 8, hasVideoConference: false, hasCoffeeMachine: true, hasPhone: true, hasTV: true },
  { id: "sala-45", name: "Sala 45", floor: 4, capacity: 8, hasVideoConference: false, hasCoffeeMachine: true, hasPhone: true, hasTV: true },
];

export const MOCK_BOOKINGS: Booking[] = [];

export function getSuggestedRooms(minCapacity: number, needsVC: boolean, excludeRoomId?: string): Room[] {
  return ROOMS.filter(
    (r) => r.id !== excludeRoomId && r.capacity >= minCapacity && (!needsVC || r.hasVideoConference)
  ).sort((a, b) => a.capacity - b.capacity);
}

export function hasTimeConflict(
  roomId: string,
  date: string,
  startTime: string,
  endTime: string,
  bookings: Booking[],
  excludeBookingId?: string
): Booking | undefined {
  return bookings.find((b) => {
    if (b.roomId !== roomId || b.date !== date) return false;
    if (excludeBookingId && b.id === excludeBookingId) return false;
    const [sh, sm] = startTime.split(":").map(Number);
    const [eh, em] = endTime.split(":").map(Number);
    const [bsh, bsm] = b.startTime.split(":").map(Number);
    const [beh, bem] = b.endTime.split(":").map(Number);
    const startMin = sh * 60 + sm;
    const endMin = eh * 60 + em;
    const bStartMin = bsh * 60 + bsm;
    const bEndMin = beh * 60 + bem;
    return startMin < bEndMin && endMin > bStartMin;
  });
}

export function getNextAvailableSlot(
  roomId: string,
  date: string,
  duration: number,
  bookings: Booking[],
  afterTime: string = "00:00"
): { startTime: string; endTime: string } | null {
  const dayBookings = bookings
    .filter((b) => b.roomId === roomId && b.date === date)
    .sort((a, b) => a.startTime.localeCompare(b.startTime));

  let [h, m] = afterTime.split(":").map(Number);
  let currentMin = h * 60 + m;
  const endOfDay = 24 * 60;

  for (const booking of dayBookings) {
    const [bsh, bsm] = booking.startTime.split(":").map(Number);
    const bStartMin = bsh * 60 + bsm;
    if (currentMin + duration <= bStartMin) {
      const startH = Math.floor(currentMin / 60);
      const startM = currentMin % 60;
      const endTotal = currentMin + duration;
      return {
        startTime: `${String(startH).padStart(2, "0")}:${String(startM).padStart(2, "0")}`,
        endTime: `${String(Math.floor(endTotal / 60)).padStart(2, "0")}:${String(endTotal % 60).padStart(2, "0")}`,
      };
    }
    const [beh, bem] = booking.endTime.split(":").map(Number);
    currentMin = beh * 60 + bem;
  }

  if (currentMin + duration <= endOfDay) {
    const endTotal = currentMin + duration;
    return {
      startTime: `${String(Math.floor(currentMin / 60)).padStart(2, "0")}:${String(currentMin % 60).padStart(2, "0")}`,
      endTime: `${String(Math.floor(endTotal / 60)).padStart(2, "0")}:${String(endTotal % 60).padStart(2, "0")}`,
    };
  }

  return null;
}

// Salas maiores em que o excesso de participantes NÃO bloqueia a reserva:
// o usuário pode manter a sala e solicitar cadeiras extras.
export const EVENT_ROOMS = ["sala-21", "sala-42", "sala-43"];

export function isEventRoom(roomId: string): boolean {
  return EVENT_ROOMS.includes(roomId);
}

// Salas em que cadeiras extras NÃO podem ser solicitadas (mobiliário fixo).
export const FIXED_CHAIRS_ROOMS = ["sala-45"];

export function canRequestExtraChairs(roomId: string): boolean {
  return !FIXED_CHAIRS_ROOMS.includes(roomId);
}

// Tempo mínimo, em minutos, antes do início da reunião para criar/alterar reserva.
export const MIN_LEAD_TIME_MINUTES = 5;
// Janela de "próximo do horário" para exibir lembrete (em minutos).
export const NEAR_START_WINDOW_MINUTES = 60;

export type LeadTimeStatus = "ok" | "near" | "too-late" | "past";

/**
 * Avalia o quão próximo a reserva está do horário atual.
 * - "past": horário já passou
 * - "too-late": faltam menos que MIN_LEAD_TIME_MINUTES (bloqueia)
 * - "near": faltam menos que NEAR_START_WINDOW_MINUTES (apenas alerta)
 * - "ok": tempo suficiente
 */
export function evaluateLeadTime(date: string, startTime: string, now: Date = new Date()): LeadTimeStatus {
  if (!date || !startTime) return "ok";
  const [y, m, d] = date.split("-").map(Number);
  const [h, min] = startTime.split(":").map(Number);
  if (!y || !m || !d || isNaN(h) || isNaN(min)) return "ok";
  const start = new Date(y, m - 1, d, h, min, 0, 0);
  const diffMin = (start.getTime() - now.getTime()) / 60000;
  if (diffMin < 0) return "past";
  if (diffMin < MIN_LEAD_TIME_MINUTES) return "too-late";
  if (diffMin < NEAR_START_WINDOW_MINUTES) return "near";
  return "ok";
}

// Horário de funcionamento da recepção (formato HH:MM).
export const RECEPTION_START = "08:30";
export const RECEPTION_END = "19:00";

function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

/**
 * Retorna true se o horário informado está fora do expediente da recepção
 * (antes de 08h30 ou após 19h00).
 */
export function isOutsideReceptionHours(startTime: string): boolean {
  if (!startTime) return false;
  const t = toMinutes(startTime);
  return t < toMinutes(RECEPTION_START) || t >= toMinutes(RECEPTION_END);
}

// E-mail destino do encaminhamento ao Outlook (administração do prédio).
export const BUILDING_ADMIN_EMAIL = "diego.muller@plazajk.com.br";

export const SUPPORT_CONTACTS = {
  reception4: [
    { name: "Brenda Lima", schedule: "8h30 às 14h30 (exceto às quartas-feiras)" },
    { name: "Beatriz Lucena", schedule: "13h às 19h (exceto às quintas-feiras)" },
  ],
  reception2: [
    { name: "Fernanda Ribeiro", schedule: "10h às 16h30 (segunda a sexta-feira)" },
  ],
  secretary: {
    name: "Caroline Antonio",
    phone: "3073-8743",
  },
  it: [
    { name: "Marcos Paulo" },
    { name: "Adriano Guedes" },
  ],
};
