import type { DailyItem } from './islamicContent';

/** Draws a readable (solid dark background, no busy imagery) reminder card and returns it as a PNG blob. */
export async function renderReminderImage(item: DailyItem): Promise<Blob> {
  const W = 1080;
  const H = 1350;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas is not available');

  try {
    await document.fonts.load('48px Amiri');
  } catch {
    /* fall back to system serif */
  }

  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#0c1714');
  bg.addColorStop(1, '#13271f');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(214, 190, 120, 0.55)';
  ctx.lineWidth = 3;
  ctx.strokeRect(36, 36, W - 72, H - 72);

  ctx.textAlign = 'center';
  ctx.direction = 'rtl';
  ctx.fillStyle = '#f4efe2';

  const fontSize = item.arabic.length > 420 ? 36 : item.arabic.length > 220 ? 44 : 54;
  ctx.font = `${fontSize}px Amiri, 'Scheherazade New', serif`;
  const lines = wrap(ctx, item.arabic, W - 200);
  const lineH = fontSize * 1.75;
  const maxLines = Math.floor((H - 520) / lineH);
  const shown = lines.slice(0, maxLines);
  if (lines.length > maxLines) shown[shown.length - 1] += ' …';
  let y = 180 + Math.max(0, (H - 520 - shown.length * lineH) / 2);
  for (const line of shown) {
    ctx.fillText(line, W / 2, y);
    y += lineH;
  }

  ctx.direction = 'ltr';
  ctx.fillStyle = '#d6be78';
  ctx.font = "34px 'Cairo', 'DM Sans', sans-serif";
  const refLines = wrap(ctx, item.reference, W - 200).slice(0, 2);
  let ry = H - 250;
  for (const l of refLines) {
    ctx.fillText(l, W / 2, ry);
    ry += 46;
  }
  ctx.fillStyle = 'rgba(244, 239, 226, 0.6)';
  ctx.font = "26px 'DM Sans', sans-serif";
  ctx.fillText(`${item.sourceName.split('·')[0].trim()}  ·  REDORA`, W / 2, H - 100);

  return new Promise((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not create image'))), 'image/png');
  });
}

function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

export async function shareOrDownloadImage(blob: Blob, filename: string): Promise<'shared' | 'downloaded'> {
  const file = new File([blob], filename, { type: 'image/png' });
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
  if (nav.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return 'shared';
    } catch {
      /* user cancelled or share failed: fall through to download */
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
  return 'downloaded';
}

