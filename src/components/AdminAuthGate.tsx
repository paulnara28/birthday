import { useState } from 'react';
import { ArrowLeft, Lock, ShieldCheck } from 'lucide-react';
import { signInOwnerWithGoogle, signOutOwner } from '../lib/firebase';
import { isOwnerEmail } from '../lib/firestoreStore';
import { InteractiveButterflies } from './InteractiveButterflies';

interface AdminAuthGateProps {
  onAuthenticated: (email: string) => void | Promise<void>;
  onBackToSite: () => void;
  externalError?: string;
}

export function AdminAuthGate({
  onAuthenticated,
  onBackToSite,
  externalError,
}: AdminAuthGateProps) {
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleGoogleSignIn = async () => {
    setError('');
    setSubmitting(true);
    try {
      const user = await signInOwnerWithGoogle();
      if (!user.emailVerified || !isOwnerEmail(user.email)) {
        await signOutOwner();
        setError('Maaf akun Google tersebut bukan akun Owner yang memiliki akses ke halaman ini.');
        return;
      }
      await onAuthenticated(user.email || '');
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('popup-closed-by-user') || msg.includes('cancelled-popup-request')) {
        setError('Proses masuk dibatalkan. Silakan coba lagi.');
      } else if (msg.includes('popup-blocked')) {
        setError('Jendela login terblokir oleh browser. Izinkan popup lalu coba lagi.');
      } else {
        setError('Gagal masuk dengan Google. Pastikan koneksi stabil lalu coba kembali.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const visibleError = error || externalError;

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
            <Lock className="h-5 w-5" />
          </div>

          <h1 className="mt-5 font-serif text-3xl font-semibold text-[#2D1F1D]">
            Masuk Khusus Owner
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[#66524F]">
            Masuk memakai akun Google Owner untuk mengelola album kenangan dan musik serta kuis surat dan membaca doa yang masuk secara tersinkron di semua perangkat.
          </p>

          <div className="mt-6 space-y-4">
            {visibleError && (
              <p
                className="rounded-xl border border-[#F0CCD7] bg-[#FFF4F6] px-4 py-3 text-xs font-medium leading-relaxed text-[#A23A58]"
                role="alert"
              >
                {visibleError}
              </p>
            )}

            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={submitting}
              className="flex w-full cursor-pointer items-center justify-center gap-3 rounded-xl border border-[#E5CECA] bg-white px-5 py-3 text-sm font-medium text-[#2D1F1D] shadow-xs transition hover:border-[#BE4B6C] hover:bg-[#FFF9FA] disabled:opacity-60"
            >
              <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                />
              </svg>
              <span>{submitting ? 'Memverifikasi akun...' : 'Masuk dengan Google'}</span>
            </button>

            <div className="flex items-start gap-2.5 rounded-xl bg-[#FDF6F5] px-4 py-3 text-xs leading-relaxed text-[#7D6561]">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#BE4B6C]" />
              <span>
                Semua perubahan tersimpan aman di database cloud dan hanya akun Google Owner terverifikasi yang diizinkan mengakses panel ini.
              </span>
            </div>
          </div>
        </div>
      </main>

      <footer className="mx-auto w-full max-w-4xl border-t border-[#EFE0DC] pt-5 text-center text-xs text-[#8B7470]">
        Akses perubahan konten dilindungi autentikasi cloud dan aturan keamanan database.
      </footer>
    </div>
  );
}
