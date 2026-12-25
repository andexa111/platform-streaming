/**
 * Mengompres dan mengecilkan dimensi gambar poster di sisi browser sebelum diunggah,
 * agar upload cepat dan tidak melewati batas body limit proxy Nginx (HTTP 413).
 */
export async function compressPosterFile(
  file: File,
  options: { maxWidth?: number; maxHeight?: number; maxBytes?: number } = {},
): Promise<File> {
  const maxWidth = options.maxWidth ?? 1200;
  const maxHeight = options.maxHeight ?? 1600;
  const maxBytes = options.maxBytes ?? 750 * 1024;

  if (typeof window === 'undefined' || file.size <= maxBytes) {
    return file;
  }

  let objectUrl: string | null = null;
  try {
    objectUrl = URL.createObjectURL(file);
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Gagal membaca gambar'));
      el.src = objectUrl!;
    });

    const srcW = img.naturalWidth || img.width;
    const srcH = img.naturalHeight || img.height;
    if (!srcW || !srcH) return file;

    const scale = Math.min(1, maxWidth / srcW, maxHeight / srcH);
    const targetW = Math.max(1, Math.round(srcW * scale));
    const targetH = Math.max(1, Math.round(srcH * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) return file;

    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, targetW, targetH);
    ctx.drawImage(img, 0, 0, targetW, targetH);

    const baseName = file.name.replace(/\.[^.]+$/, '') || 'poster';
    for (const quality of [0.85, 0.74, 0.62, 0.5]) {
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((b) => resolve(b), 'image/jpeg', quality),
      );
      if (!blob) continue;
      if (blob.size <= maxBytes || quality === 0.5) {
        return new File([blob], `${baseName}.jpg`, { type: 'image/jpeg' });
      }
    }

    return file;
  } catch {
    return file;
  } finally {
    if (objectUrl) {
      URL.revokeObjectURL(objectUrl);
    }
  }
}

