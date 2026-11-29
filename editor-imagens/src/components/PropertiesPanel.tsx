import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  Crop,
  Eraser,
  FlipHorizontal2,
  FlipVertical2,
  Italic,
  Paintbrush,
  RotateCcw,
  Sparkles,
  Wand2,
} from 'lucide-react';
import { aiRemoveBackground, cropCanvas, trimTransparent } from '../lib/pixels';
import { selectedLayer, useEditor } from '../store';
import type { ImageLayer, Layer, ShapeLayer, TextLayer } from '../types';

const PRESETS = [
  { label: 'Post Instagram (1080×1080)', w: 1080, h: 1080 },
  { label: 'Story / Reels (1080×1920)', w: 1080, h: 1920 },
  { label: 'Post retrato (1080×1350)', w: 1080, h: 1350 },
  { label: 'Apresentação 16:9 (1920×1080)', w: 1920, h: 1080 },
  { label: 'Capa YouTube (1280×720)', w: 1280, h: 720 },
  { label: 'A4 (2480×3508)', w: 2480, h: 3508 },
  { label: 'Logo (500×500)', w: 500, h: 500 },
];

const FONTS = [
  'Poppins', 'Inter', 'Montserrat', 'Roboto', 'Playfair Display', 'Bebas Neue', 'Pacifico', 'Lobster',
  'Arial', 'Georgia', 'Times New Roman', 'Courier New', 'Impact',
];

function Slider(props: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  suffix?: string;
  onChange: (v: number) => void;
}) {
  return (
    <label className="field">
      <span className="field-label">
        {props.label}
        <span className="field-value">
          {Math.round(props.value * 100) / 100}
          {props.suffix}
        </span>
      </span>
      <input
        type="range"
        min={props.min}
        max={props.max}
        step={props.step ?? 1}
        value={props.value}
        onChange={(e) => props.onChange(Number(e.target.value))}
      />
    </label>
  );
}

function Color(props: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <label className="field row">
      <span className="field-label">{props.label}</span>
      <input type="color" value={props.value} onChange={(e) => props.onChange(e.target.value)} />
    </label>
  );
}

function DocumentProps() {
  const doc = useEditor((s) => s.doc);
  const setDoc = useEditor((s) => s.setDoc);
  return (
    <section className="panel">
      <h3>Documento</h3>
      <label className="field">
        <span className="field-label">Tamanho</span>
        <select
          value={PRESETS.findIndex((p) => p.w === doc.width && p.h === doc.height)}
          onChange={(e) => {
            const p = PRESETS[Number(e.target.value)];
            if (p) setDoc({ width: p.w, height: p.h });
          }}
        >
          <option value={-1}>Personalizado</option>
          {PRESETS.map((p, i) => (
            <option key={p.label} value={i}>
              {p.label}
            </option>
          ))}
        </select>
      </label>
      <div className="field-grid">
        <label className="field">
          <span className="field-label">Largura</span>
          <input
            type="number"
            min={16}
            max={8000}
            value={doc.width}
            onChange={(e) => setDoc({ width: clampSize(e.target.value) }, 'doc-w')}
          />
        </label>
        <label className="field">
          <span className="field-label">Altura</span>
          <input
            type="number"
            min={16}
            max={8000}
            value={doc.height}
            onChange={(e) => setDoc({ height: clampSize(e.target.value) }, 'doc-h')}
          />
        </label>
      </div>
      <label className="field row">
        <span className="field-label">Fundo transparente</span>
        <input type="checkbox" checked={doc.transparent} onChange={(e) => setDoc({ transparent: e.target.checked })} />
      </label>
      {!doc.transparent && (
        <Color label="Cor de fundo" value={doc.background} onChange={(v) => setDoc({ background: v }, 'doc-bg')} />
      )}
      <p className="muted small">
        Dica: arraste imagens para o canvas ou cole com Ctrl+V. Selecione uma camada para editar.
      </p>
    </section>
  );
}

