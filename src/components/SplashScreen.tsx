import React, { useState } from 'react';
import ngabeanSplashImg from '../assets/images/ngabean_rt04_kampung_3d_1798518186282.jpg';
import { ShieldLogoIcon } from './Icons';

interface SplashScreenProps {
  onFinish: () => void;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({ onFinish }) => {
  const [exiting, setExiting] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

  const handleContinue = () => {
    if (exiting) return;
    setExiting(true);
    window.setTimeout(onFinish, 240);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Pembukaan Pemilihan Ketua RT 04 RW 04 Ngabean"
      className={`fixed inset-0 z-50 overflow-hidden bg-[#050a14] transition-opacity duration-300 ease-out ${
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

      {/* Measured contrast scrim so foreground typography and CTA remain crisp */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(to top, rgba(4, 9, 20, 0.96) 0%, rgba(4, 9, 20, 0.72) 28%, rgba(4, 9, 20, 0.16) 56%, rgba(4, 9, 20, 0.30) 100%)',
        }}
        aria-hidden="true"
      />

      {/* Bottom Title Lockup & Manual CTA */}
      <div className="absolute inset-x-0 bottom-0 z-10 px-6 pb-10 md:px-12 md:pb-14">
        <div className="max-w-3xl mx-auto text-center space-y-2.5 splash-fade-in">
          <div className="inline-flex items-center gap-2 text-xs md:text-sm font-bold tracking-[0.16em] uppercase text-amber-300 drop-shadow-[0_1px_6px_rgba(0,0,0,0.9)]">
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

          <div className="pt-4 flex justify-center">
            <button
              type="button"
              onClick={handleContinue}
              className="px-8 py-3 min-h-[46px] rounded-xl text-sm md:text-base font-extrabold tracking-wide text-slate-950 bg-amber-400 hover:bg-amber-300 active:scale-[0.98] shadow-xl shadow-black/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-200 transition-all whitespace-nowrap shrink-0 cursor-pointer"
            >
              Masuk
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
