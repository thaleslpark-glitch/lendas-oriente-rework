# Lendas do Oriente · Ragnarok — Rework

RPG de ação 3D no navegador (Three.js, tudo local, sem servidor). Junta a linha **Lendas Ragnarok** (jornada por níveis no estilo Ragnarok, personagens Forja 6) com recursos do **Lendas do Oriente v11**: traço a nanquim, tela inicial animada, pedras pintadas e o modo obra.

## Jogar
Abra o site do GitHub Pages deste repositório, clique em **Criar novo**, escolha classe, aparência, nome e dificuldade e depois **Começar a aventura**. O progresso fica salvo no seu navegador. Recomendado: Chrome ou Edge no computador (teclado e mouse).

## Modo online (contas e outros jogadores)
Com o Supabase configurado, a tela inicial pede **criar conta ou entrar** — só usuário e senha, sem e-mail, com nome reservado e um código de recuperação. O progresso fica salvo na conta (vale em qualquer aparelho), os outros jogadores aparecem no mundo com nome e nível, e **Enter** abre o chat. Sem configuração o jogo segue offline, como antes.
Como ativar (5 minutos, grátis): [`online/LEIA-ME.md`](online/LEIA-ME.md). Código: `js/32-online.js`, `js/00-online-config.js`, `online/supabase.sql`.

Direção de arte (referências de outros jogos, proporções, identidade por classe, estradas): [`docs/DIRECAO-ARTE-REFERENCIAS.md`](docs/DIRECAO-ARTE-REFERENCIAS.md).

## Controles
- **Setas:** mover · **Botão esquerdo (segurar):** mirar e atacar · **V:** seleciona o inimigo mais próximo · **A:** ataque automático no alvo
- **1–0:** habilidades · **Q / W:** poções · **Espaço:** salto · **Z:** correr · **Botão direito + arrastar:** câmera · **Roda:** zoom
- **M:** mapa e teleporte · **C** personagem · **I** inventário · **S** habilidades · **Esc** menu
- **O:** modo obra — construa sua casa (1 Fundação, 2 Parede, 3 Porta, 4 Janela, 5 Telhado; R gira; botão direito remove). A casa fica salva no personagem.
- Visual nanquim (cor, sombra chapada, hachura) com contorno suave. Desligue tudo com `#nohades` no fim do endereço. No console (F12): `E.HADES.tinta=1` volta o contorno forte do cenário.

## Jornada
| Nível | Onde |
|---|---|
| 1–30 | Arredores da Cidade de Jade e o anel de regiões do mapa principal (a pé) |
| 30–50 | Baía dos Juncos (M → Teleporte) |
| 50–75 | Planalto das Névoas (M → Teleporte) |
| 25–92 | Masmorras: Charco das Feras, Fortaleza da Horda, Cripta dos Caídos |
| 70+ | Ermos Gelados, Fronteira do Abismo, Deserto de Âmbar, Castelos do Oriente, Vale Celeste |

As missões da praça (Anciã Mei, Mestra Yara, Comandante Hao Lin) guiam a rota.

Personagens e animações: KayKit Adventurers / Skeletons (CC0, Kay Lousberg). Demais modelos GLB vieram dos pacotes CC0 levantados no projeto Lendas do Oriente; origem arquivo a arquivo ainda a confirmar.

## Visual novo (15/12/2026)
- **Vila**: casas enxaimel, barracas, calçamento e sombras reais (`js/29-vila.js`). `#classico` no endereço volta ao visual anterior.
- **Personagens, monstros e feras**: estilo cartoon heroico, com poses e movimentos novos (`js/30-postura.js` e `js/31-cartum.js`). `#posturaantiga` volta aos modelos anteriores.
- **Conferir o elenco**: abra `revisao-mobs.html` (`?tipo=human|quad|outros&pag=0&anim=idle|walk|run|attack`).
- Contorno a nanquim antigo: `E.HADES.estilo='nanquim'` no console.

## No celular (branch celular/lendas-oriente-rework)
- **Instalar como app**: abra o site no Chrome do Android → menu ⋮ → "Instalar app" (tela cheia, deitado).
- **Controles de toque** (`js/40-celular.js`, motor intocado): analógico à esquerda; ATACA, ALVO, PULO, CORRE e USAR à direita;
  MAPA, BOLSA, HAB., PERS. e MENU no alto (MENU também fecha mapa e painéis). Tocar no chão anda, tocar no monstro ataca.
  **Dois dedos arrastando** giram a câmera; **pinça** aproxima/afasta. Tela fica acesa durante a partida.
- `?toque` força os controles no PC; `?semtoque` desliga no celular.
