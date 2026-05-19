# Hub Alquimista de Ideias (Second Brain)

Sistema web minimalista de captura e organização de conhecimento, unindo a filosofia de um *Second Brain* com inteligência contextual oculta.

## 🎨 Experiência de Utilizador (UX) e Design Visual

O sistema adota uma interface ultra-minimalista inspirada no Notion, onde a clareza visual ajuda o utilizador a focar-se no que realmente importa: as suas ideias.

- **Ecrã Central**: Uma lista clássica e limpa de notas, exibindo título, formato de origem (texto, foto ou áudio) e data.
- **Barra Lateral Esquerda**: Navegação pelos Cadernos Automáticos gerados pela IA.
- **Painel Lateral Direito (O Painel de Reações)**: Um menu retrátil que só aparece quando o utilizador quer explorar as conexões de uma nota.

---

## 🎭 A Coreografia das Três Ideias Fundidas

O grande diferencial deste sistema é a forma como três conceitos independentes trabalham em perfeita harmonia nos bastidores:

### A. O Fluxo "Sinfonia Silenciosa"

**O Conceito**: O utilizador nunca deve ser interrompido por ecrãs de carregamento enquanto a IA processa uma nova foto ou áudio.

**O Fluxo**: 
1. Ao fazer o upload de um rascunho em papel ou gravar um insight em áudio, o sistema envia o arquivo para segundo plano.
2. O utilizador continua a navegar livremente.

**O Sinal**: Assim que a IA termina a transcrição e análise contextual, o **"Sininho Alquimista"** na barra lateral emite uma pulsação de luz muito suave e discreta. O conhecimento está pronto.

### B. O Sistema "Aprovação num Clique"

**O Conceito**: A IA organiza, mas o controlo final pertence sempre ao utilizador, de forma rápida e indolor.

**O Fluxo**: 
1. Ao clicar no Sininho Alquimista, abre-se um pequeno balão dinâmico na interface que mostra um resumo da nota recém-chegada.

**A Ação**: O balão diz: *"Detetado novo insight. Organizado em 'Estudos'. Validar?"*. Com apenas um clique no botão de *Check* (✓), o utilizador aceita a sugestão e a nota assume o seu lugar oficial no ecossistema.

### C. O Painel "Espelho Duplo"

**O Conceito**: Uma ideia rica pertence frequentemente a mais do que um mundo (ex: um rascunho de código que serve para os *Estudos* e para um *Projeto Pessoal*). O sistema elimina a necessidade de duplicar arquivos.

**O Fluxo**: 
1. A IA identifica a dupla relevância e faz a nota aparecer de forma espelhada em ambos os cadernos na barra esquerda.

**A Ponte**: 
2. Ao abrir a nota dentro do caderno *Estudos*, ela exibe uma pequena etiqueta discreta indicando que também vive em *Projetos Pessoais*.
3. Ao clicar nessa etiqueta, o **Painel Lateral de Reações** expande-se à direita, revelando como essa nota serve de ponte contextual entre os teus dois mundos e listando outras notas semelhantes com a sua percentagem de afinidade.

---

## 🏗️ Arquitetura

- **Backend**: FastAPI (Python) - API REST + WebSocket
- **Frontend**: Next.js 14 (React + TypeScript)

---

## ✨ Funcionalidades Principais

### 1. Sinfonia Silenciosa
Processamento de IA em segundo plano sem interromper o usuário. Upload de notas (texto, foto ou áudio) é enviado para processamento assíncrono.

### 2. Aprovação num Clique
Notificações via WebSocket com balão dinâmico para validação rápida das sugestões da IA.

### 3. Painel Espelho Duplo
Uma nota pode pertencer a múltiplos cadernos sem duplicação. O painel lateral revela conexões contextuais entre notas relacionadas.

---

## 📁 Estrutura do Projeto

