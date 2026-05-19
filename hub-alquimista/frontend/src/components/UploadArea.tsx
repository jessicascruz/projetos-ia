'use client';

import React, { useState } from 'react';
import { uploadNota } from '@/hooks/useApi';

export default function UploadArea({ onUploadSuccess }: { onUploadSuccess: () => void }) {
  const [titulo, setTitulo] = useState('');
  const [conteudo, setConteudo] = useState('');
  const [tipoOrigem, setTipoOrigem] = useState('texto');
  const [isUploading, setIsUploading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!titulo.trim() || !conteudo.trim()) return;

    setIsUploading(true);
    
    try {
      const formData = new FormData();
      formData.append('titulo', titulo);
      formData.append('tipo_origem', tipoOrigem);
      formData.append('conteudo_transcrito', conteudo);

      await uploadNota(formData);
      
      setTitulo('');
      setConteudo('');
      onUploadSuccess();
    } catch (error) {
      console.error('Erro no upload:', error);
      alert('Erro ao enviar nota. Tente novamente.');
    } finally {
      setIsUploading(false);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    
    const files = e.dataTransfer.files;
    if (files.length > 0) {
      const file = files[0];
      setTitulo(file.name);
      
      // Deteta tipo de arquivo
      if (file.type.startsWith('image/')) {
        setTipoOrigem('foto');
      } else if (file.type.startsWith('audio/')) {
        setTipoOrigem('audio');
      } else {
        setTipoOrigem('texto');
      }
      
      setConteudo(`Arquivo anexado: ${file.name} (${(file.size / 1024).toFixed(2)} KB)`);
    }
  };

  return (
    <div className="upload-area">
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={isDragging ? 'dragging' : ''}
      >
        <div className="upload-icon">📤</div>
        <p className="upload-text">
          Arraste um arquivo ou preencha o formulário abaixo
        </p>
        
        <form className="upload-form" onSubmit={handleSubmit}>
          <input
            type="text"
            placeholder="Título da nota"
            value={titulo}
            onChange={(e) => setTitulo(e.target.value)}
            disabled={isUploading}
          />
          
          <select
            value={tipoOrigem}
            onChange={(e) => setTipoOrigem(e.target.value)}
            disabled={isUploading}
            style={{
              padding: '8px 12px',
              border: '1px solid var(--border-color)',
              borderRadius: '4px',
              fontSize: '14px',
              fontFamily: 'inherit',
            }}
          >
            <option value="texto">📄 Texto</option>
            <option value="foto">📷 Foto</option>
            <option value="audio">🎤 Áudio</option>
          </select>
          
          <textarea
            placeholder="Conteúdo ou transcrição..."
            value={conteudo}
            onChange={(e) => setConteudo(e.target.value)}
            rows={3}
            disabled={isUploading}
          />
          
          <button
            type="submit"
            className="btn-upload"
            disabled={isUploading || !titulo.trim() || !conteudo.trim()}
          >
            {isUploading ? (
              <>
                <span className="loading-spinner"></span> Enviando...
              </>
            ) : (
              '✨ Enviar para Análise IA'
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
