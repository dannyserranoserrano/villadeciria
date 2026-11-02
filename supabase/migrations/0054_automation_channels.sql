alter table public.automations add column if not exists channels text[];
update public.automations set channels = array[channel] where channel is not null and (channels is null or array_length(channels,1) is null);
