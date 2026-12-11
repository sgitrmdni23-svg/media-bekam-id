import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

export function PatientLoginPage() {
  const { loginWithEmail, loginWithGoogle } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password) {
      setError('Mohon masukkan email dan kata sandi.');
      return;
    }
    setLoading(true);
    try {
      const resolvedRole = await loginWithEmail(email, password, 'patient');
      navigate(resolvedRole === 'admin' ? '/admin' : '/pasien');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal masuk.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    setError('');
    setLoading(true);
    try {
      const resolvedRole = await loginWithGoogle('patient');
      navigate(resolvedRole === 'admin' ? '/admin' : '/pasien');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal masuk dengan Google.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="max-w-md mx-auto px-4 py-12">
      <div className="bg-white border border-[#DCE5DF] rounded-2xl p-6 sm:p-8">
        <h1 className="font-display text-2xl font-bold text-[#14221D]">
          Masuk Akun Pasien
        </h1>
        <p className="mt-1.5 text-sm text-[#4F635B]">
          Akses pendaftaran layanan bekam, tiket antrean digital, dan riwayat kunjungan Anda.
        </p>

        {error && (
          <div
            role="alert"
            className="mt-4 p-3.5 rounded-xl bg-[#FCEEEE] border border-[#F2CACA] text-xs text-[#A22828] leading-relaxed"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="login-email" className="block text-xs font-medium text-[#14221D] mb-1.5">
              Alamat Email
            </label>
            <input
              id="login-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nama@email.com"
              required
              className="w-full px-3.5 py-2.5 text-sm border border-[#DCE5DF] rounded-xl focus:outline-none focus:border-[#0E4D3A]"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="login-password" className="text-xs font-medium text-[#14221D]">
                Kata Sandi
              </label>
              <Link
                to="/lupa-password"
                className="text-xs font-medium text-[#0E4D3A] hover:underline"
              >
                Lupa password?
              </Link>
            </div>
            <input
              id="login-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Masukkan kata sandi"
              required
              className="w-full px-3.5 py-2.5 text-sm border border-[#DCE5DF] rounded-xl focus:outline-none focus:border-[#0E4D3A]"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-[#0E4D3A] text-white text-sm font-semibold rounded-xl hover:bg-[#093829] disabled:opacity-60 transition-colors"
          >
            {loading ? 'Memproses...' : 'Masuk'}
          </button>
        </form>

        <div className="my-5 flex items-center gap-3 text-xs text-[#4F635B]">
          <div className="h-px flex-1 bg-[#DCE5DF]" />
          <span>atau</span>
          <div className="h-px flex-1 bg-[#DCE5DF]" />
        </div>

        <button
          type="button"
          onClick={handleGoogle}
          disabled={loading}
          className="w-full py-2.5 border border-[#DCE5DF] text-[#14221D] text-sm font-medium rounded-xl hover:bg-[#FAFBF9] transition-colors"
        >
          Masuk dengan Akun Google
        </button>

        <div className="mt-6 pt-5 border-t border-[#EBF0EC] text-center space-y-2">
          <p className="text-xs text-[#4F635B]">
            Belum memiliki akun pasien?{' '}
            <Link to="/register" className="font-semibold text-[#0E4D3A] hover:underline">
              Daftar Akun Baru
            </Link>
          </p>
          <p className="text-xs text-[#4F635B]">
            Petugas atau Admin Klinik?{' '}
            <Link to="/admin/login" className="font-semibold text-[#0E4D3A] hover:underline">
              Masuk Portal Admin
            </Link>
          </p>
        </div>
      </div>
    </main>
  );
}

export function PatientRegisterPage() {
  const { registerPatientWithEmail, loginWithGoogle } = useAuth();
  const navigate = useNavigate();
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [gender, setGender] = useState<'Laki-laki' | 'Perempuan'>('Laki-laki');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (fullName.trim().length < 2) {
      setError('Nama lengkap minimal 2 karakter.');
      return;
    }
    if (password.length < 6) {
      setError('Kata sandi minimal 6 karakter.');
      return;
    }
    setLoading(true);
    try {
      await registerPatientWithEmail({
        fullName,
        email,
        password,
        phone,
        gender,
      });
      navigate('/pasien');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registrasi gagal.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="max-w-md mx-auto px-4 py-12">
      <div className="bg-white border border-[#DCE5DF] rounded-2xl p-6 sm:p-8">
        <h1 className="font-display text-2xl font-bold text-[#14221D]">
          Registrasi Akun Pasien
        </h1>
        <p className="mt-1.5 text-sm text-[#4F635B]">
          Buat akun pasien untuk melakukan pendaftaran layanan dan memantau nomor antrean secara langsung.
        </p>

        {error && (
          <div
            role="alert"
            className="mt-4 p-3.5 rounded-xl bg-[#FCEEEE] border border-[#F2CACA] text-xs text-[#A22828] leading-relaxed"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="reg-name" className="block text-xs font-medium text-[#14221D] mb-1.5">
              Nama Lengkap
            </label>
            <input
              id="reg-name"
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Contoh: Ahmad Fauzan"
              required
              className="w-full px-3.5 py-2.5 text-sm border border-[#DCE5DF] rounded-xl focus:outline-none focus:border-[#0E4D3A]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="reg-phone" className="block text-xs font-medium text-[#14221D] mb-1.5">
                Nomor WhatsApp / HP
              </label>
              <input
                id="reg-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="0812xxxxxxxx"
                required
                className="w-full px-3.5 py-2.5 text-sm border border-[#DCE5DF] rounded-xl focus:outline-none focus:border-[#0E4D3A]"
              />
            </div>

            <div>
              <label htmlFor="reg-gender" className="block text-xs font-medium text-[#14221D] mb-1.5">
                Jenis Kelamin
              </label>
              <select
                id="reg-gender"
                value={gender}
                onChange={(e) => setGender(e.target.value as 'Laki-laki' | 'Perempuan')}
                className="w-full px-3.5 py-2.5 text-sm border border-[#DCE5DF] rounded-xl bg-white focus:outline-none focus:border-[#0E4D3A]"
              >
                <option value="Laki-laki">Laki-laki</option>
                <option value="Perempuan">Perempuan</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="reg-email" className="block text-xs font-medium text-[#14221D] mb-1.5">
              Alamat Email
            </label>
            <input
              id="reg-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nama@email.com"
              required
              className="w-full px-3.5 py-2.5 text-sm border border-[#DCE5DF] rounded-xl focus:outline-none focus:border-[#0E4D3A]"
            />
          </div>

          <div>
            <label htmlFor="reg-password" className="block text-xs font-medium text-[#14221D] mb-1.5">
              Kata Sandi (Minimal 6 karakter)
            </label>
            <input
              id="reg-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Buat kata sandi"
              required
              minLength={6}
              className="w-full px-3.5 py-2.5 text-sm border border-[#DCE5DF] rounded-xl focus:outline-none focus:border-[#0E4D3A]"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-[#0E4D3A] text-white text-sm font-semibold rounded-xl hover:bg-[#093829] disabled:opacity-60 transition-colors"
          >
            {loading ? 'Mendaftarkan Akun...' : 'Daftar Akun Pasien'}
          </button>
        </form>

        <div className="my-5 flex items-center gap-3 text-xs text-[#4F635B]">
          <div className="h-px flex-1 bg-[#DCE5DF]" />
          <span>atau</span>
          <div className="h-px flex-1 bg-[#DCE5DF]" />
        </div>

        <button
          type="button"
          onClick={async () => {
            setError('');
            setLoading(true);
            try {
              await loginWithGoogle('patient');
              navigate('/pasien');
            } catch (err) {
              setError(err instanceof Error ? err.message : 'Gagal daftar dengan Google.');
            } finally {
              setLoading(false);
            }
          }}
          disabled={loading}
          className="w-full py-2.5 border border-[#DCE5DF] text-[#14221D] text-sm font-medium rounded-xl hover:bg-[#FAFBF9] transition-colors"
        >
          Daftar / Masuk dengan Google
        </button>

        <p className="mt-6 text-center text-xs text-[#4F635B]">
          Sudah memiliki akun?{' '}
          <Link to="/login" className="font-semibold text-[#0E4D3A] hover:underline">
            Masuk di sini
          </Link>
        </p>
      </div>
    </main>
  );
}

export function ForgotPasswordPage() {
  const { resetPassword } = useAuth();
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setMessage('');
    if (!email.trim()) {
      setError('Mohon masukkan email terdaftar.');
      return;
    }
    setLoading(true);
    try {
      await resetPassword(email);
      setMessage(
        'Tautan pengaturan ulang kata sandi telah dikirim ke email Anda. Silakan periksa kotak masuk atau folder spam.'
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengirim email reset password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="max-w-md mx-auto px-4 py-12">
      <div className="bg-white border border-[#DCE5DF] rounded-2xl p-6 sm:p-8">
        <h1 className="font-display text-2xl font-bold text-[#14221D]">
          Lupa Kata Sandi
        </h1>
        <p className="mt-1.5 text-sm text-[#4F635B]">
          Masukkan email akun Anda untuk menerima tautan pemulihan kata sandi dari Firebase.
        </p>

        {error && (
          <div role="alert" className="mt-4 p-3.5 rounded-xl bg-[#FCEEEE] border border-[#F2CACA] text-xs text-[#A22828]">
            {error}
          </div>
        )}
        {message && (
          <div role="status" className="mt-4 p-3.5 rounded-xl bg-[#E7F5EC] border border-[#BFE3CC] text-xs text-[#146C3B]">
            {message}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="reset-email" className="block text-xs font-medium text-[#14221D] mb-1.5">
              Email Terdaftar
            </label>
            <input
              id="reset-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nama@email.com"
              required
              className="w-full px-3.5 py-2.5 text-sm border border-[#DCE5DF] rounded-xl focus:outline-none focus:border-[#0E4D3A]"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-[#0E4D3A] text-white text-sm font-semibold rounded-xl hover:bg-[#093829] disabled:opacity-60"
          >
            {loading ? 'Mengirim...' : 'Kirim Tautan Reset Password'}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-[#4F635B]">
          <Link to="/login" className="font-semibold text-[#0E4D3A] hover:underline">
            &larr; Kembali ke Halaman Login
          </Link>
        </p>
      </div>
    </main>
  );
}

export function AdminLoginPage() {
  const { loginWithEmail, loginWithGoogle } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await loginWithEmail(email, password, 'admin');
      navigate('/admin');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login admin gagal.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleAdmin = async () => {
    setError('');
    setLoading(true);
    try {
      await loginWithGoogle('admin');
      navigate('/admin');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login admin dengan Google gagal.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="max-w-md mx-auto px-4 py-12">
      <div className="bg-white border border-[#DCE5DF] rounded-2xl p-6 sm:p-8">
        <p className="text-xs font-semibold text-[#946B17] mb-1">
          Akses Terbatas Pengelola
        </p>
        <h1 className="font-display text-2xl font-bold text-[#14221D]">
          Portal Login Admin Klinik
        </h1>
        <p className="mt-1.5 text-sm text-[#4F635B]">
          Khusus administrator dan petugas operasional MEDIA BEKAM INDONESIA. Akun pasien tidak dapat mengakses halaman ini.
        </p>

        {error && (
          <div role="alert" className="mt-4 p-3.5 rounded-xl bg-[#FCEEEE] border border-[#F2CACA] text-xs text-[#A22828] leading-relaxed">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="admin-email" className="block text-xs font-medium text-[#14221D] mb-1.5">
              Email Admin
            </label>
            <input
              id="admin-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@mediabekam.id"
              required
              className="w-full px-3.5 py-2.5 text-sm border border-[#DCE5DF] rounded-xl focus:outline-none focus:border-[#0E4D3A]"
            />
          </div>
          <div>
            <label htmlFor="admin-password" className="block text-xs font-medium text-[#14221D] mb-1.5">
              Kata Sandi Admin
            </label>
            <input
              id="admin-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Masukkan kata sandi"
              required
              className="w-full px-3.5 py-2.5 text-sm border border-[#DCE5DF] rounded-xl focus:outline-none focus:border-[#0E4D3A]"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-[#0E4D3A] text-white text-sm font-semibold rounded-xl hover:bg-[#093829] disabled:opacity-60"
          >
            {loading ? 'Memverifikasi...' : 'Masuk Dashboard Admin'}
          </button>
        </form>

        <div className="my-5 flex items-center gap-3 text-xs text-[#4F635B]">
          <div className="h-px flex-1 bg-[#DCE5DF]" />
          <span>atau</span>
          <div className="h-px flex-1 bg-[#DCE5DF]" />
        </div>

        <button
          type="button"
          onClick={handleGoogleAdmin}
          disabled={loading}
          className="w-full py-2.5 border border-[#DCE5DF] text-[#14221D] text-sm font-medium rounded-xl hover:bg-[#FAFBF9]"
        >
          Masuk Admin dengan Google
        </button>

        <p className="mt-6 text-center text-xs text-[#4F635B]">
          Pasien klinik?{' '}
          <Link to="/login" className="font-semibold text-[#0E4D3A] hover:underline">
            Masuk Halaman Pasien
          </Link>
        </p>
      </div>
    </main>
  );
}
