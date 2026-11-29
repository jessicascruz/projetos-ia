import { useEffect } from 'react';
import { CanvasStage } from './components/CanvasStage';
import { LayersPanel } from './components/LayersPanel';
import { PropertiesPanel } from './components/PropertiesPanel';
import { Toolbar } from './components/Toolbar';
import { TopBar } from './components/TopBar';
import { addImageFromFile, addText } from './lib/layers';
import { useEditor } from './store';

function isTyping(e: Event) {
  const t = e.target as HTMLElement | null;
  return !!t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable);
}

export default function App() {
  const busy = useEditor((s) => s.busy);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (isTyping(e)) return;
      const st = useEditor.getState();
      const mod = e.ctrlKey || e.metaKey;
      const key = e.key.toLowerCase();
      if (mod && key === 'z') {
        e.preventDefault();
        if (e.shiftKey) st.redo();
        else st.undo();
        return;
      }
      if (mod && key === 'y') {
        e.preventDefault();
        st.redo();
        return;
      }
      if (mod && key === 'd' && st.selectedId) {
        e.preventDefault();
        st.duplicateLayer(st.selectedId);
        return;
      }
      if (mod) return;
      if ((e.key === 'Delete' || e.key === 'Backspace') && st.selectedId) {
        e.preventDefault();
        st.removeLayer(st.selectedId);
        return;
      }
      if (e.key === 'Escape') {
        st.select(null);
        st.setTool('select');
        return;
      }
      if (e.key.startsWith('Arrow') && st.selectedId) {
        const l = st.layers.find((x) => x.id === st.selectedId);
        if (!l || l.locked) return;
        e.preventDefault();
        const step = e.shiftKey ? 10 : 1;
        const dx = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0;
        const dy = e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0;
        st.updateLayer(l.id, { x: l.x + dx, y: l.y + dy }, `nudge-${l.id}`);
        return;
      }
      if (key === 'v') st.setTool('select');
      if (key === 'e') st.setTool('erase');
      if (key === 'r') st.setTool('restore');
      if (key === 'w') st.setTool('wand');
      if (key === 't') addText();
      if (key === '[') st.set({ brushSize: Math.max(2, st.brushSize - 5) });
      if (key === ']') st.set({ brushSize: Math.min(400, st.brushSize + 5) });
    };
    const onPaste = async (e: ClipboardEvent) => {
      if (isTyping(e)) return;
      for (const item of Array.from(e.clipboardData?.items ?? [])) {
        const f = item.type.startsWith('image/') ? item.getAsFile() : null;
        if (f) {
          e.preventDefault();
          await addImageFromFile(f, 'Imagem colada');
        }
      }
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('paste', onPaste);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('paste', onPaste);
    };
  }, []);

  return (
    <div className="app">
      <TopBar />
      <div className="main">
        <Toolbar />
        <main className="workspace">
          <CanvasStage />
        </main>
        <aside className="sidebar">
          <PropertiesPanel />
          <LayersPanel />
        </aside>
      </div>
      {busy && (
        <div className="busy" role="status">
          <div className="busy-card">
            <div className="spinner" />
            <p>{busy.message}</p>
            {busy.progress !== undefined && (
              <div className="progress">
                <div style={{ width: `${Math.round(busy.progress * 100)}%` }} />
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
