// Tipos TypeScript para o Hub Alquimista

export interface Caderno {
  id: string;
  nome: string;
  descricao?: string;
  criado_em?: string;
}

export interface Nota {
  id: string;
  titulo: string;
  tipo_origem: 'texto' | 'foto' | 'audio';
  conteudo_transcrito: string;
  cadernos_associados: string[];
  tags_contextuais: string[];
  status_validacao: 'pendente' | 'aprovado' | 'rejeitado';
  data_criacao: string;
  metadata?: Record<string, any>;
}

export interface NotificacaoAlquimista {
  nota_id: string;
  titulo: string;
  caderno_sugerido: string;
  mensagem: string;
}

export interface NotaContexto {
  nota: Nota;
  cadernos: CadernoInfo[];
  notas_relacionadas: NotaRelacionada[];
}

export interface CadernoInfo {
  id: string;
  nome: string;
  descricao?: string;
}

export interface NotaRelacionada {
  id: string;
  titulo: string;
  afinidade: number;
  tags_comuns: string[];
}

export interface UploadFormData {
  titulo: string;
  tipo_origem: string;
  conteudo_transcrito: string;
}
