import React, { useEffect, useMemo, useState } from 'react';
import {
  Bell,
  CalendarPlus,
  FileText,
  History,
  ListOrdered,
  UserCircle,
} from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { DigitalTicketModal } from '../components/DigitalTicketModal';
import { StatusBadge } from '../components/StatusBadge';
import { useAuth } from '../contexts/AuthContext';
import { initMessagingIfSupported } from '../lib/firebase';
import {
  cancelPatientQueue,
  createPatientRegistrationTransaction,
  markNotificationRead,
  subscribePatientNotifications,
  subscribePatientQueues,
  subscribePatientRegistrations,
  updatePatientProfile,
} from '../services/clinicRepository';
import type {
  AppNotification,
  ClinicService,
  ClinicSettings,
  QueueStatus,
  QueueTicket,
  RegistrationRecord,
  StaffMember,
  StaffSchedule,
} from '../types/clinic';
import {
  canPatientCancelQueue,
  formatRupiah,
  generateTimeSlots,
  getIndonesianDayName,
  getTodayDateISO,
  validateRegistrationInput,
} from '../utils/queueLogic';

type PatientTab = 'antrean' | 'daftar' | 'riwayat' | 'notifikasi' | 'profil';

interface PatientPortalPageProps {
  initialTab?: PatientTab;
  services: ClinicService[];
  staff: StaffMember[];
  schedules: StaffSchedule[];
  settings: ClinicSettings;
}

