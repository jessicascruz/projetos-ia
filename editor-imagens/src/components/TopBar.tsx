import { Download, Maximize, Redo2, Undo2, ZoomIn, ZoomOut } from 'lucide-react';
import { useState } from 'react';
import { exportImage, shouldExportTransparent } from '../lib/layers';
import { useEditor } from '../store';

export function TopBar() {
  const zoom = useEditor((s) => s.zoom);
  const canUndo = useEditor((s) => s.past.length > 0);
  const canRedo = useEditor((s) => s.future.length > 0);
  const { undo, redo, set } = useEditor.getState();
  const [open, setOpen] = useState(false);
  const [format, setFormat] = useState<'png' | 'jpeg'>('png');
  const [scale, setScale] = useState(1);
  const [transparent, setTransparent] = useState(false);

  const setZoom = (z: number) => set({ zoom: Math.min(8, Math.max(0.05, z)) });
  const fit = () => {
    const el = document.querySelector('.stage-wrap') as HTMLElement | null;
    const { doc } = useEditor.getState();
    if (el) setZoom(Math.min((el.clientWidth - 80) / doc.width, (el.clientHeight - 80) / doc.height, 1));
  };

  return (
    <header className="topbar">
      <div className="brand">
        <span className="logo">◆</span> Editor de Imagens
      </div>
      <div className="topbar-group">
        <button className="icon-btn" disabled={!canUndo} onClick={undo} title="Desfazer (Ctrl+Z)" aria-label="Desfazer">
          <Undo2 size={18} />
        </button>
        <button className="icon-btn" disabled={!canRedo} onClick={redo} title="Refazer (Ctrl+Shift+Z)" aria-label="Refazer">
          <Redo2 size={18} />
        </button>
        <span className="divider" />
        <button className="icon-btn" onClick={() => setZoom(zoom / 1.25)} title="Diminuir zoom" aria-label="Diminuir zoom">
          <ZoomOut size={18} />
        </button>
        <span className="zoom-label">{Math.round(zoom * 100)}%</span>
        <button className="icon-btn" onClick={() => setZoom(zoom * 1.25)} title="Aumentar zoom" aria-label="Aumentar zoom">
          <ZoomIn size={18} />
        </button>
        <button className="icon-btn" onClick={fit} title="Ajustar à tela" aria-label="Ajustar à tela">
          <Maximize size={18} />
        </button>
      </div>
      <div className="export-wrap">
        <button
          className="primary-btn"
          onClick={() => {
            if (!open) setTransparent(shouldExportTransparent());
            setOpen((o) => !o);
          }}
        >
          <Download size={16} /> Baixar
        </button>
        {open && (
          <div className="export-menu">
            <label>
              Formato
              <select value={format} onChange={(e) => setFormat(e.target.value as 'png' | 'jpeg')}>
                <option value="png">PNG (aceita transparência)</option>
                <option value="jpeg">JPG (arquivo menor)</option>
              </select>
            </label>
            <label>
              Tamanho
              <select value={scale} onChange={(e) => setScale(Number(e.target.value))}>
                <option value={0.5}>0,5×</option>
                <option value={1}>1× (original)</option>
                <option value={2}>2×</option>
                <option value={3}>3×</option>
              </select>
            </label>
            <label className="check-row">
              <input
                type="checkbox"
                checked={transparent && format === 'png'}
                disabled={format !== 'png'}
                onChange={(e) => setTransparent(e.target.checked)}
              />
              Fundo transparente
            </label>
            {format !== 'png' && transparent && (
              <p className="hint">JPG não aceita transparência: o fundo sai branco. Escolha PNG.</p>
            )}
            <button
              className="primary-btn full"
              onClick={() => {
                exportImage(format, scale, transparent);
                setOpen(false);
              }}
            >
              Baixar {format === 'png' ? 'PNG' : 'JPG'}
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
