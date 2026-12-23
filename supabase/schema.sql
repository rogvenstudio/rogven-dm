-- Automações: uma palavra-chave (opcionalmente presa a um post) e os textos das mensagens.
create table dm_automations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  keyword text not null,
  media_id text,                         -- vazio = vale para qualquer post/reel
  opening_text text not null,            -- 1ª mensagem (resposta privada ao comentário)
  button_label text not null default 'Quero receber',
  follow_text text not null,             -- quando a pessoa ainda não segue
  link_text text not null,               -- quando segue: texto antes do botão do link
  link_url text not null,
  public_replies text,                  -- respostas públicas ao comentário, uma por linha; vazio = não responde
  reminder_text text,                    -- vazio = sem lembrete
  reminder_minutes int not null default 60,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- Uma pessoa por automação.
create table dm_leads (
  id uuid primary key default gen_random_uuid(),
  automation_id uuid not null references dm_automations(id) on delete cascade,
  ig_user_id text not null,              -- IGSID de quem comentou
  username text,
  comment_id text not null,
  status text not null default 'opened', -- opened | asked_follow | link_sent
  last_interaction_at timestamptz not null default now(),
  link_sent_at timestamptz,
  link_clicked_at timestamptz,
  reminder_sent_at timestamptz,
  created_at timestamptz not null default now(),
  unique (automation_id, ig_user_id)
);

create index dm_leads_reminder_idx on dm_leads (link_sent_at)
  where link_clicked_at is null and reminder_sent_at is null;

-- Só o servidor (chave service_role) acessa. Sem políticas = ninguém de fora lê nem escreve.
alter table dm_automations enable row level security;
alter table dm_leads enable row level security;