function clampSize(v: string) {
  return Math.max(16, Math.min(8000, Math.round(Number(v) || 16)));
}

function ImageProps({ layer }: { layer: ImageLayer }) {
  const tool = useEditor((s) => s.tool);
  const brushSize = useEditor((s) => s.brushSize);
  const brushHardness = useEditor((s) => s.brushHardness);
  const wandTolerance = useEditor((s) => s.wandTolerance);
  const wandContiguous = useEditor((s) => s.wandContiguous);
  const busy = useEditor((s) => s.busy);
  const { set, setTool, updateLayer, setDoc } = useEditor.getState();

  async function removeBg() {
    try {
      set({ busy: { message: 'Preparando…' } });
      const out = await aiRemoveBackground(layer.canvas, (message, progress) => set({ busy: { message, progress } }));
      updateLayer(layer.id, { canvas: out });
    } catch (err) {
      console.error(err);
      alert(
        'Não foi possível remover o fundo. Verifique sua conexão (o modelo de IA é baixado na primeira vez) e tente novamente.\n\n' +
          String(err),
      );
    } finally {
      set({ busy: null });
    }
  }

  function trim() {
    const r = trimTransparent(layer.canvas);
    if (!r || (r.x === 0 && r.y === 0 && r.w === layer.canvas.width && r.h === layer.canvas.height)) return;
    const rad = (layer.rotation * Math.PI) / 180;
    const dx = r.x * layer.scaleX, dy = r.y * layer.scaleY;
    updateLayer(layer.id, {
      canvas: cropCanvas(layer.canvas, r),
      original: cropCanvas(layer.original, r),
      x: layer.x + dx * Math.cos(rad) - dy * Math.sin(rad),
      y: layer.y + dx * Math.sin(rad) + dy * Math.cos(rad),
    });
  }

  return (
    <>
      <section className="panel">
        <h3>Imagem</h3>
        <button className="primary-btn full magic" disabled={!!busy} onClick={removeBg}>
          <Sparkles size={16} /> Remover fundo (IA)
        </button>
        <div className="seg">
          <button className={tool === 'erase' ? 'active' : ''} onClick={() => setTool('erase')}>
            <Eraser size={15} /> Borracha
          </button>
          <button className={tool === 'restore' ? 'active' : ''} onClick={() => setTool('restore')}>
            <Paintbrush size={15} /> Restaurar
          </button>
          <button className={tool === 'wand' ? 'active' : ''} onClick={() => setTool('wand')}>
            <Wand2 size={15} /> Varinha
          </button>
        </div>
        {(tool === 'erase' || tool === 'restore') && (
          <>
            <Slider label="Tamanho do pincel" value={brushSize} min={2} max={400} suffix="px" onChange={(v) => set({ brushSize: v })} />
            <Slider
              label="Dureza"
              value={Math.round(brushHardness * 100)}
              min={0}
              max={100}
              suffix="%"
              onChange={(v) => set({ brushHardness: v / 100 })}
            />
            <p className="muted small">
              {tool === 'erase'
                ? 'Pinte sobre a imagem para apagar pixels.'
                : 'Pinte para trazer de volta os pixels originais (inclusive o fundo removido).'}
            </p>
          </>
        )}
        {tool === 'wand' && (
          <>
            <Slider label="Tolerância" value={wandTolerance} min={0} max={100} suffix="%" onChange={(v) => set({ wandTolerance: v })} />
            <label className="field row">
              <span className="field-label">Só área conectada</span>
              <input type="checkbox" checked={wandContiguous} onChange={(e) => set({ wandContiguous: e.target.checked })} />
            </label>
            <p className="muted small">
              Clique numa cor do fundo para apagá-la. Se comer a borda do objeto, desfaça (Ctrl+Z) e diminua a
              tolerância. Para fundos com degradê, clique em mais de um ponto com tolerância baixa.
            </p>
          </>
        )}
        <div className="btn-grid">
          <button className="ghost-btn" onClick={() => flip(layer, 'h')}>
            <FlipHorizontal2 size={15} /> Espelhar
          </button>
          <button className="ghost-btn" onClick={() => flip(layer, 'v')}>
            <FlipVertical2 size={15} /> Inverter
          </button>
          <button className="ghost-btn" onClick={trim} title="Remove as bordas transparentes">
            <Crop size={15} /> Cortar sobras
          </button>
          <button
            className="ghost-btn"
            onClick={() => updateLayer(layer.id, { canvas: layer.original })}
            disabled={layer.canvas === layer.original}
          >
            <RotateCcw size={15} /> Original
          </button>
        </div>
        <button
          className="ghost-btn full"
          onClick={() => {
            const w = Math.round(layer.canvas.width * Math.abs(layer.scaleX));
            const h = Math.round(layer.canvas.height * Math.abs(layer.scaleY));
            setDoc({ width: w, height: h });
            updateLayer(layer.id, { x: layer.scaleX < 0 ? w : 0, y: layer.scaleY < 0 ? h : 0, rotation: 0 });
          }}
        >
          Ajustar documento a esta imagem
        </button>
      </section>
    </>
  );
}

