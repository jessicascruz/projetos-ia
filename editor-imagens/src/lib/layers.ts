import type Konva from 'konva';
import { newId, useEditor } from '../store';
import type { ImageLayer, ShapeLayer, TextLayer } from '../types';
import { createCanvas, downloadDataUrl, fileToCanvas } from './pixels';

const base = (name: string) => ({
  id: newId(),
  name,
  x: 0,
  y: 0,
  rotation: 0,
  scaleX: 1,
  scaleY: 1,
  opacity: 1,
  visible: true,
  locked: false,
});

export async function addImageFromFile(file: Blob, name = 'Imagem') {
  const canvas = await fileToCanvas(file);
  const { doc, addLayer } = useEditor.getState();
  const fit = Math.min(1, (doc.width * 0.8) / canvas.width, (doc.height * 0.8) / canvas.height);
  const layer: ImageLayer = {
    ...base(name.replace(/\.[^.]+$/, '') || 'Imagem'),
    type: 'image',
    canvas,
    original: canvas,
    scaleX: fit,
    scaleY: fit,
    x: (doc.width - canvas.width * fit) / 2,
    y: (doc.height - canvas.height * fit) / 2,
  };
  addLayer(layer);
  useEditor.getState().setTool('select');
}

export function addText() {
  const { doc, addLayer } = useEditor.getState();
  const fontSize = Math.round(doc.width / 12);
  const layer: TextLayer = {
    ...base('Texto'),
    type: 'text',
    text: 'Seu texto aqui',
    fontSize,
    fontFamily: 'Poppins',
    fontStyle: 'bold',
    fill: '#1f1f2e',
    align: 'center',
    stroke: '#000000',
    strokeWidth: 0,
    x: doc.width * 0.15,
    y: doc.height / 2 - fontSize / 2,
  };
  addLayer(layer);
  useEditor.getState().setTool('select');
}

export function addShape(type: 'rect' | 'ellipse') {
  const { doc, addLayer } = useEditor.getState();
  const size = Math.round(Math.min(doc.width, doc.height) / 3);
  const layer: ShapeLayer = {
    ...base(type === 'rect' ? 'Retângulo' : 'Círculo'),
    type,
    width: size,
    height: size,
    fill: type === 'rect' ? '#7d2ae8' : '#00c4cc',
    stroke: '#000000',
    strokeWidth: 0,
    cornerRadius: 0,
    // a elipse do Konva é posicionada pelo centro
    x: type === 'rect' ? (doc.width - size) / 2 : doc.width / 2,
    y: type === 'rect' ? (doc.height - size) / 2 : doc.height / 2,
  };
  addLayer(layer);
  useEditor.getState().setTool('select');
}

// Referência ao Stage para exportação.
export const stageRefs: { layer: Konva.Layer | null; overlay: Konva.Node[] } = { layer: null, overlay: [] };

/** Sugere fundo transparente quando o documento já é transparente ou alguma imagem teve pixels apagados. */
export function shouldExportTransparent() {
  const { doc, layers } = useEditor.getState();
  return doc.transparent || layers.some((l) => l.type === 'image' && l.visible && l.canvas !== l.original);
}

export function exportImage(format: 'png' | 'jpeg', scale: number, transparent: boolean) {
  const { doc, zoom } = useEditor.getState();
  const layer = stageRefs.layer;
  if (!layer) return;
  const background = transparent && format === 'png' ? layer.findOne('.background') : undefined;
  const hidden = [...stageRefs.overlay, ...(background ? [background] : [])].filter((n) => n.visible());
  hidden.forEach((n) => n.visible(false));
  const pos = layer.getAbsolutePosition();
  const rendered = layer.toCanvas({
    x: pos.x,
    y: pos.y,
    width: doc.width * zoom,
    height: doc.height * zoom,
    pixelRatio: scale / zoom,
  });
  hidden.forEach((n) => n.visible(true));
  layer.batchDraw();

  const out = createCanvas(doc.width * scale, doc.height * scale);
  const ctx = out.getContext('2d')!;
  if (format === 'jpeg') {
    ctx.fillStyle = doc.transparent ? '#ffffff' : doc.background;
    ctx.fillRect(0, 0, out.width, out.height);
  }
  ctx.drawImage(rendered, 0, 0, out.width, out.height);
  const url = out.toDataURL(format === 'png' ? 'image/png' : 'image/jpeg', 0.92);
  downloadDataUrl(url, `design.${format === 'png' ? 'png' : 'jpg'}`);
}
