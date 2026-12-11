import {
  CalendarPlus,
  Home,
  LayoutDashboard,
  ListOrdered,
  LogOut,
  Menu,
  Stethoscope,
  User,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

export function Navbar() {
  const { firebaseUser, role, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    setMobileOpen(false);
    navigate('/');
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `text-sm font-medium whitespace-nowrap shrink-0 transition-colors pb-0.5 border-b-2 ${
      isActive
        ? 'text-[#0E4D3A] border-[#0E4D3A]'
        : 'text-[#4F635B] border-transparent hover:text-[#14221D]'
    }`;

  return (
    <>
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-[#DCE5DF]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          <Link
            to="/"
            className="font-display text-base sm:text-lg font-bold tracking-tight text-[#0E4D3A] whitespace-nowrap shrink-0"
          >
            MEDIA BEKAM INDONESIA
          </Link>

          <nav className="hidden md:flex items-center gap-6" aria-label="Navigasi utama">
            <NavLink to="/" end className={navLinkClass}>
              Beranda
            </NavLink>
            <NavLink to="/layanan" className={navLinkClass}>
              Layanan
            </NavLink>
            <NavLink to="/daftar-layanan" className={navLinkClass}>
              Pendaftaran
            </NavLink>
            {role === 'admin' ? (
              <NavLink to="/admin" className={navLinkClass}>
                Dashboard Admin
              </NavLink>
            ) : (
              <NavLink to="/pasien" className={navLinkClass}>
                Antrean Saya
              </NavLink>
            )}
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            {firebaseUser ? (
              <div className="hidden md:flex items-center gap-3">
                <Link
                  to={role === 'admin' ? '/admin' : '/pasien'}
                  className="px-4 py-2 bg-[#0E4D3A] text-white text-xs font-semibold rounded-xl hover:bg-[#093829] transition-colors whitespace-nowrap shrink-0"
                >
                  {role === 'admin' ? 'Panel Admin' : 'Portal Pasien'}
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  aria-label="Keluar dari akun"
                  className="p-2 text-[#4F635B] hover:text-[#A22828] rounded-lg hover:bg-[#FAFBF9] transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <Link
                to="/login"
                className="hidden md:inline-flex px-4 py-2 bg-[#0E4D3A] text-white text-xs font-semibold rounded-xl hover:bg-[#093829] transition-colors whitespace-nowrap shrink-0"
              >
                Masuk Pasien
              </Link>
            )}

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label={mobileOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
              aria-expanded={mobileOpen}
              className="md:hidden p-2.5 rounded-xl border border-[#DCE5DF] text-[#14221D] hover:bg-[#FAFBF9]"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div className="md:hidden border-t border-[#DCE5DF] bg-white px-4 py-4 space-y-2">
            <Link
              to="/"
              onClick={() => setMobileOpen(false)}
              className="block px-3 py-2.5 rounded-xl text-sm font-medium text-[#14221D] hover:bg-[#EDF5F1]"
            >
              Beranda
            </Link>
            <Link
              to="/layanan"
              onClick={() => setMobileOpen(false)}
              className="block px-3 py-2.5 rounded-xl text-sm font-medium text-[#14221D] hover:bg-[#EDF5F1]"
            >
              Daftar Layanan &amp; Harga
            </Link>
            <Link
              to="/daftar-layanan"
              onClick={() => setMobileOpen(false)}
              className="block px-3 py-2.5 rounded-xl text-sm font-medium text-[#14221D] hover:bg-[#EDF5F1]"
            >
              Pendaftaran Online
            </Link>
            {firebaseUser ? (
              <>
                <Link
                  to={role === 'admin' ? '/admin' : '/pasien'}
                  onClick={() => setMobileOpen(false)}
                  className="block px-3 py-2.5 rounded-xl text-sm font-semibold text-[#0E4D3A] bg-[#EDF5F1]"
                >
                  {role === 'admin' ? 'Dashboard Admin' : 'Portal & Antrean Saya'}
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full text-left px-3 py-2.5 rounded-xl text-sm font-medium text-[#A22828] hover:bg-[#FCEEEE]"
                >
                  Keluar
                </button>
              </>
            ) : (
              <div className="pt-2 flex flex-col gap-2">
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="w-full text-center px-4 py-2.5 bg-[#0E4D3A] text-white text-sm font-semibold rounded-xl"
                >
                  Masuk Akun Pasien
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileOpen(false)}
                  className="w-full text-center px-4 py-2.5 border border-[#DCE5DF] text-[#14221D] text-sm font-medium rounded-xl"
                >
                  Daftar Akun Baru
                </Link>
                <Link
                  to="/admin/login"
                  onClick={() => setMobileOpen(false)}
                  className="w-full text-center px-4 py-2 text-xs font-medium text-[#4F635B]"
                >
                  Login Petugas / Admin Klinik
                </Link>
              </div>
            )}
          </div>
        )}
      </header>

      <nav
        aria-label="Navigasi bawah seluler"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 h-14 bg-white border-t border-[#DCE5DF] grid grid-cols-4 items-center"
      >
        <NavLink
          to="/"
          end
          className={({ isActive }) =>
            `flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium h-full ${
              isActive ? 'text-[#0E4D3A]' : 'text-[#4F635B]'
            }`
          }
        >
          <Home className="w-4 h-4" aria-hidden="true" />
          <span>Beranda</span>
        </NavLink>
        <NavLink
          to="/layanan"
          className={({ isActive }) =>
            `flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium h-full ${
              isActive ? 'text-[#0E4D3A]' : 'text-[#4F635B]'
            }`
          }
        >
          <Stethoscope className="w-4 h-4" aria-hidden="true" />
          <span>Layanan</span>
        </NavLink>
        <NavLink
          to="/daftar-layanan"
          className={({ isActive }) =>
            `flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium h-full ${
              isActive ? 'text-[#0E4D3A]' : 'text-[#4F635B]'
            }`
          }
        >
          <CalendarPlus className="w-4 h-4" aria-hidden="true" />
          <span>Daftar</span>
        </NavLink>
        <NavLink
          to={firebaseUser ? (role === 'admin' ? '/admin' : '/pasien') : '/login'}
          className={({ isActive }) =>
            `flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium h-full ${
              isActive ? 'text-[#0E4D3A]' : 'text-[#4F635B]'
            }`
          }
        >
          {role === 'admin' ? (
            <LayoutDashboard className="w-4 h-4" aria-hidden="true" />
          ) : firebaseUser ? (
            <ListOrdered className="w-4 h-4" aria-hidden="true" />
          ) : (
            <User className="w-4 h-4" aria-hidden="true" />
          )}
          <span>{role === 'admin' ? 'Admin' : firebaseUser ? 'Antrean' : 'Masuk'}</span>
        </NavLink>
      </nav>
    </>
  );
}
