import { create } from 'zustand';
import type { DocSettings, Layer, Tool } from './types';

interface Snapshot {
  doc: DocSettings;
  layers: Layer[];
}

interface EditorState {
  doc: DocSettings;
  /** Índice 0 = camada de baixo. */
  layers: Layer[];
  selectedId: string | null;
  tool: Tool;
  brushSize: number;
  brushHardness: number;
  wandTolerance: number;
  wandContiguous: boolean;
  zoom: number;
  busy: { message: string; progress?: number } | null;

  past: Snapshot[];
  future: Snapshot[];
  lastKey: string | null;
  lastTime: number;

  commit: (key?: string) => void;
  addLayer: (layer: Layer) => void;
  updateLayer: (id: string, patch: Partial<Layer>, key?: string) => void;
  removeLayer: (id: string) => void;
  duplicateLayer: (id: string) => void;
  moveLayer: (id: string, toIndex: number) => void;
  select: (id: string | null) => void;
  setTool: (tool: Tool) => void;
  setDoc: (patch: Partial<DocSettings>, key?: string) => void;
  set: (patch: Partial<EditorState>) => void;
  undo: () => void;
  redo: () => void;
}

const HISTORY_LIMIT = 60;
let counter = 0;
export const newId = () => `l${Date.now().toString(36)}${(counter++).toString(36)}`;

export const useEditor = create<EditorState>((set, get) => ({
  doc: { width: 1080, height: 1080, background: '#ffffff', transparent: false },
  layers: [],
  selectedId: null,
  tool: 'select',
  brushSize: 40,
  brushHardness: 0.7,
  wandTolerance: 12,
  wandContiguous: true,
  zoom: 0.5,
  busy: null,
  past: [],
  future: [],
  lastKey: null,
  lastTime: 0,

  // Guarda o estado atual no histórico. Alterações seguidas com a mesma `key`
  // (ex.: arrastar um slider) viram um único passo de desfazer.
  commit: (key) => {
    const s = get();
    const now = Date.now();
    if (key && key === s.lastKey && now - s.lastTime < 1000) {
      set({ lastTime: now });
      return;
    }
    set({
      past: [...s.past, { doc: s.doc, layers: s.layers }].slice(-HISTORY_LIMIT),
      future: [],
      lastKey: key ?? null,
      lastTime: now,
    });
  },

  addLayer: (layer) => {
    get().commit();
    set((s) => ({ layers: [...s.layers, layer], selectedId: layer.id }));
  },

  updateLayer: (id, patch, key) => {
    get().commit(key);
    set((s) => ({
      layers: s.layers.map((l) => (l.id === id ? ({ ...l, ...patch } as Layer) : l)),
    }));
  },

  removeLayer: (id) => {
    get().commit();
    set((s) => ({
      layers: s.layers.filter((l) => l.id !== id),
      selectedId: s.selectedId === id ? null : s.selectedId,
    }));
  },

  duplicateLayer: (id) => {
    const s = get();
    const idx = s.layers.findIndex((l) => l.id === id);
    if (idx < 0) return;
    const src = s.layers[idx];
    // Canvases podem ser compartilhados: toda edição de pixels faz cópia antes (copy-on-write).
    const copy = { ...src, id: newId(), name: `${src.name} (cópia)`, x: src.x + 20, y: src.y + 20 } as Layer;
    s.commit();
    const layers = [...s.layers];
    layers.splice(idx + 1, 0, copy);
    set({ layers, selectedId: copy.id });
  },

  moveLayer: (id, toIndex) => {
    const s = get();
    const from = s.layers.findIndex((l) => l.id === id);
    const to = Math.max(0, Math.min(s.layers.length - 1, toIndex));
    if (from < 0 || from === to) return;
    s.commit();
    const layers = [...s.layers];
    const [item] = layers.splice(from, 1);
    layers.splice(to, 0, item);
    set({ layers });
  },

  select: (id) => set({ selectedId: id }),
  setTool: (tool) => set({ tool }),

  setDoc: (patch, key) => {
    get().commit(key);
    set((s) => ({ doc: { ...s.doc, ...patch } }));
  },

  set: (patch) => set(patch),

  undo: () => {
    const s = get();
    const prev = s.past[s.past.length - 1];
    if (!prev) return;
    set({
      past: s.past.slice(0, -1),
      future: [{ doc: s.doc, layers: s.layers }, ...s.future],
      doc: prev.doc,
      layers: prev.layers,
      lastKey: null,
      selectedId: prev.layers.some((l) => l.id === s.selectedId) ? s.selectedId : null,
    });
  },

  redo: () => {
    const s = get();
    const next = s.future[0];
    if (!next) return;
    set({
      future: s.future.slice(1),
      past: [...s.past, { doc: s.doc, layers: s.layers }],
      doc: next.doc,
      layers: next.layers,
      lastKey: null,
      selectedId: next.layers.some((l) => l.id === s.selectedId) ? s.selectedId : null,
    });
  },
}));

export const selectedLayer = (s: EditorState) => s.layers.find((l) => l.id === s.selectedId) ?? null;
