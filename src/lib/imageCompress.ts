export interface CompressionResult {
  file: File;
  originalBytes: number;
  compressedBytes: number;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

/**
 * Compresses JPG/PNG/WebP images client-side using canvas to keep uploads lightweight (<= ~800KB).
 */
export async function compressImageFile(file: File, maxWidth = 1600, targetMaxBytes = 820 * 1024): Promise<CompressionResult> {
  if (!file.type.startsWith('image/') || file.size <= 350 * 1024) {
    return { file, originalBytes: file.size, compressedBytes: file.size };
  }

  return new Promise((resolve) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);

    img.onload = async () => {
      URL.revokeObjectURL(objectUrl);
      try {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve({ file, originalBytes: file.size, compressedBytes: file.size });
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);

        let quality = 0.84;
        let blob: Blob | null = null;
        while (quality >= 0.48) {
          blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/webp', quality));
          if (!blob || blob.size <= targetMaxBytes) break;
          quality -= 0.12;
        }

        if (!blob || blob.size >= file.size) {
          resolve({ file, originalBytes: file.size, compressedBytes: file.size });
          return;
        }

        const cleanName = file.name.replace(/\.[^.]+$/, '') || 'foto';
        const compressedFile = new File([blob], `${cleanName}.webp`, { type: 'image/webp' });
        resolve({
          file: compressedFile,
          originalBytes: file.size,
          compressedBytes: compressedFile.size,
        });
      } catch {
        resolve({ file, originalBytes: file.size, compressedBytes: file.size });
      }
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve({ file, originalBytes: file.size, compressedBytes: file.size });
    };

    img.src = objectUrl;
  });
}
