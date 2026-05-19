"""
Hub Alquimista de Ideias - Backend FastAPI
Sistema de captura e organização de conhecimento com IA contextual
"""

from fastapi import FastAPI, HTTPException, UploadFile, File, BackgroundTasks, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
from datetime import datetime
import uuid
import asyncio
import json

# Modelos de Dados
class Caderno(BaseModel):
    id: str
    nome: str
    descricao: Optional[str] = None
    criado_em: datetime = Field(default_factory=datetime.utcnow)

class Nota(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    titulo: str
    tipo_origem: str  # "texto", "foto", "audio"
    conteudo_transcrito: str
    cadernos_associados: List[str] = []
    tags_contextuais: List[str] = []
    status_validacao: str = "pendente"  # "pendente", "aprovado", "rejeitado"
    data_criacao: datetime = Field(default_factory=datetime.utcnow)
    metadata: Optional[Dict[str, Any]] = None

class NotaCriacao(BaseModel):
    titulo: str
    tipo_origem: str
    conteudo_transcrito: str
    cadernos_associados: List[str] = []
    tags_contextuais: List[str] = []

class NotaValidacao(BaseModel):
    nota_id: str
    aprovado: bool

class NotificacaoAlquimista(BaseModel):
    nota_id: str
    titulo: str
    caderno_sugerido: str
    mensagem: str

# Estado da Aplicação (em memória para demonstração)
notas_db: Dict[str, Nota] = {}
cadernos_db: Dict[str, Caderno] = {
    "caderno_estudos_id": Caderno(id="caderno_estudos_id", nome="Estudos", descricao="Material de estudo e aprendizagem"),
    "caderno_projetos_id": Caderno(id="caderno_projetos_id", nome="Projetos Pessoais", descricao="Projetos pessoais e ideias"),
    "caderno_referencias_id": Caderno(id="caderno_referencias_id", nome="Referências", descricao="Artigos e referências técnicas")
}
websocket_connections: List[WebSocket] = []

# App FastAPI
app = FastAPI(
    title="Hub Alquimista de Ideias",
    description="Sistema de captura e organização de conhecimento com IA contextual",
    version="1.0.0"
)

# CORS para permitir frontend Next.js
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Simulação de processamento de IA em segundo plano (Sinfonia Silenciosa)
async def processar_ia_background(nota_id: str, arquivo_tipo: str):
    """
    Processa a nota em segundo plano simulando análise de IA
    - Transcrição de áudio/foto
    - Identificação de contexto
    - Sugestão de cadernos
    - Detecção de múltiplas categorias (Espelho Duplo)
    """
    await asyncio.sleep(3)  # Simula tempo de processamento
    
    if nota_id not in notas_db:
        return
    
    nota = notas_db[nota_id]
    
    # Simula análise de IA
    cadernos_sugeridos = ["caderno_estudos_id"]
    tags_sugeridas = ["Processado por IA"]
    
    # Detecção de Espelho Duplo - nota pode pertencer a múltiplos cadernos
    if "projeto" in nota.conteudo_transcrito.lower() or "app" in nota.conteudo_transcrito.lower():
        cadernos_sugeridos.append("caderno_projetos_id")
        tags_sugeridas.append("Multi-contexto")
    
    if "código" in nota.conteudo_transcrito.lower() or "arquitetura" in nota.conteudo_transcrito.lower():
        cadernos_sugeridos.append("caderno_referencias_id")
    
    # Atualiza nota com resultados da IA
    nota.cadernos_associados = cadernos_sugeridos
    nota.tags_contextuais = tags_sugeridas
    notas_db[nota_id] = nota
    
    # Notifica frontend via WebSocket (Sininho Alquimista)
    notificacao = NotificacaoAlquimista(
        nota_id=nota_id,
        titulo=nota.titulo,
        caderno_sugerido=cadernos_db[cadernos_sugeridos[0]].nome,
        mensagem=f"Detetado novo insight. Organizado em '{cadernos_db[cadernos_sugeridos[0]].nome}'. Validar?"
    )
    
    # Envia notificação para todos os clientes conectados
    for ws in websocket_connections[:]:
        try:
            await ws.send_json(notificacao.dict())
        except:
            websocket_connections.remove(ws)

# Endpoints
@app.get("/")
def root():
    return {"message": "Hub Alquimista de Ideias API", "version": "1.0.0"}

@app.get("/api/cadernos", response_model=List[Caderno])
def listar_cadernos():
    """Lista todos os cadernos disponíveis"""
    return list(cadernos_db.values())

@app.get("/api/notas", response_model=List[Nota])
def listar_notas(caderno_id: Optional[str] = None, status: Optional[str] = None):
    """
    Lista notas com filtros opcionais
    - Se caderno_id fornecido, retorna notas associadas a esse caderno (inclui espelhadas)
    - Se status fornecido, filtra por status de validação
    """
    notas = list(notas_db.values())
    
    if caderno_id:
        notas = [n for n in notas if caderno_id in n.cadernos_associados]
    
    if status:
        notas = [n for n in notas if n.status_validacao == status]
    
    # Ordena por data de criação (mais recentes primeiro)
    notas.sort(key=lambda x: x.data_criacao, reverse=True)
    
    return notas

@app.get("/api/notas/{nota_id}", response_model=Nota)
def obter_nota(nota_id: str):
    """Obtém detalhes de uma nota específica"""
    if nota_id not in notas_db:
        raise HTTPException(status_code=404, detail="Nota não encontrada")
    return notas_db[nota_id]

@app.post("/api/notas/upload")
async def upload_nota(
    background_tasks: BackgroundTasks,
    titulo: str,
    tipo_origem: str,
    conteudo_transcrito: str,
    arquivo: Optional[UploadFile] = File(None)
):
    """
    Upload de nova nota (texto, foto ou áudio)
    Inicia processamento em segundo plano (Sinfonia Silenciosa)
    """
    nota_id = str(uuid.uuid4())
    
    nota = Nota(
        id=nota_id,
        titulo=titulo,
        tipo_origem=tipo_origem,
        conteudo_transcrito=conteudo_transcrito,
        status_validacao="pendente"
    )
    
    notas_db[nota_id] = nota
    
    # Inicia processamento de IA em segundo plano
    background_tasks.add_task(processar_ia_background, nota_id, tipo_origem)
    
    return {"nota_id": nota_id, "status": "processando", "mensagem": "Nota enviada para processamento"}

@app.post("/api/notas/validar")
def validar_nota(validacao: NotaValidacao):
    """
    Validação de nota (Aprovação num Clique)
    Usuário aprova ou rejeita sugestões da IA
    """
    if validacao.nota_id not in notas_db:
        raise HTTPException(status_code=404, detail="Nota não encontrada")
    
    nota = notas_db[validacao.nota_id]
    nota.status_validacao = "aprovado" if validacao.aprovado else "rejeitado"
    notas_db[validacao.nota_id] = nota
    
    return {"nota_id": validacao.nota_id, "status": nota.status_validacao}

@app.get("/api/notas/{nota_id}/contexto")
def obter_contexto_nota(nota_id: str):
    """
    Obtém contexto completo da nota para o Painel Espelho Duplo
    Retorna cadernos associados e notas relacionadas
    """
    if nota_id not in notas_db:
        raise HTTPException(status_code=404, detail="Nota não encontrada")
    
    nota = notas_db[nota_id]
    
    # Informações dos cadernos associados
    cadernos_info = []
    for caderno_id in nota.cadernos_associados:
        if caderno_id in cadernos_db:
            cadernos_info.append({
                "id": caderno_id,
                "nome": cadernos_db[caderno_id].nome,
                "descricao": cadernos_db[caderno_id].descricao
            })
    
    # Notas relacionadas (mesmas tags ou cadernos)
    notas_relacionadas = []
    for other_id, other_nota in notas_db.items():
        if other_id != nota_id and other_nota.status_validacao == "aprovado":
            # Calcula afinidade baseada em tags e cadernos compartilhados
            tags_comuns = set(nota.tags_contextuais) & set(other_nota.tags_contextuais)
            cadernos_comuns = set(nota.cadernos_associados) & set(other_nota.cadernos_associados)
            
            afinidade = (len(tags_comuns) * 30 + len(cadernos_comuns) * 20)
            
            if afinidade > 0:
                notas_relacionadas.append({
                    "id": other_id,
                    "titulo": other_nota.titulo,
                    "afinidade": min(afinidade, 100),  # Max 100%
                    "tags_comuns": list(tags_comuns)
                })
    
    # Ordena por afinidade
    notas_relacionadas.sort(key=lambda x: x["afinidade"], reverse=True)
    
    return {
        "nota": nota,
        "cadernos": cadernos_info,
        "notas_relacionadas": notas_relacionadas[:5]  # Top 5 relacionadas
    }

@app.websocket("/ws/notificacoes")
async def websocket_endpoint(websocket: WebSocket):
    """
    WebSocket para notificações em tempo real (Sininho Alquimista)
    Envia notificações quando IA termina processamento
    """
    await websocket.accept()
    websocket_connections.append(websocket)
    
    try:
        while True:
            # Mantém conexão ativa
            await websocket.receive_text()
    except WebSocketDisconnect:
        websocket_connections.remove(websocket)

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
