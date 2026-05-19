'use client';

import React from 'react';
import { NotaContexto, CadernoInfo, NotaRelacionada } from '@/types';

interface SidebarRightProps {
  isOpen: boolean;
  onClose: () => void;
  contexto: NotaContexto | null;
  onSelectNota: (notaId: string) => void;
}

export default function SidebarRight({
  isOpen,
  onClose,
  contexto,
  onSelectNota,
}: SidebarRightProps) {
  const getAfinidadeClass = (afinidade: number) => {
    if (afinidade >= 70) return 'alta';
    if (afinidade >= 40) return 'media';
    return '';
  };

  if (!contexto) return null;

  return (
    <aside className={`sidebar-right ${isOpen ? 'open' : ''}`}>
      <div className="panel-header">
        <h2 className="panel-title">🪞 Painel Espelho Duplo</h2>
        <button className="panel-close" onClick={onClose}>
          ✕
        </button>
      </div>

      <div className="cadernos-badges">
        <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '8px' }}>
          Esta nota vive em:
        </p>
        {contexto.cadernos.map((caderno) => (
          <div key={caderno.id} className="caderno-badge ativo">
            <span>📁</span>
            <span>{caderno.nome}</span>
          </div>
        ))}
      </div>

      {contexto.notas_relacionadas.length > 0 && (
        <div className="notas-relacionadas">
          <h3 className="notas-relacionadas-title">
            🔗 Notas Relacionadas ({contexto.notas_relacionadas.length})
          </h3>
          {contexto.notas_relacionadas.map((notaRel) => (
            <div
              key={notaRel.id}
              className="nota-relacionada-item"
              onClick={() => onSelectNota(notaRel.id)}
            >
              <div className="nota-relacionada-header">
                <span className="nota-relacionada-titulo">{notaRel.titulo}</span>
                <span className={`afinidade-badge ${getAfinidadeClass(notaRel.afinidade)}`}>
                  {notaRel.afinidade}%
                </span>
              </div>
              {notaRel.tags_comuns.length > 0 && (
                <p className="nota-relacionada-tags">
                  Em comum: {notaRel.tags_comuns.join(', ')}
                </p>
              )}
            </div>
          ))}
        </div>
      )}

      {contexto.notas_relacionadas.length === 0 && (
        <div className="empty-state" style={{ padding: '32px 16px' }}>
          <p style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>
            Nenhuma nota relacionada encontrada
          </p>
        </div>
      )}
    </aside>
  );
}
