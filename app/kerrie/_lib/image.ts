/**
 * Shrinks a chosen photo before it is stored, so localStorage (prototype)
 * or Drive (later) never receives a 12-megapixel original. Also drops EXIF
 * metadata such as GPS location, because the canvas re-encode discards it.
 */
export async function downscaleImage(file: File, maxSide = 1000, quality = 0.8): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const k = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const w = Math.round(bitmap.width * k);
  const h = Math.round(bitmap.height * k);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Couldn't read that image.");
  ctx.drawImage(bitmap, 0, 0, w, h);
  bitmap.close();
  return canvas.toDataURL("image/jpeg", quality);
}
