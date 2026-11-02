update public.automations
   set kind = 'custom',
       action_type = key
 where key in ('daily_weather','db_backup','lottery_digest','social_report','auto_publish','event_reminder')
   and (action_type is null or action_type = '');
