import { Link } from 'react-router-dom';
import type { ClinicSettings } from '../types/clinic';

export function Footer({ settings }: { settings: ClinicSettings }) {
  return (
    <footer className="bg-[#0E4D3A] text-white mt-20 pb-20 md:pb-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 md:grid-cols-3 gap-10">
        <div>
          <p className="font-display text-lg font-bold tracking-tight text-white">
            {settings.clinicName}
          </p>
          <p className="mt-3 text-sm text-[#D6EAE0] leading-relaxed max-w-sm">
            Klinik kesehatan dan terapi bekam terstandar higienis dengan sistem pendaftaran online dan pemantauan nomor antrean real-time.
          </p>
        </div>

        <div>
          <h3 className="font-display text-sm font-semibold text-[#C49B4B] mb-3">
            Informasi Operasional
          </h3>
          <ul className="space-y-2 text-sm text-[#D6EAE0]">
            <li>{settings.address}</li>
            <li>Telepon: {settings.phone}</li>
            <li className="tabular-nums">
              Jam Buka: {settings.openTime} – {settings.closeTime} WIB
            </li>
            <li>Hari Layanan: {settings.openDays.join(', ')}</li>
          </ul>
        </div>

        <div>
          <h3 className="font-display text-sm font-semibold text-[#C49B4B] mb-3">
            Akses Cepat
          </h3>
          <ul className="space-y-2 text-sm text-[#D6EAE0]">
            <li>
              <Link to="/layanan" className="hover:text-white underline-offset-4 hover:underline">
                Daftar Layanan &amp; Tarif
              </Link>
            </li>
            <li>
              <Link to="/daftar-layanan" className="hover:text-white underline-offset-4 hover:underline">
                Pendaftaran Pasien Online
              </Link>
            </li>
            <li>
              <Link to="/pasien" className="hover:text-white underline-offset-4 hover:underline">
                Antrean Saya &amp; Riwayat
              </Link>
            </li>
            <li>
              <Link to="/admin/login" className="hover:text-white underline-offset-4 hover:underline">
                Portal Admin Klinik
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/15">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#D6EAE0]">
          <span>&copy; {new Date().getFullYear()} MEDIA BEKAM INDONESIA. Seluruh hak cipta dilindungi.</span>
          <span>Layanan Kesehatan &amp; Terapi Bekam Profesional</span>
        </div>
      </div>
    </footer>
  );
}
