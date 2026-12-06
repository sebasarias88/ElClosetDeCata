/**
 * Resizes and converts an uploaded photo to WebP in the browser,
 * so the owner never has to optimize images by hand.
 * Returns a large version (1100px) and a thumbnail (480px).
 */
export async function optimizeImage(file: File): Promise<{ src: string; sm: string; savedPct: number }> {
  const bmp = await createImageBitmap(file);
  const render = (maxW: number, quality: number) => {
    const scale = Math.min(1, maxW / bmp.width);
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bmp.width * scale);
    canvas.height = Math.round(bmp.height * scale);
    canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
    const webp = canvas.toDataURL("image/webp", quality);
    return webp.startsWith("data:image/webp") ? webp : canvas.toDataURL("image/jpeg", quality);
  };
  const src = render(1100, 0.8);
  const sm = render(480, 0.78);
  const bytes = Math.round((src.length * 3) / 4);
  return { src, sm, savedPct: Math.max(0, Math.round((1 - bytes / file.size) * 100)) };
}
