'use client';

import React from 'react';
import { NotificacaoAlquimista } from '@/types';

interface NotificacaoBalaoProps {
  notificacao: NotificacaoAlquimista;
  onAprovar: () => void;
  onRejeitar: () => void;
}

export default function NotificacaoBalao({
  notificacao,
  onAprovar,
  onRejeitar,
}: NotificacaoBalaoProps) {
  return (
    <div className="notificacao-balao">
      <div className="notificacao-conteudo">
        <p className="notificacao-titulo">✨ Novo Insight Detetado</p>
        <p className="notificacao-mensagem">{notificacao.mensagem}</p>
      </div>
      <div className="notificacao-acoes">
        <button className="btn-validar rejeitar" onClick={onRejeitar}>
          ✕ Ignorar
        </button>
        <button className="btn-validar aprovar" onClick={onAprovar}>
          ✓ Validar
        </button>
      </div>
    </div>
  );
}
