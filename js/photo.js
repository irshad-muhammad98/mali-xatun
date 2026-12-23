// بچووککردنەوەی وێنە پێش هەڵگرتن، تا شوێنی مۆبایلەکە پڕ نەبێت.

function shrink(img, max, quality) {
  const ratio = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(img.naturalWidth * ratio));
  canvas.height = Math.max(1, Math.round(img.naturalHeight * ratio));
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', quality);
}

/** لە فایلێکەوە وێنەی گەورە و وێنەی بچووک دروست دەکات. */
export async function readPhoto(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    return { full: shrink(img, 1200, 0.82), thumb: shrink(img, 420, 0.75) };
  } finally {
    URL.revokeObjectURL(url);
  }
}
