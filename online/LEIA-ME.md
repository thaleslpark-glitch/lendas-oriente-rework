# Modo online — contas sem e-mail e jogadores no mesmo mundo

O jogo continua sendo uma página estática no GitHub Pages. As contas, os saves e o tempo real ficam
num projeto **Supabase** gratuito. Sem configurar, o jogo roda offline como antes.

## Ativar (uma vez, uns 5 minutos)

1. Crie uma conta grátis em **supabase.com** e um projeto novo (nome `lendas-do-oriente`; região *South America (São Paulo)*).
   Guarde a senha do banco que ele pedir — ela não vai no jogo.
2. No projeto: **SQL Editor → New query**, cole todo o conteúdo de [`supabase.sql`](supabase.sql) e clique em **Run**.
   Deve terminar com "Success. No rows returned".
3. Em **Project Settings → API** (ou *API Keys*), copie:
   - **Project URL** (ex.: `https://abcdefgh.supabase.co`)
   - a chave **anon public** / *publishable* (começa com `eyJ…` ou `sb_publishable_…`)
4. Cole os dois em [`js/00-online-config.js`](../js/00-online-config.js):
   ```js
   window.LENDAS_ONLINE = { url: 'https://abcdefgh.supabase.co', chave: 'eyJ...' };
   ```
   **Nunca** use a chave `service_role` / `secret` aqui.
5. Em **Realtime → Settings**, deixe ligado o acesso a canais públicos (*Allow public access*, que já vem ligado).
6. Faça commit/push. Em 1–2 minutos o site do GitHub Pages abre já com a tela de conta.

## Como funciona

| O quê | Onde | Detalhe |
|---|---|---|
| Criar conta | tela inicial | usuário (3–16 letras, números, `_`) + senha (6+). Sem e-mail. O nome fica reservado (maiúsculas não importam). |
| Código de recuperação | aparece uma vez ao criar | `ABCD-EFGH-JKLM`. É a única forma de trocar a senha esquecida (link "Esqueci a senha"). Ao usar, um código novo é gerado. |
| Senhas | banco | só o hash bcrypt. Ninguém (nem o dono do projeto) vê a senha. |
| Proteção | banco | tabelas fechadas (RLS sem políticas); o jogo só chama 6 funções `lendas_*`. 5 senhas erradas bloqueiam a conta por 5 minutos. Sessão vale 30 dias, até 5 aparelhos. |
| Save | nuvem | o progresso (personagens, missões de facção, bandos) sobe ~3 s depois de cada gravação e a cada 20 s. Entrar em outro aparelho baixa o save. Na primeira conta criada num navegador, o personagem que já existia nele vai junto. |
| Outros jogadores | canal Realtime `lendas-mundo` | quem está a até 120 m aparece com nome, usuário e nível; posição ~6×/s andando. |
| Chat | Enter abre, Enter envia, Esc fecha | 140 caracteres; balão sobre o herói por 6 s. |
| Sair da conta | selo no topo da tela → "sair" | |

## Limites e o que ainda não é "MMO de verdade"

- **Plano grátis do Supabase:** 200 conexões simultâneas e 2 milhões de mensagens de tempo real por mês
  (dá para um grupo de amigos jogando bastante). O projeto **pausa após 7 dias sem acesso** — reative no painel; nada se perde.
- **Combate e monstros são locais:** cada jogador vê os próprios monstros e loot. Ainda não há grupo, troca nem PvP.
- **Sem servidor autoritativo:** quem mexer no console do navegador consegue editar o **próprio** personagem.
  As contas dos outros continuam protegidas (cada save só aceita o token da própria conta).
  Bloquear isso exige um servidor de jogo — próximo passo quando houver jogadores.
- **Chat e posições não são assinados:** alguém com conhecimento técnico pode mandar mensagens no canal
  fingindo outro nome. Não afeta contas nem saves; resolve-se junto com o servidor de jogo.

## Testar localmente

O módulo aceita `?servidor=…&chave=…&rede=teste` **só em localhost** (em produção vale apenas o arquivo de configuração).
Os testes desta versão rodaram num Postgres local com o mesmo `supabase.sql` e um retransmissor WebSocket no lugar do Realtime.
