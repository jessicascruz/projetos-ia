'use client';

import React from 'react';
import { Caderno } from '@/types';

interface SidebarLeftProps {
  cadernos: Caderno[];
  cadernoSelecionado: string | null;
  onSelectCaderno: (cadernoId: string | null) => void;
  sininhoPulsing: boolean;
  onClickSininho: () => void;
}

export default function SidebarLeft({
  cadernos,
  cadernoSelecionado,
  onSelectCaderno,
  sininhoPulsing,
  onClickSininho,
}: SidebarLeftProps) {
  return (
    <aside className="sidebar-left">
      <div className="sidebar-header">
        <span>📚</span>
        <span>Cadernos</span>
        <button
          className={`sininho-alquimista ${sininhoPulsing ? 'sininho-pulsing' : ''}`}
          onClick={onClickSininho}
          title="Notificações de novas notas"
        >
          🔔
        </button>
      </div>

      <ul className="cadernos-list">
        <li
          className={`caderno-item ${cadernoSelecionado === null ? 'active' : ''}`}
          onClick={() => onSelectCaderno(null)}
        >
          <span className="caderno-icon">📝</span>
          <span>Todas as Notas</span>
        </li>
        {cadernos.map((caderno) => (
          <li
            key={caderno.id}
            className={`caderno-item ${cadernoSelecionado === caderno.id ? 'active' : ''}`}
            onClick={() => onSelectCaderno(caderno.id)}
          >
            <span className="caderno-icon">📁</span>
            <span>{caderno.nome}</span>
          </li>
        ))}
      </ul>
    </aside>
  );
}
