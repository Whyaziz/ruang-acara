alter table events
  add column whatsapp_registration_template text check (char_length(whatsapp_registration_template) <= 2000),
  add column whatsapp_reminder_template text check (char_length(whatsapp_reminder_template) <= 1024),
  add column whatsapp_infaq_url text check (char_length(whatsapp_infaq_url) <= 512),
  add column whatsapp_maps_url text check (char_length(whatsapp_maps_url) <= 512);
