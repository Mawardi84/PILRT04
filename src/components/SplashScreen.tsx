import React, { useEffect, useState } from 'react';
import ngabeanSplashImg from '../assets/images/ngabean_splash_3d_1798517746849.jpg';
import { ShieldLogoIcon } from './Icons';

interface SplashScreenProps {
  onFinish: () => void;
  durationMs?: number;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({
  onFinish,
  durationMs = 2800,
}) => {
  const [exiting, setExiting] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    const exitTimer = window.setTimeout(() => {
      setExiting(true);
    }, durationMs);
    const doneTimer = window.setTimeout(() => {
      onFinish();
    }, durationMs + 420);

    return () => {
      window.clearTimeout(exitTimer);
      window.clearTimeout(doneTimer);
    };
  }, [durationMs, onFinish]);

  const handleSkip = () => {
    if (exiting) return;
    setExiting(true);
    window.setTimeout(onFinish, 220);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Pembukaan Pemilihan Ketua RT 04 RW 04 Ngabean"
      className={`fixed inset-0 z-50 overflow-hidden bg-[#050a14] transition-opacity duration-400 ease-out ${
        exiting ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Background 3D Chibi Illustration of Kampung Ngabean */}
      {!imgFailed ? (
        <img
          src={ngabeanSplashImg}
          alt="Ilustrasi 3D warga Kampung Ngabean RT 04 berkumpul ramah di pendopo pemilihan ketua RT"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="absolute inset-0 w-full h-full object-cover object-center splash-ken-burns"
        />
      ) : (
        <div
          className="absolute inset-0 flex items-center justify-center"
          style={{
            background:
              'radial-gradient(circle at 50% 35%, #1e3a8a 0%, #0b162c 55%, #040914 100%)',
          }}
        >
          <ShieldLogoIcon className="w-24 h-24 text-amber-400/80" />
        </div>
      )}

      {/* Measured contrast scrim so foreground typography remains crisp */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(to top, rgba(4, 9, 20, 0.94) 0%, rgba(4, 9, 20, 0.56) 28%, rgba(4, 9, 20, 0.14) 58%, rgba(4, 9, 20, 0.42) 100%)',
        }}
        aria-hidden="true"
      />

      {/* Top Skip Action */}
      <div className="relative z-10 flex justify-end p-5 md:p-7">
        <button
          type="button"
          onClick={handleSkip}
          className="px-4 py-2 min-h-[40px] rounded-lg text-xs font-bold tracking-wide text-slate-100 border border-white/25 bg-slate-950/55 backdrop-blur-sm hover:bg-slate-900/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          Lewati
        </button>
      </div>

      {/* Bottom Title Lockup */}
      <div className="absolute inset-x-0 bottom-0 z-10 px-6 pb-8 md:px-12 md:pb-12">
        <div className="max-w-3xl mx-auto text-center space-y-2 splash-fade-in">
          <div className="inline-flex items-center gap-2 text-xs md:text-sm font-bold tracking-[0.16em] uppercase text-amber-300">
            <ShieldLogoIcon className="w-4 h-4 shrink-0" />
            <span>Kampung Ngabean</span>
            <span aria-hidden="true">·</span>
            <span>RT 04 RW 04</span>
          </div>
          <h1
            className="text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight text-white leading-tight"
            style={{ textWrap: 'balance' }}
          >
            Pemilihan Ketua RT 04
          </h1>
          <p className="text-xs sm:text-sm md:text-base font-medium text-slate-200/90">
            Kelurahan Gunungpati · Kecamatan Gunungpati · Kota Semarang
          </p>

          <div
            className="mx-auto mt-5 max-w-xs h-1 rounded-full overflow-hidden bg-white/20"
            aria-hidden="true"
          >
            <div
              className="h-full w-full splash-progress-fill"
              style={{
                background: 'linear-gradient(90deg, #f59e0b 0%, #38bdf8 100%)',
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
