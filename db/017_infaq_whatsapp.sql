alter table infaq_proofs add column whatsapp_phone text,
  add column whatsapp_status text,
  add column whatsapp_message_id text;
create index proof_phone_time on infaq_proofs(event_id,whatsapp_phone,created_at desc)
  where whatsapp_phone is not null;

update events set whatsapp_registration_template=$msg$Assalamu’alaikum Mas *{{nama}}* 😊

Alhamdulillah, pendaftaran Anda untuk *{{event}}* telah berhasil kami terima.

Terima kasih sudah berkenan menjadi bagian dari acara ini. Semoga pertemuan kita nanti menjadi ruang untuk memperluas silaturahmi, berbagi pengalaman, dan membuka peluang kolaborasi bersama. ☕

InsyaAllah, kami ingin terus menghadirkan kegiatan ini agar semakin banyak teman-teman pengusaha yang dapat bertumbuh bersama.

Sebagai bentuk dukungan terhadap keberlangsungan acara, kami juga membuka kesempatan bagi teman-teman yang ingin berpartisipasi melalui infaq terbaiknya.

🔗 {{infaq}}

Infaq ini sepenuhnya bersifat sukarela.

Sampai bertemu di {{event}}!

Salam hangat,
*Panitia NGOPI SUKSES*$msg$
where public_slug='ngopi-sukses-vol-2';
