/**
 * Utility to process and compress uploaded field damage photos
 * Resizes images to max 1200px width/height and compresses to JPEG ~75-80% quality
 * for fast loading and persistent storage in localStorage / Google Apps Script.
 */

export function compressAndEncodeImage(file: File, maxDimension = 1200, quality = 0.78): Promise<string> {
  return new Promise((resolve, reject) => {
    // If not an image, return error
    if (!file.type.startsWith('image/')) {
      reject(new Error('File yang dipilih bukan gambar valid.'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.onload = (e) => {
      const result = e.target?.result as string;
      if (!result) {
        reject(new Error('Gambar kosong.'));
        return;
      }

      // Create an image object to calculate dimensions and draw on canvas
      const img = new Image();
      img.onerror = () => {
        // Fallback to original data URI if image decode fails
        resolve(result);
      };
      img.onload = () => {
        try {
          let { width, height } = img;

          // Scale down if larger than maxDimension
          if (width > maxDimension || height > maxDimension) {
            if (width > height) {
              height = Math.round((height * maxDimension) / width);
              width = maxDimension;
            } else {
              width = Math.round((width * maxDimension) / height);
              height = maxDimension;
            }
          }

          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;

          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(result);
            return;
          }

          // Fill white background (useful for transparent PNGs converted to JPEG)
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, width, height);

          // Draw image
          ctx.drawImage(img, 0, 0, width, height);

          // Export compressed data URI
          const compressedDataUri = canvas.toDataURL('image/jpeg', quality);
          resolve(compressedDataUri);
        } catch {
          // If canvas tainted or fails, fallback to raw data
          resolve(result);
        }
      };
      img.src = result;
    };

    reader.readAsDataURL(file);
  });
}
