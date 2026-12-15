-- =====================================================================
-- Lendas do Oriente · contas online (sem e-mail) para Supabase
-- Cole TUDO no Supabase: SQL Editor → New query → Run.
-- Pode rodar de novo sem perder contas (é idempotente).
--
-- Segurança:
--  * As tabelas ficam com RLS ligado e SEM políticas: ninguém lê nem grava
--    nelas direto pela chave pública (anon). Só as funções abaixo, que
--    rodam como dono (SECURITY DEFINER) e validam tudo.
--  * Senha e código de recuperação são guardados como hash bcrypt.
--  * 5 senhas erradas seguidas bloqueiam a conta por 5 minutos.
-- =====================================================================
create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;

create table if not exists public.lendas_contas(
  id            uuid primary key default extensions.gen_random_uuid(),
  usuario       text not null,
  usuario_chave text not null unique,          -- minúsculo: garante nome único
  senha_hash    text not null,
  recup_hash    text not null,
  falhas        int  not null default 0,
  bloqueado_ate timestamptz,
  criado_em     timestamptz not null default now(),
  ultimo_login  timestamptz
);
create table if not exists public.lendas_sessoes(
  token     uuid primary key default extensions.gen_random_uuid(),
  conta_id  uuid not null references public.lendas_contas(id) on delete cascade,
  criada_em timestamptz not null default now(),
  expira_em timestamptz not null default now() + interval '30 days'
);
create index if not exists lendas_sessoes_conta on public.lendas_sessoes(conta_id);
create table if not exists public.lendas_saves(
  conta_id      uuid primary key references public.lendas_contas(id) on delete cascade,
  dados         jsonb not null default '{}'::jsonb,
  versao        int   not null default 0,
  atualizado_em timestamptz not null default now()
);
alter table public.lendas_contas  enable row level security;
alter table public.lendas_sessoes enable row level security;
alter table public.lendas_saves   enable row level security;
revoke all on public.lendas_contas, public.lendas_sessoes, public.lendas_saves from anon, authenticated;

-- ---------- utilitários internos ----------
create or replace function public.lendas_gerar_codigo() returns text
language sql volatile set search_path = public, extensions as $$
  -- 12 caracteres legíveis (sem 0/O/1/I), em 3 blocos: ABCD-EFGH-JKLM
  select string_agg(substr('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', 1 + (get_byte(b, i) % 32), 1)
                    || case when i in (3,7) then '-' else '' end, '' order by i)
  from (select extensions.gen_random_bytes(12) b) x, generate_series(0, 11) i
$$;

create or replace function public.lendas_nova_sessao(p_conta uuid) returns uuid
language plpgsql volatile security definer set search_path = public, extensions as $$
declare t uuid;
begin
  delete from lendas_sessoes where conta_id = p_conta and expira_em < now();
  -- no máximo 5 sessões vivas por conta (5 aparelhos)
  delete from lendas_sessoes where token in (
    select token from lendas_sessoes where conta_id = p_conta order by criada_em desc offset 4);
  insert into lendas_sessoes(conta_id) values (p_conta) returning token into t;
  update lendas_contas set ultimo_login = now(), falhas = 0, bloqueado_ate = null where id = p_conta;
  return t;
end $$;

create or replace function public.lendas_conta_da_sessao(p_token uuid) returns uuid
language sql stable security definer set search_path = public as $$
  select conta_id from lendas_sessoes where token = p_token and expira_em > now()
$$;

create or replace function public.lendas_registrar_falha(p_conta uuid) returns void
language sql volatile security definer set search_path = public as $$
  update lendas_contas set
    falhas        = case when falhas + 1 >= 5 then 0 else falhas + 1 end,
    bloqueado_ate = case when falhas + 1 >= 5 then now() + interval '5 minutes' else bloqueado_ate end
  where id = p_conta
$$;

-- ---------- API pública (chamada pelo jogo) ----------
create or replace function public.lendas_criar_conta(p_usuario text, p_senha text) returns json
language plpgsql volatile security definer set search_path = public, extensions as $$
declare u text := btrim(coalesce(p_usuario, '')); cid uuid; cod text;
begin
  if u !~ '^[A-Za-z0-9_]{3,16}$' then
    return json_build_object('ok', false, 'erro', 'O nome de usuário precisa ter de 3 a 16 letras, números ou _ (sem espaços nem acentos).');
  end if;
  if length(coalesce(p_senha, '')) < 6 or length(p_senha) > 72 then
    return json_build_object('ok', false, 'erro', 'A senha precisa ter de 6 a 72 caracteres.');
  end if;
  cod := lendas_gerar_codigo();
  begin
    insert into lendas_contas(usuario, usuario_chave, senha_hash, recup_hash)
    values (u, lower(u), crypt(p_senha, gen_salt('bf', 10)), crypt(cod, gen_salt('bf', 8)))
    returning id into cid;
  exception when unique_violation then
    return json_build_object('ok', false, 'erro', 'Esse nome de usuário já está reservado. Escolha outro.');
  end;
  insert into lendas_saves(conta_id) values (cid);
  return json_build_object('ok', true, 'usuario', u, 'token', lendas_nova_sessao(cid),
                           'codigo_recuperacao', cod, 'dados', '{}'::jsonb, 'versao', 0);
end $$;

