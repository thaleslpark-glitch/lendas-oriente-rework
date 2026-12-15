# Direção de arte — referências e regras (15/12/2026)

Guia para personagens, silhueta por classe, formas e estradas. Vale para tudo que entrar no jogo a partir desta data.
Fontes no fim. Números marcados **[rec]** são síntese nossa a partir das fontes, não padrão publicado.

## 1. Jogos de referência (aprender a lição, nunca copiar personagens, nomes ou arte)

| Jogo | Lição |
|---|---|
| Diablo III | Legibilidade em 1º lugar: formas grandes e ousadas; julgar o personagem **na câmera do jogo**, não de frente. |
| Torchlight II/III | Armadura cria silhueta forte na câmera padrão; detalhe miúdo some — ombreiras, chapéus e armas grandes. |
| Team Fortress 2 | Classe = silhueta + arma; leitura: equipe → classe → arma. Rim light no lugar de contorno preto; sombreamento que varia matiz. |
| WoW / Warcraft III | Mãos, ombros e armas exagerados; cor chapada saturada; feito para PCs fracos (como o navegador). |
| Hades | Identidade nasce do conceito/personalidade; paleta forte por personagem. |
| Albion Online | Cada bioma com paleta própria; estradas como sistema que liga as zonas. |
| Diablo IV (contraponto) | Formas maiores na armadura; transição estrada↔natureza tratada como etapa própria. |
| Ragnarok Online (contraponto) | Chibi ~1:3 — só para mascotes/pets. É o efeito que **não** queremos nos heróis. |
| Black Desert (contraponto) | Realismo 1:7,5 com muito detalhe some na câmera alta. |

## 2. Proporções (câmera de cima)

- Ideal heroico de Loomis: 8 cabeças. Cartum adulto: 5–6. Chibi: 2–3.
- A câmera de cima **aumenta** a cabeça na tela (cabeça mais perto da lente, pernas escondidas).
- **[rec] Heróis 1:5,5–1:6** (na tela parece ~1:5). NPCs civis 1:5. Chibi só em pets.
- **[rec]** Ombros: 2,5–3 larguras de cabeça no guerreiro, 2 na arqueira/mago. Mãos ~0,8 e pés ~1,2 do comprimento da cabeça.
- **[rec]** Armas e escudos 1,3–1,5× o real. Topo da cabeça (chapéu, coque, elmo) é o que a câmera mais vê.

## 3. Identidade por classe

Linguagem de formas: quadrado = força/estabilidade; triângulo = perigo/agilidade; círculo = amigável/místico.
Teste da silhueta preta e **regra dos 50 px**: reduzida a ~50 px de altura, a classe se reconhece pela silhueta e por uma cor (60% principal / 30% secundária / 10% acento).

| Classe | Forma | Assinatura visível de cima | Paleta |
|---|---|---|---|
| Guerreiro (guardião) | Quadrado: tronco em V, ombreiras grandes | Espada larga / guandao, ombreira lacada | Vermelho laca + bronze + preto |
| Mago (feiticeira) | Triângulo: manto em sino, chapéu alto | Cajado com orbe emissivo, mangas largas | Índigo + dourado + branco |
| Invocador (domador) | Círculo: capa de pele arredondada, corpo baixo | Máscara/totem animal, fera ao lado | Jade + marrom + osso |
| Arqueira (caçadora) | Triângulo esguio, assimétrico | Arco longo maior que ela, aljava, rabo de cavalo | Musgo + couro + cobre |

## 4. Fugir do visual "geométrico"

1. 16–24 segmentos radiais onde a silhueta é curva (cabeça, ombro, quadril); 8 em peças pequenas.
2. Membros afilados (Lathe/loft com barriga muscular); Tube ao longo de curva para cachecol, cauda, corda.
3. Taper: topo ≠ base nos cilindros. 4. Bevel (RoundedBox) em armadura e baús — canto vivo grita "bloco".
5. Normais suaves (mergeVertices + computeVertexNormals); facetado só de propósito (rocha, cristal).
6. Sobreposição de camadas: manga, faixa, gola, mechas. 7. Toon de 3 tons (gradientMap + NearestFilter).
8. Rim light fresnel `pow(1-N·V,2)`. 9. Contorno fino e colorido (marrom escuro), não preto puro.
10. AO falsa por cor de vértice nas juntas. 11. GLBs e peças procedurais com o mesmo material e contorno.

## 5. Estradas legíveis de cima

- Contraste de **valor** (claro sobre escuro, ou o inverso na neve) + borda (meio-fio, grama alta, cerca, lanternas).
- **[rec]** Estrada principal 3–4 larguras de personagem; trilha 1,5–2.
- Junções em T/Y alargadas com marco (poço, árvore, pedra) — vira landmark.
- **Regra: todo portão, vila, dungeon e waypoint tem estrada chegando nele.**
- Por região: jade (laje verde-clara, meio-fio dourado), enxaimel (terra e cascalho), gelo (pedra escura, postes), deserto (arenito, pilares), pântano (passarela elevada).

## Fontes
[Proko – proporções](https://www.proko.com/course-lesson/human-proportions-idealistic-figures/notes) ·
[Pixune – chibi](https://pixune.com/blog/chibi-art-style/) · [DX Town art style](https://pineight.com/mw/page/DX_Town_art_style.xhtml) ·
[Valve GDC 2008 – TF2](https://cdn.steamstatic.com/apps/valve/2008/GDC2008_StylizationWithAPurpose_TF2.pdf) ·
[Mitchell et al. SIGGRAPH 2007](https://www.cs.princeton.edu/courses/archive/fall07/cos597B/papers/mitchell-team-fortress.pdf) ·
[GDC Vault – The Art of Diablo 3](https://gdcvault.com/play/1015306/The-Art-of-Diablo) · [80.lv – Blizzard art philosophy D3](https://80.lv/articles/blizzard-art-philosophy-in-diablo-iii/) ·
[80.lv – Albion world](https://80.lv/articles/albion-online-how-to-create-a-world-for-an-online-game) · [Game Informer – Jen Zee](https://www.gameinformer.com/exclusive-video/2024/07/05/supergiant-games-art-director-jen-zee-on-the-making-of-hades-ii) ·
[Creative Bloq – shape language](https://www.creativebloq.com/art/digital-art/how-shape-can-make-or-break-your-character-art) ·
[three.js – MeshToonMaterial](https://threejs.org/docs/pages/MeshToonMaterial.html.md) · [three.js – OutlineEffect](https://threejs.org/docs/pages/OutlineEffect.html) ·
[Unity – level design basics](https://unity.com/blog/level-design-basics) · [Medium – readability TF2/Overwatch](https://medium.com/@xavierck/character-readability-in-team-fortress-2-and-overwatch-68c41d454465)
