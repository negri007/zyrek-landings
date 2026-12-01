# ToqueFit: resumo do projeto (para continuar em outra conversa)

Atualizado em 06/11/2026.

## 1. O que é

Cada aparelho da academia tem uma **tag NFC** e um **QR code**. O aluno encosta o celular e abre, no navegador e sem app, a aula daquele aparelho. A aula tem uma instrutora 3D falando, legenda karaokê e contador de séries. A academia acompanha tudo num **painel**.

- Demonstração no ar: **https://toquefit-demo.netlify.app**
  - Celular do aluno: `#m-<aparelho>` (ex.: `#m-supino-reto`)
  - Painel da academia: `#painel`
- Primeiro cliente-alvo: academia **Red Dragon**. O roteiro da apresentação está em `docs/apresentacao-reddragon.md`.
- O projeto é feito em dupla: eu (GitHub `negri007`) e meu sócio. O sócio fez as funções do Netlify (sala ao vivo e área do aluno) e publica o site.

## 2. Tecnologia e onde fica

- Repositório: `github.com/negri007/zyrek-landings`, pasta `toquefit-v2/`.
- Vite + TypeScript + three.js (cena 3D) + Motion (animações). Tudo em pt-BR.
- Hospedagem: **Netlify**, site `toquefit-demo` (`toquefit-demo.netlify.app`). Hoje a publicação é feita por upload, não pelo Git.
- Servidor: Netlify Functions + Netlify Blobs.
  - `netlify/functions/chamados.mjs`: "Chamar instrutor" ao vivo.
  - `netlify/functions/academias.mjs`: área do aluno e fichas.
- Vozes: **edge-tts**, de graça. Voz `pt-BR-ThalitaMultilingualNeural`, ritmo +4%, nos 7 roteiros. Gerar com `python ferramentas/gerar_voz.py --roteiro <slug>`. Conferir com `node ferramentas/checar-roteiros.mjs` ou `npm run checar`.
- Instrutora 3D: modelo `michelle.glb` (SkinnedMesh "Ch03", ossos do Mixamo).
- Rodar local: `npm install` e `npm run dev`. No meu PC ela roda na porta 5179, pelo `.claude/launch.json`.

**Regras combinadas:**
- Chaves de API só no `.env`, nunca no código.
- Primeiro o que é gratuito. Antes de qualquer serviço pago (ex.: ElevenLabs), me dizer o custo.
- Cloudflare: não quero pagar por agora. Ficamos no Netlify.
- Só fazer commit e push quando eu pedir.
- Quando eu pedir "me mostra antes", fazer só a prévia e não aplicar no app.

## 3. O que o app já tem

- **7 aparelhos com instrutora 3D**, voz e legenda: supino reto, leg press 45°, cadeira extensora, cadeira flexora, desenvolvimento na máquina, remada baixa, puxada frontal. O crossover fica sem roteiro e usa vídeo comum.
- **Giro 360°:** o aluno arrasta para girar a câmera em volta do aparelho. Ela volta sozinha depois de 9 s parada, se o vídeo estiver tocando.
- **Contador de séries** com descanso e tela sempre acesa durante o treino.
- **Chamar instrutor:** o chamado chega ao painel em outro aparelho em até 4 s, por meio de uma "sala" de 6 letras.
- **Área do aluno:**
  - O instrutor cria a ficha semanal a partir de um modelo e manda um link pessoal pelo WhatsApp.
  - O aluno vê o treino do dia, marca o que fez, anota a carga e diz como foi (leve, na medida, pesado, senti dor).
  - Ao encostar na tag, aparece o exercício da ficha dele naquele aparelho.
  - Guarda só o nome do aluno, por causa da LGPD.
- **Painel:**
  - Toques do dia (NFC e QR), aparelhos mais usados e chamados esperando, com tempo de espera.
  - Alunos sumidos, alunos que sentiram dor e fichas vencendo.
  - Planilha, etiquetas para imprimir e alunos de exemplo para a apresentação.

## 4. O que fizemos nesta conversa

