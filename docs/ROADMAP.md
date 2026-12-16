# Yol Haritası — 2026 (owner onaylı, yaşayan doküman)

**Çalışma tarzı.** Roadmap'te ilerle. **Bug gelince her şeyi bırak → acil hotfix çık, main'e ver →
sonra kaldığın yerden devam et.** Blok blok commit + push. (Doc 10 · [[bug-hotfix-feature-workflow]])

Önceki roadmap (Doc 32 Product-Plus, 10 faz) TAMAMLANDI. Bu, ondan sonraki yeni yol haritası.

---

## FAZ 1 — yakın vade (somut, bounded)

### 1a · Sanal POS (PAYTR iFrame) · money-critical · ✅ BİTTİ (push edildi)
Resepsiyon ödemeyi alırken "KK"ye **ek olarak "Sanal POS"** seçeneği → form açılır → müşterinin
**taksit tablosu** gösterilir → **3D Secure** ile ödeme alınır. Link ödeme (Link API) zaten var; bu
**iFrame API** — ayrı PAYTR ürünü, ek anlaşma yapıldı.
- **Keşif:** iFrame'in tüm para makinesi ZATEN kuruluydu (`createPosSession`/`flow:'pos'` token,
  `verifyCallback` iFrame hash dalı, purpose-bazlı settlement, dialog'da "Sanal POS" seçeneği). Tek
  eksik: form yeni sekmede açılıyordu.
- **Yapıldı (commit `3c45c80`):** `paytr-sale-dialog.tsx` `flow:'pos'` artık formu **panele gömülü
  iframe**'de açıyor (taksit tablosu + 3D), sonucu intent durumundan poll ediyor, onaylanınca paket
  atanıp ekran yenileniyor. **Tamamen ek — Link akışı ve para yolu değişmedi.** CSP değişikliği yok.
- **Kalan:** owner'ın gerçek ilk Sanal POS ödemesiyle canlı testi (test_mode=0 → gerçek çekim;
  isterse geçici test_mode+test kartı). "Sanal POS aktif" ayarı açık olmalı; global Bildirim URL
  zaten fonksiyona bakıyor.

### 1b · Üye mobil — premium görünüm + Ajanda + banner + iletişim
- **Ajanda** tek karışık sekme yerine **"Rezervasyonlarım"** (mevcut/geçmiş rezervasyonlar) +
  **"Rezervasyon Yap"** (uygun seansları gör + rezervasyon) olarak ikiye bölünür.
- Genel **premium görünüm** cilası (Apple/Linear çıtası, [[premium-design-language]]).
- **Çoklu banner (carousel):** anasayfadaki banner çoklu olsun, **admin panelden yönetilsin**, sağa-sola
  kaydırılabilsin, basınca **küçük detay sayfası** (görsel + metin + iletişim). Şu an tek banner var
  (mobile-settings) → çoğula çevrilecek + admin CRUD.
- **İletişim:** uygulamada hiçbir yerde iletişim yok → **Profil altına** (ya da uygun bir yere) telefon/
  adres/harita/WhatsApp ekle (CompanyInfo zaten panelde var).
- **Not:** apps/mobile standalone (npm, pnpm check dışı). Değişiklikler EAS build ile canlıya iner.

---

## FAZ 2 — stratejik vizyon (her biri AYRI, büyük proje; sırası gelince tek tek scope edilir)

### 2.1 · 🤖 AI Resepsiyonist · ✅ BİTTİ (canlı)
Reklamlardan WhatsApp API'mize düşen lead ile **resepsiyon personeli gibi konuşan**, her şeye hâkim,
sıkışınca/yanıtlayamayınca **operatöre yönlendiren** AI. Satış hunisi (CRM) bununla canlandı.
- **Yapıldı:** WhatsApp GELEN webhook (`whatsapp-webhook.ts`) + Claude + konuşma hafızası +
  `[[DEVRET]]` operatör devri + lead skoru (`##SKOR: sıcak/ılık/soğuk`) → CRM (`lead.captured`).
  Operatör dock (sayfa geçişinde ölmez) + "Sohbetler" ekranı + Ayarlar → AI bilgi/üslup kartı.
  Fiyat/program LIVE catalog'dan, üye adı AI'a gitmez (PII), `conversations` serverOnly.
- **Ekstra (aynı fazda):** dashboard "Bugün İlgilenmen Gerekenler" AI checklist (10/14/19 slot,
  gruplama) · **AI Rapor** huni (`/ai-report`) · **AI Program Üreticisi** (havuza kilitli).
