import { Download, Printer, X } from 'lucide-react';
import type { RegistrationRecord } from '../types/clinic';
import { exportDigitalTicketPDF } from '../utils/exportReports';
import { formatRupiah } from '../utils/queueLogic';
import { StatusBadge } from './StatusBadge';

export function DigitalTicketModal({
  registration,
  onClose,
}: {
  registration: RegistrationRecord | null;
  onClose: () => void;
}) {
  if (!registration) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="digital-ticket-title"
    >
      <div className="bg-white rounded-2xl border border-[#DCE5DF] max-w-md w-full overflow-hidden shadow-xl">
        <div className="bg-[#0E4D3A] px-6 py-5 text-white flex items-center justify-between">
          <div>
            <p className="text-xs text-[#C49B4B] font-medium tracking-wide">
              MEDIA BEKAM INDONESIA
            </p>
            <h2 id="digital-ticket-title" className="font-display text-lg font-bold">
              Bukti Pendaftaran Digital
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup bukti pendaftaran"
            className="p-2 rounded-lg text-white/80 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          <div className="bg-[#EDF5F1] border border-[#CDE0D5] rounded-xl p-5 text-center">
            <p className="text-xs text-[#4F635B] mb-1">Nomor Antrean Resmi</p>
            <p className="font-mono text-4xl font-bold text-[#0E4D3A] tabular-nums tracking-tight">
              {registration.queueNumber}
            </p>
            <div className="mt-3 flex justify-center">
              <StatusBadge status={registration.status} />
            </div>
          </div>

          <dl className="divide-y divide-[#EBF0EC] text-sm">
            <div className="py-2.5 flex justify-between gap-4">
              <dt className="text-[#4F635B]">Nama Pasien</dt>
              <dd className="font-medium text-[#14221D] text-right">
                {registration.patientName}
              </dd>
            </div>
            <div className="py-2.5 flex justify-between gap-4">
              <dt className="text-[#4F635B]">Layanan</dt>
              <dd className="font-medium text-[#14221D] text-right">
                {registration.serviceName}
              </dd>
            </div>
            <div className="py-2.5 flex justify-between gap-4">
              <dt className="text-[#4F635B]">Tanggal &amp; Jam</dt>
              <dd className="font-medium text-[#14221D] tabular-nums text-right">
                {registration.registrationDate} · {registration.timeSlot}
              </dd>
            </div>
            <div className="py-2.5 flex justify-between gap-4">
              <dt className="text-[#4F635B]">Terapis / Petugas</dt>
              <dd className="font-medium text-[#14221D] text-right">
                {registration.staffName || 'Ditentukan di Klinik'}
              </dd>
            </div>
            <div className="py-2.5 flex justify-between gap-4">
              <dt className="text-[#4F635B]">Biaya Layanan</dt>
              <dd className="font-semibold text-[#0E4D3A] tabular-nums text-right">
                {formatRupiah(registration.servicePrice)}
              </dd>
            </div>
          </dl>

          <p className="text-xs text-[#4F635B] leading-relaxed">
            Mohon tiba di klinik 10 menit sebelum sesi dimulai dan tunjukkan nomor antrean ini kepada petugas meja resepsionis.
          </p>

          <div className="flex flex-wrap gap-3 pt-2">
            <button
              type="button"
              onClick={() => exportDigitalTicketPDF(registration)}
              className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#0E4D3A] text-white text-sm font-medium rounded-xl hover:bg-[#093829] transition-colors whitespace-nowrap"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              Unduh PDF
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 border border-[#DCE5DF] text-[#14221D] text-sm font-medium rounded-xl hover:bg-[#F4F7F5] transition-colors whitespace-nowrap"
            >
              <Printer className="w-4 h-4" aria-hidden="true" />
              Cetak
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
