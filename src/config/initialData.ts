import type {
  ClinicService,
  ClinicSettings,
  DayOfWeek,
  StaffMember,
  StaffSchedule,
} from '../types/clinic';

export const HERO_CLINIC_IMAGE =
  '/src/assets/images/hero_clinic_bekam_1796866257616.jpg';

export const INITIAL_SERVICES: ClinicService[] = [
  {
    id: 'bekam-30',
    code: 'BK',
    name: 'Bekam 30 Menit',
    description:
      'Terapi bekam sunnah titik dasar menggunakan peralatan steril sekali pakai untuk melancarkan peredaran darah dan meredakan pegal otot.',
    durationMinutes: 30,
    price: 60000,
    dailyQuota: 20,
    isActive: true,
    imageUrl: '/src/assets/images/service_bekam_30_1796866258313.jpg',
  },
  {
    id: 'bekam-1-jam',
    code: 'BRC',
    name: 'Bekam 1 Jam',
    description:
      'Sesi terapi bekam menyeluruh disertai relaksasi otot punggung dan refleksi titik penyembuhan untuk pemulihan stamina optimal.',
    durationMinutes: 60,
    price: 120000,
    dailyQuota: 15,
    isActive: true,
    imageUrl: '/src/assets/images/service_bekam_1jam_1796866258862.jpg',
  },
  {
    id: 'bekam-kepala',
    code: 'BKTC',
    name: 'Bekam Kepala',
    description:
      'Terapi bekam titik kepala dan tengkuk tanpa cukur rambut secara berlebihan untuk membantu meredakan migrain, vertigo ringan, dan ketegangan.',
    durationMinutes: 30,
    price: 50000,
    dailyQuota: 15,
    isActive: true,
    imageUrl: '/src/assets/images/service_bekam_kepala_1796866259032.jpg',
  },
  {
    id: 'pemeriksaan-kesehatan',
    code: 'KU',
    name: 'Pemeriksaan Kesehatan',
    description:
      'Pemeriksaan tanda vital meliputi tekanan darah, saturasi oksigen, cek gula darah/kolesterol dasar, dan konsultasi pra-terapi.',
    durationMinutes: 30,
    price: 60000,
    dailyQuota: 25,
    isActive: true,
    imageUrl: '/src/assets/images/service_pemeriksaan_kesehatan_1796866259887.jpg',
  },
];

export const INITIAL_STAFF: StaffMember[] = [
  {
    id: 'staff-sigit',
    name: 'Sigit',
    specialty: 'Terapis Bekam Utama & Konsultan Kesehatan',
    phone: '0812-8001-1001',
    isActive: true,
  },
  {
    id: 'staff-nurfai',
    name: 'Nurfai',
    specialty: 'Terapis Bekam Sunnah & Akupresur',
    phone: '0812-8001-1002',
    isActive: true,
  },
  {
    id: 'staff-dodi',
    name: 'Dodi',
    specialty: 'Terapis Bekam & Relaksasi Otot',
    phone: '0812-8001-1003',
    isActive: true,
  },
  {
    id: 'staff-asep',
    name: 'Asep',
    specialty: 'Pemeriksaan Kesehatan & Terapi Bekam Kepala',
    phone: '0812-8001-1004',
    isActive: true,
  },
];

const WORKDAYS: DayOfWeek[] = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

export const INITIAL_SCHEDULES: StaffSchedule[] = INITIAL_STAFF.flatMap((member) =>
  WORKDAYS.map((day) => ({
    id: `${member.id}-${day.toLowerCase()}`,
    staffId: member.id,
    staffName: member.name,
    dayOfWeek: day,
    startTime: '08:00',
    endTime: '17:00',
    isAvailable: true,
  }))
);

export const DEFAULT_CLINIC_SETTINGS: ClinicSettings = {
  clinicName: 'MEDIA BEKAM INDONESIA',
  address: 'Jl. Kesehatan Holistik No. 28, Jakarta Selatan',
  phone: '(021) 7890-4512',
  email: 'layanan@mediabekam.id',
  openTime: '08:00',
  closeTime: '20:00',
  slotDurationMinutes: 30,
  maxDailyQuota: 40,
  openDays: ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'],
  announcements:
    'Harap datang 10 menit sebelum jadwal kunjungan dengan membawa kartu identitas atau bukti antrean digital.',
};
