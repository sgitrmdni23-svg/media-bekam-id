import { ArrowRight, Clock, Users } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import type { ClinicService, ClinicSettings, StaffMember } from '../types/clinic';
import { formatRupiah } from '../utils/queueLogic';

export function ServicesPage({ services }: { services: ClinicService[] }) {
  const [filterCode, setFilterCode] = useState<'ALL' | 'BK' | 'BRC' | 'BKTC' | 'KU'>('ALL');
  const activeServices = services.filter(
    (s) => s.isActive && (filterCode === 'ALL' || s.code === filterCode)
  );

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#14221D] tracking-tight">
            Daftar Layanan &amp; Tarif Resmi
          </h1>
          <p className="mt-2 text-sm text-[#4F635B]">
            Pilih layanan kesehatan dan terapi bekam untuk melihat rincian durasi, kode antrean, dan pendaftaran online.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#EDF5F1] rounded-xl overflow-x-auto max-w-full shrink-0">
          {(
            [
              ['ALL', 'Semua'],
              ['BK', 'BK · 30m'],
              ['BRC', 'BRC · 1j'],
              ['BKTC', 'BKTC · Kepala'],
              ['KU', 'KU · Kesehatan'],
            ] as const
          ).map(([code, label]) => (
            <button
              key={code}
              type="button"
              onClick={() => setFilterCode(code)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                filterCode === code
                  ? 'bg-white text-[#0E4D3A] shadow-sm'
                  : 'text-[#4F635B] hover:text-[#14221D]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {activeServices.map((service) => (
          <article
            key={service.id}
            className="bg-white border border-[#DCE5DF] rounded-2xl overflow-hidden grid grid-cols-1 sm:grid-cols-12"
          >
            <div className="sm:col-span-5 bg-[#EDF5F1] min-h-[180px]">
              {service.imageUrl ? (
                <img
                  src={service.imageUrl}
                  alt={service.name}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center font-display text-2xl font-bold text-[#0E4D3A]">
                  {service.code}
                </div>
              )}
            </div>

            <div className="sm:col-span-7 p-6 flex flex-col justify-between">
              <div>
                <div className="text-xs text-[#4F635B] flex items-center gap-2 mb-2 tabular-nums">
                  <span className="font-mono font-semibold text-[#0E4D3A]">
                    Kode {service.code}-001
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{service.durationMinutes} menit</span>
                  <span aria-hidden="true">·</span>
                  <span>Kuota {service.dailyQuota}/hari</span>
                </div>
                <h2 className="font-display text-xl font-bold text-[#14221D]">
                  {service.name}
                </h2>
                <p className="mt-2 text-sm text-[#4F635B] leading-relaxed">
                  {service.description}
                </p>
              </div>

              <div className="mt-6 pt-4 border-t border-[#EBF0EC] flex items-center justify-between gap-4">
                <p className="font-display text-lg font-bold text-[#0E4D3A] tabular-nums">
                  {formatRupiah(service.price)}
                </p>
                <div className="flex items-center gap-2">
                  <Link
                    to={`/layanan/${service.id}`}
                    className="px-3.5 py-2 border border-[#DCE5DF] text-[#14221D] text-xs font-medium rounded-xl hover:bg-[#FAFBF9] whitespace-nowrap"
                  >
                    Detail
                  </Link>
                  <Link
                    to={`/daftar-layanan?service=${service.id}`}
                    className="px-4 py-2 bg-[#0E4D3A] text-white text-xs font-semibold rounded-xl hover:bg-[#093829] whitespace-nowrap"
                  >
                    Daftar
                  </Link>
                </div>
              </div>
            </div>
          </article>
        ))}
      </div>
    </main>
  );
}

export function ServiceDetailPage({
  services,
  staff,
  settings,
}: {
  services: ClinicService[];
  staff: StaffMember[];
  settings: ClinicSettings;
}) {
  const { serviceId } = useParams();
  const navigate = useNavigate();
  const service = services.find((s) => s.id === serviceId);

  if (!service) {
    return (
      <main className="max-w-3xl mx-auto px-4 py-16 text-center">
        <h1 className="font-display text-2xl font-bold text-[#14221D]">
          Layanan Tidak Ditemukan
        </h1>
        <p className="mt-2 text-sm text-[#4F635B]">
          Layanan yang Anda cari tidak tersedia atau telah dinonaktifkan.
        </p>
        <Link
          to="/layanan"
          className="inline-block mt-6 px-5 py-2.5 bg-[#0E4D3A] text-white text-sm font-semibold rounded-xl"
        >
          Kembali ke Daftar Layanan
        </Link>
      </main>
    );
  }

  return (
    <main className="max-w-5xl mx-auto px-4 sm:px-6 py-10">
      <Link
        to="/layanan"
        className="text-sm font-medium text-[#0E4D3A] hover:underline inline-block mb-6"
      >
        &larr; Kembali ke Semua Layanan
      </Link>

      <div className="bg-white border border-[#DCE5DF] rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        <div className="lg:col-span-5 bg-[#EDF5F1] min-h-[260px]">
          {service.imageUrl ? (
            <img
              src={service.imageUrl}
              alt={service.name}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center font-display text-3xl font-bold text-[#0E4D3A]">
              {service.code}
            </div>
          )}
        </div>

        <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between">
          <div>
            <div className="text-xs text-[#4F635B] flex items-center gap-2 mb-2 tabular-nums">
              <span className="font-mono font-semibold text-[#0E4D3A]">
                Format Antrean: {service.code}-001
              </span>
              <span aria-hidden="true">·</span>
              <span>Kuota Harian: {service.dailyQuota} pasien</span>
            </div>

            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#14221D]">
              {service.name}
            </h1>

            <p className="mt-4 text-sm sm:text-base text-[#4F635B] leading-relaxed">
              {service.description}
            </p>

            <div className="mt-6 grid grid-cols-2 gap-4 pt-6 border-t border-[#EBF0EC]">
              <div>
                <p className="text-xs text-[#4F635B] flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                  Durasi Pelayanan
                </p>
                <p className="font-display text-base font-bold text-[#14221D] mt-1 tabular-nums">
                  {service.durationMinutes} Menit
                </p>
              </div>
              <div>
                <p className="text-xs text-[#4F635B] flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5" aria-hidden="true" />
                  Terapis Klinik
                </p>
                <p className="font-display text-base font-bold text-[#14221D] mt-1">
                  {staff.filter((s) => s.isActive).map((s) => s.name).join(', ')}
                </p>
              </div>
            </div>

            <div className="mt-4 text-xs text-[#4F635B]">
              Jam layanan: {settings.openTime} – {settings.closeTime} WIB ({settings.openDays.join(', ')})
            </div>
          </div>

          <div className="mt-8 pt-6 border-t border-[#EBF0EC] flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs text-[#4F635B]">Biaya Resmi</p>
              <p className="font-display text-2xl font-bold text-[#0E4D3A] tabular-nums">
                {formatRupiah(service.price)}
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate(`/daftar-layanan?service=${service.id}`)}
              className="inline-flex items-center gap-2 px-6 py-3 bg-[#0E4D3A] text-white text-sm font-semibold rounded-xl hover:bg-[#093829] transition-colors whitespace-nowrap"
            >
              Daftar Layanan Ini
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}
