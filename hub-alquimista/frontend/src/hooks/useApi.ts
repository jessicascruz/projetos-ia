'use client';

import { useState, useEffect, useCallback } from 'react';
import { NotificacaoAlquimista } from '@/types';

const API_URL = 'http://localhost:8000';

export function useWebSocket() {
  const [notificacao, setNotificacao] = useState<NotificacaoAlquimista | null>(null);
  const [sininhoPulsing, setSininhoPulsing] = useState(false);

  useEffect(() => {
    let ws: WebSocket | null = null;

    const connect = () => {
      try {
        ws = new WebSocket('ws://localhost:8000/ws/notificacoes');

        ws.onopen = () => {
          console.log('WebSocket conectado');
        };

        ws.onmessage = (event) => {
          const data = JSON.parse(event.data);
          setNotificacao(data);
          setSininhoPulsing(true);
        };

        ws.onclose = () => {
          console.log('WebSocket desconectado, reconectando em 5s...');
          setTimeout(connect, 5000);
        };

        ws.onerror = (error) => {
          console.error('Erro no WebSocket:', error);
        };
      } catch (error) {
        console.error('Falha ao conectar WebSocket:', error);
        setTimeout(connect, 5000);
      }
    };

    connect();

    return () => {
      if (ws) {
        ws.close();
      }
    };
  }, []);

  const clearNotificacao = useCallback(() => {
    setNotificacao(null);
    setSininhoPulsing(false);
  }, []);

  return { notificacao, sininhoPulsing, clearNotificacao };
}

export async function fetchCadernos(): Promise<any[]> {
  const response = await fetch(`${API_URL}/api/cadernos`);
  if (!response.ok) throw new Error('Erro ao buscar cadernos');
  return response.json();
}

export async function fetchNotas(cadernoId?: string, status?: string): Promise<any[]> {
  const params = new URLSearchParams();
  if (cadernoId) params.append('caderno_id', cadernoId);
  if (status) params.append('status', status);
  
  const url = `${API_URL}/api/notas${params.toString() ? `?${params.toString()}` : ''}`;
  const response = await fetch(url);
  if (!response.ok) throw new Error('Erro ao buscar notas');
  return response.json();
}

export async function fetchNotaContexto(notaId: string): Promise<any> {
  const response = await fetch(`${API_URL}/api/notas/${notaId}/contexto`);
  if (!response.ok) throw new Error('Erro ao buscar contexto da nota');
  return response.json();
}

export async function uploadNota(formData: FormData): Promise<any> {
  const response = await fetch(`${API_URL}/api/notas/upload`, {
    method: 'POST',
    body: formData,
  });
  if (!response.ok) throw new Error('Erro ao fazer upload da nota');
  return response.json();
}

export async function validarNota(notaId: string, aprovado: boolean): Promise<any> {
  const response = await fetch(`${API_URL}/api/notas/validar`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ nota_id: notaId, aprovado }),
  });
  if (!response.ok) throw new Error('Erro ao validar nota');
  return response.json();
}