- **Kalan (operasyonel):** WhatsApp işletme adı+logo (Meta Manager) · üye WhatsApp opt-in yayılımı.

### 2.2 · 📊 AI Patron Asistanı · ✅ BİTTİ (canlı)
İşletmeyi tanıyan, **gerçek rakamlarla** soru cevaplayan sohbet + **haftalık patron brifingi** +
**tek-tık aksiyonlar** (borç hatırlatma / yenileme / kaçan üye dönüşü / kampanya taslağı).
- **Yapıldı:** deterministik snapshot (owner dashboard + aylık ciro trendi + lead sinyali) → Claude
  (rakam UYDURMAZ, isim token'lı) → `/patron` sohbet + haftalık cache'li brifing. Aksiyonlar sabit
  kayıttan; kitle snapshot'tan; owner onaylı gönderim mevcut denetimli `sendEngagementAction` hattından.
- **Sonraki genişleme (event verisi biriktikçe):** reklam afişi metni + dönem önerisi, personel
  takibi/raporlama, açılış/kapanış protokolleri. Ayrı bloklar olarak eklenir.

### 2.3 · 🏠 Home Assistant (IoT) entegrasyonu
Klima, kapı/pencere açık, içeride insan var, su vanası, ışık, havalandırma — otonom işler panelden.
"Tam patron komuta merkezi". HA'nın REST/WebSocket API'si üzerinden. Kapsam kararı (studio OS mü,
komuta merkezi mi) + ayrı bir dünya → Faz 2'nin sonunda.

### 2.4 · 📹 NVR / Kamera entegrasyonu
CCTV'den: personel/müşteri, kasada kim ne kadar kaldı, dwell-time raporları.
- **⚠️ KVKK AĞIR:** personel + müşteri görüntü kaydı, saklama, rıza, aydınlatma — önden hukuki çerçeve
  konuşulmalı. Teknik olarak da büyük (NVR API + görüntü analizi).

---

## FAZ 3 — 💜 Kadın Sağlığı Modülü (owner onaylı 2026-08-23, sırası sonra kararlaştırılacak)

**Owner'ın sorusu:** "İnsanlar uygulamamızı sadece bize abone oldukları için indirmemeli — kadınlara
ait spora dair ne varsa içinde olsa." Araştırıldı, ve stratejisi **B2C'ye çıkmak değil**: üye
uygulamasını o kadar iyi yapmak ki **stüdyolar OS'u ONUN için alsın.** Bugün edinme maliyeti sıfır
(üye stüdyo söylediği için indiriyor); tüketici pazarına çıkmak o sıfırı satın almaya çevirir, ve
Nike + Pepapp + altı kalori uygulamasıyla dövüşmek demektir.

**Neden bunu kimse yapamaz:** genel uygulamalar kullanıcının BEYANINA dayanır. Bu uygulama gerçekten
ne olduğunu **bilir** — kaç kez geldi, aylık yağ-kas ölçümü ne çıktı, Işıl ona ne yazdı. Rakiplerde
bu veri yok, ve toplayamazlar.

**Reddedilenler ve sebepleri.** *Fal / İslami fizyonomi:* çekim gücü gerçek (Faladdin+Binnaz 25M
indirme, %85 kadın) ama sağlık markasını zehirler, falcılık İslami literatürde yaygın olarak haram
sayıldığı için hedef kitleyi iter, ve o iki uygulamaya soruşturma açıldı. *Fotoğraftan kalori:*
emtia — Calfy, Foto Kalori, Kaçıyor (2.700+ Türk yemeği), NeYedim zaten var. Özellik olabilir,
başlık olamaz.

### Kesişen mimari kural — nerede durur

> **Üyenin bedenine ait veri telefonunda kalır. Stüdyoya ait veri sunucuda kalır.**

Döngü verisi ve ilerleme fotoğrafları **sunucuya hiç gitmez** — şifreli değil, HİÇ. Sonucu: Işıl
göremez, veritabanı sızsa orada yoktur, ve işlemediğimiz özel nitelikli veriden sorumlu değiliz.
En güvenli yol aynı zamanda en ucuz yol.

**İstisna hamilelik:** stüdyonun programı uyarlayabilmesi için bilmesi *gerekir*. Orada seçim üyenin,
ve bedeli açıkça söylenir: "paylaşırsan program sana göre yazılır, paylaşmazsan değişmez." Paylaşırsa
açık rıza kaydıyla sunucuya yazılır.

### 3.1 · 🤰 Hamilelik & doğum sonrası — **önce bu çıkar**

Öne alınmasının sebebi ticari: **kadın stüdyosunda kalıcı üye kaybının bir numaralı sebebi
hamilelik.** Üye dondurur, kaybolur, dönmek istediğinde "yapabilir miyim, nereden başlarım" diye
düşünüp hiç başlamaz. Diğer maddeler yeni üye çeker; bu **elindekini tutar** — ve tutmak çekmekten
ucuzdur. Ayrıca doğum sonrası hareket içeriği Türkçe'de neredeyse yok; boşluk en büyük burada.

Duygusal kayıt farklı: her yerde soru "ilerliyor muyum", burada **"güvende miyim"**.

**Hamilelik:** haftaya göre çalışan her şey (TDT girilir) · "bu hafta ne değişti" kartı · hareket
kütüphanesi haftaya göre filtreli, Işıl'ın anlatımıyla (ör. 16h+ sırtüstü yerine yan yatış) ·
**pelvik taban günde 5 dk** (en yüksek değerli parça, Türkiye'de kimse düzgün anlatmıyor) · kırmızı
bayraklar her ekrandan tek dokunuş (kanama, kasılma, su gelmesi, hareket azalması → "dur, doktoruna
ulaş") · 32h+ doğuma hazırlık · nefes/sakinleşme.

**Doğum sonrası:** **doktor onayı bir KAPI, öneri değil** (6 hafta / sezaryen 8) · **rektus diastazı
kendi kendine testi** — ayrılık varsa belirli hareketler kilitli kalır; kadınların çoğu bunu bilmiyor
ve mekik/plank yapıp kalıcı kötüleştiriyor, bu tek özellik ağızdan ağıza yayar · kademeli dönüş
(nefes → derin karın → pelvik taban → yüklenme) · **sezaryen ayrı yol** · emzirme + bebekle gelme.

**Panel:** üye kartında hamilelik + hafta (Işıl ve eğitmen görür) · uygun olmayan derse yazarken
uyarı · tek dokunuş dondurma · **doğumdan ~10 hafta sonra dönüş hatırlatması** ("ne zaman istersen
buradayız") — ticari olarak en değerli mesaj, çoğu stüdyo bu üyeyi sonsuza kadar kaybediyor.

**İlk üç ay özel:** kadınların çoğu ilk trimesterda kimseye söylemiyor. Uygulama "henüz paylaşma"
durumunda tek başına yol gösterebilmeli.

**Yapmayacaklarımız:** bebek boyu karşılaştırması ("artık bir avokado kadar") · hamilelikte beslenme
reçetesi (doktorun işi, sorumluluk) · **"bu senin için güvenli" cümlesi** — uygulama "genelde şöyle
uyarlanır, kararı doktorun verir" der. Fala "uyduruyor" dedik, kendi ürünümüzde de aynı çıta.

**Kapsam:** hamilelik uygulaması yapmıyoruz, bir hamilelik uygulamasının **hareket yarısını**
yapıyoruz.

### 3.2 · 🩸 Döngü modu

Pazar 2 → 7,7 milyar $ (yıllık %18). Türkiye'de regl **takip eden** var (Pepapp); regl'e göre
**antrenman veren yok.**

**Kritik dürüstlük notu:** "foliküler fazda ağır çalış, luteal fazda hafifle" iddiasının bilimsel
dayanağı **zayıf**. O yüzden **reçete yazmıyoruz, örüntü gösteriyoruz**: üye her dersten sonra tek
dokunuşla "bugün nasıldı" der (zor/normal/iyi), uygulama bunu döngüsüyle eşleştirir ve **kendi
verisinden** söyler: *"son 3 ayda regl öncesi haftalarda derslerini 'zor' işaretlemişsin — bu hafta o
dönemdesin, kendine yüklenme."* Tahmin değil, onun kendi verisi; çürütülemez.

Cevapladığı soru: *"neden bu hafta bu kadar zorlandım, bir şey mi yanlış yapıyorum?"* Cevap "sen
başarısız olmadın" olduğunda o üye uygulamayı silmez. Fal uygulamalarının sattığı "bana özel bir şey
söylüyor" hissinin doğru versiyonu.

Uygulama Işıl'ın programını sunucudan alır, döngü bilgisini telefonda tutar, **ikisini telefonda
birleştirir.** Sunucu kimin ne zaman regl olduğunu hiç bilmez.

### 3.3 · 📏 Ölçüm zaman tüneli

Stüdyo **zaten her ay** yağ-kas ölçüyor ve bu hiçbir yerde gösterilmiyor. Yeni veri toplamıyoruz,
sahip olduğumuzu görünür kılıyoruz.

**Rakam merkezde, fotoğraf en dış halka.** Before/after kartı rakamla: *"3 ayda −4 cm bel, −3,1 kg
yağ, +1,2 kg kas"* — içinde vücut yok, başarı var, o yüzden **paylaşılabilir** (ve o paylaşım en iyi
reklam). Fotoğraf çekmeyen üye özelliğin tamamını kullanır.

**Fotoğraf isteğe bağlı, ve yedi kural onu inandırır** (owner: "mahremiyet yüzünden sıcak
bakmayabilirler"): **telefonun galerisine kaydolmaz** ← en önemlisi, çünkü asıl korku sunucu değil,
eşinin/çocuğunun galeriye bakması · yüz çerçeve dışında · silüet modu · Face ID/parmak izi ile ayrıca
kilitli · iCloud/Google'a yedeklenmez · "sil" gerçekten siler · **ve ekran bunu çekim anında kendisi
söyler** (politika sayfasında değil).

**Hayalet çerçeve:** yeni fotoğrafta öncekinin soluk hattı görünür, üye ona hizalanır. Before/after'ı
gerçekten kıyaslanabilir yapan şey bu; olmadan özellik amatör kalır.

**Dürüst bedel, baştan söylenir:** telefon değişirse fotoğraflar gider. Şifreli yedek v1'e girmez.

### Sonraki tur (bu fazda değil, sırada)
Menopoz dönemi (daha da boş alan, ödeme gücü yüksek kitle) · evde mini programlar (Işıl'ın sesiyle,
gelemediği günler — iptali azaltır) · topluluk & meydan okuma ("Ağustos'ta 12 ders", devam serisi) ·
beslenme günlüğü (emtia; "kalori sayacı" değil "günlük" dili — kalori/kilo odaklı kurgu kadın
kitlesinde yeme bozukluğu riski taşır).

---

## FAZ IG — 📸 Instagram: müşterinin geldiği kanal (owner onaylı 2026-11-03, sıra owner'ın)

Owner: *"geçim kaynağımız instagramdan gelen müşteriler … sosyal medya yöneticisi, editçi, kurgucu vs şeklinde
çalışman lazım, bölgemizde ön plana çıkmamızı sağla."* Sınırlar (owner'a söylendi, kabul edildi): **çekimi stüdyo
yapar**, panel ne çekileceğini söyler, kurgular ve **onaydan sonra** yayınlar; sahte takipçi/beğeni/otomatik takip
YOK; "her zaman popüler" garanti edilmez, ölçülür. Meta tarafı: işletme doğrulaması + App Review gerçek müşteri
DM'leri ve reklam API'si için şart (HANDOVER).

### IG-1 · Instagram DM → AI resepsiyonist (taslak mod) · ✅ CANLI (2026-11-03, owner denedi) — müşteri DM'leri App Review bekliyor
Sohbetler'de WhatsApp + Instagram tek kutu; AI taslak hazırlar, insan "Gönder"; telefon yazılınca lead (OR-131).

### IG-2 · İçerik stüdyosu — çekim kartı → yükleme → kurgu → onay → yayın
**IG-2a · ✅ CANLI (2026-11-03)** — İçerik ekranı (`/content`), AI haftalık plan, çekim kartı, metin, owner onayı.
**Kararlar (owner, 2026-11-03):** parçalar 2a plan+çekim kartı+metin (paylaşım yok) → 2b yükleme+onay+planlı paylaşım → 2c otomatik
kurgu. Yükleme: owner+resepsiyon+eğitmen; ONAY yalnız owner. Üye yüzü: her onayda "görünen herkes izin verdi" kutucuğu.
Müzik: telifsiz — Meta Sound Collection (ana), gerekirse Epidemic Sound; parça başına lisans kaynağı kayıtlı. Gönderi yaşam döngüsü
olayları onaylı (planlandı/onaylandı/paylaşıldı/başarısız; PII yok). UX taslağı: https://claude.ai/artifact/Lu36nxmwhCoUogRoAnojeU
Sıra (önerildi): 2a → reklam OKUMA (IG-4'ten öne) → 2b/2c → reklam yönetimi (IG-5). Meta Verified: owner "salla, bekleyelim".
Haftalık plan, çekim kartı (ne/nasıl/kaç sn, 9:16), telefondan yükleme, sunucuda kurgu (kesme, yazı, kapak),
onaylı zamanlanmış paylaşım. Instagram müzik kütüphanesi API'den eklenemez (telifsiz / orijinal ses / son adım elle).
Yüzü görünen üye yalnızca izinliyse (KVKK izin kaydı).

### IG-3 · Yorum takibi + topluluk
**IG-3 · ✅ CANLI (2026-11-04; cevap/gizle ilk gerçek kullanımda denenecek)** — 10 dk'da bir son 25 gönderinin yorumları (webhook değil: uygulama yayında değil) →
AI ayırır (soru/övgü/şikâyet/spam) + taslak → **insan gönderir** (soru/övgü: sahip+resepsiyon; şikâyet ve gizleme: sahip).
Açık yorumda fiyat reddedilir. Şikâyet panoya kırmızı + sahibe e-posta (metinsiz). İlk açılışta 7 günden eski yorumlar
kapalı gelir. Olaylar owner onaylı: ig_comment.received · replied · hidden · dismissed.
**IG-3b (sonra)** — bölgesel iş birliği önerileri.

### IG-4 · "Ne işe yaradı" raporu (+ reklam OKUMA)
**IG-4a · ✅ CANLI (2026-11-04)** — reklam ölçümü: webhook referral → gece insights → Analiz → Reklamlar (owner, salt okuma). 90 gün atıf penceresi (owner).
Gönderi → profil → DM → deneme → üyelik; reklam harcaması → üye başı maliyet (`ads_read`). Patron Asistanı'na bağlanır.
Instagram sohbetlerini AI Rapor'a ve Patron özetine katmak da burada (DEBT-047).

**IG-2b · ✅ CANLI (2026-11-04)** — çekilen dosyayı yükle → AI son kontrol (kareler) + son açıklama → sahibin onayı (KVKK kutusu) → planlanan saatte Instagram'a (functions `contentPublisher`, 5 dk). 90 gün sonra dosya silinir.
**IG-2c · ✅ CANLI (2026-11-04; ilk gerçek kurgu bekleniyor)** — AI kurgu: ham klipler (8 / 1 GB) → kendi sunucumuzda (Cloud Run job `content-render`) whisper.cpp konuşmayı yazar, Claude karelere + yazıya bakıp kesimi, kancayı, kapağı, müziği seçer, ffmpeg 1080×1920 keser, altyazı + kanca + müzik (konuşmada kısılır) basar → IG-2b onayına düşer. Yeniden kurgu: kesim kalır, kanca/altyazı/müzik düzeltilir. Sahibin telifsiz müzik kütüphanesi (`settings/content.music`). Yalnız Reels. Görüntü ve ses dışarı çıkmaz (KVKK). Yeni olaylar: raw_clip_added · edit_requested · edit_failed (owner onaylı).

### IG-5 · Reklam yönetimi (onaylı harcama)
**IG-5a · ✅ CANLI (2026-11-04)** — AI kampanya taslağı → owner onayı → Meta'da yayın (duraklatılmış kur, sonda aç).
**IG-5b · ✅ CANLI (2026-11-04)** — yayındaki kampanya: durdur/devam/bütçe/bitiş (sahibin basması = onay), AI haftalık öneri (yalnız talep), Meta'da elle değişiklik uyarısı.
**Kararlar (owner, 2026-11-04):** 5a öneri+onay+yayın, 5b değişiklik talepleri. Tavan 300 TL/gün · 6.000 TL/kampanya; bitiş zorunlu; taslak yalnız panelde; WhatsApp hedef; mevcut IG gönderisi; stüdyo + 7 km; yeni olay türleri onaylı (OR-131).
Kampanya/metin/hedefleme/bütçe ÖNERİSİ panelde; **her bütçe değişikliği ve yeni kampanya owner onayıyla** (OR-131).
Önkoşul: işletme doğrulaması + `ads_management` App Review.

Yan madde (owner'a önerildi): Google İşletme Profili — "yakınımdaki pilates" aramaları.

## FAZ FT — 🧾 Fatura (owner onaylı 2026-11-04)

### FT-1 · Fatura Takibi · ✅ CANLI (2026-11-03, OR-130) — tahsilat başına "kesildi" tiki, PIN'li ekran, havale 7 gün maili.

### FT-2 · Paraşüt e-Arşiv · 🟢 KOD BİTTİ (2026-11-05), kapalı bekliyor — UX: https://claude.ai/artifact/Tn3aF1gE7CwvbBRZstJUEw; açılış adımları HANDOVER 5 Kasım
Owner: *"her zaman manuel tetikleme olsun"* (OR-132). Belge türü ödeme yönteminden gelir (ayar, kod değil):
kart/POS → ÖKC fişi (cihaz basar, "otomatik", listeye girmez) · nakit → elle "Fiş kesildi" ya da "e-Arşiv kes" ·
havale/EFT + online (PayTR) → "e-Arşiv kes". e-Arşiv yalnız insan basınca, onay penceresinden sonra; aynı tahsilat iki kez
belgelenmez (tekrar denemeden önce Paraşüt'te mutabakat). `invoice.issued` v2: belge türü (okc_receipt | e_archive | e_invoice),
v1 → "elle işaretlendi" upcaster (owner onaylı). Yeni olaylar: e-Arşiv istendi / başarısız. KDV oranı + hizmet satırı ayar
(mali müşavir söyler). Önce Paraşüt test hesabı. Kapsam DIŞI: e-Fatura (nadir, Paraşüt panelinden), iptal/iade (panelden),
otomatik kesim, PDF'in üyeye gitmesi.

---

## FAZ AG — 🤖 Asistan Kanalı (owner onaylı 2026-12-16: AG-1 + AG-2 başladı; AG-3/AG-4 ayrı onay; [[OR-143]])

Plan: [`architecture/37-agent-channel.md`](architecture/37-agent-channel.md). İki kol: **A · yeni müşteri** (ChatGPT/Claude
"yakınımda kadınlara özel salon" sorusunda bulunmak) ve **B · üye kullanımı** (üye asistanına "salı 19:00'a yaz" der).
- **AG-0** · Ölçüm + işletme kayıtları (Bing Places, Google, Apple, tutarlı ad/adres/telefon) — owner, kod yok.
- **AG-1** · 🟢 KOD BİTTİ (yorum hatırlatması hariç — mobil sürüm + owner metni) · Makinenin okuduğu site: `llms.txt` + schema.org + yorum hatırlatması + "nereden geldi" ölçümü.
- **AG-2** · 🟢 KOD BİTTİ · Herkese açık MCP, yalnız okuma: stüdyo bilgisi, ders programı + boş yer, paketler, üyelik linki. Üye verisi yok.
- **AG-3** · Üye asistanını bağlar (OAuth, bizim giriş ekranı + izin ekranı), kendi paket/rezervasyonunu görür; "Bağlı asistanlar".
- **AG-4** · Asistanla rezervasyon/iptal — uygulamayla aynı kurallar, önizleme + onay; ödeme yok. ⚠️ olay `source` değeri owner kararı.
- Sonraya: asistan içinden satın alma (ACP/UCP), çok stüdyolu arama, A2A.

## Sıra (owner, güncel 2026-07-22)
1. **Faz 1b (üye mobil)** — ✅ BİTTİ, push + iOS build TestFlight'ta.
2. **Faz 1a (Sanal POS)** — ✅ BİTTİ, push edildi. Kalan: owner canlı test.
3. **Faz 2.1 (AI Resepsiyonist)** — ✅ BİTTİ, canlı (+ AI Rapor + AI Program + checklist).
4. **Faz 2.2 (AI Patron Asistanı)** — ✅ BİTTİ, canlı.
5. **Şimdi sıradaki aday işler (owner kararı bekliyor):**
   - **A) Operasyonel kapanış & canlı test** — WhatsApp adı+logo, iOS App Store onayı/v1.0.1,
     Sanal POS gerçek çekim testi, yeni AI özelliklerinin sahada denenmesi + ince ayar.
   - **B) AI Patron Asistanı v2** — reklam metni/dönem önerisi, personel raporu, protokoller.
   - **C) Faz 2.4 NVR / Kamera** — KVKK hukuki çerçeve ÖNCE, sonra teknik.
   - **D) Faz 2.3 Home Assistant (IoT)** — komuta merkezi; kapsam kararı gerekiyor.

---

## Ürünleştirme (çok müşterili SaaS) — ayrı dokümanda

Sistemi başka stüdyolara **yıllık lisansla** satma yolu: **[`PRODUCT-ROADMAP.md`](PRODUCT-ROADMAP.md)**.
Karar: tek kod tabanı, müşteri = yeni `studioId`. Ölçüldü (2026-07-26): kodda sabit stüdyo izi yok,
ödeme/tema/katalog/AI/şablonlar zaten stüdyo başına; eksik olan WhatsApp numarası ve e-posta göndericisi.
Owner: **acele yok** — önce PF/bug işleri.