function layerSize(layer: Layer): { w: number; h: number } | null {
  if (layer.type === 'image') return { w: layer.canvas.width, h: layer.canvas.height };
  if (layer.type === 'rect') return { w: layer.width, h: layer.height };
  return null;
}

/** Espelha mantendo a camada no mesmo lugar (compensa a origem no canto superior esquerdo). */
function flip(layer: Layer, axis: 'h' | 'v') {
  const { updateLayer } = useEditor.getState();
  const size = layerSize(layer);
  const rad = (layer.rotation * Math.PI) / 180;
  if (axis === 'h') {
    const w = size ? size.w * layer.scaleX : 0;
    updateLayer(layer.id, { scaleX: -layer.scaleX, x: layer.x + w * Math.cos(rad), y: layer.y + w * Math.sin(rad) });
  } else {
    const h = size ? size.h * layer.scaleY : 0;
    updateLayer(layer.id, { scaleY: -layer.scaleY, x: layer.x - h * Math.sin(rad), y: layer.y + h * Math.cos(rad) });
  }
}

function TextProps({ layer }: { layer: TextLayer }) {
  const update = (patch: Partial<TextLayer>, key?: string) => useEditor.getState().updateLayer(layer.id, patch, key);
  const bold = layer.fontStyle.includes('bold');
  const italic = layer.fontStyle.includes('italic');
  const style = (b: boolean, i: boolean) => [b && 'bold', i && 'italic'].filter(Boolean).join(' ') || 'normal';
  return (
    <section className="panel">
      <h3>Texto</h3>
      <textarea
        id="text-input"
        rows={3}
        value={layer.text}
        onChange={(e) => update({ text: e.target.value, name: e.target.value.slice(0, 24) || 'Texto' }, `text-${layer.id}`)}
      />
      <label className="field">
        <span className="field-label">Fonte</span>
        <select
          value={layer.fontFamily}
          style={{ fontFamily: layer.fontFamily }}
          onChange={async (e) => {
            const f = e.target.value;
            update({ fontFamily: f });
            try {
              await document.fonts.load(`${style(bold, italic)} 32px "${f}"`);
            } catch {
              /* fonte de sistema */
            }
            useEditor.getState().set({ layers: [...useEditor.getState().layers] });
          }}
        >
          {FONTS.map((f) => (
            <option key={f} value={f} style={{ fontFamily: f }}>
              {f}
            </option>
          ))}
        </select>
      </label>
      <Slider label="Tamanho" value={layer.fontSize} min={8} max={400} suffix="px" onChange={(v) => update({ fontSize: v }, `fs-${layer.id}`)} />
      <div className="seg">
        <button className={bold ? 'active' : ''} onClick={() => update({ fontStyle: style(!bold, italic) })} aria-label="Negrito">
          <Bold size={15} />
        </button>
        <button className={italic ? 'active' : ''} onClick={() => update({ fontStyle: style(bold, !italic) })} aria-label="Itálico">
          <Italic size={15} />
        </button>
        <button className={layer.align === 'left' ? 'active' : ''} onClick={() => update({ align: 'left' })} aria-label="Alinhar à esquerda">
          <AlignLeft size={15} />
        </button>
        <button className={layer.align === 'center' ? 'active' : ''} onClick={() => update({ align: 'center' })} aria-label="Centralizar">
          <AlignCenter size={15} />
        </button>
        <button className={layer.align === 'right' ? 'active' : ''} onClick={() => update({ align: 'right' })} aria-label="Alinhar à direita">
          <AlignRight size={15} />
        </button>
      </div>
      <Color label="Cor" value={layer.fill} onChange={(v) => update({ fill: v }, `fill-${layer.id}`)} />
      <Slider label="Contorno" value={layer.strokeWidth} min={0} max={30} suffix="px" onChange={(v) => update({ strokeWidth: v }, `sw-${layer.id}`)} />
      {layer.strokeWidth > 0 && <Color label="Cor do contorno" value={layer.stroke} onChange={(v) => update({ stroke: v }, `st-${layer.id}`)} />}
    </section>
  );
}

