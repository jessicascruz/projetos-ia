'use client';

import { useState, useEffect } from 'react';
import SidebarLeft from '@/components/SidebarLeft';
import SidebarRight from '@/components/SidebarRight';
import NotaCard from '@/components/NotaCard';
import UploadArea from '@/components/UploadArea';
import NotificacaoBalao from '@/components/NotificacaoBalao';
import {
  useWebSocket,
  fetchCadernos,
  fetchNotas,
  fetchNotaContexto,
  validarNota,
} from '@/hooks/useApi';
import { Caderno, Nota, NotaContexto } from '@/types';

export default function Home() {
  const [cadernos, setCadernos] = useState<Caderno[]>([]);
  const [notas, setNotas] = useState<Nota[]>([]);
  const [cadernoSelecionado, setCadernoSelecionado] = useState<string | null>(null);
  const [notaSelecionada, setNotaSelecionada] = useState<Nota | null>(null);
  const [contextoNota, setContextoNota] = useState<NotaContexto | null>(null);
  const [painelAberto, setPainelAberto] = useState(false);
  
  const { notificacao, sininhoPulsing, clearNotificacao } = useWebSocket();

  // Carregar cadernos e notas iniciais
  useEffect(() => {
    async function loadData() {
      try {
        const [cadernosData, notasData] = await Promise.all([
          fetchCadernos(),
          fetchNotas(),
        ]);
        setCadernos(cadernosData);
        setNotas(notasData.filter((n: Nota) => n.status_validacao === 'aprovado'));
      } catch (error) {
        console.error('Erro ao carregar dados:', error);
      }
    }
    
    loadData();
  }, []);

  // Filtrar notas por caderno
  useEffect(() => {
    async function loadNotas() {
      try {
        const notasData = await fetchNotas(cadernoSelecionado || undefined, 'aprovado');
        setNotas(notasData);
      } catch (error) {
        console.error('Erro ao carregar notas:', error);
      }
    }
    
    if (cadernoSelecionado !== null) {
      loadNotas();
    }
  }, [cadernoSelecionado]);

  const handleUploadSuccess = () => {
    // Recarrega notas após upload
    fetchNotas(cadernoSelecionado || undefined, 'aprovado')
      .then(setNotas)
      .catch(console.error);
  };

  const handleNotaClick = async (nota: Nota) => {
    setNotaSelecionada(nota);
    
    try {
      const contexto = await fetchNotaContexto(nota.id);
      setContextoNota(contexto);
      setPainelAberto(true);
    } catch (error) {
      console.error('Erro ao carregar contexto:', error);
    }
  };

  const handleAprovarNotificacao = async () => {
    if (!notificacao) return;
    
    try {
      await validarNota(notificacao.nota_id, true);
      clearNotificacao();
      
      // Recarrega notas
      const notasData = await fetchNotas(cadernoSelecionado || undefined, 'aprovado');
      setNotas(notasData);
    } catch (error) {
      console.error('Erro ao validar nota:', error);
    }
  };

  const handleRejeitarNotificacao = () => {
    clearNotificacao();
  };

  const handleSelectNotaRelacionada = async (notaId: string) => {
    try {
      const contexto = await fetchNotaContexto(notaId);
      setContextoNota(contexto);
      setNotaSelecionada(contexto.nota);
    } catch (error) {
      console.error('Erro ao carregar nota relacionada:', error);
    }
  };

  return (
    <div className="app-container">
      {/* Sidebar Esquerda - Cadernos */}
      <SidebarLeft
        cadernos={cadernos}
        cadernoSelecionado={cadernoSelecionado}
        onSelectCaderno={setCadernoSelecionado}
        sininhoPulsing={sininhoPulsing}
        onClickSininho={() => {
          if (notificacao) {
            // Abre o balão de notificação já está visível
          }
        }}
      />

      {/* Área Principal */}
      <main className="main-content">
        <div className="main-header">
          <h1 className="main-title">
            {cadernoSelecionado
              ? cadernos.find((c) => c.id === cadernoSelecionado)?.nome || 'Caderno'
              : 'Todas as Notas'}
          </h1>
          <p className="main-subtitle">
            {notas.length} {notas.length === 1 ? 'nota' : 'notas'}{' '}
            {cadernoSelecionado ? 'neste caderno' : 'no total'}
          </p>
        </div>

        <UploadArea onUploadSuccess={handleUploadSuccess} />

        <div className="notas-list">
          {notas.length > 0 ? (
            notas.map((nota) => (
              <NotaCard key={nota.id} nota={nota} onClick={handleNotaClick} />
            ))
          ) : (
            <div className="empty-state">
              <div className="empty-state-icon">📝</div>
              <h3 className="empty-state-title">Nenhuma nota ainda</h3>
              <p className="empty-state-text">
                Envie seu primeiro insight usando o formulário acima
              </p>
            </div>
          )}
        </div>
      </main>

      {/* Painel Lateral Direito - Espelho Duplo */}
      <SidebarRight
        isOpen={painelAberto}
        onClose={() => setPainelAberto(false)}
        contexto={contextoNota}
        onSelectNota={handleSelectNotaRelacionada}
      />

      {/* Balão de Notificação - Aprovação num Clique */}
      {notificacao && (
        <NotificacaoBalao
          notificacao={notificacao}
          onAprovar={handleAprovarNotificacao}
          onRejeitar={handleRejeitarNotificacao}
        />
      )}
    </div>
  );
}
