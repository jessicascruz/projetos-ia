export type Tool = 'select' | 'erase' | 'restore' | 'wand';

interface BaseLayer {
  id: string;
  name: string;
  x: number;
  y: number;
  rotation: number;
  scaleX: number;
  scaleY: number;
  opacity: number;
  visible: boolean;
  locked: boolean;
}

export interface ImageLayer extends BaseLayer {
  type: 'image';
  /** Pixels atuais (editados). Nunca é alterado depois de entrar no histórico: edições criam uma cópia. */
  canvas: HTMLCanvasElement;
  /** Pixels originais, usados pelo pincel "Restaurar". */
  original: HTMLCanvasElement;
}

export interface TextLayer extends BaseLayer {
  type: 'text';
  text: string;
  fontSize: number;
  fontFamily: string;
  fontStyle: string; // 'normal' | 'bold' | 'italic' | 'bold italic'
  fill: string;
  align: 'left' | 'center' | 'right';
  stroke: string;
  strokeWidth: number;
}

export interface ShapeLayer extends BaseLayer {
  type: 'rect' | 'ellipse';
  width: number;
  height: number;
  fill: string;
  stroke: string;
  strokeWidth: number;
  cornerRadius: number;
}

export type Layer = ImageLayer | TextLayer | ShapeLayer;

export interface DocSettings {
  width: number;
  height: number;
  background: string;
  transparent: boolean;
}