### 4.1 Painel mais limpo e chamativo (já no GitHub)

Mantive tudo o que o sócio fez e só reorganizei o visual:
- Cabeçalho com um menu **"Mais"** (planilha, etiquetas, restaurar exemplo), o botão "Cadastrar aparelho" e o botão "Testar no celular" (aparece quando não há sala ao vivo).
- **Destaques para chamar atenção:**
  - Status ao vivo ("N alunos esperando instrutor agora").
  - Tempo de espera em minutos, que muda de cor quando atrasa.
  - Selo "Mais usado" na tabela.
  - Seta ▲/▼ com a variação dos toques.
  - Medidor animado de ajuda.
- Tabela de aparelhos mais enxuta: Aparelho, Tag, Toques, Treino hoje e Editar.
- A área do aluno começa com o botão "Ativar área do aluno".
- A dica "gire 360°" só aparece depois que o botão de ouvir some.
- A voz do leg press (Thalita) passou para as outras 6 aulas, e os 58 áudios foram regerados.

**Branch:** `toquefit-visual-voz`. Commit `1acc8d2`, já enviado ao GitHub. Ainda **não foi juntado na `main`**. Para abrir o pedido de junção: https://github.com/negri007/zyrek-landings/pull/new/toquefit-visual-voz

### 4.2 Peça física: placa, tag NFC e adesivo

- Placa de 50 × 75 mm, impressa em 3D: base presa no aparelho e tampa com a tag NFC de Ø25 mm a cerca de 10 mm do metal. Arquivos em `peca-nfc/placa/` (STL, SCAD e desenhos com medidas).
- Também existe uma versão antiga em forma de anilha redonda: `peca-nfc/tag-anilha.scad` e `peca-nfc/tampas/`, com 8 tampas e um QR 3D cada.
- **Adesivo do supino, 46 × 71 mm**, colado no rebaixo da placa:
  - Fundo preto e amarelo, desenho do supino e o texto "ENCOSTE O CELULAR e veja como fazer".
  - QR no canto: "Sem NFC? aponte a câmera".
  - O centro do círculo escuro fica bem em cima da tag.
  - **QR corrigido:** antes apontava para `toquefit-zyrek.pages.dev`, um endereço da Cloudflare que nunca existiu. Agora aponta para **`https://toquefit-demo.netlify.app/Q/A01`**. QR versão 2, conferido lendo a imagem.
  - Arquivos: `peca-nfc/adesivo.png` (prévia), `peca-nfc/adesivo-supino-impressao.pdf` (gráfica, no tamanho real) e `peca-nfc/adesivo-supino-600dpi.png`.
- **Pendências da peça:**
  - As tampas em forma de anilha e o `tampas/links.csv` ainda usam o endereço antigo `pages.dev`.
  - As imagens antigas `placa-adesivo.png` e `placa-mockup.png` também.

### 4.3 Links curtos e o `_redirects` (pendente)

- O app entende `/N/A01` (veio da tag NFC) e `/Q/A01` (veio do QR). Os dois abrem o aparelho cuja tag termina em `-A01` (o supino, `TF-A01`) e contam a origem no painel.
- Para isso funcionar no Netlify, o arquivo `public/_redirects` precisa ir junto na publicação. Ele já está no projeto, na branch `toquefit-visual-voz`.
- **Hoje o site no ar foi publicado sem esse arquivo**, então `/N/A01` e `/Q/A01` dão **erro 404**. O adesivo impresso só passa a funcionar depois de publicar uma versão nova com o `_redirects`.
- Não renomear o site `toquefit-demo` e não trocar a tag `TF-A01`, porque o endereço está impresso.

### 4.4 Como gravar a tag NFC (passo a passo que combinamos)

