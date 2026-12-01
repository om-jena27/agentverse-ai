-- Alter conversations table to store selected model and provider per conversation session
alter table public.conversations 
add column if not exists model text,
add column if not exists provider text;
