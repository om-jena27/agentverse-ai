-- Alter user_settings table to support appearance_theme column
alter table public.user_settings 
add column if not exists appearance_theme text default 'blue';