```
hub-alquimista/
├── backend/
│   ├── main.py              # API FastAPI
│   └── requirements.txt     # Dependências Python
└── frontend/
    ├── src/
    │   ├── app/
    │   │   ├── globals.css  # Estilos globais
    │   │   ├── layout.tsx   # Layout principal
    │   │   └── page.tsx     # Página principal
    │   ├── components/
    │   │   ├── SidebarLeft.tsx      # Navegação de cadernos
    │   │   ├── SidebarRight.tsx     # Painel Espelho Duplo
    │   │   ├── NotaCard.tsx         # Card de nota
    │   │   ├── UploadArea.tsx       # Área de upload
    │   │   └── NotificacaoBalao.tsx # Balão de notificação
    │   ├── hooks/
    │   │   └── useApi.ts    # Hooks e funções de API
    │   └── types/
    │       └── index.ts     # Tipos TypeScript
    ├── package.json
    └── tsconfig.json
```

---

## 🚀 Instalação e Execução

### Backend

```bash
cd hub-alquimista/backend

# Criar ambiente virtual (opcional)
python -m venv venv
source venv/bin/activate  # Linux/Mac
# ou
venv\Scripts\activate  # Windows

# Instalar dependências
pip install -r requirements.txt

# Executar servidor
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

A API estará disponível em `http://localhost:8000`  
Documentação Swagger em `http://localhost:8000/docs`

### Frontend

```bash
cd hub-alquimista/frontend

# Instalar dependências
npm install

# Executar em modo desenvolvimento
npm run dev
```

O frontend estará disponível em `http://localhost:3000`

---

## 💾 Modelo de Dados

Cada nota segue esta estrutura JSON:

```json
{
  "id": "nota_alquimista_001",
  "titulo": "Insight sobre Arquitetura de Software",
  "tipo_origem": "audio",
  "conteudo_transcrito": "Ideia para estruturar o fluxo de dados do novo app usando uma fila assíncrona. Bom para rever nos estudos de engenharia.",
  "cadernos_associados": ["caderno_estudos_id", "caderno_projetos_id"],
  "tags_contextuais": ["Arquitetura", "Backend", "Fluxo de Dados"],
  "status_validacao": "aprovado",
  "data_criacao": "2026-05-18T21:50:00Z"
}
```

**Campos principais:**
- `cadernos_associados`: Array de IDs que permite o "Espelho Duplo" sem duplicar ficheiros
- `status_validacao`: Controla o fluxo de "Aprovação num Clique" (`pendente`, `aprovado`, `rejeitado`)
- `tags_contextuais`: Usado pela IA para identificar conexões entre notas

---

## 🔌 Endpoints da API

| Método | Endpoint | Descrição |
|--------|----------|-----------|
| `GET` | `/api/cadernos` | Lista todos os cadernos |
| `GET` | `/api/notas` | Lista notas (com filtros opcionais por caderno) |
| `GET` | `/api/notas/{id}` | Obtém detalhes de uma nota |
| `POST` | `/api/notas/upload` | Upload de nova nota (processamento assíncrono) |
| `POST` | `/api/notas/validar` | Valida nota (aprova/rejeita) |
| `GET` | `/api/notas/{id}/contexto` | Obtém contexto completo (Espelho Duplo) |
| `WS` | `/ws/notificacoes` | WebSocket para notificações em tempo real |

---

## 🛠️ Tecnologias Utilizadas

### Backend
- **FastAPI** - Framework web assíncrono
- **Pydantic** - Validação de dados
- **Uvicorn** - Servidor ASGI
- **WebSockets** - Comunicação em tempo real
- **Python 3.10+**

### Frontend
- **Next.js 14** (App Router)
- **React 18**
- **TypeScript**
- **CSS Modules**

---

## 🧭 Próximos Passos

1. [ ] Implementar banco de dados persistente (SQLite/PostgreSQL)
2. [ ] Integrar com API de IA real para transcrição e análise (Whisper, GPT-4, etc.)
3. [ ] Adicionar autenticação de usuários
4. [ ] Implementar upload real de arquivos (imagens, áudio)
5. [ ] Adicionar busca full-text nas notas
6. [ ] Exportar/importar notas em formatos variados (Markdown, PDF)
7. [ ] Melhorar animações do "Sininho Alquimista"
8. [ ] Adicionar tema escuro/claro

---

## 📝 Licença

Este projeto é open-source e está disponível sob a licença MIT.