1. **Para testar hoje**, grave o link normal, que funciona sem o `_redirects`: `https://toquefit-demo.netlify.app/#m-supino-reto`. Ele também aparece no painel: clique no aparelho, depois em "Tag e QR Code" e em "Copiar link".
2. Instale o app gratuito **NFC Tools** e siga: Escrever → Adicionar um registro → URL/URI → colar o link → Escrever → encostar a tag no celular.
3. Teste com o celular desbloqueado, já no aparelho de metal. Se não ler, use uma tag anti-metal (com ferrite).
4. **Não trave a tag ainda**, porque travar é permanente. Depois de publicar com o `_redirects`, regrave com `https://toquefit-demo.netlify.app/N/A01`. Assim o painel conta o toque como NFC.
5. Use um dos aparelhos que já existem. Um aparelho cadastrado na demonstração fica só no navegador onde foi criado e não existe no celular.

### 4.5 Músculo trabalhado aparecendo na instrutora (só prévia, nada aplicado)

A ideia: durante o exercício, mostrar no corpo da instrutora o músculo que está trabalhando.
- **Versão 1 (região pintada):** uma mancha vermelha translúcida na região do músculo. Achamos genérico.
- **Versão 2 (músculo desenhado):**
  - Cada parte do músculo desenhada no corpo com contorno, sulcos, fibras e brilho, presa ao esqueleto, então acompanha o movimento.
  - Ficou boa na extensora, na remada e na puxada.
  - No leg press e no desenvolvimento fica pequena na câmera da aula.
  - Na flexora, a parte de trás da coxa fica escondida contra o banco.
  - O supino usa só o bonequinho do canto.
- **Bonequinho no canto:** mapa do corpo de frente e de costas, com o músculo aceso e o nome ("Quadríceps", "Costas: dorsais e bíceps").
- **Versão 3, realista no estilo de ilustração de anatomia (feita só na remada):**
  - Relevo de verdade, que reage à luz.
  - Músculos: trapézio, deltoide de trás, infraespinal, redondo maior, dorsais e a fáscia da lombar em branco perolado.
  - Vídeo com giro de 360° em volta do tronco.
  - Liberei ignorar a regra de "não ser vulgar", mas não era isso que limitava: era a técnica.
- **Para levar ao app:**
  - Cada aula precisa de um **close de câmera no músculo** durante o esforço. Hoje a câmera livre gira em volta do aparelho inteiro.
  - Pulsar o músculo nos trechos de força.
  - Colocar o bonequinho no canto.
  - Custo zero, porque é só código, e leve no celular.
- **Ideia para depois:** estilo colorido, com uma cor por grupo muscular, números e linhas apontando, como nas ilustrações de academia do Instagram. Dá para fazer com desenho próprio, sem usar a arte de ninguém. A limitação é que o corpo 3D é de desenho animado e de roupa, não um corpo atlético. Faltaria desenhar peitoral, abdômen, bíceps, tríceps, glúteo, panturrilha etc. Combinamos de testar primeiro em um aparelho só, e só quando eu pedir.
- Os arquivos da prévia estão na pasta temporária da sessão (`scratchpad/previa`: `desenho2.js`, `desenho3.js`, `bonequinho.js`, `close.js`). Não estão no projeto. Se for aplicar, o código vai para `src/cena/` e `src/player/`.

## 5. Pendências e próximos passos

1. **Publicar no Netlify uma versão com o `public/_redirects`.** Isso faz o QR do adesivo e os links `/N/` funcionarem.
2. Juntar a branch `toquefit-visual-voz` na `main`, se aprovado.
3. Testar a tag e a placa no aparelho de metal. Depois de publicar, regravar com `/N/A01` e travar.
4. Refazer as tampas em forma de anilha e o `links.csv` com o endereço do Netlify, se essa versão for usada.
5. Fazer o adesivo dos outros aparelhos (A02 a A08), com o QR de cada um.
6. Músculo no app: decidir entre o estilo realista (versão 3) e o colorido, aplicar primeiro em um aparelho e criar o close de câmera por cena.
7. Na versão comercial: login de verdade (ex.: Supabase), vídeos gravados pela academia salvos no servidor, e talvez um domínio curto próprio.

Fora do ToqueFit, ficaram sem commit no repositório mudanças nas landings (`celular/`, `landings-motion/`), imagens do `.impeccable` e zips de demonstração. Elas não têm relação com este projeto.
