// Operações de pixel sobre canvases das camadas de imagem.

export function createCanvas(w: number, h: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
}

export function cloneCanvas(src: HTMLCanvasElement): HTMLCanvasElement {
  const c = createCanvas(src.width, src.height);
  c.getContext('2d')!.drawImage(src, 0, 0);
  return c;
}

function brushGradient(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, hardness: number) {
  const inner = r * Math.min(Math.max(hardness, 0), 0.97);
  const g = ctx.createRadialGradient(x, y, inner, x, y, r);
  g.addColorStop(0, 'rgba(0,0,0,1)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  return g;
}

/** Apaga um "carimbo" circular (borracha). */
export function eraseDab(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, hardness: number) {
  ctx.save();
  ctx.globalCompositeOperation = 'destination-out';
  ctx.fillStyle = brushGradient(ctx, x, y, r, hardness);
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

const scratch = document.createElement('canvas');

/** Pinta de volta os pixels originais num carimbo circular (pincel Restaurar). */
export function restoreDab(
  ctx: CanvasRenderingContext2D,
  original: HTMLCanvasElement,
  x: number,
  y: number,
  r: number,
  hardness: number,
) {
  const size = Math.ceil(r * 2) + 2;
  const ox = Math.floor(x - r - 1);
  const oy = Math.floor(y - r - 1);
  scratch.width = size;
  scratch.height = size;
  const sc = scratch.getContext('2d')!;
  sc.clearRect(0, 0, size, size);
  sc.globalCompositeOperation = 'source-over';
  sc.drawImage(original, -ox, -oy);
  sc.globalCompositeOperation = 'destination-in';
  sc.fillStyle = brushGradient(sc, x - ox, y - oy, r, hardness);
  sc.fillRect(0, 0, size, size);
  ctx.save();
  ctx.globalCompositeOperation = 'source-over';
  ctx.drawImage(scratch, ox, oy);
  ctx.restore();
}

/** Aplica carimbos ao longo de um segmento para o traço ficar contínuo. */
export function strokeSegment(
  from: { x: number; y: number },
  to: { x: number; y: number },
  r: number,
  dab: (x: number, y: number) => void,
) {
  const dist = Math.hypot(to.x - from.x, to.y - from.y);
  const step = Math.max(1, r / 4);
  const n = Math.max(1, Math.ceil(dist / step));
  for (let i = 1; i <= n; i++) {
    const t = i / n;
    dab(from.x + (to.x - from.x) * t, from.y + (to.y - from.y) * t);
  }
}

/**
 * Varinha mágica: deixa transparentes os pixels de cor parecida com o pixel clicado.
 * tolerance: 0–100. contiguous: só a região conectada ao clique.
 */
export function magicErase(
  src: HTMLCanvasElement,
  sx: number,
  sy: number,
  tolerance: number,
  contiguous: boolean,
): HTMLCanvasElement | null {
  const w = src.width;
  const h = src.height;
  sx = Math.floor(sx);
  sy = Math.floor(sy);
  if (sx < 0 || sy < 0 || sx >= w || sy >= h) return null;

  const out = cloneCanvas(src);
  const ctx = out.getContext('2d', { willReadFrequently: true })!;
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  const seed = (sy * w + sx) * 4;
  if (d[seed + 3] === 0) return null;
  const r0 = d[seed], g0 = d[seed + 1], b0 = d[seed + 2];
  const maxDist = (tolerance / 100) * 441.7; // 441.7 = distância máxima em RGB
  const max2 = maxDist * maxDist;
  // Faixa estreita acima da tolerância, usada só na borda, para não deixar serrilhado.
  const softDist = maxDist * 1.15 + 2;
  const soft2 = softDist * softDist;

  const dist2At = (p: number) => {
    const dr = d[p] - r0, dg = d[p + 1] - g0, db = d[p + 2] - b0;
    return dr * dr + dg * dg + db * db;
  };
  const isCore = (i: number) => d[i * 4 + 3] > 0 && dist2At(i * 4) <= max2;

  // 1) Marca os pixels a apagar por completo.
  const mask = new Uint8Array(w * h);
  if (!contiguous) {
    for (let i = 0; i < w * h; i++) if (isCore(i)) mask[i] = 1;
  } else {
    const visited = new Uint8Array(w * h);
    const stack = new Int32Array(w * h);
    let top = 0;
    stack[top++] = sy * w + sx;
    visited[sy * w + sx] = 1;
    while (top > 0) {
      const i = stack[--top];
      if (!isCore(i)) continue;
      mask[i] = 1;
      const x = i % w;
      const y = (i - x) / w;
      if (x > 0 && !visited[i - 1]) { visited[i - 1] = 1; stack[top++] = i - 1; }
      if (x < w - 1 && !visited[i + 1]) { visited[i + 1] = 1; stack[top++] = i + 1; }
      if (y > 0 && !visited[i - w]) { visited[i - w] = 1; stack[top++] = i - w; }
      if (y < h - 1 && !visited[i + w]) { visited[i + w] = 1; stack[top++] = i + w; }
    }
  }

  // 2) Suaviza só a primeira linha de pixels encostada na área apagada
  //    (nunca o interior do objeto).
  for (let i = 0; i < w * h; i++) {
    if (mask[i]) continue;
    const x = i % w;
    const touches =
      (x > 0 && mask[i - 1]) || (x < w - 1 && mask[i + 1]) || (i >= w && mask[i - w]) || (i + w < w * h && mask[i + w]);
    if (!touches) continue;
    const p = i * 4;
    const dist2 = dist2At(p);
    if (dist2 <= soft2) {
      const t = (Math.sqrt(dist2) - maxDist) / (softDist - maxDist);
      d[p + 3] = Math.round(d[p + 3] * Math.min(1, Math.max(0.35, t)));
    }
  }
  for (let i = 0; i < w * h; i++) if (mask[i]) d[i * 4 + 3] = 0;

  ctx.putImageData(img, 0, 0);
  return out;
}

/** Recorta as bordas totalmente transparentes. Retorna o canvas recortado e o deslocamento. */
export function trimTransparent(src: HTMLCanvasElement) {
  const w = src.width, h = src.height;
  const d = src.getContext('2d', { willReadFrequently: true })!.getImageData(0, 0, w, h).data;
  let minX = w, minY = h, maxX = -1, maxY = -1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (d[(y * w + x) * 4 + 3] > 0) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < 0) return null;
  return { x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1 };
}

export function cropCanvas(src: HTMLCanvasElement, r: { x: number; y: number; w: number; h: number }) {
  const c = createCanvas(r.w, r.h);
  c.getContext('2d')!.drawImage(src, -r.x, -r.y);
  return c;
}

const MAX_SIDE = 4096;

/** Lê um arquivo de imagem para um canvas (reduz imagens muito grandes). */
export async function fileToCanvas(file: Blob): Promise<HTMLCanvasElement> {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(bmp.width, bmp.height));
  const c = createCanvas(bmp.width * scale, bmp.height * scale);
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(bmp, 0, 0, c.width, c.height);
  bmp.close();
  return c;
}

/** Remove o fundo com IA rodando no navegador (o modelo é baixado na primeira vez). */
export async function aiRemoveBackground(
  src: HTMLCanvasElement,
  onProgress: (message: string, progress?: number) => void,
): Promise<HTMLCanvasElement> {
  onProgress('Carregando modelo de IA…');
  const { removeBackground } = await import('@imgly/background-removal');
  const blob = await new Promise<Blob>((res, rej) =>
    src.toBlob((b) => (b ? res(b) : rej(new Error('Falha ao ler imagem'))), 'image/png'),
  );
  const result = await removeBackground(blob, {
    output: { format: 'image/png' },
    progress: (key: string, current: number, total: number) => {
      const downloading = key.startsWith('fetch');
      onProgress(downloading ? 'Baixando modelo de IA (só na 1ª vez)…' : 'Removendo fundo…', total ? current / total : undefined);
    },
  });
  onProgress('Finalizando…');
  const bmp = await createImageBitmap(result);
  const out = createCanvas(src.width, src.height);
  out.getContext('2d')!.drawImage(bmp, 0, 0, out.width, out.height);
  bmp.close();
  return out;
}

export function downloadDataUrl(url: string, filename: string) {
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
}
