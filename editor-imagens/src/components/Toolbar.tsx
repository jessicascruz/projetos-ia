import { Circle, Eraser, ImagePlus, MousePointer2, Paintbrush, Square, Type, Wand2 } from 'lucide-react';
import { useRef } from 'react';
import { addImageFromFile, addShape, addText } from '../lib/layers';
import { useEditor } from '../store';
import type { Tool } from '../types';

const tools: { id: Tool; label: string; key: string; icon: JSX.Element }[] = [
  { id: 'select', label: 'Selecionar / mover', key: 'V', icon: <MousePointer2 size={20} /> },
  { id: 'erase', label: 'Borracha (apagar pixels)', key: 'E', icon: <Eraser size={20} /> },
  { id: 'restore', label: 'Restaurar pixels apagados', key: 'R', icon: <Paintbrush size={20} /> },
  { id: 'wand', label: 'Varinha mágica (apaga cor parecida)', key: 'W', icon: <Wand2 size={20} /> },
];

export function Toolbar() {
  const tool = useEditor((s) => s.tool);
  const setTool = useEditor((s) => s.setTool);
  const fileRef = useRef<HTMLInputElement>(null);

  return (
    <aside className="toolbar">
      <div className="tool-group">
        {tools.map((t) => (
          <button
            key={t.id}
            className={`tool-btn ${tool === t.id ? 'active' : ''}`}
            title={`${t.label} (${t.key})`}
            aria-label={t.label}
            onClick={() => setTool(t.id)}
          >
            {t.icon}
          </button>
        ))}
      </div>
      <div className="tool-sep" />
      <div className="tool-group">
        <button className="tool-btn" title="Adicionar imagem" aria-label="Adicionar imagem" onClick={() => fileRef.current?.click()}>
          <ImagePlus size={20} />
        </button>
        <button className="tool-btn" title="Adicionar texto (T)" aria-label="Adicionar texto" onClick={addText}>
          <Type size={20} />
        </button>
        <button className="tool-btn" title="Adicionar retângulo" aria-label="Adicionar retângulo" onClick={() => addShape('rect')}>
          <Square size={20} />
        </button>
        <button className="tool-btn" title="Adicionar círculo" aria-label="Adicionar círculo" onClick={() => addShape('ellipse')}>
          <Circle size={20} />
        </button>
      </div>
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={async (e) => {
          for (const f of Array.from(e.target.files ?? [])) await addImageFromFile(f, f.name);
          e.target.value = '';
        }}
      />
    </aside>
  );
}