function ShapeProps({ layer }: { layer: ShapeLayer }) {
  const update = (patch: Partial<ShapeLayer>, key?: string) => useEditor.getState().updateLayer(layer.id, patch, key);
  return (
    <section className="panel">
      <h3>{layer.type === 'rect' ? 'Retângulo' : 'Círculo'}</h3>
      <Color label="Preenchimento" value={layer.fill} onChange={(v) => update({ fill: v }, `fill-${layer.id}`)} />
      <Slider label="Borda" value={layer.strokeWidth} min={0} max={60} suffix="px" onChange={(v) => update({ strokeWidth: v }, `sw-${layer.id}`)} />
      {layer.strokeWidth > 0 && <Color label="Cor da borda" value={layer.stroke} onChange={(v) => update({ stroke: v }, `st-${layer.id}`)} />}
      {layer.type === 'rect' && (
        <Slider
          label="Arredondar cantos"
          value={layer.cornerRadius}
          min={0}
          max={Math.round(Math.min(layer.width, layer.height) / 2)}
          suffix="px"
          onChange={(v) => update({ cornerRadius: v }, `cr-${layer.id}`)}
        />
      )}
    </section>
  );
}

function CommonProps({ layer }: { layer: Layer }) {
  const update = (patch: Partial<Layer>, key?: string) => useEditor.getState().updateLayer(layer.id, patch, key);
  return (
    <section className="panel">
      <h3>Aparência</h3>
      <Slider
        label="Opacidade"
        value={Math.round(layer.opacity * 100)}
        min={0}
        max={100}
        suffix="%"
        onChange={(v) => update({ opacity: v / 100 }, `op-${layer.id}`)}
      />
      <Slider
        label="Rotação"
        value={Math.round(layer.rotation)}
        min={-180}
        max={180}
        suffix="°"
        onChange={(v) => update({ rotation: v }, `rot-${layer.id}`)}
      />
      {layer.type !== 'image' && layer.type !== 'text' && (
        <div className="btn-grid">
          <button className="ghost-btn" onClick={() => flip(layer, 'h')}>
            <FlipHorizontal2 size={15} /> Espelhar
          </button>
          <button className="ghost-btn" onClick={() => flip(layer, 'v')}>
            <FlipVertical2 size={15} /> Inverter
          </button>
        </div>
      )}
    </section>
  );
}

export function PropertiesPanel() {
  const layer = useEditor(selectedLayer);
  if (!layer) return <DocumentProps />;
  return (
    <>
      {layer.type === 'image' && <ImageProps layer={layer} />}
      {layer.type === 'text' && <TextProps layer={layer} />}
      {(layer.type === 'rect' || layer.type === 'ellipse') && <ShapeProps layer={layer} />}
      <CommonProps layer={layer} />
    </>
  );
}
