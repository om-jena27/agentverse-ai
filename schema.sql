-- AgentVerse AI Database Schema Migration SQL
-- Target Platform: Supabase (PostgreSQL)

-- Enable UUID generator
create extension if not exists "uuid-ossp";

-- 1. PROFILES Table (linked to Supabase Auth.users)
create table if not exists public.profiles (
  id uuid references auth.users on delete cascade primary key,
  full_name text,
  avatar_url text,
  created_at timestamp with time zone default now()
);

-- 2. AGENTS Table (available models registry)
create table if not exists public.agents (
  id text primary key,
  name text not null,
  description text,
  system_prompt text,
  category text,
  provider text,
  model text,
  temperature numeric default 0.7,
  max_tokens integer default 2000,
  icon_name text,
  capabilities text[],
  example_prompts text[],
  rating numeric default 4.8,
  usage_count integer default 0,
  created_at timestamp with time zone default now()
);

-- 3. FAVORITES Table (users pinned agents list)
create table if not exists public.favorites (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete cascade not null,
  agent_id text references public.agents(id) on delete cascade not null,
  created_at timestamp with time zone default now(),
  unique(user_id, agent_id)
);

-- 4. CONVERSATIONS Table (chat sessions metadata)
create table if not exists public.conversations (
  id text primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  title text not null,
  agent_id text references public.agents(id) on delete cascade not null,
  pinned boolean default false,
  archived boolean default false,
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now()
);

-- 5. MESSAGES Table (chat transcripts)
create table if not exists public.messages (
  id text primary key,
  conversation_id text references public.conversations(id) on delete cascade not null,
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  tokens_used integer,
  latency_ms integer,
  created_at timestamp with time zone default now()
);

-- 6. WORKFLOWS Table (chained pipelines configuration)
create table if not exists public.workflows (
  id text primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  name text not null,
  description text,
  steps jsonb not null,
  settings jsonb default '{}'::jsonb,
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now()
);

-- 7. WORKFLOW_RUNS Table (execution logging telemetry)
create table if not exists public.workflow_runs (
  id text primary key,
  workflow_id text references public.workflows(id) on delete cascade not null,
  status text not null check (status in ('running', 'completed', 'failed')),
  logs text[],
  created_at timestamp with time zone default now()
);

-- 8. SUBSCRIPTIONS Table (Stripe maps)
create table if not exists public.subscriptions (
  id text primary key, -- stripe subscription id
  user_id uuid references public.profiles(id) on delete cascade not null,
  stripe_customer_id text not null,
  plan_id text not null,
  status text not null,
  period_end timestamp with time zone not null
);

-- 9. USAGE_LOGS Table (daily counters)
create table if not exists public.usage_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete cascade not null,
  provider text not null,
  model text not null,
  prompt_tokens integer not null,
  completion_tokens integer not null,
  cost numeric(10, 6) default 0.000000,
  created_at timestamp with time zone default now()
);

-- 10. SETTINGS Table (preferences keys BYOK)
create table if not exists public.settings (
  user_id uuid references public.profiles(id) on delete cascade primary key,
  appearance text default 'vision',
  language text default 'English (US)',
  notifications_enabled boolean default true,
  default_provider text default 'Claude',
  api_keys jsonb default '{}'::jsonb,
  privacy_telemetry boolean default false
);

-- ==========================================
-- ROW LEVEL SECURITY (RLS) CONFIGURATIONS
-- ==========================================

alter table public.profiles enable row level security;
alter table public.agents enable row level security;
alter table public.favorites enable row level security;
alter table public.conversations enable row level security;
alter table public.messages enable row level security;
alter table public.workflows enable row level security;
alter table public.workflow_runs enable row level security;
alter table public.subscriptions enable row level security;
alter table public.usage_logs enable row level security;
alter table public.settings enable row level security;

-- Profiles Policies
create policy "Allow read profiles" on public.profiles for select using (true);
create policy "Allow edit own profile" on public.profiles for update using (auth.uid() = id);
create policy "Allow insert own profile" on public.profiles for insert with check (auth.uid() = id);

-- Agents Policies (Anyone read, admin write)
create policy "Allow read agents" on public.agents for select using (true);

-- Favorites Policies
create policy "Allow CRUD own favorites" on public.favorites for all using (auth.uid() = user_id);

-- Conversations Policies
create policy "Allow CRUD own conversations" on public.conversations for all using (auth.uid() = user_id);

-- Messages Policies
create policy "Allow CRUD own message context" on public.messages for all using (
  exists (
    select 1 from public.conversations
    where public.conversations.id = public.messages.conversation_id
    and public.conversations.user_id = auth.uid()
  )
);

-- Workflows Policies
create policy "Allow CRUD own workflows" on public.workflows for all using (auth.uid() = user_id);

-- Workflow runs Policies
create policy "Allow CRUD own workflow runs" on public.workflow_runs for all using (
  exists (
    select 1 from public.workflows
    where public.workflows.id = public.workflow_runs.workflow_id
    and public.workflows.user_id = auth.uid()
  )
);

-- Subscriptions Policies
create policy "Allow read own subscription" on public.subscriptions for select using (auth.uid() = user_id);

-- Usage Logs Policies
create policy "Allow read own usage logs" on public.usage_logs for select using (auth.uid() = user_id);

-- Settings Policies
create policy "Allow CRUD own settings" on public.settings for all using (auth.uid() = user_id);

-- Automatically create profile and settings on user sign up
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, full_name, avatar_url)
  values (new.id, new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'avatar_url');
  
  insert into public.settings (user_id)
  values (new.id);
  
  return new;
end;
$$ language plpgsql security definer;

create or replace trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
