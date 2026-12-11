import React, { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  BellRing,
  CalendarClock,
  ClipboardList,
  Download,
  FileSpreadsheet,
  ListOrdered,
  LogOut,
  Menu,
  Plus,
  Settings,
  Stethoscope,
  Trash2,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { StatusBadge } from '../components/StatusBadge';
import { useAuth } from '../contexts/AuthContext';
import {
  deleteService,
  deleteStaffMember,
  deleteStaffSchedule,
  ensureInitialClinicData,
  saveClinicSettings,
  saveService,
  saveServiceReport,
  saveStaffMember,
  saveStaffSchedule,
  subscribeAllPatients,
  subscribeAllQueues,
  subscribeAllRegistrations,
  subscribeServiceReports,
  updatePatientRecordByAdmin,
  updateQueueAndRegistrationStatus,
} from '../services/clinicRepository';
import type {
  ClinicService,
  ClinicSettings,
  DayOfWeek,
  PatientProfile,
  QueueStatus,
  QueueTicket,
  RegistrationRecord,
  ServiceCode,
  ServiceReport,
  StaffMember,
  StaffSchedule,
} from '../types/clinic';
import {
  exportRegistrationsToCSV,
  exportServiceReportToPDF,
} from '../utils/exportReports';
import {
  calculateServiceStats,
  formatRupiah,
  getTodayDateISO,
} from '../utils/queueLogic';

type AdminSection =
  | 'statistik'
  | 'antrean'
  | 'pendaftaran'
  | 'pasien'
  | 'layanan'
  | 'petugas'
  | 'pengaturan'
  | 'laporan';

interface AdminDashboardPageProps {
  services: ClinicService[];
  staff: StaffMember[];
  schedules: StaffSchedule[];
  settings: ClinicSettings;
}

const ALL_DAYS: DayOfWeek[] = [
  'Senin',
  'Selasa',
  'Rabu',
  'Kamis',
  'Jumat',
  'Sabtu',
  'Minggu',
];

export function AdminDashboardPage({
  services,
  staff,
  schedules,
  settings,
}: AdminDashboardPageProps) {
  const { firebaseUser, authReady, role, adminProfile, logout } = useAuth();
  const navigate = useNavigate();

  const [section, setSection] = useState<AdminSection>('statistik');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [queues, setQueues] = useState<QueueTicket[]>([]);
  const [registrations, setRegistrations] = useState<RegistrationRecord[]>([]);
  const [patients, setPatients] = useState<PatientProfile[]>([]);
  const [reports, setReports] = useState<ServiceReport[]>([]);

  // Filters
  const [queueDateFilter, setQueueDateFilter] = useState<string>(getTodayDateISO());
  const [queueStatusFilter, setQueueStatusFilter] = useState<'ALL' | QueueStatus>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [reportStartDate, setReportStartDate] = useState(getTodayDateISO());
  const [reportEndDate, setReportEndDate] = useState(getTodayDateISO());
  const [feedbackMsg, setFeedbackMsg] = useState('');

  // Service modal/form
  const [editingService, setEditingService] = useState<ClinicService | null>(null);
  const [isNewService, setIsNewService] = useState(false);

  // Staff form
  const [newStaffName, setNewStaffName] = useState('');
  const [newStaffSpecialty, setNewStaffSpecialty] = useState('');
  const [newStaffPhone, setNewStaffPhone] = useState('');

  // Schedule form
  const [schedStaffId, setSchedStaffId] = useState('');
  const [schedDay, setSchedDay] = useState<DayOfWeek>('Senin');
  const [schedStart, setSchedStart] = useState('08:00');
  const [schedEnd, setSchedEnd] = useState('17:00');

  // Patient editor
  const [editingPatient, setEditingPatient] = useState<PatientProfile | null>(null);

  // Clinic settings editor
  const [draftSettings, setDraftSettings] = useState<ClinicSettings>(settings);

  useEffect(() => {
    setDraftSettings(settings);
  }, [settings]);

  useEffect(() => {
    if (!schedStaffId && staff.length > 0) {
      setSchedStaffId(staff[0].id);
    }
  }, [staff, schedStaffId]);

  useEffect(() => {
    if (!authReady || role !== 'admin') return;
    const unsubQ = subscribeAllQueues(setQueues);
    const unsubR = subscribeAllRegistrations(setRegistrations);
    const unsubP = subscribeAllPatients(setPatients);
    const unsubRep = subscribeServiceReports(setReports);
    return () => {
      unsubQ();
      unsubR();
      unsubP();
      unsubRep();
    };
  }, [authReady, role]);

  const todayStats = useMemo(
    () => calculateServiceStats(registrations, queues),
    [registrations, queues]
  );

  const filteredQueues = useMemo(() => {
    return queues.filter((q) => {
      const matchDate = !queueDateFilter || q.queueDate === queueDateFilter;
      const matchStatus = queueStatusFilter === 'ALL' || q.status === queueStatusFilter;
      const matchSearch =
        !searchQuery ||
        q.queueNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
        q.patientName.toLowerCase().includes(searchQuery.toLowerCase());
      return matchDate && matchStatus && matchSearch;
    });
  }, [queues, queueDateFilter, queueStatusFilter, searchQuery]);

  const filteredRegistrations = useMemo(() => {
    if (!searchQuery) return registrations;
    const q = searchQuery.toLowerCase();
    return registrations.filter(
      (r) =>
        r.queueNumber.toLowerCase().includes(q) ||
        r.patientName.toLowerCase().includes(q) ||
        r.serviceName.toLowerCase().includes(q)
    );
  }, [registrations, searchQuery]);

  const filteredPatients = useMemo(() => {
    if (!searchQuery) return patients;
    const q = searchQuery.toLowerCase();
    return patients.filter(
      (p) =>
        p.fullName.toLowerCase().includes(q) ||
        p.email.toLowerCase().includes(q) ||
        p.phone.toLowerCase().includes(q)
    );
  }, [patients, searchQuery]);

  const reportRegistrations = useMemo(() => {
    return registrations.filter(
      (r) =>
        (!reportStartDate || r.registrationDate >= reportStartDate) &&
        (!reportEndDate || r.registrationDate <= reportEndDate)
    );
  }, [registrations, reportStartDate, reportEndDate]);

  const reportStats = useMemo(() => {
    const matchingIds = new Set(reportRegistrations.map((r) => r.id));
    const matchingQueues = queues.filter((q) => matchingIds.has(q.registrationId));
    return calculateServiceStats(reportRegistrations, matchingQueues);
  }, [reportRegistrations, queues]);

  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center text-sm text-[#4F635B]">
        Memuat verifikasi sesi admin...
      </div>
    );
  }

  if (!firebaseUser) {
    return <Navigate to="/admin/login" replace />;
  }

  if (role !== 'admin') {
    return (
      <main className="max-w-lg mx-auto px-4 py-16">
        <div className="bg-white border border-[#DCE5DF] rounded-2xl p-8 text-center">
          <h1 className="font-display text-2xl font-bold text-[#A22828]">
            Akses Dibatasi
          </h1>
          <p className="mt-2 text-sm text-[#4F635B]">
            Halaman ini khusus untuk administrator MEDIA BEKAM INDONESIA. Akun pasien tidak diperbolehkan mengakses dashboard admin.
          </p>
          <Link
            to="/pasien"
            className="inline-block mt-6 px-5 py-2.5 bg-[#0E4D3A] text-white text-sm font-semibold rounded-xl"
          >
            Kembali ke Portal Pasien
          </Link>
        </div>
      </main>
    );
  }

  const showNotice = (msg: string) => {
    setFeedbackMsg(msg);
    window.setTimeout(() => setFeedbackMsg(''), 4000);
  };

  const handleCallNextWaiting = async () => {
    const nextWaiting = queues
      .filter((q) => q.queueDate === queueDateFilter && q.status === 'Menunggu')
      .sort((a, b) => a.queueSequence - b.queueSequence)[0];
    if (!nextWaiting) {
      showNotice('Tidak ada pasien dengan status Menunggu pada tanggal ini.');
      return;
    }
    await updateQueueAndRegistrationStatus({
      queue: nextWaiting,
      nextStatus: 'Dipanggil',
    });
    showNotice(`Memanggil nomor antrean ${nextWaiting.queueNumber} (${nextWaiting.patientName}).`);
  };

  const handleSaveServiceForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingService) return;
    await saveService(editingService, isNewService);
    setEditingService(null);
    showNotice('Data layanan berhasil disimpan.');
  };

  const handleAddStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newStaffName.trim().length < 2) return;
    const id = `staff-${Date.now()}`;
    await saveStaffMember(
      {
        id,
        name: newStaffName.trim(),
        specialty: newStaffSpecialty.trim() || 'Terapis Bekam',
        phone: newStaffPhone.trim(),
        isActive: true,
      },
      true
    );
    setNewStaffName('');
    setNewStaffSpecialty('');
    setNewStaffPhone('');
    showNotice('Petugas baru berhasil ditambahkan.');
  };

  const handleAddSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    const member = staff.find((s) => s.id === schedStaffId);
    if (!member) return;
    const id = `${member.id}-${schedDay.toLowerCase()}`;
    await saveStaffSchedule({
      id,
      staffId: member.id,
      staffName: member.name,
      dayOfWeek: schedDay,
      startTime: schedStart,
      endTime: schedEnd,
      isAvailable: true,
    });
    showNotice(`Jadwal ${member.name} hari ${schedDay} disimpan.`);
  };

  const handleSaveClinicSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    await saveClinicSettings(draftSettings);
    showNotice('Pengaturan operasional dan kuota klinik disimpan.');
  };

  const handleSaveReportArchive = async () => {
    const periodLabel =
      reportStartDate === reportEndDate
        ? reportStartDate
        : `${reportStartDate} s.d ${reportEndDate}`;
    await saveServiceReport({
      reportDate: getTodayDateISO(),
      periodLabel,
      totalRegistrations: reportStats.totalRegistrations,
      completedCount: reportStats.completedCount,
      cancelledCount: reportStats.cancelledCount,
      noShowCount: reportStats.noShowCount,
      totalRevenue: reportStats.totalRevenue,
      generatedBy: firebaseUser.uid,
    });
    showNotice('Arsip laporan pelayanan berhasil disimpan ke database.');
  };

  const navItems: Array<{ id: AdminSection; label: string; icon: React.ReactNode }> = [
    { id: 'statistik', label: 'Statistik Klinik', icon: <BarChart3 className="w-4 h-4" /> },
    { id: 'antrean', label: 'Manajemen Antrean', icon: <ListOrdered className="w-4 h-4" /> },
    { id: 'pendaftaran', label: 'Pendaftaran', icon: <ClipboardList className="w-4 h-4" /> },
    { id: 'pasien', label: 'Data Pasien', icon: <Users className="w-4 h-4" /> },
    { id: 'layanan', label: 'Layanan & Harga', icon: <Stethoscope className="w-4 h-4" /> },
    { id: 'petugas', label: 'Petugas & Jadwal', icon: <UserCheck className="w-4 h-4" /> },
    { id: 'pengaturan', label: 'Jam & Kuota', icon: <Settings className="w-4 h-4" /> },
    { id: 'laporan', label: 'Laporan & Ekspor', icon: <FileSpreadsheet className="w-4 h-4" /> },
  ];

  return (
    <div className="min-h-screen bg-[#FAFBF9] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col w-64 shrink-0 bg-white border-r border-[#DCE5DF]">
        <div className="p-5 border-b border-[#EBF0EC]">
          <Link to="/" className="font-display text-sm font-bold text-[#0E4D3A]">
            MEDIA BEKAM INDONESIA
          </Link>
          <p className="text-xs text-[#4F635B] mt-1 truncate">
            Admin: {adminProfile?.fullName || firebaseUser.email}
          </p>
        </div>

        <nav className="flex-1 p-3 space-y-1" aria-label="Menu Dashboard Admin">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setSection(item.id)}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-sm font-medium rounded-xl transition-colors whitespace-nowrap ${
                section === item.id
                  ? 'bg-[#0E4D3A] text-white'
                  : 'text-[#4F635B] hover:bg-[#EDF5F1] hover:text-[#14221D]'
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="p-3 border-t border-[#EBF0EC] space-y-1">
          <Link
            to="/"
            className="block px-3.5 py-2 text-xs font-medium text-[#4F635B] hover:text-[#0E4D3A]"
          >
            Lihat Beranda Publik
          </Link>
          <button
            type="button"
            onClick={async () => {
              await logout();
              navigate('/');
            }}
            className="w-full flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-[#A22828] rounded-xl hover:bg-[#FCEEEE]"
          >
            <LogOut className="w-4 h-4" />
            Keluar Admin
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="bg-white border-b border-[#DCE5DF] px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Buka menu admin"
              className="lg:hidden p-2 rounded-xl border border-[#DCE5DF]"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="font-display text-base sm:text-lg font-bold text-[#14221D] truncate">
              {navItems.find((n) => n.id === section)?.label}
            </h1>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={async () => {
                const seeded = await ensureInitialClinicData();
                showNotice(
                  seeded
                    ? 'Data awal layanan & petugas berhasil disinkronkan.'
                    : 'Data awal klinik sudah tersedia di database.'
                );
              }}
              className="px-3 py-1.5 border border-[#DCE5DF] text-xs font-medium text-[#14221D] rounded-xl hover:bg-[#EDF5F1] whitespace-nowrap"
            >
              Sinkron Data Awal
            </button>
            <button
              type="button"
              onClick={handleCallNextWaiting}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-[#0E4D3A] text-white text-xs font-semibold rounded-xl hover:bg-[#093829] whitespace-nowrap"
            >
              <BellRing className="w-3.5 h-3.5" />
              Panggil Berikutnya
            </button>
          </div>
        </header>

        {/* Mobile Admin Drawer */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <div
              className="fixed inset-0 bg-black/40"
              onClick={() => setMobileMenuOpen(false)}
            />
            <div className="relative w-64 bg-white h-full p-4 flex flex-col justify-between z-10">
              <div>
                <div className="flex items-center justify-between pb-4 border-b border-[#EBF0EC]">
                  <span className="font-display text-sm font-bold text-[#0E4D3A]">
                    ADMIN KLINIK
                  </span>
                  <button
                    type="button"
                    onClick={() => setMobileMenuOpen(false)}
                    aria-label="Tutup menu admin"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
                <div className="mt-3 space-y-1">
                  {navItems.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setSection(item.id);
                        setMobileMenuOpen(false);
                      }}
                      className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-xl ${
                        section === item.id
                          ? 'bg-[#0E4D3A] text-white'
                          : 'text-[#4F635B]'
                      }`}
                    >
                      {item.icon}
                      <span>{item.label}</span>
                    </button>
                  ))}
                </div>
              </div>
              <button
                type="button"
                onClick={async () => {
                  await logout();
                  navigate('/');
                }}
                className="w-full py-2.5 text-xs font-medium text-[#A22828] border border-[#F2CACA] rounded-xl"
              >
                Keluar
              </button>
            </div>
          </div>
        )}

        <main className="flex-1 p-4 sm:p-6 space-y-6">
          {feedbackMsg && (
            <div role="status" className="p-3.5 rounded-xl bg-[#EDF5F1] border border-[#CDE0D5] text-xs font-medium text-[#0E4D3A]">
              {feedbackMsg}
            </div>
          )}

          {/* 1. STATISTIK KLINIK */}
          {section === 'statistik' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                <div className="bg-white border border-[#DCE5DF] rounded-2xl p-5">
                  <p className="text-xs text-[#4F635B]">Total Pendaftaran</p>
                  <p className="font-display text-2xl font-bold text-[#14221D] tabular-nums mt-1">
                    {todayStats.totalRegistrations}
                  </p>
                  <p className="text-xs text-[#4F635B] mt-1 tabular-nums">
                    {patients.length} pasien terdaftar
                  </p>
                </div>
                <div className="bg-white border border-[#DCE5DF] rounded-2xl p-5">
                  <p className="text-xs text-[#4F635B]">Antrean Menunggu / Aktif</p>
                  <p className="font-display text-2xl font-bold text-[#0E4D3A] tabular-nums mt-1">
                    {todayStats.waitingCount + todayStats.calledCount + todayStats.inProgressCount}
                  </p>
                  <p className="text-xs text-[#4F635B] mt-1 tabular-nums">
                    {todayStats.waitingCount} menunggu · {todayStats.calledCount} dipanggil
                  </p>
                </div>
                <div className="bg-white border border-[#DCE5DF] rounded-2xl p-5">
                  <p className="text-xs text-[#4F635B]">Pelayanan Selesai</p>
                  <p className="font-display text-2xl font-bold text-[#146C3B] tabular-nums mt-1">
                    {todayStats.completedCount}
                  </p>
                  <p className="text-xs text-[#4F635B] mt-1 tabular-nums">
                    {todayStats.cancelledCount} batal · {todayStats.noShowCount} tidak hadir
                  </p>
                </div>
                <div className="bg-white border border-[#DCE5DF] rounded-2xl p-5">
                  <p className="text-xs text-[#4F635B]">Pendapatan Layanan Selesai</p>
                  <p className="font-display text-2xl font-bold text-[#0E4D3A] tabular-nums mt-1">
                    {formatRupiah(todayStats.totalRevenue)}
                  </p>
                  <p className="text-xs text-[#4F635B] mt-1">
                    Dari seluruh transaksi selesai
                  </p>
                </div>
              </div>

              <div className="bg-white border border-[#DCE5DF] rounded-2xl overflow-hidden">
                <div className="p-5 border-b border-[#EBF0EC]">
                  <h2 className="font-display text-base font-bold text-[#14221D]">
                    Ringkasan Per Layanan
                  </h2>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-[#FAFBF9] border-b border-[#EBF0EC] text-xs text-[#4F635B]">
                      <tr>
                        <th className="px-5 py-3 font-semibold">Kode</th>
                        <th className="px-5 py-3 font-semibold">Nama Layanan</th>
                        <th className="px-5 py-3 font-semibold text-right">Pendaftaran</th>
                        <th className="px-5 py-3 font-semibold text-right">Selesai</th>
                        <th className="px-5 py-3 font-semibold text-right">Pendapatan</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EBF0EC]">
                      {todayStats.byService.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="px-5 py-8 text-center text-[#4F635B]">
                            Belum ada data pendaftaran yang masuk.
                          </td>
                        </tr>
                      ) : (
                        todayStats.byService.map((row) => (
                          <tr key={row.serviceCode}>
                            <td className="px-5 py-3 font-mono font-semibold text-[#0E4D3A]">
                              {row.serviceCode}
                            </td>
                            <td className="px-5 py-3 font-medium text-[#14221D]">
                              {row.serviceName}
                            </td>
                            <td className="px-5 py-3 text-right tabular-nums">{row.total}</td>
                            <td className="px-5 py-3 text-right tabular-nums">{row.completed}</td>
                            <td className="px-5 py-3 text-right font-semibold tabular-nums">
                              {formatRupiah(row.revenue)}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* 2. MANAJEMEN ANTREAN & PEMANGGILAN */}
          {section === 'antrean' && (
            <div className="space-y-4">
              <div className="bg-white border border-[#DCE5DF] rounded-2xl p-4 flex flex-wrap items-center gap-3">
                <input
                  type="date"
                  value={queueDateFilter}
                  onChange={(e) => setQueueDateFilter(e.target.value)}
                  aria-label="Filter tanggal antrean"
                  className="px-3 py-2 text-xs border border-[#DCE5DF] rounded-xl"
                />
                <select
                  value={queueStatusFilter}
                  onChange={(e) => setQueueStatusFilter(e.target.value as 'ALL' | QueueStatus)}
                  aria-label="Filter status antrean"
                  className="px-3 py-2 text-xs border border-[#DCE5DF] rounded-xl bg-white"
                >
                  <option value="ALL">Semua Status</option>
                  <option value="Menunggu">Menunggu</option>
                  <option value="Dipanggil">Dipanggil</option>
                  <option value="Sedang Dilayani">Sedang Dilayani</option>
                  <option value="Selesai">Selesai</option>
                  <option value="Batal">Batal</option>
                  <option value="Tidak Hadir">Tidak Hadir</option>
                </select>
                <input
                  type="search"
                  placeholder="Cari no. antrean atau nama pasien..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="flex-1 min-w-[200px] px-3.5 py-2 text-xs border border-[#DCE5DF] rounded-xl"
                />
                <button
                  type="button"
                  onClick={() => setQueueDateFilter('')}
                  className="px-3 py-2 text-xs text-[#0E4D3A] font-medium hover:underline"
                >
                  Semua Tanggal
                </button>
              </div>

              <div className="bg-white border border-[#DCE5DF] rounded-2xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-[#FAFBF9] border-b border-[#EBF0EC] text-xs text-[#4F635B]">
                      <tr>
                        <th className="px-4 py-3 font-semibold">No. Antrean</th>
                        <th className="px-4 py-3 font-semibold">Pasien</th>
                        <th className="px-4 py-3 font-semibold">Layanan</th>
                        <th className="px-4 py-3 font-semibold">Jadwal</th>
                        <th className="px-4 py-3 font-semibold">Penugasan Petugas</th>
                        <th className="px-4 py-3 font-semibold">Status</th>
                        <th className="px-4 py-3 font-semibold text-right">Aksi Pemanggilan</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EBF0EC]">
                      {filteredQueues.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="px-4 py-10 text-center text-[#4F635B]">
                            Tidak ada antrean untuk filter terpilih.
                          </td>
                        </tr>
                      ) : (
                        filteredQueues.map((q) => (
                          <tr key={q.id} className="hover:bg-[#FAFBF9]">
                            <td className="px-4 py-3 font-mono font-bold text-[#0E4D3A] tabular-nums">
                              {q.queueNumber}
                            </td>
                            <td className="px-4 py-3 font-medium text-[#14221D]">
                              {q.patientName}
                            </td>
                            <td className="px-4 py-3 text-[#4F635B]">{q.serviceName}</td>
                            <td className="px-4 py-3 text-[#4F635B] tabular-nums">
                              {q.queueDate} · {q.timeSlot}
                            </td>
                            <td className="px-4 py-3">
                              <select
                                value={q.staffId || ''}
                                aria-label={`Tugaskan petugas untuk ${q.queueNumber}`}
                                onChange={async (e) => {
                                  const chosen = staff.find((s) => s.id === e.target.value);
                                  await updateQueueAndRegistrationStatus({
                                    queue: q,
                                    nextStatus: q.status,
                                    staffId: chosen?.id ?? '',
                                    staffName: chosen?.name ?? 'Ditentukan di Klinik',
                                  });
                                  showNotice(
                                    `Petugas ${chosen?.name ?? 'Klinik'} ditugaskan untuk ${q.queueNumber}.`
                                  );
                                }}
                                className="px-2.5 py-1.5 text-xs border border-[#DCE5DF] rounded-lg bg-white"
                              >
                                <option value="">Belum Ditentukan</option>
                                {staff.filter((s) => s.isActive).map((s) => (
                                  <option key={s.id} value={s.id}>
                                    {s.name}
                                  </option>
                                ))}
                              </select>
                            </td>
                            <td className="px-4 py-3">
                              <StatusBadge status={q.status} />
                            </td>
                            <td className="px-4 py-3 text-right">
                              <div className="inline-flex items-center gap-1.5">
                                {q.status === 'Menunggu' && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      updateQueueAndRegistrationStatus({
                                        queue: q,
                                        nextStatus: 'Dipanggil',
                                      })
                                    }
                                    className="px-2.5 py-1.5 bg-[#FDF6E7] text-[#946B17] text-xs font-semibold rounded-lg hover:bg-[#F8E9C2]"
                                  >
                                    Panggil
                                  </button>
                                )}
                                {(q.status === 'Menunggu' || q.status === 'Dipanggil') && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      updateQueueAndRegistrationStatus({
                                        queue: q,
                                        nextStatus: 'Sedang Dilayani',
                                      })
                                    }
                                    className="px-2.5 py-1.5 bg-[#E8F1F8] text-[#174E7A] text-xs font-semibold rounded-lg"
                                  >
                                    Layani
                                  </button>
                                )}
                                {(q.status === 'Dipanggil' || q.status === 'Sedang Dilayani') && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      updateQueueAndRegistrationStatus({
                                        queue: q,
                                        nextStatus: 'Selesai',
                                      })
                                    }
                                    className="px-2.5 py-1.5 bg-[#0E4D3A] text-white text-xs font-semibold rounded-lg"
                                  >
                                    Selesai
                                  </button>
                                )}
                                {(q.status === 'Menunggu' || q.status === 'Dipanggil') && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      updateQueueAndRegistrationStatus({
                                        queue: q,
                                        nextStatus: 'Tidak Hadir',
                                      })
                                    }
                                    className="px-2 py-1.5 border border-[#DCE5DF] text-[#4F635B] text-xs rounded-lg"
                                  >
                                    Tdk Hadir
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* 3. MANAJEMEN PENDAFTARAN */}
          {section === 'pendaftaran' && (
            <div className="bg-white border border-[#DCE5DF] rounded-2xl overflow-hidden">
              <div className="p-4 border-b border-[#EBF0EC] flex items-center justify-between gap-4">
                <h2 className="font-display text-base font-bold text-[#14221D]">
                  Seluruh Data Pendaftaran ({filteredRegistrations.length})
                </h2>
                <input
                  type="search"
                  placeholder="Cari nama pasien / nomor antrean..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="px-3.5 py-2 text-xs border border-[#DCE5DF] rounded-xl w-64"
                />
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-[#FAFBF9] border-b border-[#EBF0EC] text-xs text-[#4F635B]">
                    <tr>
                      <th className="px-4 py-3 font-semibold">No. Antrean</th>
                      <th className="px-4 py-3 font-semibold">Pasien</th>
                      <th className="px-4 py-3 font-semibold">Layanan</th>
                      <th className="px-4 py-3 font-semibold">Tanggal &amp; Jam</th>
                      <th className="px-4 py-3 font-semibold">Keluhan</th>
                      <th className="px-4 py-3 font-semibold text-right">Biaya</th>
                      <th className="px-4 py-3 font-semibold">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EBF0EC]">
                    {filteredRegistrations.map((r) => (
                      <tr key={r.id}>
                        <td className="px-4 py-3 font-mono font-semibold text-[#0E4D3A] tabular-nums">
                          {r.queueNumber}
                        </td>
                        <td className="px-4 py-3 font-medium text-[#14221D]">{r.patientName}</td>
                        <td className="px-4 py-3 text-[#4F635B]">{r.serviceName}</td>
                        <td className="px-4 py-3 text-[#4F635B] tabular-nums">
                          {r.registrationDate} · {r.timeSlot}
                        </td>
                        <td className="px-4 py-3 text-xs text-[#4F635B] max-w-xs truncate">
                          {r.complaint || '-'}
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums">
                          {formatRupiah(r.servicePrice)}
                        </td>
                        <td className="px-4 py-3">
                          <StatusBadge status={r.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 4. MANAJEMEN PASIEN */}
          {section === 'pasien' && (
            <div className="space-y-4">
              <div className="bg-white border border-[#DCE5DF] rounded-2xl overflow-hidden">
                <div className="p-4 border-b border-[#EBF0EC] flex items-center justify-between gap-4">
                  <h2 className="font-display text-base font-bold text-[#14221D]">
                    Daftar Pasien Terdaftar ({filteredPatients.length})
                  </h2>
                  <input
                    type="search"
                    placeholder="Cari nama, email, atau nomor HP..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="px-3.5 py-2 text-xs border border-[#DCE5DF] rounded-xl w-64"
                  />
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-[#FAFBF9] border-b border-[#EBF0EC] text-xs text-[#4F635B]">
                      <tr>
                        <th className="px-4 py-3 font-semibold">Nama Lengkap</th>
                        <th className="px-4 py-3 font-semibold">Email</th>
                        <th className="px-4 py-3 font-semibold">No. HP</th>
                        <th className="px-4 py-3 font-semibold">Jenis Kelamin</th>
                        <th className="px-4 py-3 font-semibold">Catatan Klinis</th>
                        <th className="px-4 py-3 font-semibold text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EBF0EC]">
                      {filteredPatients.map((p) => (
                        <tr key={p.uid}>
                          <td className="px-4 py-3 font-medium text-[#14221D]">{p.fullName}</td>
                          <td className="px-4 py-3 text-[#4F635B]">{p.email}</td>
                          <td className="px-4 py-3 tabular-nums">{p.phone || '-'}</td>
                          <td className="px-4 py-3">{p.gender}</td>
                          <td className="px-4 py-3 text-xs text-[#4F635B] max-w-xs truncate">
                            {p.medicalNotes || '-'}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <button
                              type="button"
                              onClick={() => setEditingPatient(p)}
                              className="text-xs font-semibold text-[#0E4D3A] hover:underline"
                            >
                              Edit Data
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {editingPatient && (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    await updatePatientRecordByAdmin(editingPatient.uid, {
                      fullName: editingPatient.fullName,
                      phone: editingPatient.phone,
                      gender: editingPatient.gender,
                      address: editingPatient.address,
                      medicalNotes: editingPatient.medicalNotes,
                    });
                    setEditingPatient(null);
                    showNotice('Data pasien berhasil diperbarui.');
                  }}
                  className="bg-white border border-[#DCE5DF] rounded-2xl p-6 space-y-4"
                >
                  <h3 className="font-display text-base font-bold text-[#14221D]">
                    Edit Data Pasien: {editingPatient.fullName}
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <input
                      type="text"
                      value={editingPatient.fullName}
                      onChange={(e) =>
                        setEditingPatient({ ...editingPatient, fullName: e.target.value })
                      }
                      placeholder="Nama Lengkap"
                      className="px-3 py-2 text-sm border border-[#DCE5DF] rounded-xl"
                    />
                    <input
                      type="text"
                      value={editingPatient.phone}
                      onChange={(e) =>
                        setEditingPatient({ ...editingPatient, phone: e.target.value })
                      }
                      placeholder="No. HP"
                      className="px-3 py-2 text-sm border border-[#DCE5DF] rounded-xl"
                    />
                    <input
                      type="text"
                      value={editingPatient.medicalNotes || ''}
                      onChange={(e) =>
                        setEditingPatient({ ...editingPatient, medicalNotes: e.target.value })
                      }
                      placeholder="Catatan Medis"
                      className="px-3 py-2 text-sm border border-[#DCE5DF] rounded-xl"
                    />
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="submit"
                      className="px-4 py-2 bg-[#0E4D3A] text-white text-xs font-semibold rounded-xl"
                    >
                      Simpan Perubahan
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingPatient(null)}
                      className="px-4 py-2 border border-[#DCE5DF] text-xs rounded-xl"
                    >
                      Batal
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}

          {/* 5. MANAJEMEN LAYANAN & HARGA */}
          {section === 'layanan' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base font-bold text-[#14221D]">
                  Daftar Layanan &amp; Tarif Klinik
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    setIsNewService(true);
                    setEditingService({
                      id: `svc-${Date.now()}`,
                      code: 'BK',
                      name: '',
                      description: '',
                      durationMinutes: 30,
                      price: 60000,
                      dailyQuota: 20,
                      isActive: true,
                    });
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#0E4D3A] text-white text-xs font-semibold rounded-xl"
                >
                  <Plus className="w-4 h-4" />
                  Tambah Layanan
                </button>
              </div>

              <div className="bg-white border border-[#DCE5DF] rounded-2xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-[#FAFBF9] border-b border-[#EBF0EC] text-xs text-[#4F635B]">
                      <tr>
                        <th className="px-4 py-3 font-semibold">Kode</th>
                        <th className="px-4 py-3 font-semibold">Nama Layanan</th>
                        <th className="px-4 py-3 font-semibold text-right">Durasi</th>
                        <th className="px-4 py-3 font-semibold text-right">Harga</th>
                        <th className="px-4 py-3 font-semibold text-right">Kuota/Hari</th>
                        <th className="px-4 py-3 font-semibold">Status</th>
                        <th className="px-4 py-3 font-semibold text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EBF0EC]">
                      {services.map((svc) => (
                        <tr key={svc.id}>
                          <td className="px-4 py-3 font-mono font-bold text-[#0E4D3A]">
                            {svc.code}
                          </td>
                          <td className="px-4 py-3 font-medium text-[#14221D]">{svc.name}</td>
                          <td className="px-4 py-3 text-right tabular-nums">
                            {svc.durationMinutes} mnt
                          </td>
                          <td className="px-4 py-3 text-right font-semibold tabular-nums">
                            {formatRupiah(svc.price)}
                          </td>
                          <td className="px-4 py-3 text-right tabular-nums">{svc.dailyQuota}</td>
                          <td className="px-4 py-3 text-xs">
                            {svc.isActive ? 'Aktif' : 'Nonaktif'}
                          </td>
                          <td className="px-4 py-3 text-right space-x-3">
                            <button
                              type="button"
                              onClick={() => {
                                setIsNewService(false);
                                setEditingService(svc);
                              }}
                              className="text-xs font-semibold text-[#0E4D3A] hover:underline"
                            >
                              Ubah
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                await deleteService(svc.id);
                                showNotice(`Layanan ${svc.name} dihapus.`);
                              }}
                              aria-label={`Hapus ${svc.name}`}
                              className="text-xs text-[#A22828] hover:underline"
                            >
                              Hapus
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {editingService && (
                <form
                  onSubmit={handleSaveServiceForm}
                  className="bg-white border border-[#DCE5DF] rounded-2xl p-6 space-y-4"
                >
                  <h3 className="font-display text-base font-bold text-[#14221D]">
                    {isNewService ? 'Tambah Layanan Baru' : `Edit Layanan: ${editingService.name}`}
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                    <div>
                      <label className="block text-xs font-medium mb-1">Kode Antrean</label>
                      <select
                        value={editingService.code}
                        onChange={(e) =>
                          setEditingService({
                            ...editingService,
                            code: e.target.value as ServiceCode,
                          })
                        }
                        className="w-full px-3 py-2 text-sm border border-[#DCE5DF] rounded-xl bg-white"
                      >
                        <option value="BK">BK</option>
                        <option value="BRC">BRC</option>
                        <option value="BKTC">BKTC</option>
                        <option value="KU">KU</option>
                      </select>
                    </div>
                    <div className="sm:col-span-3">
                      <label className="block text-xs font-medium mb-1">Nama Layanan</label>
                      <input
                        type="text"
                        required
                        value={editingService.name}
                        onChange={(e) =>
                          setEditingService({ ...editingService, name: e.target.value })
                        }
                        className="w-full px-3 py-2 text-sm border border-[#DCE5DF] rounded-xl"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-medium mb-1">Harga (Rp)</label>
                      <input
                        type="number"
                        min={0}
                        required
                        value={editingService.price}
                        onChange={(e) =>
                          setEditingService({
                            ...editingService,
                            price: Number(e.target.value),
                          })
                        }
                        className="w-full px-3 py-2 text-sm border border-[#DCE5DF] rounded-xl"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium mb-1">Durasi (Menit)</label>
                      <input
                        type="number"
                        min={10}
                        required
                        value={editingService.durationMinutes}
                        onChange={(e) =>
                          setEditingService({
                            ...editingService,
                            durationMinutes: Number(e.target.value),
                          })
                        }
                        className="w-full px-3 py-2 text-sm border border-[#DCE5DF] rounded-xl"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium mb-1">Kuota Harian</label>
                      <input
                        type="number"
                        min={1}
                        required
                        value={editingService.dailyQuota}
                        onChange={(e) =>
                          setEditingService({
                            ...editingService,
                            dailyQuota: Number(e.target.value),
                          })
                        }
                        className="w-full px-3 py-2 text-sm border border-[#DCE5DF] rounded-xl"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">Deskripsi Layanan</label>
                    <textarea
                      rows={2}
                      value={editingService.description}
                      onChange={(e) =>
                        setEditingService({ ...editingService, description: e.target.value })
                      }
                      className="w-full px-3 py-2 text-sm border border-[#DCE5DF] rounded-xl"
                    />
                  </div>
                  <label className="inline-flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={editingService.isActive}
                      onChange={(e) =>
                        setEditingService({ ...editingService, isActive: e.target.checked })
                      }
                    />
                    Layanan aktif untuk pendaftaran online
                  </label>
                  <div className="flex gap-2">
                    <button
                      type="submit"
                      className="px-4 py-2 bg-[#0E4D3A] text-white text-xs font-semibold rounded-xl"
                    >
                      Simpan Layanan
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingService(null)}
                      className="px-4 py-2 border border-[#DCE5DF] text-xs rounded-xl"
                    >
                      Batal
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}

          {/* 6. MANAJEMEN PETUGAS & JADWAL */}
          {section === 'petugas' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-6 space-y-4">
                <div className="bg-white border border-[#DCE5DF] rounded-2xl p-5">
                  <h2 className="font-display text-base font-bold text-[#14221D] mb-4">
                    Daftar Petugas &amp; Terapis ({staff.length})
                  </h2>
                  <div className="divide-y divide-[#EBF0EC]">
                    {staff.map((m) => (
                      <div key={m.id} className="py-3 flex items-center justify-between gap-3">
                        <div>
                          <p className="text-sm font-semibold text-[#14221D]">{m.name}</p>
                          <p className="text-xs text-[#4F635B]">{m.specialty}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              saveStaffMember({ ...m, isActive: !m.isActive }, false)
                            }
                            className="px-2.5 py-1 text-xs border border-[#DCE5DF] rounded-lg"
                          >
                            {m.isActive ? 'Aktif' : 'Nonaktif'}
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteStaffMember(m.id)}
                            aria-label={`Hapus petugas ${m.name}`}
                            className="p-1.5 text-[#A22828] hover:bg-[#FCEEEE] rounded-lg"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <form
                  onSubmit={handleAddStaff}
                  className="bg-white border border-[#DCE5DF] rounded-2xl p-5 space-y-3"
                >
                  <h3 className="font-display text-sm font-bold text-[#14221D]">
                    Tambah Petugas Baru
                  </h3>
                  <input
                    type="text"
                    required
                    placeholder="Nama petugas"
                    value={newStaffName}
                    onChange={(e) => setNewStaffName(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-[#DCE5DF] rounded-xl"
                  />
                  <input
                    type="text"
                    required
                    placeholder="Spesialisasi (cth: Terapis Bekam Utama)"
                    value={newStaffSpecialty}
                    onChange={(e) => setNewStaffSpecialty(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-[#DCE5DF] rounded-xl"
                  />
                  <input
                    type="tel"
                    placeholder="Nomor HP"
                    value={newStaffPhone}
                    onChange={(e) => setNewStaffPhone(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-[#DCE5DF] rounded-xl"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 bg-[#0E4D3A] text-white text-xs font-semibold rounded-xl"
                  >
                    Simpan Petugas
                  </button>
                </form>
              </div>

              <div className="lg:col-span-6 space-y-4">
                <form
                  onSubmit={handleAddSchedule}
                  className="bg-white border border-[#DCE5DF] rounded-2xl p-5 space-y-3"
                >
                  <h2 className="font-display text-base font-bold text-[#14221D] flex items-center gap-2">
                    <CalendarClock className="w-4 h-4 text-[#0E4D3A]" />
                    Atur Jadwal Praktik Petugas
                  </h2>
                  <div className="grid grid-cols-2 gap-3">
                    <select
                      value={schedStaffId}
                      onChange={(e) => setSchedStaffId(e.target.value)}
                      className="px-3 py-2 text-sm border border-[#DCE5DF] rounded-xl bg-white"
                    >
                      {staff.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                    <select
                      value={schedDay}
                      onChange={(e) => setSchedDay(e.target.value as DayOfWeek)}
                      className="px-3 py-2 text-sm border border-[#DCE5DF] rounded-xl bg-white"
                    >
                      {ALL_DAYS.map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                    <input
                      type="time"
                      value={schedStart}
                      onChange={(e) => setSchedStart(e.target.value)}
                      className="px-3 py-2 text-sm border border-[#DCE5DF] rounded-xl"
                    />
                    <input
                      type="time"
                      value={schedEnd}
                      onChange={(e) => setSchedEnd(e.target.value)}
                      className="px-3 py-2 text-sm border border-[#DCE5DF] rounded-xl"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-[#0E4D3A] text-white text-xs font-semibold rounded-xl"
                  >
                    Simpan Jadwal Petugas
                  </button>
                </form>

                <div className="bg-white border border-[#DCE5DF] rounded-2xl p-5 max-h-96 overflow-y-auto divide-y divide-[#EBF0EC]">
                  {schedules.map((sc) => (
                    <div key={sc.id} className="py-2.5 flex items-center justify-between text-xs">
                      <div>
                        <span className="font-semibold text-[#14221D]">{sc.staffName}</span>
                        <span className="text-[#4F635B] ml-2 tabular-nums">
                          {sc.dayOfWeek} · {sc.startTime}–{sc.endTime}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => deleteStaffSchedule(sc.id)}
                        className="text-[#A22828] hover:underline"
                      >
                        Hapus
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* 7. PENGATURAN JADWAL OPERASIONAL & KUOTA */}
          {section === 'pengaturan' && (
            <form
              onSubmit={handleSaveClinicSettings}
              className="max-w-2xl bg-white border border-[#DCE5DF] rounded-2xl p-6 space-y-4"
            >
              <h2 className="font-display text-lg font-bold text-[#14221D]">
                Pengaturan Operasional &amp; Kuota Klinik
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium mb-1">Nama Klinik</label>
                  <input
                    type="text"
                    required
                    value={draftSettings.clinicName}
                    onChange={(e) =>
                      setDraftSettings({ ...draftSettings, clinicName: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm border border-[#DCE5DF] rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Nomor Telepon</label>
                  <input
                    type="text"
                    required
                    value={draftSettings.phone}
                    onChange={(e) =>
                      setDraftSettings({ ...draftSettings, phone: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm border border-[#DCE5DF] rounded-xl"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium mb-1">Alamat Klinik</label>
                <input
                  type="text"
                  required
                  value={draftSettings.address}
                  onChange={(e) =>
                    setDraftSettings({ ...draftSettings, address: e.target.value })
                  }
                  className="w-full px-3 py-2 text-sm border border-[#DCE5DF] rounded-xl"
                />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1">Jam Buka</label>
                  <input
                    type="time"
                    value={draftSettings.openTime}
                    onChange={(e) =>
                      setDraftSettings({ ...draftSettings, openTime: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm border border-[#DCE5DF] rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Jam Tutup</label>
                  <input
                    type="time"
                    value={draftSettings.closeTime}
                    onChange={(e) =>
                      setDraftSettings({ ...draftSettings, closeTime: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm border border-[#DCE5DF] rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Durasi Slot (mnt)</label>
                  <input
                    type="number"
                    min={15}
                    max={180}
                    value={draftSettings.slotDurationMinutes}
                    onChange={(e) =>
                      setDraftSettings({
                        ...draftSettings,
                        slotDurationMinutes: Number(e.target.value),
                      })
                    }
                    className="w-full px-3 py-2 text-sm border border-[#DCE5DF] rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Kuota Harian Maks</label>
                  <input
                    type="number"
                    min={1}
                    max={500}
                    value={draftSettings.maxDailyQuota}
                    onChange={(e) =>
                      setDraftSettings({
                        ...draftSettings,
                        maxDailyQuota: Number(e.target.value),
                      })
                    }
                    className="w-full px-3 py-2 text-sm border border-[#DCE5DF] rounded-xl"
                  />
                </div>
              </div>

              <div>
                <p className="text-xs font-medium mb-2">Hari Operasional Klinik</p>
                <div className="flex flex-wrap gap-2">
                  {ALL_DAYS.map((day) => {
                    const checked = draftSettings.openDays.includes(day);
                    return (
                      <button
                        key={day}
                        type="button"
                        onClick={() => {
                          const next = checked
                            ? draftSettings.openDays.filter((d) => d !== day)
                            : [...draftSettings.openDays, day];
                          if (next.length > 0) {
                            setDraftSettings({ ...draftSettings, openDays: next });
                          }
                        }}
                        className={`px-3 py-1.5 text-xs font-medium rounded-lg border ${
                          checked
                            ? 'bg-[#0E4D3A] text-white border-[#0E4D3A]'
                            : 'bg-white text-[#4F635B] border-[#DCE5DF]'
                        }`}
                      >
                        {day}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium mb-1">Pengumuman Pasien</label>
                <textarea
                  rows={2}
                  value={draftSettings.announcements || ''}
                  onChange={(e) =>
                    setDraftSettings({ ...draftSettings, announcements: e.target.value })
                  }
                  className="w-full px-3 py-2 text-sm border border-[#DCE5DF] rounded-xl"
                />
              </div>

              <button
                type="submit"
                className="px-5 py-2.5 bg-[#0E4D3A] text-white text-sm font-semibold rounded-xl hover:bg-[#093829]"
              >
                Simpan Pengaturan Klinik
              </button>
            </form>
          )}

          {/* 8. LAPORAN PELAYANAN & EKSPOR PDF / CSV */}
          {section === 'laporan' && (
            <div className="space-y-6">
              <div className="bg-white border border-[#DCE5DF] rounded-2xl p-5 flex flex-wrap items-end justify-between gap-4">
                <div className="flex flex-wrap items-end gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#4F635B] mb-1">
                      Dari Tanggal
                    </label>
                    <input
                      type="date"
                      value={reportStartDate}
                      onChange={(e) => setReportStartDate(e.target.value)}
                      className="px-3 py-2 text-xs border border-[#DCE5DF] rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#4F635B] mb-1">
                      Sampai Tanggal
                    </label>
                    <input
                      type="date"
                      value={reportEndDate}
                      onChange={(e) => setReportEndDate(e.target.value)}
                      className="px-3 py-2 text-xs border border-[#DCE5DF] rounded-xl"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleSaveReportArchive}
                    className="px-3.5 py-2 border border-[#DCE5DF] text-xs font-semibold text-[#14221D] rounded-xl hover:bg-[#EDF5F1]"
                  >
                    Simpan Arsip Laporan
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      exportRegistrationsToCSV(
                        reportRegistrations,
                        `laporan-${reportStartDate}-${reportEndDate}`
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#0E4D3A] text-[#0E4D3A] text-xs font-semibold rounded-xl hover:bg-[#EDF5F1]"
                  >
                    <FileSpreadsheet className="w-4 h-4" />
                    Ekspor CSV
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      exportServiceReportToPDF(
                        reportRegistrations,
                        {
                          periodLabel: `${reportStartDate} s.d ${reportEndDate}`,
                          totalRegistrations: reportStats.totalRegistrations,
                          completedCount: reportStats.completedCount,
                          cancelledCount: reportStats.cancelledCount,
                          noShowCount: reportStats.noShowCount,
                          totalRevenue: reportStats.totalRevenue,
                        },
                        reports
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#0E4D3A] text-white text-xs font-semibold rounded-xl hover:bg-[#093829]"
                  >
                    <Download className="w-4 h-4" />
                    Ekspor PDF
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
                <div className="bg-white border border-[#DCE5DF] rounded-2xl p-4">
                  <p className="text-xs text-[#4F635B]">Total</p>
                  <p className="font-display text-xl font-bold tabular-nums mt-1">
                    {reportStats.totalRegistrations}
                  </p>
                </div>
                <div className="bg-white border border-[#DCE5DF] rounded-2xl p-4">
                  <p className="text-xs text-[#4F635B]">Selesai</p>
                  <p className="font-display text-xl font-bold text-[#146C3B] tabular-nums mt-1">
                    {reportStats.completedCount}
                  </p>
                </div>
                <div className="bg-white border border-[#DCE5DF] rounded-2xl p-4">
                  <p className="text-xs text-[#4F635B]">Batal</p>
                  <p className="font-display text-xl font-bold text-[#A22828] tabular-nums mt-1">
                    {reportStats.cancelledCount}
                  </p>
                </div>
                <div className="bg-white border border-[#DCE5DF] rounded-2xl p-4">
                  <p className="text-xs text-[#4F635B]">Tidak Hadir</p>
                  <p className="font-display text-xl font-bold tabular-nums mt-1">
                    {reportStats.noShowCount}
                  </p>
                </div>
                <div className="bg-white border border-[#DCE5DF] rounded-2xl p-4 col-span-2 sm:col-span-1">
                  <p className="text-xs text-[#4F635B]">Pendapatan</p>
                  <p className="font-display text-lg font-bold text-[#0E4D3A] tabular-nums mt-1">
                    {formatRupiah(reportStats.totalRevenue)}
                  </p>
                </div>
              </div>

              <div className="bg-white border border-[#DCE5DF] rounded-2xl overflow-hidden">
                <div className="p-4 border-b border-[#EBF0EC]">
                  <h3 className="font-display text-sm font-bold text-[#14221D]">
                    Arsip Laporan Tersimpan ({reports.length})
                  </h3>
                </div>
                <div className="divide-y divide-[#EBF0EC]">
                  {reports.length === 0 ? (
                    <p className="p-6 text-center text-xs text-[#4F635B]">
                      Belum ada arsip laporan yang disimpan.
                    </p>
                  ) : (
                    reports.map((rep) => (
                      <div key={rep.id} className="p-4 flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div>
                          <p className="font-semibold text-[#14221D]">
                            Periode: {rep.periodLabel}
                          </p>
                          <p className="text-[#4F635B] tabular-nums">
                            Total {rep.totalRegistrations} · Selesai {rep.completedCount} · Pendapatan{' '}
                            {formatRupiah(rep.totalRevenue)}
                          </p>
                        </div>
                        <span className="font-mono text-[#4F635B] tabular-nums">
                          {rep.reportDate}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
