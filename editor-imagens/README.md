# Editor de Imagens

Editor de imagens em camadas, no estilo do Canva, que roda 100% no navegador.

## Funcionalidades

- **Camadas**: imagens, textos, retângulos e círculos. Reordenar (arrastar ou ↑/↓), ocultar, bloquear, renomear (duplo clique), duplicar e excluir.
- **Mover, redimensionar e girar** com alças (rotação com encaixe a cada 45°), opacidade e espelhamento.
- **Remover fundo com IA** (`@imgly/background-removal`): o modelo roda no próprio navegador, sem enviar a imagem a servidor. Na primeira vez ele é baixado (~40 MB) e depois fica em cache.
- **Borracha**: apaga pixels com pincel de tamanho e dureza ajustáveis.
- **Restaurar**: pincel que traz de volta os pixels originais (útil para corrigir a remoção de fundo).
- **Varinha mágica**: clique numa cor para apagar todos os pixels parecidos (tolerância e "só área conectada").
- **Cortar sobras** transparentes, voltar ao **original**, ajustar o documento ao tamanho da imagem.
- **Texto** com fontes do Google Fonts, negrito/itálico, alinhamento, cor e contorno.
- **Documento** com tamanhos prontos (Instagram, Story, A4, YouTube…), personalizado, cor de fundo ou transparente.
- **Desfazer/refazer** (inclusive edições de pixels), zoom (Ctrl + rolagem).
- **Exportar** em PNG (com transparência) ou JPG, em 0,5× a 3×.
- Importar arrastando arquivos, pelo botão ou colando (Ctrl+V). Funciona com toque no celular.

## Atalhos

| Tecla | Ação |
| --- | --- |
| V / E / R / W | Selecionar / Borracha / Restaurar / Varinha |
| T | Novo texto |
| [ e ] | Diminuir / aumentar pincel |
| Setas (Shift = 10px) | Mover camada |
| Delete | Excluir camada |
| Ctrl+D | Duplicar |
| Ctrl+Z / Ctrl+Shift+Z | Desfazer / refazer |
| Esc | Tirar seleção |

## Como rodar

```bash
cd editor-imagens
npm install
npm run dev      # desenvolvimento em http://localhost:5173
npm run build    # gera a pasta dist/ (site estático, pode publicar em Netlify/Vercel/GitHub Pages)
```

## Tecnologias

React 18 + TypeScript + Vite, [Konva](https://konvajs.org/) para o canvas, Zustand para o estado.

Cada camada de imagem guarda dois canvases: o **atual** (editado) e o **original**. Toda edição de pixels cria uma cópia do canvas atual, então o histórico de desfazer guarda as versões anteriores sem copiar a imagem inteira a cada pincelada.

> Licença: `@imgly/background-removal` é AGPL-3.0. Para uso comercial fechado, veja a licença comercial da IMG.LY ou troque por outro modelo.
