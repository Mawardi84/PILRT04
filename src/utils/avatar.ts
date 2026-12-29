const AVATAR_PALETTES: Array<{ bg: string; fg: string; ring: string }> = [
  { bg: 'linear-gradient(135deg, #0284c7, #0369a1)', fg: '#ffffff', ring: 'rgba(56, 189, 248, 0.5)' },
  { bg: 'linear-gradient(135deg, #059669, #047857)', fg: '#ffffff', ring: 'rgba(52, 211, 153, 0.5)' },
  { bg: 'linear-gradient(135deg, #d97706, #b45309)', fg: '#ffffff', ring: 'rgba(251, 191, 36, 0.5)' },
  { bg: 'linear-gradient(135deg, #4f46e5, #3730a3)', fg: '#ffffff', ring: 'rgba(129, 140, 248, 0.5)' },
  { bg: 'linear-gradient(135deg, #0d9488, #0f766e)', fg: '#ffffff', ring: 'rgba(45, 212, 191, 0.5)' },
  { bg: 'linear-gradient(135deg, #be123c, #9f1239)', fg: '#ffffff', ring: 'rgba(251, 113, 133, 0.5)' },
  { bg: 'linear-gradient(135deg, #2563eb, #1e40af)', fg: '#ffffff', ring: 'rgba(96, 165, 250, 0.5)' },
  { bg: 'linear-gradient(135deg, #7c3aed, #5b21b6)', fg: '#ffffff', ring: 'rgba(167, 139, 250, 0.5)' },
];

export function normalizePhotoKey(candidateName: string): string {
  return candidateName.trim().replace(/\s+/g, ' ').toLowerCase();
}

export function getCandidateInitials(name: string): string {
  const cleaned = name
    .trim()
    .replace(/^(H\.?|Hj\.?|Dr\.?|Drs\.?|Ir\.?|Pak|Bu|Bpk\.?|Ibu)\s+/i, '')
    .trim();
  const parts = (cleaned || name.trim()).split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ''}${parts[1][0] ?? ''}`.toUpperCase();
}

export function getCandidatePalette(name: string): { bg: string; fg: string; ring: string } {
  const key = normalizePhotoKey(name);
  let hash = 0;
  for (let i = 0; i < key.length; i += 1) {
    hash = (hash * 31 + key.charCodeAt(i)) >>> 0;
  }
  return AVATAR_PALETTES[hash % AVATAR_PALETTES.length];
}

export function lookupCandidatePhoto(
  photos: Record<string, string>,
  candidateName: string
): string | null {
  const key = normalizePhotoKey(candidateName);
  const val = photos[key];
  if (typeof val === 'string' && /^data:image\/(png|jpeg|jpg|webp|gif);base64,/i.test(val)) {
    return val;
  }
  return null;
}

export function resizeImageFileToDataUrl(file: File, maxSize = 180): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl) {
        reject(new Error('Isi gambar kosong.'));
        return;
      }
      const img = new Image();
      img.onerror = () => reject(new Error('Format gambar tidak didukung.'));
      img.onload = () => {
        const size = Math.min(maxSize, Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(dataUrl);
          return;
        }
        // Center-crop square cover
        const scale = Math.max(size / img.width, size / img.height);
        const drawW = img.width * scale;
        const drawH = img.height * scale;
        const offsetX = (size - drawW) / 2;
        const offsetY = (size - drawH) / 2;
        ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
        const compressed = canvas.toDataURL('image/jpeg', 0.82);
        resolve(compressed);
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}
