import { useState, type FormEvent } from 'react';
import { ArrowLeft, KeyRound, Lock } from 'lucide-react';
import type { AdminStatusResponse } from '../types';
import { loginAdmin, setupAdmin } from '../lib/api';
import { InteractiveButterflies } from './InteractiveButterflies';

interface AdminAuthGateProps {
  status: AdminStatusResponse;
  onAuthenticated: (token: string, email: string) => void;
  onBackToSite: () => void;
}

export function AdminAuthGate({ status, onAuthenticated, onBackToSite }: AdminAuthGateProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSetup = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (password.length < 6) {
      setError('Password admin minimal 6 karakter.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Konfirmasi password belum cocok.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await setupAdmin(email.trim(), password);
      onAuthenticated(res.token, res.email);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal membuat password admin.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (!password) {
      setError('Masukkan password admin.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await loginAdmin(email.trim(), password);
      onAuthenticated(res.token, res.email);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Email atau password tidak sesuai.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="cotton-paper relative flex min-h-screen flex-col justify-between bg-[#FDF6F5] px-6 py-8">
      <InteractiveButterflies mode="edge" />
      <header className="relative z-10 mx-auto flex w-full max-w-4xl items-center justify-between">
        <button
          type="button"
          onClick={onBackToSite}
          className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-[#66524F] transition hover:text-[#BE4B6C]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Kembali ke Halaman Sheril</span>
        </button>
        <span className="font-serif text-lg font-semibold text-[#2D1F1D]">Khusus Owner</span>
      </header>

      <main className="relative z-10 mx-auto my-12 w-full max-w-md">
        <div className="rounded-2xl border border-[#EFE0DC] bg-white p-7 shadow-sm sm:p-8">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#FCEEEF] text-[#BE4B6C]">
            {status.setupRequired ? <KeyRound className="h-5 w-5" /> : <Lock className="h-5 w-5" />}
          </div>

          {status.setupRequired ? (
            <>
              <h1 className="mt-5 font-serif text-3xl font-semibold text-[#2D1F1D]">
                Atur Password Admin
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-[#66524F]">
                Pengaturan pertama kali untuk mengamankan halaman Khusus Owner. Hanya pemegang password ini yang dapat mengubah foto, lagu, surat, kuis, dan membaca harapan Sheril.
              </p>

              <form onSubmit={handleSetup} className="mt-6 space-y-4">
                <div>
                  <label htmlFor="setup-email" className="block text-xs font-medium text-[#66524F]">
                    Email Admin (opsional)
                  </label>
                  <input
                    id="setup-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="nama@email.com"
                    className="mt-1.5 w-full rounded-lg border border-[#E8D5D0] bg-[#FDF6F5] px-3.5 py-2.5 text-sm text-[#2D1F1D] outline-none transition focus:border-[#BE4B6C] focus:ring-2 focus:ring-[#BE4B6C]/15"
                  />
                </div>
                <div>
                  <label htmlFor="setup-password" className="block text-xs font-medium text-[#66524F]">
                    Password Admin Baru
                  </label>
                  <input
                    id="setup-password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimal 6 karakter"
                    required
                    className="mt-1.5 w-full rounded-lg border border-[#E8D5D0] bg-[#FDF6F5] px-3.5 py-2.5 text-sm text-[#2D1F1D] outline-none transition focus:border-[#BE4B6C] focus:ring-2 focus:ring-[#BE4B6C]/15"
                  />
                </div>
                <div>
                  <label htmlFor="setup-confirm" className="block text-xs font-medium text-[#66524F]">
                    Ulangi Password
                  </label>
                  <input
                    id="setup-confirm"
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Ketik ulang password"
                    required
                    className="mt-1.5 w-full rounded-lg border border-[#E8D5D0] bg-[#FDF6F5] px-3.5 py-2.5 text-sm text-[#2D1F1D] outline-none transition focus:border-[#BE4B6C] focus:ring-2 focus:ring-[#BE4B6C]/15"
                  />
                </div>
                {error && (
                  <p className="text-xs font-medium text-[#BE4B6C]" role="alert">
                    {error}
                  </p>
                )}
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full cursor-pointer rounded-lg bg-[#BE4B6C] px-5 py-2.5 text-sm font-medium text-white transition hover:bg-[#A23A58] disabled:opacity-60"
                >
                  {submitting ? 'Menyimpan...' : 'Simpan & Masuk ke Admin'}
                </button>
              </form>
            </>
          ) : (
            <>
              <h1 className="mt-5 font-serif text-3xl font-semibold text-[#2D1F1D]">
                Masuk Khusus Owner
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-[#66524F]">
                Khusus pembuat website untuk mengelola konten ulang tahun Sheril.
              </p>

              <form onSubmit={handleLogin} className="mt-6 space-y-4">
                {status.adminEmailConfigured && (
                  <div>
                    <label htmlFor="login-email" className="block text-xs font-medium text-[#66524F]">
                      Email Admin {status.adminEmailHint ? `(${status.adminEmailHint})` : ''}
                    </label>
                    <input
                      id="login-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="Masukkan email admin"
                      required
                      className="mt-1.5 w-full rounded-lg border border-[#E8D5D0] bg-[#FDF6F5] px-3.5 py-2.5 text-sm text-[#2D1F1D] outline-none transition focus:border-[#BE4B6C] focus:ring-2 focus:ring-[#BE4B6C]/15"
                    />
                  </div>
                )}
                <div>
                  <label htmlFor="login-password" className="block text-xs font-medium text-[#66524F]">
                    Password / PIN Admin
                  </label>
                  <input
                    id="login-password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Masukkan password admin"
                    required
                    className="mt-1.5 w-full rounded-lg border border-[#E8D5D0] bg-[#FDF6F5] px-3.5 py-2.5 text-sm text-[#2D1F1D] outline-none transition focus:border-[#BE4B6C] focus:ring-2 focus:ring-[#BE4B6C]/15"
                  />
                </div>
                {error && (
                  <p className="text-xs font-medium text-[#BE4B6C]" role="alert">
                    {error}
                  </p>
                )}
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full cursor-pointer rounded-lg bg-[#BE4B6C] px-5 py-2.5 text-sm font-medium text-white transition hover:bg-[#A23A58] disabled:opacity-60"
                >
                  {submitting ? 'Memeriksa...' : 'Masuk'}
                </button>
              </form>
            </>
          )}
        </div>
      </main>

      <footer className="mx-auto w-full max-w-4xl border-t border-[#EFE0DC] pt-5 text-center text-xs text-[#8B7470]">
        Akses perubahan konten dilindungi autentikasi server.
      </footer>
    </div>
  );
}
