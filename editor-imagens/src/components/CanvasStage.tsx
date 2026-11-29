import Konva from 'konva';
import { Fragment, useEffect, useRef, useState } from 'react';
import { Circle, Ellipse, Group, Image as KImage, Layer as KLayer, Rect, Stage, Text, Transformer } from 'react-konva';
import { addImageFromFile, stageRefs } from '../lib/layers';
import { cloneCanvas, eraseDab, magicErase, restoreDab, strokeSegment } from '../lib/pixels';
import { useEditor } from '../store';
import type { ImageLayer, Layer } from '../types';

const MARGIN = 40;

export function CanvasStage() {
  const doc = useEditor((s) => s.doc);
  const layers = useEditor((s) => s.layers);
  const selectedId = useEditor((s) => s.selectedId);
  const tool = useEditor((s) => s.tool);
  const zoom = useEditor((s) => s.zoom);
  const brushSize = useEditor((s) => s.brushSize);

  const wrapRef = useRef<HTMLDivElement>(null);
  const layerRef = useRef<Konva.Layer>(null);
  const trRef = useRef<Konva.Transformer>(null);
  const cursorRef = useRef<Konva.Circle>(null);
  const nodes = useRef(new Map<string, Konva.Node>());
  const stroke = useRef<{ id: string; last: { x: number; y: number }; node: Konva.Node } | null>(null);
  const [size, setSize] = useState({ w: 800, h: 600 });
  const [dragOver, setDragOver] = useState(false);

  // Acompanha o tamanho da área de trabalho e ajusta o zoom para caber.
  useEffect(() => {
    const el = wrapRef.current!;
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    setSize({ w: el.clientWidth, h: el.clientHeight });
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    fitZoom();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [doc.width, doc.height, size.w > 0]);

  function fitZoom() {
    const el = wrapRef.current;
    if (!el) return;
    const z = Math.min((el.clientWidth - MARGIN * 2) / doc.width, (el.clientHeight - MARGIN * 2) / doc.height, 1);
    useEditor.getState().set({ zoom: Math.max(0.05, z) });
  }

  // Registra referências para exportação.
  useEffect(() => {
    stageRefs.layer = layerRef.current;
    stageRefs.overlay = [trRef.current!, cursorRef.current!];
  });

  // Redesenha quando as fontes web terminarem de carregar.
  useEffect(() => {
    document.fonts?.ready.then(() => layerRef.current?.batchDraw());
    const onLoad = () => layerRef.current?.batchDraw();
    document.fonts?.addEventListener?.('loadingdone', onLoad);
    return () => document.fonts?.removeEventListener?.('loadingdone', onLoad);
  }, []);

  // Liga o Transformer à camada selecionada.
  useEffect(() => {
    const tr = trRef.current;
    if (!tr) return;
    const sel = layers.find((l) => l.id === selectedId);
    const node = selectedId ? nodes.current.get(selectedId) : undefined;
    if (tool === 'select' && sel && node && sel.visible && !sel.locked) tr.nodes([node]);
    else tr.nodes([]);
    tr.getLayer()?.batchDraw();
  }, [selectedId, layers, tool]);

  const stageW = Math.max(size.w, doc.width * zoom + MARGIN * 2);
  const stageH = Math.max(size.h, doc.height * zoom + MARGIN * 2);
  const ox = Math.round((stageW - doc.width * zoom) / 2);
  const oy = Math.round((stageH - doc.height * zoom) / 2);

  /** Converte a posição do ponteiro para coordenadas de pixel da imagem. */
  function toLocal(node: Konva.Node) {
    const pos = node.getStage()!.getPointerPosition();
    if (!pos) return null;
    return node.getAbsoluteTransform().copy().invert().point(pos);
  }

  function brushRadiusFor(node: Konva.Node) {
    // brushSize está em pixels do documento; converte para pixels da imagem.
    const s = node.getAbsoluteScale();
    return (brushSize / 2) * (zoom / Math.max(0.0001, Math.abs(s.x)));
  }

  function targetImage(e: Konva.KonvaEventObject<PointerEvent>): ImageLayer | null {
    const st = useEditor.getState();
    const sel = st.layers.find((l) => l.id === st.selectedId);
    if (sel && sel.type === 'image' && sel.visible && !sel.locked) return sel;
    const hit = st.layers.find((l) => l.id === e.target.id());
    if (hit && hit.type === 'image' && !hit.locked) {
      st.select(hit.id);
      return hit;
    }
    return null;
  }

  function paintAt(layer: ImageLayer, node: Konva.Node, from: { x: number; y: number }, to: { x: number; y: number }) {
    const { brushHardness, tool: t } = useEditor.getState();
    const ctx = layer.canvas.getContext('2d')!;
    const r = brushRadiusFor(node);
    const dab = t === 'restore'
      ? (x: number, y: number) => restoreDab(ctx, layer.original, x, y, r, brushHardness)
      : (x: number, y: number) => eraseDab(ctx, x, y, r, brushHardness);
    if (from === to) dab(to.x, to.y);
    else strokeSegment(from, to, r, dab);
    node.getLayer()?.batchDraw();
  }

  function onPointerDown(e: Konva.KonvaEventObject<PointerEvent>) {
    const st = useEditor.getState();
    if (st.tool === 'select') {
      if (e.target === e.target.getStage() || e.target.name() === 'background') st.select(null);
      return;
    }
    const layer = targetImage(e);
    if (!layer) return;
    const node = nodes.current.get(layer.id);
    if (!node) return;
    const p = toLocal(node);
    if (!p) return;

    if (st.tool === 'wand') {
      const out = magicErase(layer.canvas, p.x, p.y, st.wandTolerance, st.wandContiguous);
      if (out) st.updateLayer(layer.id, { canvas: out });
      return;
    }

    // Início do traço: copia o canvas (o anterior fica no histórico para desfazer).
    const working = cloneCanvas(layer.canvas);
    st.updateLayer(layer.id, { canvas: working });
    const updated = useEditor.getState().layers.find((l) => l.id === layer.id) as ImageLayer;
    stroke.current = { id: layer.id, last: p, node };
    paintAt(updated, node, p, p);
  }

  function onPointerMove() {
    const stage = layerRef.current?.getStage();
    const cursor = cursorRef.current;
    const pos = stage?.getPointerPosition();
    if (cursor && pos) {
      const brushTool = tool === 'erase' || tool === 'restore';
      cursor.visible(brushTool);
      if (brushTool) cursor.position({ x: (pos.x - ox) / zoom, y: (pos.y - oy) / zoom });
      cursor.getLayer()?.batchDraw();
    }
    const s = stroke.current;
    if (!s) return;
    const layer = useEditor.getState().layers.find((l) => l.id === s.id) as ImageLayer | undefined;
    if (!layer) return;
    const p = toLocal(s.node);
    if (!p) return;
    paintAt(layer, s.node, s.last, p);
    s.last = p;
  }

  function endStroke() {
    if (stroke.current) {
      stroke.current = null;
      // força re-render da miniatura no painel de camadas
      useEditor.getState().set({ layers: [...useEditor.getState().layers] });
    }
  }

  function onPointerLeave() {
    cursorRef.current?.visible(false);
    cursorRef.current?.getLayer()?.batchDraw();
  }

  function onWheel(e: Konva.KonvaEventObject<WheelEvent>) {
    if (!e.evt.ctrlKey && !e.evt.metaKey) return;
    e.evt.preventDefault();
    const z = useEditor.getState().zoom * (e.evt.deltaY < 0 ? 1.1 : 1 / 1.1);
    useEditor.getState().set({ zoom: Math.min(8, Math.max(0.05, z)) });
  }

  function renderLayer(l: Layer) {
    const selectMode = tool === 'select';
    const common = {
      id: l.id,
      x: l.x,
      y: l.y,
      rotation: l.rotation,
      scaleX: l.scaleX,
      scaleY: l.scaleY,
      opacity: l.opacity,
      visible: l.visible,
      listening: !l.locked,
      draggable: selectMode && !l.locked,
      ref: (n: Konva.Node | null) => {
        if (n) nodes.current.set(l.id, n);
        else nodes.current.delete(l.id);
      },
      onPointerDown: () => {
        if (useEditor.getState().tool === 'select') useEditor.getState().select(l.id);
      },
      onDragEnd: (e: Konva.KonvaEventObject<DragEvent>) =>
        useEditor.getState().updateLayer(l.id, { x: e.target.x(), y: e.target.y() }),
      onTransformEnd: (e: Konva.KonvaEventObject<Event>) => {
        const n = e.target;
        useEditor.getState().updateLayer(l.id, {
          x: n.x(),
          y: n.y(),
          rotation: n.rotation(),
          scaleX: n.scaleX(),
          scaleY: n.scaleY(),
        });
      },
    };

    switch (l.type) {
      case 'image':
        return <KImage {...common} image={l.canvas} width={l.canvas.width} height={l.canvas.height} />;
      case 'text':
        return (
          <Text
            {...common}
            text={l.text}
            fontSize={l.fontSize}
            fontFamily={l.fontFamily}
            fontStyle={l.fontStyle}
            fill={l.fill}
            align={l.align}
            stroke={l.strokeWidth > 0 ? l.stroke : undefined}
            strokeWidth={l.strokeWidth}
            fillAfterStrokeEnabled
            lineHeight={1.15}
            onDblClick={() => document.getElementById('text-input')?.focus()}
            onDblTap={() => document.getElementById('text-input')?.focus()}
          />
        );
      case 'rect':
        return (
          <Rect
            {...common}
            width={l.width}
            height={l.height}
            fill={l.fill}
            stroke={l.strokeWidth > 0 ? l.stroke : undefined}
            strokeWidth={l.strokeWidth}
            cornerRadius={l.cornerRadius}
          />
        );
      case 'ellipse':
        return (
          <Ellipse
            {...common}
            radiusX={l.width / 2}
            radiusY={l.height / 2}
            fill={l.fill}
            stroke={l.strokeWidth > 0 ? l.stroke : undefined}
            strokeWidth={l.strokeWidth}
          />
        );
    }
  }

  const cursorClass = tool === 'select' ? '' : tool === 'wand' ? 'cursor-wand' : 'cursor-brush';

  return (
    <div
      ref={wrapRef}
      className={`stage-wrap ${cursorClass} ${dragOver ? 'drag-over' : ''}`}
      onDragOver={(e) => {
        e.preventDefault();
        setDragOver(true);
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={async (e) => {
        e.preventDefault();
        setDragOver(false);
        for (const f of Array.from(e.dataTransfer.files)) {
          if (f.type.startsWith('image/')) await addImageFromFile(f, f.name);
        }
      }}
    >
      <div
        className={`doc-shadow ${doc.transparent ? 'checker' : ''}`}
        style={{ left: ox, top: oy, width: doc.width * zoom, height: doc.height * zoom }}
      />
      <Stage
        width={stageW}
        height={stageH}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endStroke}
        onPointerLeave={() => {
          endStroke();
          onPointerLeave();
        }}
        onWheel={onWheel}
      >
        <KLayer ref={layerRef} x={ox} y={oy} scaleX={zoom} scaleY={zoom}>
          <Group clipX={0} clipY={0} clipWidth={doc.width} clipHeight={doc.height}>
            <Rect
              name="background"
              width={doc.width}
              height={doc.height}
              fill={doc.transparent ? 'rgba(0,0,0,0)' : doc.background}
            />
            {layers.map((l) => (
              <Fragment key={l.id}>{renderLayer(l)}</Fragment>
            ))}
          </Group>
          <Transformer
            ref={trRef}
            rotationSnaps={[0, 45, 90, 135, 180, 225, 270, 315]}
            anchorSize={10}
            anchorCornerRadius={5}
            borderStroke="#7d2ae8"
            anchorStroke="#7d2ae8"
            ignoreStroke
            keepRatio
            boundBoxFunc={(oldBox, newBox) => (Math.abs(newBox.width) < 5 || Math.abs(newBox.height) < 5 ? oldBox : newBox)}
          />
          <Circle
            ref={cursorRef}
            radius={brushSize / 2}
            stroke="#ffffff"
            strokeWidth={1.5 / zoom}
            shadowColor="#000"
            shadowBlur={2}
            shadowOpacity={0.8}
            listening={false}
            visible={false}
          />
        </KLayer>
      </Stage>
      {dragOver && <div className="drop-hint">Solte a imagem aqui</div>}
    </div>
  );
}