export function PatientPortalPage({
  initialTab = 'antrean',
  services,
  staff,
  schedules,
  settings,
}: PatientPortalPageProps) {
  const { firebaseUser, patientProfile, refreshProfile } = useAuth();
  const [searchParams] = useSearchParams();
  const [activeTab, setActiveTab] = useState<PatientTab>(initialTab);

  const [queues, setQueues] = useState<QueueTicket[]>([]);
  const [registrations, setRegistrations] = useState<RegistrationRecord[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [selectedTicket, setSelectedTicket] = useState<RegistrationRecord | null>(null);

  // Booking form state
  const activeServices = useMemo(() => services.filter((s) => s.isActive), [services]);
  const [selectedServiceId, setSelectedServiceId] = useState<string>(
    searchParams.get('service') || activeServices[0]?.id || ''
  );
  const [visitDate, setVisitDate] = useState<string>(getTodayDateISO());
  const availableSlots = useMemo(
    () =>
      generateTimeSlots(
        settings.openTime,
        settings.closeTime,
        settings.slotDurationMinutes
      ),
    [settings.openTime, settings.closeTime, settings.slotDurationMinutes]
  );
  const [timeSlot, setTimeSlot] = useState<string>(availableSlots[0] || '08:00');
  const [selectedStaffId, setSelectedStaffId] = useState<string>('');
  const [complaint, setComplaint] = useState<string>('');
  const [bookingLoading, setBookingLoading] = useState(false);
  const [bookingError, setBookingError] = useState('');
  const [bookingSuccess, setBookingSuccess] = useState('');

  // History filter
  const [historyFilter, setHistoryFilter] = useState<'ALL' | QueueStatus>('ALL');

  // Profile form state
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [gender, setGender] = useState<'Laki-laki' | 'Perempuan' | 'Belum ditentukan'>(
    'Belum ditentukan'
  );
  const [birthDate, setBirthDate] = useState('');
  const [address, setAddress] = useState('');
  const [medicalNotes, setMedicalNotes] = useState('');
  const [fcmEnabled, setFcmEnabled] = useState(false);
  const [fcmSupported, setFcmSupported] = useState(false);
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileMessage, setProfileMessage] = useState('');

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    const querySvc = searchParams.get('service');
    if (querySvc) {
      setSelectedServiceId(querySvc);
      setActiveTab('daftar');
    } else if (!selectedServiceId && activeServices[0]?.id) {
      setSelectedServiceId(activeServices[0].id);
    }
  }, [searchParams, activeServices, selectedServiceId]);

  useEffect(() => {
    if (availableSlots.length > 0 && !availableSlots.includes(timeSlot)) {
      setTimeSlot(availableSlots[0]);
    }
  }, [availableSlots, timeSlot]);

  useEffect(() => {
    if (patientProfile) {
      setFullName(patientProfile.fullName);
      setPhone(patientProfile.phone);
      setGender(patientProfile.gender);
      setBirthDate(patientProfile.birthDate || '');
      setAddress(patientProfile.address || '');
      setMedicalNotes(patientProfile.medicalNotes || '');
      setFcmEnabled(Boolean(patientProfile.fcmEnabled));
    }
  }, [patientProfile]);

  useEffect(() => {
    void initMessagingIfSupported().then((m) => setFcmSupported(Boolean(m)));
  }, []);

  useEffect(() => {
    const uid = firebaseUser?.uid;
    if (!uid) return;
    const unsubQueues = subscribePatientQueues(uid, setQueues);
    const unsubRegs = subscribePatientRegistrations(uid, setRegistrations);
    const unsubNotifs = subscribePatientNotifications(uid, setNotifications);
    return () => {
      unsubQueues();
      unsubRegs();
      unsubNotifs();
    };
  }, [firebaseUser?.uid]);

  if (!firebaseUser) {
    return (
      <main className="max-w-lg mx-auto px-4 py-16">
        <div className="bg-white border border-[#DCE5DF] rounded-2xl p-8 text-center">
          <h1 className="font-display text-2xl font-bold text-[#14221D]">
            Silakan Masuk Terlebih Dahulu
          </h1>
          <p className="mt-2 text-sm text-[#4F635B] leading-relaxed">
            Untuk mendaftar layanan klinik, mendapatkan nomor antrean otomatis, dan memantau antrean Anda secara real-time, silakan masuk atau buat akun pasien.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              to="/login"
              className="px-5 py-2.5 bg-[#0E4D3A] text-white text-sm font-semibold rounded-xl hover:bg-[#093829]"
            >
              Masuk Akun Pasien
            </Link>
            <Link
              to="/register"
              className="px-5 py-2.5 border border-[#DCE5DF] text-[#14221D] text-sm font-medium rounded-xl hover:bg-[#FAFBF9]"
            >
              Daftar Akun Baru
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const selectedService = activeServices.find((s) => s.id === selectedServiceId);
  const selectedDayName = getIndonesianDayName(visitDate);
  const isClinicOpenOnDay = settings.openDays.includes(selectedDayName);

  const availableStaffForDay = staff.filter((member) => {
    if (!member.isActive) return false;
    const daySchedule = schedules.find(
      (sc) => sc.staffId === member.id && sc.dayOfWeek === selectedDayName
    );
    return daySchedule ? daySchedule.isAvailable : true;
  });

  const activeQueues = queues.filter(
    (q) => q.status === 'Menunggu' || q.status === 'Dipanggil' || q.status === 'Sedang Dilayani'
  );
  const calledQueues = activeQueues.filter((q) => q.status === 'Dipanggil');
  const unreadNotifs = notifications.filter((n) => !n.isRead).length;

  const filteredHistory =
    historyFilter === 'ALL'
      ? registrations
      : registrations.filter((r) => r.status === historyFilter);

  const handleBookingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBookingError('');
    setBookingSuccess('');

    if (!isClinicOpenOnDay) {
      setBookingError(`Klinik tutup pada hari ${selectedDayName}. Silakan pilih hari operasional.`);
      return;
    }

    const currentDayBooked = registrations.filter(
      (r) =>
        r.serviceId === selectedServiceId &&
        r.registrationDate === visitDate &&
        r.status !== 'Batal'
    ).length;

    const validation = validateRegistrationInput({
      patientName: patientProfile?.fullName || firebaseUser.displayName || 'Pasien',
      service: selectedService,
      registrationDate: visitDate,
      timeSlot,
      todayDate: getTodayDateISO(),
      currentDayBookedCount: currentDayBooked,
      maxDailyQuota: settings.maxDailyQuota,
    });

    if (!validation.valid || !selectedService) {
      setBookingError(validation.error || 'Data pendaftaran belum lengkap.');
      return;
    }

    setBookingLoading(true);
    try {
      const chosenStaff =
        availableStaffForDay.find((s) => s.id === selectedStaffId) || null;
      const { registration } = await createPatientRegistrationTransaction({
        patientId: firebaseUser.uid,
        patientName:
          patientProfile?.fullName || firebaseUser.displayName || 'Pasien Klinik',
        service: selectedService,
        staff: chosenStaff,
        registrationDate: visitDate,
        timeSlot,
        complaint,
      });

      setBookingSuccess(
        `Pendaftaran berhasil! Nomor antrean Anda: ${registration.queueNumber}`
      );
      setComplaint('');
      setSelectedTicket(registration);
      setActiveTab('antrean');
    } catch (err) {
      setBookingError(err instanceof Error ? err.message : 'Gagal membuat pendaftaran.');
    } finally {
      setBookingLoading(false);
    }
  };

  const handleCancelQueue = async (queue: QueueTicket) => {
    if (!canPatientCancelQueue(queue.status)) return;
    await cancelPatientQueue(queue.id, queue.registrationId);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileMessage('');
    if (fullName.trim().length < 2) {
      setProfileMessage('Nama lengkap minimal 2 karakter.');
      return;
    }
    setProfileSaving(true);
    try {
      await updatePatientProfile(firebaseUser.uid, {
        fullName,
        phone,
        gender,
        birthDate,
        address,
        medicalNotes,
        fcmEnabled,
      });
      await refreshProfile();
      setProfileMessage('Profil pasien berhasil diperbarui.');
    } catch (err) {
      setProfileMessage(err instanceof Error ? err.message : 'Gagal memperbarui profil.');
    } finally {
      setProfileSaving(false);
    }
  };

  const handleEnableBrowserNotif = async () => {
    if (!('Notification' in window)) return;
    const permission = await Notification.requestPermission();
    setFcmEnabled(permission === 'granted');
  };

  const tabClass = (tab: PatientTab) =>
    `inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-medium rounded-xl whitespace-nowrap shrink-0 transition-colors ${
      activeTab === tab
        ? 'bg-[#0E4D3A] text-white'
        : 'bg-white border border-[#DCE5DF] text-[#4F635B] hover:text-[#14221D]'
    }`;

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 pb-24 md:pb-12">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#14221D]">
            Portal Pasien — {patientProfile?.fullName || firebaseUser.displayName || 'Pasien'}
          </h1>
          <p className="text-sm text-[#4F635B] mt-1">
            Kelola pendaftaran layanan, pantau status antrean real-time, dan lihat bukti digital Anda.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setActiveTab('daftar')}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[#0E4D3A] text-white text-sm font-semibold rounded-xl hover:bg-[#093829] whitespace-nowrap shrink-0"
        >
          <CalendarPlus className="w-4 h-4" aria-hidden="true" />
          Daftar Layanan Baru
        </button>
      </div>

      {/* Live Queue Call Banner */}
      {calledQueues.length > 0 && (
        <div
          role="status"
          className="mb-6 bg-[#FDF6E7] border border-[#EED9A7] rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div>
            <p className="text-xs font-semibold text-[#946B17]">
              Panggilan Antrean Aktif
            </p>
            <p className="text-sm sm:text-base font-bold text-[#14221D] mt-0.5">
              Nomor antrean <span className="font-mono">{calledQueues[0].queueNumber}</span> ({calledQueues[0].serviceName}) sedang dipanggil. Silakan menuju ruang pelayanan.
            </p>
          </div>
          <span className="font-mono text-xl font-bold text-[#946B17] tabular-nums">
            {calledQueues[0].queueNumber}
          </span>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 mb-6" role="tablist">
        <button type="button" role="tab" aria-selected={activeTab === 'antrean'} onClick={() => setActiveTab('antrean')} className={tabClass('antrean')}>
          <ListOrdered className="w-4 h-4" aria-hidden="true" />
          Antrean Saya ({activeQueues.length})
        </button>
        <button type="button" role="tab" aria-selected={activeTab === 'daftar'} onClick={() => setActiveTab('daftar')} className={tabClass('daftar')}>
          <CalendarPlus className="w-4 h-4" aria-hidden="true" />
          Pendaftaran Online
        </button>
        <button type="button" role="tab" aria-selected={activeTab === 'riwayat'} onClick={() => setActiveTab('riwayat')} className={tabClass('riwayat')}>
          <History className="w-4 h-4" aria-hidden="true" />
          Riwayat ({registrations.length})
        </button>
        <button type="button" role="tab" aria-selected={activeTab === 'notifikasi'} onClick={() => setActiveTab('notifikasi')} className={tabClass('notifikasi')}>
          <Bell className="w-4 h-4" aria-hidden="true" />
          Notifikasi {unreadNotifs > 0 ? `(${unreadNotifs})` : ''}
        </button>
        <button type="button" role="tab" aria-selected={activeTab === 'profil'} onClick={() => setActiveTab('profil')} className={tabClass('profil')}>
          <UserCircle className="w-4 h-4" aria-hidden="true" />
          Profil Pasien
        </button>
      </div>

      {/* TAB 1: ANTREAN SAYA */}
      {activeTab === 'antrean' && (
        <section className="space-y-4">
          {bookingSuccess && (
            <div role="status" className="p-4 rounded-xl bg-[#E7F5EC] border border-[#BFE3CC] text-sm text-[#146C3B]">
              {bookingSuccess}
            </div>
          )}

          {activeQueues.length === 0 ? (
            <div className="bg-white border border-[#DCE5DF] rounded-2xl p-10 text-center">
              <h2 className="font-display text-lg font-bold text-[#14221D]">
                Belum Ada Antrean Aktif
              </h2>
              <p className="mt-2 text-sm text-[#4F635B] max-w-md mx-auto">
                Anda belum memiliki jadwal antrean yang sedang menunggu atau berjalan saat ini.
              </p>
              <button
                type="button"
                onClick={() => setActiveTab('daftar')}
                className="mt-5 px-5 py-2.5 bg-[#0E4D3A] text-white text-sm font-semibold rounded-xl hover:bg-[#093829]"
              >
                Buat Pendaftaran Layanan
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {activeQueues.map((queue) => {
                const matchingReg = registrations.find((r) => r.id === queue.registrationId);
                return (
                  <article
                    key={queue.id}
                    className="bg-white border border-[#DCE5DF] rounded-2xl p-6 flex flex-col justify-between gap-5"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <p className="text-xs text-[#4F635B]">Nomor Antrean Digital</p>
                        <p className="font-mono text-3xl font-bold text-[#0E4D3A] tabular-nums mt-0.5">
                          {queue.queueNumber}
                        </p>
                      </div>
                      <StatusBadge status={queue.status} />
                    </div>

                    <dl className="grid grid-cols-2 gap-3 text-sm pt-4 border-t border-[#EBF0EC]">
                      <div>
                        <dt className="text-xs text-[#4F635B]">Layanan</dt>
                        <dd className="font-semibold text-[#14221D] mt-0.5">{queue.serviceName}</dd>
                      </div>
                      <div>
                        <dt className="text-xs text-[#4F635B]">Tanggal &amp; Jam</dt>
                        <dd className="font-medium text-[#14221D] tabular-nums mt-0.5">
                          {queue.queueDate} · {queue.timeSlot}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs text-[#4F635B]">Terapis</dt>
                        <dd className="font-medium text-[#14221D] mt-0.5">
                          {queue.staffName || 'Ditentukan di Klinik'}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs text-[#4F635B]">Urutan Harian</dt>
                        <dd className="font-mono font-medium text-[#14221D] tabular-nums mt-0.5">
                          #{queue.queueSequence}
                        </dd>
                      </div>
                    </dl>

                    <div className="flex flex-wrap items-center gap-3 pt-2">
                      {matchingReg && (
                        <button
                          type="button"
                          onClick={() => setSelectedTicket(matchingReg)}
                          className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#EDF5F1] text-[#0E4D3A] text-xs font-semibold rounded-xl hover:bg-[#D6EAE0]"
                        >
                          <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                          Bukti Digital
                        </button>
                      )}
                      {canPatientCancelQueue(queue.status) && (
                        <button
                          type="button"
                          onClick={() => handleCancelQueue(queue)}
                          className="px-4 py-2 border border-[#F2CACA] text-[#A22828] text-xs font-medium rounded-xl hover:bg-[#FCEEEE]"
                        >
                          Batalkan Antrean
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* TAB 2: PENDAFTARAN LAYANAN ONLINE */}
      {activeTab === 'daftar' && (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <form
            onSubmit={handleBookingSubmit}
            className="lg:col-span-8 bg-white border border-[#DCE5DF] rounded-2xl p-6 sm:p-8 space-y-5"
          >
            <div>
              <h2 className="font-display text-xl font-bold text-[#14221D]">
                Formulir Pendaftaran Layanan Online
              </h2>
              <p className="text-sm text-[#4F635B] mt-1">
                Nomor antrean diterbitkan otomatis sesuai jenis layanan dan direset ke 001 setiap pergantian hari.
              </p>
            </div>

            {bookingError && (
              <div role="alert" className="p-3.5 rounded-xl bg-[#FCEEEE] border border-[#F2CACA] text-xs text-[#A22828]">
                {bookingError}
              </div>
            )}

            <div>
              <label htmlFor="book-service" className="block text-xs font-medium text-[#14221D] mb-1.5">
                Pilih Layanan Kesehatan / Bekam
              </label>
              <select
                id="book-service"
                value={selectedServiceId}
                onChange={(e) => setSelectedServiceId(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 text-sm border border-[#DCE5DF] rounded-xl bg-white focus:outline-none focus:border-[#0E4D3A]"
              >
                {activeServices.map((svc) => (
                  <option key={svc.id} value={svc.id}>
                    {svc.name} ({svc.code}) — {formatRupiah(svc.price)} · {svc.durationMinutes} menit
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="book-date" className="block text-xs font-medium text-[#14221D] mb-1.5">
                  Tanggal Kunjungan ({selectedDayName})
                </label>
                <input
                  id="book-date"
                  type="date"
                  min={getTodayDateISO()}
                  value={visitDate}
                  onChange={(e) => setVisitDate(e.target.value)}
                  required
                  className="w-full px-3.5 py-2.5 text-sm border border-[#DCE5DF] rounded-xl focus:outline-none focus:border-[#0E4D3A]"
                />
                {!isClinicOpenOnDay && (
                  <p className="text-xs text-[#A22828] mt-1">
                    Klinik libur pada hari {selectedDayName}. Hari buka: {settings.openDays.join(', ')}.
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="book-slot" className="block text-xs font-medium text-[#14221D] mb-1.5">
                  Jadwal Sesi Kunjungan
                </label>
                <select
                  id="book-slot"
                  value={timeSlot}
                  onChange={(e) => setTimeSlot(e.target.value)}
                  required
                  className="w-full px-3.5 py-2.5 text-sm border border-[#DCE5DF] rounded-xl bg-white focus:outline-none focus:border-[#0E4D3A] tabular-nums"
                >
                  {availableSlots.map((slot) => (
                    <option key={slot} value={slot}>
                      {slot} WIB
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="book-staff" className="block text-xs font-medium text-[#14221D] mb-1.5">
                Pilih Terapis / Petugas (Opsional)
              </label>
              <select
                id="book-staff"
                value={selectedStaffId}
                onChange={(e) => setSelectedStaffId(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-[#DCE5DF] rounded-xl bg-white focus:outline-none focus:border-[#0E4D3A]"
              >
                <option value="">Ditentukan Otomatis oleh Klinik</option>
                {availableStaffForDay.map((member) => (
                  <option key={member.id} value={member.id}>
                    {member.name} — {member.specialty}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="book-complaint" className="block text-xs font-medium text-[#14221D] mb-1.5">
                Keluhan atau Catatan Tambahan
              </label>
              <textarea
                id="book-complaint"
                rows={3}
                maxLength={400}
                value={complaint}
                onChange={(e) => setComplaint(e.target.value)}
                placeholder="Contoh: Pegal di punggung atas atau riwayat tekanan darah."
                className="w-full px-3.5 py-2.5 text-sm border border-[#DCE5DF] rounded-xl focus:outline-none focus:border-[#0E4D3A]"
              />
            </div>

            <button
              type="submit"
              disabled={bookingLoading || !isClinicOpenOnDay}
              className="w-full sm:w-auto px-6 py-3 bg-[#0E4D3A] text-white text-sm font-semibold rounded-xl hover:bg-[#093829] disabled:opacity-60 transition-colors"
            >
              {bookingLoading ? 'Menerbitkan Nomor Antrean...' : 'Konfirmasi & Ambil Nomor Antrean'}
            </button>
          </form>

          <aside className="lg:col-span-4 space-y-4">
            <div className="bg-white border border-[#DCE5DF] rounded-2xl p-6">
              <h3 className="font-display text-base font-bold text-[#14221D]">
                Ringkasan Pendaftaran
              </h3>
              {selectedService ? (
                <dl className="mt-4 space-y-3 text-sm">
                  <div className="flex justify-between gap-2">
                    <dt className="text-[#4F635B]">Layanan</dt>
                    <dd className="font-medium text-[#14221D] text-right">{selectedService.name}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-[#4F635B]">Prefix Antrean</dt>
                    <dd className="font-mono font-semibold text-[#0E4D3A]">{selectedService.code}-XXX</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-[#4F635B]">Durasi</dt>
                    <dd className="tabular-nums text-[#14221D]">{selectedService.durationMinutes} menit</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-[#4F635B]">Tanggal &amp; Sesi</dt>
                    <dd className="tabular-nums text-[#14221D]">
                      {visitDate} · {timeSlot}
                    </dd>
                  </div>
                  <div className="pt-3 border-t border-[#EBF0EC] flex justify-between gap-2">
                    <dt className="font-medium text-[#14221D]">Total Tarif</dt>
                    <dd className="font-display text-lg font-bold text-[#0E4D3A] tabular-nums">
                      {formatRupiah(selectedService.price)}
                    </dd>
                  </div>
                </dl>
              ) : null}
            </div>
          </aside>
        </section>
      )}

      {/* TAB 3: RIWAYAT PENDAFTARAN */}
      {activeTab === 'riwayat' && (
        <section className="bg-white border border-[#DCE5DF] rounded-2xl overflow-hidden">
          <div className="p-5 border-b border-[#EBF0EC] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="font-display text-lg font-bold text-[#14221D]">
              Riwayat Pendaftaran Pasien
            </h2>
            <div className="flex flex-wrap gap-1.5">
              {(['ALL', 'Menunggu', 'Dipanggil', 'Selesai', 'Batal'] as const).map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setHistoryFilter(status)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg ${
                    historyFilter === status
                      ? 'bg-[#0E4D3A] text-white'
                      : 'bg-[#FAFBF9] text-[#4F635B] hover:text-[#14221D]'
                  }`}
                >
                  {status === 'ALL' ? 'Semua' : status}
                </button>
              ))}
            </div>
          </div>

          {filteredHistory.length === 0 ? (
            <div className="p-10 text-center text-sm text-[#4F635B]">
              Belum ada riwayat pendaftaran untuk filter ini.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#FAFBF9] border-b border-[#EBF0EC] text-xs text-[#4F635B]">
                  <tr>
                    <th className="px-5 py-3 font-semibold">No. Antrean</th>
                    <th className="px-5 py-3 font-semibold">Layanan</th>
                    <th className="px-5 py-3 font-semibold">Jadwal</th>
                    <th className="px-5 py-3 font-semibold">Terapis</th>
                    <th className="px-5 py-3 font-semibold text-right">Biaya</th>
                    <th className="px-5 py-3 font-semibold">Status</th>
                    <th className="px-5 py-3 font-semibold text-right">Bukti</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EBF0EC]">
                  {filteredHistory.map((reg) => (
                    <tr key={reg.id} className="hover:bg-[#FAFBF9]">
                      <td className="px-5 py-3.5 font-mono font-semibold text-[#0E4D3A] tabular-nums">
                        {reg.queueNumber}
                      </td>
                      <td className="px-5 py-3.5 font-medium text-[#14221D]">
                        {reg.serviceName}
                      </td>
                      <td className="px-5 py-3.5 text-[#4F635B] tabular-nums">
                        {reg.registrationDate} · {reg.timeSlot}
                      </td>
                      <td className="px-5 py-3.5 text-[#4F635B]">
                        {reg.staffName || 'Klinik'}
                      </td>
                      <td className="px-5 py-3.5 text-right font-medium tabular-nums">
                        {formatRupiah(reg.servicePrice)}
                      </td>
                      <td className="px-5 py-3.5">
                        <StatusBadge status={reg.status} />
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => setSelectedTicket(reg)}
                          className="text-xs font-semibold text-[#0E4D3A] hover:underline whitespace-nowrap"
                        >
                          Lihat Tiket
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* TAB 4: NOTIFIKASI */}
      {activeTab === 'notifikasi' && (
        <section className="space-y-4">
          <div className="bg-white border border-[#DCE5DF] rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-base font-bold text-[#14221D]">
                Pemberitahuan &amp; Pemanggilan Antrean
              </h2>
              <p className="text-xs text-[#4F635B] mt-0.5">
                {fcmSupported
                  ? 'Perangkat mendukung notifikasi browser real-time.'
                  : 'Notifikasi tetap diterima secara real-time di halaman ini.'}
              </p>
            </div>
            {fcmSupported && (
              <button
                type="button"
                onClick={handleEnableBrowserNotif}
                className="px-4 py-2 border border-[#DCE5DF] text-xs font-semibold text-[#0E4D3A] rounded-xl hover:bg-[#EDF5F1] whitespace-nowrap"
              >
                {fcmEnabled ? 'Notifikasi Browser Aktif' : 'Aktifkan Notifikasi Browser'}
              </button>
            )}
          </div>

          <div className="bg-white border border-[#DCE5DF] rounded-2xl divide-y divide-[#EBF0EC]">
            {notifications.length === 0 ? (
              <div className="p-10 text-center text-sm text-[#4F635B]">
                Belum ada notifikasi saat ini.
              </div>
            ) : (
              notifications.map((notif) => (
                <div
                  key={notif.id}
                  className={`p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                    notif.isRead ? 'bg-white' : 'bg-[#EDF5F1]/60'
                  }`}
                >
                  <div>
                    <p className="text-sm font-semibold text-[#14221D]">{notif.title}</p>
                    <p className="text-xs text-[#4F635B] mt-1 leading-relaxed">{notif.message}</p>
                  </div>
                  {!notif.isRead && (
                    <button
                      type="button"
                      onClick={() => markNotificationRead(notif.id)}
                      className="text-xs font-semibold text-[#0E4D3A] hover:underline whitespace-nowrap shrink-0"
                    >
                      Tandai Dibaca
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        </section>
      )}

      {/* TAB 5: PROFIL PASIEN */}
      {activeTab === 'profil' && (
        <section className="max-w-2xl bg-white border border-[#DCE5DF] rounded-2xl p-6 sm:p-8">
          <h2 className="font-display text-xl font-bold text-[#14221D]">
            Profil &amp; Data Klinis Pasien
          </h2>
          <p className="text-sm text-[#4F635B] mt-1">
            Data ini dilindungi oleh keamanan akun Anda dan hanya dapat diakses oleh Anda serta admin klinik yang berwenang.
          </p>

          {profileMessage && (
            <div role="status" className="mt-4 p-3.5 rounded-xl bg-[#EDF5F1] border border-[#CDE0D5] text-xs text-[#0E4D3A]">
              {profileMessage}
            </div>
          )}

          <form onSubmit={handleSaveProfile} className="mt-6 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="prof-name" className="block text-xs font-medium text-[#14221D] mb-1.5">
                  Nama Lengkap
                </label>
                <input
                  id="prof-name"
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                  className="w-full px-3.5 py-2.5 text-sm border border-[#DCE5DF] rounded-xl focus:outline-none focus:border-[#0E4D3A]"
                />
              </div>

              <div>
                <label htmlFor="prof-phone" className="block text-xs font-medium text-[#14221D] mb-1.5">
                  Nomor HP / WhatsApp
                </label>
                <input
                  id="prof-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-[#DCE5DF] rounded-xl focus:outline-none focus:border-[#0E4D3A]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="prof-gender" className="block text-xs font-medium text-[#14221D] mb-1.5">
                  Jenis Kelamin
                </label>
                <select
                  id="prof-gender"
                  value={gender}
                  onChange={(e) =>
                    setGender(e.target.value as 'Laki-laki' | 'Perempuan' | 'Belum ditentukan')
                  }
                  className="w-full px-3.5 py-2.5 text-sm border border-[#DCE5DF] rounded-xl bg-white focus:outline-none focus:border-[#0E4D3A]"
                >
                  <option value="Laki-laki">Laki-laki</option>
                  <option value="Perempuan">Perempuan</option>
                  <option value="Belum ditentukan">Belum ditentukan</option>
                </select>
              </div>

              <div>
                <label htmlFor="prof-birth" className="block text-xs font-medium text-[#14221D] mb-1.5">
                  Tanggal Lahir
                </label>
                <input
                  id="prof-birth"
                  type="date"
                  value={birthDate}
                  onChange={(e) => setBirthDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-[#DCE5DF] rounded-xl focus:outline-none focus:border-[#0E4D3A]"
                />
              </div>
            </div>

            <div>
              <label htmlFor="prof-address" className="block text-xs font-medium text-[#14221D] mb-1.5">
                Alamat Lengkap
              </label>
              <input
                id="prof-address"
                type="text"
                maxLength={300}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-[#DCE5DF] rounded-xl focus:outline-none focus:border-[#0E4D3A]"
              />
            </div>

            <div>
              <label htmlFor="prof-notes" className="block text-xs font-medium text-[#14221D] mb-1.5">
                Riwayat Medis / Alergi (Opsional)
              </label>
              <textarea
                id="prof-notes"
                rows={3}
                maxLength={500}
                value={medicalNotes}
                onChange={(e) => setMedicalNotes(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-[#DCE5DF] rounded-xl focus:outline-none focus:border-[#0E4D3A]"
              />
            </div>

            <button
              type="submit"
              disabled={profileSaving}
              className="px-6 py-2.5 bg-[#0E4D3A] text-white text-sm font-semibold rounded-xl hover:bg-[#093829] disabled:opacity-60"
            >
              {profileSaving ? 'Menyimpan...' : 'Simpan Perubahan Profil'}
            </button>
          </form>
        </section>
      )}

      <DigitalTicketModal
        registration={selectedTicket}
        onClose={() => setSelectedTicket(null)}
      />
    </main>
  );
}
