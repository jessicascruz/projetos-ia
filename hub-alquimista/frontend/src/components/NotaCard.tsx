'use client';

import React from 'react';
import { Nota } from '@/types';

interface NotaCardProps {
  nota: Nota;
  onClick: (nota: Nota) => void;
}

export default function NotaCard({ nota, onClick }: NotaCardProps) {
  const formatarData = (dataString: string) => {
    const data = new Date(dataString);
    return data.toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getTipoLabel = (tipo: string) => {
    const labels: Record<string, string> = {
      texto: '📄 Texto',
      foto: '📷 Foto',
      audio: '🎤 Áudio',
    };
    return labels[tipo] || tipo;
  };

  return (
    <div className="nota-card" onClick={() => onClick(nota)}>
      <div className="nota-header">
        <h3 className="nota-titulo">{nota.titulo}</h3>
        <div className="nota-meta">
          <span className="nota-tipo">{getTipoLabel(nota.tipo_origem)}</span>
          <span className="nota-data">{formatarData(nota.data_criacao)}</span>
        </div>
      </div>
      
      <p className="nota-preview">{nota.conteudo_transcrito}</p>
      
      {nota.tags_contextuais && nota.tags_contextuais.length > 0 && (
        <div className="nota-tags">
          {nota.tags_contextuais.map((tag, index) => (
            <span
              key={index}
              className={`nota-tag ${tag === 'Multi-contexto' ? 'multi-contexto' : ''}`}
            >
              #{tag}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
