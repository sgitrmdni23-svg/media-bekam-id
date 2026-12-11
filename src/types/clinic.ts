export type UserRole = 'patient' | 'admin';

export type ServiceCode = 'KU' | 'BK' | 'BRC' | 'BKTC';

export type QueueStatus =
  | 'Menunggu'
  | 'Dipanggil'
  | 'Sedang Dilayani'
  | 'Selesai'
  | 'Batal'
  | 'Tidak Hadir';

export type DayOfWeek =
  | 'Senin'
  | 'Selasa'
  | 'Rabu'
  | 'Kamis'
  | 'Jumat'
  | 'Sabtu'
  | 'Minggu';

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  role: UserRole;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PatientProfile {
  uid: string;
  fullName: string;
  email: string;
  phone: string;
  gender: 'Laki-laki' | 'Perempuan' | 'Belum ditentukan';
  birthDate?: string;
  address?: string;
  medicalNotes?: string;
  fcmEnabled?: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AdminProfile {
  uid: string;
  email: string;
  fullName: string;
  position: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ClinicService {
  id: string;
  code: ServiceCode;
  name: string;
  description: string;
  durationMinutes: number;
  price: number;
  dailyQuota: number;
  isActive: boolean;
  imageUrl?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface StaffMember {
  id: string;
  name: string;
  specialty: string;
  phone?: string;
  isActive: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface StaffSchedule {
  id: string;
  staffId: string;
  staffName: string;
  dayOfWeek: DayOfWeek;
  startTime: string;
  endTime: string;
  isAvailable: boolean;
  updatedAt?: unknown;
}

export interface RegistrationRecord {
  id: string;
  patientId: string;
  patientName: string;
  serviceId: string;
  serviceCode: ServiceCode;
  serviceName: string;
  servicePrice: number;
  staffId?: string;
  staffName?: string;
  registrationDate: string;
  timeSlot: string;
  complaint?: string;
  queueId: string;
  queueNumber: string;
  status: QueueStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface QueueTicket {
  id: string;
  registrationId: string;
  patientId: string;
  patientName: string;
  serviceId: string;
  serviceCode: ServiceCode;
  serviceName: string;
  staffId?: string;
  staffName?: string;
  queueDate: string;
  queueNumber: string;
  queueSequence: number;
  timeSlot: string;
  status: QueueStatus;
  calledAt?: unknown;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ClinicSettings {
  clinicName: string;
  address: string;
  phone: string;
  email?: string;
  openTime: string;
  closeTime: string;
  slotDurationMinutes: number;
  maxDailyQuota: number;
  openDays: DayOfWeek[];
  announcements?: string;
  updatedAt?: unknown;
}

export interface AppNotification {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: 'queue_call' | 'status_update' | 'registration' | 'system';
  relatedQueueId?: string;
  isRead: boolean;
  createdAt?: unknown;
}

export interface ServiceReport {
  id: string;
  reportDate: string;
  periodLabel: string;
  totalRegistrations: number;
  completedCount: number;
  cancelledCount: number;
  noShowCount: number;
  totalRevenue: number;
  generatedBy: string;
  createdAt?: unknown;
}
