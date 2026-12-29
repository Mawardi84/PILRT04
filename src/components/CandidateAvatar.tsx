import React, { useRef, useState } from 'react';
import {
  getCandidateInitials,
  getCandidatePalette,
  lookupCandidatePhoto,
  resizeImageFileToDataUrl,
} from '../utils/avatar';
import { CameraIcon, CloseIcon } from './Icons';

interface CandidateAvatarProps {
  name: string;
  photos: Record<string, string>;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  isGold?: boolean;
  editable?: boolean;
  onUploadPhoto?: (name: string, dataUrl: string) => void;
  onRemovePhoto?: (name: string) => void;
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<CandidateAvatarProps['size']>, string> = {
  xs: 'w-6 h-6 text-[10px]',
  sm: 'w-9 h-9 text-xs',
  md: 'w-11 h-11 text-sm',
  lg: 'w-14 h-14 text-base',
  xl: 'w-28 h-28 md:w-32 md:h-32 text-3xl md:text-4xl',
};

export const CandidateAvatar: React.FC<CandidateAvatarProps> = ({
  name,
  photos,
  size = 'md',
  isGold = false,
  editable = false,
  onUploadPhoto,
  onRemovePhoto,
  className = '',
}) => {
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploadError, setUploadError] = useState(false);

  const photoUrl = lookupCandidatePhoto(photos, name);
  const initials = getCandidateInitials(name);
  const palette = getCandidatePalette(name);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !onUploadPhoto) return;
    if (!file.type.startsWith('image/')) {
      setUploadError(true);
      window.setTimeout(() => setUploadError(false), 2000);
      return;
    }
    try {
      const resized = await resizeImageFileToDataUrl(file, 180);
      onUploadPhoto(name, resized);
      setUploadError(false);
    } catch {
      setUploadError(true);
      window.setTimeout(() => setUploadError(false), 2000);
    }
  };

  return (
    <div className={`relative inline-flex shrink-0 group ${className}`}>
      <div
        className={`${SIZE_CLASSES[size]} rounded-full overflow-hidden flex items-center justify-center font-extrabold tracking-tight select-none shrink-0 ${
          isGold ? 'ring-2 ring-amber-400/90' : ''
        }`}
        style={
          photoUrl
            ? { backgroundColor: '#0f172a' }
            : {
                background: palette.bg,
                color: palette.fg,
                boxShadow: isGold ? undefined : `0 0 0 1px ${palette.ring}`,
              }
        }
        aria-label={photoUrl ? `Foto ${name}` : `Monogram ${name}`}
      >
        {photoUrl ? (
          <img
            src={photoUrl}
            alt={name}
            className="w-full h-full object-cover"
          />
        ) : (
          <span>{initials}</span>
        )}
      </div>

      {editable && onUploadPhoto && (
        <>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            onChange={(e) => void handleFileChange(e)}
            className="hidden"
            aria-label={`Unggah foto calon ${name}`}
          />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            title={uploadError ? 'Gagal memuat foto' : photoUrl ? `Ganti foto ${name}` : `Unggah foto ${name}`}
            aria-label={`Ganti foto ${name}`}
            className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full flex items-center justify-center border border-white/40 cursor-pointer shadow-sm transition-transform hover:scale-110"
            style={{
              backgroundColor: uploadError ? 'var(--accent-red)' : 'var(--accent-blue)',
              color: '#ffffff',
            }}
          >
            <CameraIcon className="w-2.5 h-2.5" />
          </button>

          {photoUrl && onRemovePhoto && (
            <button
              type="button"
              onClick={() => onRemovePhoto(name)}
              title={`Hapus foto ${name}`}
              aria-label={`Hapus foto ${name}`}
              className="absolute -top-1 -right-1 w-4 h-4 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity cursor-pointer shadow-sm"
              style={{
                backgroundColor: 'var(--accent-red)',
                color: '#ffffff',
              }}
            >
              <CloseIcon className="w-2.5 h-2.5" />
            </button>
          )}
        </>
      )}
    </div>
  );
};