create or replace function public.lendas_entrar(p_usuario text, p_senha text) returns json
language plpgsql volatile security definer set search_path = public, extensions as $$
declare c lendas_contas; s lendas_saves;
begin
  select * into c from lendas_contas where usuario_chave = lower(btrim(coalesce(p_usuario, '')));
  if not found then
    perform crypt('x', gen_salt('bf', 10));  -- mesmo custo de tempo: não revela se o nome existe
    return json_build_object('ok', false, 'erro', 'Usuário ou senha incorretos.');
  end if;
  if c.bloqueado_ate is not null and c.bloqueado_ate > now() then
    return json_build_object('ok', false, 'erro', 'Muitas tentativas erradas. Tente de novo em alguns minutos.');
  end if;
  if c.senha_hash <> crypt(coalesce(p_senha, ''), c.senha_hash) then
    perform lendas_registrar_falha(c.id);
    return json_build_object('ok', false, 'erro', 'Usuário ou senha incorretos.');
  end if;
  select * into s from lendas_saves where conta_id = c.id;
  return json_build_object('ok', true, 'usuario', c.usuario, 'token', lendas_nova_sessao(c.id),
                           'dados', coalesce(s.dados, '{}'::jsonb), 'versao', coalesce(s.versao, 0));
end $$;

create or replace function public.lendas_recuperar(p_usuario text, p_codigo text, p_nova_senha text) returns json
language plpgsql volatile security definer set search_path = public, extensions as $$
declare c lendas_contas; cod text; s lendas_saves;
begin
  if length(coalesce(p_nova_senha, '')) < 6 or length(p_nova_senha) > 72 then
    return json_build_object('ok', false, 'erro', 'A nova senha precisa ter de 6 a 72 caracteres.');
  end if;
  select * into c from lendas_contas where usuario_chave = lower(btrim(coalesce(p_usuario, '')));
  if not found then
    perform crypt('x', gen_salt('bf', 8));
    return json_build_object('ok', false, 'erro', 'Usuário ou código de recuperação incorretos.');
  end if;
  if c.bloqueado_ate is not null and c.bloqueado_ate > now() then
    return json_build_object('ok', false, 'erro', 'Muitas tentativas erradas. Tente de novo em alguns minutos.');
  end if;
  if c.recup_hash <> crypt(upper(btrim(coalesce(p_codigo, ''))), c.recup_hash) then
    perform lendas_registrar_falha(c.id);
    return json_build_object('ok', false, 'erro', 'Usuário ou código de recuperação incorretos.');
  end if;
  cod := lendas_gerar_codigo();   -- o código usado deixa de valer; um novo é entregue
  update lendas_contas set senha_hash = crypt(p_nova_senha, gen_salt('bf', 10)),
                           recup_hash = crypt(cod, gen_salt('bf', 8)) where id = c.id;
  delete from lendas_sessoes where conta_id = c.id;   -- derruba as sessões antigas
  select * into s from lendas_saves where conta_id = c.id;
  return json_build_object('ok', true, 'usuario', c.usuario, 'token', lendas_nova_sessao(c.id),
                           'codigo_recuperacao', cod, 'dados', coalesce(s.dados, '{}'::jsonb), 'versao', coalesce(s.versao, 0));
end $$;

create or replace function public.lendas_carregar(p_token uuid) returns json
language plpgsql stable security definer set search_path = public as $$
declare cid uuid := lendas_conta_da_sessao(p_token); s lendas_saves; u text;
begin
  if cid is null then return json_build_object('ok', false, 'erro', 'sessao'); end if;
  select * into s from lendas_saves where conta_id = cid;
  select usuario into u from lendas_contas where id = cid;
  return json_build_object('ok', true, 'usuario', u, 'dados', coalesce(s.dados, '{}'::jsonb), 'versao', coalesce(s.versao, 0));
end $$;

create or replace function public.lendas_salvar(p_token uuid, p_dados jsonb) returns json
language plpgsql volatile security definer set search_path = public as $$
declare cid uuid := lendas_conta_da_sessao(p_token); v int;
begin
  if cid is null then return json_build_object('ok', false, 'erro', 'sessao'); end if;
  if p_dados is null or jsonb_typeof(p_dados) <> 'object' then
    return json_build_object('ok', false, 'erro', 'Save inválido.');
  end if;
  if pg_column_size(p_dados) > 512000 then
    return json_build_object('ok', false, 'erro', 'Save grande demais (limite de 500 KB).');
  end if;
  insert into lendas_saves(conta_id, dados, versao, atualizado_em) values (cid, p_dados, 1, now())
  on conflict (conta_id) do update set dados = excluded.dados, versao = lendas_saves.versao + 1, atualizado_em = now()
  returning versao into v;
  return json_build_object('ok', true, 'versao', v);
end $$;

create or replace function public.lendas_sair(p_token uuid) returns json
language sql volatile security definer set search_path = public as $$
  delete from lendas_sessoes where token = p_token;
  select json_build_object('ok', true)
$$;

-- Só as 6 funções públicas ficam chamáveis pela chave anon.
revoke all on function public.lendas_gerar_codigo(), public.lendas_nova_sessao(uuid),
  public.lendas_conta_da_sessao(uuid), public.lendas_registrar_falha(uuid) from public;
revoke all on function public.lendas_criar_conta(text,text), public.lendas_entrar(text,text),
  public.lendas_recuperar(text,text,text), public.lendas_carregar(uuid), public.lendas_salvar(uuid,jsonb),
  public.lendas_sair(uuid) from public;
grant execute on function public.lendas_criar_conta(text,text), public.lendas_entrar(text,text),
  public.lendas_recuperar(text,text,text), public.lendas_carregar(uuid), public.lendas_salvar(uuid,jsonb),
  public.lendas_sair(uuid) to anon, authenticated;
