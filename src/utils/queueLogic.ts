import type {
  ClinicService,
  DayOfWeek,
  QueueStatus,
  QueueTicket,
  RegistrationRecord,
  ServiceCode,
} from '../types/clinic';

export const QUEUE_STATUS_ORDER: QueueStatus[] = [
  'Menunggu',
  'Dipanggil',
  'Sedang Dilayani',
  'Selesai',
  'Batal',
  'Tidak Hadir',
];

export const SERVICE_CODE_PREFIXES: Record<ServiceCode, string> = {
  KU: 'KU',
  BK: 'BK',
  BRC: 'BRC',
  BKTC: 'BKTC',
};

export function formatQueueNumber(code: ServiceCode, sequence: number): string {
  const safeSeq = Math.max(1, Math.min(999, Math.floor(sequence)));
  const padded = String(safeSeq).padStart(3, '0');
  return `${SERVICE_CODE_PREFIXES[code]}-${padded}`;
}

export function getQueueCounterDocId(code: ServiceCode, dateStr: string): string {
  return `${code}_${dateStr}`;
}

export function formatRupiah(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return 'Rp' + safe.toLocaleString('id-ID');
}

export function sanitizeText(value: string, maxLength: number): string {
  return value.trim().slice(0, maxLength);
}

export function getTodayDateISO(now: Date = new Date()): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

const INDONESIAN_DAYS: DayOfWeek[] = [
  'Minggu',
  'Senin',
  'Selasa',
  'Rabu',
  'Kamis',
  'Jumat',
  'Sabtu',
];

export function getIndonesianDayName(dateStr: string): DayOfWeek {
  const [year, month, day] = dateStr.split('-').map(Number);
  if (!year || !month || !day) return 'Senin';
  const date = new Date(year, month - 1, day);
  return INDONESIAN_DAYS[date.getDay()] ?? 'Senin';
}

export function parseTimeToMinutes(timeStr: string): number {
  const [h, m] = timeStr.split(':').map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return 0;
  return h * 60 + m;
}

export function minutesToTimeStr(totalMinutes: number): string {
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function generateTimeSlots(
  openTime: string,
  closeTime: string,
  slotDurationMinutes: number
): string[] {
  const start = parseTimeToMinutes(openTime);
  const end = parseTimeToMinutes(closeTime);
  const step = Math.max(15, slotDurationMinutes);
  if (end <= start) return [];

  const slots: string[] = [];
  for (let current = start; current + step <= end; current += step) {
    slots.push(minutesToTimeStr(current));
  }
  return slots;
}

export function canPatientCancelQueue(status: QueueStatus): boolean {
  return status === 'Menunggu';
}

export function isTerminalStatus(status: QueueStatus): boolean {
  return status === 'Selesai' || status === 'Batal' || status === 'Tidak Hadir';
}

export function getAllowedNextStatuses(current: QueueStatus): QueueStatus[] {
  switch (current) {
    case 'Menunggu':
      return ['Dipanggil', 'Sedang Dilayani', 'Batal', 'Tidak Hadir'];
    case 'Dipanggil':
      return ['Sedang Dilayani', 'Selesai', 'Tidak Hadir', 'Batal'];
    case 'Sedang Dilayani':
      return ['Selesai', 'Batal'];
    case 'Selesai':
    case 'Batal':
    case 'Tidak Hadir':
      return [];
  }
}

export interface RegistrationValidationInput {
  patientName: string;
  service: ClinicService | undefined;
  registrationDate: string;
  timeSlot: string;
  todayDate: string;
  currentDayBookedCount: number;
  maxDailyQuota: number;
}

export interface ValidationResult {
  valid: boolean;
  error?: string;
}

export function validateRegistrationInput(
  input: RegistrationValidationInput
): ValidationResult {
  if (!input.patientName || input.patientName.trim().length < 2) {
    return { valid: false, error: 'Nama lengkap pasien minimal 2 karakter.' };
  }
  if (!input.service) {
    return { valid: false, error: 'Silakan pilih layanan klinik terlebih dahulu.' };
  }
  if (!input.service.isActive) {
    return { valid: false, error: 'Layanan yang dipilih sedang tidak aktif.' };
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.registrationDate)) {
    return { valid: false, error: 'Format tanggal pendaftaran tidak valid.' };
  }
  if (input.registrationDate < input.todayDate) {
    return { valid: false, error: 'Tanggal kunjungan tidak boleh di masa lalu.' };
  }
  if (!input.timeSlot || input.timeSlot.trim().length < 4) {
    return { valid: false, error: 'Silakan pilih jadwal waktu kunjungan.' };
  }
  const effectiveQuota = Math.min(input.service.dailyQuota, input.maxDailyQuota);
  if (input.currentDayBookedCount >= effectiveQuota) {
    return {
      valid: false,
      error: `Kuota harian untuk layanan ${input.service.name} pada tanggal tersebut sudah penuh (${effectiveQuota}).`,
    };
  }
  return { valid: true };
}

export interface ClinicAnalyticsSummary {
  totalRegistrations: number;
  waitingCount: number;
  calledCount: number;
  inProgressCount: number;
  completedCount: number;
  cancelledCount: number;
  noShowCount: number;
  totalRevenue: number;
  byService: Array<{
    serviceCode: ServiceCode;
    serviceName: string;
    total: number;
    completed: number;
    revenue: number;
  }>;
}

export function calculateServiceStats(
  registrations: RegistrationRecord[],
  queues: QueueTicket[]
): ClinicAnalyticsSummary {
  const queueByRegId = new Map<string, QueueTicket>();
  for (const q of queues) {
    queueByRegId.set(q.registrationId, q);
  }

  let waitingCount = 0;
  let calledCount = 0;
  let inProgressCount = 0;
  let completedCount = 0;
  let cancelledCount = 0;
  let noShowCount = 0;
  let totalRevenue = 0;

  const serviceMap = new Map<
    ServiceCode,
    { serviceCode: ServiceCode; serviceName: string; total: number; completed: number; revenue: number }
  >();

  for (const reg of registrations) {
    const liveQueue = queueByRegId.get(reg.id);
    const status = liveQueue ? liveQueue.status : reg.status;

    if (status === 'Menunggu') waitingCount += 1;
    else if (status === 'Dipanggil') calledCount += 1;
    else if (status === 'Sedang Dilayani') inProgressCount += 1;
    else if (status === 'Selesai') {
      completedCount += 1;
      totalRevenue += reg.servicePrice || 0;
    } else if (status === 'Batal') cancelledCount += 1;
    else if (status === 'Tidak Hadir') noShowCount += 1;

    const existing = serviceMap.get(reg.serviceCode) ?? {
      serviceCode: reg.serviceCode,
      serviceName: reg.serviceName,
      total: 0,
      completed: 0,
      revenue: 0,
    };
    existing.total += 1;
    if (status === 'Selesai') {
      existing.completed += 1;
      existing.revenue += reg.servicePrice || 0;
    }
    serviceMap.set(reg.serviceCode, existing);
  }

  return {
    totalRegistrations: registrations.length,
    waitingCount,
    calledCount,
    inProgressCount,
    completedCount,
    cancelledCount,
    noShowCount,
    totalRevenue,
    byService: Array.from(serviceMap.values()),
  };
}
