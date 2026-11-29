import { ChevronDown, ChevronUp, Copy, Eye, EyeOff, Lock, Trash2, Type, Unlock } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useEditor } from '../store';
import type { Layer } from '../types';

function Thumb({ layer }: { layer: Layer }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const source = layer.type === 'image' ? layer.canvas : null;
  useEffect(() => {
    const c = ref.current;
    if (!c || !source) return;
    const ctx = c.getContext('2d')!;
    ctx.clearRect(0, 0, c.width, c.height);
    const s = Math.min(c.width / source.width, c.height / source.height);
    const w = source.width * s, h = source.height * s;
    ctx.drawImage(source, (c.width - w) / 2, (c.height - h) / 2, w, h);
  });
  if (layer.type === 'image') return <canvas ref={ref} width={64} height={64} className="thumb checker" />;
  if (layer.type === 'text')
    return (
      <div className="thumb thumb-text" style={{ color: layer.fill }}>
        <Type size={18} />
      </div>
    );
  return (
    <div className="thumb">
      <div
        className="thumb-shape"
        style={{ background: layer.fill, borderRadius: layer.type === 'ellipse' ? '50%' : 3 }}
      />
    </div>
  );
}

export function LayersPanel() {
  const layers = useEditor((s) => s.layers);
  const selectedId = useEditor((s) => s.selectedId);
  const { select, updateLayer, removeLayer, duplicateLayer, moveLayer } = useEditor.getState();
  const [editing, setEditing] = useState<string | null>(null);
  const [dragId, setDragId] = useState<string | null>(null);

  // Mostra de cima para baixo (a camada do topo primeiro), como no Canva/Photoshop.
  const ordered = [...layers].reverse();

  return (
    <section className="panel">
      <h3>Camadas</h3>
      {layers.length === 0 && (
        <p className="muted">Nenhuma camada ainda. Adicione uma imagem, texto ou forma pela barra à esquerda.</p>
      )}
      <ul className="layers">
        {ordered.map((l) => {
          const idx = layers.indexOf(l);
          return (
            <li
              key={l.id}
              className={`layer-row ${l.id === selectedId ? 'selected' : ''} ${!l.visible ? 'hidden-layer' : ''}`}
              onClick={() => select(l.id)}
              draggable={editing !== l.id}
              onDragStart={() => setDragId(l.id)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                e.stopPropagation();
                if (dragId) moveLayer(dragId, idx);
                setDragId(null);
              }}
            >
              <Thumb layer={l} />
              {editing === l.id ? (
                <input
                  className="layer-name-input"
                  autoFocus
                  defaultValue={l.name}
                  onBlur={(e) => {
                    updateLayer(l.id, { name: e.target.value || l.name });
                    setEditing(null);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
                    if (e.key === 'Escape') setEditing(null);
                  }}
                />
              ) : (
                <span className="layer-name" onDoubleClick={() => setEditing(l.id)} title="Duplo clique para renomear">
                  {l.name}
                </span>
              )}
              <div className="layer-actions" onClick={(e) => e.stopPropagation()}>
                <button
                  className="mini-btn"
                  title={l.visible ? 'Ocultar' : 'Mostrar'}
                  aria-label={l.visible ? 'Ocultar' : 'Mostrar'}
                  onClick={() => updateLayer(l.id, { visible: !l.visible })}
                >
                  {l.visible ? <Eye size={15} /> : <EyeOff size={15} />}
                </button>
                <button
                  className="mini-btn"
                  title={l.locked ? 'Desbloquear' : 'Bloquear'}
                  aria-label={l.locked ? 'Desbloquear' : 'Bloquear'}
                  onClick={() => updateLayer(l.id, { locked: !l.locked })}
                >
                  {l.locked ? <Lock size={15} /> : <Unlock size={15} />}
                </button>
              </div>
            </li>
          );
        })}
      </ul>
      {selectedId && (
        <div className="layer-toolbar">
          <button
            className="mini-btn"
            title="Subir camada"
            aria-label="Subir camada"
            onClick={() => moveLayer(selectedId, layers.findIndex((l) => l.id === selectedId) + 1)}
          >
            <ChevronUp size={16} />
          </button>
          <button
            className="mini-btn"
            title="Descer camada"
            aria-label="Descer camada"
            onClick={() => moveLayer(selectedId, layers.findIndex((l) => l.id === selectedId) - 1)}
          >
            <ChevronDown size={16} />
          </button>
          <button className="mini-btn" title="Duplicar (Ctrl+D)" aria-label="Duplicar" onClick={() => duplicateLayer(selectedId)}>
            <Copy size={15} />
          </button>
          <button className="mini-btn danger" title="Excluir (Delete)" aria-label="Excluir" onClick={() => removeLayer(selectedId)}>
            <Trash2 size={15} />
          </button>
        </div>
      )}
    </section>
  );
}
