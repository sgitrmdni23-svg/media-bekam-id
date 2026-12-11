import { ArrowRight, Calendar, Clock, MapPin, ShieldCheck, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { HERO_CLINIC_IMAGE } from '../config/initialData';
import type { ClinicService, ClinicSettings, StaffMember } from '../types/clinic';
import { formatRupiah } from '../utils/queueLogic';

interface HomePageProps {
  services: ClinicService[];
  staff: StaffMember[];
  settings: ClinicSettings;
}

export function HomePage({ services, staff, settings }: HomePageProps) {
  const activeServices = services.filter((s) => s.isActive);
  const activeStaff = staff.filter((s) => s.isActive);

  return (
    <main>
      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-10 pb-12 lg:pt-14 lg:pb-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center">
            <p className="text-xs font-semibold tracking-wide text-[#946B17] mb-3">
              Klinik Kesehatan &amp; Terapi Bekam Terstandar
            </p>
            <h1 className="font-display text-3xl sm:text-4xl lg:text-[46px] font-bold text-[#14221D] leading-[1.15] tracking-tight text-balance">
              Pendaftaran Pasien &amp; Antrean Digital MEDIA BEKAM INDONESIA
            </h1>
            <p className="mt-5 text-base text-[#4F635B] leading-relaxed max-w-xl">
              Pesan jadwal terapi bekam sunnah maupun pemeriksaan kesehatan secara online, pilih waktu kunjungan yang sesuai, dan pantau nomor antrean Anda secara real-time tanpa menunggu lama di ruang tunggu.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link
                to="/daftar-layanan"
                className="inline-flex items-center gap-2 px-6 py-3.5 bg-[#0E4D3A] text-white text-sm font-semibold rounded-xl hover:bg-[#093829] transition-colors whitespace-nowrap"
              >
                Daftar Layanan Sekarang
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
              <Link
                to="/layanan"
                className="inline-flex items-center gap-2 px-5 py-3.5 border border-[#DCE5DF] bg-white text-[#14221D] text-sm font-medium rounded-xl hover:bg-[#EDF5F1] transition-colors whitespace-nowrap"
              >
                Lihat Tarif Layanan
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative h-64 sm:h-80 lg:h-full min-h-[320px] rounded-2xl overflow-hidden border border-[#DCE5DF] bg-[#EDF5F1]">
              <img
                src={HERO_CLINIC_IMAGE}
                alt="Ruang tunggu dan klinik terapi MEDIA BEKAM INDONESIA"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent p-6 text-white">
                <p className="text-xs font-medium text-[#EED9A7]">
                  Pelayanan Harian Klinik
                </p>
                <p className="text-sm sm:text-base font-semibold mt-0.5">
                  {settings.openDays[0]} – {settings.openDays[settings.openDays.length - 1]} · {settings.openTime} – {settings.closeTime} WIB
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* 4-Column Operational Info Strip below Hero Split */}
        <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-[#DCE5DF] rounded-2xl p-5">
            <div className="flex items-center gap-2.5 text-[#0E4D3A] mb-2">
              <Clock className="w-4 h-4" aria-hidden="true" />
              <span className="text-xs font-semibold">Jam Operasional</span>
            </div>
            <p className="font-display text-base font-bold text-[#14221D] tabular-nums">
              {settings.openTime} – {settings.closeTime} WIB
            </p>
            <p className="text-xs text-[#4F635B] mt-1">
              {settings.openDays.join(', ')}
            </p>
          </div>

          <div className="bg-white border border-[#DCE5DF] rounded-2xl p-5">
            <div className="flex items-center gap-2.5 text-[#0E4D3A] mb-2">
              <Calendar className="w-4 h-4" aria-hidden="true" />
              <span className="text-xs font-semibold">Nomor Antrean Otomatis</span>
            </div>
            <p className="font-mono text-base font-bold text-[#14221D]">
              KU · BK · BRC · BKTC
            </p>
            <p className="text-xs text-[#4F635B] mt-1">
              Reset otomatis mulai 001 setiap hari
            </p>
          </div>

          <div className="bg-white border border-[#DCE5DF] rounded-2xl p-5">
            <div className="flex items-center gap-2.5 text-[#0E4D3A] mb-2">
              <Users className="w-4 h-4" aria-hidden="true" />
              <span className="text-xs font-semibold">Tim Terapis Aktif</span>
            </div>
            <p className="font-display text-base font-bold text-[#14221D] tabular-nums">
              {activeStaff.length} Petugas Bersertifikat
            </p>
            <p className="text-xs text-[#4F635B] mt-1 truncate">
              {activeStaff.map((s) => s.name).join(', ')}
            </p>
          </div>

          <div className="bg-white border border-[#DCE5DF] rounded-2xl p-5">
            <div className="flex items-center gap-2.5 text-[#0E4D3A] mb-2">
              <MapPin className="w-4 h-4" aria-hidden="true" />
              <span className="text-xs font-semibold">Lokasi &amp; Kontak</span>
            </div>
            <p className="font-display text-sm font-bold text-[#14221D] leading-snug">
              {settings.address}
            </p>
            <p className="text-xs text-[#4F635B] mt-1 tabular-nums">
              Telp: {settings.phone}
            </p>
          </div>
        </div>
      </section>

      {/* Announcements banner if configured */}
      {settings.announcements && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-8">
          <div className="bg-[#EDF5F1] border border-[#CDE0D5] rounded-2xl px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start sm:items-center gap-3">
              <ShieldCheck className="w-5 h-5 text-[#0E4D3A] shrink-0 mt-0.5 sm:mt-0" aria-hidden="true" />
              <p className="text-sm text-[#14221D]">{settings.announcements}</p>
            </div>
            <Link
              to="/pasien"
              className="text-xs font-semibold text-[#0E4D3A] hover:underline whitespace-nowrap shrink-0"
            >
              Cek Antrean Saya
            </Link>
          </div>
        </section>
      )}

      {/* Services Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#14221D] tracking-tight">
              Layanan Terapi &amp; Pemeriksaan
            </h2>
            <p className="mt-2 text-sm text-[#4F635B] max-w-2xl">
              Setiap layanan memiliki kode antrean khusus yang dibuat otomatis saat pendaftaran untuk menjamin ketertiban dan kenyamanan pelayanan.
            </p>
          </div>
          <Link
            to="/layanan"
            className="text-sm font-semibold text-[#0E4D3A] hover:underline whitespace-nowrap shrink-0"
          >
            Semua Layanan
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {activeServices.map((service, index) => (
            <article
              key={service.id}
              className="bg-white border border-[#DCE5DF] rounded-2xl overflow-hidden flex flex-col justify-between hover:border-[#0E4D3A]/50 transition-colors"
            >
              <div>
                <div className="aspect-[4/3] bg-[#EDF5F1] overflow-hidden">
                  {service.imageUrl ? (
                    <img
                      src={service.imageUrl}
                      alt={service.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-[#0E4D3A] font-display font-bold text-xl">
                      {service.code}
                    </div>
                  )}
                </div>

                <div className="p-5">
                  <div className="text-xs text-[#4F635B] flex items-center gap-2 mb-1.5 tabular-nums">
                    <span>0{index + 1}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono font-medium text-[#0E4D3A]">
                      {service.code}-001
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{service.durationMinutes} menit</span>
                  </div>

                  <h3 className="font-display text-lg font-bold text-[#14221D]">
                    {service.name}
                  </h3>
                  <p className="mt-2 text-sm text-[#4F635B] line-clamp-3 leading-relaxed">
                    {service.description}
                  </p>
                </div>
              </div>

              <div className="px-5 pb-5 pt-3 border-t border-[#EBF0EC] flex items-center justify-between gap-3">
                <div>
                  <p className="text-[11px] text-[#4F635B]">Tarif Layanan</p>
                  <p className="font-display text-base font-bold text-[#0E4D3A] tabular-nums">
                    {formatRupiah(service.price)}
                  </p>
                </div>
                <Link
                  to={`/layanan/${service.id}`}
                  className="px-3.5 py-2 bg-[#EDF5F1] text-[#0E4D3A] text-xs font-semibold rounded-xl hover:bg-[#0E4D3A] hover:text-white transition-colors whitespace-nowrap"
                >
                  Detail &amp; Daftar
                </Link>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Practitioners & Workflow Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <div className="bg-white border border-[#DCE5DF] rounded-2xl p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-5">
            <h2 className="font-display text-2xl font-bold text-[#14221D] tracking-tight">
              Alur Pendaftaran &amp; Antrean Digital
            </h2>
            <p className="mt-2 text-sm text-[#4F635B] leading-relaxed">
              Proses terintegrasi dari pendaftaran online hingga pemanggilan ruang terapi secara real-time.
            </p>
            <ol className="mt-6 space-y-4">
              <li className="flex gap-3.5">
                <span className="font-mono text-xs font-bold text-[#0E4D3A] bg-[#EDF5F1] w-7 h-7 rounded-lg flex items-center justify-center shrink-0">
                  01
                </span>
                <div>
                  <p className="text-sm font-semibold text-[#14221D]">Pilih Layanan &amp; Jadwal</p>
                  <p className="text-xs text-[#4F635B] mt-0.5">
                    Tentukan jenis terapi bekam atau pemeriksaan kesehatan beserta jam kunjungan.
                  </p>
                </div>
              </li>
              <li className="flex gap-3.5">
                <span className="font-mono text-xs font-bold text-[#0E4D3A] bg-[#EDF5F1] w-7 h-7 rounded-lg flex items-center justify-center shrink-0">
                  02
                </span>
                <div>
                  <p className="text-sm font-semibold text-[#14221D]">Terima Nomor Antrean Otomatis</p>
                  <p className="text-xs text-[#4F635B] mt-0.5">
                    Sistem menerbitkan kode unik (KU/BK/BRC/BKTC) dan bukti pendaftaran digital PDF.
                  </p>
                </div>
              </li>
              <li className="flex gap-3.5">
                <span className="font-mono text-xs font-bold text-[#0E4D3A] bg-[#EDF5F1] w-7 h-7 rounded-lg flex items-center justify-center shrink-0">
                  03
                </span>
                <div>
                  <p className="text-sm font-semibold text-[#14221D]">Pantau Status Real-Time</p>
                  <p className="text-xs text-[#4F635B] mt-0.5">
                    Terima notifikasi saat petugas memanggil nomor Anda menuju ruang layanan.
                  </p>
                </div>
              </li>
            </ol>
          </div>

          <div className="lg:col-span-7">
            <h3 className="font-display text-xl font-bold text-[#14221D] mb-4">
              Tim Petugas &amp; Terapis Klinik
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {activeStaff.map((member) => (
                <div
                  key={member.id}
                  className="border border-[#DCE5DF] rounded-xl p-4 bg-[#FAFBF9]"
                >
                  <p className="font-display text-base font-bold text-[#14221D]">
                    {member.name}
                  </p>
                  <p className="text-xs text-[#4F635B] mt-1">{member.specialty}</p>
                  <p className="text-xs text-[#0E4D3A] font-medium mt-3">
                    Tersedia sesuai jadwal operasional
                  </p>
                </div>
              ))}
            </div>
            <div className="mt-6 flex flex-wrap items-center justify-between gap-4 pt-5 border-t border-[#EBF0EC]">
              <p className="text-sm text-[#4F635B]">
                Siap melakukan kunjungan ke MEDIA BEKAM INDONESIA?
              </p>
              <Link
                to="/daftar-layanan"
                className="px-5 py-2.5 bg-[#0E4D3A] text-white text-sm font-semibold rounded-xl hover:bg-[#093829] transition-colors whitespace-nowrap"
              >
                Buat Pendaftaran
              </Link>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
