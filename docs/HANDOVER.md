# Handover — where this project actually is

**Read this first in a new session.** It is the only document that answers "what is live, what is
half-done, and what is somebody waiting on". Everything else in `docs/` explains the system; this
explains the moment.

Keep it current the way the code is kept current: when the state changes, this changes in the same
commit. A handover document that lags is worse than none, because it is believed.

_Last true as of: **2026-10-08, 14:00**._

## ⏭️ Sıradaki oturum — BURADAN BAŞLA

### 14 Ekim akşamı — ÖĞÜN FOTOĞRAFI, mobil 1.9.0 ([[OR-125]]) — KOD BİTTİ, sunucu deploy + mağaza gönderimi aşağıda

Ekranlar owner onaylı (https://claude.ai/artifact/ErQjHP7Jb7AcSQoK36axMd). **Çekirdek:** `MealEntry` (satırlar, porsiyon
0,6/1/1,5, `kcalNormal` saklanır), `EnergyProfile.mealsEnabled/hideIntake` (eski profillerde yok ⇒ açık/gösterilir),
`decideLogMeal/UpdateMeal/RemoveMeal/SetMealPrefs`, olaylar `energy_day.meal_logged|meal_updated|meal_removed` (golden;
yemek adı/kalori YOK), `dayView.intakeKcal`, `summaryIsDue` öğünü de sayar. **Sunucu:** `server/ai/meal-reader.ts`
(foto + metin, aynı model, json_schema; gerçek anahtarla metin isteği denendi: 200, 2,8 sn) · `/api/member/energy`
`meal_photo|meal_text` (öneri, yazmaz) · `meal_add` (istemci id'si ⇒ çift dokunuş tek öğün) · `meal_update` (gizli rakamda
`kcalNormal:null` saklıyı korur) · `meal_remove` · `meal_prefs`; **"Rakamları gizle" sunucuda uygulanır** (rakam gönderilmez).
21:30 şablonu `kalori_gun_ozeti` v2 (`{{summary}}`; cümle `energySummarySentence`, testli). **Mobil:** `app/energy/meal.tsx`
(okunuyor → gözden geçir → kaydet; okunamadı → yaz), `app/energy/settings.tsx`, gün detayında "Aldığın" bölümü + odakta
tazeleme, ana sayfa kartında "Aldığın" satırı + "Öğün fotoğrafı" düğmesi, geçmişte ikinci çubuk. `app.config.js` 1.9.0.
`.expo/types/router.d.ts` yine elle yamalandı (gitignored). Testler: 1.705 birim + 54 emülatör yeşil, mobil `tsc` temiz.
**Hiçbir cihazda/simülatörde çalıştırılmadı; fotoğraf yolu canlı modelle denenmedi (metin yolu denendi).**
**YAYINDA (owner "yap", 14 Ekim ~20:45):** panel `build-2026-10-14-003` %100 + servis katı 1, tüm functions (şablon v2).
1.9.0 build 19: **iOS incelemeye gönderildi (owner, 14 Ekim ~21:30; önce Apple lisans sözleşmesi güncellemesi onaylanmalıydı)** — ilk hali: App Store Connect'e yüklendi (TestFlight işleniyor; owner "What's New"i elle yapıştıracak, metin
verildi) · **Android üretim %20** (inceleme bekliyor), Play notu `android:notes --write` ile yazıldı. ⚠️ Play'de 1.8.0'ın
%20'si 1.9.0 ile DEĞİŞTİ: üretimde artık 1.9.0 %20 + 1.7.4 %100 — (**Owner "androide de yayınla" → 1.9.0 %100 yapıldı, 14 Ekim, yeni `pnpm android:rollout -- --full`; Google incelemesi
  bitmemişse değişiklik incelemeyle birlikte yayına girer — mağazada görünmesi incelemeye bağlı.**)
"Yeni sürüm" bildirimi: owner kararı (14 Ekim) — **1.9.0 iki mağazada herkese açılınca TEK bildirim** (kalori takibi +
  öğün fotoğrafı birlikte), şimdi değil. Metin taslağı verildi; göndermeden önce owner "gönder" diyecek. Yalnızca in_app + push.

### 25 Aralık — Panoda yalnız son 7 günün lead'leri ([[OR-148]]) — kod commit'li, deploy akşam

- Owner: *"bu kadar WP lead bugün mü ilgilenmesi gerekiyor?"* Panoda 90 WhatsApp satırı vardı: 72'si 7+ gündür sessiz,
  89'unda son söz AI'da ("dönüş yaptıysak gelmesin" yalnız insan cevabını sayıyor), 46'sı tek mesajlık.
- Artık `leadTooOld`: dönem içinde son 7 günde yazışılmamış satır günlük listeye gelmez. Operatör bekleyen ve hatırlatma
  günü gelmiş satır istisna. Ölçüm (25.12 12:30): WhatsApp 90 → 17, Instagram 18 (kural iki kanala da uygulanıyor).
- Satış Hunisi ve Sohbetler değişmedi; kişi yeniden yazınca satır hemen döner.

### 24 Aralık 21:00 — "Operatör bekliyor" satırı da notla susar ([[OR-146]]) — CANLI 24.12 (build-2026-12-24-002)

- Panoda not/sonuç yazılmış 5 "operatör bekliyor" satırı (Hülya Şen, Kumru Kesenek, Bade Nur, Sefa Durmaz, Yemek Atölyesi) notu
  yok sayıp kalıyordu. Artık hatırlatma gününe kadar susar; lead kapatan sonuçta hiç gelmez (`leadRowHidden`). Ayşe'nin satırı
  doğru dönmüştü (23.12 "Aradım, açmadı" + "yarın").
- Owner'ın eklediği **"KAYIT OLDU"** sonucu ayarda `closesLead: false` — kayıt olan lead'i kapatması için Ayarlar → Lead sonuçlarında
  "lead'i kapatır" işaretlenmeli (owner'a söylendi, veriye dokunulmadı).

### 24 Aralık akşam — Aynı hibriti yenileyen üyenin iki paketi tek kart sanılıyordu — VERİ DÜZELDİ, kod commit'li, deploy bekliyor

- **Hata:** panel (`toCards`) ve üye uygulaması (`member-api`) hibrit parçalarını yalnız `productId` ile grupluyordu. Eski paket
  bitmeden aynı hibrit yenilenince iki satış tek kart oldu; "Düzenle" tarihleri kartın TÜM parçalarına yazdı. Dilek Aksöz'ün kasım
  paketi 11.12'de 14.12–13.01'e kaydı, 24.12 fitness girişi ondan düştü. Artık gruplama satış anına göre (`lib/bundle-groups.ts`,
  parçalar ms farkla yazılır, ≤60 sn zincir). 236 tarih düzenlemesi tarandı: başka etkilenen yok. Temmuz'daki 2 eski (bitmiş) kayıt
  Geçmiş'te iki karta ayrılır — kozmetik.
- **Veri (script `tools/migration/feraye-dilek-hibrit-giris-2026-12-24.ts`, uygulandı):** Dilek kasım paketi 16.11–16.12'ye döndü ve
  süresi doldu, 24.12 girişi yeni pakete; Feraye'nin 15.12 girişi föye göre yeni pakete. Sonuç (resepsiyonla teyitli): ikisi de 9 P + 5 F
  (1+1 hediye) — Dilek 5 P / 4 F, Feraye 5 P / 3 F kalan (pilates 5 = 4 boş + 25.12 dersi).

### 23 Aralık akşam — AI ödeme linkini kendisi gönderir ([[OR-147]]) — KOD BİTTİ, deploy: push + `firebase deploy --only functions:whatsappWebhook`
- Ayarlar › Ödeme Linkleri'nde her linkte "AI gönderebilir" kutusu (sahip). İşaretlenmedikçe hiçbir şey değişmez.
- Gerçek modelle prova (WhatsApp'a bir şey gitmedi): Hülya sohbeti → L1 linki; 12 aylık / pilates → devir; "8.000 linkini at" → link yok.
- Deploy sonrası: owner "fitness 3 aylık" linkini işaretler. Deneme: test numarasından "3 aylık fitness almak istiyorum" →
  cevabın altında `💳 fitness 3 aylık · 9.500 TL` + link; panelde sohbet "satışa hazır".
- **Güvenlik (tarama bulgusu, ESKİDEN beri):** `whatsappWebhook` Meta imzasını (`X-Hub-Signature-256`) doğrulamıyordu. Artık
  `META_APP_SECRET` ile doğruluyor. İMZASIZ mesaj sohbetlere HİÇ yazılmaz: AI cevap yok, dışarı mesaj yok, lead yok — yalnızca
  `whatsappQuarantine/{msgId}`'e düşer (log: `[wa-webhook] unsigned POST`; rules'ta serverOnly, rules deploy gerekir). ⚠️ Deploy'dan hemen sonra test mesajı at: AI cevap vermezse ve log
  `unsigned POST` diyorsa WhatsApp numarası başka bir Meta uygulamasında demektir → geçici çare `.env`'e
  `WHATSAPP_SIGNATURE_OBSERVE_ONLY=1` + webhook deploy; kalıcı çare o uygulamanın App secret'ını ayrı secret olarak bağlamak.
- Hülya Şen'e link 23.12 akşam elle (script, panelin Cevapla yoluyla aynı kayıt) gönderildi.

### 23 Aralık — Lead sonuçları ayar + "Bana hatırlat" + WhatsApp/Instagram ayrı başlık ([[OR-146]]) — DEPLOY (owner: "deploy hemen yap bitince")
`settings/leadOutcomes` (Ayarlar → Tanımlar → Lead sonuçları) · pencere: sonuç isteğe bağlı, not tek başına kaydeder, hatırlatma çipleri
(zorunluluk sonucun bayrağından) · `leadFollowUp.remindAt` satırı o güne kadar susturur · lead satırı artık tiklenmez (kapatan hariç).
Kod: `apps/web/src/lib/lead-visibility.ts` (testli), `server/lead-outcomes.ts`, `actions/checklist.ts`, `daily-checklist.tsx`,
`settings/lead-outcomes-panel.tsx`.
+ **Lead Notları** sayfası `/lead-notes` (`server/lead-notes.ts`, `studios/{sid}/leadNotes`): tüm notlar, filtreli. Eski notlar sohbetlerdeki son `leadFollowUp`'tan okunuyor (taşıma yok).

### 17 Aralık 12:05 — Panodaki lead satırı: dönüş yapıldıysa gelmez + sonuç açılır listesi ([[OR-145]]) — CANLI 13:21 (build-2026-12-17-002 = d07c225b %100; instagramWebhook deploy edildi)
b1be11e3. Canlı veriyle ölçüldü: dönemdeki ~109 lead satırından **26'sı** (23 Instagram, 3 WhatsApp) "cevap verdik" diye
hemen düşer; kalan 64 WhatsApp satırını AI cevaplamış, insan değil — onlar açılır listeyle kapanacak. Web (App Hosting) +
functions (`instagramWebhook`, uygulamadan verilen cevabı işaretler) deploy'u gerekiyor.

### 17 Aralık 09:45 — KVKK tercih hatırlatması GÖNDERİLDİ (owner 16.12: "bildirimi sabah gönder")
`tools/migration/kvkk-tercih-hatirlatma-2026-12-17.ts` (idempotent; tekrar çalıştırmak kimseye ikinci kez göndermez).
Kitle: aktif + paketli + `consent` hiç yok − test hesapları = **104** (16.12'de 109'du). Operasyonel şablon
`kvkk_tercih_hatirlatma` stüdyo verisi olarak yazıldı (push retry'ı aynı metni bulsun diye). Sonuç: in_app **104 teslim**,
push **59 gitti**, **32 kuyrukta** (`push_rejected` "Expo rejected all tokens" — büyük olasılıkla eski/silinmiş uygulama
jetonu, retry functions'ta), 13 üyenin push tercihi kapalı → yalnız uygulama içi.

### 16 Aralık 22:35 — HEPSİ DEPLOY EDİLDİ (owner: "deploy et herşeyi")
- Panel push 0b415c45 → yeni Cloud Run revizyonu %100. Canlı denendi: `/agent/retro/llms.txt` paketler + saatler ✓;
  MCP `tools/list` 4 araç ✓, `class_schedule` yarınki Reformer dersleri + `spotsLeft` ✓; `/uyelik?s=retro` JSON-LD
  ExerciseGym ✓; `/portal/kisisel-verilerim` girişe yönlendiriyor ✓.
- Site `~/pilates-site` 1741294 hosting'de: `/llms.txt` + `audience: female` ✓.
- OTA runtime 1.10.0: grup `3af7c45e-e8ab-4a45-bf95-56486714ec18` (KVKK metni + ekran koruması tembel yükleme).
  1.9.0'a (iOS'un tamamı) video oynatıcı OTA'sı GİTMEDİ — iOS 1.10.0 onayı bekleniyor (owner'a önerildi).
- Işıl paneli bir kez yenilesin.

### 16 Aralık 20:10 — KESİNTİ: Android 14+ üyelerde uygulama açılış ekranında kaldı → vc 23 Play'e gönderildi (21:40)
- Sebep: 1.10.0 (vc 22) `blockedPermissions` içinde `DETECT_SCREEN_CAPTURE`'ı da engelledi; expo-screen-capture
  native OnCreate'te Android 14+ `registerScreenCaptureCallback` çağırıyor → izinsiz açılamıyor. vc 22 16.12'de
  otomatik güncellemeyle yayılınca "genel" oldu. iOS + Android ≤13 etkilenmedi; sunucu sağlamdı.
- Düzeltme b1084a0d: izin artık engellenmiyor (normal izin, Play beyanı istemez); modül JS'te tembel + try ile
  yükleniyor. vc 23 (1.10.0, aynı runtime → OTA'lar geçerli) üretime %100 gönderildi, Google incelemesinde.
- ⏳ Onay gelince doğrula: etkilenen bir Android 14+ telefonda aç. Üyeye "Play Store'dan güncelle" yeter.
- Ders: native izin/kütüphane değişikliği Android 14+ gerçek cihazda açılmadan üretime gitmez.

### 16 Aralık — iOS 1.10.0 (build 20) App Review'a GÖNDERİLDİ (11:55, "Waiting for Review")
- App Store Connect'te 1.10.0 sürümü açıldı, build 20 bağlandı, TR + EN "What's New" yazıldı (eski 1.9.0 metni silindi).
  Apple: 48 saate kadar. Android 1.10.0 üretimde %100 (`pnpm android:tracks`, 16.12).

### 16 Aralık — KVKK onayı portala geldi + kalori takibi sağlık iznine bağlandı ([[OR-144]]) — DEPLOY EDİLDİ 16.12 22:35
- Portal: `needsAnswer` ise her sayfanın üstünde onay ekranı (`portal/(member)/consent-gate.tsx`, mobil metinle aynı);
  Profil › Kişisel verilerim → `/portal/kisisel-verilerim` (izni sonradan aç/kapat). Mobil metne "kalori takibi kullanılamaz"
  eklendi — OTA ile (yalnız 1.10.0) gider, henüz gönderilmedi.
- `server/energy.ts`: sağlığa açık HAYIR → yeni kalori/öğün/kardiyo/kilo kaydı `health_consent_declined` (üyeye dönük metin);
  stop / remove_cardio / meal_remove / meal_prefs serbest. Eski uygulama hata metnini Alert'te gösteriyor.
- Durum 16.12: 402 aktif üye; sağlık EVET 77, HAYIR 39 (+8 yeniden sorulacak), cevapsız 278 (paketli 109).
- **31 Ocak 2027:** `tani-izin-vermeyenler.ts` çalıştır, owner'la bak; owner "sil" derse yalnız sağlık verisi silinir (OR-144).
- Bekleyen: paketli cevapsız 109 üyeye tek uygulama bildirimi — owner "gönder" diyecek. Metin önerisi: *"Kişisel verilerinle
  ilgili tercihlerini güncellemen gerekiyor. Uygulamayı açman yeterli, 30 saniye sürer 🌸"*.

### 16 Aralık — FAZ AG-1 + AG-2: asistanlar bizi okuyabiliyor ([[OR-143]], Doc 37) — DEPLOY EDİLDİ 16.12 22:35
- Panel: `/agent/retro/llms.txt` (canlı fiyatlı düz metin) + `/agent/retro/mcp` (MCP, yalnız okuma: `studio_info`,
  `list_packages`, `class_schedule` boş yerle, `membership_link`) + `/uyelik`'te JSON-LD + online satışta `acquisition`
  (nereden geldi). Veri: `settings/agentChannel` YAZILDI (`tools/migration/agent-channel-retro-2026-12-16.ts`).
- Site `~/pilates-site` 1741294: `/llms.txt` + JSON-LD'ye `audience: female` — commit'li, hosting'e deploy edildi 16.12.
- Deploy sonrası dene: `curl https://panel.pilatesfitnessbyisil.com/agent/retro/llms.txt` → paketler 9.500/14.000/22.000;
  MCP: `POST …/agent/retro/mcp` `{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"class_schedule","arguments":{"days":2}}}`
  → yarınki Reformer dersleri + `spotsLeft`. Claude'da "bağlayıcı ekle" ile URL verilip "yarın boş reformer var mı" sorulur.
- Ölçüm: online satış intent'lerinde `context.acquisition.source` (`ai_agent` / `llms_txt` / `chatgpt.com`…). Rapor ekranı yok (sonra).
- Yapılmadı: yorum hatırlatması (mobil sürüm + owner metni), AG-0 owner işleri (Bing Places, Google, Apple).

### 15 Aralık — Elif Işık: Reformer 8 Ders → Hibrit Aylık 2 Pilates + 1 Fitness (owner) — CANLI (veri)
- `tools/migration/elif-isik-hibrit-2026-12-15.ts --apply`: eski satış/paket iptal, 11.12 5.000 nakit iptal + aynı saatle
  KASASIZ yeniden (bugünkü kasa şişmesin), 15.12 1.500 havale kasasız. Hibrit 6.850 − 350 indirim (owner: 6.500 anlaşıldı)
  = satış `sal_01M9XB5PRRFP9Y9B7ZE4C3H689` settled. 15.12–14.01: pilates 8 (15.12 20:00 dersi −1 düzeltme, 18.12 18:30
  yeniden rezerve → kalan 6) + 4 fitness girişi.
- Aynı gün: Gülşah Yılaz 3 Aylık linki (I0eZj2V) açılmadı, `Linkle tahsil et` ile MYk9bQp kuruldu, 18:36 ödendi, satış kapandı.
  Eski link bizde hâlâ "ödeme bekliyor" — owner PayTR panelinden pasife alacak. Semiha Özaltın'ın RQT1bTm linki geç de olsa ödendi.
- Video OTA (runtime 1.10.0) yayında: grup `e570d57d-42dd-4c8d-9fda-fa9adef8f091`.

### 14 Ekim günlüğü (owner: "günlüğe yaz")

- **Canlıda (hepsi deploy edildi):** otomatik çıkış ders bitişine bağlı ([[OR-124]]) · geriye tarihli ödeme panoda kendi gününde ·
  çift kayıt koruması · kardiyo fotoğrafı biçim düzeltmesi. Panel `build-2026-10-14-002`, servis katı 1.
- **Canlı veri:** Seher Yıldız (20.000 nakit, üç ödeme) · 17 eski geriye tarihli ödeme panoda doğru güne taşındı.
- **Owner'da bekleyen:** turnike `F02=2` (çıkış serbest) + fişi çekip takma denemesi; çıkış rölesi tıklamıyor (LED/tel testi verildi) ·
  Android 1.8.0 %20 → %100 kararı (Play Console) · "yeni sürüm" bildirimi (iki mağaza herkese açılınca, "gönder" denince).
- **Bekleyen kararlar:** Burçin'in 6 Ekim "Gelmedi" satırı panelden de kalksın mı (`reservation.voided` = yeni olay türü) ·
  beslenme planı not metni ([[OR-123]]) · antrenman videoları.
- **Gözlenmedi:** F02 sonrası okutmadan çıkan sayısı (birkaç gün sonra ölç) · ilk yeni geriye tarihli ödeme · kardiyo fotoğrafının
  gerçek okunması · `projections:verify` bugün (14.10) rezervasyon farkı gece kalıyor mu.
- **Akşam (1.9.0, [[OR-125]]):** öğün fotoğrafı yazıldı ve yayınlandı — sunucu canlıda, iOS App Store Connect'te (owner
  TestFlight'tan deneyecek), Android üretim %20 incelemede. Ayrıntı yukarıdaki "ÖĞÜN FOTOĞRAFI" girdisinde.
- **Owner'ın TestFlight denemesi bekleniyor:** fotoğraf yolu hiç gerçek tabakla denenmedi — ilk hata gelirse loglarda
  `[meal-photo]` satırına bak (sağlayıcının cümlesi yazılıyor).
- **Kadın sağlığı (döngü) takibi:** owner sordu; önerim "şimdi değil" (KVKK özel nitelikli veri, stüdyo kararını
  değiştirmiyor), kalori takibi kullanılırsa sonra konuşulacak. Owner öğün fotoğrafıyla devam etti.
- **Turnike:** owner'ın kartında menü YOK (yalnızca test tuşları) → `F02` yapılamaz. Verilen deneme: `COM`–`OP-L` arasına
  sürekli tel. Çıkış arızası bugün kötüleşti (44 çıkışta 20 tekrar açma); Wi‑Fi değil — darbe sayacı kabul edilen geçişle
  birebir (101 = 79 + 20 + 2). Owner deneyip yazacak.
- **Yerelde, push edilmedi:** yalnızca günlük commit'leri (kod değil).

### 16 Kasım — Mesaj Hattı ikiye ayrıldı: "WP Hattı" (yeşil) + "Instagram Hattı" (pembe) (owner) — DEPLOY EDİLDİ 16.12 22:35
- `whatsapp-dock.tsx`: tek yoklama, iki düğme (CANLI 16.11 build-001 yan yana; sonra owner: Instagram ÜSTTE, alt alta — commit'li, gece); açılan pencere yalnız o kanalın sohbetlerini gösterir, başlık/
  balon/gönder rengi kanalın rengi. Devir uyarısı dock kapalıysa sohbetin kanalını açar; açıksa kanal değiştirmez.
- Denenecek: IG'den mesaj → yalnız pembe hatta görünür, yeşilde görünmez; sayaç rozeti kendi hattında.

### 16 Kasım — Instagram 24 saat penceresi: resepsiyon cevap gönderemedi (owner) — SIRADA
- Panel uyarısı doğru: Meta, API'den IG cevabını müşterinin son mesajından 24 saat sonra reddediyor (Buse, Cmt 11:49 →
  Pzt 15:32). Hata değil. O an için çözüm: telefondaki Instagram uygulamasından cevap (uygulamada süre yok).
- **Owner onaylı sıradaki iş:** Meta **Human Agent** izni (`human_agent` mesaj etiketi, insan cevabı için 7 gün).
  Kodda yok. Sıra: (1) işletme doğrulaması düzelt (ad "reteo"→vergi levhasıyla birebir, owner başvurur),
  (2) App Review'da Human Agent izni başvurusu, (3) onay gelince IG gönderiminde 24 saat geçmiş + insan gönderiyorsa
  `messaging_type=MESSAGE_TAG, tag=HUMAN_AGENT`; AI ASLA bu etiketle göndermez (yalnız insan).

### 16 Kasım — Zuhal Kapıcı: 4.500 değil 1.000 ₺ alınmış (owner) — CANLI
- 14.11 16:10 satış (Reformer 8 ders, 4.500 ₺) tam nakit yazılmıştı. `tools/migration/zuhal-kapici-tahsilat-2026-11-16.ts --apply`:
  4.500 ₺ tahsilat iptal (sebepli), aynı an + Merkez Kasa ile 1.000 ₺ nakit → satış açık, borç 3.500 ₺.
- **Facebook'ta gelen ödeme:** reklam hesabı act_964285176326500'de harcama 0 ₺, kampanya yok (Graph, 16.11). En olası:
  Meta Verified aylık ücreti (₺219,99, 7 Kasım). Owner'dan tutar/ekran bekleniyor. Billing hub Chrome'da açılmadı (sayfa donuyor).
- **0533 WhatsApp Business** (14 Kasım) tüm cihazlardan çıkış yaptı, doğrulama "1 saat sonra" kilidinde. Bizim sistem 0533'e
  bağlı DEĞİL (yalnız 0501). "Meta Business Agent" sohbeti görünüyor — gerçek mi sahte mi teyit edilmedi; owner'a kod
  paylaşmama + 2FA söylendi.

### 13 Kasım — Pano "−500 ₺ net · iptaller düşülmüş": yanlış indirim geri alındı — CANLI
- 17:33'te bir hibrit satışa (12.11, 5.000 ₺) 500 ₺ nakit tahsilatla birlikte 500 ₺ "hediye" indirimi girilmişti.
  Owner: niyet yalnız tahsilattı. `tools/migration/hibrit-indirim-geri-al-2026-11-13.ts --apply` ile
  `sale.discount_corrected` yazıldı → satış 5.000 ₺, ödenen 500, borç 4.500.
- **Projeksiyon hatası da kapandı:** `sale.discount_corrected` günlük satışa hiç işlenmiyordu; artık `sale.discounted`ın
  tersi (`onEventCreated` deploy edildi). Bugün `salesKurus` 0, `collectedKurus` 850.000 — doğrulandı.
- **Açık soru (owner onayı bekliyor):** indirim, iptal gibi satış GÜNÜNDEN düşmüyor; düştüğü gün eksi görünebilir.
  Düzeltme için `sale.discounted`/`discount_corrected` payload'una `soldAt` eklenmeli (şema değişikliği → owner).

### 12 Kasım akşam — Mobil tarayıcı kamerası kapanmıyordu → OTA yayında (1.9.0)

- `c97300a` (22 Eylül) `onDone`u geçirmiş ama hiç çağırmamıştı; sekme/arka planda kamera canlı kalıyordu → üye fark etmeden
  çıkış kodunu okuttu. `39ee597`: her okumadan sonra, sekmeden çıkınca, arka planda, 60 sn boşta kapanır.
- `eas update --branch production` → grup `966d47a1-425c-4d80-aeae-67107b173ab3` (runtime 1.9.0; market 1.9.0 %100).
  Üyede 2 aç-kapa sonra iner.
- Owner: içeride dolaşınca yeşil ışık sönmüyordu (iOS: söküm oturumu durdurmuyor) → `72d8994` `active={false}` önce, söküm
  300 ms sonra; tüm kapanış yolları tek kapıdan. OTA grup `256eb33c-d541-4cc1-a7f4-e717c183dfef`. ✅ Owner doğruladı (13.11): ışık sönüyor.

### 12 Kasım — Fatura Takibi: toplu "fatura kesildi" + KDV özeti (owner) — CANLI build-2026-11-12-003

- Seçim çubuğunda "N fatura kesildi" (havale → e-Arşiv, nakit → ÖKC, listedeki tutar). Özet: kesilen / kesilmeyen /
  toplam brüt + içindeki KDV (oran Ayarlar → Fatura; `lib/invoice-vat.ts`, satır satır yuvarlanır).

### 12 Kasım — Işıl'ın ve Yunus'un yazışmaları Sohbetler'den çıktı ([[OR-135]])

- `settings/ai.ignoredContacts` = Işıl WA + IG, Yunus WA + IG. 3 eski sohbet `conversationsPrivate/`'a taşındı.
- whatsappWebhook-00078 + instagramWebhook-00005 CANLI (12.11 akşam; META_APP_SECRET v3).
- Dene: Işıl kendi telefonundan stüdyoya WhatsApp/Instagram yazar → Sohbetler'de görünmez, AI cevap vermez.

### 12 Kasım — Turnike "kodun süresi doldu" (16:40–18:18) — WiFi zayıf, kod gecikti

- Kutu yeni kodu 2–8 dk geç aldı, ekranda eski kod kaldı; sinyal Giriş −85, Çıkış −78 dBm. Fiş/modem kapat-aç düzeltti.
- Öneri owner'da: turnike yanına WiFi güçlendirici.
- **Firmware `turnike-v1.6` YAZILDI, DERLENDİ, KARTA YÜKLENMEDİ** (owner onayı 12.11): TLS el sıkışması 120 sn → 4 sn
  (asıl takılma buydu), HTTP 6+6 → 3+3 sn, yavaş düşen istekte ikinci deneme yok, kod alındıktan 30 sn sonra ekranda
  durmaz ("Bağlanıyor"). Yükleme USB ile: kutu Mac'e bağlanır → `cd apps/turnstile && pio run -t upload`
  (PlatformIO bu makinede kurulu değil; geçici venv ile derlendi). Yükleme sonrası panelde fw `turnike-v1.6` görünmeli.

### 12 Kasım — Tartı PDF'i yeniden okunuyor, AI'sız ([[OR-134]]) — DEPLOY EDİLDİ 16.12 22:35

- Ölçüm Ekle → "Tartı çıktısından oku" geri açıldı. Okuma kendi sunucumuzda (`server/measurement-pdf.ts`, `unpdf`,
  `serverExternalPackages`); Anthropic çağrısı ve `server/ai/measurement-pdf.ts` silindi.
- Gerçek bir PERFECTO çıktısında 13 değer + bel + tarih doğru okundu (PDF repoya girmedi; testte uydurma adlı satırlar).
- Deploy sonrası dene: üye → Antrenman → Ölçüm Ekle → PDF seç → alanlar dolar (kilo, yağ %, kas, sıvı, BMR, iç yağ,
  bel 76 gibi) → Kaydet. Başka bir PDF (ör. fatura) → "PDF okunamadı (yalnız tartının PERFECTO çıktısı okunur)".

### 11 Kasım — HİBRİT FİYATLARI (owner) — katalog · AI · site tek fiyat

- Tek fiyat (kart = nakit): Hibrit Aylık 2 Pilates + 1 Fitness **6.850**, 2 Fitness + 1 Pilates **5.850**, 1 + 1 **5.000**.
  Scriptler `fix-hibrit-tek-fiyat-2026-11-11.ts`, `fix-hibrit-online-2026-11-11.ts` (`product.updated`).
- Hibrit 3 Aylık ve Hibrit 2 Aylık: site ve üye uygulamasından KALKTI (aktif — panelde satılır). 1 + 1 uygulamada yok (owner: "böyle kalsın").
- AI `settings/ai.priceList`: yeni "HİBRİT" bölümü (üç aylık paket); diğer hibritler hâlâ "fiyat verme, telefona yönlendir".
- Site (`pilatesfitnessbyisil-web`): yalnız `index.html` değişti (basılı 5.850/6.850, 3 aylık kart silindi), öteki 20 dosya
  canlıdan aynen — sürüm `505b46929779239b`. Satın Al düğmeleri zaten katalogdan canlı okuyor. ⚠️ `~/pilates-site` hâlâ ESKİ.
  "Fiyatlar Eylül ayına kadar geçerlidir" cümlesi KALDIRILDI (owner) — güncel site sürümü `8594c48e83a75486`.

### 7 Aralık — 12 Aylık hediyesi +3 → +2 ay (owner) — CANLI (veri + site)
- `tools/migration/kampanya-12-aylik-2-ay-2026-12-07.ts --apply`: AI'ın 6 alanı (campaign, priceList, policies, basics,
  examples, faq) + 12 Aylık ürün açıklaması. Site `~/pilates-site` (index + uyelik) deploy edildi, canlıda doğrulandı.
- Kampanya artık: 3 Aylık +1 ay · 6 Aylık +2 ay · 12 Aylık +2 ay, hepsi kartla peşin fiyatına 3 taksit. Reklamı owner düzeltiyor.
- Aşağıdaki 4–6 Aralık kayıtlarında geçen "12 Aylık +3 ay" artık geçersiz.

### 7 Aralık — Peşin fiyatına taksit artık bizim linklerde de geçerli ([[OR-139]]) (owner) — CANLI build-2026-12-07-001 (12:14)
- ✅ Owner doğruladı (7.12): `/uyelik` 3 Aylık → PayTR ekranında 3 taksit toplam 9.500 ₺. Site/AI'daki "vade farkı yok" artık doğru.
- Bulgu: `/uyelik`, "Linkle tahsil et" ve üye uygulaması PAYTR **Link API** kullanıyor; owner'ın PAYTR panelinde açtığı PFT bu
  linklere geçmiyor (16.11 Çağla: 22.000 → 3 taksitte 24.202,42). Yani 6.12'de siteye yazılan "vade farkı yok" **panel deploy'una
  kadar doğru değil**.
- Düzeltme: Link-create isteğine `pft` (PAYTR'ın belgelenmiş alanı, token dışı) = min(`settings/paymentProvider.pftInstallments`,
  linkin taksit tavanı). Veri yazıldı: `pftInstallments: 3` (`tools/migration/pft-links-2026-12-07.ts`). 5 yeni test.
- iFrame (`pos`) akışına `pft` alanı yok — orada mağaza ayarı geçerli; şu an hiçbir canlı akış `pos` kullanmıyor (doğrulanmadı: masa POS).
- Deneme (deploy sonrası): `/uyelik` → 3 Aylık → ödeme ekranında kart numarası girilince taksit tablosunda 3 taksit TOPLAMI 9.500 ₺.
  Panel → Cari Hesap → Linkle tahsil et ile kurulan yeni link de aynı. Deploy ÖNCESİ kurulmuş linkler eski kalır (pft'siz).

### 6 Aralık — Kampanya siteye ve online satışa (owner) — katalog + site CANLI, panel metni GECE deploy
- `tools/migration/kampanya-online-2026-12-06.ts --apply`: Fitness 3/6/12 + Reformer 8 Ders ürün **açıklaması** = kampanya
  satırı ("🎁 Kampanya: +1 ay hediye · kartla peşin fiyatına 3 taksit"). `/uyelik` ve sitenin uyelik.html'i bunu API'den canlı
  okur. **Kampanya bitince bu 4 açıklama boşaltılır** (panel → Paketler; deploy yok).
- Reformer 8 Ders: 5.500 kart / 5.000 nakit → **5.000 tek fiyat** (masada da). `--ai --apply`: AI artık pilates linkini de gönderir.
- Site (`~/pilates-site` 05cb267, hosting deploy edildi): kartlarda KAMPANYA rozeti + hediye + "peşin fiyatına 3 taksit",
  tek fiyat (nakit/kart çifti, "6 taksit", "vade farkı oluşabilir", "Eylül'e kadar" kalktı), PT 13.200, satıştan kalkmış
  Hibrit 3 Aylık kartı silindi.
- Panel `/uyelik` alt metni: "vade farkı uygulanır" → "peşin fiyatına 3 taksit — vade farkı yok"; açıklama artık kesilmiyor.
  Commit'li, App Hosting deploy'u GECE.
- ⚠️ Hediye ay/ders ürüne EKLENMEDİ (süre 90/180/365, 8 ders): online alanın üyeliğini kuran resepsiyon ekler.
- ⚠️ "Vade farkı yok" owner'ın PayTR'da PFT'yi açtığı bilgisine dayanıyor; ilk taksitli online ödemede tutar kontrol edilmeli.

### 5 Aralık — Asistan kampanyayı yanlış veriyordu + uzaktan kayıt linki (owner) — CANLI (veri, deploy yok)
- Belirti (5.12 05:39): karşılama "12 Aylık'ta +1 ay hediye", 3/6 Aylık hediyesiz. Sebep: 4.12'de `examples`teki hazır
  "Bilgi alabilir miyim?" karşılaması (+ `basics`, `faq`) eski cümleyle kalmıştı, model kalıbı kopyaladı.
- `tools/migration/ai-kampanya-uzaktan-kayit-2026-12-05.ts --apply`: `campaign` (3 ve 6 Aylık önde, 12 Aylık +3 ay kaldı),
  `examples`/`basics`/`faq` düzeltildi; betik eski ifadelerin hiçbir alanda kalmadığını doğrular. Yedek: oturum scratchpad'i.
- Uzaktan kayıt: AI PayTR linki BASMAZ; fitness 3/6/12 için hazır `/uyelik?s=retro&p=<ürün>` linkini kendisi gönderir +
  `[[DEVRET:SATIS]]`. Pilates/hibrit/PT → link yok, devir (resepsiyon panelden link kurar). Ödeme → panoda kart, üyeliği
  resepsiyon kurar (OR-29) — **hediye ayı (+1/+2/+3) resepsiyon ekler**. Müşteri paket tutarını görür (surcharge 0, taksit ≤3).
- Prova (salt okunur) temiz: karşılama, link isteği (6 Aylık linki + devir), taksit, pilates linki (devir).
- **AÇIK:** `/uyelik`te Reformer 8 Ders **5.500 ₺** (kampanya 5.000) — AI bu yüzden pilates linki göndermiyor; owner'a soruldu.
  PFT (peşin fiyatına taksit) `/uyelik` ödemesinde 3 taksitte 9.500 gösteriyor mu — gerçek kartla bir kez bakılmalı.
  Kod tarafındaki "linki SEN oluşturamazsın" cümlesi (`liveFacts`) kampanya metniyle aşıldı; kampanya bitince geri döner.

### 4 Aralık — WhatsApp asistanına aralık kampanyası öğretildi (owner) — CANLI (veri, deploy yok)
- `settings/ai`: `campaign` yeniden yazıldı; `priceList` (12 Aylık eski "+1 ay hediye +1 ay dondurma" → "+3 ay hediye", kampanya notları) ve
  `policies` (pilateste YALNIZCA 8 ders/30 gün; 16 ve 24 ders satışta değil; "taksiti SEN açma" kuralına kampanya istisnası) uyumlandı.
- Kampanya: Fitness 3 Aylık 9.500 (+1 ay) · 6 Aylık 14.000 (+2 ay) · 12 Aylık 22.000 (+3 ay), hepsi kredi kartına 3 taksit.
  Pilates 8 ders 5.000 + 1 ders hediye, kart geçer. Hibrit: kampanya yok, kart geçer. Ödeme detayı → resepsiyon (0533 199 41 23, [[DEVRET:SATIS]]).
  Sabit cümle: "Kampanyamız sınırlı süre için sınırlı kontenjana sahiptir 🌸" — bitiş tarihi YOK (owner vermedi).
- Eski üç alan yedeği yalnız bu makinede (oturum scratchpad'i); geri dönüş gerekirse owner'a sor.
- Kampanya bitince: `campaign` boşaltılır + `priceList`'teki "KAMPANYA:" ekleri ve `policies` istisnası geri alınır.
- AÇIK SORULAR (owner'a soruldu, cevap yok): 12 Aylık'taki dondurma hakkı sürüyor mu (kaldırıldı)? Kampanya bitiş tarihi?
- Henüz canlı deneme yapılmadı. Deneme: gizli listede OLMAYAN numaradan "fiyat alabilir miyim" → 12 Aylık önde, taksit+hediye, sınırlı cümlesi;
  "taksit tutarı ne kadar" → resepsiyon numarası.
- PayTR panelinde peşin fiyatına 3 taksit alt sınırı ≥9.500 TL olmalı (owner ayarlar); 6 taksit artık gerekmiyor.
- Reklam testi (aynı gün): Işıl'ın denemesi panele düşmedi çünkü numarası `ignoredContacts`'ta (OR-135) — webhook sağlam,
  aynı gün 3 reklam sohbeti AI cevabı aldı. Reklam denemesi gizli listede olmayan numarayla yapılmalı.

### 4 Aralık — Panoda "Açık / Kapalı" rozeti, turnike sinyalinden ([[OR-138]]) (owner) — CANLI (build-2026-12-04-002, 14:04)
- Pano → "Bugün" başlığının yanında, Kilitle düğmesinin solunda (kutu satırında DEĞİL: satıra girince kutular kaydı, masa Kasa yerine Satış'a tıkladı): 🟢 **Açık · açılış 09:59** / 🔴 **Kapalı · 09:59 – 21:03** / 🔴 **Kapalı · bugün açılmadı**. Dakikada bir tazelenir.
- Kaynak: cihaz kaydındaki `lastSeenAt` (her ~25 sn) + yeni `onlineSince` (3 saatten uzun sessizlikten sonraki ilk kod isteği). Olay yazmaz; `branch.isOpen` (giriş kilidi) ile **bağı yok**.
- **İlk doğru açılış saati deploy'dan SONRAKİ ilk sabah.** Gündüz deploy edilirse o günkü "açılış" deploy anı görünür (eski belgelerde alan yok).
- Deneme: sabah turnike açıldıktan sonra panoda "Açık · açılış HH:MM" (cihazın ilk sinyaline ±1 dk). Akşam turnike kapandıktan 5–6 dk sonra, sayfa yenilenmeden "Kapalı · 09:59 – 21:03". Ertesi sabah turnike açılmadan önce "Kapalı · bugün açılmadı" (dünün saati görünmemeli).
- SIRADA: üye uygulaması ana sayfasında aynı bilgi (mobil sürüm + mağaza). Uygulamada eşik 10 dk önerildi.

### 1 Aralık — Eğitmen değişimi + "Resepsiyon Special" şifresi ([[OR-137]]) (owner) — DEPLOY EDİLDİ 16.12 22:35
- **Buse Hoca ayrıldı:** owner panelden "Pasife al" yaptı; doğrulandı — Auth `disabled`, staff `active:false`. Gelecek
  dersi/açık vardiyası yoktu. Kişiye özel betik YAZILMADI (owner: "generic yapmalısın") — Personel ekranı bu işi yapıyor.
- **Badenur Hoca:** hesabı owner/Işıl açacak (Personel → Ekle → Davet linki). **Resepsiyon hesabı personel EKLEYEMEZ**
  (owner-only, bilinçli). Açılınca doğrula; eğitmensiz derslere atanması gerekecek.
- **Resepsiyon Special:** pano 4 kutu + Üyeler'de toplam/filtre SAYILARI şifreli; liste ve Yeni Üye şifresiz (OR-137).
  Panoda "Bugün" başlığının sağında kilit düğmesi: kapalıyken "Kilidi aç", açıkken "Kilitle" (5 dk beklemeden kapatır);
  Üyeler'de "Sayıları göster" ↔ "Kilitle" (owner, 2.12). Açılış değeri owner'ın; değiştirilmedi.
  Deneme: kilitliyken pano kutuları "Şifreli" yazar, tıklayınca şifre sorar; doğru şifre → sayfa yenilenir, rakamlar
  gelir; 5 dk sonra yeniden kilitli. Üyeler → liste açılır, sayılar yok, "Sayıları göster" şifre sorar. Üye kartı (takvimden) şifresiz açılır. Rapor PIN'i bu
  kilidi AÇMAZ.

### 26 Kasım — Ayşenur Yılmaz: 9.11 4.500 ₺ deftere yazılmış, sisteme girilmemiş (owner) — CANLI
- `tools/migration/aysenur-yilmaz-9-kasim-2026-11-26.ts`: nakit (önceki ödemeleri de nakit; owner'a söylendi), 9.11 18:54 (turnike girişi), Merkez Kasa, satış sal_01M6RQG50FME2C3T1YQTG34BFX'e → settled, borç 0.
- ⚠️ Shell PATH: owner `.zshrc`'yi fnm'e (Node 24) çevirdi; pnpm artık `~/.local/share/fnm/node-versions/v24.22.0/installation/bin`'de. Arka plan komutlarında PATH'e ekle.

### 26 Kasım — Paraşüt: bağlantı 12.11'den beri kopuktu; yeniden bağlandı, İLK e-Arşiv kesildi (owner)
- 12.11 20:05 UTC refresh 400/401 → `not connected`, 14 gün sessiz (yalnız log). Owner 26.11 ~11:08 "Yeniden bağlan"; 11:10 keep-alive temiz.
- İlk e-Arşiv: pay_01M88SW77MNMWPG011KCJ6Y77D (4.500 ₺ havale, 26.11) → **IS02026000000001**, PDF kaydedildi (ilk deneme `not_connected`, ikinci tuttu).
- 10.11 test ödemesi pay_01M700B2ZF2759PH64CMD8BPNR: owner faturayı daha önce MİKRO GRUP'tan kesmiş → panel işareti doğru
  (kesildi). Paraşüt'teki 1106608612 satış faturası FAZLA — owner Paraşüt'te silecek (yoksa Paraşüt gelirde iki kez sayar).
- Bağlantı koparsa sahiplere günde bir e-posta (`e-archive-sync.ts` keepAlive → `alertOwners`, health.ts'ten ortak). Commit'li;
  functions deploy EDİLDİ (26.11 11:25, temiz).
- Paraşüt fatura adı "Tahsilat pay_…" → "Fitness tahsilatı · 26.11.2026" (`invoiceTitle`, testli). Commit'li, GECE deploy:
  `firebase deploy --only functions:onEventCreated,functions:eArchiveSync`.
- Paraşüt'ün Mikro Grup portal aktarımı 144 faturanın hepsini "Hanzade Boran"a bağlamış (Paraşüt hatası; GİB asılları doğru) —
  owner Paraşüt desteğine yazacak.

### 26 Kasım — Raporlar: "Bu ay" / "Geçen ay" (owner: "aylık diyince niye bulunduğumuz ayı almıyor") — commit'li
- `lib/ranges.ts` takvim ayı (İstanbul) — Raporlar, Fatura Takibi, Hareketler aynı kelime dağarcığı; testli.

### 24 Kasım — Cari hesap: iptal edilen satış/ödeme varsayılan gizli (owner) — commit'li
- `members/account-panel.tsx`: iptal satış + void ödeme listede gizli; altta "İptal edilenleri göster (N)". Toplamlar değişmedi (zaten yalnız geçerlileri sayıyordu).

### 24 Kasım — Neslihan Göl: Reformer 16 ders 8.000 değil 10.000 ₺ (owner) — CANLI
- `tools/migration/neslihan-gol-10-bin-2026-11-24.ts`: 2.400 nakit + 8.000 satış (16.11) iptal → yeni satış sal_01M8793PY510ESZ1KM3TBKY4R7 10.000 ₺ (16.11) + 2.400 nakit (16.11, Merkez Kasa) + 7.600 KK (bugün); paket ent_01M7JP8FNQVE7SE72DY8Q4K2BK anlaşılan 8.000→10.000. Borç 0, satış `settled`.
- Pano: satış 16.11'e düştü (+2.000 net), 24.11 kasasında 7.600 KK. verify: yeni fark yok (yalnız bilinen 4 eski gün).

### 24 Kasım — Sağlık sinyali "ai_not_replying" yanlış alarmı (owner e-postası) — CANLI
- Tetikleyen: ig_1140057942055592 (Meriç), son mesajı FOTOĞRAF → webhook bilerek AI çağırmadı, `unanswered` koydu; kontrol bunu arıza saydı (07:21 UTC'den beri 15 dk'da bir).
- Düzeltme (`operations/infrastructure/health.ts`): `ignoredContacts` ve son mesajı okunamayan ek olan sohbetler sayılmaz. `unanswered`ın tamamı ayıklanMADI — eksik API anahtarı da o işareti koyar, o gerçek arızadır.

### 24 Kasım — "Müşteri değil": iş/işbirliği sohbetleri hattan çıkar ([[OR-136]]) — CANLI (owner: "yayın şimdi")
- Düğme dock'ta ve Sohbetler'de; `settings/ai.ignoredContacts`a yazar (OR-135 listesi — webhooklar zaten okuyor, functions deploy GEREKMEZ).
- Panel: `apps/web/src/server/conversation-exclusions.ts`; inbox/eski/detay `notCustomer` taşır; pano iki listesi atlar.
- Uygulandı (`tools/migration/musteri-degil-2026-11-24.ts`): @pt.meric, @sunaydrna, @karavandakievimiz. Liste 4 → 7.
- Meriç ve Sunay'ın hunideki `new` adayları kapatıldı (lost · other · "Müşteri değil — iş/işbirliği", owner onayı).

### 23 Kasım — Hocaların QR okutması (owner: "özellikle Buse hoca") — CANLI
- Kayıt: Buse Hoca'nın `staff.crossed`'ı 11.11 11:08'den beri YOK; sunucuda red/hata satırı da yok → telefonda takılıyor
  (kamera/okuma/oturum). Reyhan Hoca sabah girişi geliyor, akşam çıkışı çoğu gün yok → mesai 0 dk.
- Turnike ekranı yalnız QR çiziyor (rakam yok) → "kodu elle yaz" firmware'siz olmaz (v1.7'ye aday: QR altına 6 hane).
- Yapılan: QrScanner `onProblem` (kamera reddi/yok/25 sn okumama) → `reportStaffScanProblemAction` loglar
  (`[turnstile] staff scan problem on device`, staffUserId + userAgent + standalone). Sorun olunca Mesai ekranında
  "Mesaiye elle başla / Mesaiyi elle bitir" (geçişsiz vardiya = elle). Owner'a: Buse'nin ekranı/telefonu soruldu.
- **Logda bak:** `gcloud logging read '"staff scan problem"' --freshness=2d`.

### 20 Kasım — Naz Aytekin 30.10 nakit + pano "geriye tarihli satış" düzeltmesi (owner) — CANLI
- `naz-aytekin-30-ekim-2026-11-20.ts --apply`: paket 30.10.2026→28.01.2027 (amend), 20.11 ödemesiz satış iptal, aynı satış
  30.10 + 8.500 ₺ nakit Merkez Kasa 30.10 (sal_01M7WNRZYN3SHAHP3C1C77MFWA).
- **Bulunan hata:** `sale.created` panoda GİRİLDİĞİ güne sayılıyordu (tahsilat `receivedAt` ile doğru güne). Projektör artık
  `settings/projection.saleSoldAt` tablosundaki anı kullanır (onEventCreated deploy). `fix-pano-geriye-satislar-2026-11-20.ts
  --apply` 4 satışı taşıdı: Melike 11→10.11 4.500, PayTR eşleştirme ×2 18→17.11 9.500, Naz 20.11→30.10 8.500. verify ✅.
- **Owner ONAYLADI (20.11):** `sale.created` · `sale.discounted` · `sale.discount_corrected` payload'una ek `soldAt?` (sürüm
  artmadı, sale.cancelled emsali; Doc 04 satırı). Projektör `payload.soldAt ?? saleSoldAt tablosu` → satış günü (indirim de).
  onEventCreated deploy edildi; yeni olayları YAZAN web/functions deploy'u gerekiyor (web: owner'a soruldu).
  `fix-pano-indirim-satis-gunu-2026-11-20.ts --apply`: bugünkü 2 indirim (100 → 06.11, 500 → 12.11) taşındı; 20.11 = 15.500.
- verify'de ÖNCEDEN kalma 4 fark (17.08, 29.08, 16.09, 18.09 salesKurus) — bu işten değil; incelenmedi.
- Bugün (20.11) pano: satış 13.400, kasa 24.500 — doğru: kasadaki 9.000 eski satışların tahsilatı + Züleyha Tanış 15.500 KK
  ödemesi: owner "taksit farkı" → `zuleyha-tanis-taksit-farki-2026-11-20.ts --apply` (void + "Kart taksit farkı" 1.500 satış
  + aynı 15.500 KK iki satışa) — YANLIŞ YORUM; owner: "7 aylık istemiş, resepsiyon bitişi uzatmış, 1.500 fazla almış, öyle
  bir şey yazma" → `zuleyha-tanis-7-aylik-2026-11-20.ts --apply`: hepsi iptal, TEK satış "Fitness - 6 Aylık" 15.500 ₺ +
  15.500 KK, paket (24.11.2026→23.06.2027) anlaşılan 15.500. Pano 20.11: satış 14.900, kasa 24.500.
- Sonra owner: "her yerde kapalı 7 aylık paket yap, 15.500, bu kadına ata" → `zuleyha-tanis-7-aylik-urun-2026-11-20.ts --apply`:
  katalog `prd_01M7WQEP4PJFKS8JFSDD339ZEW` "Fitness - 7 Aylık" 210 gün 15.500 (online/üye/AI KAPALI, masada aktif); paket
  ürünü 7 Aylık (amend); satış "Fitness - 7 Aylık" 15.500 + aynı KK (önceki satış + ödeme iptal).
- **Kural (owner "alacak olmayacak"):** masada paket satışı ve "Tahsilat Al", borçtan fazla tutarı `payment_exceeds_due` ile
  REDDEDER (subscription.ts + finance.ts collectAction). Commit'li; deploy owner'a soruldu.

### 18 Kasım — Kasa'da "N eşleşmeyen ödeme" kutusu (owner) — DEPLOY EDİLDİ 16.12 22:35
- Genel PayTR linkiyle (plink_01M7HRE55WV94RYCK969G2PASV, 9.500 ₺) ödeyen Hande Yıldız + Hanife Türkben Başıbüyük (17.11
  ~21:27) üye değil → `paytrCollections` unreconciled. Bu beklenen akış; ama `/finance/collections`'a HİÇBİR menü
  gitmiyordu (owner "göremiyorum"). Kasa sayfasına sayı + tutar + "Eşleştir →" kutusu (`server/unmatched-collections.ts`).
- Resepsiyon ekranı buldu (12:51); "Üyeye Bağla" ile kendileri bağlayacak.
- Owner: "kasa olarak 17'sine eklenmeli" → `reconcileCollectionAction` artık satış (`soldAt`) ve tahsilatı (`receivedAt`)
  `collection.paidAt` ile yazar (önce `now`). `sellPackage`'a opsiyonel `soldAt`. İki kayıt deploy'dan ÖNCE eşleşmemişti.
- "Üyeye Bağla" penceresine **"Yeni üye olarak ekle: ad · telefon"** (ödeme sayfasında yazılanla `createMember`; telefon
  çakışırsa domain reddeder) + başlangıç varsayılanı ödeme günü (önce bugün).

### 17 Kasım — Ferda Yalçınkaya çift 12 Aylık (owner) — CANLI
- 16.11 masada 12 Aylık satıldı (ödenmedi); 17.11 üye aynısını online alıp ödedi → ikinci paket birincinin arkasına
  kuyruklandı (2027→2028). `ferda-yalcinkaya-cift-paket-2026-11-17.ts --apply`: ödenmemiş paket + satış iptal (borç 0,
  16.11 satış rakamı −22.000 geriye yazılır), ödenen paket 16.11.2026→16.11.2027.
- **Tuzak/öneri (karar owner):** açık bakiyeli aynı paketi olan üye online satın alınca sistem uyarmıyor; ileride
  "üyenin ödenmemiş aynı paketi var — onu öde" yönlendirmesi düşünülebilir.

### 16 Kasım — Aylin Şanlı + Aynur Kaya: Fitness 1 aylık → 3 aylık (resepsiyon) — CANLI
- Melike emsali: `tools/migration/aylin-aynur-tamamlama-2026-11-16.ts --apply`. Paket amend (başlangıç 11.11 aynı, bitiş
  09.02.2027, anlaşılan 8.500 ₺) + her birine "tamamlama farkı" 4.500 ₺ satış + nakit (Merkez Kasa, 16.11). 4.000 ₺ 11.11'de.
- Sonra owner "düzelt": başlangıç satışta yanlış 11.11 seçilmişti, ikisi 09.11 19:27'de turnikeden geçmiş →
  `aylin-aynur-baslangic-2026-11-16.ts --apply`: 09.11.2026 → 07.02.2027.

### 16 Kasım — Çağla Adıyaman PayTR linki (owner: "22 bin peşin 3 taksit") — ÖDENDİ 16:38, satış settled (otomatik)
- Panel → Cari Hesap → "Linkle tahsil et", sağlayıcı PayTR, 22.000 ₺ → https://www.paytr.com/link/cwzlxBw
  (intent awaiting_payment). Taksit tavanı studio ayarı `maxInstallments: 3`, fark 0 → kart 22.000 ₺; vade farkı
  olmaması PayTR panelindeki "Peşin Fiyatına Taksit" ayarına bağlı. Ödenince callback satışı kapatır — kontrol et.
- **TUZAK (16:29):** checkout 3 taksitte 24.202,42 ₺ gösterdi. PFT mağaza geneli DEĞİL, **link başına**: PayTR → Linkle
  Ödeme → linkin "Maks. Taksit" yanında **"PFT Düzenle »"**. Owner bu linkte 3 taksiti PFT kaydetti (16:3x). OR'daki
  "18 Ağustos mağaza ayarı canlı" bilgisi API linklerini kapsamıyor. **Sırada:** Link API'nin PFT parametresi var mı bak;
  yoksa 12 Aylık link oluşturan ekranda "PayTR'da PFT Düzenle'yi işaretleyin" uyarısı. Intent 1 saat sonra expired →
  geç ödeme PAID_AFTER_TERMINAL alarmı → elle işle.

### 10 Kasım — Çağla Adıyaman (TAMI) — pazartesi ödeyecek

- Satış `sal_01M6RM236E7T8K4XBBWG5SSG6A` 22.000 ₺ AÇIK. 10 Kasım TAMI linkleri: süre dolması + Masterpass "Ödeme gerçekleşirken
  hata oluştu" (WhatsApp içi tarayıcı). Pazartesi: link Safari'de açılsın, Masterpass değil kart formu. PayTR alternatifinde taksit
  farkı müşteriye yansıyabilir (owner komisyonu üstleniyordu) ve TAMI'nin "işlem yapın" isteğini karşılamaz.
- 13:16'daki yanlış 22.000 ₺ nakit tahsilat void edildi (owner, doğrulandı).
- Arka plan izleyici AÇMA; TAMI dönüş URL'ine istek ATMA (6 Kasım dersi).

### ⏭️ 10 Kasım — KVKK uyumu ([[OR-133]]) — kod commit'li, gece deploy; sağlayıcı yazışmaları sürüyor

- Uyum dosyası (envanter, açıklar, sözleşme adımları, sağlayıcı mesajı): https://claude.ai/artifact/Uv4s6mHmavGrzVijagc9rx
- Kod: Tanita PDF AI okuma kapalı (sunucu `MEASUREMENT_PDF_AI` + panel); WhatsApp/IG ilk cevabına aydınlatma linki
  (`apps/functions/src/http/privacy-notice.ts`); `/kvkk` 2026-11-10.1 ve `/gizlilik` 2026-11-10.1 (AI, Instagram, kalori,
  Expo, sağlayıcılar + ülkeleri; dayanak cümlesi YOK, imzadan sonra eklenecek); RUNBOOK veri ihlali prosedürü.
- Deploy sonrası: `pnpm tsx tools/migration/kvkk-aydinlatma-linki-2026-11-10.ts --apply` (linki açar). Functions + panel deploy.
- Sözleşme ekleri (Kurul SS-2, Ek I–III, 5 sağlayıcı dolu; sarı alanlar sağlayıcı cevabından): https://claude.ai/artifact/CPcqQeKAEp4CwNacoMRdKf
- Yazışma (10 Kasım): Anthropic (privacy@anthropic.com, owner) · Google Cloud DPO formu (asistan, proje 31996400558) ·
  Expo (expo.dev/contact, owner) GÖNDERİLDİ. Resend (support@resend.com) teyit bekliyor. Meta → Meta Verified temsilcisi.
  Cevaplar yunusyilmaz034@gmail.com'a gelir; Chrome eklentisi Gmail'i okuyamıyor → owner iletir.
- CEVAPLAR (10 Kasım): **Google EVET** — Türkçe SCC'yi Google Cloud EMEA Limited ıslak imzayla imzalıyor; talep formu
  (docs.google.com/forms/d/1WlZzJB4aV2wBc4puPV7f9ghyOoMMo7ETrMbl1JBJtm4); veri aktaran adı = Google Cloud sözleşmesindeki
  tüzel kişi, fatura adresi TR; 3 nüsha karşı imza → 5 iş günü Kurul bildirimi → 1 nüsha + bildirim no ELIG Gürkaynak'a
  (Av. Ceren Yıldız Özgökçen) 5 iş günü içinde. **Anthropic HAYIR** (KVKK eki yok) → owner kararı: Claude'u **Vertex AI
  (AB)** üzerinden çalıştır (KVKK-2, plan onaylı ama önce Google cevabı). **Resend HAYIR** → owner kararı (seçenek 1):
  üyeye giden e-posta kapanır (e-Arşiv PDF maili dahil), personel e-postası sonra yurt içi sağlayıcıya.
- Google'a ek soru gönderildi (owner, aynı davaya yanıt): Claude-on-Vertex CDPA/TR SCC kapsamında mı, Anthropic alt işleyen
  mi; Firebase hizmetleri (Auth, Firestore, Storage, Functions, FCM) CDPA kapsamında mı; ödeme profili bireysel ise ne
  değişmeli. CEVAP GELMEDEN Vertex AI açılmaz. Ödeme profili (bireysel/şirket) owner kontrol edecek.
- **25 Kasım: Google TR SCC talep formu GÖNDERİLDİ (owner, 22:13).** Veri aktaran: Retro Spor Hizmetleri Tic. Ltd. Şti.,
  Data Controller; teslim: stüdyo adresi, alıcı Işıl Yılmaz. Bekleyen: Google'ın imzalı 3 nüshası kargoyla → Işıl imzalar →
  5 iş günü içinde Kurul bildirimi → 1 nüsha + bildirim no ELIG Gürkaynak'a 5 iş günü içinde. ⚠️ Ödeme profilinin şirket adına
  olduğu henüz doğrulanmadı (owner bakacak). Vertex AI ek sorusunun cevabı hâlâ yok.
- **15 Aralık: Egzersiz videoları değişti (owner: *"konuşma olmasın, sadece hareketi göstersin"*) — CANLI VERİ YAZILDI.**
  51/52 hareketin linki `tools/migration/exercise-videos-2026-12-15.ts --apply` ile (olaylı, migration principal); 38'i
  PureGym'in 11–26 sn demo klipleri, kalanı bulunan en kısa demolar; hepsi gömülebilir (oEmbed). Eski linkler yan
  `.json`'da (geri alma = sütunları takas). Oynatıcı artık SESSİZ + DÖNGÜ (`youtubeEmbedUrl`: `mute=1&loop=1`, linkte
  `start=`/`end=`/`t=` varsa o aralık). Program ekranı kütüphanenin güncel videosunu önce gösteriyor (7.130/7.150 snapshot
  eski kütüphane linkinin kopyasıydı). ⚠ Klipler GÖZLE İZLENMEDİ (otomatik konuşma tespiti YouTube'da kapalı) — owner
  izleyip kötüleri söyleyecek; tek tek değişir. ⏳ OTA iki runtime'a (1.9.0 + 1.10.0).
- **14 Aralık: Ekran görüntüsü engeli (owner: *"ekran fotosu almasın kimse … tüm ekranlar, web de client'ta da"*).**
  Mobil `useNoScreenCapture` (`expo-screen-capture`, kök layout): Android FLAG_SECURE (görüntü/kayıt siyah), iOS 13+
  görüntü/kayıt boş + uygulama değiştiricide bulanık. Native modül → **1.10.0 mağaza sürümü ŞART** (OTA taşımaz; 1.9.0'a
  inmez). Web: tarayıcı ekran görüntüsünü ENGELLEYEMEZ → her personel ekranında soluk filigran (ad · tarih saat),
  PrintScreen'de ekran 1,5 sn beyaz + pano silinir, yazdır/PDF boş sayfa (`components/screen-guard.tsx`). Kiosk hariç.
  15 Ara: Android 1.10.0 (vc 22) üretime gönderildi (%100, Google incelemesinde) — ilk deneme vc 20 Play 403 (fotoğraf
  izni beyanı) → `blockedPermissions` ile düzeldi; vc 21 eşzamanlı yüklemeden düştü (zararsız). iOS 1.10.0 build 20
  App Store Connect'te → ⏳ owner incelemeye gönderecek.
- **14 Aralık: Giriş turnikesi "ikinci denemede açılıyor" (owner) — ÖLÇÜLDÜ, yazılım değil.** Giriş tekrar okutma
  (`turnstile.reopened` in) / giriş oranı: 20 Eki–25 Kas %0–3 → 26 Kas %5 → 2 Ara %15 → 10 Ara %25 → 14 Ara 14/57 %25.
  Çıkış ~%0. 20 Kas–3 Ara turnike kodunda değişiklik yok; fw `turnike-v1.5`. Darbe sayacı 107 ≈ 57+35+14: kutu her
  okutmada röleyi tetikliyor → kol ilk darbede dönmüyor. Yavaş kötüleşme + tek kanal = Eylül/Ekim çıkış arızasının
  aynısı, bu kez GİRİŞ kanalında (K1 rölesi kontağı / K1→turnike kartı giriş kablosu-klemensi / kartın girişi).
  Owner'a verilen: kabloyu klemense yeniden soy-sık; ayırıcı deneme iki rölenin turnike tarafı kablolarını takas. Yedek
  çare firmware `-D DARBE_MS_AYAR=500` (300 → 500 ms; USB ile yükleme, v1.6 ile birlikte). Ölçüm: aynı oran sorgusu.
- **11 Aralık: Sağlık izni olmadan ölçüm yok ([[OR-142]]).** Panel: ölçüm/fotoğraf formu izne bakar; hayır → ret + uyarı,
  cevapsız → 30 Ocak 2027'ye kadar sarı uyarı (engellemez), sonra ret. Mobil: onay ekranında "Vermezsen: …" satırları,
  Ölçümlerim'de "İzni aç" düğmesi; hayır demiş 4 üyeye ekran bir kez daha çıkar. ⏳ OTA (owner), sonra: hayır'da kalanların
  2 eski ölçümünü silme kararı (owner) · resepsiyon kağıt formları Belgeler'e "Açık rıza" türünde yükleyecek.
  **SİLİNECEK OLARAK İŞARETLİ — SİLME YOK** (owner 11 Ara: *"kayıtları silme silinecekler diye işaretle yine bakarız"*).
  Sağlığa hayır diyen ve ölçümü olan 2 üye; ikinci cevaptan sonra owner'a tekrar sorulacak, ancak onunla silinir
  (`removeMeasurement`, panel Sil — olaylı):
  · `mem_01KXN391Q7RRN4X0BWHZJ8TF26` → `mea_01M6QT8X0NMQ3P7DWWREVZ01XT` (6 Kas 2026)
  · `mem_01KZ461ACD6K9ZA1YQQGTW18BW` → `mea_01KZ5X09Q7XWDK88NXCP9YJBFG` (4 Ağu 2026)
  İzni sonradan açarsa kaydı kalır, işaret düşer. Gelişim fotoğrafı yok.
- **11 Aralık: Postür denemesi sayfası ([[OR-140]]).** `/training/posture-trial` (owner + antrenör; menüde yok, adresle
  açılır). Fotoğraf tarayıcıda ölçülür, hiçbir yere gitmez/kaydedilmez; model + wasm Google/jsDelivr'dan indirilir.
  Ölçümler `apps/web/src/lib/posture/metrics.ts` (testli). ⏳ Owner + Işıl stüdyoda tablet+tripodla deneyecek: aynı kişi
  önden 3, yandan 3 çekim; "Fark" sütunu ≤3° yeşil. Sonuca göre ürün adımları (kayıt/olay şeması owner onayıyla). Model 11 Aralık'ta değişti: analiz ÜYE UYGULAMASINDA, telefonda kalır; isteğe bağlı "Stüdyoya da kaydet" ayrı rızayla (OR-140). Rıza metni + olay şeması owner onaylı (OR-140); ⏳ owner'ın deneme sonucu bekleniyor.
  ⚠️ Bu Mac'in diski DOLU (11 Aralık: 122 MB boş) — yerelde `next build` ENOSPC ile düştü; derleme bulutta doğrulandı.
- **10 Aralık: KVKK onay ekranı ([[OR-141]]) — YAYINDA.** Olay `member.consent_recorded` (golden + testler),
  `recordMemberConsent`, `GET/POST /api/member/consent`, mobil `app/consent.tsx` + sekme düzeninde yönlendirme
  (`needsAnswer`) + Profil > Kişisel verilerim. Sunucu ulaşılamazsa ekran ENGELLEMEZ. Sağlık rızası metni owner onayıyla
  düzeltildi (AB sunucuları açıkça yazılı; geri alma yolu uygulamayı sayıyor), `health_consent` 2026-12-10.1. YAYINDA: web
  build-2026-12-10-003 + OTA grup `e84315d6-03c1-433f-938a-d341c16898d0` (1.9.0, owner yayınladı). Owner telefonda
  deneyecek: ekran çıkar → yalnız sağlık işaretle → devam → tekrar açınca çıkmaz → Profil'de seçimler doğru. Bilinen ayrışma: Profil'deki "Kampanya"
  bildirim anahtarı yalnız `notificationPrefs`'i değiştirir, rıza kaydını değil (gönderim yine doğru davranır).
  Postür analizi ([[OR-140]]) bu rızaya dayanacak; plan sırada.
- **9 Aralık: Mobil — hibrit kartta kredi satırları kategorili (owner, ekran görüntüsü).** "1 / 4 ders kaldı" + "1 / 4 giriş kaldı" hangisinin pilates/fitness olduğunu söylemiyordu → "Pilates · 1 / 4 ders kaldı", "Fitness · 1 / 4 giriş kaldı". Kredi yarısının kategorisi `components`ten (`apps/mobile/app/(tabs)/subscriptions.tsx`); etiket haritası `src/lib/category-label.ts` (buy.tsx de onu kullanır). YAYINDA: OTA grup `e34ce5ab-cda9-4ce7-a24f-4adfbb26ad30` (runtime 1.9.0, owner yayınladı); üyede 2 aç-kapa sonra iner.
- **9 Aralık: iletişim numarası artık cevabın SONUNDA (owner: "her mesaj sonuna").** Ayrı mesaj gidiyordu (log: hata yok) ama geçmişe yazılmadığı için panelde görünmüyordu. Şimdi `withContactLine` cevabın sonuna ekler (KVKK satırından sonra, en altta); model kendi geçmişini numarasız görür (`withoutContactLine`), tekrar yazmasın diye. Deploy edildi (owner, revizyon whatsappwebhook-00080).
- **7 Aralık (2): 16 altı veli imzasıyla + iletişim mesajı (owner).** YAŞ SINIRI kuralı: 16+ doğrudan, 16 altı ebeveyn imzasıyla (önceki "16 altı alınmaz" yerine; veri canlı). Her WhatsApp AI cevabından sonra AYRI mesaj `settings/ai.contactLine` ("📞 İletişim numaramız: 0533 199 41 23", veri yazıldı); boş = gönderilmez; geçmişe yazılmaz (`apps/functions/src/http/contact-line.ts`). Instagram'a eklenmedi. DEPLOY EDİLDİ (7 Aralık, owner onayıyla).
- **7 Aralık: AI yaş sınırı 16 (owner).** Ayarlarda yaş kuralı yoktu; asistan bir müşteriye "kayıt yaşı 18 ve üzeri" uydurdu. `policies` sonuna YAŞ SINIRI kuralı eklendi (`tools/migration/ai-yas-16-2026-12-07.ts`), prova doğru (12/15 → alınmaz, 17 → alınır). Giden WhatsApp mesajı Cloud API ile geri alınamaz.
- **7 Aralık: Kurul bildirimi usulü doğrulandı** (Yurt Dışına Aktarım Yönetmeliği md. 14/5-6, RG 10.07.2024/32598):
  süre **imzaların tamamlanmasından** (Işıl'ın imzası) itibaren 5 iş günü; **fiziki** (elden/kargo) veya KEP. Şirketin
  KEP'i YOK (UETS var, o gönderim için değil) → **fiziki gönderilecek**, Kurum'a Ankara'ya. Ek: imzalayanların yetkisini
  gösteren belgeler (Retro: imza sirküleri + sicil gazetesi) + yabancı dildeki her belgenin noter onaylı çevirisi.
  Sözleşmede "bildirimi kim yapar" yazmıyorsa veri aktaran (Retro) yapar. Google nüshaları 7 Aralık itibarıyla GELMEDİ. **8 Aralık: owner Google'a durum sorusu gönderdi** (aynı yazışmaya yanıt: durum + kargo takip no + imzalayan yetki belgesi + Vertex sorusu hatırlatması). Cevap bekleniyor.
- 10 Kasım: 13:16 yanlış nakit tahsilat owner tarafından void edildi (doğrulandı). İmza yetkilisi: Işıl Yılmaz, Şirket Müdürü.
- Sıradaki: sağlayıcılara "KVKK standart sözleşmesi imzalıyor musunuz" (Anthropic, Google, Resend, Expo — owner'ın
  yunusyilmaz034 Gmail'inden; Meta → Meta Verified temsilcisi). Evet diyenle imza → 5 iş günü içinde Kurul bildirimi
  (owner). VERBİS: MUAF (mali müşavir teyit etti, 10 Kasım).
- Deneme: yeni bir numaradan WhatsApp'a "merhaba" → AI cevabının altında "Kişisel verilerinizin işlenmesi hakkında bilgi:
  …/kvkk"; ikinci mesajda satır YOK. Panel → üye → Antrenman → Ölçüm Ekle: "Tartı çıktısından oku" kutusu görünmez.

### 10 Kasım — Paraşüt SATIN ALINDI (owner) — taşıma gün içinde, sonra API başvurusu

- Owner Paraşüt aboneliğini aldı; Paraşüt ekibi bugün taşıma yapacak. Sıradaki: owner API erişimi ister (redirect URI
  `https://europe-west1-studio-yonetim-prod.cloudfunctions.net/parasutOAuth`, DEĞİŞTİRİLEMEZ) → `PARASUT_CLIENT_ID` /
  `PARASUT_CLIENT_SECRET` Secret Manager'a (owner) → `PARASUT_SECRETS`'a ekle + functions deploy → Ayarlar → Fatura → bağlan →
  tek küçük gerçek e-Arşiv ile doğrula (kuruş, alıcı, il/ilçe, hizmet satırı, KDV, no, PDF).
- 10 Kasım akşamı CANLI DENEME (4.000 ₺ havale, `pay_01M700B2ZF2759PH64CMD8BPNR`): bağlantı kuruldu (firma 858102, canlı);
  Paraşüt sırayla şunları istedi, hepsi düzeltildi ve deploy edildi: (a) kullanıcıya 3. parti entegrasyon yetkisi (owner açtı);
  (b) kayıtsız alıcıya yalnız PEŞİN fatura → `cash_sale` + ödeme hesabı (`parasut.accountByMethod`, hepsi Kasa 1000700978,
  owner onayı; tek hesap o); (c) her satır bir ürün kartına bağlı ("Ürün/hizmet doldurulmalı") → ad ile bul / bir kez oluştur.
  Sonuç: Paraşüt satış faturası 1106608612 OLUŞTU ve doğru (Fitness, 3.333,33 + %20 = 4.000,00, peşin, Kocaeli/Çayırova, TC
  1111…, listelenmemiş alıcı). e-Arşiv adımı: "Bu firmaya ait aktif bir e-Arşiv entegrasyonu bulunmamaktadır" — Mikro Grup →
  Paraşüt e-Arşiv taşıması henüz aktif değil. Taşıma bitince aynı satırda "e-Arşiv kes" → mevcut faturayı kullanır (çift yok).
  ⚠️ Taşıma bitince Mikro Grup'tan e-Arşiv KESMEYİN (iki entegratör).
- Açık konular: (1) üyeye e-posta kapanıyor (KVKK, Resend) → e-Arşiv'in alıcıya ulaşması için Paraşüt'ün KENDİ e-posta
  gönderimini kullanmayı değerlendir; bizim PDF maili kalkar. (2) Paraşüt verileri Türkiye'de mi barındırıyor — owner soracak.

### ⏭️ 5 Kasım — FT-2 · Paraşüt e-Arşiv CANLIDA ama KAPALI ([[OR-132]]) — owner Paraşüt API başvurusunu yapınca haber verecek — BURADAN DEVAM

**Durum (5 Kasım sabahı):** panel `build-2026-11-05-009` %100 (satıra tıkla → işlem penceresi; süzgeç toplamı; e-Arşiv PDF e-postası kutusu+adres; yöntem süzgeci; online fatura varsayılanı = karttan çekilen
komisyonlu tutar, `paymentIntents.paidAmount`, 29 eski ödeme olaydan dolduruldu, `paytrCallback` deploy; İçerik menüsü Analiz'de
Reklamlar'ın üstünde); functions `onEventCreated`, `eArchiveSync`, `parasutOAuth`
+ firestore rules deploy edildi (`parasutOAuth` şu an 503 "anahtarlar tanımlı değil" — beklenen). Ayarlar → **Fatura**
sekmesi (yalnız sahip, PIN yok; sayfanın tek üst Kaydet'i bu sekmede fatura ayarlarını kaydeder). Yazılan değerler: KDV %20 ·
hizmet satırı yalnız kategori · fiş sınırı 12.000 ₺ · alıcı Kocaeli/Çayırova. Fatura Takibi'ni (PIN'li) canlıda ben görmedim;
telefon genişliği de gözle bakılmadı — owner'a bakmasını söyledim.
**GitHub CI KAPALI** (owner kendisi `gh workflow disable CI`, 5 Kasım): ödeme kilidi yüzünden her push'ta "CI failed" maili
geliyordu. Kapı yerelde `pnpm check`. Ödeme düzelince `gh workflow enable CI`. Sıradaki adım: aşağıdaki 1–3, sonra staging denemesi (6).

Owner: plan + UX onaylı (UX: https://claude.ai/artifact/Tn3aF1gE7CwvbBRZstJUEw), `invoice.issued` v2 şema değişikliği onaylı.
- **Ne yapar:** Fatura Takibi'nde belge türü ödeme yönteminden gelir (`settings/invoicing`, veri): kart/POS "ÖKC · otomatik"
  (listede beklemez), nakit "Fiş kesildi" ya da "e-Arşiv kes", havale/online "e-Arşiv kes". e-Arşiv HER ZAMAN elle, onay
  penceresinden (kişi · TC · tutar · kontör). Toplu seçim var. Kesilince tik + e-Arşiv no + PDF (bizim kopyamız, Storage
  `studios/{sid}/invoices/{paymentId}.pdf`) kendiliğinden gelir. Bugünkü elle tik akışı duruyor ("Elle işaretle").
- **Mükerrer koruması:** `requestId` (UUID) Paraşüt'ün `external_reference_key`'i — aynı anahtarla ikinci fatura açılamaz;
  tekrar deneme aynı anahtarı kullanır. İşçi `eArchiveJobs/{paymentId}` kiralamasıyla tek kişi çalışır. Testli
  (`apps/functions/src/parasut/issue.test.ts`: çökme sonrası, kayıp defter, eşzamanlı işçi).
- **Olaylar:** `invoice.issued` v2 (`document`, `provider`; v1 → null upcaster) · `invoice.e_archive_requested` ·
  `invoice.e_archive_failed` (kapalı kod; Paraşüt cümlesi yalnız durum belgesinde).
- **Kapalı kalır** (KDV oranı boş + Paraşüt bağlı değil → düğme yok). Yani deploy zararsız.
- **Kurallar:** `invoiceMarks` + `eArchiveJobs` artık serverOnly (ekran zaten Server Action'la okuyordu).

**Açmak için sırayla:**
1. Owner: Paraşüt aboneliği + mükellefiyet geçişi + devhub.parasut.com API başvurusu. Başvuruda **geri dönüş adresi**
   (sonradan değişmez!): `https://europe-west1-studio-yonetim-prod.cloudfunctions.net/parasutOAuth`
2. Owner Secret Manager'a: `PARASUT_CLIENT_ID`, `PARASUT_CLIENT_SECRET`. Sonra `apps/functions/src/shared/region.ts`
   `PARASUT_SECRETS`'e iki adı yaz → functions deploy (secret yokken bağlamak deploy'u kırar).
3. Test (staging) hesabının id/api adresleri gelince `settings/invoicing.parasut.{apiBase,idBase}` (break-glass script).
4. YAZILDI (owner, 5 Kasım): KDV %20 · hizmet satırı yalnız kategori (Pilates/Fitness/Özel Ders) · fiş sınırı 12.000 ₺ · alıcı il/ilçe Kocaeli/Çayırova.
5. Ayarlar → Fatura → firma no → "Paraşüt'e bağlan" (owner şifreyi Paraşüt'ün sayfasında girer).
6. Test hesabında bir havaleye e-Arşiv kes: **toplamın kuruşu kuruşuna tuttuğunu kontrol et** (`netUnitPrice` 6 hane net
   fiyat gönderir; Paraşüt'ün yuvarlaması staging'de doğrulanmadı) + PDF + no.
7. Gerçek ortama geçiş: `parasut.environment: production`, apiBase/idBase boş, yeniden bağlan. İlk gün faturalar birlikte kontrol.

### 4 Kasım akşamı — Emine Kahveci: 03.11 akşamı 3.500 ₺ havale (CANLI VERİ, owner)

Owner: *"dün akşam Emine Kahveci 3500 TL havale yapmış dünün kasasına ekleyebilir miyiz"*. Fitness 3 Aylık satışı 8.500
(9.500 − 1.000 indirim), 02.11 1.000 havale ödenmişti. `fix-emine-kahveci-havale-2026-11-03.ts` UYGULANDI: 3.500 havale
satışa açıkça, `receivedAt` **03.11 20:00** (owner "akşam" dedi; gün doğru, saat tahmin — betikte yazılı). Olayda
`receivedAt` var → pano 03.11'e sayar. **Son: ödenen 4.500, borç 4.000.** Çekmeceye girmez (havale).

### ⏭️ 4 Kasım — IG-3 CANLI (Instagram yorum takibi) — ilk gerçek cevap bekleniyor — BURADAN DEVAM

- **Çekirdek** yeni modül `modules/comments` (README; 21 kural testi + 4 golden). `igComments/{IG yorum id}` sunucu-only
  (firestore.rules listesine eklendi). AI asla göndermez; şikâyet + gizleme yalnız sahip; resepsiyon soru/övgü; eğitmen
  cevap yazamaz. `containsPrice` açık yorumda fiyatı reddeder (Meta'ya gitmeden). Çift basışa kilit yok (onaylı olay setinde
  yok) — UI düğmeyi kilitler; README'de kabul edilen risk olarak yazılı.
- **Functions** `igCommentsSync` (*/10): kendi kullanıcı adı atlanır, yeni yorumlar AI'a (yalnız metin + gönderi açıklaması,
  kullanıcı adı GİTMEZ) → `createIfAbsent`. Şikâyet → `ig_comment_complaint` e-postası (metinsiz). Yeni şablon.
- **Web** İçerik → "Plan | Yorumlar" sekmesi (`content-tabs.tsx`, `comments-panel.tsx`, `actions/ig-comments.ts`; cevap
  `POST /{id}/replies`, gizle `POST /{id}?hide=true`). Pano: `ig-comment-advisor.ts` (şikâyet acil, bizden bekleyenlerin
  ardında; diğerleri lead'lerin ardında, grup satırı).
- **Prova (salt okuma):** 45 yorum; 1'i bizim; ilk çalıştırmada **2'si açık iş**, 42'si kapalı gelir. Cevap/gizle API'si
  ilk gerçek cevapta denenecek (owner'ın kendi yorumuna cevapla).
- **Deploy (yapıldı):** firestore rules → functions `igCommentsSync` → push (panel).

### 4 Kasım — IG-2c CANLI (AI kurgu + altyazı) — ilk gerçek kurgu bekleniyor

- **Çekirdek** `content/domain/edit.ts` (README IG-2c; 27 kural testi + 3 golden): ham klip (slot; 8 klip, ≤500 MB/klip,
  toplam 1 GB), kurgu isteği (yayın onayını hemen düşürür), sonuç YALNIZ kendi isteğine (`requestId`) kabul edilir,
  30 dk sessiz kurgu yeniden istenebilir. `normalizeEditPlan` AI önerisini güvenli hâle getirir (3–90 sn, kütüphanede
  açık olmayan müzik düşer, konuşma çıkış zaman çizgisine taşınır). Yeni olaylar owner onaylı: raw_clip_added ·
  edit_requested · edit_failed; başarı = mevcut media_attached.
- **Sunucu:** Cloud Run job `content-render` (`apps/functions/src/render/*`, imaj `apps/functions/render-image/`):
  whisper.cpp medium-q5 (Türkçe) + ffmpeg + Claude (yalnız küçük kareler + yazı). `onEventCreated` edit_requested'da
  işi başlatır (başlatamazsa kartı "Kurgu başlatılamadı" ile düşürür). Fonksiyon SA zaten Editor → IAM değişikliği yok.
  **Öz-test Cloud Build'de geçti:** 1080×1920 kesim + altyazı + müzik kısma 1,9 sn; Whisper 11 sn konuşmayı 8 CPU'da 14 sn'de
  yazdı. Altyazının görsel görünümü gözle henüz bakılmadı — ilk gerçek kurguda bakılacak.
- **Web:** `actions/content-edit.ts`, `content/edit-panel.tsx` (klipler, kurgulanıyor [15 sn'de bir yeniler], özet,
  düzenle), `content/music-library.tsx` (sahip; `settings/content.music`, MP3 yükle, aç/kapa). Kapak → Reels `thumb_offset`.
- **Storage:** `content/{postId}/raw/` (video ≤500 MB) ve `music/` (sahip, MP3 ≤20 MB). Saklama: yayından 90 gün sonra
  gönderinin tüm klasörü (ham klipler dahil) silinir.
- **Deploy:** storage rules → functions `onEventCreated,contentPublisher,contentMediaRetention` → `content-render` job
  (RUNBOOK "content-render") → push.
- **Deploy (yapıldı):** storage, 3 fonksiyon, `content-render` job (8 CPU / 16 GiB; canlı öz-test geçti), push.
- **Müzik:** owner onayıyla 10 Pixabay parçası (5 sakin, 5 hareketli) `studios/retro/music/pixabay-1…10.mp3` +
  `settings/content.music` (script `tools/migration/ig2c-muzik-kutuphanesi-2026-11-04.ts`, uygulandı). Instagram bir
  parçanın sesini kısarsa o parça kütüphanede kapatılır.

### 4 Kasım — IG-2b CANLI (yükle → AI kontrol → onay → Instagram'da yayın; panel build-2026-11-04-003)

- **Çekirdek** `content/domain/publish.ts` (README IG-2b; 40+ kural testi, 5 golden). Yeni durumlar scheduled/publishing/
  published/failed. Yükleyen herkes, onaylayan sahip; KVKK kutusu şart; Instagram dosya sınırları yüklemede reddedilir.
  Onaydan sonra yeni dosya / açıklama değişikliği onayı düşürür. `publish_started` = kilit (owner'ın onayladığı 4 olaya ek;
  çift yayını önlemek için — owner'a bildirildi).
- **Web:** `lib/content-upload.ts` (doğrudan Storage'a, ilerleme; foto → JPEG; AI için 4 küçük kare), `actions/content-publish.ts`
  (boyut/tür Storage'dan okunur; `ai/content-checker.ts` Claude karelere bakar → notlar + son açıklama, ayrı edit olarak),
  `content/publish-panel.tsx`.
- **Functions:** `contentPublisher` (5 dk; kap → işlenmeyi bekle → yayınla; 20 dk asılı kalanı "durum belirsiz" ile düşür),
  `contentMediaRetention` (04:15, 90 gün). Meta dosyayı **geçici Firebase indirme jetonu** ile okur (fonksiyon servis
  hesabında URL imzalama/signBlob izni YOK — IAM değişikliği yapılmadı); jeton yayın biter bitmez silinir.
- **Ayar:** `settings/content.igUserId=17841458516080649` (script, yazıldı).
- **Prova:** Instagram kap oluşturma ✓ (FINISHED), `media_publish` çağrılmadı. Yerel hesabın Storage'da okuma/silme izni yok →
  `studios/retro/content/_prova/rehearsal.jpg` (masaüstü resmi, PII değil) kaldı; deploy sonrası silinecek.
- **Deploy:** storage rules → functions `contentPublisher,contentMediaRetention` → push.
- **IG-2c kapsamına eklendi:** konuşmaya altyazı (owner).

### 4 Kasım sabah — IG-5b CANLI (yayındaki kampanyayı değiştirme; panel build-2026-11-04-002)

- **Çekirdek** `ads/domain/changes.ts` (README 8–11; 28 kural testi, 4 golden): durdur / devam ettir / bütçe / bitiş.
  Sahibin basması = onay; AI yalnız `pendingChange` açar (kampanya başına bir). Tavan sıkı: yeni günlük × TOPLAM gün ≤ 6.000.
  `change_applied` yalnız Meta kabul ettikten sonra; Meta reddi → `change_failed`, eski hâl korunur. Kilit yok: Meta'ya hep mutlak değer.
- **Web:** `changeAdCampaignAction` (karar → `applyCampaignChange` → kayıt), `dismissAdChangeAction`; kartta harcanan/en fazla
  çubuğu, AI talebi, durdur/bütçe/bitiş sayfaları (`live-campaign-controls.tsx`).
- **Gece (`adsInsightsSync`):** tavan aşımı → e-posta + AI "durdur" talebi; `checkDrift` → `adsInsights/drift` (Reklam
  Yöneticisi'nde elle değişiklik kartta uyarı); salı 03:30 (pazartesi gecesi) `weeklyAdvice` (Claude, ≥3 gün, talep yoksa).
  Fonksiyona `ANTHROPIC_API_KEY` eklendi.
- **Mesaj Hattı:** yüzen dock'un adı "WP Hattı" → "Mesaj Hattı" (owner: Instagram da geliyor).
- **Deploy:** functions `adsInsightsSync` + push (panel). Kural/secret değişikliği yok.

### 4 Kasım gece — IG-5a CANLI (AI kampanya + onaylı yayın; panel build-2026-11-04-001)

- **Çekirdek `ads`** (README'de 7 değişmez; 37 kural testi, 7 golden): taslak yalnız panelde; tavan (settings/ads
  `dailyCapKurus=30000`, `campaignCapKurus=600000`) aşılırsa REDDEDİLİR (AI dahil, tam tavan geçer); bitiş zorunlu ≤90 gün;
  onay yalnız owner, BUGÜNÜN tarihi ve GÜNCEL tavanla yeniden yargılanır, tavanlar olaya damgalanır; onay + `publishing` kilidi
  TEK transaction (çift basış = tek kampanya); yayın hatası onayı harcar.
- **Meta yazımı** yalnız `server/meta-ads.ts` + `approveAndPublishAdCampaignAction`: kampanya→reklam seti→kreatif (mevcut IG
  gönderisi, açıklaması reklam metni)→reklam, hepsi PAUSED; en sonda ACTIVE. Hata → oluşanlar tekrar PAUSED, kart "Yayınlanamadı"
  + Meta'nın cümlesi. Hedef WhatsApp mesajı, kadın, sayfa konumu (Meta'daki) + yarıçap.
- **AI** `server/ai/ad-planner.ts` — prova (kaydetmeden): "12 Aylık Fitness · Kadınlara Özel", 250 TL × 10 gün = 2.500 TL, 25–50,
  8 km, 18 Eylül fitness videosu; domain GEÇERLİ.
- **Gece kontrolü:** `adsInsightsSync` canlı kampanyanın Meta harcaması onaylanan tutarı aşarsa owner'a `ads_overspend` e-postası.
- ✅ **Sayfa ↔ WhatsApp bağlı** (kontrol 4 Kasım, Facebook → sayfa profili → Ayarlar → Bağlı WhatsApp): birincil
  **+90 501 936 61 41** (AI'ın API numarası), ikinci **+90 533 199 41 23**. Reklam birincile düşer. Tuzak: Graph API'de sayfanın
  `whatsapp_number` alanı BOŞ döner — bu "bağlı değil" demek DEĞİL; doğru cevap o ayar ekranı.
- **Deploy sırası:** `apphosting:secrets:grantaccess META_ADS_ACCESS_TOKEN` → rules (adCampaigns serverOnly) → functions → push.

### 4 Kasım gece — IG-4a CANLI (reklam ölçümü)

**Deploy (owner onaylı, ~00:15–00:30):** `META_APP_SECRET` v3 (owner ekledi; appsecret_proof GEÇERLİ; `instagramWebhook` artık v3'e
sabit — v2 devre dışı kalabilir) · rules (adsInsights serverOnly) · tüm functions (`adsInsightsSync` YENİ) · elle bir çekim:
`retro` özet var (act_964285176326500, 0 kampanya, TRY), `demo` hesap yok → atlandı · panel `build-2026-11-03-008` %100, hata yok.
Instagram webhook duman testi (GET/401/200) geçti. Sıradaki önerilen: AI kampanya önerisi + onaylı ilk kampanya (IG-5).

### 4 Kasım gece — IG-4a kod

- **Webhook'lar:** WhatsApp + Instagram ilk mesajdaki reklam `referral`ından YALNIZ reklam kimliğini `conversation.adRef`e yazar
  (bir kez; ilk reklam kazanır). WhatsApp'a tek satırlık ek + saf `ad-referral.ts` (testli). Yeni olay yok, lead şeması aynı.
- **Gece 03:30 `adsInsightsSync`** (YENİ fonksiyon, `META_ADS_ACCESS_TOKEN`): Meta'dan SALT OKUMA, son 90 gün reklam×gün →
  `studios/{sid}/adsInsights/summary` (tek belge; kural: serverOnly). Para kuruş, string aritmetiğiyle (`decimalToKurus`, testli).
  Hesap verisi `settings/ads.adAccountId = act_964285176326500` (script). Prova: insights uç noktası 0 satır (henüz kampanya yok).
- **Panel:** Para → **Reklamlar** (`/ads`, owner). Atıf `lib/ads-attribution.ts` (7 test): reklam → sohbet → telefon → yazdıktan
  sonra (aynı gün toleransı) 90 gün içinde kayıt olan üye → o üyenin aynı 90 gündeki ödemeleri. Zaten üye olan sayılmaz; iki
  kanaldan yazan tek üye.
- **DEPLOY ÖNCESİ (owner):** `META_APP_SECRET`'a App secret'ı **yeni sürüm (v3)** olarak ekle — `latest` şu an DEVRE DIŞI v2'yi
  gösteriyor, functions deploy'u düşer. Sonra: `pnpm deploy:rules` (adsInsights serverOnly) → `pnpm deploy:functions` → push.

### 4 Kasım gece — REKLAM Meta tarafı hazırlandı

- IG-2a CANLI (`build-2026-11-03-007`). 
- Meta uygulamasına "Create & manage ads" + "Measure ad performance" eklendi (ads_read/ads_management hazır).
- Reklam hesabı: Işıl'ın KİŞİSEL hesabı (1465806690624217) işletmeye taşınamadı/paylaşılamadı (taşıma geri alınamaz → owner
  istemedi). **YENİ işletme reklam hesabı açıldı** (owner koşulları kabul etti): `act_964285176326500` "Pilates Fitness By Işıl",
  TRY, Europe/Istanbul, ödeme yöntemi owner ekledi (kart). Sistem kullanıcısına "kampanyaları yönet" (ayar/para YOK).
- Ayrı sır **`META_ADS_ACCESS_TOKEN`** v1 (SYSTEM_USER, süresiz, ads_read+ads_management) — Instagram jetonundan AYRI, bilerek.
- OR-131: reklamda HER değişiklik (yayın, düzenleme, bütçe, DURDURMA, kapatma) owner onayıyla — istisna yok.
- IG-4a planı onaylı: webhook'larda reklam referral'ı yakala (WhatsApp'a küçük ek — owner onayı), gece insights çekimi → tek özet
  belge, Analiz → Reklamlar (owner-only). Meta'ya YAZMA YOK. Hesapta henüz kampanya yok.

### 3 Kasım gece — IG-2a (İçerik planı) — CANLI

- **Çekirdek:** yeni modül `content` (README'de 6 değişmez). Olaylar `content_post.planned|edited|approved|removed` v1
  (golden; METİN YOK — başlık/açıklama/çekim kartı yalnız state'te). Onay YALNIZ owner/platform_admin (domain'de). Onaydan sonra
  düzenleme onayı kaldırır. Instagram sınırları yazarken: açıklama 2.200, hashtag 30 (tekilleştirilmiş), klip 1–8 × 1–60 sn.
- **Panel:** Üyeler → **İçerik** (`/content`, owner+resepsiyon+eğitmen). AI öneri (`server/ai/content-planner.ts`, sonnet-5-5,
  ≈22 sn) — prova: gerçek kartla 4 öneri, hepsi domain'den geçti, fiyat yok, semtler var. Kendi fikrim, düzenle, onay (izin
  kutucuğu zorunlu), plandan çıkar, bölge düzenle (owner).
- **Veri:** `settings/content.areas` = Çayırova, Gebze, Mutlukent, Kirazpınar, Şekerpınar, Güzeltepe (owner listesi, script).
- **Yapılmadı:** pazartesi kendiliğinden plan ([[DEBT-048]]); paylaşım (IG-2b). Tarayıcıda çalıştırılmadı.
- Deneme (deploy sonrası): İçerik → "Bu haftanın planını öner" → ~20 sn → 3–4 kart. Bir karta gir → izin kutucuğu boşken
  Onayla pasif; işaretle → Onayla → "Onaylandı". Düzenle → açıklamayı değiştir → Kaydet → onay KALKAR ("Öneri"). Sınır: 31
  hashtag yaz → "En fazla 30 hashtag". Resepsiyon hesabıyla: Onayla yerine "Onayı stüdyo sahibi verir."

### 7 Kasım — Meta Verified Business Standard alındı (owner)

- İşletme doğrulaması (pilatesbyisil, business_id 273133891881759) hâlâ "Değerlendirmede" (6 Kasım bakıldı).
- Owner **Meta Verified Standard** aldı: ₺219,99/ay, profil = WhatsApp "Pilates By Işıl" (tek uygun profil). Instagram
  "uygun değil" (profil tam olduğu halde, sebep yazmıyor); FB sayfası kapak fotoğrafı eksik diye uygun değil.
- "Zorunlu güvenlik" owner onayladı → portfolyodaki herkes Gelişmiş Koruma + 2FA. Sonrasında WHATSAPP/INSTAGRAM/META_ADS
  jetonları Graph'ta denendi: üçü OK.
- Durum: Meta Verified "Değerlendirmede". **Onay gelince (owner haber verecek)** temsilciye iki soru, metin önce owner'a:
  (1) işletme doğrulaması neden takılı, (2) @pilatesbyisil neden Meta Verified'a uygun değil. Tekrar "Abone ol"a BASMA.
- **7 Kasım (sonra): işletme doğrulaması REDDEDİLDİ** ("Doğrulanamadı", mail owner'a gelmedi). Başvurudaki ad
  "reteo spor hizm. tic. ltd. şti" — yazım hatası ("retro"), muhtemel sebep. Owner kararı: yeniden başvurma, önce Meta
  Verified onayını bekle, temsilciye RED SEBEBİNİ sor; sonra ad vergi levhasıyla harfi harfine aynı yeni başvuru (owner yapar).

### 3 Kasım gece — Meta destek: işletme doğrulaması (owner "sen sor")

Meta İşletme Destek → Meta AI asistanı (insan temsilci seçeneği YOK). İki mesaj (owner onaylı metin): durum + temsilci/talep.
Cevap: başvuru **14 iş gününü aşmış**, hâlâ "Değerlendirmede", eksik belge/hata YOK; manuel hızlandırma yapılamıyor, sonuç
işletme e-postasına gelecek. **Uyarı: yeniden başvuru YAPMA / bilgileri DEĞİŞTİRME — süreç başa döner.** Destek talebi AÇILMADI
(asistan açmadı; "Destek başvurularınız" boş). Sıradaki seçenek: Meta Verified (ücretli, canlı destek) — owner kararı.

### 3 Kasım gece — FİYAT EŞİTLEME (owner) — katalog · AI · site tek fiyat

- Katalog (`updateProduct`, `product.updated`): Fitness 6 Aylık nakit 12.750→13.000; Reformer 8 Ders nakit 4.200 KALDIRILDI (5.000).
  Script `fix-fiyat-fitness6-pilates8-2026-11-03.ts`.
- AI fiyat listesi = KART fiyatları (owner, OR-129 güncellendi): 3/6/12 Aylık 9.500/14.000/22.000, Reformer 8 5.000,
  PT ve Hamile 8/16 13.200/22.000. Script `fix-ai-kart-fiyatlari-2026-11-03.ts`.
- Site (`pilatesfitnessbyisil-web`, studio-yonetim-prod): Hibrit 3 Aylık kartındaki "aynı içerik tek tek alındığında ₺21.500"
  cümlesi kaldırıldı — Hosting REST ile yalnız `index.html` değişti, öteki 18 dosya canlı sürümden aynen (sürüm 83cf67da01077549).
  ⚠️ `~/pilates-site` yerel kopyası CANLIDAN ESKİ (nakit fiyatlı); oradan `firebase deploy` YAPMA — önce canlıdan indir.

### ⏭️ 3 Kasım gece — IG-1 CANLIDA VE DOĞRULANDI (owner) — BURADAN DEVAM

**Uçtan uca denendi (owner, ~22:52):** kişisel IG → DM → `instagramWebhook` → taslak (mod `draft`) → panelde Gönder → cevap
Instagram'a ULAŞTI (owner: "evet cevap geldi"). Mod şu an **Taslak**. Gerçek müşteri DM'leri için kalan: işletme doğrulaması
(takılı, owner Meta destekten soracak) + App Review (`instagram_manage_messages` advanced). Telefon → lead sınır durumu henüz
denenmedi. Sıradaki milestone önerisi: birkaç gün taslakla izle, sonra IG-2.

### 3 Kasım gece (geç) — IG-1 engeller kalktı

- **Uygulama YAYINDA** (owner "yayınla", ~22:05). Ayarlar: gizlilik `…/gizlilik`, veri silme `…/gizlilik#basvuru`, kategori
  İşletme ve Sayfalar. Yayından sonra WhatsApp aboneliği aktif + trafik var.
- **Messenger kullanım alanı eklendi** → `pages_manage_metadata` + `pages_messaging`. Mevcut `INSTAGRAM_ACCESS_TOKEN` v1 bu
  izinleri KENDİLİĞİNDEN kazandı (debug_token) — yeni jeton gerekmedi. `POST /105975022531045/subscribed_apps` → **success**,
  sayfa `messages` ile abone.
- ⚠️ **`META_APP_SECRET` v2 = yanlışlıkla eklenen JETON** (owner yeni jetonu bu sıra koydu). Owner v2'yi DISABLED yaptı. Canlı
  `instagramWebhook` v1'e sabit (Cloud Run env: META_APP_SECRET → 1) — bugün sorun yok. AMA `latest` artık devre dışı v2'yi
  gösteriyor: **bir sonraki `firebase deploy --only functions` öncesi** owner App secret'ı `META_APP_SECRET`'a YENİ SÜRÜM (v3)
  olarak tekrar eklesin (ya da deploy'un hangi sürümü seçtiğini kontrol et). Yoksa deploy düşebilir / webhook her POST'u reddeder.
- **Uçtan uca ÇALIŞIYOR (ölçüldü):** owner kişisel hesabından 2 DM attı (22:14, 22:27) → imzalı POST 200 → sohbet kaydedildi;
  mod `off` olduğu için taslak yok ("stored, no AI"). Tester eklemeye GEREK YOK.
- **AI Ayarları kaydedilemiyordu (eski hata, IG'den bağımsız):** kart sınırı aşmıştı (ton 2.660 > 500, temel 7.813 / politika
  8.012 > 4.000) → her kayıt ZodError. Sınırlar yükseltildi (`ddad742`, panel `build-2026-11-03-006` CANLI).
- Sıradaki: owner AI Ayarları → Instagram → Taslak → Kaydet (sayfayı yenileyerek); Işıl'ın kişisel IG'sinden deneme DM. Düşmezse: o hesap uygulamada rol sahibi
  değil (standart erişim) → App roles → Instagram Tester ekle, ya da `[ig-webhook]` loglarına bak.

### 3 Kasım gece — IG-1 CANLIDA, iki Meta engeli vardı (aşağıda; ikisi de kalktı)

**Yapıldı (owner "hepsi şimdi", ~21:30–21:55):** `META_APP_SECRET` (owner girdi; `appsecret_proof` ile Meta geçerli saydı) ·
App Hosting'e `INSTAGRAM_ACCESS_TOKEN` erişimi · `firebase deploy --only functions` (tümü; `instagramWebhook` YENİ:
`https://europe-west1-studio-yonetim-prod.cloudfunctions.net/instagramWebhook/retro`) — duman testi: doğru verify 200, yanlış 403,
imzasız POST 401, imzalı boş POST 200 · Meta uygulama aboneliği `instagram` → `messages` (WhatsApp aboneliği aynen duruyor) ·
uptime `Bekci - Instagram webhook` (403 bekler) + "BEKÇİ — sistem erişilemiyor" alarmına 4. koşul · push → panel
`build-2026-11-03-005` %100, `/login` 200, hata logu yok. `instagramMode` YAZILMADI (varsayılan Kapalı) — owner panelden açacak.
⚠️ `git push --follow-tags` eski yerel `turnike-v1.4`/`turnike-v1.5` etiketlerini de GitHub'a gönderdi (zararsız, bilgi).

**ENGEL 1 — uygulama yayında değil:** Meta webhook ekranı: *uygulama yayınlanmadan admin/test hesapları dahil hiçbir gerçek DM
teslim edilmez.* Yayın için Temel ayarlar: gizlilik URL'i (`https://panel.pilatesfitnessbyisil.com/gizlilik` var), veri silme
URL'i, kategori, simge. Owner kararı (Meta'da dışa dönük değişiklik).
**ENGEL 2 — sayfa aboneliği:** `POST /105975022531045/subscribed_apps` → `pages_manage_metadata` + `pages_messaging` istiyor.
İkisi uygulamaya eklenecek (gerekirse Messenger kullanım alanıyla), jeton yeniden üretilip `INSTAGRAM_ACCESS_TOKEN` v2.

### 3 Kasım gece — IG-1 KOD BİTTİ (Instagram DM → AI resepsiyonist, taslak mod)

Owner onayladı: sıra IG-1→IG-5 ([ROADMAP](ROADMAP.md) "FAZ IG"), [[OR-131]] (lead telefonla; onaysız paylaşım/harcama yok;
çekim stüdyoda), UX taslağı (https://claude.ai/artifact/TZGZoz3prkbyYbkdnMJgjT).
- **Functions:** yeni `instagramWebhook` (ayrı fonksiyon), `http/instagram-parse.ts` (saf: ayrıştırma, imza, telefon, mod kararı —
  testli). Resepsiyonistin istemi/fiyatları `whatsapp-webhook.ts`'ten İTHAL (yalnız `export` eklendi + `huniyiIlerlet`'e
  varsayılanlı `source`; WhatsApp davranışı aynı). Sohbet aynı koleksiyonda `ig_<igsid>`, `channel: 'instagram'`; `channel`'sız
  belge = WhatsApp (eski veri değişmez). Echo: kendi `mid`'imiz → yok say; değilse Işıl uygulamadan cevapladı → `human`.
- **Panel:** sohbet kimliği artık `key` (WhatsApp'ta telefon, değişmedi); kanal çipleri, "Taslak bekleyen", kesik çizgili taslak
  balonu (Gönder / Düzenle / Ben cevaplayacağım), 24 saat dolunca "Ara". Kutu (dock) Instagram etiketi + taslak bildirimi.
  AI Ayarları'nda Instagram modu (varsayılan Kapalı). AI Rapor + Patron sinyali Instagram'ı ATLIYOR ([[DEBT-047]]).
- `pnpm check` yeşil (1.802 birim). **Tarayıcıda/emülatörde çalıştırılmadı; gerçek Meta yüküyle denenmedi.**

**DEPLOY ADIMLARI (1–5 YAPILDI 3 Kasım gece, 4'ün sayfa aboneliği hariç — yukarıdaki ENGEL 2):**
1. **`META_APP_SECRET`** Secret Manager'a (owner: developers.facebook.com → uygulama → Temel → App secret "Show" → kopyala →
   Secret Manager; sohbete yazılmaz). Yoksa functions deploy'u düşer ve webhook her POST'u reddeder.
2. App Hosting'e sır erişimi: `firebase apphosting:secrets:grantaccess INSTAGRAM_ACCESS_TOKEN --backend <backend>` —
   yapılmadan push edilirse panel rollout'u düşer (`apphosting.yaml` artık bu sırrı istiyor).
3. `pnpm deploy:functions` → `instagramWebhook` URL'i.
4. Meta → uygulama → Instagram → Webhooks: callback = o URL + `/retro`, verify token = `.env.studio-yonetim-prod`'daki
   `INSTAGRAM_VERIFY_TOKEN`; `messages` alanına abone ol. Sayfayı uygulamaya bağla (`POST /{page}/subscribed_apps`) —
   `pages_manage_metadata` isteyebilir; isterse izni ekleyip jetonu yenile.
5. Uptime bekçisine yeni yüzey ([[external-uptime-watchdog]]).
6. AI Ayarları → Instagram → **Taslak**. Deneme: Işıl'ın kişisel IG'sinden "Reformer fiyatı ne kadar?" → 1–3 sn'de Sohbetler'de
   Instagram etiketli satır + tek fiyatlı taslak; Gönder → Instagram'a düşer. Sınır: "0532 xxx xx xx" yaz → üyeyse lead YOK,
   değilse Huni'de TEK Instagram lead'i. Işıl IG uygulamasından cevaplarsa sohbet "İnsan yönetiyor"a geçmeli.

### 3 Kasım akşam — INSTAGRAM PANELE BAĞLANDI (Meta tarafı bitti)

Owner: *"stüdyonun Instagram'ını da yöneten bir AI panele eklenemez mi"* → önerilen ve kabul edilen sıra:
1. **Instagram DM → AI resepsiyonist** (WhatsApp'la aynı kurallar: [[OR-129]] tek fiyat, devir; lead'ler Satış Hunisi'ne;
   Sohbetler ekranında kanal etiketi; ilk günler "taslak mod" — AI cevabı göndermeden owner görür).
2. Haftalık paylaşım önerisi + **owner onayıyla** paylaşım ("Stüdyodan" ekranı üstüne; onaysız hiçbir şey çıkmaz).
3. Yorum takibi (cevap taslağı, kötü yoruma masa uyarısı).
Yeni milestone — ROADMAP'e "önerildi" olarak eklenecek.

**Meta tarafı YAPILDI (3 Kasım akşam, Chrome, owner onayıyla):**
- Uygulama `2092200488387942` adı **"Panel Wp" → "Pilates Fitness By Işıl"**. Uygulamanın yöneticisi Işıl'ın **Facebook**
  hesabı; Instagram hesabıyla girilen oturum developers.facebook.com'u açamıyor ("not an admin") — Meta işleri o FB hesabıyla.
- Kullanım alanı **"Manage messaging & content on Instagram"** eklendi; izinler (standard access, "Ready for testing"):
  `instagram_basic`, `instagram_manage_messages`, `instagram_manage_comments`, `instagram_content_publish`, `pages_show_list`,
  `pages_read_engagement`, `business_management` (sonuncusu WhatsApp kullanım alanına da eklendi; WA etkilenmedi).
- Sistem kullanıcısı **"WhatsApp API,"** (`61592275194768`) → varlık atandı: IG **@pilatesbyisil** (`17841458516080649`; içerik,
  mesaj, topluluk, istatistik — reklam/tam erişim YOK) + FB sayfası **Pilates By Işıl** (`105975022531045`; kısmi erişim
  "işletme araçları ve Facebook", Meta paketinde reklam da var; sayfa silme/tam erişim YOK).
- Yeni belirteç → Secret Manager **`INSTAGRAM_ACCESS_TOKEN`** (v1, owner girdi, değer sohbette yok). `debug_token`: geçerli,
  SYSTEM_USER, **süresiz**. Owner fazladan birkaç izin de işaretledi (catalog_management, branded_content…, zararsız).
  Ölçüldü: `/me/accounts` → sayfa + `instagram_business_account` görünüyor; sayfa belirteciyle
  `/{page}/conversations?platform=instagram` → 25+ sohbet okunuyor (son 03.11 16:44 UTC). `WHATSAPP_ACCESS_TOKEN` değişmedi.

**Engel — canlı müşteri DM'leri:** uygulama **Unpublished**, izinler standard access. Gerçek müşteri DM'leri webhook'a ancak
App Review (advanced access `instagram_manage_messages`…) + uygulama yayını sonrası gelir; inceleme işletme doğrulaması
ister. **İşletme doğrulaması "Değerlendirmede"** (Güvenlik Merkezi; owner: "bayadır öyle"); sayfada ek belge isteği
görünmüyor → owner Meta destek sohbetinden sormalı. Yayın için ayrıca gizlilik politikası URL'i + veri silme URL'i gerekecek
(Temel ayarlarda boş).

**Sıradaki — kod (inceleme beklemeden, rolü olan hesaplarla denenir):** webhook (functions, `whatsappWebhook` deseni;
Meta tarafında callback + verify token + `messages`/`comments` aboneliği, sayfaya `subscribed_apps` — bunun için
`pages_manage_metadata` gerekebilir, kontrol et), AI resepsiyonist kanal soyutlaması (taslak mod), uptime bekçisi (yeni
yüzey → yeni uptime check, [[external-uptime-watchdog]]). Sonra App Review başvurusu (ekran kaydı ister).

### 3 Kasım öğleden sonra — fitness bitiyor grubu · Esra Tepe 30 gün · satış raporunda "kasaya giren" (CANLI, owner: "deploy et")

- **Pano:** süreli FITNESS üyelikleri son 10 günde kendi grubunda ("N fitness üyeliği bitiyor · yenileme", kind
  `fitness_expiring`, soğuma 3 gün); 11–14 gün kalan fitness listelenmez. Öteki paketler eskisi gibi `expiring_soon`.
- **Esra Tepe:** 8 Ders bitişi 29.11 → 30.09 (owner tersine karar verdi; 6 Ekim'de kalan 5 ders yanmasın diye 90 gün
  bırakılmıştı). `amendEntitlement`, `fix-esra-tepe-sure-30-gun-2026-11-03.ts`. Gece süpürmesi bitirir, 5 hak `expired`.
- **Üyeler → Bitecek / Kredisi azalan:** altında paket TÜRÜNE göre alt çipler (Hepsi · Pilates · Fitness · Hibrit · PT;
  sayısı 0 olan gizli). Tür, üyenin değil BİTEN/AZALAN paketin türü (`expiringKinds`, `lowCreditKinds`); hibrit bileşeni hep
  hibrit. Tür seçiliyken satır o paketi gösterir.
- **Fatura Takibi PIN kutusu** kenara yapışıktı → sayfa boşluğu verildi.
- **"Rakamlar tutarsız" (owner):** değildi — satış raporu o gün SATILANI, kasa o gün GİRENİ sayar (2 Kasım: 14.700 dünkü
  satışlara + 17.550 eski borç ödemeleri = 31.250). Satış raporu özetine (kategori seçili değilken) "Bu tarihlerde kasaya
  giren toplam" eklendi.

### 3 Kasım — FATURA TAKİBİ ekranı + tahsilat raporunda yöntem süzgeci ([[OR-130]]) — CANLI (owner: "bekleme"; `build-2026-11-03-001` %100 + `invoiceDeadline` 09:00 aktif)

- **Yeni:** Para → Fatura Takibi (`/invoices`), rapor PIN'iyle. Tahsilat başına tik + not; TC üyede (`nationalId`, sağlamalı),
  yoksa 11111111111. Olaylar `invoice.issued` / `invoice.reverted` (YENİ tipler, golden fixture'lı). Durum:
  `studios/{sid}/invoiceMarks/{paymentId}`. KVKK metni TC'yi sayıyor (2026-11-03.1).
- **Tahsilat raporu:** yöntem düğmeleri; süzme sunucuda, özet cümlesi de seçilen yönteme ait.
- **Bilinen risk:** `members` resepsiyona Firestore kuralıyla okunur durumda, yani TC de istemci SDK'sıyla teorik olarak okunabilir
  (telefon gibi). Ekran PIN'li ama veri katmanı değil. Gerekirse TC ayrı, sunucuya-özel bir koleksiyona taşınır (`secrets` gibi).
- **Ek (aynı gün):** kesilen tutar alanı + havale/EFT 7 gün rozeti + her sabah 09:00 `invoiceDeadline` e-postası (şablon
  `invoice_due`). **Fonksiyon deploy'u ayrı:** `pnpm deploy:functions` (push yalnız paneli taşır). İlk mail, daha önce kesilmiş
  ama tiklenmemiş 12–19 Ekim havalelerini de "süre geçti" diye sayacak (3 Kasım ölçümü: 7 satır) — Işıl onları bir kez tiklemeli.
- **Owner'a söylendi:** 7 günü geçen havaleler yine de hemen kesilsin (geç kesmek kesmemekten iyi); Ekim KDV beyanı Kasım sonu,
  hangi tarih/dönem — mali müşavir. Nakit/düşük kesme ve "yavaş geçiş" için plan YAPILMADI, müşavire yönlendirildi.
- **Yerelde, push EDİLMEDİ:** yalnız bu günlük commit'i.
- **Deneme:** Fatura Takibi → PIN → "Son 30 gün" → Sevim Yerkan'ın 02.11 3.200 nakit satırı "Kesilmedi"de; tikle → "Kesildi"ye
  geçer. Tiki kaldır → sebep sorar, boş sebep reddedilir. TC kalemi → `12345678901` → "TC kimlik numarası geçerli değil".

### 2 Kasım — Sevim Yerkan fitness → Reformer 8 Ders (CANLI VERİ, owner) · "uygulama yavaş" bakıldı

- **Sevim Yerkan:** Fitness 6 Aylık (12.750, 19.10 1.000 havale) iptal → Reformer Pilates 8 Ders 4.200 (nakit
  fiyatı), başlangıç 26.10 → 25.11. 19.10 havale eski saatiyle kasasız yeniden yazıldı; bugünkü 3.200 nakit
  Merkez Kasa'ya girdi — **masa tekrar girmesin.** Satış settled 4.200/4.200. Masa sabah 4 derslik paketi
  iptal etmişti; 26.10 13:30 dersi o paketten düşmüştü → yeni pakete `adjustCredits −1 correction` (7 hak
  kaldı, rezervasyona dokunulmadı). `tani-sevim-yerkan-2026-11-02.ts`, `fix-sevim-yerkan-pilates-8-2026-11-02.ts`.
- **"Uygulama yavaş, sabah maliyet için GCP'de bir şeyler yaptık":** `studio-yonetim-prod` admin-audit
  kaydında 27.10'dan beri HİÇ değişiklik yok; panel ayarları aynı (minScale 1, 1 CPU, 512 MiB, trafik
  `build-2026-10-27-002`). Panel/üye API gecikmesi 28–31.10 ile aynı (p50 ~0,07 s, üye API p50 ~0,25 s).
  Maliyet değişikliği başka projede (`pilatesbyisil-a37fa`, `uzmanpts`, `eburs-83397`…) ya da faturalama
  hesabında yapılmış olmalı — owner'a soruldu.

### 27 Ekim — online gelen üyeye DAVET GİTMİYORDU (Ülkü Hançer) — şablon adı düzeltildi + panoda "gitmeyen davet"

- **Ülkü Hançer** (web sitesinden online üye, 27.10 05:50): üye + paket + ödeme doğru; davet üretildi, WhatsApp `meta_404`
  ile düştü, yalnız uygulama-içi kutuya gitti (hesabı yok, göremez). Masa linki panelden elle gönderebilir (Genel → Davet).
- **Kök neden:** `META_TEMPLATE.portal_invite` = `uyelik_daveti_v2` — Meta'da HİÇ yok (8c611be onay beklerken eşledi). Meta'nın
  şablon listesi okundu: `uyelik_daveti` APPROVED, tr, {{1}} ad {{2}} link → geri eşlendi. Diğer eksikler (kodda var, Meta'da
  yok): `package_expired_tr` (72 düşüş, son 18.09), `wallet_topup_tr`; `program_published`/`payment_failed` hiç eşli değil.
  18.09'dan beri üye bildirimleri in_app+push olduğundan bunlar şu an tetiklenmiyor. **Not:** WhatsApp şablonları 18.09'a
  kadar 916 kez BAŞARIYLA gitti (`notification.sent`; sağlayıcı `delivered` yazmaz) — owner'a ilk söylediğim "hiç gitmemiş"
  YANLIŞTI, düzeltildi.
- **Pano:** `invite-checklist.ts` — son 30 günde WhatsApp daveti düşmüş ve hesabı açılmamış her üye "… — uygulama daveti
  WhatsApp'tan gitmedi" (attention); üye şifresini belirleyince kendiliğinden kalkar. Testli (6).
- **Ders:** bir Meta şablon adını eşlemeden ÖNCE Graph API'den `message_templates` listesinde gör.
- **Giriş adresli davet şablonu DENENDİ, OLMADI (owner "sen oluştur"):** Graph API ile 3 ad × 2 kategori gönderildi —
  `uyelik_daveti_v2` (UTILITY, iki metin), `uyelik_daveti_giris` (MARKETING), `uyelik_hosgeldin` (MARKETING, "şifre"siz). Hepsi
  ANINDA `INCORRECT_CATEGORY` (Meta'nın otomatik sınıflandırıcısı; işletme doğrulanmamış). Reddedilenin kategorisi
  değiştirilemiyor. Durduruldu: onaylı `uyelik_daveti` ({{1}} ad {{2}} link) çalışıyor, üye uygulamadan telefon+şifreyle
  giriyor — giriş adresi şart değil. Tekrar denenecekse önce işletme doğrulaması (Meta Business → Güvenlik Merkezi).
- **Ülkü Hançer:** masa 12:14'te panelden yeni davet bağlantısı üretti (05:50'deki "superseded"); 27.10 itibarıyla davet
  KULLANILMADI, uygulama cihazı 0 → henüz giriş yapmadı. Panodaki "gitmeyen davet" satırı giriş yapana kadar durur.
- **KESİNTİ 11:07–11:2x (benim hatam):** ilk sürüm panoda HER açılışta tüm `notification.failed` olaylarını okuyordu —
  **46.810** belge (Eylül retry döngüsünün bıraktığı) → 512 MiB aşıldı, sunucu tekrar tekrar OOM ile yeniden başladı, panel
  500/503. Trafik hemen `build-2026-10-23-003`'e geri alındı (panel döndü), loader düzeltildi: yalnız `portal_invite`
  niyetleri (85) + son 30 günün denemeleri (2) — canlı veriyle ölçüldü, ~1 sn, Ülkü bulundu.
  **Ders:** pano okuması eklerken koleksiyonun GERÇEK boyutunu `count()` ile ölç; "küçüktür" varsayma.
- **İKİNCİ BEKÇİ:** uptime bekçisi yalnız `/login`'i yokluyor; bu sabah çöken ağır pano sayfasıydı, bekçi yalnız 2 dk gördü.
  Log metriği `panel_sunucu_hatasi` (OOM / "no available instance" / 5xx) + alarm "BEKÇİ — panel sunucu hatası (5 dk'da 5+)"
  → e-posta. Normal gün 1–3 tekil hata (eşiğin altında), bu sabah 5 dk'da 15+.
- **KESİNTİ RUNBOOK (güncel):** (1) önce trafiği SON SAĞLAM `build-*` revizyonuna al (`update-traffic --to-revisions`) —
  saniyeler; (2) sonra logdan sebep; (3) IAM/servis ayarlarına DOKUNMA (23 Ekim dersi).

### 23 Ekim öğleden sonra — Sevde Arslan 13 Ekim 19:00 + "son katılım" düzeltmesi + YAYIN TIKANIKLIĞI (benim hatam)

- **Sevde Arslan** (`fix-sevde-arslan-13-ekim-2026-10-23.ts`): 13.10 19:00 zaten 9 kişilikti (Burçin) ve doluydu (8 + 1 misafir) →
  owner "10 yap" → kapasite 9→10 + `bookPastAttended`, Reformer 8 Ders kalan 5 → **4**.
- **Hata (kod, düzeltildi):** `bookPastAttended` `reservation.attended`'ı İŞLEM anıyla yazıyordu → "Son katılım" bugüne
  atlıyordu (Hanzade 23.10 gösterdi, gerçek son ders 15.10) ve `minutesAfterStart` on binlerce dk. Artık katılım
  DERSİN anıyla karar veriliyor (`book-past.ts`). Hanzade'nin olayı değişmez (olay silinmez/düzenlenmez); bugün 16:30
  dersine katılınca değer zaten doğru olur.
- **YAYIN TIKANIKLIĞI:** kesinti gecesi panel servisine `--no-invoker-iam-check` uygulamıştım. App Hosting her rollout'ta
  bunu geri almaya çalışıyor, yetkisi yok → `build-2026-10-23-001/002` FAILED ("invoker_iam_disabled … setIamPolicy").
  Tek fiyat değişikliği (OR-129) sitede/sözleşmelerde/portalda bu yüzden YAYINA ÇIKMADI (AI ve mobil OTA ayrı yoldan, canlı).
  `--invoker-iam-check` geri açıldı (panel 200 — doğrudan run.app 403 NORMALDİR, App Hosting kendi yoluyla çağırır).
  **Runbook düzeltmesi:** kesintide IAM'e DOKUNMA; 23 Ekim kesinti notundaki (3) adımı geçersiz.
- **ÇÖZÜLDÜ 16:4x:** `build-2026-10-23-003` (c469037) %100. DOĞRULANDI: `/api/public/products?s=retro` 9 ürün, hepsinde
  `cashKurus === totalKurus` (kart fiyatı); Mesafeli Satış ve Ön Bilgilendirme'de "Stüdyoda nakit" satırı YOK (3 Aylık 9.500).

### 23 Ekim — Hanzade Boran 6 Ekim 20:00 Reformer'a eklendi (CANLI VERİ, owner)

- `fix-hanzade-boran-6-ekim-2026-10-23.ts` UYGULANDI: seans DOLUYDU (2 rezervasyon + 6 misafire ayrılan yer = 8/8, ilk deneme
  `class_full`, yazmadı). Owner: "kapasiteyi 9 yap" → `changeCapacity` 8→9 (sebepli) + `bookPastAttended` (katıldı, aynı
  işlemde 1 hak tüketildi). Reformer 8 Ders (06.10→05.11) kalan hak 3 → **2**.
- Masa bunu kendisi de yapabilir: seans → "Sonradan üye ekle" (30 gün). Dolu seansta önce kapasite ya da misafir yeri.

### 23 Ekim gece — TEK FİYAT dışarıda ([[OR-129]]) — AI canlı, site/panel push, uygulama OTA

- **AI (canlı 02:0x):** `whatsappWebhook` → `liveFacts(priceList)`; `fix-ai-tek-fiyat-2026-10-23.ts` UYGULANDI (priceList +
  kampanya yenilendi + örnek/SSS/politika/temel bilgilerdeki tüm nakit/kart/peşin-taksit talimatları; eski metinler birebir
  aranır). Prova: `ai-prova-tek-fiyat-2026-10-23.ts` (salt okunur, WhatsApp'a gitmez) — 5 soru, fiyatlar listeden, kart
  sorusuna yalnız owner cümlesi, hibrit → telefon. İlk provada AI "tek fiyat, ayrım yok" demişti (kodumdaki "YOKTUR"
  cümlesinden) → nötr kurala çevrildi. `__rehearsal` export'u yalnız prova için; index'ten çıkmaz, deploy edilmez.
- **Web:** `getPublicProductsAction` + `memberBuyableProducts` → `cashKurus = kart`; portal/uygulama metinleri; panel AI
  ayarlarına "Fiyat listesi" alanı. **Mobil:** aynı metin değişikliği `eas update --branch production` (1.9.0).
- **Aynı gece, owner:** *"kk ile alan kk fiyatını ödesin, karışmayalım; neden farklı diye sorarsa telefona yönlendir ya da
  sizi arayalım not alalım desin; hukuken suç olacak söylemden kaçınalım."* → priceList'e "neden farklı / yasal mı / şikâyet"
  kuralı + neverDo güncellendi + koddaki "iki fiyat varsa nakit ve kart birlikte" talimatı silindi. Webhook deploy edildi.
  Prova 8 soru: "8.500 dediniz uygulamada 9.500" ve "yasal mı, şikâyet edeceğim" → yalnız yönlendirme cümlesi + DEVRET;
  "arayın" → "Not aldım" + DEVRET. **Masa bu devirlerde müşteriyi GERİ ARAMALI.**
- **Açık:** uzaktan kayıt linki kart fiyatından keser (AI 8.500 dedi, link 9.500) — masa linki keserken bilsin.
- **Doğrulanacak:** web build'i (`db462e6` + `7c28b2d`) yayına çıkınca `/api/public/products` ve `/api/member/products`
  yanıtında `cashKurus === totalKurus`; Ön Bilgilendirme/Mesafeli Satış'ta "stüdyoda nakit" satırı yok. Mobil OTA
  `49c6805e…` (1.9.0, production) yayında.

### 23 Ekim 00:20–01:34 — KESİNTİ: panel + tüm Cloud Functions 500 (Google tarafı) · BEKÇİ kuruldu

- **Belirti:** Işıl panelde "Error: Server Error" gördü (owner 01:23). Panel (europe-west4) ve TÜM functions (europe-west1:
  webhook, healthCheck, classReminders, occupancySweep…) Google Frontend'den içeriği boş 500. İstekler konteynere HİÇ
  ulaşmıyor (request log yok). 18:00–22:20Z arası projede tek yönetim işlemi YOK — bizim değişikliğimiz değil.
  Panelde 21:55Z sunucu SIGTERM aldı, "no available instance"; revizyon "Ready/MinInstancesProvisioned" demeye devam etti.
- **Panel düzeldi (01:26):** (1) `--no-invoker-iam-check` (servis IAM'i boştu, direkt URL 403); (2) trafik açıkça
  `build-2026-10-21-003=100` atandı → 200. Hangisinin düzelttiği kesin değil; ikisi de App Hosting varsayılanıyla uyumlu.
  Ayrıca bir no-op label güncellemesi yapıldı (yeni revizyon `00758`, trafik almıyor).
- **Functions KENDİLİĞİNDEN döndü 22:34Z (01:34):** `healthCheck` 22:35Z 200, webhook 403 (beklenen). Kesintide denenen
  webhook deploy'u (`00066`) bölge çökükken başlayamamıştı → trafik `--to-latest`, tag kaldırıldı, webhook TEMİZ yeniden
  deploy (`00069`, Ready). 17 servisin 17'si Ready. Kaçan zamanlanmış işler kendini toparlar: `classReminders` tek-seferlik
  işaret + geniş pencere, retry/reconcile/occupancy saatlik. Meta, ulaşamadığı WhatsApp mesajlarını günlerce yeniden dener.
- **Neden Işıl gördü, biz değil:** içerideki `healthCheck`/`infrastructure-alarm` AYNI altyapıda (europe-west1 functions) —
  altyapı düşünce alarm da düştü. Dışarıdaki bekçi bu boşluğu kapatıyor.
- **Bir dahaki sefere (runbook):** panel 500 + Cloud Run'da istek logu yok → (1) etiketli revizyon URL'si 200 mü (uygulama
  sağlam mı)? (2) `gcloud run services update-traffic studio-yonetim --to-revisions=<build>=100`; (3) ~~`--no-invoker-iam-check`~~ YAPMA — App Hosting rollout'larını kilitler (bkz. 23 Ekim öğleden sonra). Functions'ta trafiği SABİTLEME — `--to-latest` bırak, yoksa sonraki deploy trafik almaz.
- **BEKÇİ (owner: "bunu bizim yakalamamız lazım"):** Cloud Monitoring uptime — bizim altyapımızın DIŞINDAN, 3 bölgeden:
  `Bekci - Panel` (/login 2xx, 1 dk), `Bekci - Uye API` (/api/member/prefs 401, 1 dk), `Bekci - WhatsApp webhook` (yanlış
  token → 403, 5 dk). Alarm `BEKÇİ — sistem erişilemiyor` (policy 8804544700119984977): 2 dk boyunca >1 bölgeden hata →
  e-posta yunusyilmaz034@gmail.com. İçerideki `healthCheck` aynı altyapıda olduğu için bu kesintide kendisi de düştü.

### 21 Ekim — ölçüm SİLME + Nur Bahar Yılmaz'ın 4 ölçümü silindi ([[OR-128]]) — owner "şimdi" yayın

- Core: `measurement.removed` (YENİ olay; payload `measurementId`, `takenOn`, kapalı `reason`), `decideRemoveMeasurement`,
  `removeMeasurement`, repo `getMeasurement`/`deleteMeasurement` (kayıt + olay tek işlem). Web: `removeMeasurementAction`
  (TRAINER) + Ölçümler listesinde çöp kutusu ve sebep diyaloğu. Okuyucu yok (projection/rapor ölçüm olayı okumuyor).
- Veri: `fix-nur-bahar-yilmaz-olcumler-2026-10-21.ts` UYGULANDI — 4 ölçüm (17.09 asıl + 22.09 kopyası + bugün girilen 19.10
  ve "ı" notlu düzeltme) owner kararıyla HEPSİ silindi (`wrong_entry`). Doğrusu baştan girilecek.
- Owner: *"tarihler gg.aa.yyyy olsun"* → Antrenman (ölçüm/fotoğraf) ve Dondurma (pencere, kart, planlı/donuk satırları) ham
  `2026-10-19` yerine `19.10.2026` gösteriyor (yalnız görüntü; `type=date` girişleri tarayıcının kendi biçimi).
- Owner: *"isim soyisim beraber tam gözüksün"* → seans penceresinin Rezervasyon ve Yoklama listeleri artık üyenin TAM adını
  okuyor (`getSessionRosterAction`/`getSessionAttendanceAction`, üye belgeleri tek `getAll`; rezervasyon kopyasındaki kısa ad
  "GÖZDE D." yalnız yedek; demo stüdyoda maskeli). Üye uygulaması ve eğitmen görünümü değişmedi.

### 19 Ekim akşamı — GEÇMİŞ TARİHLİ DONDURMA ([[OR-127]]) — owner "deploy etmek istersen et"

- Sude Yavuz için istendi (Fitness 3 Aylık 10.10 → 08.01, 7 gün hak; yalnızca 10.10'da gelmiş). Veriye dokunulmadı —
  dondurmayı masa yeni seçenekle yapacak.
- Core: `decideBackdatedFreeze` (= `decideFreeze` geçmiş `from` + bitiş geçmişse `decideUnfreeze`, tek yazım) +
  `backdateFreeze`; 3 yeni DomainError (`freeze_start_not_past`, `freeze_before_package_start`, `freeze_window_has_activity`)
  Türkçe metinleriyle; `backdated-freeze.test.ts` 14 test. Web: `backdateFreezeAction` (giriş/katılım ve rezervasyon üye
  bazlı tek alan sorgusuyla, bellekte süzülür — bileşik index yok) + Dondur penceresinde "Geçmiş tarihli" sekmesi.

### 19 Ekim akşamı — Arzu Doğan 12 aylık → Arzu 6 aylık + kızı Beyza Doğan 6 aylık (CANLI VERİ, Işıl → owner)

- `fix-arzu-beyza-dogan-6-aylik-2026-10-19.ts` UYGULANDI. 12 Aylık 22.000 (15.09 PAYTR linki, tek `online` ödeme) iptal →
  **Arzu 6 Aylık 14.000** (14.10.2026 → 12.04.2027, owner: düz 6 ay, 12 aylıktaki fazladan ay taşınmadı) + **Beyza 6 Aylık
  14.000** (19.10.2026 → 17.04.2027). Fiyat kart fiyatı (14.000; 12 aylık da kart fiyatından alınmıştı; Işıl'ın hesabı 28−22=6).
- Ödeme başka üyenin satışına bağlanamadığı için (`decideAllocate`) tek PAYTR ödemesi aynı an + aynı `providerRef` ile
  **Arzu 14.000 + Beyza 8.000** olarak yeniden yazıldı. **Beyza'nın 6.000 borcu açık** — ödeyince masa tahsil eder.
  PAYTR ekstresinde tek 22.000 işlem var, defterde iki satır: toplamı aynı.
- **DÜZELTME (aynı akşam):** kızı Beyza Doğan DEĞİL, **Azra İrem Yıldız** (owner). Işıl Azra'yı açıp masadan 6 Aylık
  14.000 satmış (20.10 → 18.04.2027), 6.000 tahsil etmiş. `fix-beyza-yerine-azra-2026-10-19.ts` UYGULANDI: Beyza'daki
  8.000 pay + yanlış 6 aylık satış/paket iptal (Reformer paketi dokunulmadı); 8.000 aynı PAYTR ödemesi olarak Azra'nın
  satışına → settled 14.000/14.000. Ders: kişiyi soyadından TAHMİN ETME — Beyza "aynı soyad" diye önerilmişti.

### 19 Ekim akşamı — Merve Firdevs Uslu: 3 aylık → 12 aylık + programı (CANLI VERİ, owner)

- **Paket:** owner *"8.500 ödemişti, 11.000 daha ödedi; başlangıç aynı, 1 yıllık yap"*. `fix-merve-uslu-yillik-2026-10-19.ts`
  UYGULANDI (Sevim yolunun aynısı): Eylül iki ödemesi (500 + 8.000) iptal → 3 aylık satış ve paket iptal → **Fitness 12 Aylık
  19.500** (`ent_01M5ACDHS5EEWY7Q6MW9HCX064`, 21.09.2026 → 21.09.2027) → 500/8.000 eski saatleriyle **kasasız**, 11.000 bugün
  Merkez Kasa nakit. Satış settled, 19.500/19.500. Eylül tahsilatları kasasız çünkü bugünün kasa oturumu bugün açıldı: Eylül
  iptalleri oturuma dokunmuyor, kasaya bağlı yeniden yazım beklenen nakdi 8.500 şişirirdi; Kasa Hareketleri `receivedAt` okur.
  **11.000'in nakit olduğu VARSAYIM** (önceki ikisi nakit) — kart çıkarsa `voidPayment` + yeniden tahsil.
- **Program:** owner üyede sağlık kısıtı bildirdi, havuzdan uygun program istedi ("eksik gedik düzeltmeyi biz yaparız").
  `program-merve-uslu-2026-10-19.ts` UYGULANDI: elindeki "Program A"ya **v2** (3 gün × 7 hareket; makine/destekli, hafif–orta,
  ağır bileşik/kasık geren/karın basıncı artıran hareketler yok). v1 geçmişte. Durum adı hiçbir yere yazılmadı (olay yükü sayı).
  Eğitmen gözden geçirecek. Aynı akşam owner *"kasık yırtığı"* dedi (fıtık mı kas yırtığı mı belirsiz) → **v3**: Abductor
  çıkarıldı (kasığı uç noktada gerer); geri kalanı iki duruma da uygun. Üyeye iki "program güncellendi" bildirimi gitti.
  Owner yine *"kasık yırtığı için ona göre yaz"* → **v4** (`program-merve-uslu-v4-2026-10-19.ts`): 3 gün, ilk iki hafta 2 set ×
  zorluk 5–6/10, ağrısızsa 3. haftadan 3 set; bacaklar hep kalça genişliğinde/paralel; kasığı yükleyen/geren ve karın
  basıncı artıran tümü dışarıda; her harekette tempo, not, uygun yerde alternatif; sürüm notunda ağrı kuralı. Teşhisin
  evresi/ameliyat bilinmiyor — eğitmen görsün; ağrısız 3–4 hafta sonra hafif adductor/leg press eğitmen kararı.

### 17 Ekim 15:30 — panoda "WhatsApp lead'i" başlığı kayboldu → bozuk değil; reklamın ilk 3 günü lead'ler kalsın ([[OR-126]])

Owner: *"en üstte WP lead geliyordu şimdi yok · 13 kişi yazmış onlar niye yok"*. Ölçüm: 15 Ekim reklamının 13 sohbetinin 12'si
15–17 Ekim'de Işıl tarafından notlanıp tiklenmiş → 3 günlük soğuma; liste ≥2 aynı tür olunca grupladığı için tek lead (Ayten,
bugün tikli) düz satıra indi. 13.'sü Handan Polat: yalnızca "hangi ildesiniz", AI aşama atamadı → aşamasız sohbet listeye
girmiyor (tasarım; owner'a "yeni yazan da gelsin" önerildi, cevap bekliyor). **Kod (CANLIDA ~16:1x, owner "şimdi yap"; panel `build-2026-10-17-001` %100, servis katı 1; main push edildi — 16 Ekim bildirim düzeltmesi de main'de):** dönemin ilk 3 günü
`hot_lead` soğuması yok. 15 Ekim dönemi için pencere 18.10 00:00'da kapanıyor — yani bu kampanyada etkisi yalnızca bu akşama;
asıl etkisi bir sonraki reklamda. Owner'a söylendi.

### 16 Ekim 17:00 — GÜNLÜK BİLDİRİM SINIRI ~28 EYLÜL'DEN BERİ HER GÜN DOLUYORDU (yeniden deneme döngüsü) — DÜZELTİLDİ, CANLIDA 16:5x (owner "şimdi": yalnızca `functions:notificationRetry`; main PUSH EDİLMEDİ — gece, panel sekmeleri kırılmasın)

Owner'ın 16:10 "Yeni: Kalori takibi ve öğün fotoğrafı 🔥" gönderimi: 305/305 `failed`, hiç intent yok → `daily_limit_reached`.
Bugün 1.000 intent'in 996'sı resepsiyona `alert_delivery_failed` (07:00'den itibaren saatte 192). **Sebep:** `sweepRetries`
başarısız denemenin yeniden denemesini yapıyor ama ESKİ denemeyi `queued` bırakıyordu → her tarama aynı denemeyi tekrar
seçiyor, tekrar başarısız (`push_rejected`, Eylül'deki 2 toplu gönderimden ölü token'lı 24 push), her başarısızlık
`notification.failed` → resepsiyona yeni uyarı. Günlük intent: 21.09 674 · 25.09 780 · **28.09'dan beri her gün 1.000** (tavan).
Yani ~19 gündür her gün öğleden sonra (bugün ~12:00) **üyelere hiçbir bildirim gitmiyordu**: rezervasyon/iptal/hatırlatma/
21:30 kalori özeti (bkz. "21:30 bildirimi hiç ateşlenmedi"). Üyeye mükerrer gönderim YOK (hiçbir yeniden deneme başarılı olmamış;
29.378 sent/delivered olayında attemptNo≥2 sıfır). Resepsiyonun gelen kutusu günde ~1.000 uyarıyla dolmuş olmalı.
**Düzeltme (`notify.ts`):** yeniden denemeden ÖNCE eski deneme `failed` yazılıyor (çökme olursa bir deneme kaybolur, asla
tekrarlanmaz) · mesajdan 24 saat sonra hâlâ bekleyen yeniden deneme gönderilmeden kapanıyor. Test `sweep-retries.test.ts`
(eski kodda 3/4 kırmızı). Deploy sonrası ilk tarama 48 eski `queued` denemeyi gönderimsiz kapatır; veri betiği gerekmez.
**Bugünün kotası dolu** (UTC gün → 03:00'te sıfırlanır). **Owner'ın duyurusu yeniden gönderilecek** — deploy'dan sonra, yarın.
**Doğrulama:** deploy + görev elle tetiklendi → `queued` deneme 48 → **0**. Owner kararı: duyuruyu **yarın 10:00 kendisi** panelden yeniden basacak.
**Yarın bakılacak:** gün içi intent sayısı 1.000'e yaklaşmamalı; `alert_delivery_failed` saatte 192 değil, gerçek arıza sayısı kadar.

### 16 Ekim ~16:40 — çıkış EKRANI boş (owner: "çıkışta QR yokmuş · ekranda yok") — DONANIM, yazılım değişmedi

Son çıkış okutması 13:36; sonra 3 saat sıfır çıkış, girişler sürüyor. Sunucu çıkış cihazına kesintisiz kod üretiyor (5 saatte
685 · giriş 687, boşluk yok), kart çevrimiçi (16:39, sabahtan beri yeniden başlamadı) → kod karta gidiyor, ekran göstermiyor.
Firmware (`turnike-v1.5`) kendi ekranının durumunu raporlamıyor — buradan görülemez. Owner'a verilen sıra: fişi çek-tak →
çıkış ekranının 8 telini yeniden oturt → ESP32'de iki `CS` telini (10↔9) takas: çıkış ekranı QR gösterirse arıza GPIO 9/tel,
yine boşsa ekran/kablosu (yedek ILI9341 3.3 V). **Takas sonrası geri takılmalı** (yoksa giriş↔çıkış yer değiştirir). Owner
deneyip yazacak. Bu arada çıkışı olmayan ziyaretleri otomatik çıkış kapatıyor ([[OR-124]]).

### 15 Ekim akşamı — Sevim Aygün: 12 aylık 19.500, iki nakit ödeme (CANLI VERİ, Işıl → owner)

Işıl 3 aylığı (06.10, 8.500 nakit ödendi) "1 yıllığa çevrildi" diye iptal edip 12 Aylık 19.500 sattı ve bugün **tek parça
19.500 nakit** aldı. 17:16'da 06.10'daki 8.500 ödemeyi de iptal etti. Kasa defteri böylece 06.10'da −8.500, bugün +19.500 gösteriyordu. Doğrusu
(Işıl: *"bugün 11 bin verdi, 6 Ekim'de 8.500 vermişti"*): 06.10 8.500 + 15.10 11.000, ikisi nakit.
`fix-sevim-aygun-odemeler-2026-10-15.ts` UYGULANDI: 19.500 `voidPayment`, iki `collect` 12 aylık satışa açıkça; saatler eski
ödemelerinkiyle aynı. Satış/paket/geçerlilik (06.10.2026 → 06.10.2027) aynı. **Son: toplam 19.500, ödenen 19.500.** Kasa: 06.10
+8.500, bugün −8.500. `projections:verify`: yalnızca bilinen 16/18 Eylül; 14.10'daki gün içi fark da kapanmış.
- **Örüntü (Seher'de de geçmiş para bugüne yazılmıştı):** paket yükseltmede eski ödemeyi iptal edip yeni satışa tek parça yazmak, eski günün kasasını bozuyor.
  Doğrusu eski ödemeyi iptal etmemek; satış iptalinde serbest kalan ödeme yeni satışa tahsis edilir. Masada bunu kolaylaştıran bir
  akış yok. Tekrar ederse "paketi yükselt" akışı önerilecek (owner kararı).

### 14 Ekim 17:00 — pano "kasaya giren" geriye tarihli ödemeyi BUGÜNE sayıyordu (DÜZELTİLDİ ve CANLIDA 17:2x: panel `build-2026-10-14-002` %100, tüm functions, servis katı elle 1)

Owner: *"burada kasaya giren hesaplaması yanlış oldu."* Seher'in 22.09/08.10/13.10 nakit ödemeleri (20.000 ₺) bugüne yazılmıştı →
pano 48.550, gerçek 28.550. Sebep: projektör `payment.received`i olayın gününe sayıyordu; olayda `receivedAt` yoktu (ödeme belgesinde
vardı, kasa listesi ve raporlar onu okuyor). **Kod:** `PaymentReceivedPayload.receivedAt?` (eklemeli, sürüm yok, Doc 04) · projektör
o güne yazıyor (yoksa `settings/projection.paymentReceivedAt` tablosu, yoksa olayın günü) · rebuild/verify tabloyu okuyor · testler.
**Veri:** `fix-pano-geriye-tarihli-odemeler-2026-10-14.ts` UYGULANDI — 17 eski geriye tarihli ödeme (Ağustos–Ekim, çoğu önceki
düzeltme betikleri) tabloya, 18 gün okuma modelinde taşındı, toplam sıfır. Bugün 28.550 ✅; verify'da yalnızca bilinen 16/18 Eylül.
Geçmiş günlerin pano rakamları değişti (ör. 30.08 −46.000, 04.09 −40.700, 21.08 +19.000) — artık kasa listesi/raporlarla aynı.
**Denenmedi:** masada geriye tarihli girilen ilk YENİ ödemenin panoda kendi gününe düştüğü henüz gözlenmedi.

### 14 Ekim öğleden sonra — Seher Yıldız: PT 16 Ders nakit, üç ödeme (CANLI VERİ, owner + Işıl)

Kayıtta 22.000 ₺ (kart fiyatı) satış + 22.09 11.000 kart + **bugün 15:06 11.000 nakit** vardı. Doğrusu (owner: *"toplam 20, hepsi
nakit"*; Işıl: *"10 bin borç, 7.500 8 Ekim, 2.500 13 Ekim"*): ürünün nakit fiyatı 20.000 → 22.09 10.000 · 08.10 7.500 · 13.10 2.500,
hepsi nakit. `fix-seher-yildiz-nakit-odemeler-2026-10-14.ts`: iki ödeme `voidPayment`, 2.000 ₺ kart/nakit farkı `discountSale`
(manual, sebepli — satış 22.09'da kalsın diye yeniden kurulmadı), üç `collect` satışa açıkça. **Son: toplam 20.000, ödenen 20.000.**
- **Kasa:** bugün −11.000; 22.09 +10.000, 08.10 +7.500, 13.10 +2.500 (owner nakit dedi). O günlerin nakit toplamları değişti.
- **Varsayım (owner'a söylendi):** ilk ödemenin günü 22.09 kaldı; 8 ve 13 Ekim ödemelerine saat bilinmediği için 12:00 yazıldı.
- `projections:verify`: 22.09, 08.10, 13.10 ✅. Bugün (14.10) rezervasyon/check-in sayısında fark var ve iki koşu arasında değişiyor
  (20/21 → 21/25) — gün içi canlı yazım; para değil. Gece tekrar bakılmalı; kalırsa `projections:rebuild`.

### 14 Ekim — çıkış kolu: röle TIKLAMIYOR; çıkış serbest olacak ([[OR-124]]); otomatik çıkış ders bitişine bağlandı

- **Ölçüm (13:27):** cihaz 11:34'te yeniden açılmış (owner kabloyla uğraşırken). Darbe sayacı 24 = 16 kabul edilen geçiş + 8
  tekrar açma — yazılım her kabulde röleye sinyal veriyor. Açılıştan beri 7 çıkışın 6'sı tekrar açma istedi (12 Ekim'de 55'te 7).
  Owner kendi QR'ıyla (YUNUS TEST) üç kez denedi, **röle sesi yok** → arıza kart↔röle arasında (IN2 teli / 4'lü sıranın
  VCC-GND'si / röle kanalı). Owner'a verilen test: panelden "Turnike Çıkış" + röle LED'i; tık yoksa IN1/IN2 tellerini takas.
- **Owner kararı:** çıkış yönü turnikenin menüsünden SERBEST, çıkışta QR isteğe bağlı kalır. Kılavuz üreticinin sitesinden bulundu,
  menü bölümü `TURNSTILE-HARDWARE.md`'ye yazıldı: **`F02=2` = çıkış yönü boşa döner** (1 = giriş). Owner'a verildi; ayardan sonra
  elle doğrulanacak (dışarı serbest, içeri kilitli) — üreticinin "çıkış"ı bizim ölçtüğümüz yönle aynı olmayabilir.
- **Otomatik çıkış (CANLIDA: functions `occupancySweep` 13:47; main push 14:0x, panel `build-2026-10-14-001` %100, servis katı elle 1):**
  ders günü gelen dersin bitişi + 30 dk, dersi olmayan girişten 2 saat ([[OR-124]]). `ClassVisitLookup.classEndAround` eklendi,
  `hasClassAround` onun üstüne kuruldu (web'de davranış aynı). Testler: domain + süpürge + emülatör paketi yeşil.

### 13 Ekim akşam günlüğü — DEPLOY EDİLDİ 19:5x (owner "şimdi yap" dedi; panel `build-2026-10-13-001` %100, servis katı elle 1)

- **Canlıya çıkanlar (functions deploy EDİLMEDİ, gerekmiyordu):** kardiyo fotoğrafı biçim düzeltmesi (`242a180`) · "Bu haftayı
  tekrarla" ipucu · **çift kayıt koruması** (owner onayı): `book()` artık `attended` ve `no_show` satırını da görüyor →
  "geçmiş derse ekle" aynı üyeyi aynı derse ikinci kez yazamaz (`already_booked`); iptal edilmiş satır geri dönüşe engel değil.
  Emülatör testi var. **Hiçbiri tarayıcıda/cihazda denenmedi.** Gece zamanlayıcısı iptal edildi; aşağıdaki "zamanlandı" satırı ESKİ.
- **"Gelmedi satırını üye görür" (owner, 19:45):** GÖRMEZ — üye uygulaması geçmiş listesini hiç göstermiyor (owner kuralı
  2026-09-15, `loadPortalReservations` `past: []`); `reservation.corrected` için bildirim de yok. Satır yalnızca panelde.
  Panelden de kalkması isteniyorsa yeni olay türü gerekir (`reservation.voided`) — owner'a soruldu, cevap bekleniyor.
- **Yerelde, push EDİLMEDİ:** yalnızca bu günlük commit'i (docs push'u yeni rollout başlatır ve servis katını sıfırlar).


- **Kardiyo fotoğrafı düzeltmesi (`242a180`) hâlâ YEREL.** Owner 18:5x'te "gece yap" dedi → push + rollout doğrulama +
  `minScale=1` bu oturumda 23:47'ye zamanlandı (oturum-içi zamanlayıcı; terminal kapanırsa ÇALIŞMAZ). Bu satırın altında
  "deploy edildi" notu yoksa deploy YAPILMAMIŞTIR: `git log origin/main..main` boş değilse owner'a sor, push et, Cloud Run
  trafiğini doğrula, servis katını elle 1 yap. Bekleyen yerel commit'ler: `add4f99`, `4adb448`, `cac8d67`, `242a180`,
  `4729719` ve bu günlük.
- **Android 1.8.0:** üretimde %20 (1.7.4 %100). İnceleme bitti mi — Play Console'dan owner bakacak; %100 onun kararı.
- **Burçin Göknil Kaya "kapıda kaldı" (18:46):** paket DEĞİL — aktif paketi var (2 hak, bitiş 15.10). Ret sebebi
  `no_class_now`: bugüne rezervasyonu yoktu. Owner'a söylendi (rezervasyon yap ya da "Turnike Giriş"). Veri değişmedi
  (`tani-burcin-goknil-kaya-kapi-2026-10-13.ts`).
- **"Bu haftayı tekrarla → Oluştur'a basamıyoruz" (19:06):** arıza değil — Oluştur, Önizle'den SONRA açılıyor ve ekranda bunu
  söyleyen bir şey yoktu. Ölçüldü: kaynak hafta 12–18 Ekim'de 32 seans, hedef iki hafta boş. Diyaloğa tek satır ipucu eklendi,
  plan yokken Önizle birincil düğme (YEREL, gece deploy'uyla gider; tarayıcıda bakılmadı).
- **Burçin Göknil Kaya, yanlış derse eklenmişti (CANLI VERİ, 19:41–19:50, owner talimatı):** owner bugünkü 19:00 yerine
  6 Ekim 19:00'a "geçmiş derse ekle" ile yazmış (üye o derse zaten katılmıştı → aynı seansta İKİ satır, 1 hak düştü, o seansın
  kapasitesi 8→9). Sonuçlanmış rezervasyonu "hiç olmadı" sayan işlem alanda YOK; owner'a soruldu, **mevcut aracı seçti**
  (yeni olay türü değil). `fix-burcin-goknil-kaya-yanlis-ders-2026-10-13.ts`: yanlış satır → `no_show` (düzeltme, sebepli),
  +1 hak, 13 Ekim 19:00'a Katıldı (seans 7 dolu + 1 tutulan = doluydu → kapasite 8→9, owner'ın niyet ettiği artış),
  6 Ekim kapasitesi 9→8. **Son durum: kalan 1 hak, paket 15.10'da bitiyor.**
  - **Bilinen bedel:** 6 Ekim'de açıklamalı bir "Gelmedi" satırı kalıyor ve üyenin gelmedi sayısına 1 yazıyor (owner kabul etti).
  - **BENİM HATAM:** betiğin "iade verildi mi" kontrolü `correlationId`'ye bakıyordu (her işlemde yeniden üretilir, hiç
    eşleşmez) → ikinci çalıştırmada +1 TEKRAR yazıldı. Fark edildi, fazla 1 hak `revoked` ile geri alındı; defterde iki
    +1 ve bir −1 duruyor (`restored` 5, `revoked` 1). **Ders: betikte "zaten yapıldı" izi `actor.id`'dir, correlationId değil.**
  - **AÇIK (kod, owner kararı bekliyor):** `bookPastAttended` aynı üyeyi aynı seansa ikinci kez yazabiliyor — çift kayıt
    koruması yalnızca `booked` durumundaki satıra bakıyor, sonuçlanmış olana değil. Bu olay tam olarak oradan geçti.
- **"Yeni sürüm çıktı" bildirimi:** gönderilmedi; iki mağazada da herkese açılınca ve owner "gönder" deyince.

### 13 Ekim öğleden sonra — 1.8.0'ın ilk günü: ilk kardiyo fotoğrafı OKUNAMADI (düzeltme YEREL, deploy bekliyor)

iOS 1.8.0 App Store'da (owner çıkardı). Android: `android:tracks` üretimde 1.8.0'ı %20'de gösteriyor — bu API Google
incelemesinin bitip bitmediğini SÖYLEMEZ; Play Console'dan bakılır. Canlı kullanım (ölçüldü, 15:45): `/api/member/energy`
27 GET + 4 POST, hepsi 200 → kimlik doğrulamalı uç çalışıyor.

**Arıza:** 14:42'de tek fotoğraf denemesi `[cardio-photo] model call failed 400`. İstek biçimi ve model kimliği aynı anahtarla
yerelde denendi — ikisi de sağlam (200). Kalan en olası sebep: uygulama her yüklemeyi `image/jpeg` diye etiketliyor, galeriden
seçilen resim kendi biçimini koruyor (ekran görüntüsü = PNG) ve model etiket/bayt uyuşmazlığını 400 ile reddediyor.
**BU BİR ÇIKARIM — o fotoğrafın biçimi kayıtta yok.** Düzeltme: sunucu biçimi baytlardan okuyor (`sniffCardioPhotoMedia`),
etikete bakmıyor; HEIC gibi desteklenmeyen biçimde üyeye "galeriden seçme, doğrudan çek" diyor. Hata logu artık sağlayıcının
cümlesini de yazıyor — bir sonraki 400'de sebep tahmin edilmeyecek. Uygulama sürümü GEREKMEZ.
**Deneme (deploy sonrası):** galeriden bir ekran görüntüsü (PNG) seç → okunmalı ya da "okuyamadık" demeli, "şu an okunamadı" DEĞİL.

### 13 Ekim günlüğü (owner: "günlüğe yaz")

- **Kalori takibi 1. adım yazıldı ve gönderildi** — ayrıntı hemen aşağıda. Sunucu canlıda; mobil 1.8.0 (build 18):
  iOS TestFlight'ta (owner çıkaracak, "What's New" metni owner'a verildi), Android üretim incelemesinde %20 kademeli.
- **Owner'dan beklenen:** TestFlight'ta beş adımlık deneme (sihirbaz → adım → kardiyo fotoğrafı → 640 kg reddi → 21:30 bildirimi);
  sorun yoksa Android'i %100'e çıkarmak. Çıkış turnikesi kablosu hâlâ onda (9 ve 12 Ekim notları).
- **Bekleyen kararlar:** beslenme planı notunun metni ([[OR-123]]) · antrenman videoları (kırp+sustur mu, stüdyoda çekim mi —
  owner'a iki seçenek sunuldu, Işıl'dan beğenilmeyen hareketlerin listesi istendi, cevap gelmedi).
- **Gamze Pilatin Kozluk (canlı veri, owner talimatı):** Fitness 3 Aylık, 06.10'da dolmuştu → bitiş **27.10.2026**, aktif
  (`fix-gamze-pilatin-uzatma-2026-10-13.ts`, `amendEntitlement`). Süreli paket, kredi yok; para ve başlangıç değişmedi.
- **Yerelde bekleyen:** yalnızca bu günlük commit'i (kod değil).

### 13 Ekim gecesi — KALORİ TAKİBİ (yeni milestone, owner onaylı · [[OR-123]]) — durum aşağıda, HİÇBİR CİHAZDA ÇALIŞTIRILMADI

**Ne:** üye uygulamasında "bugün kaç kalori yaktın". Sihirbaz → Bugün'de halka kartı → gün detayı → geçmiş. Dört kalem:
dinlenme (bazal) + adım (elle) + işaretlenen program günü + kardiyo (alet ekranı fotoğrafı ya da elle).
Taslak ekranlar: https://claude.ai/artifact/KEbb4HFiu2yVurk9u9nk55 (owner'a özel; owner onayladı).

**Canlı / mağaza (ÖLÇÜLDÜ, 13 Ekim ~02:00):** panel `build-2026-10-12-002` (UTC adı) %100 · servis katı elle 1 · functions
(`energyDailySummary` oluşturuldu) · `firestore.rules` yayında · `/api/member/energy` belirteçsiz 401 dönüyor.
**Mobil 1.8.0 (build 18):** iOS → TestFlight'a yüklendi (owner çıkaracak; "What's New" TR+EN dolu olmalı). Android → ÜRETİM
incelemesine gönderildi, **%20 kademeli** (`eas.json` → `submit.staged`). Owner "direkt onaya gönder" demişti; uygulama hiçbir
cihazda çalıştırılmadığı için %100 yerine %20 seçildi — benim kararım, owner'a söylendi. %100'e çıkarmak: Play Console →
Üretim → "Kullanıma sunmayı artır", ya da `submit.production` profiliyle yeniden gönder.
Canlı veriye karşı salt okunur okuma denendi: gerçek program günleri "Program A · 1. Gün ~45 dk" olarak geliyor.
Kimlik doğrulamalı uç (`energyState`/`energyAction`) canlıda HİÇ çağrılmadı — özel jeton imzalanamadı (signBlob izni yok).

**Nerede:**
- `packages/core/src/modules/energy/` — YENİ modül. README'yi oku: dokuz değişmez. Olaylar `energy_tracking.*` / `energy_day.*`.
- `apps/web/src/server/energy.ts` + `/api/member/energy` — tek GET (durum), tek POST (eylem; her eylem taze durumu döner).
- `apps/web/src/server/ai/cardio-photo.ts` — alet ekranını okuyan model çağrısı (`claude-sonnet-5-5`).
- `apps/mobile/app/energy/{start,index,history}.tsx`, `src/components/energy.tsx` (halka, sayaç, çubuklar).
- `apps/functions/src/scheduled/energy-summary.ts` — 21:30 taraması → `energy_day.summary_due` → mevcut bildirim hattı
  (`kalori_gun_ozeti`, `UYEYE_IZINLI`'ye eklendi; yalnızca in_app + push).
- `firestore.rules` — `energyProfiles`, `energyDays` serverOnly (resepsiyon dahil hiçbir istemci okuyamaz).

**Doğrulanan:** `pnpm check` yeşil (1676 test) · emülatöre karşı 4 senaryo (`apps/functions/test/integration/energy.test.ts`:
gün kurma, üyeler arası sızıntı yok, olaylarda sayı yok, kapatınca silme) · mobil `tsc` temiz · Metro paketi derleniyor.

**DOĞRULANMAYAN — bunları ilk iş dene:**
1. **Uygulama hiçbir telefonda/simülatörde ÇALIŞTIRILMADI** (bu makinede Xcode yok). Halka animasyonu, sayaç, klavye
   davranışı, kamera akışı yalnızca derlendi. 1.7.2'nin açılış çökmesi tam böyle çıkmıştı. Hasar sınırı: yeni bileşenler
   yalnızca takibi BAŞLATAN üyede çiziliyor; başlatmayan üyede ana sayfaya eklenen tek şey bir `useFetch` ve boş dönen kart.
2. **Fotoğraf okuma canlıda hiç çağrılmadı.** Model kimliği ve `output_config` biçimi `measurement-pdf.ts`'ten uyarlandı;
   ilk gerçek fotoğrafta `[cardio-photo] model call failed <status>` logu çıkarsa sebep büyük ihtimalle model kimliği.
   Başarısızlıkta üye "okuyamadık, elle gir" görür — veri bozulmaz.
3. **21:30 bildirimi hiç ateşlenmedi.** İlk akşam: functions logunda `energy summaries emitted`, üyenin kutusunda "Günün özeti".
4. Boy alanı için ölçümden ön-doldurma tahmini anahtarlara bakıyor (`circumferences.heightCm|boy`); büyük ihtimalle hep boş gelir.

**Bilinen eksik:** mobilde `expo lint` çalışmıyor (yapılandırma `src/` ve `app/`i yok sayıyor — bu işten önce de böyleydi) ·
`.expo/types/router.d.ts` elle yamalandı (üretilen dosya, git'te değil; `expo start` yeniden üretir).

**Sıradaki (2. adım, BAŞLANMADI):** hedef kalori/protein + admin'in üyeye atadığı beslenme planı. Not metni owner'a sorulacak ([[OR-123]]).

### 12 Ekim günlüğü (owner: "günlüğe yaz")

Canlı (ÖLÇÜLDÜ, 13:20): panel **`build-2026-10-12-001`** · %100 trafik · servis katı **1** (rollout üçüncü kez 0'a çekti, elle
düzeltildi — **her deploy'dan sonra bak**; kalıcı çözüm aranmadı). Functions aynı saatte deploy edildi. `pnpm check` yeşil,
**1608 birim test**. Stüdyo açıkken çıktı; owner "şimdi yap" dedi. **Yerelde bekleyen yalnızca günlük commit'leri** (kod değil).

Son üç günde canlıya çıkanlar, hepsi aşağıda ayrıntılı:
- 11 Eki — süresi dolmuş paket "Aktif" rozeti giymiyor · İlkim İrem Genç hibrit süresi (canlı veri).
- 11 Eki akşam — eğitmenin Rezervasyon sekmesi açılıyor (3 Ağustos'tan beri açılmıyordu).
- 12 Eki — [[OR-122]]: iptal edilen satış satıldığı günden düşer; 60 eski iptal taşındı (canlı veri).

**Kimsenin denemediği (tarayıcı/telefon):** "Süresi doldu" rozeti · eğitmen hesabıyla Rezervasyon sekmesi ve içindeki düğmeler ·
OR-122'nin canlıda ilk gerçek satış iptali · 8 Ekim'in ekranları (PIN diyaloğu, kırmızı ret kartı, 375 px).

**Açık:** çıkış turnikesi kablosu (9 Ekim, owner sıkacak → sonra `turnstile.reopened` `direction: out` sayısına bak) ·
`projections:verify` iki eski fark (16 Eylül 4.000 ₺, 18 Eylül 1.200 ₺ `salesKurus` fazla — sebebi araştırılmadı) ·
geriye dönük kurulmuş satışta pano satışı yazıldığı güne sayıyor (OR-122 "bilinen sınır").

### 12 Ekim — pano "bugün −2.500 ₺": iptal edilen satış artık SATILDIĞI günden düşüyor ([[OR-122]]) — CANLIDA 13:20 (panel `build-2026-10-12-001` %100, functions deploy edildi, servis katı elle 1)

**Owner:** *"neden −2500 diyor"* → Hava Kolu'nun 16 Eylül'de satılıp hiç ödenmemiş paketi bu sabah iptal edilmiş; pano
iptali iptal gününe yazıyordu. Karar soruldu: **satıldığı günden düşsün.** Kasa/tahsilat zaten etkilenmemişti.

- **Kod:** `sale.cancelled.soldAt` (eklemeli alan, golden fixture, Doc 04) · projektörde `backdated`
  (OR-120 ile aynı yol) · `loadSaleSoldAt` + rebuild/verify. `pnpm check` yeşil, **1608 test**.
  **İKİ deploy gerekir:** web (iptal aksiyonu alanı yazar) VE functions (canlı projektör alanı okur). Yalnızca biri çıkarsa
  yeni iptaller eski davranışla iptal gününe yazılır — veri bozulmaz, betik yeniden çalıştırılınca düzelir.
- **Canlı veri (UYGULANDI):** `fix-pano-eski-satis-iptalleri-2026-10-12.ts --apply` — 60 eski iptal tabloya girdi, 21 günün
  satış rakamı taşındı (toplam sıfır; hiçbir gün eksiye düşmedi). Bugün 0 ₺, 16 Eylül 135.350 ₺.
  `projections:verify`: yalnızca bilinen iki eski fark (16 ve 18 Eylül) kaldı — yeni fark yok.
- **Deploy'dan ÖNCE bir satış iptal edilirse** pano yine eksi gösterir: betiği tekrar çalıştır (idempotent, alanı olmayanları alır).
- **Deneme (deploy sonrası):** dün ya da daha önce satılmış ödenmemiş bir test satışını iptal et → panoda "bugün satış" değişmez,
  satışın yapıldığı günün rakamı o kadar azalır. Aynı gün satılıp iptal edilen satış: o günün rakamı satış öncesine döner.

### 11 Ekim akşamı — eğitmenin Rezervasyon sekmesi 3 Ağustos'tan beri AÇILMIYORDU (CANLIDA 20:25, `build-2026-10-11-002`, servis katı elle 1)

**Owner:** Reyhan Hoca'nın telefonu, 19:36, Rezervasyon sekmesi: "Bir şeyler ters gitti · Hata kodu 286324162".
Log: `ForbiddenError: Insufficient role` — `/reservations` sayfası `getStudioSettingsAction()` çağırıyordu ve o okuma
yalnızca owner/resepsiyon/platform_admin'e açık. Sayfa eğitmene 3 Ağustos'ta (`d65270d`) verildi; ayar okuması 23 Temmuz'dan
beri oradaydı → **eğitmen için o sekme hiç açılmadı.** Fark edilmedi çünkü hocalar nadiren basıyor (30 günde 4 günde 500).
Düzeltme: sayfa artık yalnızca ihtiyacı olan tek bayrağı okuyor (`loadShowCancelledDefault(ctx)`,
`reservation-calendar-query.ts`); ayar aksiyonunun rolü GENİŞLETİLMEDİ (indirim tavanı ve şirket kaydı taşıyor).
`pnpm check` yeşil. **Eğitmen hesabıyla tarayıcıda denenmedi** — sayfa açıldıktan sonra içindeki bir düğmenin eğitmene kapalı
başka bir aksiyona basıp basmadığı bilinmiyor.
**Deneme (deploy sonrası):** eğitmen hesabıyla telefonda Rezervasyon sekmesi → takvim açılır; bir derse dokun → katılımcılar görünür.

### 11 Ekim günlüğü (owner: "günlüğe yaz")

Canlı (ÖLÇÜLDÜ, 14:40): panel **`build-2026-10-11-001`** · %100 trafik · servis katı **1** (rollout YİNE 0'a çekmişti, elle
düzeltildi — her deploy'dan sonra bak). Owner "şimdi yap" dedi; stüdyo açıkken çıktı. Functions deploy EDİLMEDİ — bekleyen
commit'lerde çalışan functions kodunu değiştiren bir şey yoktu (`voidReceivedAt` tablosunu yalnızca rebuild/verify araçları okur).
8 Ekim'den bekleyen üç commit de bu push'la gitti; **yerelde bekleyen yalnızca bu günlük commit'i.**

- İlkim İrem Genç düzeltmesi uygulandı ve üye aynı gün 14:31'de rezervasyon yaptı (pilates: 1 tutulan, 3 serbest).
- "Aktif" rozeti düzeltmesi canlıda; **tarayıcıda denenmedi.**
- **Açık:** çıkış turnikesi kablosu (aşağıda, 9 Ekim) — owner sıkacak; sonra `turnstile.reopened` `direction: out` sayısına bak,
  sıfıra indiyse sebep buydu. 8 Ekim'in açıkları (ekranların tarayıcı denemesi, 16/18 Eylül `salesKurus` farkı) aynen duruyor.
- Bilinen ama dokunulmayan: `member.stats.activeEntitlementCount` hiçbir yerde güncellenmiyor (kalıcı 0); ekranlar canlı sayıyor.

### 11 Ekim — İlkim İrem Genç: Hibrit 2 Aylık 30 gün kesilmişti (DÜZELTİLDİ, canlı veri) + "Aktif" rozeti (CANLIDA)

**Owner:** *"hibrit 2 aylık verilmiş ama 1 ay süre eklenmiş."* Demet 31.08'de satılırken iki bileşen de 30 günlük
kesilmiş (ürün o gün 30 gün veriyordu; 17 Eylül'den beri 60, başka alan yok). 08.10 taraması kapatmış, 4 pilates dersi yanmış.
`fix-ilkim-irem-genc-hibrit-sure-2026-10-11.ts --apply` (owner onayı): pilates +4 ders (correction) → iki bileşenin bitişi
**07.11.2026** → ikisi de aktif. Şimdi: **pilates 4 ders, fitness 8/16 giriş.** Fitness 16 satıldığı gibi bırakıldı (katalog
bugün 14 — owner kararı). Para dokunulmadı (10.000 ₺ nakit, bakiye 0). Açık/ileri rezervasyon yoktu.

**Rozet hatası (`members/subscriptions.tsx`):** kart durumu "iptal değilse aktif" diye hesaplanıyordu → süresi dolmuş HER
paket (tek ya da demet) "Pasif paketler" altında **Aktif** rozetiyle görünüyordu. Artık: dondurulmuş → bir parçası aktifse
aktif → hepsi iptalse iptal → değilse **Süresi doldu**. Yalnızca gösterim; veri ve kurallar hep doğruydu. Aynı commit'te 9 Ekim tanı betiklerinin typecheck/lint hataları düzeltildi (`539cefb`
`pnpm check` çalıştırılmadan girmişti — kapı kırmızıydı, fark edilmedi).

**Deneme (deploy sonrası):** süresi dolmuş paketi olan bir üyede "Pasif paketleri göster" → rozet "Süresi doldu", "gün" yazısı yok.
İlkim İrem Genç'te kart "Aktif", 08.09 – 07.11, Pilates 4/8, Fitness 8/16.

### 12 Ekim akşamı — çıkış kolu: Işıl "yine çalışmıyor" (ÖLÇÜLDÜ 20:13, hâlâ donanım, hâlâ AÇIK)

Kart 09:49'dan beri açık (`POWERON`), darbe sayacı **135**, sunucunun aynı aralıkta saydığı kol açma **136** → firmware her
geçişte darbeyi veriyor. Bugün çıkış: 52 turnike çıkışı · **4 tekrar okutma** (11:19, 14:11, 14:27, 19:34) · resepsiyon çıkış
kapısını 3 kez elle açtı → kabaca 7/55 (9 Ekim'de 9/61, 10 Ekim'de 1/13). Girişte 69 geçiş, 2 tekrar (ikisi de 3 sn — çift okutma
olabilir). **Kesik değil, ARALIKLI ve yalnızca çıkış kanalında.** Owner'ın kabloyu sıkıp sıkmadığı bu oturumda doğrulanmadı.
Sıradaki ayırıcı deneme değişmedi: iki rölenin turnike tarafındaki kablolarını yer değiştir.

### 9 Ekim akşamı — ÇIKIŞ kolu dönmüyor: yazılım DEĞİL, çıkış rölesinin ötesi (AÇIK, sahada bakılacak)

**Owner:** *"turnike güle güle yapıyor, kol dönmüyor… giriş yapılabiliyor, çıkış yapılamıyor."*
ÖLÇÜLDÜ (`tools/migration/tani-turnike-cikis-2026-10-09.ts`, salt okunur, 19:25):

- Kart 18:57'de elektrikten yeniden başlamış (`POWERON`, 28 dk). O andan beri **13 darbe** — sunucunun aynı aralıkta
  kabul ettiği geçiş + yeniden açma sayısı da **tam 13** (7'si çıkış yönü). Yani firmware her çıkışta pin 4'ü tetikliyor.
- Çıkışta "kol dönmedi, tekrar okuttu" (`turnstile.reopened`, `direction: out`): 30 Eyl–1 Eki **0** → 2 Eki 3 → 5 Eki 4 →
  6 Eki 5 → **9 Eki 8** (46 çıkışta; ilki 15:37, 18:55'ten sonra neredeyse her çıkışta). Aynı on günde girişte toplam 2.
- Giriş bugün 58 geçiş, 0 tekrar → ESP, besleme, turnike kartı ve bobin en az bir yönde sağlam. Yeniden başlatma düzeltmedi.
- 8 Ekim deploy'u çıkış yolunu değiştirmedi; çıkışlar yazılıyor, ret yok.

**Sonuç:** arıza GPIO 4'ün ötesinde ve yalnızca çıkış kanalında — K2 rölesi, K2 → turnike kartı çıkış girişi kablosu
(owner, 9 Ekim: 22 Eylül'de sıcak silikonla sabitlenen kablo BUYDU — aynı temas ikinci kez gevşiyor; silikon yetmedi, uç yeniden soyulup klemense sıkılmalı ya da kablo değişmeli) ya da kartın o girişi. **Ayırma denemesi:** panelden Çıkış'ı aç →
K2'de ışık + klik var mı? Yoksa röle kanalı; varsa kablo/klemens. Kesin ayrım: iki rölenin turnike tarafındaki kablolarını
yer değiştir — arıza girişe geçerse röle/kablo, çıkışta kalırsa turnike kartı.

### 8 Ekim günlüğü (owner: "günlüğe yaz")

Canlı (ÖLÇÜLDÜ, 13:30): panel **`build-2026-10-08-001`** · %100 trafik · servis katı **1** (rollout 0'a çekmişti, elle
düzeltildi — her deploy'dan sonra bak). Functions aynı saatte deploy edildi. `pnpm check` yeşil, **1599 birim test**.
Stüdyo AÇIKKEN deploy edildi; owner "şimdi" dedi.

**Bugün çıkan beş iş** (ayrıntıları aşağıda, 8 Ekim başlıklarında):
1. **Burçin Göknil Kaya** — paket 15.09 → 15.10, aktif, yanan 3 ders geri verildi. [[OR-52]] daraltıldı: süresi dolmuş
   kredili paket yalnızca içi boşken canlanmayı reddeder.
2. **Kasa ekranı** — bugün açık, önceki günler ve hafta/ay/yıl rapor PIN'iyle ([[OR-117]] genişledi). "Giren" artık
   içinde bulunulan dönemin toplamı.
3. **İptal edilen ödeme alındığı günden düşer** ([[OR-120]]) — panoda ve kasada. Merkez Kasa −12.000 → 0 düzeltildi.
   Eski 49 iptalin günü `settings/projection.voidReceivedAt` tablosundan okunuyor; pano bugün +12.000 ₺.
4. **Ders paketi turnikeyi tek başına açmaz** ([[OR-121]]) — pilates/PT üyesi yalnızca dersine ≤1 saat kala girer.
5. **Kapıda kalan üye için anlık kırmızı kart** — owner ve resepsiyon ekranında, kendiliğinden kapanmaz.

**Yarım / bekleyen:**
- **İki commit PUSH EDİLMEDİ** (`18886c5` doküman, `9acb17f` projektörün tablo parametresi + araçlar). Canlıyı
  etkilemiyorlar; tek başına push yeni rollout tetikler — bir sonraki kod değişikliğiyle birlikte gönder.
- **Bugünkü hiçbir ekran tarayıcıda denenmedi** (PIN diyaloğu, kırmızı kart, 375 px). İlk kullanım Işıl'ın masasında.
- **Işıl'a söylendi mi, bilinmiyor:** paneli yenilemesi; rezervasyonsuz gelen pilates üyesinin artık kapıda duracağı;
  Kasa'da geçmişin PIN istediği. Owner'a söylendi, masaya iletildiği teyit edilmedi.
- **Okuma modeli rebuild istiyor (gece):** `GCLOUD_PROJECT=studio-yonetim-prod pnpm projections:verify retro` iki ESKİ
  fark gösteriyor — 16 Eylül ve 18 Eylül `salesKurus` 4.000 ₺ ve 1.200 ₺ fazla. Owner'a soruldu, cevap gelmedi.
- **Üyenin telefonundaki ret cümlesi** dersi olmayan ama paketi sağlam üye için yanıltıcı ("paket hakkınız
  görünmüyor"). Yeni hata kodu = mobil sürüm + kapı ekranı firmware'i; bilerek yapılmadı.
- **İade (`refund`)** hâlâ ödemenin kasasına yazıyor, oturum kapalı olsa da. Dokunulmadı.

### 7 Ekim ve öncesi

**Kod tarafında YARIM İŞ VAR** (7 Ekim, çalışma süresi/mola — aşağıdaki 7 Ekim bölümü): gece kapanış fonksiyonu
bağlanmadı, mola ekranına 375 px'te hiç bakılmadı, yönetici canlı durum/rapor/imza ekranları yok. Canlı (ÖLÇÜLDÜ):
panel **`build-2026-10-07-001`** · %100 trafik · 7 Ekim 13:52; servis katı **1**. Cloud Function **`paytrcallback-00036-kup`** (5 Ekim, PAYTR emniyeti burada). Canlı numarayı bu
belgeden değil **Cloud Run'dan** oku — her push onu ilerletiyor; komutlar aşağıdaki kat bölümünde.
`pnpm check` yeşil, **1560 birim test**; entegrasyon takımı **8 dosya / 48 test**.

**Son üç günde çıkanlar (hepsi canlıda):**
- **Engele rağmen rezervasyon** ([[OR-118]]) — uyarı çıkar, sebep zorunlu, karar masada. 4 Ekim'de owner'ın
  *"adminin dediğini her türlü yap, logla sadece"* talimatıyla **genişletildi**: kontenjan, kategori duvarı, hizmet
  kapsamı ve paketin durumu (iptal/dondurulmuş dahil) da aşılabiliyor. Aşılmayan ikisi: aynı kişiyi aynı derse iki
  kez yazmak, ve geçmiş ders (kendi kapısı var — backdating).
- **Üçüncü rezervasyon kapısı bağlandı** — üye kartı. İki kapıyı bağlamış, owner'ın kullandığını bağlamamıştım;
  *"yine olmadı"*nın sebebi buydu.
- **Merve Parladı tahsilatı** — kapanmış linke gelen ödeme kayda geçirildi; satış `settled`, 14.000/14.000 ₺.
- **PAYTR emniyeti** — kapanmış intent'e düşen doğrulanmış ödeme artık işaretlenir, olay yazar ve **loga hata
  basar**. Ödenmiş intent'e gelen tekrar bildirimleri sessiz (PAYTR 720× dener); alarm bir kez çalar.
  Cloud Function **5 Ekim'de deploy edildi** (`paytrcallback-00036-kup`) — `main`'e push bunu canlıya almıyor.
- **Esra Tepe düzeltmesi** (6 Ekim) — 24 Ders iptal, 8 Ders kaldı: satış `settled` 4.200/4.200 ₺ (ciro 31.08),
  kredi KALAN 5 (= 8 − kullanılan 3), paket adı 8 Ders'e çekildi, süre ve rezervasyonlar dokunulmadı.
  Ayrıntı ve iki bilerek-dokunulmayan alan aşağıdaki 6 Ekim bölümünde.

**Owner'da bekleyenler:**
1. **Hale Ertürk denemesi YAPILMADI** — panelde yenile → üye kartı → rezervasyon. Ölçüm, o dersin istisnayla
   **kabul** edildiğini gösteriyor; eksik olan sadece owner'ın ekranda görmesi.
2. **Paketsiz üyeye istisna** — owner 6 Ekim'de "evet" dedi, AMA bu bir bayrak değil: rezervasyon her zaman bir
   pakete bağlı (`entitlementId` zorunlu, `repo.book` paket yoksa atıyor) ve iptal/yoklama/kredi iadesi/I-17 o
   bağın üstünde duruyor. Ayrı planlanıp getirilecek. (`already_booked` + geçmiş ders 6 Ekim gecesi ÇIKTI.)
3. **GitHub itirazı** — `#4804152` (29 Eylül 11:04) ve `#4799172` açık. **6 Ekim'de 7. gün doldu**; hatırlatma
   metni owner'a verildi, **yapıştırması bekleniyor**. Talebi KAPATMA, **üçüncü talep AÇMA**. Ölçülen kanıt:
   son koşuda (`37188314723`, 4 Ekim 08:15) üç iş de **2 saniyede, adım yürütmeden** reddedildi — kod hatası
   değil, kısıt sürüyor. Aynı commit'in App Hosting rollout'u **başarılı**: deploy çalışıyor.
4. **TestFlight 1.8.0** — döngü modu denenecek. Özellikle: "kapat ve verilerimi sil" sonrası ana sayfadaki satırın
   TAMAMEN kaybolması ve panelde hiç iz olmaması.
5. **`feat/cycle-mode` main'e karışmadı** — owner denedikten sonra birleştirme kararı.
6. **Yedekler makineden çıkarılacak** — 16 paket doğrulandı (13 MB + 65 MB).
7. **Rapor PIN'i hâlâ açılış değerinde** (*"bi ara değiştiririm"*). Kilit ekranı ve ayarlar kartı bunu uyarıyor.
8. **Bug report taslağı** — bir tane kuyrukta (kat ölçümünde yanlış alete bakıp emin bir yanlış sonucu dokümana
   yazmam). Gönderilmedi; owner `/feedback` ile görür/siler. Rahatsız ediyorsa bir daha taslak oluşturulmayacak.

**7 Ekim'de üç push yapıldı**, ve **üçüncüsünün build'i ÇÖKTÜ** (`build-2026-10-07-003`, FAILED) — ayrıntı aşağıdaki
7 Ekim bölümünde. Canlıda `build-2026-10-07-002` duruyor: Faz 4'ün çekirdeği (plan reddi, mola düğmesi) **canlıda**,
panelin mola alanı **değil**. Düzeltme yapıldı ve `next build` ile yerelde doğrulandı.

**Yerelde bekleyen push YOK (6 Ekim durumu).** 6 Ekim gecesi owner'ın onayıyla ("push ve deploy et") dört commit birlikte
gönderildi: 5 Ekim durum bloğu, Esra'nın para/kredi düzeltmesi, Esra'nın etiket düzeltmesi ve bu girdi.
**Deploy:** `main`'e push App Hosting rollout'unu kendiliğinden başlatıyor; doğrulaması Cloud Run trafik
dağılımından yapıldı (OR-17). Bu commit'lerin hiçbiri web/functions kodu değiştirmiyor — doküman ve düzeltme
betikleri; yani rollout davranışsal bir değişiklik taşımıyor. Cloud Functions ayrı deploy ediliyor ve PAYTR
emniyeti 5 Ekim'de çıktı; firestore kuralları bu turda değişmedi.

**İzleme maddeleri (arıza değil, henüz):**
- `health.test.ts` → `projection_lag` bir turda kaldı, sonraki üç turda geçti. Yeniden üretilemedi,
  düzeltilmedi. Bir daha kalırsa o turun logunu SAKLA.
- ✅ **`SellInput.soldAt` 6 Ekim gecesi EKLENDİ** — dört vakadan sonra (Burcu · Melisa · Duygu · Esra). Opsiyonel:
  verilmezse saat. Bundan sonraki geriye dönük düzeltmeler satışın gerçek tarihini de yazabilir.
- **Break-glass terminal bir intent'i settle EDEMİYOR** (5 Ekim'de ölçüldü): o da `completePaidIntent`i çağırıyor
  ve aynı "intent zaten terminal" dalına takılıyor. Merve tarihli betikle düzeltildi; bir dahaki vakada da yol bu.
  Gerçek çözüm break-glass'ın bu dalı bilinçli olarak aşması.
- **`collect` ödemeyi `tx.set` ile yazıyor, `create` değil** (5 Ekim'de ölçüldü) ve `decideReceivePayment` mevcut
  ödemeyi hiç görmüyor — yani **aynı ödeme kimliği ikinci kez yazılabilir**. Mükerrer tahsilat koruması
  kimlik seçiminin disiplinine bağlı (callback deterministik kimlik üretiyor, betikler de aynısını kullanmalı).
  PAYTR emniyeti bu yüzden intent'i `manual_review`a taşımıyor.
- Turnike: uyku düzeltmesinden (25 Eylül) beri şikâyet yok. WiFi hâlâ zayıf (−71…−80 dBm).

### Eylül ortasından kalan, o tarihten beri DOĞRULANMAMIŞ maddeler

0. **Turnike firmware v1.5 sahada (15 Eylül 09:33, etiket `turnike-v1.5`, sunucu `build-2026-09-15-001`).** Denendi ✅: giriş/çıkış,
   karşılamadan 3 sn sonra QR geri geliyor, çıkıştan <45 sn sonra girişte ekranda "Az Önce Geçtiniz". Kutuda WiFi -73/-76 dBm (masada -68) — zayıf.
   Kalan yerinde denemeler: panelden "Yeniden başlat", F01 geçiş süresi, arka arkaya iki kişi.
   **Bobin ısınması (owner, 15 Eylül):** kolun olduğu yerdeki solenoid sıcak; elektrik kesilince kol düşüyor → turnike kolu akımla kilitli
   tutuyor, bobin sürekli enerjide. Bizim darbe sayacı geçiş sayısıyla birebir (4,5 dk'da 3) — ısı turnikenin kendi devresinden. Isı arttıkça
   "kol dönmedi" artıyorsa sebep büyük ihtimalle zayıflayan bobin. Owner gözlüyor; bobin ve adaptör etiket voltajı istendi.
1. **Owner denemesi yapılmadı** — "deneme sonra yaparız" (14 Eylül 00:45). Aşağıdaki "Deneme adımı"
   dört maddeyi sırayla yürüt; dock konumu da bu denemeye dahil (tarayıcıda hiç bakılmadı, ölçü ekran
   görüntüsünden hesaplandı).
2. **İlk gece kapanışı ✅ 14 Eylül 23:00 çalıştı** (HTTP 200): `retro` ve `demo` için `closed: 0, skipped: 0` —
   o gün hiç personel turnikeden geçmediği için doğru sonuç. İlk gerçek kapanış, eğitmenler turnikeyi kullanmaya
   başladığı gece; o sabah `/mesai`da dünkü satırların son geçiş saatine kapandığına bak.

## 📣 15 Eylül öğleden sonra — reklam dönemi, AI fiyat metni, sayı kutuları

**Canlıya çıkanlar** — panel `build-2026-09-15-002` (✅ trafik %100), `whatsappWebhook` ✅, Firestore kuralları ✅; mağaza
linkleri `853d273` → `build-2026-09-15-003` (rollout izleniyor):
- **Reklam dönemi ([[OR-80]])** `61cfd62`: `ad_period.started`, `/adPeriods` (server-only, kurallar yayında). Huni yalnızca
  dönemin adayları; Sohbetler/WP Hattı üç ayraç; webhook yeni sohbete `firstAt` yazıyor. İlk dönem **açıldı**:
  `adp_2026_09_15` "15 Eylül reklamı" (script `tools/migration/start-ad-period-2026-09-15.ts`, aktör migration).
  15 Eylül 00:00'dan beri **0 aday / 0 sohbet** — reklam yayında olmasına rağmen.
- **AI metni ([[OR-81]])**: `settings/ai` kampanya/SSS/örnekler güncellendi (10:58Z ve 13:48Z; `settings/ai` olay yazmıyor —
  önceki hâl yalnızca oturumun geçici klasöründe yedeklendi, kalıcı geçmişi yok). Reklam fiyatları önden açıklanıyor, nakit/kart farkı = banka komisyonu,
  hibrit rakamları metinden çıktı, "15 Eylül'e kadar geçerli" cümlesi kalktı.
- **Sayı kutuları** `22fcbc6` + `df0ce95`: bütün `type="number"` alanlar düz metin kutusu (`components/ui/number-input.tsx`);
  silme çalışıyor. **TL alanlarında "." binlik ayraç, "," kuruş** — "1.500" = 1500 TL; "12.5" yazan 125 TL alır.
- Katalog: owner test paketini pasife aldı, PT 16 Ders → özel ders, Hibrit 2 Aylık → 60 gün.
- **Mağaza linkleri** `853d273`: davetle şifre belirleyen üye App Store / Google Play düğmelerini görüyor (telefonuna uyan önce),
  "web'den devam et" duruyor. Ayar `settings/mobile.storeLinks` (Ayarlar → Mobil, owner); owner onayıyla dolduruldu:
  iOS `id6792723951` (App Store'da 1.7.3), Android `com.pilatesfitnessbyisil.member`. Link yoksa akış eskisi gibi.
- **AI SSS "Uygulamanız var mı"** güncellendi: "hazırlanıyor" yerine iki mağaza linki + davetle şifre.

- **Üye geçmiş rezervasyonları gizlendi ([[OR-82]])**: sunucu `past: []`; web portalda bölüm kalktı; mağazadaki
  uygulamada ajanda bölümü hemen kayboluyor, **Profil → Rezervasyonlarım ekranında "Geçmiş kaydın yok" yazısı yeni
  mobil sürüme kadar kalır** (kod düzeltildi, menü adı "Rezervasyonlarım" — sürüm çıkınca).
- **Gizem Eşin "ben almadım" (14 Eyl 20:00):** **mobil uygulamadan** alınmış — 15:28:08 uygulama açıldı, 15:28:11 ajanda,
  15:28:47.071 `POST /api/member/book`; rezervasyon **kendi üye hesabından** 14.09 15:28:47'de alınmış (aktör
  üye, personel değil), onay bildirimi 15:28:48'de iletilmiş; yoklama alınmamış, 15.09 03:00 sistem "katıldı varsayıldı"
  ve kredi düştü. Turnike kaydı yok (bu üye hiç okutmuyor). 15 Eyl 20:00'ı da kendisi 08:16'da almış. Owner: üye 14 Eylül'e **gelmemiş**, yine "ben yapmadım" diyor. **Kredi iadesi/yoklama düzeltmesi Işıl'ın kararına bırakıldı — dokunma** (15 Eylül akşamı).

- **AI ilk mesaj ([[OR-83]])** `6448461`: "bilgi alabilir miyim" → aynı mesajda paketler + fiyat + kampanya, sonda isim.
  `whatsappWebhook` deploy edildi (functions, push'tan bağımsız); `settings/ai.examples` 15:28Z güncellendi.
  **Deneme:** üye OLMAYAN bir telefondan AI hattına "Bilgi alabilir miyim?" yaz → ilk cevapta paket satırları ve rakamlar.

- **PT paketi PT seansına alınamıyordu** `cdc9203`: "PT PİLATES 6 AY" 17:54'te pilates grup kategorisiyle oluşturuldu, 18:03'te
  HALE HAZAL ATİLA ve İLAYDA BENARDETE'ye satıldı, 18:21'de PT'ye düzeltildi — satış kopyası eski kategoride kaldı. Owner onayıyla
  iki paket `decideSyncSnapshotToProduct` ile eşitlendi (script `tools/migration/sync-pt-pilates-2026-09-15.ts`, `entitlement.amended`
  + sebep; kredi 48, fiyat 30.000 ₺ aynı). Paket formu artık kategori değişince satılmış paketleri eşitlemeyi teklif ediyor.
  Taramada 16 hibrit "uyuşmazlık" çıktı — sorun DEĞİL (hibrit bileşenleri kendi kategorisinde ayrı paket).

- **Check-in ekranı + raporu** (15 Eylül gece): `/checkin` üstte bugünün canlı rakamları (giriş · farklı üye · çıkış · içeride ·
  turnike/QR/resepsiyon), altta "Bugün check-in yapanlar" (kişi başına satır), 30 sn'de bir yenilenir. Raporlar'da
  "Check-in raporu (günlük / haftalık / aylık)": dönem × üye, giriş sayısı, ilk/son giriş, giriş yolu; test hesapları hariç,
  hafta Pazartesi başlar, sınırlar TRT. Yeni sorgu `listCheckInsBetween` (tek alan aralığı — indeks gerekmez).
  **Deneme:** Raporlar → Check-in raporu (haftalık) → Son 30 gün → bu hafta satırında bugün girenler görünmeli.

- **AI'a kapalı paket ([[OR-84]])** (16 Eylül gece): ürüne `aiQuotable` alanı + paket formunda kutu; webhook `liveFacts`
  kapalı paketi listeye hiç almıyor. Fitness 1 Aylık ve 2 Aylık kapatıldı (script `tools/migration/ai-hide-fitness-short-2026-09-16.ts`,
  `product.updated` + değişiklik kaydı). Alan İSTEĞE BAĞLI: eski kurulum script'leri güncellerken mevcut değeri korur.
  **Deneme:** AI hattına "fitness fiyatları" yaz → yalnızca 3, 6 ve 12 aylık gelmeli.
  **TUZAK (aynı gece, iki kez):** (1) `productToFirestore`/`productFromFirestore` alanları TEK TEK sayıyor — yeni alan
  tip kontrolünden geçti, panel "kaydedildi" dedi, alan yazılmadı. Artık gidiş-dönüş testi var (`mappers.test.ts`).
  (2) Sonradan eklenen isteğe bağlı bir alanın İLK değişiminde denetim kaydı `from: undefined` taşıyor ve Firestore
  reddediyor — `decideUpdateProduct` artık yokluğu `null` yazıyor. (3) `whatsappWebhook` eşleyici düzeltmesinden ÖNCE
  deploy edilirse bayrağı okuyamaz: fonksiyon düzeltmeden SONRA yeniden yüklendi.

- **AI satış dili ([[OR-85]])** (16 Eylül 12:02 ve 12:07, `settings/ai`): öncelik KAMPANYA (12 Aylık Fitness). Kilo verme
  hedefi/sağlık şikâyeti gelince AI önce "spor yapmış mıydınız" diye sorar, sonra merdiven: hiç yapmamış/uzun ara → PT,
  geçmişi varsa → 12 Aylık Fitness, uymazsa → hibrit, sorarsa → diğerleri. Birebir ilgiyi soranlara PT. PT'de
  fitness–pilates ayrımı yok (avantaj), "hoca var mı" sorusuna fitness / pilates / PT üçlü karşılaştırması. "PT PİLATES 6 AY" her yerde kapalı (AI · public · üye satışı); PT 8 ve PT 16 açık.
  **Deneme:** AI hattına "hiç spor yapmadım, nereden başlamalıyım" yaz → PT önerisi + gerekçesi + hedef sorusu gelmeli.

- **16 Eylül öğleden sonra — pano/rapor doğruluğu ve işaretler:**
  - **Pano "anlaşılan tutar" YANLIŞTI:** günlük özet `sale.discounted` olayını hiç işlemiyordu; 16 Eylül'de iki satış
    18.800 → 16.000 ₺'ye indirilince pano 100.150 ₺, gün sonu raporu 94.550 ₺ dedi. Projeksiyon düzeltildi (+test) ve
    `pnpm projections:rebuild retro` ile geçmiş yeniden kuruldu. "Kasaya giren" (72.050 ₺) baştan doğruydu.
    **Yeniden kurma uzun sürüyor ve ARADA PANO SIFIR GÖSTERİR:** komut önce `readModels/daily/days` altını siler, sonra
    bütün olayları `occurredAt` sırasına göre oynatır — bugün en son dolar. 16 Eylül'de ilk çalıştırma gRPC hatasıyla
    yarıda kaldı (bugün 26.000 ₺'de kaldı, owner "bunlar niye 0" diye sordu), ikincisi ~1,5 saat sürdü. Gündüz
    çalıştırma; çalıştıracaksan owner'a "rakamlar bitene kadar eksik görünecek" de.
    **16 Eylül 17:20'de temiz bitti** (22.556 olay) ve rakamlar üç kaynaktan doğrulandı: bugünün olayları,
    `sales`/`payments` belgeleri ve günlük özet. Pano 117.970 ₺ satış / 108.350 ₺ tahsilat; satış belgelerinin
    iptalsiz toplamı 118.050 ₺. **Aradaki 80 ₺ hata değil:** dün açılıp bugün iptal edilen dört 20 ₺'lik satışı
    projeksiyon BUGÜNDEN düşer (geçmiş günün toplamını yeniden yazmamak için — `daily.ts` `sale.cancelled`),
    rapor ise onları bugünün satışı saymaz. Öğlen görülen 94.550 ₺ / 72.050 ₺ de doğruydu: o, 11:02'ye kadarki
    toplamdı; 12:24 (18.000 ₺) ve 12:27 (5.500 ₺) satışlarıyla bugünkü hâline ulaştı.
  - **Test hesapları borçlu görünmüyor ([[OR-84]] ailesi):** Borçlular ve Tahsilat raporları artık `excludedMemberIds`
    listesini okuyor (owner: *"Işıl Yılmaz'ı test kullanıcısı gibi davran"*).
  - **Hareket Merkezi ([[OR-87]]):** işleme göre tek satır + açılır ayrıntı; ödeme/tahsilat satırlarında üye adı ve
    üyeye bağlantı. Pano kutucukları kendi ekranlarına gidiyor.
  - **Borç uyarısı ([[OR-86]]):** iş listesi satırında yaklaşan ders ve "şu an içeride"; QR girişinde resepsiyona
    kapanmayan uyarı.
  - **Check-in raporu:** "İlk giriş / Son giriş" yerine **Giriş / Çıkış**; çıkış okutulmamışsa "—".
  - **Patron Asistanı:** son 30 günün yoğun günleri (giriş sayısı), yoğun saatleri (dolu rezervasyon) ve günlere göre
    satış dağılımı artık veride — asistan bunları yorumlayabilir, rakam uydurmaz.
  - **Geç iptal ([[OR-88]])** `a7933df`: iptal penceresi geçmişse panel artık kredi için HİÇBİR ŞEY seçmiyor; personel
    "kredi yansın / iade" der, seçmeden iptal düğmesi basılmıyor, politikaya rağmen iade edilecekse sebep zorunlu.
    Gülçin Bozkurt'un 18:30 dersi bunun için düzeltildi — kredi iadesi yerinde, sorulmaması yanlıştı.
    **Deneme:** başlamasına 6 saatten az kalan bir rezervasyonu iptal etmeyi dene → iki seçenek de boş, düğme kapalı.
  - **"Sohbetler yüklenemiyor"** `9b3e421` (16:19, `build-2026-09-16-011`): sebep hata değil, **eski sekme** —
    açık kalan sayfa yeni deploy'dan sonra kendi Server Action'ını bulamıyor ("Failed to find Server Action"). Sohbetler
    ve WhatsApp dock'u artık bunu tanıyıp "yeni sürüm var, sayfa yenileniyor" deyip 1,2 sn sonra kendini yeniliyor
    (`isStaleDeployment`). Deploy'dan sonra "yenile" demeyi bu iki ekran için unutabilirsin, diğerleri hâlâ elle.
  - **Düet / özel ders kişi sayısı ([[OR-89]])** (16 Eylül akşamı, HENÜZ DEPLOY EDİLMEDİ): özel derste kapasite
    serbest (2, 3, …) ve ders **birden fazla isme** ayrılabiliyor. `ClassSession.assignedMemberId` →
    `assignedMemberIds`; `class_session.scheduled` **v6** + upcaster (v5'in tek ismi tek elemanlı liste olur);
    `class_session.assigned` artık iki liste taşıyor (`from`/`to`). Eski seans belgeleri tekil alandan okunuyor
    (`sessionFromFirestore`), hiçbir şey geriye dönük yazılmadı. Kaldırılan kural: `pt_capacity_exceeded`
    (PT en fazla 2 kişi) → yerine `assignment_exceeds_capacity` (isim sayısı > koltuk).
    **Deneme:** Ders Ajandası → Yeni Seans → PT → Kapasite 2 → "Belirli üyelere ayır" → iki isim seç → kaydet;
    sonra seansı aç, "PT ataması" kutusunda iki isim görünmeli ve üçüncü isim ancak kapasite artınca eklenebilmeli.
  - **Borçlu satıra tahsilat ([[OR-90]])** (16 Eylül akşamı, HENÜZ DEPLOY EDİLMEDİ): üye → Ödemeler'de kalanı olan
    satış satırında "Tahsilat Al"; diyalog kalan tutarla açılır, para `collectAction`'a `saleId` ile gider ve
    çekirdeğin `allocateTo` yolunu kullanır (hedef satış alınamıyorsa REDDEDİLİR — sessiz kayma yok, [[OR-37]]).
    Üstteki genel düğme değişmedi (en eski borç önce).
    **Deneme:** iki açık borcu olan bir üyede YENİ tarihli satırın "Tahsilat Al"ına bas, kalanı öde → o satır
    "Tahsil edildi" olmalı, ESKİ borç aynen açık kalmalı.

## 💸 16 Eylül gecesi — herkese açık fiyatlarda tek rakam ([[OR-91]])

Owner bir müşterinin ekran görüntüsünü gönderdi: reklamdan gelen kişi **8.500 ₺** görmüş, panelde **9.500 ₺** var.
Sebep tek sayfa değil, İKİ ayrı yüzey:
- **Tanıtım sitesi** `pilatesbyisil.com` = `pilatesfitnessbyisil.com` (aynı dosya, iki alan adı). Firebase Hosting
  sitesi **`pilatesfitnessbyisil-web`**, **kaynağı bu depoda YOK** — en son 19 Ağustos'ta elle yayınlanmış.
  Fiyatlar HTML'e gömülü; sayfa açılırken `panel…/api/public/products?s=retro`'dan okuyup üzerine yazan küçük bir
  script var. O script nakit≠kart ise NAKİT rakamı büyük yazıyordu; "6 taksite kadar" ise tamamen sitenin kendi metniydi.
- **`/uyelik`** (panelin sayfası): kart fiyatı büyük, altında "stüdyoda nakit …". Aynı paket iki sayfada iki farklı
  rakamla duruyordu.

**Yapılan:** her ikisinde de tek fiyat (kart), etiketsiz. Sitede ayrıca nakit yazılmış üç kart düzeltildi
(Hibrit 1F+1P 4.500→5.000, Hibrit 3 Aylık 18.000→18.800, PT 8 Ders 12.000→13.200) ve taksit cümlesi gerçeğe çekildi.

**SİTEYİ NASIL DÜZENLERSİN (kaynağı yok, bu yüzden yazıyorum):** canlıdan indir → düzenle → önce PREVIEW kanalına çık,
owner baksın → sonra canlı.
```
curl -s https://pilatesfitnessbyisil-web.web.app -o index.html      # + img/*, alt sayfalar, robots.txt, sitemap.xml
# firebase.json: {"hosting":{"site":"pilatesfitnessbyisil-web","public":".","cleanUrls":true}}
firebase hosting:channel:deploy onizleme --project studio-yonetim-prod --expires 7d
firebase deploy --only hosting --project studio-yonetim-prod
```
Alt sayfalar: `/reformer-pilates`, `/ozel-ders`, `/hamile-pilates`, `/kadinlara-ozel-fitness`. **Tuzak:** yeniden
yayın tüm dizini değiştirir; bağlantısı görünmeyen `robots.txt`/`sitemap.xml` gibi dosyaları da indirmezsen SİLİNİR.

**`/uyelik` artık sitenin sayfası değil** (17 Eylül): 19 Ağustos'tan kalma donmuş kopyaydı ve panelin güncel sayfasını
göstermiyordu. Silindi; `firebase.json`'da **302** ile `panel…/uyelik?s=retro`'ya yönleniyor (kalıcı 301 değil —
tarayıcılar 301'i sonsuza dek hatırlar, site bir gün kendi sayfasını isterse geri dönüş zor olur). Site haritasından da
çıkarıldı. Yeniden yayınlarken `firebase.json`'daki bu redirect bloğunu KORU, yoksa yönlendirme kaybolur ve adres 404 olur.

**Hibrit 3 Aylık'ın karşılaştırması ✅ güncellendi** (17 Eylül, owner onayı): *"tek tek alındığında ₺23.500"* →
**₺21.500**. Hesap, KART fiyatlarıyla ve elle: paketin içeriği 24 pilates dersi + 12 fitness girişi; tek tek alınsa
**Reformer Pilates 24 Ders 12.000 ₺ + Fitness 3 Aylık 9.500 ₺**. Avantaj 2.700 ₺. Fitness tarafı birebir değil —
3 Aylık SINIRSIZ giriş verir, paket 12 giriş — yani karşılaştırma müşterinin aleyhine değil, mütevazı tarafta duruyor;
abartmamak bilinçli. **Bu rakam canlı veriden gelmiyor, HTML'e gömülü:** katalogda Reformer 24 Ders ya da Fitness
3 Aylık fiyatı değişirse burası elle güncellenmeli, yoksa sessizce yanlışa döner.

**Taksit ayarı ✅ kapandı** (17 Eylül): owner Ayarlar'dan `maxInstallments`'ı **3**'e çekti (veriden doğrulandı).
Artık ödeme linkleri de sitenin ve `/uyelik`'in söylediğiyle aynı şeyi söylüyor.

## 📶 23 Eylül — "internet mi, sinyal mi?" ÖLÇÜLDÜ: sinyal

Owner sordu, ikisi ayrı ayrı ölçüldü:

| Ne | Ölçüm | Yorum |
|---|---|---|
| Sunucunun cevap süresi | 1500 istekte **ortanca 61 ms**, p90 74 ms, en kötü 743 ms | Sorun DEĞİL |
| Cihazın sorgu aralığı (firmware `SORGU_MS`) | **600 ms** | Beklenen |
| Gerçekleşen aralık | ortanca 0,78 sn · p90 0,91 sn | Normalde sağlıklı |
| Sorun anlarında (11:32–11:35) | **3,4 · 3,6 · 3,8 · 5,0 · 6,3 · 6,8 sn sessizlik** | 600 ms'de sorması gereken cihaz saniyelerce susuyor |
| Sinyal (RSSI) | 22 Eylül −74/−75 → 23 Eylül sabah −78/−82 → öğlen −75/−76 | Zayıf bantta dalgalanıyor |

**Sonuç: internet hattı değil, WiFi.** Sunucu 61 ms'de cevap veriyor; cihaz ise sinyal zayıfladığında 5–7 saniye
hiç soru soramıyor. "Crossing seen" gecikmeleri (11,1 sn ve 5,7 sn) bu sessizliklerle birebir örtüşüyor —
11:35:22'den sonraki 6,3 sn sessizlik, 11:35:29'daki 5,7 sn'lik gecikmenin ta kendisi. Üye o aralıkta okutunca
kolun dönmediğini görüyor.

**BULUNDU — firmware'de güç tasarrufu KAPATILMAMIŞ.** `main.cpp`'de `WiFi.mode(WIFI_STA)` var ama
`WiFi.setSleep(false)` yoktu: ESP32 varsayılanı modem uykusudur, radyo router'ın DTIM aralığında uyanır ve arada
gelen paket bekler. Pille çalışan bir cihaz için doğru, prize takılı ve 600 ms'de bir soru soran bir kapı için
yanlış. Satır eklendi (commit'te), **ama uzaktan firmware güncelleme YOK** (`ArduinoOTA`/`httpUpdate` yok) — kartlara
USB ile `pio run -t upload` gerekiyor, yani sahada — ama **TEK KART**, iki değil.

**SAHADA TEK ESP32-S3 VAR (ölçüldü, 23 Eylül).** `-D IKI_KAPI` ile tek kart iki ILI9341 ekranını ayrı CS pinleriyle
(10 giriş · 9 çıkış) ve iki röleyi (5 · 4) birden sürüyor; sunucuda iki ayrı cihaz kaydı olarak görünüyor
(`dev_01M14FV…` çıkış, `dev_8f0a11…` giriş). Kanıt: iki kaydın `uptimeS` farkı sabit değil, **işaret değiştiriyor**
(+15, −11, −11 sn) — bu aynı kartın iki ayrı istek anında `millis()` yazmasıdır; iki kart olsaydı fark tek yönlü
olurdu. `heap` de ikisinde birebir aynı (248040). Daha önce bu belgede "iki kutu" yazıyordu, yanlıştı.

**Sıra:** (1) bu satırı kartlara yükle — tek satır, en çok şikâyet üreten davranışı hedefliyor; (2) turnikeye yakın
bir erişim noktası — −75 dBm sınırda, −80'e inince paket kaybı başlıyor; (3) uzun vadede kablolu ağ (14 Eylül'de de
önerilmişti). **Sonraki arızada ilk bakılacak yer:** cihaz isteklerinin arasındaki boşluk (600 ms olmalı) — saniyeler
varsa sebep radyo, `crossing seen latencyMs` de onunla birlikte büyür.

## 🔌 23 Eylül — RÖLE KABLOSUNDA TEMASSIZLIK (owner'ın sahada bulduğu şey)

**Owner, 22 Eylül akşamı:** *"Turnikenin röle kısmında, turnikeye giren kabloda bir temassızlık var sanırım;
akşam düzelttim ama sıcak silikon yapacağım oraya, sabitlemek için."*

**Bu, 14 Eylül'den beri açık duran teşhisin fiziksel karşılığı.** O gün şu yazılmıştı: *"bip çalıyorsa firmware
darbeyi göndermiştir; kalan şüpheliler röle/besleme, COM–OP-R kablosu, turnike kartı."* Darbe sayacı her zaman
artıyordu (yazılım işini yapıyordu), kol dönmüyordu — gevşek bir kablo tam olarak bunu üretir: temas kesikken
darbe hiçbir yere varmaz, ve hiçbir logda iz bırakmaz. **Sıcak silikonla sabitlendikten sonra "kol dönmedi"
vakalarının sıklığı izlenmeli:** devam ederse şüpheli turnike kartı ve bobin, biterse sebep buydu.

**Aynı sabahın vakası — 11:35, Ayşegül Yılmaz.** Kayıt: kod ekrandan kalkmışken okutuldu → sunucu kurtarma komutu
gönderdi (`crossing on a code no longer on screen; opened by command`) → kol **ikinci okutmada** açıldı ve
`reopenedAt` damgalandı ([[OR-79]] çalıştı). Girişi doğru yazıldı, kredisi etkilenmedi; kapıda bir kez takıldı.
Cihaz o geçişi **5,7 saniye** gecikmeyle gördü.

**Sinyal zayıflıyor:** RSSI 22 Eylül −74/−75 → 23 Eylül **−78 / −82 dBm**. Bugünkü 21 geçişin ortancası 717 ms ama
üçü 2 sn'yi, ikisi 5 sn'yi aştı (en kötü 11,1 sn). Gecikme büyüdükçe "okuttum, kol geç döndü / dönmedi" şikâyeti
artar — kablo düzelse bile bu ayrı bir eksen ve ölçülmeye devam etmeli.

## 🧯 2 Ekim gecesi — kat ÇALIŞIYOR; yanlış olan ÖLÇÜM ALETİMDİ ([[OR-108]] hâlâ kapalı)

**Bu bölüm bir önceki hâlinin düzeltmesidir.** `0e47ad0` commit'inde "katın doğrulama komutu yanlış yere bakıyor,
guard'ın sekiz onarımı sorgusuz kabul edilmiş olabilir" yazdım. **Bu YANLIŞTI ve geri alıyorum.** Guard çalışıyor,
onarımlar gerçek. Yanlış olan benim seçtiğim ölçüm aletiydi.

**ÖLÇÜM (2 Ekim 22:55–23:18, stüdyo kapalı, trafik yok).** Hizmet veren revizyonun gerçek kap sayısı, 24 dakikanın
**her dakikasında 1** (`active` + `idle` toplamı). Sıfıra indiği dakika **yok** → kat etkili.

**MEKANİZMA, ve aletin neden yanılttığı.** Etkili kat **SERVİS** seviyesindedir; revizyonun kendi annotation'ı onu
yansıtmaz:

| Nereye bakılır | Değer | Anlamı |
|---|---|---|
| v2 `service.template.scaling.minInstanceCount` | **1** | ✅ ETKİLİ KAT — guard bunu korur |
| hizmet veren revizyonun `autoscaling.knative.dev/minScale` | **0** | ❌ YANILTICI — etkili katı göstermez |
| `container/instance_count` (sessiz aralıkta) | **1** | ✅ YER GERÇEĞİ — tek kesin cevap |

Yani App Hosting revizyonu annotation'ında 0 taşırken Cloud Run servis seviyesindeki 1'i uyguluyor. Guard'ın
`floor was 0 after a rollout — restored` satırı GERÇEK bir onarımdır: rollout servis seviyesindeki katı düşürüyor,
guard geri koyuyor. Yan ürün olarak kat 1'li bir `studio-yonetim-000NNN-xxx` revizyonu doğuyor ve **trafik almasına
gerek yok** — kat zaten hizmet veren revizyona uygulanıyor. Bu geceki zincir baştan sona ölçüldü:
`build-…-009` rollout 19:44Z → guard onarım 19:50Z (`00706-xb7`, kat 1) → 20:00Z ve 20:10Z `floor intact`
→ 19:55–20:18Z boyunca kap sayısı 1.

**DERS, ve bu belgeye yazılma sebebi:** yanlış alet, emin bir yanlış sonuç üretti ve o sonuç commit'lenip push'landı.
Üç okuma birbirine benziyor ama üçü aynı şeyi söylemiyor; "kat işliyor mu" sorusunun cevabı **hiçbir annotation
değil, ayakta kaç kap olduğudur.**

**DOĞRU KOMUTLAR.** Canlı sürüm (`gcloud monitoring time-series` bu gcloud sürümünde YOK, Monitoring REST kullanılır):

```bash
# 1) Canlı sürüm — deploy'un tek dürüst kanıtı (OR-17)
gcloud run services describe studio-yonetim --region europe-west4 --project studio-yonetim-prod \
  --format=json | python3 -c "import json,sys; print([t for t in json.load(sys.stdin)['status']['traffic'] if t.get('percent')])"

# 2) Etkili kat — SERVİS seviyesi (revizyonun annotation'ına BAKMA)
gcloud run services describe studio-yonetim --region europe-west4 --project studio-yonetim-prod \
  --format='value(spec.template.metadata.annotations["autoscaling.knative.dev/minScale"])'   # 1 olmalı

# 3) Kat gerçekten işliyor mu — SESSİZ bir aralıkta kap sayısı (yer gerçeği)
#    GET https://monitoring.googleapis.com/v3/projects/studio-yonetim-prod/timeSeries
#      ?filter=metric.type="run.googleapis.com/container/instance_count"
#              AND resource.labels.revision_name="<%100 trafik alan revizyon>"
#      &interval.startTime=<-25dk>&interval.endTime=<şimdi>
#    active+idle toplamı her dakika >=1 ise kat işliyor.
```

## 💸 4 Ekim — PAYTR ödemesi alındı, sistem SESSİZCE attı (Merve Parladı · düzeltildi)

Owner: *"merve parladı bugün paytr üzerinden ödemesini yaptı ama borcu düşmedi, tam ödeme aldık
aslında paytr panelde gördük."*

**Sebep, ölçüldü.** Ödeme linkinin intent'i, ödeme gelmeden ÖNCE süresi dolmuştu
(`pin_3b39bd221191479bb1e7` · `status: expired` · `failureReason: timeout`). PAYTR 4 Ekim
07:03:34Z'de `success` diye çağırdı, imza **doğrulandı** — sonra `decideCallbackResult`un ilk
kuralı ("intent zaten terminal") hiçbir şey yazmadan döndü. **Hiçbir log satırı da bırakmadı:**
ne "intent yok" uyarısı, ne "completion failed" hatası. Loglarda `received` → `verified` var,
sonrası sessizlik. Para PAYTR'da, bizde kayıt yok.

**Koddaki break-glass ucu burada İŞLEMEZ** — o da aynı `completePaidIntent`i çağırıyor ve aynı ilk
kurala takılıyor. Bu yüzden düzeltme kayıtlı bir telafi olarak, tarihli betikle yapıldı
(`tools/migration/fix-merve-parladi-paytr-tahsilat-2026-10-04.ts`).

**Tutar 14.000 ₺, 15.401,54 ₺ DEĞİL.** PAYTR 1.540.154 kuruş çekti; satışın değeri 1.400.000.
Fark bankanın taksit komisyonu, müşterinin ödediği şey — stüdyoya hiç gelmiyor, ciro değil.
Callback'in kendi kuralı da aynısını söylüyor ("the Payment recorded downstream stays
`intent.amount`").

**Tarih tahmin edilmedi:** `receivedAt` = callback'in geldiği gerçek an (10:03 TRT). Burcu, Melisa
ve Duygu vakalarının üçü de yanlış tarihten çıktı; tarih cironun hangi güne yazıldığını belirler.
**Ödeme kimliği** callback'in kullanacağının birebir aynısı (`pay_${providerRef.slice(0,20)}`), yani
PAYTR aynı bildirimi tekrar gönderse ikinci bir tahsilat doğmaz.

**Owner'ın şartı — *"sakın üyeyi alacaklı bırakma"* — betiğe KORUMA olarak girdi:** satışın paketi
yoksa betik uygulamayı reddediyor, çünkü o hâlde borcu sıfırlamak ödenen hizmeti vermez. Ölçüldü:
aktif `Fitness - 6 Aylık` paketi var (06.10.2026 → 04.04.2027). Sonuç: satış **`settled`**,
14.000 / 14.000 ₺ — ne borçlu ne alacaklı.

**AÇIK RİSK, owner'a soruldu:** bu, süresi dolmuş HER linkte tekrar eder — para alınır, kayıt
düşmez, log bile tutulmaz. Teklif: doğrulanmış bir ödeme terminal bir intent'e düştüğünde sessizce
dönmek yerine **bağırmak** (`logger.error`) ve `manual_review`a düşürmek. Sessizliğin kendisi bu
vakanın bulunmasını tesadüfe bıraktı.

## ⏱️ 7 Ekim — personel çalışma süresi ve mola: KAYIT var, kesinti YOK ([[OR-119]])

Owner'ın sipariş ettiği iş: tam zamanlı eğitmenlerin çalışma ve ara dinlenme süreleri denetlenebilir olsun,
**ama bu bir bordro ya da otomatik ücret kesme sistemi olmasın**. Dört faz çıktı, üçü canlıda.

**Çıkanlar.** Saf hesap (`working-time.ts`) ve A/B hafta döngüsü (`shift-template.ts`); mola kararları
(`break.ts`: başlat/bitir, geriye dönük ekleme, gece kapanışı, masadan düzeltme) ve haftalık çizelge
(`timesheet.ts`); kalıcılık (`staffBreaks`, `staffTimesheets` — ikisi de `serverOnly`, iki yeni index canlıda
**READY**); eğitmenin kendi `/mesai` ekranında mola düğmesi ve canlı sayaç; ve plan doğrulaması
(45:00 net tavan · 11:00 günlük net · kademeli minimum mola) — ret **`decideSaveWeekPlanDraft`'ta**, ekranda değil.

**Hiçbir sayı kodda değil.** 45, 11, 15/30/60 `settings.workingTime`'da duruyor. Gerekçe OR-72'nin kendi
cümlesiydi: *"İş Kanunu'nu koda gömer ve her yıl çürür."* Yapılandırılmamış stüdyoda (`null`) hiç sınanmıyor —
olmayan bir kuralı uydurmak, yanlış bir kuralı uygulamaktan kötüdür. Yeni stüdyo yasal varsayılanlarla açılıyor.

**Testleri yazmak canlıda duran ÜÇ hata çıkardı**, üçü de aynı aileden — mola alanı taşınmıyordu. `normalize`
her bloğu `{start, end}` olarak yeniden kurup `breakMinutes`'ı **düşürüyordu**: plan kaydedilse molalar hiç
saklanmaz, doğrulama brütü net sanırdı. Hücre imzası `start-end` olduğu için **yalnızca molayı değiştirmek
"0 gün değişti"** sayılıyordu. Molanın kendisi hiç denetlenmiyordu (ondalık, negatif, ya da mesaiden uzun mola
kabul ediliyordu). Üçü de dört kırmızı testle ortaya çıktı, tek kök neden.

**Ölçüm aletim yine yanlıştı, yine ölçüm düzeltti.** Rollout'u izleyen gözcüyü **yanlış proje ve yanlış bölge**
ile kurmuşum (`eburs-83397` / `europe-west1`); her sorgu hata veriyor, hata boş dizge dönüyor, boş dizge
"değişiklik yok" sayılıyordu — 15 dakika **sessizce** boşa aktı. Doğrusu `studio-yonetim-prod` / `europe-west4`.
Yeni gözcü sorgu başarısız olursa **satır basıyor**; susan bir ölçüm aleti, yanlış ölçümden kötüdür ([[OR-108]]).

**Bilerek yapılmayanlar.** Mola için QR mekanizması yok (owner açıkça yasakladı; mevcut QR/personel giriş sistemine
dokunulmadı). Otomatik ücret kesintisi yok ve yapısal olarak da yok: bordro DERS ve SATIŞtan hesaplanıyor, bu
özellik bordronun tükettiği hiçbir girdiyi üretmiyor.

**CANLI BUILD'İ DURDURAN HATA — ve kapının onu neden göremediği.** `week-plan-panel.tsx` bir `'use client'` dosyası
ve oraya `@studio/core` **barrel**'ından bir DEĞER import ettim (`minimumBreakMinutes`). Tip import'ları derlemede
silinir; değer import'u gerçek modül grafiği kurar ve barrel `members/infrastructure/purge.ts` üzerinden
`firebase-admin`i çekiyor. `next build` *"Can't resolve 'fs' / 'net'"* diye düştü, rollout **FAILED**, ve
HANDOVER'ın zaten yazdığı ikinci tuzak devreye girdi: **başarısız rollout sonraki push'ların otomatik deploy'unu
durdurur**. Dosyada bugüne kadar yalnızca `import type` olmasının sebebi tam buydu.

`pnpm check` bunu yakalayamaz — `tsc --noEmit` ≠ `next build`. Doğru kapı `@studio/core/client` (AD-71): kasten
self-contained. `minimumBreakMinutes` oraya **taşındı** (panelde yeniden yazmak "bu süre için kaç dakika mola"
sorusuna ikinci bir cevap olurdu). Koruma olarak `pnpm lint`e `tools/lint/client-boundary.mjs` eklendi:
`'use client'` dosyalarında barrel DEĞER import'u arar. **Kasten bozularak denendi** — yakalıyor. `next build`
kapıya konmadı: Doc 10 *"iki dakika süren bir kapı atlanan kapıdır"* diyor.

**Faz 5 — yönetici canlı durumu (7 Ekim akşamı — CANLIDA, tarayıcıda HİÇ AÇILMADI).**
Owner'ın `/mesai` gün listesinde her satırda artık durum rozeti (Çalışıyor · Molada + canlı sayaç · Dışarıda ·
Çıktı — yalnızca bugün) ve `Net 5:12 / 8:00 · Mola 0:45 / 1:00 · plan dışı +0:15` satırı var. Sunucu yalnızca
başlangıç zamanlarını veriyor (`bulunmaKapaliDk` + `bulunmaAcikBaslangic`), dakikayı tarayıcı sayıyor; net/mola
hesabı eğitmenin kendi kartıyla **aynı fonksiyondan** (`molaHesabi`) geçiyor ki iki ekran iki cevap vermesin.
İki bilinçli karar: **(1) "Dışarıda"** — vardiya açık ama son geçiş çıkış yönündeyse net o geçişte durur (gece
süpürgesi zaten oraya kapatacak). Owner "eşitle" dedi: eğitmenin kendi kartı da artık son geçiş çıkışsa orada
duruyor (`molam.disaridaBitis`) ve bunu yazıyor. **(2)** Geçmiş bir günde açık kalmış mola
SAYILMIYOR, "kapanmamış, sayılmadı" diye yazılıyor (#11).

**Faz 6 — haftalık rapor ve basılacak çizelge (7 Ekim gecesi — CANLIDA, tarayıcıda HİÇ AÇILMADI).** Yeni ekran `/mesai/cizelge` (patron + resepsiyon; eğitmen `/mesai`ya döner),
`/mesai`nın altındaki bağlantıdan açılıyor. Kişi başına yedi gün: plan · bulunma · mola · net · plan dışı · plandan
az/fazla, ve hafta toplamı. **"Çizelgeleri üret"** o haftanın kâğıtlarını DONDURUR (`staffTimesheets`,
`staff.timesheet_generated`); **"Yazdır"** `/mesai/cizelge/yazdir` — A4 tablo + iki imza yeri — KAYITLI sürümü
basar, canlı hesabı asla. Kayıt sonradan değiştiyse ekran söyler; yeniden üretmek yeni sürüm verir, eskisi durur.
- **Hesap tek yerde:** `buildTimesheetSnapshot` (saf, `domain/timesheet.ts`, 14 test). Vardiya BAŞLADIĞI yerel
  güne yazılır; kapanmamış vardiya son geçişe kadar, geçişi yoksa 0; açık mola sayılmaz; mola vardiyasının gününe
  aittir; planı olmayan günde kıyas yoktur. Snapshot istemciden ALINMAZ — sunucu kayıttan hesaplar.
- **Bulunan hata:** "aynı içerik yeniden üretilmez" kuralı `JSON.stringify(nesne)` ile karşılaştırıyordu; depodan
  dönen belgenin anahtar sırası farklı olabildiği için kural canlıda hiç tutmayabilirdi ve her basış yeni sürüm
  üretirdi. Karşılaştırma artık alanları sabit sırayla yazıyor (`sameTimesheetContent`), testi var.
- **Gece işi bağlandı:** `close-staff-shifts` artık kapanan vardiyanın açık molasını da kapatıyor (`auto_closed`).
  `staffShiftClose` 7 Ekim 20:17'de deploy edildi; **ilk gerçek çalıştırma 7 Ekim 23:00** — 8 Ekim sabahı
  logda `breaksClosed` alanına ve çizelgede "otomatik kapatıldı" yazan molaya bak. Mola kapanışı vardiyadan
  ayrı işlem; arada ölürse `staff break close failed` HATA logu basar (o mola ertesi gece kapanmaz, elle düzeltilir).
- **Owner'ın söylemesi gerekenler:** (1) Pazardan önce üretim KİLİTLİ DEĞİL, yalnızca uyarıyor — kilit istenirse
  bu bir ret kuralıdır ve `decideGenerateTimesheet`'e girer. (2) KARARLANDI: kâğıtta basılı beyan metni yok; personelin
  el yazısıyla "okudum" notu için boş bir kutu ve iki imza yeri var. (3) Üretim masadan düğmeyle; pazar gecesi otomatik
  üretim yok (karar fonksiyonu `system` aktörünü zaten reddediyor).

**Faz 7 — düzeltme, geriye dönük giriş, imza (7 Ekim gecesi).** Üçünün çekirdeği hazırdı; eylemleri ve ekranları
yazıldı. **(1) Unutulan mola:** eğitmenin `/mesai` kartında "Unuttuğum molayı ekle" — bu haftanın kendi
vardiyalarından birini ve iki saati seçer (`enterBreakRetroAction`). Pazar düğme YOK (pencere kapalı).
**(2) Masadan düzeltme:** `/mesai/cizelge`de her günün molaları tek tek görünür; dokununca saat + ZORUNLU sebep
(`correctBreakAction`). Açık kalmış mola da buradan, bitişi yazılarak kapatılır. **(3) İmza:** kartta "İmza alındı
olarak işaretle", iki adımlı onayla (`signTimesheetAction`) — geri alınamaz.
- **İstemci SAAT gönderir, an değil:** hangi günün o saati olduğunu ve saat dilimini sunucu belirler.
- **Dokunulmayan uç gönderilmez:** ekran dakikaya yuvarlıyor; 13:00:37'de başlamış molanın başlangıcı, yalnızca
  bitişi düzelten biri yüzünden 37 saniye kaymaz.
- **Bilerek eksik:** masadan düzeltmede çakışma ve "vardiyanın içinde mi" denetimi YOK (`decideCorrectBreak`
  yalnızca yetki, sebep ve bitiş > başlangıç bakıyor). Eklemek bir ret kuralıdır — owner'ın kararı.
- **Owner kararı (7 Ekim):** pazardan önce çizelge üretimi KİLİTLENMEZ, yalnızca uyarır.

**DEPLOY (7 Ekim 20:23):** Faz 5–7 tek push'la (`e4e18d5`) canlıda — Cloud Run %100
`studio-yonetim-build-2026-10-07-005`. Stüdyo AÇIKKEN deploy edildi (owner "deploy et" dedi); Işıl'a "yenile"
denmesi gerekiyor. Canlıdaki ekranlar açılıp doğrulanmadı.

**Kalanlar.** OR-119'un yedi fazı kodda tamam. `/mesai` mola bölümüne, plan hücresinin mola alanına ve Faz 5–7
ekranlarının hiçbirine **tarayıcıda / 375 px'te bakılmadı**; kâğıt gerçek bir yazıcıdan hiç çıkmadı — ilk gerçek
kullanım Işıl'ın masasında olacak. Şablon kalıcılığı ("şablondan doldur") ayrı adım.
- **İş mantığı ekranda/eylemde, testsiz:** saat→an çevirisi (`yerelAn`, gece yarısı kaydırması) `actions/shift.ts`te
  ve birim testi yok. İlk hata oradan çıkarsa çekirdeğe taşınıp testlenmeli.

**8 Ekim 13:30 — bugünün dört işi CANLIDA (owner "şimdi" dedi, stüdyo açıkken).** Web `studio-yonetim-build-2026-10-08-001`
%100 trafik; functions deploy tamam; `minScale` rollout sonrası 0'a dönmüştü, elle 1 yapıldı. Aşağıdaki dört başlıktaki
"DEPLOY EDİLMEDİ" notları artık geçmiş. **Hiçbiri tarayıcıda denenmedi** — ilk gerçek kullanım Işıl'ın masasında.

**Ders paketi turnikeyi tek başına açmaz + kapıda kalan üye için anlık uyarı (8 Ekim, OR-121 — DEPLOY EDİLMEDİ).**
`entryRefusalReason` artık fitness hakkını (duran) ders hakkından (yalnızca dersin saatinde: ≤1 saat kala → bitene
kadar) ayırıyor; yeni ret sebebi `no_class_now`. `DoorRefusalToaster` + `recentDoorRefusalsAction`: her turnike reddi
masanın ekranında kırmızı, kapanmayan kart (6 sn'de bir sorar; olay günlüğü tarayıcıya açılmadı).
- **Ölçüm:** 14 günde 585 girişin 6'sı (5 üye) kapıda kalırdı; 5'i sonradan masa tarafından derse yazılmış
  rezervasyonsuz gelişler. Canlıya çıkınca **masa bunu bilmeli**: rezervasyonsuz gelen pilates üyesi artık kapıda
  durur, kart çıkar, rezervasyon yazılınca tekrar okutur.
- **Tarayıcıda denenmedi** (kart görünümü, 375 px). Üyenin telefonundaki cümle bu durum için yanıltıcı (OR-121 sonu).
- Web + functions birlikte çıkmalı değil — bu yalnızca web (turnike ucu ve panel).

**Pano: ESKİ iptaller de alındıkları güne taşındı (8 Ekim 13:55 — OKUMA MODELİ + AYAR YAZILDI).** Deploy'dan sonra pano
hâlâ "bugün −9.500 ₺" dedi (bugünün 12.000 ₺'si eksi dünün iki iptali): o iki iptal alan eklenmeden önce yazılmıştı.
Olay değiştirilmedi; `settings/projection.voidReceivedAt` (ödeme → alındığı an, 49 kayıt) eklendi ve projektör alanı
olmayan iptalin gününü oradan okuyor (`loadVoidReceivedAt`; rebuild + verify okur, canlı tetikleyici OKUMAZ — yeni
iptaller alanı kendi taşıyor). 20 iptal gün değiştirdi, 23 günün tahsilatı kaydı (toplam sıfır); bugün **+12.000 ₺**,
7 Ekim **41.500 ₺**. Ay sınırını geçenler var: Ağustos −56.700 ₺, Eylül +34.700 ₺, Ekim +22.000 ₺ — artık Kasa
Hareketleri ve raporlarla aynı. `tools/migration/fix-pano-eski-iptaller-2026-10-08.ts` (ikinci çalıştırma no-op).
- **`pnpm projections:verify retro` tahsilatta temiz.** Kalan iki fark ESKİ ve bu işle ilgisiz: 16 Eylül ve 18 Eylül
  `salesKurus` kayıtlı değer 4.000 ₺ ve 1.200 ₺ fazla (indirim düzeltmesi rebuild edilmemiş). Gece bir rebuild ister.
- Verify `GCLOUD_PROJECT=studio-yonetim-prod` ister; yoksa `demo-sos`a gider ve yetki hatası verir.
- **Bu değişiklik PUSH EDİLMEDİ** (yalnızca araçlar ve projektörün tablo parametresi; canlı tetikleyiciyi etkilemez).

**İptal edilen ödeme alındığı günden düşer (8 Ekim, OR-120 — KOD DEPLOY EDİLMEDİ, veri düzeltildi).** 7 Ekim'in iki
ödemesi 8'inde iptal edilince pano "bugün −21.500 ₺", Merkez Kasa "beklenen −12.000 ₺" gösterdi.
- **CANLI VERİ YAZILDI (owner onayı, 12:41):** Merkez Kasa'nın bugünkü oturumu −12.000 ₺ → **0 ₺**
  (`tools/migration/fix-kasa-eksi-2026-10-08.ts`; toplamı tanımından hesaplar, farkı yalnızca tam bu iptale eşitse
  yazar, ikinci çalıştırma no-op). Olay YAZMAZ — `expected` türev bir toplam, olanın kaydı `payment.voided`.
- **Kural:** `voidReachesDrawer` (iptal yalnızca paranın girildiği açık oturuma dokunur) + `payment.voided.receivedAt`
  (eklemeli alan) + projektörde `backdated` hedefi (`incrementTargets`; repo, rebuild ve verify aynı fonksiyondan geçer).
- **⚠ DEPLOY EDİLENE KADAR ESKİ KURAL CANLI.** Web (iptal eylemi) ve functions (projektör) birlikte çıkmalı. O zamana
  kadar eski bir günün NAKİT ödemesi iptal edilirse kasa yine eksiye düşer ve gece kapanmaz.
- **Bugünkü iki iptal eski şemayla yazıldı:** pano "Bugün tahsilat" kutusu gece yarısına kadar −21.500 ₺ gösterir
  (bugün tahsilat girdikçe yukarı çıkar). Trend raporunda 7 Ekim 21.500 ₺ fazla, 8 Ekim 21.500 ₺ eksik kalır; ay
  toplamı doğru. Düzeltilmez — olaya sonradan tarih yazılmaz.
- **Açık soru:** iade (`refund`) hâlâ ödemenin kasasından düşüyor, o kasa hangi oturumda olursa olsun. İade gerçek
  para çıkışı olduğu için bugünün oturumundan düşmesi doğru, ama kapalı kasaya da yazıyor. Dokunulmadı.

**Kasa ekranı: bugün açık, gerisi PIN'li (8 Ekim — DEPLOY EDİLMEDİ).** OR-117 genişledi. `loadCashMovementsAction`
kilit kapalıyken yalnızca bugünü döndürür ve `{ rows, locked, varsayilanPin }` şekline geçti; Haftalık/Aylık/Yıllık
ve "Önceki günleri göster" PIN diyaloğunu açar (`ReportPinGate` artık `onUnlocked` ile gömülebiliyor). Özet satırı
içinde bulunulan dönemin girenini gösteriyor. `unlockReportsAction` resepsiyonu da kabul ediyor. **Tarayıcıda
denenmedi** — yalnızca typecheck/lint/test; 375·430·768·1280 doğrulaması deploy öncesi yapılmalı.

**Burçin Göknil Kaya (8 Ekim 12:25 — CANLI VERİ YAZILDI, owner talimatı).** Reformer 8 Ders, 08.09 → 08.10
yazılmıştı; owner: *"15'ten başlat, bitişi diğer ayın 15'i."* Önceki paketi 13.09'a kadar sürmüş, bu paketle ilk
dersi 15.09 — başlangıç bir hafta erken girilmiş. Bedeli o sabah ödenmişti: 03:00 taraması paketi kapatıp **3 dersi
yakmıştı**. Şimdi **15.09 → 15.10, aktif, 3 ders**: `adjustCredits` +3 (`correction`; `expired: 3` yerinde duruyor,
`restored: 3` eklendi) → `amendEntitlement` (amended + reactivated). `tools/migration/fix-burcin-goknil-kaya-tarih-2026-10-08.ts`
(+ `tani-…`).
- **Bunun için OR-52 daraltıldı (owner onayı):** süresi dolmuş kredili paket artık yalnızca **içi boşken**
  (`available < 1`) canlanmayı reddediyor. Önce Kredi düzenle, sonra tarihi ileri al.
- **⚠ PANELDE HENÜZ YOK — deploy edilmedi.** Betik çekirdeği yerelden çalıştırdı, veri doğru. Ama Işıl aynı şeyi
  panelden denerse eski kuralla reddedilir ve eski cümleyi görür. Gece deploy'una girecek.
- Üyeye 08.10 sabahı "paketiniz sona erdi" bildirimi GİTMEDİ (olay günlüğünde o güne ait bildirim yok) —
  düzeltilecek bir mesaj yok.

**Nihal Pestil (7 Ekim 21:24 — CANLI VERİ YAZILDI, owner talimatı).** Fitness 3 Aylık (8.500 ₺, hiç ödenmemiş,
16.09'da başlamış) iptal edildi; yerine **Fitness 6 Aylık, 16.09.2026 → 15.03.2027**, anlaşılan 12.750 ₺ (liste
14.000), **12.500 ₺ nakit bugünün kasasına**, 250 ₺ borç açık. Masanın kendi use-case'leriyle, sırayla:
`cancelSale` → `cancelEntitlement` → `sellPackage`. İndirim olayı YOK — fiyat, masadaki "anlaşılan tutar"
alanıyla aynı yoldan yazıldı. Işıl'ın 3 Aylık'ta elle uzattığı bitiş (20.12, +5 gün) yeni pakete TAŞINMADI: yeni
paket ürünün kendi 180 gününü alıyor. `tools/migration/fix-nihal-pestil-6aylik-2026-10-07.ts` (+ `tani-…`).

**Pınar Aslan (7 Ekim, yalnızca tanı — veri yazılmadı).** Işıl "2 kredi görünüyor, 1 olmalı" dedi. Defter tutarlı:
16 − 2 (iptal edilen 8'likte yapılan 10.08 ve 13.08 dersleri) − 14 harcanan + **2 (23.09 19:02, Işıl'ın kendi
"Düzeltme"si)** = 2. +2'nin neyin karşılığı olduğu notta yazmıyor; 1 mi 2 mi doğru, Işıl'dan cevap bekleniyor.
Paket 9 Ekim'de bitiyor. `tools/migration/tani-pinar-aslan-2026-10-07.ts`.

## 🔓 6 Ekim gecesi — izin listesi tamamlandı, ve `soldAt` borcu ÖDENDİ

Owner: *"3 evet olsun 4 ekle deployları yap."*

**İzin listesine iki koruma daha eklendi** ([[OR-118]]):
- **`already_booked`** — aynı kişiyi aynı derse iki kez yazmak. Bedeli var ve masanın bilmesi
  gerekir (yoklamada iki satır, iki kredi tutması); artık bilerek yapılabiliyor ve olay hangi
  korumanın aşıldığını yazdığı için "kazara" ile "bilerek" sonradan ayırt edilebiliyor.
- **Geçmiş ders** — ama YALNIZCA o dal. `session_not_bookable` kodu üç ayrı şeyi birden söylüyor
  (iptal edilmiş ders · backdate yolunda henüz olmamış ders · geçmiş ders); hepsini açmak **iptal
  edilmiş derse** rezervasyon yazmayı da açardı, ki o esneklik değil uydurma kayıt olurdu. O iki
  dal sert ret olarak duruyor. Geçmiş ders için doğru kapı hâlâ **backdating** (paketin o gün
  yürüdüğünü doğrular, krediyi doğru tarihten harcar); bu izin owner'ın istediği kaba araç.

İzin bloğu bu yüzden `decideBooking`'in en başına taşındı — geçmiş ders kontrolü ondan önce
geliyordu, yani `engel()` henüz tanımlı değildi.

**`SellInput.soldAt` eklendi — dört vakanın borcu kapandı.** Burcu · Melisa · Duygu · Esra. Ödemenin
`receivedAt`i verilebiliyordu (ciro nakit esaslı, rapor doğruydu) ama satışın kendi tarihi "şimdi"
kalıyordu: düzeltilmiş satış, yapıldığı günü değil düzeltildiği günü gösteriyordu. Alan OPSİYONEL —
verilmezse `ctx.now`, yani mevcut çağıranların hiçbiri değişmedi; decider saf kaldı, tarih artık
çağıranın verdiği bir girdi. İki sınır testi: verilmezse saat, verilirse o an.

**AÇIK VE YARINA KALDI:** *hiç paketi olmayan üyeye istisna.* Owner "evet" dedi ama bu bir bayrak
değil: `Reservation.entitlementId` zorunlu, `repo.book` paket belgesi yoksa atıyor, ve iptal /
yoklama / kredi iadesi / I-17'nin tamamı o bağın üstünde duruyor. Kredi defterinin taşıyıcı duvarını
değiştirmek demek — ayrı planlanıp getirilecek, gece üstünkörü deploy edilmedi.

## 🧾 6 Ekim — Esra Tepe: 24 Ders iptal, 8 Ders kaldı, kullanılan 3 ders üyede

Owner: *"24 ders iptal olup 8 ders olacak ama bugüne kadar kullandığı kredileri geri vermiyoruz,
onları 8 dersten düşeceğiz, var olan rezervasyonlarını ellemeyeceğiz… ne borçlu ne alacaklı."* +
*"31-08 olarak yine başlatacaksın paketi."*

**Tablo anlatılandan FARKLIYDI, ölçüm gösterdi.** 31 Ağustos'ta tam TERS düzeltme yapılmış:
resepsiyon 8 Ders / 4.200 ₺ yazmış, **11.000 ₺ havale geldiği varsayılarak** 24 Ders / 11.000 ₺
kurulmuş. 6.800 ₺ farkı owner'a sordum — cevap: **"11.000 ₺ hiç gelmedi."** Gerçek tahsilat 4.200 ₺.

**PARA.** 11.000 ₺ ödeme + 24 Ders satışı iptal; 8 Ders / 4.200 ₺ satışı ve tahsilatı **gerçek
tarihiyle** (31.08.2026 19:24:51) yeniden kuruldu → satış `settled`, 4.200 / 4.200 ₺, bakiye **0**.
Ürün ve tutar iptal edilmiş kaydın KENDİSİNDEN okundu, tahmin edilmedi.

**KREDİ — ve bu kararın özü: yeni paket AÇILMADI.** Yeni bir 8'lik pakette kullanılmış 3 dersi
dürüst yazmanın yolu yok: idari azaltma `revoked`a düşer, `consumed` ise *"bir ders bunu aldı"*
demektir. Rebuild, defteri yalan söylemeye zorlardı. Mevcut paketten 16 kredi geri alındı:

```
granted 8 + restored 16 − consumed 3 − revoked 16 = KALAN 5      ( = 8 − kullanılan 3 )
```

`consumed 3` üç dersin gerçekten aldığını, `revoked 16` 31 Ağustos'ta yanlışla eklenen 16'nın geri
alındığını söyler. Paketin kimliği, 31.08 başlangıcı ve 7 rezervasyonun tamamı dokunulmadan kaldı —
betik **açık rezervasyon olmadığını ölçerek** doğruluyor (3 attended, 4 cancelled, **0 booked**).

**ETİKET.** Anlık görüntü 31 Ağustos düzeltmesinden "24 Ders" kalmıştı; owner *"etiketi de düzelt"*
dedi. `productSnapshot` (ürün · ad · kredi 24→8 · liste fiyatı) ve `priceAgreed` (11.000→4.200 ₺)
düzeltildi. **Yeni olay türü eklenmedi:** `entitlement.amended` zaten jenerik bir düzeltme olayı
(from→to + zorunlu sebep, AD-22), yani kalıcı şema eklemesi, golden fixture ve upcaster gerekmedi.

**İKİ ALANA BİLEREK DOKUNULMADI**, gerekçesi olayın içinde yazılı:
- **Süre 90 gün kaldı** (31.08 → 29.11). 8 Ders ürünü **30 günlük**; eşitlemek paketi 30.09'da
  bitmiş sayar ve üyenin **kalan 5 kredisini yakardı**. Etiketi düzeltmek, üyeye ders kaybettirmek
  değildir — ve `validUntil` ile `validForDays: 90` böylece tutarlı kalıyor.
- **`dailyReservationLimit` null kaldı.** 8 Ders ürününde 1; etiket düzeltmesinin yan etkisi olarak
  üyeye yeni bir kısıt getirmek, istenmeyen bir kural değişikliği olurdu.

**İLERİSİ İÇİN İKİ NOT:**
1. **Üst düzey `productId`/`policyRef` 31 Ağustos'tan beri 8 Ders'i gösteriyordu; geride kalan tek
   şey `productSnapshot`tı.** Bir ürün düzeltmesinden sonra snapshot'ın ayrı kalıp kalmadığı
   KONTROL EDİLMELİ — ekran ve raporlar snapshot'ı okuyor.
2. **`SellInput`'ta `soldAt` yok — bu DÖRDÜNCÜ vaka** (Burcu · Melisa · Duygu · Esra). Ciro
   ödemenin tarihinden doğru yazılıyor ama satışın "satış anı" bugün görünüyor. Bu belgede
   "üçüncüde eklenmeli" yazıyordu; artık geciken bir borç.

**KENDİ HATAM, kayda geçsin:** önce "snapshot'ı düzelten desteklenen bir işlem yok" dedim, sonra
`decideSyncSnapshotToProduct`u bulup bunu geri aldım, sonra kaynağını okuyunca ilk cevabın doğru
olduğu çıktı — o fonksiyon farklı bir `productId`yi `operation_not_applicable` ile reddediyor ve
yalnızca `category`/`serviceIds` eşitliyor. **Ders: dosya adına göre değil, DAVRANIŞA göre ara.**

## 🔔 5 Ekim — kapanmış linke gelen ödeme artık BAĞIRIYOR (owner: *"emniyeti yap"*)

Merve Parladı vakasının kök sebebi kapandı. `decideCallbackResult`un ilk dalı iki farklı şeye
hizmet ediyordu ve ikisi aynı sessiz `return`'e gidiyordu:

| Gelen | Eskiden | Şimdi |
|---|---|---|
| `paid` intent'e tekrar bildirimi (PAYTR 720× dener) | sessiz no-op | **sessiz no-op** — yalancı alarm yok |
| `expired`/`cancelled`/`failed` intent'e DOĞRULANMIŞ başarı | sessiz no-op | `failureReason: paid_after_terminal` + `payment_intent.flagged` + **`logger.error`** |

**Durum bilerek TERMİNAL bırakılıyor, `manual_review`a taşınmıyor.** Sebep ölçüldü: `manual_review`
terminal değil, yani PAYTR'ın sonraki denemesi akışa yeniden girip otomatik tamamlardı — ve ödeme
yazma yolu `tx.set` kullanıyor (`create` değil), yani **aynı ödeme kimliği ikinci kez yazılabilir**.
Çifte tahsilat riskini açmak, sessizliği kapatmaktan pahalı. Çözüm insanda kalıyor.

**Olay BİR KEZ yazılıyor:** işaret `failureReason`da duruyorsa tekrarı yazılmıyor. Yoksa 720 deneme
720 olay ve 720 alarm demekti.

**DEPLOY AYRI:** bu kod `apps/functions`ta (PAYTR'ın gerçekten çağırdığı kopya). `main`'e push onu
canlıya ALMIYOR — App Hosting ile Cloud Functions ayrı deploy ediliyor. Push edip functions'ı
deploy etmemek, emniyeti ölü kod bırakır.

**Hâlâ açık olan:** koddaki break-glass ucu terminal bir intent'i settle EDEMİYOR (o da aynı
`completePaidIntent`i çağırıyor). Merve tarihli betikle düzeltildi; bir dahaki vakada da yol bu.

## 🧱 4 Ekim — "adminin dediğini her türlü yap": izin listesi genişledi ([[OR-118]])

Owner: *"bu tür şeylerde adminin dediğini her türlü yap, logla sadece — bu esnekliğimizi azaltıyor."*

2 Ekim'de çıkan istisnayı fazla dar kurmuşum: kontenjan, kategori duvarı ve hizmet kapsamını "kural değil fizik" diye
aşılamazlar arasına koymuş, paketin durumunu da yalnızca `expired` için açmıştım. Üçü de açıldı. `ExemptableGuard`
artık kontenjanı, kategori duvarını ve hizmet kapsamını da içeriyor; paketin durumu ne olursa olsun (iptal edilmiş ·
dondurulmuş dahil) izin kapıyı açıyor ve hangi durumdaki pakete yazıldığı olaya düşüyor.

**Aşılmayan iki şey kaldı** ve ikisi de esneklik değil kayıt hatası olurdu: aynı kişiyi aynı derse iki kez yazmak, ve
geçmiş ders (kendi kapısı var — backdating). Adı yazılı başka bir üyenin özel dersi de dışarıda.

**Seçenek listesindeki iki süzgeç kalktı.** Ekran yalnızca aktif/süresi dolmuş ve kategorisi uyan paketleri
gösteriyordu, yani domain'in artık kabul ettiği seçenekleri saklıyordu. Her satır paketin DURUMUNU yazıyor.

**VE ASIL HATA BURADAYDI:** owner "yine olmadı" dediğinde sebebi ölçtüm — **üye kartındaki rezervasyon yolu
(`member-workspace-screen.tsx`) istisna diyaloğuna hiç bağlanmamıştı.** Ders paneli ve hızlı rezervasyon uyarıyı
açarken, aynı rezervasyon üye kartından sessizce "açılamadı" diyordu. Üç kapı vardı, ikisini bağlamıştım. Ders:
bir özelliği "canlıda" demek, kullanıcının gerçekten kullandığı kapıda çalıştığını görmek demektir.

**ÜÇÜNCÜ ÖLÇÜM (4 Ekim, `build-2026-10-04-001` rollout'u) — döngü baştan sona görüldü.** Rollout
servis katını **11:24'te 0'a düşürdü**, guard **11:30'da 1'e geri koydu**; kendi on dakikalık turunun
içinde. Yani bir deploy'dan hemen sonra katı 0 görmek **NORMAL** ve kendi kendine düzeliyor.

**Bu yüzden deploy sonrası yapılacak doğru şey, guard'ın turunu BEKLEMEKTİR** — elle
`gcloud run services update --min-instances=1` çalıştırmak değil: o ayrıca yeni bir revizyon doğurur
ve açık sekmeleri kırar, yani olmayan bir arızayı "düzeltirken" gerçek bir kesinti üretir.

## 🙋 2 Ekim — engele rağmen rezervasyon: uyarı çıkıyor, karar masada ([[OR-118]])

Owner: *"Üyenin paketinin tarihi bitiyor, biz bitse de inisiyatif kullanıp süre dışındaki bir yere rezervasyon
yapmak istiyoruz… paketi yok ya da başka engeli varsa uyarı olarak çıkarsın, yine de 'kabul et rezervasyon yap'
derse yapsın. Kredisi 0 ise eksiye gitmesin, ya da paketin tarihi bittiyse kredisi varsa kredisi bu derse istinaden
düşsün, üye de bunu görsün."* Netleştirmeleri: **(1b)** kredi 0'da deftere dokunulmaz, **(2)** kredi varsa her zaman
düşer ve *"uyarı vermesi yeterli, bir engel koyma"*, yetki **patron + resepsiyon**.

**Ne yapıldı.** `decideBooking` artık `creditExemption: { reason }` alıyor. Sebep boşsa izin HİÇ açılmaz
(`reason_required`). Aşılabilir korumalar `ExemptableGuard` ile **kapalı bir liste**; takılan ilk koruma kaydedilip
geçiliyor ve rezervasyonun yanına **`reservation.credit_exempted`** olayı yazılıyor (hangi koruma aşıldı · kredi
düştü mü · o anki bakiye · paketin durumu · sebep). Engel gerçekten aşılmadıysa olay yazılmıyor — aynı karar bir
müdahale değil. Kredi kararı tek satıra indi: **alınacak hak varsa alınır, yoksa sayaçlar hiç oynamaz.** İzinsiz
yolda bu ifade eskisinin birebir aynısı, yani normal rezervasyonun davranışı zerre değişmedi.

**Ekranda.** İki rezervasyon kapısı da (ders paneli · hızlı rezervasyon) artık aynı yoldan geçiyor ve tıkandığında
masaya sırayla iki soru soruyor: **önce yanan hak** ([[OR-54]] — daha azını yapar, üyenin kendi hakkını
kullandırır), **sonra inisiyatif**. Uyarı kutusu engeli adıyla söylüyor, her paketin yanında *"1 ders düşecek"* ya da
*"kredi düşmeyecek"* etiketi tıklamadan önce görünüyor, sebep alanı zorunlu. Yetkisi olmayan (eğitmen) istisna
seçeneğini hiç görmüyor — server action `EXEMPT` listesiyle ayrı: `OPS`u kullanmak, ajandayı genişletmiş olmanın yan
etkisi olarak bu yetkiyi de sessizce genişletmek olurdu.

**Yanda düzelen bir şey:** yanan hakla rezervasyonda olaya `creditsAvailableAfter: -1` yazılıyordu — defterde hiç var
olmamış bir bakiye. Çağıran katman yanan haktan birini geri verip tuttuğu için doğru sayı 0; artık 0 yazıyor.

**Kanıt.** 13 yeni domain testi (yarısı izni DOĞRULUYOR, yarısı SINIRLIYOR), golden fixture
`reservation.credit_exempted.v1.json`, ve **gerçek veritabanının üstünde iki emülatör testi** — çünkü aynı
özelliğin bir önceki hâli altı domain testiyle yeşil görünürken canlıda bir kez bile çalışmamıştı ve iki kopukluk da
katmanların ARASINDAydı. Emülatör testi `creditEffect` iddiasıyla yetinmiyor, **sayaçlara bakıyor:** kredisi 0'da
`held`/`consumed`/`restored` hiç oynamıyor ve `available` 0'da kalıyor (eksiye gitmiyor); süresi dolmuş pakette
`restored 1 / held 1 / expired 3` ve paket diriltilmiyor.

**BİLİNÇLİ OLARAK YAPILMAYAN:** *"paketi yok"* hâli. Rezervasyon her zaman bir pakete bağlı (`entitlementId`
zorunlu, `repo.book` paket belgesi yoksa atıyor) ve iptal/yoklama/kredi iadesi/I-17 o bağın üstünde duruyor.
Paketsiz rezervasyon, kredi defterinin taşıyıcı duvarını değiştirmek demek — owner'a sorulacak ayrı bir karar.
Owner'ın anlattığı iki somut durum paketin üstüne yazılarak çözülüyor.

## 💬 2 Ekim — Sohbetler ekranı: telefon göründü, kalıcı not geldi

Owner: *"Sohbetleri gördüm ama telefon numarasını göremedim, ekle lütfen"* ve *"kalıcı not için ayrı
bir yer koy."*

**Telefon.** Numara ekrana kadar hep geliyordu ama yalnızca **ad boşsa** yazılıyordu — yani adı bilinen
herkeste gizliydi. Oysa bu ekranda numaraya en çok ihtiyaç duyulan an, kimin olduğunu bildiğin an:
arayacaksın. `tel:` bağlantısı olarak konuldu; okunacak bir metin değil, basılacak bir düğme.

**Kalıcı not — neden AYRI bir yer.** Bugüne kadar bir lead hakkında yazılan tek not panodaki TİK
NOTUydu ve o bilerek geçici: tiki geri alınca not da siliniyor, çünkü işi "bu işi kapattım, şöyle
oldu" demek. Masanın tutmak istediği başka bir şey var: kişinin kendisi hakkında kalıcı bir cümle
("fiyatı yüksek buldu, Ocak'ta tekrar ara").

**Sohbet belgesinin üstünde bir alan DEĞİL, ayrı koleksiyon** (`conversationNotes/{telefon}`). Sebep:
webhook her gelen mesajda sohbeti bellekteki nesnesiyle baştan yazıyor; bilmediği bir alan bugün
hayatta kalır ama bir sonraki düzenlemede sessizce düşebilir. **Notun kaderi, onu hiç tanımayan bir
fonksiyonun dikkatine bağlı olmamalı.** Telefona göre anahtarlandı — lead'lerin çoğunun üye kaydı yok.

**Kurallara eklendi ve dağıtıldı:** `conversationNotes` artık `serverOnly()` listesinde. İçinde
stüdyonun o kişi hakkındaki kendi değerlendirmesi var — masanın yazdığı, müşterinin görmediği cümle.

**İki küçük karar, ikisi de bilerek:** ekle/düzenle/sil tek kapıdan geçiyor, **boş metin siler** (iki
ayrı eylem, iki yetki kontrolü ve iki kez unutulabilecek bir kural demekti); ve not **beş saniyelik
yoklamaya bağlanmadı** — bağlansaydı masadaki kişi yazarken kutusu her beş saniyede bir üstüne
yazılırdı. Not yalnızca sohbet değişince ve kaydettikten sonra okunuyor.

## 🚀 2 Ekim gecesi — bugün çıkanlar canlıda

Canlı sürüm **`studio-yonetim-build-2026-10-02-003`**, 21:30'da trafiği aldı; kat 21:40'ta geri kondu
(koruyucunun sekizinci onarımı, 10 dk). Ölçüldü, varsayılmadı.

Bugün inenler: Notlar raporunda **telefon sütunu** · pano lead listesinin **kampanyaya** bağlanması ve
üç gün kuralının kalkması · **yanan hakla rezervasyon** düzeltmesi (bir aydır ölüydü) ve onun uçtan uca
testi.

**Fonksiyonlar yeniden dağıtılmadı, bilerek:** düzeltme `packages/core` içinde ama o yolu kullanan şey
panelin Server Action'ı. Zamanlanmış işler ve tetikleyiciler bu koda dokunmuyor, dolayısıyla
`firebase deploy --only functions` gerekmedi.

**Owner'ın kararını bekleyen iş:** kredisi HİÇ olmayan üyeye "yine de rezerve et" diyebilmek. Tasarım
hazır (rezervasyon olur, kredi hiç hareket etmez, ayrı bir olay + ZORUNLU sebep — geç iptaldeki
`reservation.credit_decided` emsali). Beklenen tek cevap: bu yetki yalnızca owner'da mı olsun, yoksa
resepsiyon da mı kullanabilsin? Kuralı esnetme yetkisi kuralın kendisinden güçlüdür; sorulmadan
verilmiyor.

## 🧨 2 Ekim — "yanan hakla ders rezerve et" özelliği bir aydır HİÇ çalışmıyormuş

Owner yeni bir şey istedi: *"Paketin tarihi bittiyse kredisi varsa kredisi bu derse istinaden
düşsün."* Haritayı çıkarınca ortaya çıktı ki bu özellik **1 Eylül'de yapılmış ve onaylanmış** —
diyaloğu (`expired-credit-dialog.tsx`), eylemi, telafi kaydı, hatta altı domain testi var.
**Çalışan tek şey yoktu.**

**İki ayrı kopukluk, ikisi de sessiz:**

1. **Bayrak karar fonksiyonuna hiç geçmiyordu.** `bookReservation`, `decideBooking`'e yalnızca
   `{ reservationId, memberId, memberSnapshot }` veriyordu; `honourExpiredCredit` yoldaydı ama
   argümana konmamıştı. Karar bayrağı göremeyince süresi dolmuş paketi `entitlement_not_active` ile
   reddediyor, bir alttaki "yanan hakkı geri ver" dalına hiç ulaşılamıyordu.
2. **Bayrak geçse bile kredi kapısı kapalıydı.** `decideExpire` süre dolarken kalan hakkın TAMAMINI
   `expired` kovasına yakıyor, yani süresi dolmuş her pakette `available` tam olarak 0. Bayrak iki
   kapıyı açıyordu ama `insufficient_credits` yerinde duruyordu — ret kalkmıyor, adı değişiyordu.

**Ölçüldü, tahmin edilmedi:** üretimde yanan hakkı olan 33 paketin **33'ünde de `available = 0`**.

**Testler neden yakalamadı — asıl ders bu.** Domain testi yeşildi ve öyle kalacaktı, çünkü kurgusu
`restored: 3` taşıyordu: gerçekte hiç oluşmayacak bir defter. Yani test, özelliğin çalıştığını değil,
kendi kurgusunun çalıştığını kanıtlıyordu. Fixture gerçeğine çevrildi (expired 3, restored 0) ve
"hiç dersi kalmadan süresi dolmuş paket yine reddedilir" testi aynen duruyor.

**Düzeltildi:** bayrak artık `decideBooking`'e geçiyor; bayrak açıkken kredi kapısı "elinde duran
hak" yerine **geri verilebilir hakka** bakıyor (`available + expired`). Kova tüketilmiyor, yalnızca
sayılıyor — defteri hareket ettiren tek yer yine çağıran katman, kayıtlı bir `correction` ile.

**Açık kapatıldı: artık uçtan uca testi var** (`apps/functions/test/integration/expired-credit-booking.test.ts`).
Gerçek veritabanının üstünde: paket 100 gün önce alınıp 90 günlük veriliyor, `expireEntitlement` ile
gerçekten süresi doldurulup `available = 0` olduğu DOĞRULANIYOR, sonra bayraksız rezervasyon reddediliyor
ve bayrakla kabul ediliyor. Defter de kontrol ediliyor: `restored 1`, `held 1`, `consumed 0`, `expired`
kovası **dokunulmadan 3**, paket hâlâ `expired` — bir ders için bir hak, paket dirilmiyor.

Emülatör takımı artık **7 dosya / 46 test**. Bu test olsaydı hata bir ay önce yakalanırdı; şimdi
yazıldı çünkü aynı sınıftan bir kopukluk (iki katman arası, ikisinin de kendi testi yeşil) başka
yerlerde de olabilir.

## 📣 2 Ekim — pano lead listesi artık KAMPANYAYA bakıyor, "son 50 sohbet"e değil

Owner: *"Genel görünümdeki WP lead altına tüm WP lead'ler gelsin… en son başlatılan reklam kampanyası
buraya gelsin, eski kampanyalar gelmesin, en güncelden sırala."* Ve soruldu, cevabı net: *"hepsi
gelsin, üç gün kuralı da kalksın."*

**İki kural değişti:**

1. **Sınır artık reklam dönemi.** Eskiden "en son 50 sohbet" okunuyordu — bu ne bir kampanyadır ne de
   bir liste: sohbet trafiği arttıkça pencere daralıyor, kampanyanın ilk günlerinde yazanlar sessizce
   düşüyordu. Artık `getCurrentAdPeriod` okunuyor ve `lastAt >= dönem başlangıcı` olanlar geliyor
   (limit 300). Pano, Sohbetler ekranının ve satış hunisinin baktığı AYNI döneme bakıyor. Dönem
   tanımlı değilse eski davranış sürüyor — uydurma bir sınır koymaktansa en son 50.
2. **Üç gün kuralı kalktı.** "Bilgi alıyor" aşamasındaki ve son üç gün içinde yazmış kişi artık
   listede. Eski gerekçe ("dün yazana dönüş yapın demek erken") owner'ın kararıyla düştü: kimin
   aranacağına o karar veriyor, liste ona karar verdirmiyor. `sessiz` hâlâ hesaplanıyor ama yalnızca
   ETİKET ve SIRALAMA için.

Değişmeyenler: aşaması olmayan ve kimsenin beklemediği sohbet yine listelenmiyor (o bir lead değil);
sıralama en güncelden eskiye; tiklenen satır 3 gün susuyor ve notuyla geri geliyor.

**Bilinen açık, bu değişiklikle büyüdü:** webhook, tanınan bir ÜYE için lead yaratmıyor ama `stage`
yazmaya devam ediyor — yani bir üyenin sohbeti panoda lead gibi görünebilir. Üç gün filtresi bunu
kısmen örtüyordu. Düzeltmesi lead listesine bir üye kontrolü eklemek; owner'a sorulacak.

## 📒 2 Ekim — Notlar raporunda telefon sütunu, ve dünkü betiğin bıraktığı iz

Owner: *"Raporlarda notlara bir de telefon kolonu ekle."* Sebebi açık: notu okuyan kişinin bir sonraki
hareketi genellikle o kişiyi ARAMAK, ve ad tek başına bunu yaptırmıyordu — numara başka bir ekranda
aranıyordu.

**Yapıldı.** `Notlar` raporu artık `Tarih · Yazan · İş · İlgili · Telefon · Not`. İki kaynak, ikisi de
zaten elimizdeydi: `wa:{telefon}` kaydında numara **kimliğin kendisi**, `{tür}__{memberId}` kaydında
üyenin telefonu. Çözülemeyen satır `—` kalıyor — uydurulmuş bir numara, boş hücreden kötüdür.

**Dünkü Melisa betiğinin bıraktığı iz — kayda geçiyor.** Betik `pnpm tsx` ile çalıştırıldı ve `tsx`
TİP KONTROLÜ YAPMIYOR. Bugün `pnpm check` hatayı gösterdi: `Discount.grantedBy` zorunlu, betikte
yoktu. Yani yeniden kurulan satışın indirim satırında **"indirimi kim verdi" bilgisi yok**. Para
doğru (brüt 13.200 · net 13.000 · ödenen 13.000), eksik olan yalnızca atıf.

**Veri DÜZELTİLMEDİ, bilerek:** düzeltmek üçüncü bir iptal + yeniden kurma turu demek, o da satışın
tarihini ikinci kez bu güne kaydırırdı. Bir atıf alanı için doğru bir satışı yeniden kurmak, kötü
takas. Betik düzeltildi ki bir dahaki sefere doğru yazsın.

**Ders, ve bu daha pahalıya patlayabilirdi:** bir break-glass betiği yazıldığı gibi değil, **`pnpm
check`ten geçtikten sonra** çalıştırılır. `tsx` çalıştırır ama doğrulamaz.

## 🗓️ 1 Ekim — iki ödeme yanlış güne yazılmıştı

Owner: *"Duygu Üzülmez bugün ödeme yaptı ama sistemde daha önce görünüyor, onu bugüne al. Melisa Gök dün KK ile
ödeme yaptı fakat bugünde görünüyor."*

**Melisa Gök — YAPILDI** (`fix-melisa-gok-odeme-tarihi-2026-10-01.ts`). Ödeme 13.000 ₺ · kredi kartı · 1 Ekim
16:09 kayıtlıydı; para 30 Eylül'de girmiş. Ödeme iptal → satış iptal → ikisi de **30 Eylül 16:09** ile yeniden
kuruldu. 200 ₺ hediye indirimi birebir taşındı (brüt 13.200 → net 13.000): indirimi düşürüp net fiyattan satmak,
verilen şeyi kayıttan silerdi. **Kasa etkisi yok** — kart ödemesi, `drawerId: null`, ve `voidPayment` kasa deltasını
yalnızca `cash`/`pos` için yazıyor. Doğrulandı: eski kayıtlar `cancelled`/`voided`, yeni ödeme 30 Eylül, tahsis tam.

**Bilinen ve kabul edilen yan etki:** `SellInput`'ta satış tarihi alanı YOK — `soldAt` her zaman saatten geliyor.
Yani yeniden kurulan satış "1 Ekim 22:54" görünüyor. Ciro nakit esaslı (`receivedAt`) olduğu için rakamlar doğru;
kayan tek şey satışın yazılma anı. Burcu Akça vakasında da aynısı olmuştu. Elle `soldAt` yazmak seçenek değil
(üretim verisi elle düzenlenmez) — gerçek çözüm `sell`'in bir satış anı kabul etmesi olurdu, ve bu artık iki vakada
karşımıza çıktı.

**Duygu Üzülmez — YAPILDI** (`fix-duygu-uzulmez-odeme-tarihi-2026-10-01.ts`), ama **farklı bir yolla**. Soruldu ve
owner netleştirdi: *"1 a"* — paket 16 Eylül'de alındı, parası bugün ödendi. Yani satış DOĞRU tarihte; yanlış olan
yalnızca tahsilatın günü.

**Melisa'nın yolu burada yanlış olurdu.** Satışı yeniden kursaydım `soldAt` saatten gelir ve satış 16 Eylül'den bu
geceye kayardı — bir yanlışı düzeltirken ikincisini yazmak. Onun yerine: ödeme iptal edildi, **aynı satışa** bugün
tarihli yeni bir nakit tahsilat yazıldı (`allocateTo` ile hedef açıkça verildi; boş bırakılsaydı "en eski borç"
kuralı işler ve para başka bir satışa gidebilirdi — [[OR-37]]).

**Kasa etkisi owner'a önceden soruldu ve onaylandı** (*"evet, doğru"*): 11.000 ₺ nakit, 16 Eylül'ün gün sonundan
çıkıp bugünkünün içine girdi. 16 Eylül kapatılmış ve sayılmış bir gündü; bilerek değiştirildi.

**Kasa BAKİYESİ ise net sıfır değişti ve bu ölçüldü** (önce 0, sonra 0): `voidPayment` nakit ödemenin kasasından
−11.000 yazıyor, `collect` aynı kasaya +11.000. Kasa belgesi günler arasında yeniden kullanıldığı için bugünün
sayımı bozulmuyor — raporlar tarihe bakar, bakiyeye değil.

**Doğrulandı** kayıttan: eski ödeme `voided`, tahsisi sıfır; yeni ödeme 1 Ekim tarihli, 11.000 ₺ tahsis edilmiş;
**satış hâlâ 16 Eylül 14:01, `settled`.**

**İki vakanın ortak dersi:** `sell` bir satış anı kabul etmiyor. Melisa'da bunun bedeli ödendi (satış bu geceye
kaydı), Duygu'da ise yolu değiştirmek zorunda bıraktı. Üçüncü kez karşımıza çıkarsa `SellInput`'a `soldAt`
eklemek doğru iş olur.

## 🔐 30 Eylül — raporlar artık PIN ile açılıyor ([[OR-117]])

Owner raporları resepsiyondan saklamak istedi. **Ölçüm önce geldi ve isteği yeniden tanımladı:** resepsiyonun kendi
hesabı `/reports`'u zaten açamıyor. Korunan şey rol değil, **açık bırakılmış owner oturumu** — makinenin başına geçen
kişi. Doğru araç bu yüzden bir PIN.

**Kurulan:** altı haneli PIN, on beş dakikalık kilit, **dört rapora özel** — satış · tahsilat · gün sonu · kasa.
Kilit `loadReportAction` içinde rapor bazında aranıyor; ekranın kendisi, öteki raporlar, tarih aralığı ve kategori
düğmeleri eskisi gibi açılıyor. Ayarlar → Genel'de yalnızca "değiştir" var; PIN hiçbir yerde gösterilmiyor.
Değişiklik e-postayla bildiriliyor ve kaydı tutuluyor; **PIN ne loga ne e-postaya yazılıyor.**

**SAHADA DOĞRULANDI (owner, 30 Eylül akşamı, sürüm `-006`).** Owner gizli sekmede denedi ve iki yönü de
raporladı: **Satış raporu PIN sordu**; **Rezervasyon raporu sormadan açıldı**; PIN girildikten sonra **Tahsilat,
Gün sonu ve Kasa** aynı pencerede sormadan açıldı. Yani kilit hem çalışıyor hem de yalnızca istenen dört raporda —
asıl risk fazla kilitlemekti ve o da ölçüldü.

**Kapsam bir kez genişleyip geri alındı — ve bu kayıt duruyor.** Ara sürümde kilit bütün rapor ekranına, sonra
Analiz/AI Rapor/Patron/Bordro'ya ve panodaki para kutularına yayılmıştı. Owner: *"sadece raporların içindeki satış,
tahsilat, gün sonu ve kasa raporunu kapat, başka hiçbir yere dokunma, eskisi gibi yap."* Üç commit `git revert` ile
geri alındı; PIN altyapısı, ayarlar kartı ve `secrets` kural düzeltmesi yerinde kaldı. **Ders:** bir güvenlik
özelliğinin ölçüsünü korunanın değeri değil, korunmayanın maliyeti belirler — sahibinin kendi panelini
kullanamaz hale geldiği bir kilit, çözdüğünden fazlasını bozar.

**Bu iş bir güvenlik açığı kapattı ve bunu ayrıca not etmek gerek.** PIN'in doğal yeri `settings` görünüyordu.
`firestore.rules`'un son kuralı `desk()`e — yani owner + RESEPSİYON — bütün koleksiyonları okutuyor ve `settings` o
listede değildi. PIN özeti oraya konsaydı, tam da engellemek istediğimiz kişi onu istemci SDK'sıyla okur ve altı
haneyi saniyeler içinde denerdi. Yeni bir `secrets` koleksiyonu açıldı ve sunucuya-özel listeye eklendi. Özet HMAC
(alan ayrımlı), düz sha256 değil — altı hane bir sözlük kadar küçüktür.

**Açılış PIN'i owner'ın verdiği değer.** Belgeye önceden YAZILMIYOR: yazılsaydı "hiç değiştirilmedi" ile
"değiştirildi ve tesadüfen aynı" ayırt edilemezdi. Değiştirilmediği sürece hem kilit ekranı hem ayarlar kartı
bunu uyarı olarak söylüyor — değeri asla.

**⚠️ Kurallar ayrı dağıtılır:** `firestore.rules` App Hosting derlemesiyle gitmez, `firebase deploy --only
firestore:rules` gerekir. Bu yapılmazsa panel yeni davranışı gösterir ama `secrets` koleksiyonu hâlâ resepsiyona
okunur durumda kalır.

## 📊 30 Eylül — satış raporu paket dağılımına göre süzülüyor

Owner: *"Pilates 01.09–30.09 arası ne kadar satış olmuş, aynı şekilde fitness, hibrit ve pt. Önemli
hatırlatma: hibriti tek ele al, içindeki pilates ve fitness'ı diğerlerine ekleme, o kendi başına bir
paket."*

**Yapıldı:** satış raporuna `Kategori` sütunu ve tarih aralığının altına **Tümü · Pilates · Fitness ·
Hibrit · PT** düğmeleri. Süzme **sunucuda**: özet cümlesindeki "kaç satış, ne kadar anlaşıldı, ne
kadar tahsil edildi" rakamları da seçilen kategoriye ait. İstemcide süzseydik tablo daralır, başlık
olduğu gibi kalırdı — okuyana yanlış rakam söyler.

**Hibrit kuralı koda geçti.** Demet olup olmadığı KATALOGDAN okunuyor (bileşeni var mı), adından
değil — ve demetin kendi `category` alanı yanıltıcı, ürün formu onu `pilates_group` yazıyor. Bileşenler
pilates/fitness kovalarına dağıtılmıyor. Aynı kural üye filtrelerinde zaten vardı ([[OR-105]]).

**İki kenar durum, sessizce yutulmadı:** tek satışta iki kategori varsa `Karışık` yazıyor (birini
seçmek o satışı diğerinin toplamından düşürmek olurdu); katalogda bulunamayan satır (perakende, elle
yazılmış satış) `—` kalıyor ve hiçbir kategoriye sayılmıyor.

**Sütun düzeni değişti:** `Kategori`, `Ürünler`in yanına girdi, para sütunları birer sağa kaydı.
Ekran sütunu ADIYLA buluyor, o yüzden tek güncellenen yer `build.test.ts` indeksleri oldu.

**Kategori satışın üstünde yazmıyor** — satır yalnızca `productId` taşıyor, kategori katalogda. O
yüzden eşleme sunucuda kuruluyor ve `buildSales`a hazır geliyor; o fonksiyon saf kaldı.

## 💳 29 Eylül — nakit fiyatına kurulan satış, kartla tahsil edilince 1.000 ₺ "alacak" doğurdu

Owner: *"Burcu Akça daha önce nakit verecek diye nakit demişler ama KK ile ödeme almışlar bugün.
8.500 değil, KK ile 9.500 tahsil ettik. Şu an nakit göründüğü için 1.000 TL alacaklı görünüyor ama
doğrusu alacak falan yok."*

**Ölçüldü (tahmin değil):** satış 15 Eylül'de **8.500 ₺** (nakit fiyatı) kurulmuş ve `settled`;
ödeme bugün 11:55'te **9.500 ₺ · kredi kartı**. Ödemenin 8.500'ü satışa tahsis edilmiş, **1.000 ₺
boşta** kalmış — panelde "üye alacağı" diye görünen şey buydu.

**Bu, 4 Eylül'de kapatılan kart-farkı hatasının tekrarı DEĞİL.** Orada satış kart farkını hiç
içermiyordu. Burada satış doğru kurulmuştu — *nakit için*. Değişen şey **ödeme yöntemiydi**, ve
yöntem satıştan sonra değişince satış kendini güncellemiyor.

**Neden iptal + yeniden kurma:** kapanmış bir satışın tutarını yerinde artıran bir işlem yok
(`finance.ts`: sell · collect · voidPayment · refund · cancelSale · discountSale — **indirim var,
zam yok**, ve bu doğru). Boştaki tutarı sonradan yeni bir satışa bağlayan yol da yok: tahsis yalnızca
ödeme alınırken kuruluyor. Katalogda "kart farkı" ürünü yok ve AD-41 gereği uydurulmadı.

**Yapıldı** (`tools/migration/fix-burcu-akca-kart-farki-2026-09-29.ts`, owner onayı): ödeme iptal →
satış iptal → ikisi de 9.500'den yeniden kuruldu → aboneliğin anlaşılan tutarı 9.500. **Ödemenin
tarihi korundu** (ciro nakit esaslı, `receivedAt`). Kasa etkilenmedi: kasa şartı yalnızca `cash` ve
`pos` için işliyor, bu bir kart ödemesi.

**Doğrulandı** kaydın kendisinden: eski satış `cancelled`, eski ödeme `voided`, yeni satış 9.500
`settled` ve AYNI aboneliğe bağlı, boşta para yok.

**Bilinen yan etki:** satış bugün yeniden kurulduğu için *satışın* tarihi 15 Eylül'den 29 Eylül'e
kaydı. Ciro tarihi ödemeye bağlı olduğundan rakamlar doğru; kayan şey yalnızca "satış ne zaman
yazıldı".

**"Bir daha olmasın" — aynı gün yapıldı (owner onayı).** Akış haritası çıkarıldı ve boşluk
doğrulandı: `collect` ürünü de fiyat ayarını da hiç okumuyor, `Sale` üzerinde "hangi fiyat esasına
göre kuruldu" diye bir alan yok, ve panelde bu uyuşmazlığı fark eden tek bir yer bile yoktu.

İki nokta kapatıldı:

**1) Paket kartındaki tahsilat kutusu** (`subscriptions.tsx` · `MoneyBlock`): yöntem nakit dışıysa ve
o ürünün kart farkı varsa, kutu paketin tutarını ve farkı yazıyor, yanına da **"Paket tutarına kart
farkını ekle (+X ₺)"** düğmesi koyuyor. Düğme `amendSubscriptionAction` ile fiyatı yükseltiyor —
**tutarı kendiliğinden şişirmiyor**, çünkü fazla tutar hatanın kendisi. Doğru sıra: önce fiyat, sonra
tahsilat. Otomatik değil: fark her zaman geçerli değil (pazarlık, indirim, ya da zaten kart
fiyatından kurulmuş paket), karar masanın.

**2) Cari Hesap tahsilat kutusu** (`account-panel.tsx`): girilen tutar kalan borcu aşıyorsa ve yöntem
nakit değilse, **kaç lira fazla olduğunu** ve fazlanın satışa yazılmayıp üye alacağı olarak
kalacağını söylüyor. Orada ürün bilgisi yok, o yüzden düzeltme değil uyarı — ve engel değil, çünkü
fazla tahsilat meşru da olabilir.

Hâlâ açık, ama bugünün işi değil: `Sale` bir fiyat esası taşımıyor. Taşısaydı bu kontrol UI'da değil
domainde olurdu. Şema değişikliği owner kararı ([[CLAUDE.md]] — event/şema owner'ın).

**Yan bulgu — aynı gün düzeltildi (owner onayı).** Paket kartındaki tahsilat `saleId`
göndermiyordu, yani para **en eski borçtan** mahsup ediliyordu: iki açık paketi olan bir üyede B
paketinin kutusundan tahsilat alınca para A'ya gidiyor, ekran "tahsil edildi" diyor, B'nin borcu
duruyor ve kimse yanlış bir şey yapmamış görünüyordu. Cari Hesap'taki satır düğmesi bunu zaten
doğru yapıyordu. Artık para üstünde durulan pakete yazılıyor; `saleId` yoksa (satışı olmayan
aktarılmış paket) eski davranış sürüyor — uydurulacak bir satış yok.

## 📉 29 Eylül — Cloud Alerting'in bildirdiği `onEventCreated` hatası: iki işlem, tek belge

Owner bir Google Cloud uyarı e-postası iletti: `onEventCreated` 28 Eylül 13:47'de (TRT) ERROR
yazmış. **Alarm doğru çalışmış** — kurulma sebebi tam olarak buydu.

Loga bakınca bizim sarmalayıcı mesajımız çıktı (*"projection failed — rebuild will heal it"*), ama
altındaki gerçek hata şu: **`ABORTED — cross-transaction contention`** (Firestore kodu 10).

**Sebep yapısal:** o günün BÜTÜN olayları — giriş, rezervasyon, ödeme — tek bir `days/{tarih}`
belgesine yazıyor. Yoğun bir dakikada iki işlem çakışıyor, Firestore birini iptal ediyor, ve SDK'nın
varsayılan deneme sayısı tükenince hata "geçici değil" diye sınıflandırılıp fırlatılıyor.

**Ne kayboldu, ne kaybolmadı:** olay kaydı sağlam — tetikleyici onu yutmuyor, catch yalnızca
projeksiyonu sarıyor. Kaybolan şey o olayın **günlük sayaca eklenmesi**: panodaki bir sayı bir eksik
kalıyor ve `pnpm projections:rebuild` çalışana kadar öyle duruyor.

**Ölçüldü:** 7 günde **5 hata**, buna karşılık tek bir günde **~6.400 çağrı**. Yani nadir, ama
sessiz — ve alarm olmasa hiç görülmeyecekti.

**Düzeltme:** `applyOnce` işlemine `maxAttempts: 8`. Burada tekrar denemek GÜVENLİ, çünkü işlem
zaten tam olarak bir kez uygulanacak şekilde kurulu: `applied/{eventId}` işaretçisi varsa sayaç hiç
oynatılmıyor. Tekrar denemek bir sayıyı iki kez artıramaz.

**Açık kalan karar (owner):** 27–29 Eylül'de kaçan 5 artış hâlâ eksik. `pnpm projections:rebuild`
olay kaydını yeniden oynatıp iyileştirir — üretimde bir yazma işlemi olduğu için owner onayıyla
yapılacak.

## 🧪 29 Eylül — kırık entegrasyon testlerinin sebebi TAKVİMDİ, kod değil

Dört aktarım testi 4 Eylül'den beri kırıktı ve "aktarım bozuldu" gibi görünüyordu. Sebep şuydu:
fixture'lar paketin bitiş tarihini sabit `'19.08.2026'` yazıyordu. Testler yazıldığında o tarih
gelecekteydi; takvim onu geçince, başlangıç tarihi verilmediğinde BUGÜN kullanıldığı için
`validFrom > validUntil` oldu ve **satırların hepsi işleme girmeden elendi**. Dört test birden,
kodda tek satır değişmeden.

Belirtisi yanıltıcıydı: `createdMemberIds` boş, `failed` de boş. "Hiçbir şey yaratılmadı ve hiçbir
şey reddedilmedi" — çünkü satır döngüye hiç girmemişti. Hata mesajı eleme noktasını göstermiyordu.

**Düzeltme:** tarih artık bugüne göre hesaplanıyor (`BITIS`, +90 gün). Aktarılan paket gelecekte
biten bir pakettir; fixture de onu öyle kurmalı. **Tarihi sabitleyen fixture, bir gün patlamak
üzere kurulmuş fixture'dır.**

**Sağlık testi (`projection_lag`) aynı turda kendiliğinden geçti — DÜZELTİLMEDİ.** Muhtemel sebep
bir yarış: emülatörde gerçek projektör tetikleyicisi canlı, test olayı yazdığı anda tetikleyici
aynı günün filigranını güncelleyip testin kurduğu 90 dakikalık gecikmeyi siliyor olabilir. Öyleyse
test bazen geçer bazen kalır, ve "geçti" güven vermez.

**Ölçüldü: arka arkaya ÜÇ turun üçü de 45/45 yeşil.** Yani yarış hipotezi KANITLANMADI — bu koşullarda
hata yeniden üretilemiyor. Elimdeki dürüst cümle şu: tek bir turda kaldı, sonraki üç turda geçti, ve
sebebini bilmiyorum. Düzeltmiş gibi yapmıyorum; yeniden üretilemeyen bir arızaya kurgu bir düzeltme
yazmak, gerçek sebebi kapatmak olurdu. **İzleme maddesi:** bu test bir daha kalırsa o turun logu
saklanacak ve tetikleyiciden yalıtma (ayrı stüdyo kimliği ya da filigranı olaydan SONRA yazma)
yapılacak.

## 🤝 29 Eylül — stüdyonun verdiği söz artık bir iş satırı ([[OR-116]])

Owner bir sohbet gösterdi: üye *"bana uygulama için kod yollamadınız, o yüzden randevu alamadım"*
yazmış, AI *"hemen kontrol edip size dönelim"* demiş, ve **o söz hiçbir yere düşmemiş.** Panoda
satırı yok, sohbet ekranının "bekleyen" filtresinde de yok.

**Neden görünmüyordu — iki elek birden kaçırıyor:**
- `hot_lead` listesi `stage` ya da `needsAttention` ister. Yazan kişi ÜYE, satış hunisinde değil;
  AI da `[[DEVRET]]` yazmadığı için işaret konmamış.
- "Bekleyen" filtresi yalnızca `needsAttention`a bakıyor.

Yani sistem, stüdyo adına bir söz verdi ve o sözü tutacak kimseyi uyarmadı. **En kötü sessizlik
türü:** kimse hata almıyor, kimse haberdar değil, müşteri bekliyor.

**Çözüm okuma tarafında (`awaiting-us.ts`), yazma tarafında değil.** İlk düşündüğüm AI'a yeni bir
işaret yazdırmaktı (`[[DONUS]]`); vazgeçtim. Üç sebep: modelin işbirliğine bağlı olurdu; prompt bu
cümleler konusunda kendi içinde zaten çelişiyor (bir yerde *"ASLA 'kontrol edip döneriz' deme"*,
başka bir yerde *"'kontrol edip size döneceğiz' de"*); ve yalnızca bugünden sonrasını kapsardı.
Okuma anında karar vermek şemayı değiştirmiyor, fonksiyon dağıtımı istemiyor ve **geçmişe dönük**
çalışıyor — dün verilmiş sözler de bugün listeye düşüyor.

**Kural:** sohbetin son sözü BİZDEYSE (`role: 'assistant'`) ve bir dönüş vaadi taşıyorsa, iştir.
Kalıplar uydurma değil — prompt'un kendisi bu cümleleri sayıyor, bir kısmını yasaklayarak, bir
kısmını emrederek. Üç eleme: biri devralmışsa (`status: 'human'`) sus · zaten `needsAttention`
varsa sus (aynı iş iki kez listelenmez) · son söz müşterideyse bu başka bir iştir.

**Sıra lead'lerin TERSİ, bilerek:** en uzun bekleyen önde. Lead bir fırsattır, tazesi değerlidir;
tutulmamış bir söz borçtur, eskisi daha çok zarar verir. 24 saati geçen söz `urgent`.

İlk yarım saat listelenmiyor — o aralık dock'un işi, sohbet zaten resepsiyonun ekranında akıyor.
Tik soğuması **1 gün**: dönüş panelden değil telefondan yapıldıysa sohbetin son sözü bizde kalır ve
satır kendiliğinden kapanmaz, ertesi gün yeniden sorar.

**Yan bulgu, AYNI GÜN düzeltildi (owner: *"şu unanswered bildirim hatasını da düzelt"*).**
`attentionReason: 'unanswered'` panel ve bir migration tarafından ZATEN yazılıyordu ama iki union'da
da tanımlı değildi; dock onu `else` dalına düşürüp *"🟢 Operatör devri geliyor"* diye **5 saniyede
kaybolan yeşil bir başarı tostu** gösteriyordu — oysa o, cevapsız kalmış bir müşteri. Artık kendi
dalı var: kırmızı, kaybolmayan, *"⏳ Cevap bekliyor · asistan yanıtlamadı"*.

İkinci yarısı daha sinsiydi: webhook'un "otomatik cevap yok" çıkışı (`whatsappActive` kapalı, sohbet
zaten insanda, ya da anahtarlar eksik) `needsAttention`ı **sebep yazmadan** set ediyordu. `conv` bir
önceki turdan okunmuş belge olduğu için eski sebep olduğu gibi kalıyordu: cevapsız bekleyen bir
müşteri masaya *"🔥 SATIŞA HAZIR"* diye görünebiliyordu. Bayrağın sebebi artık bayrakla birlikte
yazılıyor.

**Bu düzeltme `apps/functions` içinde — App Hosting onu taşımaz, ayrı `firebase deploy --only
functions` gerekir.**

## 📋 28 Eylül akşamı — kapatılan lead üç gün sonra, NOTUYLA geri geliyor

Owner: *"Not ekleyip kapattıklarımız 2-3 gün gelmesin, buraya gelince notlarla beraber gelsin. Bir de
en güncel WP lead'ler gelsin, eskiler öne geçmiş."*

**İlk şüphem yanlıştı ve kaydediyorum:** `wa:` kimliğinin soğuma mekanizmasına bağlı olmadığını, yani
lead'lerin hiç susmadığını sandım. Kod okununca `kindOfItemId` zaten `wa:` → `hot_lead` çeviriyordu ve
soğuma yedi gündü. Yani var olmayan bir hatayı bildirecektim; cümlenin ikinci yarısı ("gelince notlarla
beraber gelsin") asıl boşluğu gösterdi — owner satırın GERİ GELMESİNİ bekliyor.

**1) Soğuma 7 → 3 gün.** Karar aşamasındaki birini bir hafta unutmak, onu kaybetmek demek.

**2) Geri dönen satır hafızasını taşıyor (`loadRecentNotes`).** Tik notu bugüne kadar yalnızca
yazıldığı gün görünüyordu: ertesi sabahki ekran bugünün tik kaydını okur, dünküne bakmazdı. Bilgi
kayıp değildi — bir belge ötedeydi. Artık soğumanın okuduğu AYNI pencereden son not da okunuyor ve
satırın altında tarihi ve yazanıyla duruyor.

**3) Sıra ters çevrildi.** Eski kural "en uzun süredir susan önde"ydi, gerekçesi *"kaybetmeye en yakın
olan odur"*. Saha bunun tersini söylüyor: on gündür susan zaten kaybedilmiş, üç gün önce fiyat sormuş
kişi hâlâ karar veriyor. **Aşama (randevu > fiyat > bilgi) artık yalnızca eşitlik bozucu** — aynı gün
yazmış iki kişiden randevulu olan önce gelir. Operatör bekleyen satır hâlâ en üstte: o süre meselesi
değil, karşıda bekleyen bir insan.

Bu üçüncüsü bir yargı kararıydı; owner aşamanın yine baskın olmasını isterse tek satırlık geri dönüş.

**Not:** `bilgi` aşamasındaki ve 3 günden yeni lead panoya hiç çıkmıyor (`SESSIZ_GUN`) — dün yazana
"dönüş yapın" demek erken. O kural korundu.

## 🔥 28 Eylül — Firebase Hosting'in "isteğe bağlı site" duyurusu bizi ETKİLEMİYOR

15 Ekim'den sonra OLUŞTURULAN yeni projelerde varsayılan Hosting sitesi otomatik açılmayacak. Bizim
projemiz ve dört sitemiz (`pilatesfitnessbyisil-web`, `retroasistan`, `studyoasistan`, varsayılan)
çoktan var; var olan siteye `firebase deploy --only hosting` eskisi gibi çalışıyor. Panel zaten
Hosting'de değil — App Hosting üzerinden Cloud Run'a gidiyor. **Aksiyon gerekmiyor.**

Tek teorik risk: ileride her müşteriye AYRI Firebase projesi açan bir betik yazarsak, o betiğin siteyi
kendisinin oluşturması gerekir. Kararımız o değil — yeni müşteri, aynı projede yeni `studioId`.

## 🔑 28 Eylül — "oturum düştü" diyen şey oturum değildi, YARIŞTI

Owner: *"Çıkış yaptırmak istediğimizde hep oturum düştü diye uyarı veriyor, birkaç defa yapınca
düzeliyor; sabah da Gülnur'a aynısını yaptık."* Oturumun düşmediği ilk bakışta belli: **düşseydi
tekrar denemek işe yaramazdı**, yeniden giriş gerekirdi.

**Gerçek sebep.** `checkInCommand` çağrıldığı anda `clientAuth().currentUser`'ı okuyup null ise
`Not authenticated` fırlatıyordu, ve ekran bunu *"Oturumunuz düşmüş. Sayfayı yenileyip tekrar giriş
yapın."* diye gösteriyordu. Ama `currentUser`, **her sayfa yüklenişinin ilk birkaç yüz milisaniyesinde
null'dır** — SDK oturumu IndexedDB'den geri yüklerken. Bu bir çıkış değil, bir yarış. O pencerede
"Çıkış"a basarsan ret, bir saniye sonra basarsan kabul. Şikâyetin şekli birebir bu.

**Pencere sandığından sık açılıyor:** panel her deploy'dan sonra kendini yeniliyor (`version-watch`),
eski sekme hatasında da yeniliyor — ve resepsiyon yenilenmeyi beklemeden basıyor.

**Düzeltme:** `auth.authStateReady()` bekleniyor, sonra `currentUser` okunuyor (`signedInUser()`).
Bundan sonra null gelirse oturum gerçekten yoktur — yani mesaj ancak o zaman doğru söyler. Aynı
düzeltme yoklama komutunu da kapsıyor; o ekranda da aynı yarış vardı, sadece kimse denk gelmemişti.

**Ders:** bir hata mesajı arızayı ADLANDIRIYORSA, adının doğruluğu da test edilmelidir. "Oturum düştü"
üç haftadır yanlış yere baktırıyordu; resepsiyon her seferinde yeniden giriş yapmayı denedi.

## 🔒 27 Eylül — GitHub'ı kesen şey fatura değil, TİCARET KONTROLÜ

4 Eylül'den beri Actions hiç çalışmıyordu ve üç haftadır "fatura sorunu" sanılıyordu. Değilmiş.

**Kanıt zinciri:** hesap **ücretsiz** planda, borç yok. Etkilenen depo **herkese açık** — orada Actions'ın
fatura zorunluluğu zaten yok, yani fatura hipotezi tek başına çürüyor. Son 100 iş akışı koşusunun
**tamamı 2–5 saniye içinde**, tek bir adım bile çalışmadan ve **hiç log üretmeden** düşmüş: işler bir
runner'a hiç dağıtılmıyor. Yanında özel depolar ve ücretli servisler de kapalı. Bu tablo kota değil,
**hesap seviyesinde kısıtlama** tablosu.

GitHub'ın kendi yardım asistanı da bağımsız olarak aynı sonucu verdi: *"Trade control review is needed for
the billing restriction"* — ve faturalama belgelerinin bu kısıtı **kendi kendine kaldırmanın bir yolunu
sunmadığını** yazdı. Türkiye, GitHub'ın kendi "GitHub and Trade Controls" politikasında kısıtlı bölge
olarak **listelenmiyor**; yani itiraz edilecek bir işaretleme bu.

**27 Eylül 22:24'te destek talebi gönderildi** (Faturalama → General billing and payments → "Hatalar,
sorunlar; ... Eylemler iş akışı sorunları"). Metin: hesap adı, ücretsiz plan/borç yok, herkese açık depo,
100/100 koşunun logsuz ölümü, Türkiye'nin kısıtlı bölge olmadığı, ve kimlik/ikamet belgesi sunma teklifi.
**Talep no `#4799172`** (ve 29 Eylül'de belge ekli ikinci itiraz: **`#4804152`**) — 27 Eylül 22:24, durum *Açık*, öncelik Normal, konu *"Account flagged under trade controls — Türkiye is not a restricted region"*. Takip: help.github.com/support/tickets

**Bu beklerken tutan şey:** yedekler alındı (ana depo 13 MB, on beş deponun tamamı 65 MB — ikisi zaten boş)
ve bu makinenin dışına çıkarılması owner'da. Deploy tarafı GitHub'a **bağlı**: App Hosting build'i depodan
alıyor, yani hesap tamamen kilitlenirse yayın da durur. (Daha önce bu konuda owner'a "deploy GitHub'dan
bağımsız" dedim — yanlıştı, düzeltildi.)

## 📉 27 Eylül — "dönüşüm %0" yanlıştı: huni üye olanları göremiyordu ([[OR-115]])

**Ölçüm:** 15 Eylül reklam döneminin 74 adayı; telefonu üye kaydına denk gelen **2** aday (Betül Gürsoy,
Fatma Karagülle) — ikisi de huni kartında hâlâ "Randevulu", `convertedMemberId` boş. Gerçek dönüşüm **%3**.
Aynı dönemde 51 yeni üye açılmış ama bunların yalnızca 2'si huni adayı: kalanlar reklamdan gelmemiş.

**İki kusur:** formül `won/(won+lost)` idi (74 açık adayı saymıyordu) **ve** `won` hiç yazılmıyordu, çünkü
"Üye Yap" düğmesi kullanılmıyor — kayıt Üyeler ekranından açılıyor.

**Düzeltme:** `loadFunnelAction` adayların telefonlarını `members_by_phone` üzerinden TEK `getAll` ile soruyor
(`memberIdByPhone`). Dönüşüm = (huni işareti VEYA telefon eşleşmesi) ÷ bütün adaylar. Kart, üye olmuşsa yeşil
"Üye oldu — kaydı aç" rozetiyle görünmeye devam ediyor; başlıktaki "açık aday" sayısı onları saymıyor.
**Telefon anahtarı:** `90` + son on hane — aday telefonu elle girildiği için `5…`, `05…`, `+90…` gelebiliyor;
ham rakamı olduğu gibi kullanmak `05…` kayıtlarını kaçırırdı.

**Aynı akşam genişletildi (owner):** *"Hangi aşamada olursa olsun sistemde kayıt olmuşsa her şekilde dönüşüme yaz ve
üye oldu diye etiketle."* İlk sürüm yalnızca dönemin AÇIK adaylarını eşleştiriyordu; `listLeadsAction` ve
`listOlderLeadsAction` da aynı sorguyu yapıyor artık, ve **kaybedilenler listesi** de yeşil "Üye oldu" rozeti taşıyor.
Telefon anahtarı tek fonksiyona (`telefonAnahtari`) indirildi: haritayı KURAN ile SORAN iki ayrı kopya kullanıyordu ve
bir gün ayrışsalardı harita dolu görünüp sorgu hep boş dönerdi — ekranda "eşleşme yok" ile "eşleşme aranmadı" aynı
görünür, yani sessiz bir hata olurdu.

**Koruyucu artık sekiz kez tek başına çalıştı.** 25 Eylül 13:04→13:11 (7 dk), 26 Eylül 14:04→14:10 (6 dk),
27 Eylül 21:55→22:01 (6 dk), 27 Eylül 22:13→22:21 (8 dk), 28 Eylül 20:36→20:40 (4 dk) ,
**30 Eylül 17:45→17:50 (5 dk)** , **1 Ekim 23:10→23:32 (22 dk)** ve **2 Ekim 21:30→21:40 (10 dk)**. Yedisi de gerçek rollout sonrası, elle
dokunulmadan. Sonuncusu her zamankinden yavaştı çünkü iki push arka arkaya geldi — koruyucunun turu arada kaldı,
kendi döngüsü bozulmadı.

**30 Eylül'ün kendisi ayrı bir kanıt:** o gün arka arkaya altı rollout çıktı (rapor filtresi, PIN, kapsam
genişlemesi, geri alma). Her biri katı sıfırladı ve her seferinde kat 1'e dönmüş olarak ölçüldü — yalnızca
sonuncusunun süresi kronometreyle tutuldu. Koruyucu artık istisna değil, arka plan.
Canlı sürüm `studio-yonetim-build-2026-09-30-006` (dar rapor PIN'i), kat 1. Deploy ile bir sonraki tur arasındaki pencere hâlâ
kapanmıyor (bkz. OR-108) — ama o pencere artık en fazla on dakika.

## 🚪 25 Eylül — kamera kazasının TERS yönü, PT'de üç kişi, ve iki gün boş çalışan koruyucu

**1) Ters kapı artık saniyeler içinde okutulamıyor ([[OR-113]]).** Owner gözüyle gördü: üye çıktı, aynı anda girişi de
okundu. Kayıt: **12:42:22 çıkış → 12:42:26 giriş**, dört saniye. Bir gün önce tersi olmuştu (girişten 11 sn sonra
çıkış). `OPPOSITE_DEBOUNCE_MS = 15_000`: aynı kapı 45 sn, ters kapı 15 sn. `decideCheckIn` yeni `lastOppositeAt`
girdisiyle karar veriyor; application katmanı ters yöndeki son geçişi ayrıca hesaplıyor. Resepsiyonun elle kaydı muaf
(`directionAsserted`). **Testte tuzak:** `direction` vermek tek başına "insan beyan etti" sayılıyor — turnike akışını
sınayan test `directionAsserted: false` vermeli, yoksa koruma atlanır ve test yanlış yere yeşil yanar.

**SAHADA DOĞRULANDI (27 Eylül):** kural 25 Eylül 13:00'da indi; **25.09 13:22 – 26.09 16:40 arası 96 geçişte
kısa ters geçiş SIFIR.** Öncesinde iki gün içinde iki tane vardı (11 sn ve 4 sn). Telefon tarafındaki kamera
düzeltmesiyle ([[OR-112]]) birlikte, bu sınıf hata şimdilik kapandı — tekrar görülürse ilk bakılacak yer
`OPPOSITE_DEBOUNCE_MS` değil, güncellemeyi almamış bir telefon olur.

**2) PT/düet seansı üç kişiyle açılabiliyor ([[OR-114]]).** Ekrandaki kapasite alanı serbestti ama domain reddediyordu:
Düet Salonu 2, PT Salonu 1 kişilik. Oda kapasitesi kontrolü **üç yerden** kalktı (`decideScheduleSession`,
`decideChangeRoom`, ve dün `decideChangeCapacity`). Kalan retler: başka şubenin odası, kapalı salon. **I-23 ve AD-48
gevşetildi** — gerekçeleri `11-scheduling-foundation.md` ve `architecture/README.md` içinde revize edildi.
`session_capacity_exceeds_room` artık hiç üretilmediği için union'dan ve Türkçe mesaj tablosundan silindi.

**3) minInstances koruyucusu 24–25 Eylül arası hiçbir şey yapmadı.** Ayrıntısı OR-108 bölümünde: her tur 409 ile
reddedilmiş, sebep `template.revision`'ın geri gönderilmesiydi. Düzeltildi, yayınlandı ve **KANITLANDI**: 25 Eylül 13:04'te
App Hosting rollout'u katı sıfırladı, **13:11'de koruyucu kendi kendine geri koydu** — gerçek koşulda, elle
müdahale olmadan, 7 dakikada. Aranan kanıt buydu.

**4) Turnike uyku düzeltmesi yüklendi ve ölçüldü.** Kart 12:45'te USB ile programlandı (tek kart, iki kapı).
Sonuç: istek aralığı p90 **0,91 → 0,79 sn**, saniyelerce süren sessizlikler **1 taneye** indi (önce her sorun anında
3,4–6,8 sn). Sinyal de o an −72/−75'e çıkmıştı. Kalan tek 6,6 sn'lik boşluk izlenmeli.

## 📷 22 Eylül 19:10 — giriş okutan üye, farkında olmadan çıkış da okutuyor ([[OR-112]])

**Owner'ın tahmini, kayıtla doğrulandı:** 19:10:16 giriş → 19:10:27 ÇIKIŞ, aynı üye, 11 saniye, ikisi de `device`.
Kamera giriş kodunu okuduktan sonra AÇIK kalıyor; iki kapı yan yana olduğu için çıkış ekranının kodu da kameraya
giriyor ve okunuyor. `handled` kilidi (2,5 sn) buna karşı değil — o aynı karenin tekrarına karşı.
**Düzeltme:** `apps/mobile/app/(tabs)/qr.tsx` — başarılı geçişte `onDone()` ile "Kodum" sekmesine dönülür, kamera
kapanır. Web portalı bunu zaten yapıyordu. Mobil typecheck temiz; **OTA ile çıkar** (1.7.4, kanal `production`).

**Bu vakayı mümkün kılan şey bizim aynı gün yaptığımız değişiklikti** ([[OR-109]]): yön bazlı koruma öncesinde
girişten 45 sn içindeki çıkış reddediliyordu. Koruma doğru, eksik olan kameraydı.

**"Çıkışı olmayanlar" — owner'ın ikinci tahmini (*"hata alıp yandan çıktı"*) DOĞRULANMADI:** 18:00'den sonra tek bir
ret logu yok. 19:00 dersindeki 7 kişinin çıkışı yoktu çünkü ders 19:45'e kadar sürüyordu. Geriye 14:01'de giren bir
üye kalıyor. Cihazlar 19:12'de yeniden başlatılmış (ikisi de POWERON) — fiş çekilmiş.

## 🔄 22 Eylül 18:00 — "kaydedilemedi": eski sekme, ve artık panel bunu kendisi anlıyor ([[OR-111]])

**Olay:** Işıl'ın iki bilgisayarında üye kaydı ve paket satışı kaydedilmedi (*"çok sıkıntı yaşıyoruz"*). Sebep
arıza değil, **bayat sekme**: gün içinde üç deploy çıktı, sekmelerdeki Server Action id'leri sunucuda yok.
Log: 17:58–17:59 arası saniyede bir `Failed to find Server Action` + `404 POST /`, referer panonun kendisi
(4 sn'de bir çalışan WhatsApp dock yoklaması). **Çözüm o an: Ctrl+Shift+R.**

**Neden metin tanıma yetmedi:** `lib/stale-deployment.ts` hata METNİNE bakıyor; Next'in İSTEMCİYE verdiği mesaj,
sunucunun logladığı mesaj değil. O yüzden form "Kaydedilemedi. Lütfen tekrar deneyin." dedi — tekrar denemek ise
sekme yenilenene kadar asla çalışmaz.

**Kalıcı:** `app/api/version` (çalışan revizyonu `K_REVISION`'dan döndürür, `no-store`) + `components/version-watch.tsx`
(layout'a bağlı, sayfaya gömülen ad ile karşılaştırır). Dakikada bir ve **sekmeye her dönüşte** kontrol eder;
arka plandaki sekmeyi sessizce yeniler, öndekine üstte turuncu şerit + "Şimdi yenile" gösterir. Yerelde `K_REVISION`
yoktur → `'dev'` → hiç çalışmaz.

## 🚪 22 Eylül akşamı — turnike "kol dönmüyor" ve kontenjan kilidi ([[OR-109]], [[OR-110]])

**Turnike: sebep donanım DEĞİLDİ.** Işıl 17:00:41'de giriş yaptı, 17:00:56 ve 17:01:25'te çıkış okuttu — ikisi de
`checkin_too_soon`. Çift-okuma koruması son geçişin YÖNÜNE bakmıyordu (`lastCrossedAt = recent[0]`), ve OR-79 reopen
de yön farklı olduğu için devreye girmiyordu. Düzeltme `checkin/application/checkin.ts`: pencere artık **aynı
yöndeki** son geçişe uygulanıyor. Cihaz telemetrisi bu teşhisi verdi: `devices/{id}.telemetry.pulses` sayacı darbe
gönderilip gönderilmediğini söylüyor (gönderildiyse sorun donanımda, gönderilmediyse bizde) — bir sonraki "kol
dönmedi" vakasında ilk bakılacak yer burası.

**Kontenjan artık admin kararı.** `decideChangeCapacity` oda kapasitesini ve "başlamış ders" kilidini kontrol
etmiyor; `room` parametresi imzadan kaldırıldı. Panelde de geçmiş seansta **yalnızca "Kapasite"** düğmesi görünüyor
(eğitmen/salon/saat kapalı kalıyor) — `session-workspace.tsx`, `kontenjanAcik`. İptal edilmiş seans hâlâ dışarıda.

## 🧊 22 Eylül — "sistem donuyor / yavaş" teşhis edildi ([[OR-108]])

**İki ayrı arıza, ikisi de ölçüldü (tahmin değil, Cloud Logging).**

**A. Eski sekme → sessiz ölüm.** Sürüm çıkınca açık sekmenin Server Action id'leri geçersiz oluyor
("Failed to find Server Action"). Turnike yoklamaları hatayı yutup kapıyı "çevrimdışı" gösteriyordu.
Kanıt: 19.09 17:36–21:13 kesintisiz dk/2 hata; 22.09 13:10 deploy'u sonrası 13:20–13:37 arası 100+.
Düzeltme: `turnstile-open.tsx` + `components/turnstile-dock.tsx` + `whatsapp-dock.tsx` ana yoklaması artık
`isStaleDeployment` ile tanıyıp yeniliyor; **yeni** `(staff)/error.tsx` hata sınırı eklendi (panelde hiç yoktu —
render'da düşen sayfa beyaz ekrandı).

**B. Soğuk başlatma → 12.3 sn.** `minInstances: 1` build config'inde VARDI ama Cloud Run'a uygulanmamıştı
(`minScale: 0`). 22 Eylül 13:5x'te elle uygulandı; doğrulandı (`minScale: 1`). Isınmış istek 0.07 sn, p90 0.24 sn —
sistem yavaş değil, uyanması yavaştı.

**TUZAK — KANITLANDI, ihtimal değil:** aynı gün 13:55'teki rollout (`build-2026-09-22-002`) ayarı **sıfırladı**
(`minScale: 0`), elle tekrar uygulandı. Yani App Hosting her deploy'da `apphosting.yaml`'ın minInstances'ını
YOK SAYAN bir Cloud Run şablonu yazıyor. **Her deploy sonrası zorunlu kontrol:**
```bash
gcloud run services describe studio-yonetim --region europe-west4 --project studio-yonetim-prod \
  --format='value(spec.template.metadata.annotations["autoscaling.knative.dev/minScale"])'   # 1 olmalı
gcloud run services update studio-yonetim --region europe-west4 --project studio-yonetim-prod --min-instances=1
```
**ARTIK OTOMATİK (22 Eylül akşamı, owner: *"olur otomatiğe bağla"*):** `minInstancesGuard` — yarım saatte bir çalışan
Cloud Function (`apps/functions/src/scheduled/min-instances-guard.ts`). Cloud Run v2 API'sini metadata sunucusundan
aldığı token'la okuyor; `template.scaling.minInstanceCount === 0` ise servisi **oku-değiştir-yaz** (etag ile, tam
nesne — `updateMask=template` bütün şablonu ezerdi) ile 1'e çekiyor.

**SIFIR BİR YOKLUKTUR — ilk sürüm bu yüzden hiç çalışmayacaktı.** Cloud Run `minInstanceCount` alanını sıfırken
**hiç döndürmüyor**: uyuyan servis `{"maxInstanceCount": 2}` diye okunuyor. Koruyucu "değer tam olarak 0 mı?" diye
sorduğu için tam da var olma sebebi olan durumda sessiz kalıyordu. Canlı serviste kat bilerek 0 yapılıp koruyucu
tetiklenerek yakalandı (17:36) — okuma izni çalışıyordu, yazma yolu hiç denenmemişti. Artık: `scaling` nesnesi
okunabiliyor ama içinde kat yoksa **sıfır sayılır**; dokunmama hâli yalnızca `scaling` nesnesinin hiç olmamasıdır
(API şekli değişmiş demektir). Daha yüksek bir değer birinin bilinçli kararıdır, aşağı çekilmez.

**KORUYUCU 24–25 EYLÜL ARASI HİÇ ÇALIŞMADI (ölçüldü 25 Eylül 12:40).** Her tur Cloud Run tarafından **409** ile
reddedilmiş: *"Revision named 'studio-yonetim-build-…' with different configuration already exists."* Sebep kodun
kendisiydi — servis okunup AYNEN geri yazılıyordu, yani `template.revision` (çalışan revizyonun adı) da geri
gönderiliyordu ve Cloud Run aynı ada farklı yapılandırma yazdırmıyor. **24.09 03:26'dan 25.09 12:36'ya kadar
200+ başarısız deneme**, tek bir onarım yok; bu süre boyunca kat elle konulduğu anlar dışında 0'da kaldı.
Düzeltme: PATCH gövdesinden `revision` çıkarılıyor, adı Cloud Run üretiyor.
**Ders:** elle yapılan tek seferlik doğrulama yetmedi — o denemede şablonda o ad yoktu. Otomasyonun GERÇEK
koşulda (App Hosting rollout'unun bıraktığı adla) en az bir kez onarım yaptığı görülmeden "çalışıyor" denmemeli.

**KORUYUCU SIFIRLAMAYI ÖNLEMEZ, ONU ATLATIR.** Canlı kanıt (22 Eylül 17:40): koruyucu katı 1'e çekip kendi Cloud Run
revizyonunu yarattı (`studio-yonetim-00621-9w5`), **22 saniye sonra** App Hosting'in rollout'u `build-2026-09-22-005`
ile üzerine yazdı ve kat yine 0 oldu. Yani deploy ile koruyucunun bir sonraki turu arasında panelin hâlâ uyuyabildiği
bir pencere var; tur bu yüzden 10 dakikaya çekildi. Koruyucunun yarattığı revizyon trafik almaz (App Hosting kendi
revizyonuna %100 verir), zararsızdır. **Deploy eden kişi için pratik sonuç:** gündüz deploydan sonra kat en geç 10
dakika içinde geri gelir; o aralıkta tek bir istek 12 saniye bekleyebilir. Acele varsa elle komut yukarıda. Servis hesabı `roles/editor` taşıdığı için ek
IAM gerekmedi. Karar saf ve testli (`needsRepair`). Yine de elle kontrol komutu yukarıda duruyor — koruyucu da
sessizce ölebilir; log satırı `minInstances: floor intact` / `… was 0 after a rollout` diye görünür.

**Bizim hatamız değil, bilinen bir App Hosting arızası:** firebase-tools **#10775** ("minInstances is captured in
build config but never applied to the live Cloud Run revision — minScale stays 0", 8 Tem 2026) ve **#10606**
("minInstances doesn't apply to App Hosting deployment pipeline", 17 Haz 2026). İkisi de *kapalı/çözüldü* görünüyor,
ama 22 Eylül'deki rollout ayarı yine sıfırladı — yani düzeltme bizim backend'imizde etkili DEĞİL. Aynı ailede
#10956 (monorepo'da `runConfig` sessizce düşüyor, bellek 512Mi'ye dönüyor) — bizim `memoryMiB: 512` zaten varsayılana
eşit olduğu için orada fark görünmüyor; **bellek artırılırsa o da uygulanmayabilir**, deploy sonrası kontrol edilmeli.

**Açık kalan:** `/engagement` 66 sn sürmüştü (owner-only; `engagementSuggestionsAction` bütün `engagementLog`
koleksiyonunu okuyor). Resepsiyonu etkilemiyor, ama bir gün sınırlanmalı.

## 🗒️ 22 Eylül — panodaki notlar artık bir raporda ([[OR-107]])

**Raporlar → "Notlar"** (`time: 'range'`, owner-only alan). Veri yolu: `checklistDone/{YYYY-MM-DD}` belgeleri gün gün
okunur (aralık kadar, en çok 120 gün), `items` düzleştirilir, **notu olan** tikler satır olur. "İlgili" sütunu
`wa:{telefon}` için `conversations/{telefon}`'dan, `{tür}__{memberId}…` için üye kaydından çözülür; çözülemezse boş
kalır (uydurma ad, boş hücreden kötüdür).

**Tik artık başlığı da yazıyor:** `TickedItem.title` (pano satırının o anki `headline`'ı). Sebep: satır ertesi gün
yeniden türetiliyor ve "Bilgi alıyor: Ayşenur Taş · 5 gündür sessiz" bir daha kurulamıyor. **22 Eylül öncesi
kayıtlarda başlık YOK** — o satırlarda iş türü görünür (WhatsApp adayı, Açık bakiye, …). Tik notunun kendisi hâlâ
`checklistDone`'da; lead notları ayrıca `interactions`'a yazılmaya devam ediyor ([[OR-105]]).

## 🧮 18–19 Eylül gecesi — hibrit kendi çipinde, check-in kimin ne için geldiğini sayıyor, notlar adayın kartında

**Paket sütunu bakılan filtreyi izliyor ✅ ([[OR-106]], 19 Eylül):** owner "Pilates" filtresinde *"Fitness - 3 Aylık"*
yazan satırlar gördü. Filtre doğruydu (o üyelerin ayrıca pilates paketi var), sütun yanlıştı: satır tek bir birincil
paket taşıyordu ve o hep "en geç biten"di. `MemberRow.packages` (canlı paketler, sütunları dolduracak kadarıyla) +
`paketeGore(m, filter)` — kategori filtresi açıkken satır o kategorinin paketini gösterir, aynı kategoride birden
fazlaysa aktif olan kazanır. Kategori dışı filtrelerde davranış aynı.

**Aday kartında son görüşme ✅ ([[OR-105]], 19 Eylül):** owner panoda dünkü notları arayınca ortaya çıktı — tik notu
`checklistDone/{gün}` belgesinde, yani o güne ait; ertesi sabah listeyle birlikte gidiyor. Kalıcı kopya
`interactions`'ta duruyordu ama yalnızca Canlı akış'tan okunabiliyordu. `listRecentInteractions(ctx, limit)`
(core CRM repo, yeni) huni başına **tek** okuma yapıyor; `loadFunnelAction`/`listLeadsAction`/`listOlderLeadsAction`
aday → son not haritasını kurup `leadRow`'a veriyor; kart tarih + metin gösteriyor.

**Hibrit artık Pilates/Fitness çiplerinde sayılmıyor ✅ ([[OR-103]]):** `lib/members/filters.ts` → `badgesFor`
kategori listesini kurarken demet bileşenlerini (`isBundle`) dışarıda bırakıyor. Tek satırlık değişiklik ama
sayıları toplanabilir yapan şey bu: owner "Pilates 80 · Fitness 117 · Hibrit 18" toplamının 242 üyeyi aşmasını
fark etti. Demetin yanında düz paketi olan üye o çipte kalmaya devam eder (test edildi, iki yeni vaka).

**Check-in ekranında "Pilates · Fitness · PT" kutusu ✅ ([[OR-104]]):** `checkin-query.ts` bugünün rezervasyonlarını
da okuyor (`listBySessionStartRange`, stüdyo günü) ve üye → kategori haritası kuruyor; rezervasyonsuz giriş fitness
sayılıyor. Kişi başına tek sayım, toplamı "Farklı üye"ye eşit. **Ek okuma maliyeti:** günde bir aralık sorgusu.

**Buse Hoca'nın 18 Eylül mesaisi düzeltildi ✅:** turnike çıkış kodunu okuyamadı, gece süpürgesi vardiyayı son
geçişe (09:09) kapatmıştı — kayıt "1 dakika çalışmış" diyordu. `tools/migration/buse-hoca-mesai-cikis-2026-09-18.ts`
(aktör `platform_admin`, sebep yazılı) 21:08 çıkışıyla yeni bir `staff.shift_ended` yazdı: **09:09 → 21:08, 718 dk**.
Eski olay silinmedi. `lastCrossingAt` olduğu gibi bırakıldı — turnike o an gerçekten bir şey görmedi ve görmediğini
yazmak, görmüş gibi yazmaktan iyidir (#11). **Panelde vardiya düzeltme ekranı YOK**; aynı durum tekrarlarsa yol yine
bu betiktir.

## 📱 Mobil 1.7.4 — 18 Eylül: OTA yolu AÇILDI

**Android ✅ Play üretimde** (versionCode 17, `COMPLETED`), sürüm notu yazıldı ve `pnpm android:notes`
ile DOĞRULANDI — üç sürümdür boş kalan "Yenilikler" alanı bu kez dolu.
**iOS ✅ App Store Connect'e YÜKLENDİ** (v1.7.4, build 16, 18 Eylül 15:0x). Apple işlemesi 5–10 dk;
sonrasında **owner incelemeye sunar** (yayınlama kararı onun). TestFlight:
`https://appstoreconnect.apple.com/apps/6792723951/testflight/ios`
App Store sürüm notu Play'dekiyle aynı metin — oraya ELLE yapıştırılır (`eas submit` not yazmaz).

**Bu sürümün asıl işi görünmeyen kısımda: `eas.json` production profiline `channel: "production"`
eklendi.** Önceki build'lerin HİÇBİRİ bir güncelleme kanalına bağlı değildi (`channel: None`), yani
`app.config.js`'teki `updates.url` boşa bakıyordu: `eas update` çalıştırılsa yayın oluşur, telefonlara
İNMEZDİ — sessiz arıza. 1.7.4 ile `production` kanalı ve branch'i oluştu (11:07). **Bundan sonra JS
düzeltmeleri `eas update --branch production` ile dakikalar içinde iner**; mağaza yalnızca yerel kod
(native) değişince gerekir. `runtimeVersion: appVersion` olduğu için bir güncelleme yalnızca AYNI
sürüm numarasındaki build'e iner — 1.7.4'e yayınlanan güncelleme 1.7.3'teki üyeye gitmez.

**Taşıdıkları:** ajanda tazeleme ([[OR-99]]) · geçmiş rezervasyonların gizlenmesi ([[OR-82]]).

**TUZAK:** `eas submit` non-interactive modda arşiv kaynağı ister — `--id <build-id>` vermeden
"You need to specify the archive source" ile düşer.

**Mobil: öne dönünce tazeleme ✅ ([[OR-99]], 18 Eylül, YAYINDA — Android):** `useFetch` + `agenda.tsx`.
**Yayın yolu OTA** (`expo-updates` kurulu, `app.config.js` → `u.expo.dev/...`): mağaza sürümü beklemeden iner.
`eas update --branch production` ile çıkar. **Bu makinede `apps/mobile/node_modules` kurulu DEĞİL** (react-native yok),
o yüzden mobil typecheck çalıştırılamadı — değişiklik iki dosyada ve küçük, ama yayından önce kurulum yapıp
`pnpm --filter mobile typecheck` çalıştırmak gerekir.

**Takip notu ✅ ([[OR-98]], 18 Eylül, YAYINDA — backend 23:40):** borç satırında tik → "ne dedi" diyaloğu.
Not, panoda o üyenin satırının altında **📌** ile durur (grup satırını açınca görünür — "20 açık bakiye · tahsilat"
kapalıyken notlar da kapalıdır); "iptal edecek" seçilirse ayrıca üyenin kendi kaydındaki **Not** alanına işlenir
(üye profili → Not). Merkezî bir "bütün takip notları" listesi henüz YOK.
Not `studios/{sid}/followUps/{memberId}` belgesinde; okuma `server/follow-ups.ts`'te (döngüsel bağımlılığı kırmak
için ayrı modül: `advisor-query` ve `actions/checklist` ikisi de oraya bakar, birbirine değil).

**Check-in raporu tek rapora indi ✅ ([[OR-96]], 17 Eylül):** `checkins_daily|weekly|monthly` → tek `checkins`.
`buildCheckins` artık grain almıyor, satır = üye; özette gün gün giriş dağılımı var. `checkinPeriodOf`/`CheckinGrain`
silindi (tek kullanıcısı bu rapordu).

**Serbest kalem satışı ✅ ([[OR-95]], 17 Eylül):** Cari Hesap → "Satış Ekle" (açıklama + tutar + isteğe bağlı
tahsilat). `sellAction` zaten `productId: null` kabul ediyordu; eksik olan ekrandı.
**Sinem Aktay'ın kaydı düzeltildi** (`tools/migration/sinem-aktay-tamamlama-2026-09-17.ts`): 6.750 ₺'lik
satışsız tahsilat iptal edildi, aynı tutar "6 aylık fitness paketi 12 aya tamamlama farkı" adıyla satış +
tahsilat olarak yeniden yazıldı. Kasa etkisi sıfır. **Ders:** `sell` yalnızca KENDİ aldığı ödemeyi mahsup eder;
"eldeki mahsupsuz parayı yeni satışa bağla" diye bir yol YOK. Aynı durum tekrar ederse çözüm bu betiğin yaptığı şey.

**AI artık ders iptaline karışmıyor ✅ ([[OR-94]], 17 Eylül):** `settings/ai.neverDo` + `policies` güncellendi
(6 saat kuralı iç bilgi, tek cevap 0533). `settings/ai` OLAY YAZMIYOR — önceki hâl yalnızca oturumun geçici
klasöründe yedeklendi (`ai-yedek-2026-09-17.json`), kalıcı geçmişi yok.

**Günde 1 pilates rezervasyonu ✅ ([[OR-92]], 17 Eylül):** kural zaten vardı, veri boştu. 9 pakete (4 reformer +
5 hibrit) `dailyReservationLimit = 1` yazıldı; canlıdan doğrulandı (PT 8 Ders'le birlikte 10 paket). Kod değişmedi.

**Kırmızı liste ✅ ([[OR-93]], 17 Eylül, HENÜZ DEPLOY EDİLMEDİ):** pano kutusu + Raporlar'da yeni rapor.
Veri yolu: `reservations` → `listCancelledResolvedBetween` (yeni repo metodu) → **`reservations (status, resolvedAt)`
bileşik indeksi** (firestore/firestore.indexes.json'a eklendi ve AYRICA yayınlandı — indeks olmadan sorgu prod'da
"requires an index" ile patlar, emülatör bunu göstermez). Pano 30 günlük tek okuma yapar; bugün/7 gün aynı pencereden
sayılır, ayrı sorgu değildir. Test hesapları hem panoda hem raporda dışlanır.

**Panodaki "Açık bakiye" artık BİRİKMİŞ borç** (17 Eylül): owner satış olmayan bir günde kutuyu **0 ₺** görürken
hemen altındaki "Bekleyen ödemeler" listesi 8.000 / 7.800 / 2.000 … sıralıyordu. Sebep: `balanceDueKurus` bugünün
`salesKurus − collectedKurus`'uydu — yani "bugün ne oldu"yu ölçüyordu, oysa açık bakiye "bize ne kadar borçlular"
sorusudur. Artık `pendingPayments`'ın kalan toplamı: **aynı satırlar, aynı sayı** — panonun iki yeri aynı soruya iki
cevap veremez. Liste kırpılmıyor (yalnızca sıralanıyor) ve test hesapları `openSales` üzerinde zaten dışlanmış
durumda. Kutu metni de düzeldi ("satış − tahsilat" → "tahsil edilmemiş").

**Gün sonu raporu artık aralığın SON gününü alıyor** (17 Eylül): owner "Son 30 gün"de **19 Ağustos'un** raporunu görüp
*"hesaplar patlıyor"* dedi. Rakamlar yanlış değildi, YANLIŞ GÜNÜN rakamlarıydı — `dayend` bilerek aralığın İLK gününü
alıyordu. Rapor tek gün olarak kalıyor (kasa mutabakatı toplanamaz; bir ayı "Gün sonu" başlıklı sayfada toplamak onu
kasayla karşılaştırılamaz hâle getirir), ama artık son güne bakıyor: "Bugün"/"Dün" aynı, uzun aralık en güncel kapanışa
düşüyor. `reports.ts`'te `startOfDayMs` (TRT 00:00'a çeker) + katalogdaki açıklama metni.

**Numara (owner düzeltti, 15 Eylül):** aktif reklam **AI hattına** gidiyor (0533'ten farklı bir numara). 0533 199 41 23
stüdyonun telefonu; AI mevcut üyelerin satış dışı sorularını oraya yönlendiriyor (`whoBlock` + bilgi kartı İLETİŞİM).
Görselde 0533 yazması reklamı yönlendirmiyor. **Açık gözlem:** AI hattına 14 Eyl 22:46'dan beri yeni mesaj yok;
webhook 15 Eylül sabahı sohbet yazmadı (07:00'de 16 POST — büyük ihtimalle okundu bildirimleri); 17:56'da reklamdan ilk mesaj geldi (Nilgün Çay) — hat çalışıyor.
Webhook metin dışı mesajları iz bırakmadan atlıyor — reklamdan gelen ilk mesaj metin değilse görünmez; tür loglanmıyor.

**Bilinen:** webhook metin dışı mesajları (ses, görsel, düğme) sessizce atlıyor — iz bırakmadan 200 dönüyor.

## 💰 14 Eylül gecesi — test hesapları Kasa Hareketleri'nden de çıktı

**Owner:** *"ışıl yılmaz'a ait şeyler kasada gözükmesin, gerçek değil hiçbiri."* Netleştirildi: kastedilen **test üyesi**
IŞIL YILMAZ (ve `settings/projection.excludedMemberIds`teki diğerleri), ödemeyi giren owner hesabı DEĞİL — o hesap
15 Ağu'dan beri 114 tahsilatın 92'sini girmiş, gerçek ciro.

`apps/web/src/server/cash-movements.ts` artık hariç listesini okuyor (pano ve raporlar zaten okuyordu). Olay silinmedi.
Kasanın `expected` bakiyesine dokunulmadı: o, fiziksel sayımla karşılaştırılan yazılı durum.
**Deneme:** Kasa → Kasa hareketleri, Temmuz'u kapsayan aralık → IŞIL YILMAZ / ışıl deneme2 / YUNUS YILMAZ satırı yok;
Hilal Taşel 8.500 ₺ ve Yağmur Yüce Yıldız 5.000 ₺ (14 Eylül) duruyor.

## 🔧 14 Eylül öğleden sonra — "hoş geldin dedi, kol dönmedi" ([[DEBT-046]])

**Owner:** *"zeynep ve ilnur qr okumuş hoşgeldin demiş ama kol dönmedi"* · sonra *"artık kimseye giriş vermiyor"* ·
sonra *"elektriği kestik düzeldi"*.

**Ölçülen (tahmin değil):** her kod geçişinden sonra cihazın bir sonraki kodu ne zaman aldığına bakıldı — cihaz
geçişi görürse darbe + 3 sn karşılama sonrası (~+5,6–7,5 sn) yeni kod ister, görmezse 25 sn döngüsünde.
- 18 kod geçişinin **16'sında cihaz gördü ve darbe gönderdi**; **2'sinde kaçırdı** (12:47 Elif A.Ö., 15:00 İlkim) —
  kod ekrandan kalkmıştı (firmware 25 sn yeniliyor, sunucu 45 sn geçerli sayıyor).
- 15:55 Zeynep Tekin, 16:08 Gamze Arduç, 16:17–16:18 Işıl'ın denemeleri: **cihaz gördü, darbe gitti, kol dönmedi.**
  Panelden açma da tekrar tekrar basıldı. **Elektrik kesilip verilince düzeldi** → takılan şey donanım tarafında
  (turnike kartı ya da röle/besleme; ikisi birlikte kesildiği için hangisi bilinmiyor).
- WiFi: cihaz sorguları 15:57–16:03 arası dakikada 45–50'den **16–26'ya düştü** (stüdyo interneti yavaşladı) — ama
  Işıl'ın 16:17–16:18 denemelerinde cihaz geçişi zamanında gördü; kolun dönmemesini WiFi açıklamıyor.
- "İlnur" diye üye yok (3 İlknur var, hiçbirinin bugün kapı kaydı yok); 11:23–11:25'teki 10 başarısız okutmanın
  sebebi reddedilen okutmalar loglanmadığı için **bilinemedi**.

**Yapılan (sunucu, firmware'e dokunmadan):** `apps/web/src/server/turnstile-missed.ts`
- Cihaz kaydına ekrandaki kod yazılıyor (`currentCode`).
- Kod ekrandan kalkmışken geçiş olursa, ya da cihaz yeni kod isterken önceki kod kullanılmış ama görülmemişse → cihaza
  AÇ komutu (resepsiyonun elle açmasıyla aynı kanal). Firmware sıralı çalıştığı için çift darbe yok.
- Cihaz bir geçişi gördüğünde koda `seenAt` damgası + `[turnstile] crossing seen by device {latencyMs}` logu.
- Reddedilen üye/personel okutmaları `[turnstile] … crossing refused {code}` ile loglanıyor (kimlik yok).

**Durum:** kaçırılan-kod yaması ✅ canlıda `build-2026-09-14-007` (`7ca58a4`); 16:42:41'te ilk kez çalıştı (çıkış kolu komutla açıldı).

**Aynı akşam, owner onayıyla ([[OR-79]]):** kol dönmezse üye aynı kapıyı 45 sn içinde tekrar okutur, kol **bir kez** daha açılır; yeni giriş yazılmaz, `turnstile.reopened` olayı + `checkIns.reopenedAt`. ✅ Canlıda `build-2026-09-14-008` (`4a0f597`).
**Deneme (OR-79):** turnikeden giren üye kol dönmeden 45 sn içinde giriş kodunu tekrar okutur → kol döner, Hareket Merkezi'nde "turnike kolu yeniden açıldı"; üçüncü okutma reddedilir ("az önce kaydedildi"). Sınır: 45. saniyeden sonra normal geçiş kuralı işler.

**Açık teşhis (owner ile):** "hoş geldin" yazıp bip çalıyorsa firmware darbeyi göndermiştir (sıra: darbe → bip → ekran) — internet o geçişte işini bitirmiştir. Kalan şüpheliler: röle/besleme, COM–OP-R kablosu, turnike kartı, 300 ms darbe. Sonraki arızada: röle kartında DS1 ışığı + klik var mı? Sonra firmware yüklemesi (telemetri, gece yeniden başlatma, tek istek, darbe süresi ölçümü) → [[DEBT-046]]. Owner'ın "cihaz üyeleri hafızasına alsın" önerisi: cihazın okuyucusu olmadığı için bugünkü donanımda işlemez; sıra ölçüm → kablolu ağ → gerekirse çevrimdışı okuyucu fazı (yol haritası önerisi, onay bekler).

**Kilitlenme tekrar ederse:** önce yalnızca **turnike kartını**, düzelmezse yalnızca **ESP/röle kutusunu** kesin —
hangisinin takıldığı böyle ayrılır. Panelden "Giriş"e basılırken röle kartında DS1 ışığı + klik var mı, bakın.

### Firmware v1.5 — 15 Eylül sabahı, sahada bulunan iki hata

- **Karşılama asılı kalıyordu:** sunucudan komutla açmada (`"open"`) ve retten sonra QR yeniden çizilmiyordu; yazı bir sonraki kod
  yenilemesine (25 sn'ye kadar) ekranda kaldı, o sürede kimse okutamadı. v1.3'ten beri vardı. `qrGeriCiz()`.
- **Retler sessizdi:** cihaz yalnızca `no_active_membership`i gösteriyordu. Owner çıkıştan 39 sn sonra giriş okuttu → `checkin_too_soon`,
  ekran hiçbir şey yapmadı, "giriş QR'ı çıkış yapıyor" sanıldı. Artık `apps/web/src/server/turnstile-refusal.ts` dört reddi (paket yok,
  ders/giriş hakkı bitti, az önce geçti) sebebiyle yazıyor — üye ve personel; firmware sebebe göre mesaj seçiyor.
- **Deploy tuzağı:** `build-2026-09-15-001` READY oldu ama App Hosting ROLLOUT OLUŞTURMADI; trafik 10+ dk eski sürümde kaldı.
  Elle başlatıldı (`POST …/rollouts?rolloutId=…` body `{build}`). "Build SUCCESS" deploy demek değil — trafik dağılımına bak.

### Firmware v1.4 — ✅ yüklendi 15 Eylül 09:20 (`0de22d4`, etiket `turnike-v1.4`)

**Ne değişti:** tek TLS bağlantısı açık kalıyor · her kod isteğinde ölçüm (sürüm, RSSI, bellek, açık kalma, darbe
sayacı, açılış sebebi — `BROWNOUT` = besleme düştü) → Ayarlar → Turnike cihazları · panelden **Yeniden başlat**
(`device.restart_requested`, sebep zorunlu; yalnızca ESP kutusu) · gece 04:xx boş kapıda ve ağ bağlıyken 3 dk cevap
yoksa kendiliğinden yeniden başlama · kurulum modu bilinen ağ varsa 5 dk sonra yeniden dener · darbe süresi
`-D DARBE_MS_AYAR=…` ile denenebilir. Sunucu v1.3 ile de uyumlu (ölçüm yok, restart komutu yok sayılır).

**Yükleme:** `~/Library/Python/3.9/bin/pio` BOZUK (Xcode python yolu yok) → `cd apps/turnstile && /usr/bin/python3 -m platformio run -t upload`.

**Yerinde sıra:** (1) yüklemeden ÖNCE donanım: panelden Giriş'e basınca röle DS1 ışığı + klik; COM–OP-R boştayken açık
mı; turnike kartının 12 V adaptörü (etiket akımı, yük altında voltaj); kartın ısınan yeri + havalandırma. (2) yükle.
(3) Ayarlar → Turnike cihazları'nda iki cihazda `turnike-v1.4`, RSSI, bir `son açılış` sebebi görünmeli (`BROWNOUT` olmamalı). (4) Bir
giriş + bir çıkış okut: kol döner, darbe sayacı 2 artar. (5) Panelden "Yeniden başlat" (sebep: deneme) → ~20 sn
sonra ekranlar kod gösterir, açılış sebebi `SW`, Hareket Merkezi'nde olay. (6) RSSI -75'ten kötüyse modem/kablo konuş.

## 🚫 14 Eylül — hakkı biten üye turnikeden giremez ([[OR-78]])

Owner teyit istedi: *"üyeliği olmayan, üyeliği biten kişi kapıda kalsın."* Kural paketsiz/tarihi dolmuş için
doğru çalışıyordu (bugün turnikeden giren 7 kişinin 7'sinin geçerli paketi vardı; 8 Eylül'den beri hiç
`entry_refused` yok — kural gerçek bir kişide henüz tetiklenmedi). **Boşluk:** dersleri bitmiş ama tarihi
dolmamış paket `active` kalıyor ve kapıyı açıyordu (canlıda 2 üye: Ebru Yıldız, Burcu Öztürk — 8 Ders, kalan 0);
limitli fitness hakkı bitince de kapı açıktı.

**Owner kararı:** ikisi de kapıda kalsın. `checkin/domain/entry-gate.ts` (saf) + `crossTurnstile`: sınırsız ·
kalan ders · tutulan ders · kalan giriş → girer; hepsi bitmişse ve bu saate ders rezervasyonu yoksa kol dönmez,
kod harcanmaz, ekran "resepsiyona uğrayın". `member.entry_refused.reason` artık `no_credits_left` /
`no_entries_left` da olabilir (enum genişlemesi, eski olaylar aynı). Pano metni sebebe göre. Çıkış, resepsiyonun
elle girişi ve elle açma değişmedi.

**Durum:** ✅ canlıda — `build-2026-09-14-006` trafiğin %100'ü, commit `4b36ea2`.

**Deneme:** Dersleri bitmiş bir üye (ör. Ebru Yıldız, derse rezervasyonu yokken) giriş kodunu okutur → kol
dönmez, ekranda "resepsiyona uğrayın", panoda "Dersleri bitmiş, turnikeden geçemedi". Aynı üyeye bugün ders
rezervasyonu yapılır, ders saatinden en fazla 1 saat önce okutursa → girer. Sınır: 1 dersi kalan girer.

## 🗓️ 14 Eylül — personel: günlük geçişler, haftalık vardiya planı, rapor ([[OR-77]])

Owner kararları OR-77'de (günde tek blok · onaydan sonra değişiklik = yeniden onay · plan ile turnike
karşılaştırılır, ceza yok · rapor yalnızca yükleyen + owner). **Üç iş, sırayla:**

1. ✅ **Günlük giriş-çıkışlar** — Mesai ekranında owner kartı: önceki/sonraki gün + tarih seçici
   (`?gun=YYYY-MM-DD`, gelecek gün yok). Her personelin vardiya aralığı ve altında o günkü **her geçiş**
   (yeşil giriş · kırmızı çıkış · gri yön bilinmiyor). Sorgu `staff.crossed` olaylarını mevcut
   `(type ASC, recordedAt DESC)` indeksiyle, **aynı yönde** okuyor — yeni indeks yok. ✅ Canlıda
   `build-2026-09-14-003` (commit `9d935f1`).
2. ✅ **Haftalık vardiya planı** — ✅ CANLIDA `build-2026-09-14-004` (13:23), kurallar da yayında (panel +
   `firestore.rules`: `staffWeekPlans` sunucuya kapalı listeye eklendi. Kural deploy edilene kadar yalnızca
   masa rolleri — owner ve resepsiyon, zaten planın editörleri — istemci SDK ile okuyabilir; eğitmen okuyamaz).
   - Çekirdek `identity/domain/week-plan.ts` (saf): taslak kaydet · onaya gönder · onayla · geri gönder ·
     `leaveDaysInWeek` · `planVsActual`. Belge `staffWeekPlans/{pazartesi}`, `draft` + `published` iki katman.
   - Olaylar: `staff.week_plan_draft_saved|submitted|approved|returned`, özne `staffWeekPlan` (yeni tür).
   - Mesai sayfası: owner + resepsiyon için altta **Haftalık vardiya planı** tablosu (cumadan itibaren
     önümüzdeki hafta açılır); personel için **Haftam** kartı (yalnızca yayındaki plan); owner'ın günlük
     listesinde "Plan 09:00–17:00 · 25 dk geç · gelmedi".
   - Pano: "Bu haftanın planı onaylanmadı" (acil) · cumadan itibaren "önümüzdeki hafta onaya gönderilmedi" ·
     cumartesiden itibaren "onay bekliyor". Hiç plan belgesi olmayan stüdyoda sessiz.
   - **Tarayıcıda bakılmadı**; 375/1280 px ölçüsü yapılmadı.

   **Deneme (iş 2):** Resepsiyon hesabıyla `/mesai` → altta tablo → Işıl Hoca'nın pazartesi hücresi → 09:00–17:00
   → "Hafta içi her güne" → "Onaya gönder". Beklenen: durum "Onay bekliyor", eğitmen hesabında "Haftam"da
   hâlâ "Plan henüz onaylanmadı". Owner → "Geri gönder" sebepsiz basılamaz; sebep yaz → resepsiyonda sarı
   kutuda sebep. Yeniden gönder → owner "Onayla" → eğitmenin "Haftam" kartında saatler. Sonra resepsiyon bir
   saati değiştirip gönderir: eğitmen onaylanana kadar **eski** saati görür. Sınır: geçen haftanın tablosu
   salt okunur; çıkış = giriş saati "Tamam"a basılamaz; izinli güne saat yazınca kırmızı uyarı.
3. ✅ **Rapor yükleme** — ✅ CANLIDA `build-2026-09-14-004` (13:23); Storage + Firestore kuralları 13:15te yayınlandı. "Rapor" türündeki izne
   fotoğraf ya da PDF (≤10 sayfa, sayfa ≤10 MB). Ekleyen/gören yalnızca izin sahibi + owner; resepsiyon ve
   diğer hocalar satırda ne düğme ne sayı görür. Kayıt `staffLeaves/{id}/documents` (istemci kuralı yok),
   dosya özel Storage yolunda, 5 dk imzalı link. Olaylar `staff.leave_document_added|removed` (yol yok).
   **`storage.rules`'a yeni yol eklendi — Storage kuralı deploy edilmeden yükleme REDDEDİLİR.**
   Saklama süresi yok → [[DEBT-045]].

   **Aynı gün, owner:** "resepsiyon" (ortak hesap) ve "Işıl Hoca" (owner'ın eğitmen hesabı) plandan çıkarılacak.
   İsim koda yazılmadı — personelde `inShiftPlan` bayrağı, owner tablonun altındaki etiketlerden × ile çıkarır
   (`staff.shift_plan_membership_set`). ✅ Canlıda `build-2026-09-14-005` (14:00, commit `138d06c`). **Owner iki etikete × basmalı** (veri elle yazılmadı).

   **Deneme (iş 3):** Eğitmen hesabıyla "İzin iste" → tür Rapor → gönder. Satırda "Rapor dosyası eklenmedi"
   + "Rapor ekle" → bir fotoğraf ve bir PDF seç. Beklenen: "Rapor (1)"; açınca iki sayfa linki, PDF yeni
   sekmede açılır. Owner hesabında aynı satırda "Rapor (1)" görünür. **Resepsiyon hesabında o satırda rapor
   düğmesi ya da sayısı görünmemeli.** Sınır: 11 dosya seçilirse "en fazla 10 sayfa"; bir .docx seçilirse
   "yalnızca fotoğraf ya da PDF"; "Kaldır" sebep yazılmadan basılamaz; "İzin" türündeki satırda rapor alanı yok.

**Deploy sırası (owner: "tüm işlerini bitir sonra deploy"):** `git push` (panel) + Firestore kuralı
(`staffWeekPlans`) + Storage kuralı (`staffLeaves/.../documents`). İndeks değişikliği yok.

**Deneme (iş 1):** Owner hesabıyla `/mesai` → "Bugün" kartında bugün turnikeden geçen personel ve
geçiş saatleri. Sol oka bas → dünün listesi, başlıkta tarih. Sağ ok bugünde pasif. Tarih kutusunda
yarın seçilemez. Sınır: elle açılmış mesaide "Turnike geçişi yok — mesai elle açılmış" yazar.

## 🎟️ 14 Eylül — ayrılan yerdeki misafir turnikeden, ve yoklamada ([[OR-76]])

Owner: *"yer ayırdığımız kişiler … sistemde olmayabilir dolayısıyla qr okutamazlar … turnike giriş - çıkış
butonu koyalım, sağında çarpı butonu kalsın … olay kaydında bu üyeye ilişkilendirilsin."*

- Seans → Rezervasyon → **Ayrılan yerler** satırında **Giriş / Çıkış** (yalnızca dersin günü) + X.
- Giriş: `class_session.guest_arrived` + `arrivedAt`, sonra kol. Çıkış: yalnızca kol.
- `turnstile.opened_manually` artık `related: { classSessionId, seatHoldId }` taşıyabiliyor.
- Yoklama sekmesinde **Misafirler · x/y geldi**.
- Misafir doluluğa girmez; olayda isim yok.

**Durum:** ✅ canlıda — `build-2026-09-14-002` trafiğin %100'ü (14 Eylül 12:38), commit `0a23089`.

**Deneme:** Bugünkü bir derse "Yer ayır" → satırda Giriş/Çıkış görünür. **Giriş** → giriş kolu döner,
satırda "Geldi HH:MM", Yoklama sekmesinde "Misafirler 1/1 geldi", Hareket Merkezi'nde "Ayrılan yerdeki
misafir derse geldi". Tekrar **Giriş** → kol döner, geliş saati DEĞİŞMEZ. **Çıkış** → çıkış kolu döner.
Sınır: geçmiş bir dersin ayrılan yerinde düğmeler görünmez.

## 🚪 14 Eylül — kaydı uyuşmayan üye kapıda kalmıyor ([[OR-75]])

Owner: *"qr ile giriş yapmayan biri yandan geçmiş olabilir o an enerji kesik olabilir ama çıkış yapmak
istediğinde çıkış yapamıyor."* Doğruydu: çıkış ekranı `already_outside` diye kolu çevirmiyordu
(`decide.ts`), üyenin telefonunda "Geçersiz kod" yazıyordu. "presence has lost" adlı test üyeyi içeride
göstererek çalıştığı için bu durum hiç denenmemişti.

- **Kaydı olmayan çıkış:** kol döner, `member.exited_without_entry` (doluluk oynamaz, giriş uydurulmaz).
- **Yandan çıkıp geri gelen:** giriş ekranında `member.exit_unobserved` (süresiz) + `member.checked_in`.
- Yalnızca kol varken (`atTurnstile`); son geçişten 45 sn içinde tekrar okutma hâlâ reddedilir.
- Şube kapalı görünse de çıkış engellenmez.
- Hareket Merkezi'nde ikisi de uyarı rengiyle görünür.

**Durum:** ✅ canlıda — `build-2026-09-14-002` (14 Eylül 12:38), commit `c740afd`. Canlı ölçüm (son 30 gün): 407 giriş, yalnızca
32 çıkış kaydı, 373 otomatik çıkış; yani üyeler çıkışta çoğunlukla okutmuyor.

**Deneme:** Hiç girişi olmayan bir test üyesiyle **çıkış** ekranını okut → kol döner, Hareket Merkezi'nde
"turnikeden çıktı — girişi kaydedilmemişti". Aynı üye 45 sn içinde tekrar okutursa reddedilir.
Sonra **giriş** ekranını okut, çıkmadan 1 dk sonra tekrar **giriş** okut → ikincisinde kol döner,
"çıkışı görülmeden ayrılmıştı" satırı düşer, doluluk bir artmaz.

## 🔧 13–14 Eylül — turnike montajı, ve eğitmen mesaisi turnikeden

**Eğitmen mesaisi artık turnikeden türetiliyor ([[OR-74]], [[OR-58]]'in yerine).** ✅ **CANLIDA**
(14 Eylül 00:26 push): panel `build-2026-09-13-007` trafiğin %100'ü; `staffShiftClose` fonksiyonu
`europe-west1`de, Cloud Scheduler'da `0 23 * * *` Europe/Istanbul, ENABLED. İlk gece kapanışı
14 Eylül 23:00 — ertesi sabah `/mesai` listesinden kontrol edilecek. Diğer fonksiyonlar bilerek
yeniden deploy EDİLMEDİ (yalnızca `--only functions:staffShiftClose`).

### Nasıl çalışıyor

- Eğitmen **`/mesai`** ekranında "Turnike kodunu okut" der, kapıdaki ekranın kodunu okutur. Kol döner,
  ekran ilk adını söyler, kalan hak göstermez.
- `staff.crossed` yazılır — **`member.checked_in` YAZILMAZ**, doluluk/yoklama/paket hiç sorulmaz.
  Kod `usedByKind: 'staff'` ile harcanır.
- **Günün (İstanbul) ilk geçişi** vardiyayı açar; sonrakiler `StaffShift.lastCrossingAt`i ilerletir.
- **23:00 `staffShiftClose`** açık vardiyayı son geçiş saatine kapatır (`occurredAt` = son geçiş).
  Kaçarsa sorun yok: ertesi günün ilk geçişi dünkünü önce kapatır, sonra yenisini açar.
- Geçişi olmayan (elle açılmış) vardiyaya gece işi dokunmaz (#11).
- Turnikesi olan stüdyoda elle **Başlat/Bitir düğmeleri gizli**; turnikesiz stüdyoda eskisi gibi.
- Mimari: kodu `checkin` tanır (`staffCrossTurnstile`), vardiyayı `identity` yazar
  (`prepareStaffCrossing` / `commitStaffCrossing`). Aradaki bağ bir port (`StaffCrossingPort`);
  iki modül çekirdekte birbirini import etmiyor, Server Action bağlıyor.

### Deneme adımı (canlıya çıkınca)

1. Bir eğitmen hesabıyla `/mesai` → "Turnike kodunu okut" → **giriş** ekranının kodu.
   Beklenen: kol döner, ekranda eğitmenin adı, **kalan hak satırı yok**; panelde "Mesain HH:MM'de başladı".
2. Aynı eğitmen birkaç dakika sonra **çıkış** ekranını okutur. Beklenen: "Geçişin kaydedildi", yeni
   vardiya AÇILMAZ; owner'ın `/mesai` listesinde "sürüyor · son geçiş HH:MM".
3. Check-in ekranındaki içerideki üye sayısı **değişmemeli**.
4. Ertesi sabah: dünkü satır son geçiş saatine kapanmış olmalı.
   Sınır: 23:00'ten sonra geçen biri yeni bir vardiya açar ve o, ertesi günün ilk geçişinde 0 dk kapanır.

### Açık riskler

- Eğitmen çıkarken okutmayı unutursa mesai, gün içindeki son geçişine kapanır — kısa görünür. Kuralın
  doğal sonucu; owner listede "son geçiş"i gün içinde görebiliyor.
- Kamerası açılmayan telefon: resepsiyonun elle açması kolu döndürür ama **mesai yazmaz** (kimin
  geçtiği bilinmiyor). Böyle bir gün olursa o eğitmenin mesaisi eksik kalır.

### Aynı gece: turnike dock'u

Owner: *"turnike giriş çıkış butonlarını biraz daha üste al."* Dock takvimin Ay/Hafta düğmelerine
biniyordu; artık sayfa başlığı ile içerik arasındaki boşlukta (`top-[64px]`, düğmeler bir kademe küçük).
`f8dd75c`, canlıda (aynı build).

**14 Eylül:** owner, *"üye detayında sağ üstteki giriş - çıkış butonlarını kaldır."* Dock üye detayında
(`/members/<id>`) artık çizilmiyor — o sayfanın kendi Turnike Giriş/Çıkış düğmeleri var ve dock
"Düzenle"ye biniyordu. Üye listesi ve `/members/invite` dahil diğer her ekranda duruyor.
`a7a66fd`, ✅ canlıda: `build-2026-09-14-001` trafiğin %100'ü (14 Eylül 10:34).

### Bugün canlıya çıkanlar

- Üye sayfasında **Turnike Giriş / Turnike Çıkış** (yeşil/kırmızı): `recordCheckIn`i çağırıyor, yani
  QR okutmakla aynı kurallar — dersi varsa fitness sayacı işlemiyor, limitli hibritte bir giriş
  hakkı düşüyor, sınırsız fitnesste yalnızca kayıt. Kol da dönüyor, sonuç anında söyleniyor.
- Her ekranın sağ üstünde **Giriş / Çıkış** dock'u (sayfa başlığının altına alındı).
- Turnike beyaz ekran arızası **çözüldü** — bkz. aşağısı.

---

## 🌙 10–11 Eylül gecesi — turnike kilitlendi, para yolları kapandı, izin sistemi geldi

**Panel canlıda `build-2026-09-10-008`** (UTC 22:56, trafiğin %100'ü — OR-17). Bu gecenin
HEPSİ içinde: izin sistemi, kapı cihazları ekranı, kredi kararları, kafe geçmişi.

⚠️ **Ama önce dört build üst üste düştü ve hiçbir şey haber vermedi.** React tiplerini sabitlemek
için koyduğum kök `pnpm.overrides`, kilit dosyasına bir blok yazıyor ve App Hosting'in **donmuş
kurulumu** onu reddediyor (`ERR_PNPM_LOCKFILE_CONFIG_MISMATCH`). Yerelde
`pnpm install --frozen-lockfile` sorunsuz geçiyor ve `pnpm check` yeşildi — yani gate hiçbir şey
göremedi. 22:09'dan 22:50'ye kadar hiçbir iş canlıya çıkmadı.

Düzeltme: `overrides` kaldırıldı, sürüm doğrudan `apps/web`in kendi bağımlılığında sabitlendi
(iç içe duran kopya zaten 19.1.17'ydi; üstteki ona eşitlenince ikizlenme bitiyor ve builder'ın
hemfikir olması gereken bir ayar kalmıyor).

**Alınacak ders, ve CI ölüyken iki kat geçerli:** yerelde yeşil bir gate, işin DEPLOY olduğunu
söylemiyor. `gcloud builds list --region=europe-west4` bu gece tek dürüst araçtı.

⚠️ **VE SONRA PANEL 20 DAKİKA ÇÖKTÜ (02:01–02:20).** İzin listesi `staffLeaves`te bileşik index
isteyen bir sorgu yapıyor; **Firestore bunu yalnızca CANLIDA reddediyor** — emülatör index
uygulamaz, dolayısıyla yereldeki her çalıştırma yeşildi. Bu tuzak zaten bu depoda yazılıydı.

Üç index eklendi ve dağıtıldı (yönler tahminle değil örtük sıralamayla eşleşerek); 26 index `READY`.

**Asıl kusur index değildi:** `Promise.all`, panonun EK listelerini (lead'ler, kapıda kalanlar,
izinler, online ödemeler) taşıyıcı yapmıştı ve biri fırlayınca owner'ın ana ekranı komple
"Application error" oldu. Artık her biri yalıtılmış — hata ne yutuluyor ne öldürücü: konsola
yazılıyor, ekran hangi bölümün gelmediğini söylüyor. **Boş bir liste ile gelmeyen bir liste aynı
görünür, ama zıt şeyler söyler.**

**Yeni bir sorgu canlıya çıkıyorsa index'ini AYNI commit'te yaz.** Emülatör bunu asla yakalamaz.

### Turnike

**`turnike-v1.3` KİLİTLİ ve kartta (13 Eylül, montajda).** Üstüne taşıdıkları: kurulum modu
(WiFi + kimlik cihazın üstünden) · elle uzun `RST` darbesi · panel başlatmanın **altı kez** tekrarı ·
`-D PROB` teşhis modu. Açılış ~17 sn, iki kapı da kodunu alıyor, QR ekranda.

✅ **BEYAZ EKRAN ÇÖZÜLDÜ — ve sebep gevşek kablo DEĞİLMİŞ** ([[DEBT-044]]). Panel, `begin()`
çalıştığı anda henüz hazır olmuyordu; **başlatma altı kez** tekrarlanınca geçti. Owner elektriği
on kez kesip verdi: **10/10**.

Teşhis bir ara "gevşek dupont"a gitmişti ve owner çürüttü: *"kablolarla oynuyorum, ekranlar stabil
duruyor."* Çalışan bir ekranı kabloyla bozamıyorsan temas sağlamdır — ve arıza zaten hep AÇILIŞTA
oluyordu. "Takıp çıkarınca düzeliyor"un sebebi teması düzeltmek değil, **yeniden açılıştı**.
Lehim hâlâ doğru iş (titreşim), ama artık acil değil.

**Ve seri port aslında çalışıyormuş:** aylardır "bu kart log vermiyor" biliniyordu; sebep kartın
kendisi değil **bayat port adıydı**. Kabloyu çıkarıp takınca `usbmodem5C372706761` → `usbmodem1101`
oldu ve uygulama logu aktı. Enstrüman bozuktu, kart değil.

**Bir önceki kilitli hâl `turnike-v1.2`.** Ekran yeniden yazıldı (Türkçe glifli font, tarayıcı köşeleri,
irileşen QR), başlatma dayanıklılaştırıldı ([[DEBT-044]]), çıkış ekranı 180° döndürüldü (gövdeye
ters monte edilmişti). Owner montaja bu sürümle gitti.

**Yazıldı ama KARTA ATILMADI:** kurulum modu (WiFi + cihaz kimliği cihazın üstünden). Derleme yeşil,
kart bağlı değildi. **Bu firmware'in duvardaki üniteye acil ihtiyacı YOK** — o kartın ağı ve kimliği
`secrets.h`'inde yazılı. Değeri iki yerde: ikinci ünite kurulumunda, ve stüdyonun WiFi şifresi
değişirse (bugün o durumda kutu ölür ve düzeltmek için oraya Mac gerekir). Atılınca `turnike-v1.3`
etiketlenecek ve **on kez elektrik kesip verme** testi yapılacak.

### İkinci stüdyo hazırlığı — owner onayladı, ikisi bitti

`TURNSTILE-HARDWARE.md` §5'in üç maddesi: **WiFi cihazın üstünden ✅** · **cihaz kimliği panelden ✅**
(Ayarlar → Tanımlar → Kapı Cihazları; sır bir kez gösterilir, kaybolursa döndürülür) · **kablo
düzeni** spesifikasyonu donduruldu, uygulaması ikinci ünitede (ortak hatlarda dupont yok, kabul
ölçütü on/on temiz açılış).

### Para yolları

| Ne | Durum |
|---|---|
| Cüzdandan tahsilat (Cari Hesap → Tahsil et → **Cüzdan**) | ✅ canlıda |
| Kafe geçmişi — ne alındı, ne ödendi, ne borç | ✅ canlıda |
| Fiziksel POS cüzdan yüklemesi artık **kart tahsilatı** ve POS kasasına düşüyor | ✅ canlıda |
| **POS Kasası** oluşturuldu (`drw_pos_retro`, sıfır açılış, gece döngüsüne dahil) | ✅ |

**HAVA KOLU'nun defteri kapandı:** 9 Eylül'de kartla çekilen 200 ₺'nin tamamı yerine oturdu
(160 cüzdan + 20 su + 20 su), açık bakiye 0, cüzdan 160 ₺. İkinci su **kart** olarak yazıldı;
owner "elden" dediyse nakde çevrilecek — bekliyor.

### Rezervasyon / kredi

**Seans iptali artık kredileri ANINDA iade ediyor** ([[OR-70]]). Eskiden yalnızca seans iptal
oluyor, krediler gece süpürmesine kadar rehin kalıyordu. İptal kutusu onaydan önce **kimin
etkilendiğini** listeliyor.

**Geç iptalde krediye insan karar veriyor** ([[OR-71]]), varsayılan **iade**. Yalnızca stüdyo
kuralından SAPMA kayda geçiyor (`reservation.credit_decided`) ve Aktivite Merkezi'nde yeni
**"Elle Müdahaleler"** filtresinde görünüyor.

**Kapıda kalan üye artık kaydediliyor** (`member.entry_refused`) ve panoda en üstte çıkıyor.
Turnike bağlanınca test edilecek — bugüne kadar sıfır kayıt var, ölçüldü.

### İzin sistemi (yeni)

Mesai sayfasında. **Tutulan şey bakiye değil YOKLUK** ([[OR-72]]): eğitmen aralık bildirir, owner
onaylar/reddeder, ve sistem tek soruyu cevaplar — *o aralıkta hangi dersler eğitmensiz kalıyor*.
Panoya izin değil **eğitmensiz kalan dersler** düşüyor. Bakiye/kıdem aritmetiği bilerek yazılmadı.

### Mobil

**`expo-updates` kuruldu** (OTA). **AMA telefonlardaki 1.7.3 build'inde bu kütüphane YOK** — ona
hiçbir OTA inmez. OTA ancak `expo-updates` taşıyan **ilk mağaza sürümü** çıktıktan sonra çalışır.
`runtimeVersion: appVersion`, yani her sürüm kendi kanalını taşır.

**Banner detay sayfasında görsel yüklenmiyor** — `Mobil 1.7.4 — biriken işler` listesinde, en olası
sebebiyle (query param'dan geçen Storage URL'inin çift çözülmesi), **cihazda doğrulanmadı**.

### Bir hata: React tipleri ikizlendi

`pnpm add expo-updates` kilit dosyasını yeniden çözdü ve `apps/web`in kayan `^19.0.4` aralığını
19.1.17'den 19.2.17'ye taşıdı; bağımlılıklar eskisinde kaldı ve panelin tip kontrolü komple kırıldı.
Kök `package.json`da `pnpm.overrides` ile sabitlendi. **Ders:** kayan bir aralık, ilgisiz bir kurulumda
yeniden çözülür.

### Owner'ın kararını bekleyenler

1. **"Elden" nakit miydi?** Bugünkü ikinci su kart yazıldı; nakitse ödeme iptal edilip nakde çevrilir.
2. **GitHub CI** — işler 4 Eylül'den beri hiç başlamıyor. Sebebi fatura değil, **ticaret kontrolü
   kısıtlaması** çıktı; 27 Eylül akşamı destek talebi açıldı (aşağıdaki 27 Eylül bölümü). Şu an
   `main`'i tutan tek şey yerelde çalıştırılan `pnpm check`; ağ sıfır.
3. **Buzzer** — BC337 alındı, takılmadı; 12 V'a geçilmedi ([[DEBT-038]]). Askıda.
4. **Turnike montajı** ve ilk geçiş testleri.
5. Owner'ın *"bir işim daha olacak"* dediği, henüz anlatılmamış iş.

---

## 🌙 31 Ağustos 2026 — uzun bir gün, on beş deploy

Panel canlıda **`build-2026-08-31-015`** (commit `8e4e263`, trafiğin %100'ü — OR-17: tek dürüst
kanıt Cloud Run trafik dağılımı). **Cloud Functions bugün yeniden dağıtıldı** (`onEventCreated`
16:11:57Z) — şablon bazında kanal susturma orada çalışıyor, panelde değil.

### Canlıya giden işler

| Alan | Ne oldu | Kural |
|---|---|---|
| **Dondurma** | İleri tarihe planlanabiliyor; hak aşımında zorunlu sebep + uyarı | [[OR-50]] |
| **Dondurma** | Süresi dolmuş paketin bitişi ileri alınınca paket **canlanıyor** (kredili paket reddedilir) | [[OR-52]] |
| **Turnike** | Canlı paketi olmayana kol dönmüyor — **çıkış hariç** | [[OR-53]] |
| **Stüdyodan** | Gönderim önizlemesi (kime ne gidecek), **durdurulabilir** gönderim, elle üye grupları, tıklanabilir kitle sayıları | [[OR-48]] · [[OR-51]] |
| **Stüdyodan** | Ekran yeniden tasarlandı: her kanal ayrı kutu + kaç kişiye ulaştığı, "Bildirim Gönder", üç adım, sabit özet | owner onaylı tasarım |
| **Bildirimler** | Şablon bazında kanal susturma; rezervasyon + iptal WhatsApp'ı **kapalı** | — |
| **Takvim** | Ay görünümünde başka ay geri çekildi, ay sınırı isimlendi, bugün çerçeveli | owner onaylı tasarım |
| **Eğitmen** | Kendi üye ekranı (`/trainees`) + Personel'de **davet linki** | [[OR-47]] · [[OR-49]] |
| **AI** | Fit Paket'ten hiç bahsetmiyor · müşteriye "hocam" demiyor · satış dışını 0533'e yönlendiriyor · telefon cevabı tek cümle · 16 Ders (2 aylık) satıyor | — |
| **Check-in** | Hata artık yutulmuyor: oturum/yetki/ağ ayrı ayrı söyleniyor ve konsola yazılıyor | [[OR-42]] hattı |

### Elle düzeltilen canlı kayıtlar

Üçü de **domain üzerinden**, sebebi olayla birlikte — konsoldan elle değil.

- **GÜLNARA YYILMAZ · HAYRİYE BAYRAM** — bitiş tarihi 7 Eylül'e alınmış ama paket `expired` kalmıştı;
  ikisi de aktife alındı (`tools/migration/revive-expired-with-future-date-2026-08.ts`).
- **ESRA TEPE** — 24 Ders satılmış, resepsiyon 8 Ders / 4.200 ₺ yazmıştı. Paket 24 Ders'e, süre
  29.11.2026'ya, tutar 11.000 ₺'ye çekildi; +16 kredi **telafi kaydıyla** eklendi (`granted`
  değiştirilmedi); yanlış ödeme ve satış iptal edilip doğrusu kuruldu. Kalan **23 ders**, borç yok.
  Havale olduğu için kasa etkilenmedi. (`tools/migration/fix-esra-24-ders-2026-08.ts`)

### 🚪 Panelden turnikeyi açmak (1 Eylül)

Owner: *"panelden resepsiyon açabilmeli çift yönlü olarak turnikeyi."*

Ortaya çıkan şey şuydu: `openTurnstileManually` Ağustos sonundan beri **olay yazıyor ve cihaza hiç
ulaşmıyordu**. Yani panelde bir "elle aç" kaydı vardı ve o kayıt hiçbir zaman bir kolun dönmesine
karşılık gelmiyordu. Kimse fark etmemişti çünkü kimse denememişti.

Kurulan yol, ret bildirimiyle aynı desen: `turnstileCommands/{deviceId}` altında cihaz başına **tek**
komut, **20 saniye** ömürlü, cihaz okuduğu anda silinir. Kalıcı kuyruk yok — vazgeçilmiş bir açma
on dakika sonra kapıyı kimsenin beklemediği bir anda döndürmesin.

Düğmeler **Giriş / Çıkış ekranında**, iki kapı iki ayrı düğme (tek düğme resepsiyona hangi kolun
döneceğini tahmin ettirirdi). Ekranda kimse karşılanmaz — kimin geçtiğini bilmiyoruz, ve bilmediğimiz
şeyi yazmayız (#11). Kimin **açtığı** ve sebebi olayda duruyor.

Turnikesi olmayan stüdyoda bölüm hiç görünmez.

### 💸 SAKİNE GÜMÜŞ — eski fiyatla satılmış paket (2 Eylül)

Hibrit Aylık paketi **7.000 ₺** yazılmıştı; katalogdaki güncel fiyat **nakit 5.850 / kart 6.500**.
Yani tutar fiyat değişmeden önceki tutardı, üstelik tahsilat hiç kaydedilmemişti — üye nakit ödemiş,
kayıtta 7.000 ₺ borç duruyordu. Owner doğruladı: **5.850 ₺, nakit, 1 Eylül.**

`tools/migration/fix-sakine-hibrit-fiyat-2026-09.ts` — yanlış satış **sebebiyle iptal**, doğrusu
kuruldu, nakit tahsilat Merkez Kasa'ya 1 Eylül tarihiyle yazıldı. **Aboneliğe dokunulmadı**: ürün,
tarihler ve krediler zaten doğruydu; yeni satışın satırı aynı abonelik kimliğini gösteriyor.

**Neden indirim olarak yazılmadı:** `discountSale` ile 1.150 ₺ indirim yazmak kolaydı ve yanlış
olurdu. İndirim, stüdyonun **bilerek** verdiği tavizdir ve ölçülmesinin sebebi "vermeye devam edelim
mi" sorusudur ([[OR-32]]). Burada taviz yok, eski fiyat var. İndirim diye kaydetmek, hiç yapılmamış
bir indirimi rapora sokardı.

**Bilinen ayrıntı:** tahsilat 1 Eylül'e yazıldı ama satış kaydının kendi tarihi 2 Eylül (kayıt o gün
kuruldu; `sell` satış tarihini saatten alıyor, dışarıdan verilemiyor). Yani satış raporunda 2 Eylül,
tahsilat raporunda 1 Eylül. Paranın girdiği gün 1 Eylül ve orası doğru.

### 💸 Eski fiyatla satılmış iki hibrit paket + test hesabının borcu (2 Eylül)

`Hibrit Aylık — 2 Fitness + 1 Pilates` güncel fiyatı **nakit 5.000 / kart 5.500**; iki üyeye eski
fiyat (6.000) yazılmıştı.

- **SELMA BOZKURT YILDIRIM** — 6.000 satış, 5.000 nakit ödenmiş → kayıtta 1.000 ₺ borç görünüyordu.
- **EBRU KILIÇ** — bakiyesi zaten sıfırdı; bozuk olan kaydın ŞEKLİYDİ: eski fiyatı 5.000'e indirmek
  için **1.000 ₺'lik "hediye" indirimi** yazılmış. Öyle bir hediye verilmedi. İndirim raporunun tek
  varlık sebebi *"bu tavizi vermeye devam edelim mi"* sorusudur ([[OR-32]]); hiç verilmemiş bir
  tavizi oraya yazmak o sorunun cevabını bozar.

`tools/migration/fix-hibrit-eski-fiyat-2026-09.ts` — ödemeler ve satış sebebiyle iptal, doğrusu
5.000'den kuruldu, ödemeler **özgün tarih ve yöntemleriyle** geri yazıldı. Kasa net değişmedi.

**YUNUS TEST** — ekranlar yalan söylemiyordu: hesabın gerçekten **2.500 ₺ açık satışı** vardı,
denemede kalmış. Filtreyle gizlemek yanlış cevap olurdu; **gizlenen bir alacak hâlâ alacaktır.**
`tools/migration/cancel-test-open-sales-2026-09.ts` onu sebebiyle iptal etti (yalnızca hariç tutulan
hesaplar, yalnızca `open` satışlar — tahsil edilmişlere dokunulmadı).

Ayrıca **raporlar da artık `excludedMemberIds`i okuyor.** Pano bunu 27 Ağustos'ta öğrenmişti,
raporlar öğrenmemişti. Rapor bir okuma modelidir; aynı kural oraya da geçerli.

## 🧾 4 Eylül gecesi — Hareket Merkezi'nde HİÇBİR tutar yazmıyordu

Owner ekrana bakıp *"bu ne ya, hiçbir şey anlaşılmıyor ki ne olduğu"* dedi. Haklıydı: satırlar
*"— tutarındaki satışı tamamen tahsil edildi"*, *"— tahsilat alındı"* diyordu. Para geçen her satırda
paranın kendisi eksikti.

```ts
const money = (kurus: unknown) => typeof kurus === 'number' ? … : '—'
```

Finans olaylarının yükü parayı **nesne** taşır (`{ amount, currency }`), sayı değil. `typeof` hiçbir
zaman `'number'` olmadığı için HER tutar "—" görünüyordu — Hareket Merkezi açıldığından beri.

Aynı hatanın kuzeni üye portalında da yaşanmıştı (`Number(e.priceAgreed)` bir Money nesnesinde
`NaN`). Ortak sebep: **`Money` bir sayı GİBİ okunuyor.** İkisi de kabul ediliyor artık, çünkü log
sonsuza kadar duruyor ve geçmiş bir olayı okunamaz yapmak onu kaybetmekle aynı şeydir. Üç test.

### 💳 Kart farkı düzeltmesi — dört üye, ve BENİM bir hatam

Dört kayıt düzeltildi (satış nakit fiyatından kurulup kart fiyatından tahsil edilmişti):
Leman Demirel Tatoğlu 9.500 · Hayrunisa Kıraç 8.600 · İrem Kılıç 4.500. **Ciro 2.100 ₺ düzeldi**
(Elif'in 1.250'siyle birlikte 3.350).

**İlk tur hatalıydı ve sebebi yazılmaya değer:** vaka tablosuna abonelik kimliklerini bir ekran
çıktısından kopyaladım, o çıktı `.slice(0, 24)` ile KESİLMİŞTİ. Yeni satışlar var olmayan bir
aboneliğe bağlandı ve script ikinci üyede "Entitlement not found" ile durdu.

**Kural, onarım script'inin içine yazıldı: kimlik asla ekrana basılmış metinden alınmaz.** Kesilmiş
bir id yanlış bir id'dir, ve para kaydında yanlış bir bağ GÖZLE GÖRÜLMEZ — satış ekranda doğru
görünür, yalnızca hiçbir pakete bağlanmaz. Onarım turu, yazmadan önce her kimliğin var olduğunu
doğruluyor.

### 🚫 Neslihan Eroğlu — hiç girmemiş bir para defterde duruyordu

```
27.08 14:52  paket satıldı 8.500 ₺ · 9.500 ₺ tahsilat yazıldı
31.08 11:20  paket İPTAL · sebep "iptal etti" · iade YOK
```

Owner: *"Neslihan hiç ödememiş aslında, kasada yok yani, yanlış yapılmış."*

**"Kasadan düş" DENDİ ama işlem o değil:** kasa çıkışı *"para ÇIKTI"* demektir; burada para hiç
GİRMEDİ. Çıkış yazmak, olmamış bir girişi olmuş sayıp üstüne olmamış bir çıkış eklemek olurdu — iki
uydurma hareket, ikisi de raporlarda. Doğrusu tahsilatın İPTALİ: kayıt silinmez, sebebiyle durur,
ciroya girmez (I-31).

**Satış da iptal edildi.** Yalnızca ödeme iptal edilseydi satış 8.500 ₺ AÇIK BORÇ olarak kalır ve
Neslihan vazgeçtiği, hiç ödemediği bir paket için borçlu görünürdü.

**Sonuç: tahsis edilemeyen fazla 0 ₺.** Beş kaydın beşi de kapandı.

## 💸 4 Eylül akşamı — kart farkı satışa yazılmıyordu, ve panel kayıtlı üyeyi tanımıyordu

Owner bir üye kartı gönderdi: *"neyle ödenmiş, gerçek değil fiziksel POS bence."* Etiket doğruydu
(`credit_card` = fiziksel POS, `online` = sanal POS), ama bakarken iki ayrı hata çıktı.

### 1 · Satış nakit fiyatından kuruluyordu, tahsilat kart fiyatından

```
priceAgreedKurus: toKurus(effectivePrice)   → 12.750  (nakit)
collectedKurus:   amountKurus               → 14.000  (kart farkı dahil)
```

Ekran kart farkını `owedKurus`a ekliyor ve tahsilatı ona göre yapıyordu, ama SATIŞI farksız fiyattan
kuruyordu. Aradaki tutar hiçbir satışa tahsis edilemeden ödemenin üstünde "üye alacağı" olarak
kalıyordu (I-33) — ve ekran bunu göstermiyordu bile, çünkü satış kendi içinde kapanmış görünüyordu:
*"Kalan bakiye 0"*.

Çift yönlü sessiz bir hata: **ciro kart farkı kadar EKSİK, üyenin alacağı o kadar FAZLA.**

**Ölçüldü — 5 satış, 4.350 ₺:** Leman Demirel Tatoğlu 1.000 · Hayrunisa Kıraç 800 · Neslihan Eroğlu
1.000 · İrem Kılıç 300 · Elif Atalay Öztürk 1.250. Hepsi `credit_card`, 21 Ağustos–4 Eylül.

İndirim tabana uygulanmaya devam ediyor: indirim pakete verilir, kart farkına değil.

### 2 · Bekleyen online satış, kayıtlı üyeyi HİÇ tanımıyordu

```
context.buyerPhone = "+905380895488"    ← E.164
findByPhone bekler = "905380895488"     ← benzersizlik anahtarı
```

Baştaki artı yüzünden arama hiçbir zaman eşleşmiyordu, ve pano **her seferinde yalnızca "Yeni üye
oluştur"** öneriyordu. Yani zaten kayıtlı bir üye için tek tık: ikinci üye, ikinci paket, ikinci kez
sayılan tahsilat.

**4 Eylül'de ramak kaldı.** Elif Atalay Öztürk 18:43'te resepsiyonca elle kaydedildi, 18:49'da online
ödemesi düştü — aynı telefon, aynı tutar, aynı paket — ve pano onu tanımayıp "yeni üye" dedi. Owner
basmadan önce sordu.

## 📞 4 Eylül — AI kapanışta numara veriyor, aranan lead listeden çıkıyor

**1 · Kapanışta telefon** ([[OR-65]]). Müşteri teşekkür edip vedalaştığında AI stüdyonun numarasını
bir kez yazıyor. Her cevabın sonuna DEĞİL — her mesajda tekrarlanan bir numara okunmayan bir imzaya
döner. Numara koda yazılmadı: bilgi kartındaki İLETİŞİM satırından okunuyor, çünkü stüdyo başına
değişir ve ezberden yazılan yanlış bir numara hiç vermemekten kötüdür.

**2 · Aranan lead ertesi gün çıkmıyor** ([[OR-66]]). `hot_lead` soğuma listesine girdi: 7 gün.

**Not için yeni bir kavram uydurulmadı** — `Interaction` zaten tam bunu modelliyordu: `kind: 'call'`,
`outcome: 'reached' | 'no_answer' | 'callback'`. Yani "görüşüldü / açmadı / gelecek" aylardır
duruyordu ve ekran onu kullanmıyordu. **Bugünlerde dördüncü kez aynı şekil:** mekanizma var, çağıran
yer onu kullanmıyor.

Lead satırında tik artık önce *"ne oldu"* diye soruyor: üç düğme, not isteğe bağlı (boşsa sonucun
Türkçesi yazılıyor). Kalıcı kayıt lead'in geçmişine, kısa not bugünün satırına.

## 📱 4 Eylül — Mobil 1.7.2 gönderildi

| | Durum |
|---|---|
| **Android** | `1.7.2 (15)` **ÜRETİMDE, %100** · sürüm notu yazılı ve doğrulandı |
| **iOS** | `1.7.2 (14)` App Store Connect'e yüklendi · **incelemeye GÖNDERİLMEDİ** |

**OWNER KARARI: iOS de 1.7.2 olacak** (2026-09-04). Gerekçesi repo'nun kendi ilkesi —
`app.config.js`: *"sürümler TOPLU çıkar; herkesin ayrı sürümde olması 'uygulama ne yapıyor' sorusunu
cevapsız bırakır."* İki mağazada iki farklı sürüm tam olarak odur. Benim önerim 1.7.1'in geçmesiydi
(inceleme sayacı sıfırlanmasın diye); owner sürüm birliğini öne aldı ve gerekçesi daha güçlü.

**iOS `1.7.2 (14)` App Store Connect'e YÜKLENDİ** ve seçilmeye hazır. Kalan adımlar ASC'de, elle
yapılır — `eas submit` yalnızca yükler, incelemeye göndermez:

1. Bekleyen `1.7.1`i **Remove from Review**.
2. Sürüm numarasını `1.7.2` yap (düzenlenebilir durumdaysa) ya da **+ Version → 1.7.2**.
3. **"What's New" TR *ve* EN dolu** — TR boşsa *"Add for Review"* GRİ KALIR (bir gün kaybettirmişti).
4. Build olarak **`1.7.2 (14)`** seç.
5. İnceleyen notuna: **"Giriş TELEFON NUMARASI ile yapılır, e-posta ile değil."** + test hesabı
   `0500 000 00 01` / `Yu156211`. Bu cümle yazılmazsa inceleyen e-posta alanı arar ve reddeder.

Metinler hazır: `scratchpad/ios-1.7.2.md`.

**Sürüm notu betiği işe yaradı (`pnpm android:notes`).** Gönderimden hemen sonra çalıştırıldı,
*"SÜRÜM NOTU YOK"* diye bağırdı, not yazıldı ve doğrulandı. Dün iki kez düşülen çukur bu sefer
görüldü — çünkü ölçülebilir hâle getirilmişti.

## 💰 4 Eylül — Kasa hareketleri, ve finansın olmayan yarısı

Owner: *"Burada detaylı kasa hareketi olmalı; nakit ne kadar, KK ne kadar diye ödeme tiplerine göre
filtrelesin, günlük/haftalık/aylık/yıllık gruplasın, tıklayınca o gün kimden ne geldi gitti görelim."*

Ekranı yapmadan önce ölçüldü, ve istenen şeyin **yarısının kaydı yoktu.**

**Giriş tarafı tamdı** — 17 Temmuz'dan bu yana nakit 785.050 · online 99.500 · kredi kartı 80.600 ·
havale 73.650 ₺, toplam **1.038.800 ₺**, hepsi tarihi/üyesi/yöntemi/alanıyla.

**Çıkış tarafı HİÇ YOKTU** (DEBT-037): finans modülünde gider tarafı bulunmuyordu. Eğitmene nakit
ödendiğinde bordro "ödendi" derdi, kasa düşmezdi; bankaya para yatırmanın yazılacak yeri yoktu.

Sonucu ekranda duruyordu: **Merkez Kasa 17 Temmuz'dan beri AÇIK, beklenen 774.061 ₺.** Çekmecede o
para yoktu — bankaya ve ödemelere gitmişti. Kasa yedi haftadır kapanmıyordu çünkü **dürüstçe
kapanamıyordu**: gün sonu yapılsa devasa bir fark çıkardı. Kapanmayan bir kasa, kimsenin bakmadığı
bir sayıdır.

Ekranı yalnızca giriş tarafıyla yapmak, çıkış sütununu boş gösterip *"hiç para çıkmıyor"* demek
olurdu — yanlış rakamdan beteri: doğru görünen yanlış bir tablo. Owner ikisini birden istedi.

### Yapılanlar

**`cash.withdrawn` — finansın ilk çıkış olayı.** Dört kapalı kategori: `bank_deposit` ·
`trainer_pay` · `expense` · `owner_draw`. Serbest metin olsaydı altı ay sonra aynı şeyin dört yazımı
("eğitmen", "hoca ödemesi", "Buse", "maaş") ve toplanamayan bir rapor çıkardı. **`owner_draw` ayrı
duruyor ve gidere karışmıyor**: owner'ın çektiği para stüdyonun maliyeti değildir, gidere yazılırsa
işletme olduğundan pahalı görünür.

**Dört ret, hepsi test edildi:** kapalı kasadan para çıkmaz (sayılmış bir kasayı sonradan değiştirmek
o sayımı yalan yapar) · sıfır/eksi tutar reddedilir (eksi bir çıkış, adı konmamış bir giriştir) ·
**kasada olandan fazlası çıkmaz** (fark ileri bir tarihe taşınmaz, burada görünür) · sebep zorunlu
(sebepsiz bir çıkış ile sayım farkı altı ay sonra ayırt edilemez).

**Yetki: para çıkarmak OWNER'a özel.** Tahsilat resepsiyonun işi; kasadan para çıkarmak bir harcama
kararıdır ve o kararın sahibi stüdyonun sahibidir — fiyat listesindeki kuralın aynısı (AD-46 hattı).

**Kasa Hareketleri ekranı:** gün/hafta/ay/yıl gruplama, ödeme tipi filtresi, satıra dokununca o
dönemin dökümü — saat, kim/sebep, tip, tutar. Giriş yeşil, çıkış kırmızı. **Hafta pazartesi başlıyor**
(`getDay()`in pazar-başlangıcı, pazar günkü parayı bir önceki haftaya yazardı). **İptaller listede
kalır, toplama girmez** (I-31): hatayı gizleyen bir liste kasayla karşılaştırılamaz. **Çıkış toplamı
yalnızca varsa yazılıyor** — sıfır bir çıkış "hiç para çıkmıyor" diye okunur, oysa doğrusu "henüz
kimse girmedi"dir.

Okuma **tarihle sınırlı** (son 12 ay, `listPaymentsBetween`): bugün 183 ödeme var ve hepsini okumak
ucuz görünüyor, ama üç yıl sonra aynı ekran her açılışta binlerce belge okur — ve o günü fark eden
olmaz, ekran yalnızca yavaşlar. Gruplama pencerenin içinde, ekranda: owner gruplamayı anlık
değiştiriyor.

### ⏭ Bunun ardından yapılacak ilk iş

**774.061 ₺'lik hayaleti kapatmak.** Artık yolu var: `bank_deposit` ve `trainer_pay` çıkışları
girilecek, sonra ilk kez dürüst bir **gün sonu** yapılabilecek. Bu bir yazılım işi değil — owner'ın
hangi paranın nereye gittiğini bilmesi gerekiyor, ve o bilgi sistemde yok.

## 🏋️ 4 Eylül — Hibrit üyeler için iki program: "Hibrit 1" ve "Hibrit 2"

Owner: *"Hibrit paketlerde fitness'a gelenler 1 gün ya da 2 gün geliyor, bunlara program lazım. Bu
arada bunlar güçsüz kadınlar, ona göre yap."*

Stüdyodaki üç şablon da **üç günlüktü** (Program A/B, İleri Program A). Haftada bir gelen birine üç
günlük program vermek, programın üçte birini yapmasını istemektir — ve hangi üçte biri yapacağını
kişi kendi seçer. Yani hibrit üyesi ya yanlış programı alıyordu ya hiç almıyordu.

**Hibrit 1 — tek gün, TÜM VÜCUT.** Bölünmüş program tek günde işe yaramaz: haftada bir antrenman
yapan biri için o antrenman her bölgeye dokunmalı. Sıra ağırdan hafife.

**Hibrit 2 — iki gün, ALT / ÜST.** İki gün bölmeye yeter ve bölmek her bölgeye daha fazla iş düşürür.
Aynı bölge üst üste çalışılmadığı için gün sırası serbest.

**Güçsüz başlangıç için üç seçim, üçü de bilinçli:** makine ağırlıklı (serbest ağırlık denge ve teknik
ister; makine hareketin yolunu kendi çizer) · **12–15 tekrar, 60–75 sn** (düşük tekrar + ağır yük,
formu oturmamış birinde riski artırır) · **tempo `2-0-2`** (yeni başlayan ağırlığı düşürür ve sallar;
sayılan tempo bunu birinin başında durmasına gerek kalmadan engeller).

### 🔧 Multi press: eklenmedi, çünkü ZATEN VARDI

Owner *"multi press aldık; incline, normal chest press ve shoulder press'i kütüphaneye ekle"* dedi.
Ölçüldü: **üçü de kütüphanede var**, aktif, ve alanları eksiksiz dolu — açıklama, ipuçları, sık
yapılan hatalar, video, fotoğraf, gif. Kopyalarını eklemek kütüphaneyi bozardı: aynı hareketin iki
kaydı, programı yazana hangisini seçeceğini sorar ve iki üye aynı hareketi farklı adla görür.

Makinenin üç pozisyonu da kullanılıyor ama **üçü aynı güne konmadı** — yeni başlayan bir kadında
göğüs/omuzu şişirip sırtı aç bırakırdı. `Incline Chest Press`, `Chest Press (Düz)`'ün
**alternatifi** olarak bağlandı: makine doluysa ya da kişi sıkıldıysa aynı iş eğik pozisyonda yapılır.
`alternativeExerciseId` alanı tam bunun için var.

**Script kimliklerle çalışıyor, adlarla değil** (`tools/migration/seed-hibrit-programlari-2026-09.ts`)
ve yazmadan önce kütüphaneyi doğruluyor: bir kimlik tutmazsa DURUYOR. Yanlış hareket taşıyan bir
şablon, bir eğitmenin fark etmesi en zor hatasıdır — ad doğru görünür, hareket yanlıştır.

## ☕ 4 Eylül — Kafe hesabı: ödemeden çıkılan kahve artık kayıtta

Owner: *"Stüdyoda kahve su içiyorlar ödemeden gidiyorlar. Biz bunları üyeye atayalım, gün saat olarak
adet olarak hesabı burada görsün, isterse ödesin."*

**Yeni bir defter AÇILMADI.** Ürün satışı zaten vardı; eksik olan tek şey **ödemenin zorunlu
olmasıydı** — nakit/havale/kart/cüzdan, ve kahvenin sorunu tam olarak buydu: o an ödeme yok. `sell`
zaten `payment: null` kabul ediyordu (borç `balanceDue`ya düşer); eksik olan oraya giden yoldu.
İki defter, *"üye ne kadar borçlu"* sorusunun iki cevabı demektir ve bu hafta o hatanın bedeli iki kez
ödendi.

**Resepsiyon tarafı**
- Üye sayfasında yeni **Kafe Satışı** sekmesi: ürünler, adet, ve birincil düğme **"Hesabına yaz"**.
  Nakit/kart/cüzdan da orada, üye o an ödemek isterse başka ekrana gitmesin diye.
- **Ürün Sat** ekranına da *"Hesabına yaz (şimdi ödeme yok)"* eklendi — aynı iş iki ekrandan
  yapılabilmeli, ve iki ekranın seçenekleri farklıysa hangisinin doğru olduğu sorusu doğar.

**Üye tarafı**
- Portal ana sayfasında **Kafe hesabım**: toplam + ne, kaç adet, hangi gün saat kaçta.
- **Borç yokken kart hiç çıkmıyor.** "0 ₺ borcun var" diyen bir kart, her açılışta bir borç
  hatırlatmasıdır.
- İki yol, owner'ın dediği gibi: **cüzdandan öde** (bakiye yetiyorsa) ya da **cüzdana yükle**;
  yetmiyorsa ödeme düğmesi hiç görünmez — basıldığında reddedilecek bir düğme, olmayandan kötüdür.
  Resepsiyondan nakit/kartla ödeme de kartın altında bir cümle olarak duruyor.

**PAKET BORCU BURAYA ÇIKMAZ** (owner kararı). Ölçüldü: o gün **10 üyenin 90.900 ₺ açık paket borcu**
vardı ve bir kısmının ödeme anlaşması sözlüydü. Kahve borcuyla aynı ekrana koymak ikisini de yanlış
anlatırdı — biri "ha evet, unuttum", öbürü bir görüşmenin konusu. Ayrım **pozitif bir işaretle**
yapılıyor (`SaleLine.retailProductId`), yokluğa bakarak değil: yarın eklenecek bir ücret satırı
sessizce kafe borcu sayılmasın. (`sale.created` yalnızca `lineCount` taşıdığı için bu alan olay
şeması değil, durumdur.)

### 🐞 Yanında çıkan sessiz hata: `collect` cüzdanı düşürmüyordu

`sell` cüzdanı satış anında düşürüyordu, `collect` düşürmüyordu. Yani bugüne kadar var olan bir borç
`method: 'wallet'` ile kapatılsaydı **borç kapanır, bakiye olduğu gibi kalırdı** — yoktan para. Kimse
denemediği için ortaya çıkmamıştı; kafe hesabını cüzdandan ödetme ihtiyacı denetti. `sell`in yaptığının
aynısı eklendi: aynı işlemde düş, sıfırın altına inmeyi reddet (I-37). Üç test, en önemlisi
**yetersiz bakiyede hiçbir şey yazılmadığı**.

### ⏭ Bu işin kalan parçası

**Mobil ekran yok.** Portal bugün canlıya çıkabilir; uygulama bir sonraki sürümü bekler. Sıralama
ölçüme dayalı: 177 aktif üyenin **138'i portalı açmış, mobil uygulaması olan 58**. Payload (`/api/
member/home` → `cafeAccount`) ve ödeme ucu (`/api/member/cafe-pay`) **hazır**, yani mobil tarafta
kalan yalnızca ekran.

## 📍 3 EYLÜL 21:15 — NEREDE KALDIK

**Canlıda:** panel `build-2026-09-03-011` (%100) · `whatsappWebhook` bugün iki kez dağıtıldı ·
mobil **1.7.1** — Android üretimde (versionCode 14, %100, sürüm notu yazılı), iOS **incelemede**.
Her şey push'lu, çalışan dizin temiz.

**Uzun bir gündü — dokuz iş kapandı:**

| # | Ne | Nerede anlatıldı |
|---|---|---|
| 1 | WhatsApp asistanı artık kiminle konuştuğunu biliyor; üye lead sayılmıyor | [[OR-63]] |
| 2 | Bir kere aranan yarın listeye düşmüyor (5 tür, süreleri ayrı) | [[OR-62]] |
| 3 | Satışa hazır müşterinin uyarısı log'a değil owner'a gidiyor | secrets bağlandı |
| 4 | Hibrit paket üyenin telefonunda tek kart + ileri tarihli paketin başlangıcı | 1.7.1 ile inecek |
| 5 | İki PAYTR panel ödemesi deftere alındı, üyelere eşleştirildi, borç yok | 3 break-glass script |
| 6 | İptal edilmiş satış artık canlı satışın üstüne yazmıyor (6 paket düzeldi) | kod hatası, 4 gündür |
| 7 | Bayat sekme uyarısı: ⌘K paleti ve antrenman yayınlama | [[DEBT-043]] geri kalanı |
| 8 | Play sürüm notu artık ölçülebilir (`pnpm android:notes`) | iki kez boş çıkmıştı |
| 9 | Program sürümü geri çekme — yeni olay, owner onaylı | [[OR-64]] |

### ⏭ SIRADAKİ — açık işler, ölçülmüş hâliyle

**Yarın/hafta içi, yazılım:**

1. **Ayşegül'ün v2/v3'ünü geri çek.** Özellik canlıda; sebebiyle geri çekilecekler
   (`prg_01KZ47J0VF1JFT0G37Y5SSZG3F`, v2 ve v3 — v4 güncel kalacak). Bu özelliğin ilk müşterisi.
2. **Peşin fiyatına taksit — ÖNCE 5 DAKİKALIK TEST, kod değil.** PAYTR mağaza ayarında 2 taksiti aç →
   bizim panelden 100 ₺ / 2 taksit link kur → kart adımında "P.F." çıkıyor mu. Çıkıyorsa iş biter.
   Çıkmıyorsa büyük iş: `pft` yalnızca Link API'de, ve orada `callback_id` link başına tek — çok
   kişilik linklerimiz çalışmaz. **Test sonucu görülmeden başlanmayacak.**
3. **DEBT-043** — bayat sekme uyarısı panelin geri kalanına; ortak bir `saveErrorMessage(e, fallback)`.

**Turnike — Pazartesi/Salı:** aşağıdaki bölüm aynen geçerli. Röle kontak kabloları + buzzer devresi
(parçalar sipariş edildi, kod hazır: `BUZZER_NPN = false` → `true`).

**İnsan işi — yazılımda yapılacak bir şey yok:**

- **2 cevapsız WhatsApp sohbeti** (ölçüldü 3 Eylül: `handoff` 1 · `unanswered` 1)
- **3 eğitmenin 3'ü hâlâ hiç giriş yapmamış** — Işıl, Buse, Reyhan; davet linki 7 gün geçerli
- **iOS 1.7.1 incelemesi** — reddedilirse ilk bakılacak yer: inceleyene "giriş TELEFON NUMARASI ile
  yapılır" cümlesi yazıldı mı
- **Resepsiyona anlatılacak:** ödeme linki **bizim panelden** kurulur — PAYTR panelinden kurulan link
  parayı tahsil eder ve deftere HİÇ uğramaz

### ⚠️ BUGÜNÜN DERSİ, üç kez tekrarlandığı için yazılıyor

Üç ayrı hata, tek bir şekil: **mekanizma vardı, çağıran yer onu kullanmıyordu.**

- `healthCheck` sırları bağlamıştı, `whatsappWebhook` bağlamamıştı → uyarı log'a düşüyordu
- `isStaleDeployment` yazılmıştı, panelin 2 ekranına bağlıydı → Işıl "Yayınlanamadı" gördü
- `foldTr` tek yere alınmıştı ama palet hatayı hiç yakalamıyordu → "Sonuç yok" yalanı

Üçünün de ortak sebebi: **eksiklik hiçbir yerde hata gibi görünmüyor.** Kod çalışır, fonksiyon
başarıyla döner, ve yalnızca bir yerde bir şey eksik kalır. Bir sonraki ortak yardımcı yazıldığında
soru şu olmalı: *"bunu çağırması gereken kaç yer var ve kaçı çağırıyor?"*

---

## 📍 3 Eylül 14:40 — o ana kadar

**Canlıda:** panel `build-2026-09-03-001` · `whatsappWebhook` bugün iki kez dağıtıldı (üye tanıma,
sonra bildirim sırları). Her şey push'lu.

**Bugün kapanan üç iş** (üçü de aşağıda ayrıntılı): asistan artık kiminle konuştuğunu biliyor · bir
kere aranan üye yarın tekrar listeye düşmüyor · satışa hazır müşterinin uyarısı artık log'a değil
owner'a gidiyor.

### 💳 PAYTR panelinden kurulan link, panele HİÇ ulaşmıyor (3 Eylül akşamı)

Owner iki ödeme linkini **PAYTR'ın kendi panelinden** kurup gönderdi ve akşam ikisi de ödendi
(9.500 ₺ × 2, `P.F. 2 Taksit %7.06` — peşin fiyatına taksit, komisyonu stüdyo üstlendi). Panelde
hiçbir yere düşmedi.

**Sebep, callback'in nasıl eşleştiğinde:**

```
Link API : hash = callback_id + merchant_oid + salt + status + total_amount
                  ↑ callback_id = BİZİM referansımız; linki kurarken biz gönderiyoruz
iFrame   : hash = merchant_oid + salt + status + total_amount
```

`handlePaytrCallback`, gelen referansa karşılık **bizim `PaymentIntent`**imizi arıyor. PAYTR panelinden
kurulan linkte `callback_id` yok ve `merchant_oid` PAYTR'ın kendi numarası — biçim farkı tek bakışta
görülüyor: bizimki `4a33bb2aec474fee82202cf49c487860` (32 hane hex), o ödeme
`S1788454546036736112547192168`. Eşleşecek kayıt yok, log'a `unknown ref` yazılıp bırakılıyor.

Ölçüldü: o akşam **tek bir callback log'u yok** · `paytrCollections` 3 → değişmedi ·
`paymentIntents` 105 → değişmedi. Yani yutulmuş bir hata değil; bildirim hiç gelmedi.

**KURAL: ödeme linki BİZİM panelden kurulur.** PAYTR panelinden kurulan link parayı tahsil eder ve
stüdyonun defterine hiç uğramaz.

### 🧾 O iki ödemenin deftere geçirilmesi (3 Eylül, break-glass)

Resepsiyon owner'ı beklemeden paketleri tanımlamış ve link ödemesini göremediği için satışı **nakit
fiyatından (8.500 ₺)** yazmış. Ölçüm owner'ın anlattığından bir yerde ayrıldı ve script o yüzden
durmadı: *"nakit/havale diye kaydetmiş"* denen ödeme **hiç kaydedilmemişti** — iki üye de 8.500 ₺
BORÇLU görünüyordu, kasada olmayan bir nakit yoktu.

Katalog: `Fitness - 3 Aylık` → **kart 9.500 / nakit 8.500**. Kartla ödendi, dolayısıyla satışın tutarı
KART fiyatıdır. 8.500 bırakıp 9.500 tahsil etmek uydurma bir fazla tahsilat, 8.500 tahsil etmek ise
hiç verilmemiş bir indirim yaratırdı ([[OR-32]]).

Üç script, üçü de domain üzerinden ve sebebiyle:

1. `record-paytr-panel-collection-2026-09.ts` — iki tahsilat PAYTR'ın **kendi referansıyla** deftere
   alındı (`unreconciled`). Alıcı adları **kart sahibinin**, ve öyle bırakıldı: `Ayşe Özdefe` →
   üye İDİL ÖZDEDE, `Makbule Yilmaz` → üye İREM YILMAZ. Gözlemi yorumla değiştirmek defteri bozar;
   kimin üyeliği olduğu eşleştirme adımında kaydedilir.
2. `fix-fitness-3aylik-link-odemesi-2026-09.ts` — nakit fiyatlı satış sebebiyle iptal, 9.500'den
   doğrusu kuruldu (**aynı abonelik satırı**, yani üyede tek paket), 9.500 `online` tahsilat PAYTR
   referansıyla yazıldı, tahsilat üyeye eşleştirildi. **`drawerId: null`** — para karttan geldi,
   kasaya girmedi; nakit gibi yazmak sayım yapana çekmecede bulamayacağı 19.000 ₺ demek olurdu.
3. `fix-fitness-3aylik-abonelik-tutari-2026-09.ts` — **uygulamadan sonra fark edildi.** `sell`
   ABONELİĞE dokunmaz: defter 9.500 diyordu ama `entitlement.priceAgreed` 8.500 kalmıştı, ve o alan
   görünmez değil — üye kartındaki **"Paket tutarı"** satırı ve **bilgi fişi** oradan okuyor. Yani
   müşteriye 8.500 ₺'lik bir fiş verilebilirdi. Kardeş script'i yeniden çalıştırmak satışı ikinci kez
   kurmaya kalkacağı için ayrı bir adım olarak yazıldı.

Doğrulandı: iki satış da `settled` · ödenen 9.500 · borç yok · üyede tek aktif paket
(04.09 → 03.12.2026) · tahsilatlar `reconciled` · paket tutarı 9.500.

### ↩️ Program sürümü geri çekme — yeni olay, owner onaylı (3 Eylül gecesi)

Ayşegül'ün programında tek oturumda **dört sürüm** birikti ve owner ilk olarak *"v1 kalsın, diğerlerini
sil"* dedi. Silmeden önce sürümler okundu: **kopya değillerdi**, üst üste yapılmış gerçek düzenlemeler —
v1 Ağustos şablonu, v4 ise Işıl'ın o akşam bitirdiği program. v1'i bırakmak, bütün akşamki çalışmayı
silmek olurdu. Owner tabloyu görünce **v2/v3 silinsin, v4 kalsın** dedi.

Sonra asıl soruyu sordu: *"silmek de bir ihtiyaç değil mi, yanlış işlem olabilir"* — ve haklıydı.
Benim itirazım yanlış yere gitmişti: silme ihtiyacına değil, **olaysız silmeye** itiraz ediyordum.

**Yapıldı: `program.version_retracted` + `program.version_restored`** ([[OR-64]]). Geri çekme, silme
değil — düğmeye eğitmen basıyor, ve hata olasılığının en yüksek olduğu yerde geri dönüşü olmayan bir
işlem olmamalı. Reddedilenler, devralma kuralı ve üye tarafındaki süzme OR-64'te.

**Sürüm birikmesinin sebebi Işıl değildi:** bayat sekme uyarısı olmadığı için yayınlama 404'e düşüyor,
ekran "Yayınlanamadı" diyor, o da tekrar deniyordu. O da aynı gece düzeltildi.

**Ayşegül'ün v2/v3'üne dokunulmadı** — özellik yayına girince sebebiyle geri çekilecekler. İlk
müşterisi onlar.

### 🐞 İptal edilmiş satış, canlı olanın üstüne yazıyordu — DÖRT GÜNDÜR (3 Eylül)

Owner düzeltmeden sonra kartı açtı: **"Paket tutarı 9.500 · Tahsil edilen 0 ₺ · Kalan bakiye 0"**.
Üye parayı ödemişti, pano da doğru gösteriyordu (*"2 sanal POS tahsilatı · 19.000 ₺"*) — yanlış olan
paket kartıydı.

Sebep `moneyByEntitlement`te ve bir veri hatası değil, **kod hatası**:

```ts
for (const sale of sales)
  for (const line of sale.lines)
    out.set(line.entitlementId, { ... })   // ← son yazan kazanır
```

Bir paketin parası düzeltildiğinde yol hep aynıdır ve olması gereken de budur: yanlış satış
**sebebiyle iptal** edilir, doğrusu **aynı `entitlementId`ye** kurulur (#9 — düzeltme sessiz bir
üzerine yazma değil, telafi kaydıdır). Böylece o abonelik İKİ satışta geçer. Map ise sonuncuyu
tutuyordu, ve `listSalesByMember`ın sırası iptal edilmiş satışı sona koyduğunda kart **iptal edilmiş
satışı** okuyordu: tutar 0, tahsilat 0, borç 0.

**Ölçüldü: altı paket bu durumda, ve DÖRDÜ günler öncesinden** — SAKİNE GÜMÜŞ · ESRA TEPE · SELMA
BOZKURT YILDIRIM · EBRU KILIÇ. Yani hata her para düzeltmesinde sessizce oluşuyordu; fark edilmesi
için birinin o kartı açması gerekti. Bu, düzeltme yapılan her seferde ekranda yanlış bir tahsilat
rakamı bıraktığımız anlamına geliyor.

**Kural:** bir abonelik için CANLI satış varsa o kazanır; iptal edilmiş satış yalnızca başka satış
yoksa yazılır — gerçekten iptal edilmiş bir paket de görünmeye devam etsin.

Üç test eklendi ve **düzeltme kaldırılıp testin ısırdığı doğrulandı** (sıra bağımlı bir hatada bu
şart): canlı satış önce gelse de sonra gelse de sonuç aynı, ve tek satışı iptal olan paket hâlâ
görünüyor.

**Veriye dokunulmadı** — altı paketin de kaydı doğruydu, yanlış olan okuma yoluydu. Düzeltme
dağıtıldığı an altısı da düzelir.

### ⏭ Peşin fiyatına taksit — bizim panelde henüz yok, ve düz çözüm YANLIŞ

`pft` (2–12, hash'e girmiyor) **yalnızca Link API'de** var; `/settings/payment-links`in kullandığı
iFrame `get-token`da yok. Ama "o zaman Link API'ye geçelim" demek tuzak: **`callback_id` link başına
tektir**, oysa bizim linkler ÇOK KİŞİLİK — bir kez paylaşılır, on kişi öder. Bu çalışıyor çünkü
`/pay/...` sayfamız her ödeyene AYRI intent üretiyor. PAYTR'ın kendi linkinde tek `callback_id` var,
yani ikinci ödeyen birinciyle çakışırdı.

**Önce kod yazmadan denenecek:** PAYTR'ın link formunda *"Mağaza Varsayılanı"* seçeneği var, demek ki
mağaza seviyesinde bir peşin-fiyatına ayarı mevcut. Açılırsa iFrame ödemelerine de yansıması beklenir.
Test: mağaza ayarında 2 taksiti aç → bizim panelden 100 ₺ / 2 taksit link kur → kart adımında "P.F."
çıkıyor mu. Yansımıyorsa iş büyük: linkleri tek-kullanımlık yapmak ya da ödeyen başına PAYTR linki
üretmek gerekir. **Test sonucu görülmeden başlanmayacak.**

### 📱 Bir demet, üyenin telefonunda iki paket (3 Eylül)

Owner iki ekranı yan yana koydu. **Panel:** HALE ERTÜRK · AKTİF PAKET **1** · "Hibrit Aylık — 2
Pilates + 1 Fitness · Pilates 7/8 kredi · Fitness 4/4 giriş". **Telefon:** *"2 aktif paketin var"* ve
alt alta **aynı adı taşıyan iki kart** — biri 8/8 ders, öbürü 4/4 giriş.

İkisi de doğru veriyi okuyordu. Fark, üye ucundaki eksik bir kuraldı: hibrit ürün **kategori duvarı**
yüzünden bileşen başına bir entitlement yazar (pilates kredisi ayrı, fitness girişi ayrı — tek belgede
toplanamazlar, duvar tam da ikisini ayırmak için var). Panel bunu bir karta topluyordu
(`toCards`); `memberSubscriptions` deponun şeklini olduğu gibi dışarı veriyordu.

Üye **tek paket** aldı, **tek fiyat** ödedi, **tek bitiş tarihi** var. Ona iki paket göstermek çirkin
değil, yanlış: "iki paketim var" diye hatırlar, biri bitince öbürünün sürdüğünü sanar, ve bunu
resepsiyona sorar.

**Gruplama sunucuda**, istemcide değil — bu dosyanın `past: []` kuralıyla aynı gerekçe: burada
konan kural her yüzeyde aynı anda doğru olur. Anahtar panelinkiyle aynı: hibrit ürünün `productId`'si
(AD-41 — "hibrit mi" sorusunun cevabı isimde değil katalogdadır).

**İki yan bulgu, ikisi de düzeltildi:**

- **Tek kart iki yarıyı da gösteriyor.** Mobil kart `ders VEYA giriş` diye yazılmıştı (`else if`) —
  iki yarı ayrı kart olarak geldiğinde yetiyordu. Artık ikisi de aynı kartta. Profil kartına da bir
  satır eklendi (`+ 4/4 fitness girişi`): demet tek karta inince *"2 aktif paketin var — tümünü gör"*
  bağlantısı kaybolmuştu, yani üye giriş hakkını hiçbir yerde göremeyecekti.
- **İleri tarihli paket söylenmiyordu.** HALE'ninki **3 Eylül'de satıldı, 7 Eylül'de başlıyor**.
  Telefon yalnızca "Alındı: 3 Eylül" yazdığı için paket bugün geçerliymiş gibi okunuyordu. `validFrom`
  artık gönderiliyor ve ekran **yalnızca gelecekteyse** "Başlangıç: 7 Eylül" diyor.

**7/8 ile 8/8 farkı hata DEĞİL:** telefon görüntüleri 12:42–12:45, panel 14:46. Arada bir rezervasyon
yapılmışsa kredi *held* olur ve `available` bir düşer — beklenen davranış. Doğrulaması: üyenin
Rezervasyonlar sekmesinde 12:45'ten sonra bir kayıt var mı.

### 📝 "Yenilikler" boş çıkmasın — artık ölçülebilir (3 Eylül)

`eas submit` sürüm notu YAZAMAZ, ve bu iki kez ısırdı: 15 Ağustos'ta 1.6.0 uygulamanın gördüğü en
büyük görsel değişiklikte notsuz çıktı; 3 Eylül'de 1.7.1 gönderildi ve aynısı oldu — ölçüldü,
`releaseNotes` boştu.

İki kez düşmenin tek bir sebebi var: **eksiklik hiçbir yerde hata gibi görünmüyor.** Gönderim
başarılı döner, sürüm %100 yayına çıkar, mağaza sayfasında yalnızca bir alan boş durur.

`pnpm android:notes` — üretimdeki sürümün notunu okur, yoksa BAĞIRIR. Yazmak `--write <dosya>` ister,
yani kazara çalıştırmak hiçbir şey değiştirmez. Yalnızca notu değiştirir: `versionCodes`, `status` ve
dağıtım oranı olduğu gibi geri gönderilir — sürüm yükseltmek ya da dağıtımı oynatmak bu dosyanın işi
değildir.

1.7.1'in Türkçe notu yazıldı ve doğrulandı (319 karakter; Google sınırı 500, aşan metin sessizce
kesilmez — gönderim reddedilir). Mağaza tek dilli (`tr-TR`).

**Bir sonraki sürümde: gönderimden sonra `pnpm android:notes` çalıştır.** Boşsa üç kez düşmüş oluruz.

### ⏳ SIRADAKİ MOBİL SÜRÜME GİRECEK — mobil tarafı henüz telefonlarda değil

Sunucu düzeltmesi **canlıda** (`build-2026-09-03-005`), yani çift kart her uygulama sürümünde gitti.
Ama mobil kod değişikliği **mağazadan geçmeden telefona inmez**: `expo-updates` kurulu DEĞİL, yani
OTA güncelleme yolu yok.

**Bu arada bir gerileme var ve owner bilerek kabul etti (3 Eylül):** eski uygulama kartı "ders VEYA
giriş" diye yazılmıştı; tek satır gelince yalnızca ders satırını çiziyor. Yani hibrit paketli üye
**fitness giriş hakkını uygulamada göremiyor**, ve "Başlangıç: 7 Eylül" satırı da çıkmıyor.

**Ölçüldü (3 Eylül, salt okuma):** 5 hibrit ürün · **aktif hibrit paketi olan 13 üye** · 164 aktif
entitlement. Yani 13 kişi, birkaç günlüğüne, giriş hakkını uygulamada göremiyor — resepsiyon ve panel
görüyor.

**`1.7.1` ÇIKMADAN KAPANMAZ** (owner, 3 Eylül). Numara `app.config.js`'te yazılı. Yama sürümü,
çünkü taşıdığı şey üç düzeltme; yeni ekran yok. 1.7.0 **Android üretiminde zaten yayında** olduğu
için o numara tekrar kullanılamazdı (aşağıda, Store state). Sürüm hazırlanırken kontrol edilecek
üç şey:
1. Hibrit kartta hem "7/8 ders kaldı" hem "4/4 giriş kaldı" görünüyor mu
2. İleri tarihli pakette "Başlangıç: 7 Eylül" çıkıyor, bugün başlamışsa ÇIKMIYOR mu
3. Profil kartında "+ 4/4 fitness girişi" satırı ve "Paketimin ayrıntısı" bağlantısı var mı

**Bir koruma testi bu değişikliği yakaladı ve haklıydı** (`shell-boundary.test.ts`): üye ucunda fiyat
ve katalog standardı yasak. İkisi de sızmadı — ama test kaba bir grep'ti. Gevşetmek yerine
**keskinleştirildi**: birincil bileşen artık fiyata bakmadan seçiliyor (kredili bileşen, yoksa `id`),
ve katalog okuması serbest bırakılmadı — testi artık *"katalogdan yalnızca `components` okunabilir"*
diye doğruluyor. Bir koruma testini kendi değişikliğine uydurmak, onu bir dahaki sefere işe yaramaz
hâle getirir.

### 🔌 Turnike — Pazartesi/Salı, sırayla

**Sipariş verildi (3 Eylül):** `BC337` NPN transistör (Robotistan, 2,94 ₺ — birkaç tane) + 1 kΩ +
10 kΩ + 1N4148.

**Yeni buzzer ALINMADI, bilerek.** Eldeki `TMB12A05` zaten 5 V'luk bir modül, yalnızca 3.3 V'tan
besleniyor ve akımı pinin içinden geçiyor. Transistör ikisini birden çözüyor:

```
modül VCC → 5 V          (3.3 V değil)
modül GND → GND
modül  S  → kollektör
GPIO 16 ──[1 kΩ]──┬── baz          emiter → GND
                [10 kΩ]            buzzer'a ters paralel 1N4148
                  │
                 GND
```

GPIO hiçbir noktada 5 V görmüyor. Yetmezse ayrı bir 12 V adaptörle büyür; devre aynı kalır.
12 V'u TURNİKEDEN almak, turnikenin `GND`'sini ESP32'ye bağlamak demektir — §3'ün tam tersi, ve bir
sonraki kurulumun yanlış bağlanacağı yer orasıdır.

**KOD HAZIR — parça gelince tek kelime.** `apps/turnstile/src/main.cpp`:

```cpp
static const bool BUZZER_NPN = false;   // ← transistör takılınca true
```

`BUZZER_SUS` ve `BUZZER_OT` bundan türüyor; `setup()` ve `bip()` ikisi de oradan okuyor, yani
polarite tek yerde. `false` iken davranış **bugünküyle birebir aynı**, bu hâliyle karta atmak güvenli
(derlendi, 3 Eylül). Sonra: `cd apps/turnstile && ~/Library/Python/3.9/bin/pio run -t upload`.

**Neden anahtar, neden doğrudan çevrilmedi:** transistörden ÖNCE çevrilmiş bir kodu karta atmak
kutuyu sürekli öttürür. Ve polarite iki yere elle yazılsaydı biri unutulurdu — kutu ya hiç ötmez ya
hiç susmazdı. Bu kart bir akşamını tam olarak buna yedirmişti.

**Bacak sırası — en sık yapılan hata.** BC337 TO-92 ve sıra üreticiye göre değişiyor. Datasheet'ine
bak; multimetre varsa diyot modunda **baz**, diğer iki bacağa da ~0.7 V veren bacaktır. C ile E ters
takılırsa devre yanmaz ama ses cılız kalır — ilk şüphelenilecek yer orası.

**Kalan tek montaj işi hâlâ röle kontak kabloları** (aşağıda, 1 Eylül bölümü): `K1 NO → OP-R`,
`K1 COM → COM`, `K2 NO → OP-L`, `K2 COM → COM`. `NC` kullanılmaz, turnikenin `GND`'si ESP32'ye
BAĞLANMAZ, vida sıkarken 12 V fişi çekili olsun.

**Sıra:** röle kabloları → `F01=5 F02=0 F03=0 F04=0` → panelden aç/kapa → üye geçişi (uygulama **ve**
tarayıcı) → paketi bitmiş üyeyle ret testi → buzzer (transistör geldiyse).

### 🙋 "canım… pardon, hanımefendi" — asistan kiminle konuştuğunu bilmiyordu (3 Eylül)

Owner bir ekran görüntüsü gönderdi: üye *"dün yanlış saatte gelmiştim, akşam derslerde boşluk olursa
arayacaktınız"* diye yazmış; asistan **"Günaydın, kolay gelsin canım… pardon, hanımefendi 🌸"** diye
başlayıp *"bu konuyu ben buradan netleştiremiyorum"* demiş ve **0533'e yönlendirmiş.**

Cümlenin ortasındaki o düzeltme, hatanın kendisini söylüyordu. İstem şunu diyor: *ismini biliyorsan
"Ayşe Hanım" de, bilmiyorsan "hanımefendi"*. Model ismi **hiç almamıştı** — `conv.name` sohbet
belgesinde duruyordu ve modele gönderilmiyordu, telefonun bir **üyeye** ait olup olmadığı ise hiç
sorulmuyordu. Düşünme bütçesi kapalı (`thinking: disabled`, `effort: low`, ve ikisi de bilerek), yani
fikir değiştirecek özel bir yeri yok: kararını müşterinin gözü önünde verdi.

Yani asistan **her mesajı reklamdan gelen bir yabancı** gibi karşılıyordu — karşıla, stüdyoyu tanıt,
ismini sor, satışa götür. Dün burada ders yapmış kadın için bunların hepsi yanlış.

**Ne yapıldı** ([[OR-63]]):
- Telefon numarasından **üye araması** (`findByPhone`, tek belge okuması, benzersizlik anahtarı
  üzerinden). Üyeyse modele önbelleğin arkasından tek blok gider: *üyedir* ve **adı** — paketi,
  kredisi, katılımı DEĞİL. Nazik olmak için gerekmiyor, ders programı zaten bilerek verilmiyor.
- Üyeye: isim sorma, stüdyoyu tanıtma, kendiliğinden satış yapma, **başka numaraya yollama** yok.
  Cevabı bilmiyorsa "kontrol edip size döneceğiz" + `[[DEVRET]]` — resepsiyon aynı sohbetten yazar.
- **Üye lead değildir.** İlk kez WhatsApp'tan yazan bir üye artık huniye `lead.captured` olarak
  düşmüyor: "39 WhatsApp lead'i · dönüş yapın" listesi paket ortasındaki üyeyi resepsiyona satılacak
  kişi diye gösteriyordu, ve huninin ölçmek için var olduğu sayıyı şişiriyordu.
- İsteme üç kural: **yazdığın mesaj son hâlidir** (müşterinin önünde kendini düzeltme) · "canım /
  hanımcım / tatlım" yasak · **"ben bunu buradan yapamıyorum" deme** — yapamadığını değil, ne
  yapacağını söyle.

**0533 yönlendirmesi kodda değil**, stüdyonun AI ayarlarında (Ayarlar → AI). Satış dışını oraya
yollamak owner'ın kuralı ve yerinde; yanlış olan, **zaten stüdyoya yazmış bir üyeyi** ikinci bir hatta
göndermesiydi. Onu artık üye bloğu kesiyor. Ayardaki metne dokunulmadı.

### 🔇 Aynı hata, ikinci fonksiyonda: satışa hazır müşterinin uyarısı log'a düşüyordu (3 Eylül)

Deploy'ı doğrularken log'da 1 Eylül'de düzeltilen satırın aynısı duruyordu — bu sefer
`whatsappWebhook`'ta:

```
e-mail transport is the CONSOLE — no message will leave the building
```

`tellTheDesk`, *"kayıt olmak istiyorum"* diyen kişiyi bir insanın önüne koyar ve bunu olağan bildirim
hattından yapar. O hat kimlik bilgilerini ortamdan okur; webhook ise yalnızca
`WHATSAPP_ACCESS_TOKEN` + `ANTHROPIC_API_KEY` bağlıyordu. Yani **21:40'ta satışa hazır olan kişinin
uyarısı** — mekanizmanın var olma sebebi olan tek durum, çünkü o saatte kimse panele bakmıyor — bir
log dosyasına yazılıyordu.

Tek satır: `AI_RECEPTIONIST_SECRETS = [...NOTIFICATION_SECRETS, 'ANTHROPIC_API_KEY']`. Doğrulandı:
Cloud Run kabında `RESEND_API_KEY` artık duruyor.

**Ders 1 Eylül'ünkiyle aynı ve bu yüzden iki kez yazılıyor: BİLDİREN HER FONKSİYON
`NOTIFICATION_SECRETS` BAĞLAR** — yoksa bildirdiğini yalnızca sanır. Bunu iki kez ıskalamamızın
sebebi, eksikliğin hiçbir yerde hata gibi görünmemesi: kod çalışır, `notify()` başarıyla döner, ve
mesaj console'a gider.

### ✅ Bir kere arananı yarın tekrar arama (3 Eylül)

Owner: *"2 üye uzaklaşıyor diyor ya, bir kere üstü çizildi; onu bugün tekrar aramak gibi bir iş olamaz.
1 hafta kadar çıkarmaması lazım bunları."*

Tik, satırına göre iki ayrı şey demek — liste ikisini aynı sanıyordu. *"9 boş seans"* **bugüne** ait
bir olgudur; yarınki boş seans başka bir seanstır, başka bir kimliktir, tikin sabah silinmesi doğrudur.
*"ESRA — 34 gündür gelmiyor · bir arayın"* ise bugüne ait değil, **yapılmış bir telefon görüşmesine**
aittir ve güneşin doğması onu geri almaz. Ertesi gün yeniden listelemek resepsiyona iş hatırlatmaz;
**listenin yalan söylediğini öğretir**, ve yalan söyleyen liste okunmadan tiklenir.

`dormant_member` tiklenince **7 gün** listeden çıkıyor (`settings/checklistSnooze`, tek belge, tek
okuma). Üç sınır bilerek kondu:

- **Tiklendiği gün satır YERİNDE kalır** — üstü çizili. 5 Ağustos'taki kuralın aynısı (*"gün sonunda
  görsün ne kadar iş kapatmış"*), ve tek geri dönüş yolu bu: satır aynı gün kaybolsaydı, yanlışlıkla
  atılan bir tik işi bir haftalığına kimsenin göremediği bir yere koyardı. Tiki kaldırmak soğumayı
  anında iptal ediyor.
- **Silme değil, erteleme.** Bir hafta sonra sebep hâlâ duruyorsa satır geri gelir.
- **Liste kaç işin beklediğini söylüyor** — *"2 iş bu hafta arandığı için listede değil"*. İz
  bırakmadan kaybolan bir satır, gitmeyen satırın tersten aynı yalanıdır.

Süzme **sunucuda**, AI anlatıcıdan önce: üstteki özet ile alttaki satırlar aynı işi sayıyor.

Ölçü şu: **tik, yapılmış bir insan temasını mı kaydediyor?** Telefon görüşmesi öyle; boş seans
doldurmak değil (o ders üç saat sonra başlıyor ve geçiyor), eşleşmemiş tahsilat da değil (o bir kayıt
işi, arama değil). Owner soğumayı beş türe birden istedi (3 Eylül) ve süreler işin şekline göre ayrıldı ([[OR-62]]):

| İş | Süre | Neden |
|---|---|---|
| `dormant_member` · uzaklaşıyor | 7 gün | Sebep bir tarih değil, bir davranış — yarın da 35 gündür gelmiyor olacak |
| `outstanding_balance` · tahsilat | 7 gün | Ödendiği an zaten düşüyor; her sabah aramak tahsilat değil taciz |
| `low_credit` · hak azaldı | 7 gün | Yenileme bir satış konuşması; üst üste günlerde tekrarı satışı değil rahatsızlığı artırır |
| `expiring_with_credits` · hak yanmak üzere | **3 gün** | Arkada SON TARİH var; dolmadan önceki son hatırlatma meşru, 7 gün onu yutardı |
| `expiring_soon` · paket doluyor | **3 gün** | Aynı sebep — yanan hak geri gelmiyor |

### 📵 20 saattir çalan alarm — ve alarmın kendisinin sesi çıkmıyordu (1 Eylül akşamı)

Google Cloud her saat başı e-posta gönderiyordu: `health: ai_not_replying`, 20 saattir. Ölçüldü:
**AI çalışıyor** (en son 12 dakika önce cevap vermişti). Alarm tek bir sohbet yüzünden bağırıyordu ve
o sohbet gerçekten cevapsızdı — **Tuğba Şardan, 21 saat.**

**Nasıl oldu:**
```
17:23  Işıl telefondan elle cevap yazdı        → sohbet 'human'a geçti        (doğru)
18:20  Müşteri: "Fitness için bilgi alabilir miyim"
       webhook: status=human → AI susuyor, resepsiyona işaret koyuyor        (doğru)
       …sonra sohbet 'ai'ya geri verildi ve İŞARET, SORU CEVAPLANMADAN temizlendi
```
AI yalnızca **yeni mesaj geldiğinde** konuşuyor. Yeni mesaj hiç gelmediği için soru sonsuza kadar
orada kaldı. Kaybolan şey cevap değil, **cevabın gerektiğini söyleyen tek işaretti.**

**Düzeltme:** son söz müşterideyse "gördüm" ve "AI'ya ver" o işareti artık kapatmıyor
(`attentionReason: 'unanswered'`), ve panel sebebini söylüyor. Kapatan tek şey cevabın kendisi.
*Kim ilgileniyor* ile *ilgilenilmesi gerekiyor mu* ayrı sorulardır; ikisini tek bayrağa bağlamak,
birincisini değiştirmeyi ikincisini silmek yaptı.

**AI'ın devir-teslimde kendiliğinden cevap yazması bilerek YAPILMADI:** insanın yarım bıraktığı bir
konuşmaya AI'ın söze girmesi, sessizlikten kötü bir şey söyleyebilir. Sistem bildirir, insan karar
verir.

**Ve sonra alarm susmadı (aynı akşam, 21:20).** Sırlar bağlanınca uyarı ilk kez ulaştı — ama 15
dakikada bir ulaşmaya devam etti, üstelik iki ayrı Google politikasından iki kopya hâlinde. İki hata
üst üste binmişti:

· `ai_not_replying`, **37 gün** önce cevapsız kalmış bir mesajı da sayıyordu. Oysa o, asistanın şu an
  bozuk olduğunu göstermez. Kontrole **üst sınır** kondu: 10 dakika – 6 saat. Altı saatten eskisi bir
  arıza değil, düşmüş bir lead'dir ve yeri panodaki günlük liste — orada adı var ve tek tıkla açılıyor.
· Her bulgu, önemi ne olursa olsun `ERROR` yazılıyordu; Google'da `ERROR`'a bakan **ayrı** bir
  politika var, yani tek bulgu iki e-posta üretiyordu. Artık `critical` → ERROR, gerisi → WARNING.

**On beş dakikada bir çalan alarm, susturulan alarmdır** — ve susturulduğu andan sonra yoktur.
Ölçüldü: değişiklikten sonra alarm penceresinde 0 kayıt, Tuğba panoda iş olarak duruyor.

### 🔇 Uyaramayan uyarı sistemi (1 Eylül akşamı)

Aynı loglarda duran iki satır:
```
e-mail transport is the CONSOLE — no message will leave the building
WhatsApp transport is the MOCK   — no message will leave the building
```
`healthCheck` fonksiyonu kritik bulguyu owner'a `notify()` ile ulaştırıyor — ama **`secrets`
bağlanmamıştı**, o yüzden e-posta console'a, WhatsApp mock'a düşüyordu. Komşuları
(`infrastructureWatch`, `notificationRetry`) bağlamıştı; bu satır atlanmış.

Yani sistem sorunu **görüyor ve kimseye söyleyemiyordu.** 20 saatlik alarmı fark etmemizin tek
sebebi Google'ın kendi uyarı e-postasıydı — bizim yolumuz değil, altımızdaki bulutun yolu.
**Uyaramayan bir uyarı sistemi yoktur.** Tek satır: `secrets: [...NOTIFICATION_SECRETS]`.

### 🚦 Turnike, canlıya çıkmadan önce ölçülenler (1 Eylül)

Owner: *"amacımız turnike sistemini tamamen bitirmek, akşam da montajını yapalım, aktife canlıya
alalım."* Montajdan önce üç şey ölçüldü ve ikisi eksikti.

**1 · Kapıyı yalnızca mobil uygulama açabiliyordu.** 177 aktif üyenin **138'i** portalı açmış,
mobil uygulaması olan **58**. Yani turnike bu hâliyle takılsaydı üç üyeden ikisi kapıda kalırdı.
Düzeltildi: tarayıcıdaki portal okuyucusu artık altı haneli turnike kodunu da tanıyor — mobildeki
kuralın aynısı, aynı yerde ([[OR-59]]).

**2 · Panelden açma cihaza hiç ulaşmıyordu** — yukarıda.

**3 · Giriş cihazının adı `polis`'ti** (kurulum gecesinden kalma test adı) ve o ad panelde
resepsiyona görünüyordu. `Giriş turnikesi` yapıldı
(`tools/migration/rename-turnstile-device-2026-09.ts`).

Ayrıca panelde artık **çevrimdışı** kapı düğmesi basılamıyor: cihaz kodunu ~25 saniyede bir tazeliyor,
90 saniye sessizlik arızadır. Bu satır olmasa resepsiyon ölü bir kapıya basıp düğmeyi bozuk sanırdı.

### ⏱ Mesai — personelin giriş çıkışı (1 Eylül)

`/mesai`: tek düğme, *Mesaiye başla* / *Mesaiyi bitir*. Günün listesini yalnızca owner görür.

Turnikeden **ayrı** tutuldu ve sebebi [[OR-58]]'de: personel gün içinde defalarca geçiyor, her geçişi
mesai saymak "saat kaçta geldi"yi cevapsız bırakırdı. Yeni olaylar: `staff.shift_started`,
`staff.shift_ended` (PII yok — opak kimlik ve dakika).

RFID kart okuyucu sipariş edilecek ama **beklenmiyor**: geldiğinde personel geçişi karta bağlanabilir,
mesai kaydı yine ayrı kalır.

**ÇÖZÜLDÜ — takılı bir buzzer varken pin boşta bırakılmaz (1 Eylül).**

Buzzer'ı `GPIO 6`dan `16`ya alınca ses geldi, **iki ekran birden gitti.** Owner haklıydı: *"bir şey
yapmadık, birden gitti"* — kabloya dokunulmamıştı, suçlu koddu.

Bisect tablosu (kontrol iki kez tekrarlandı, yani sonuç şansa bağlı değil):

| Sürüm | Ekranlar |
|---|---|
| `GPIO 6`, boşta (INPUT) | çalışıyor — 4/4 |
| `GPIO 6`, HIGH sürülüyor | bozuk — 2/2 |
| `GPIO 16`, boşta (INPUT) | bozuk — 3/3 |
| **`GPIO 16`, HIGH'ta tutuluyor** | **çalışıyor** |

**Sebep:** aktif-LOW modülde buzzer'ın bir ucu 3.3 V'ta, öbür ucu bu pinde. Pini `INPUT` yapmak onu
boşta bırakmak, ve boşta bırakmak açılıştaki iç pull-up'ı kapatmak demek. O anda buzzer kendi
üzerinden pine akım akıtıyor: 3.3 V rayı yükleniyor, pinin koruma diyotları sürülüyor. Ekranlar o
raydaki en ağır yük, başlatma dizisi bu yüzden tutmuyordu.

**Neden bu kadar uzun sürdü:** `pinMode(16, INPUT)` "hiçbir şey yapamaz" bir satır. O cümleye
güvendim, ve o yüzden önce pini, sonra donanımı, sonra teması suçladım. **Takılı bir buzzer varken o
satır bir şey yapar** — ve `GPIO 6`da yapmamasının sebebi, oraya bağlı bir şey olmamasıydı. Yani
"imkânsız" olan belirti değil, devre hakkındaki modelimdi.

**Doğru hâl:** boşta bırakma; `HIGH`'ta tut. Buzzer'ın iki ucu da 3.3 V'ta olur, akım sıfır. `bip()`
artık pini hiç serbest bırakmıyor, yalnızca LOW/HIGH arasında sürüyor.

`GPIO 6` yine de kullanılmıyor: HIGH sürülünce ekranları bağımsız olarak bozdu (2/2) ve buzzer'ı
250 ms'de hiç öttüremedi. O pinin kendi ayrı derdi var, ve sebebini hâlâ bilmiyoruz.

**DONANIM SPESİFİKASYONU DONDURULDU:** [`docs/TURNSTILE-HARDWARE.md`](TURNSTILE-HARDWARE.md).
Parça listesi, pin haritası, yasak pinler ve kurulum sırası tek yerde. **İkinci stüdyoya bu belgeden
kurulur.** Owner'ın itirazı yerindeydi: *"habire ürün değiştiriyoruz, bir standart donanım yapamadık."*
Birinci ünitenin işi BOM'u keşfetmekti; hata, keşfedip dondurmadan ikinciye gitmek olurdu.

Belgenin §5'i asıl uyarı: **ikinci kapı takılmadan önce WiFi'nin cihaz üstünden girilmesi ve cihaz
kimliğinin panelden üretilmesi gerekiyor.** Bugün ikisi de elle yapılıyor, yani her kurulum bir Mac ve
bir yazılımcı istiyor. Parça meselesi değil, ve Faz 2.

**KARTTAKİ SÜRÜM: `turnike-v1.2` — KİLİTLİ** (owner, 9 Eylül: *"oldu düz durdu şimdi bu konuyu
kilitleyelim ben montaja geçiyorum"*). Önceki kilitli hâller: `turnike-v1.1` (yeni ekran),
`turnike-v1.0` (ilk çalışan sürüm).

`v1.1` üstüne iki şey taşıyor, ikisi de karta atılıp gözle doğrulandı:
1. **Başlatma dayanıklılığı** — arka ışık başlatmadan sonra yanıyor, panel başlatma iki kez
   çalışıyor. Beyaz ekran arızasına karşı **pay**, çözüm değil; gerekçesi [[DEBT-044]]'te.
2. **Çıkış ekranı 180° dönük** — panel gövdeye ters monte edildi. Rotasyon kapının alanında
   (`Kapi.rotasyon`), çizim katmanında değil: bu ünitenin montaj olgusu, ekranın tasarımı değil.

**Montaja bu sürümle gidildi.** Turnike bağlandıktan sonra firmware'e dokunulacaksa önce bu
etikete dön, üstüne TEK değişiklik koy, karta at ve ekranlara bak.

### 🖥️ Turnike ekranı yeniden yazıldı (8 Eylül)

Owner: *"ekranını daha güzel yapsak mı"* — ve arkasından tam bir tasarım şartnamesi. Sonuç
`apps/turnstile/src/ui.{h,cpp}`: **çizim, iş mantığından ayrıldı.** `main.cpp` artık ağ, röle,
buzzer ve kod tazeleme yapıyor; ekranla ilgili tek yaptığı `uiHazir` / `uiKontrol` / `uiBasarili` /
`uiReddedildi` / `uiBaglaniyor` çağırmak. Giriş ve çıkış AYNI fonksiyonları çağırıyor, farkları tek
alan (`Mod::Giris` / `Mod::Cikis`) — iki ayrı çizim yolu olsaydı biri düzeltilip öbürü unutulurdu.

**Türkçe kapıya girdi.** Eskiden `asciile()` ismi ASCII'ye düşürüyordu ve ekran üyeye
*"Hos geldin SULE GURSES"* diyordu. Artık `ŞULE GÜRSES` yazıyor. Nasıl olduğu
[`apps/turnstile/FONTS.md`](../apps/turnstile/FONTS.md)'de; kısaca: GFX'in yazdırma yolu
`uint8_t` taşıdığı için `ğ` doğrudan basılamıyor, o yüzden altı Türkçe glif Latin-1'in boş
yuvalarına yerleştirildi. Font **üretiliyor**, elle yazılmıyor — `tools/merge-tr-font.py` kayıtlı
dosyayı birebir yeniden üretiyor, doğrulandı.

**Teknik bilgi ekrandan kalktı.** Eskiden bağlanırken SSID yazıyordu. Artık kapıdaki üye
"Bağlantı kuruluyor..." görüyor; IP, HTTP kodu, istisna, SSID hiçbiri ekranda yok. Reddedilen
üyeye de `no_active_membership` değil *"Lütfen resepsiyona uğrayın"* deniyor — ve **adı
yazılmıyor**: kırmızı bir ekranın üstündeki kendi adı, üyeyi kalabalıkta teşhir ediyor.

**QR daha iri.** Eski sürüm QR sürüm-3 (29 modül) üretiyordu ve modül 6 px'ti; kod altı haneli
olduğu için sürüm-1 (21 modül) fazlasıyla yetiyor ve modül **8 px** oldu — %33 iri. Sessiz bölge
3,5 modül (standart 4 ister); 240 px'lik ekranda dördü, camgöbeği köşe işaretlerine yer
bırakmıyordu. Bilerek verilen taviz, `ui.cpp`de yazılı.

**Yerleşim karta atılmadan ölçüldü.** Font tablosundan metin genişliği hesaplayan bir betik iki
taşma yakaladı: `QR Kodunuzu Okutun` 12 puntoda 252 px (ekran 240), `Lütfen resepsiyona uğrayın`
9 puntoda tam 240 px. İlki 11 punto fontla, ikincisi iki satıra bölerek çözüldü. **Turnikenin
başında öğrenilmedi.**

Etiketlenen commit, ESP32'ye atılmış ve tek tek doğrulanmış hâl: iki ekranda QR · röle darbesi ·
geçiş kaydı ve karşılama · çıkış yönü · buzzer (`GPIO 16`, 250 ms, duyulur).

Firmware'e bir daha dokunulacaksa **önce bu etikete dön**, üstüne tek değişiklik koy, ve karta atıp
ekranlara bak. Bu akşam öğrenilen şey şu: bu kartta "ekranlarla ilgisi olmayan" bir değişiklik yoktur.

**Buzzer `GPIO 16`da, 250 ms, çalışıyor (1 Eylül).** `GPIO 6` bu kartta **üç kez** tökezledi: çıkış
ekranının `CS`'i olarak denenip elenmişti · HIGH sürülünce iki ekranı birden söndürdü · buzzer'ı
250 ms LOW'da hiç öttüremedi (sürekli LOW'da yalnızca zar zor bir uğultu — akımı düzgün çekemiyor).
Üç bağımsız arıza, tek pin. Sebebini bilmiyoruz; bildiğimiz, uzak durmak. `21` denendi ama o şerit
bu kartta **lehimsiz** geldi — pin seçimi teoriyle değil karta bakarak yapılıyor, çünkü lehimsiz bir
pin teması tesadüfe bırakır ve bu kart bir akşamını tam olarak buna yedirmişti. `16` ilk denemede
öttü. Ses kısık kaldı: **DEBT-038**.

**`GPIO 6` HIGH SÜRÜLMEZ — ekranları bozdu (1 Eylül).**

Buzzer aktif-LOW çıkınca bariz çözüm göründü: sussun diye pini HIGH tut. **İki ekran birden beyaz
kaldı.** Sebebini bilmiyoruz ve uydurmuyoruz; bildiğimiz, bu pinin bu kartta ikinci kez ekranları
bozduğu — bir kez çıkış ekranının `CS`'i olarak denenip elenmişti.

Teşhis, kabloya hiç dokunmadan yapıldı ve sırası önemliydi:
1. `-D TESHIS` (QR yerine düz yazı) → hâlâ beyaz. Demek ki suçlu QR yolu değil, panel hiç
   başlamıyor. Bu, "beyaz" ile "yarım çizim"i ayıran tek adım: `qrCiz` ekranı **önce beyaza**
   boyuyor, yani beyaz iki farklı arızanın aynı görüntüsü.
2. `-D BUZZERSIZ` (pine hiç dokunma) → **yazılar geldi.** Şüpheli bayrakla ayrıldı, tornavidayla
   değil — ekranlar silikonlanmıştı, sökmek saatler yerdi.

**Çözüm kabloyu taşımak değil, pini hiç sürmemek.** Boşta (INPUT) bırakılınca buzzer zaten sessiz,
bu da aynı akşam ölçüldü. `bip()` artık `darbe()`nin röle için yaptığını yapıyor: normalde yüksek
empedans, yalnızca öterken LOW. `HIGH` hiçbir yerde yazmıyor ve o satırın yokluğu kuralın kendisi.

**Buzzer modülü AKTİF-LOW çıktı (1 Eylül, montajda).** Takılınca sürekli zayıf bir uğultu verdi:
modülde buzzer `VCC` ile `S` arasında duruyor, yani bizim "sessiz" dediğimiz seviye onun "öt"
seviyesiymiş. Teşhis `S`'i pinden çekmekle kondu — ses kesildi, demek ki pini süren bizdik.
`BUZZER_TERS = true` ve polarite **tek yerde**: sus ve öt ayrı ayrı çevrilseydi biri unutulur, kutu
ya hiç ötmez ya hiç susmazdı. Ayrıca buzzer artık `setup()`'ın **ilk** satırında susturuluyor —
`pinMode` çağrılana kadar pin boşta ve boşta duran pin ötüyor demek.

**İki ağ, tek kart (1 Eylül).** Kart evde kuruldu, turnike dükkânda. Tek ağ yazılıyken kutu montaj
gecesi hiçbir şey çizmez, "Baglanti yok" der ve 3 bip öter — ve düzeltmek Mac'i, kabloyu ve flash'ı
oraya taşımak demektir. `secrets.h` artık ikinci bir ağ kabul ediyor (`WIFI_SSID2`/`WIFI_PASS2`);
tanımlı değilse blok derlemeye girmiyor. Sırayla denenir, ağ başına 10 sn, ilk bağlanan kazanır.

### 🔧 Montaj gecesi — sırayla

0. **Dükkânın WiFi'si `secrets.h`e girildi mi?** Girilmediyse kart orada bağlanamaz. Bu, kapıya
   varmadan yapılacak tek şey.
1. ~~**Firmware'i at.**~~ 1 Eylül 16:40'ta atıldı. **TEK komut, tek kart:**
   `cd apps/turnstile && ~/Library/Python/3.9/bin/pio run -t upload`.
   `-e giris` / `-e cikis` diye bir şey YOK — `platformio.ini`de tek ortam var ve iki ekran tek
   ESP32'de yaşıyor. (`main.cpp`in tepesindeki o bayrakları anan yorum eskiydi, düzeltildi.)
   `pio` PATH'te değil, tam yolla çağrılıyor.
2. **Röle kablosu:** her ekran KENDİ kanalını sürüyor (giriş → In1/GPIO5, çıkış → In2/GPIO4).
   Ters bağlanırsa giriş kolu çıkıştan döner ve bu, kodda değil kabloda bir hatadır.
3. **Aç–kapa testi, panelden:** Check-in ekranındaki *Giriş kapısını aç* / *Çıkış kapısını aç*.
   Düğme sönükse cihaz çevrimdışıdır — önce WiFi, sonra kod.
4. **Üye testi, iki yoldan:** bir kez mobil uygulamayla, bir kez **tarayıcıdan** (portal → QR →
   kamera). İkisi de kolu döndürmeli; ikincisi üyelerin çoğunun kullanacağı yol.
5. **Ret testi:** paketi bitmiş bir üyeyle okut. Kol DÖNMEMELİ, ekran "Lütfen resepsiyona uğrayın"
   demeli, telefon uyarmalı.
6. **Resepsiyona anlatılacak üç cümle:** kapıyı panelden açabilirsin · paketi bitmiş üye geçemez,
   ekranda yazıyor · kendi mesaini `/mesai`den başlat ve bitir.

### ⚠️ Açık kalanlar — 3 EYLÜL 15:20 İTİBARIYLA YENİDEN ÖLÇÜLDÜ

Aşağıdaki 1 Eylül listesi olduğu gibi duruyor, ama üç maddesi bugün **prod'dan salt okumayla** tekrar
sayıldı — bir açık iş listesi hatırlanarak değil, ölçülerek taşınır:

| # | 1 Eylül'de | 3 Eylül ölçümü |
|---|---|---|
| 1 · Cevapsız WhatsApp | 2 soru | **2 sohbet hâlâ bekliyor** (`handoff` 1 · `unanswered` 1) — kapanmadı |
| 2 · Eğitmen davet linkleri | 3'ü de girmemiş | **3 eğitmenin 3'ü hâlâ hiç giriş yapmamış** — kapanmadı |
| 4 · Eşleşmemiş 10 TL | 1 kayıt | **0 — KAPANDI** |

### ⚠️ Açık kalanlar (1 Eylül 19:00 itibarıyla, ölçülerek)

**İnsan işi — yazılım tarafında yapılacak bir şey yok:**

1. **Cevapsız iki WhatsApp sorusu.** İşaretleri panelde geri açıldı: **Tuğba Şardan** (21 saat,
   *"Fitness için bilgi alabilir miyim"*) ve 37 gün önce yazmış biri (*"endokrinoloji…"*).
   Cevabı insan yazacak — sistem bilerek otomatik cevap vermiyor.
2. **Eğitmen davet linkleri.** Işıl Hoca · Buse Hoca · Reyhan Hoca — **üçü de hâlâ hiç giriş
   yapmamış** (Auth'tan ölçüldü). Eski linkler bir saatte ölmüştü; yeni sistem **7 gün**. Personel
   ekranından yeniden üretilip yollanacak.
3. **Resepsiyona anlatılacak:** Stüdyodan gönderimi artık önce önizleme istiyor, başladıktan sonra
   durdurulabiliyor, ve sekmeyi kapatmak iptal ETMİYOR (154 kişiye mesaj bu yüzden gitti).
   Turnike için ayrıca: kapıyı panelden açabilirsin · paketi bitmiş üye geçemez, ekranda yazıyor ·
   kendi mesaini `/mesai`den başlat ve bitir.
4. **Eşleşmemiş 10 TL test ödemesi** — panelden sebep yazılarak iptal edilmesi öneriliyor.

**Turnike — 1 Eylül gecesi nerede kaldı:**

5. **Yapılanlar:** turnike gövdesi ve **kolları monte edildi** · yön ölçüldü (`COM`–`OP-R` = **giriş**,
   `COM`–`OP-L` = **çıkış**; firmware'in varsaydığı eşleme çıktı) · dükkânın WiFi'si (`SUPERONLINE_
   Wi-Fi_0118`) `secrets.h`e **birinci sıraya** yazıldı, ev ikinciye · flash atıldı · **iki ekranda da
   QR göründü**, yani WiFi ve sunucu bağlantısı dükkânda çalışıyor.

   **Kalan tek iş: röle kontak kabloları.** Kuru kontak, gerilim yok, iki kablo:
   ```
   Röle K1  NO → turnike OP-R   ·   K1 COM → turnike COM     (giriş kolu)
   Röle K2  NO → turnike OP-L   ·   K2 COM → turnike COM     (çıkış kolu)
   ```
   `NC` kullanılmaz (enerji giderse kapı açık kalırdı). **Turnikenin `GND`'si ESP32'ye bağlanmaz.**
   Vida sıkarken turnikenin `12V` fişi çekili olsun.

   Sonra sırayla: `F01=5 F02=0 F03=0 F04=0` → panelden *Giriş/Çıkış kapısını aç* → üye geçişi
   (uygulama **ve** tarayıcı) → paketi bitmiş üyeyle ret testi.
   Ayrıntı: [`TURNSTILE-HARDWARE.md`](TURNSTILE-HARDWARE.md) §3–4.

   **`NO`/`COM`/`NC` nasıl ayırt edilir:** orta uç `COM`. Röle çekmemişken multimetre süreklilik
   modunda orta uçla öten dış uç `NC`, susan `NO`. Multimetre yoksa deneyerek de anlaşılır ve bir şey
   yakmaz: yanlış uca bağlanırsa turnike sürekli serbest kalır, o da hemen görülür.
6. **Buzzer sesi kısık** (`DEBT-038`). 12 V buzzer + sürücü (röle modülü ya da NPN) sipariş edilecek;
   hangisi olacağı dükkânda prize ve 12 V çıkışına bakınca netleşir.

**İkinci stüdyodan önce — owner onayladı (11 Eylül), ikisi YAZILDI:**

7. ~~WiFi cihazın üstünden~~ ✅ · ~~cihaz kimliği panelden~~ ✅ · kablo düzeni **spesifikasyonu
   donduruldu**, uygulaması ikinci ünitenin montajında. Üçü de
   [`TURNSTILE-HARDWARE.md`](TURNSTILE-HARDWARE.md) §5'te.

   **Kurulum artık Mac istemiyor:** kart ağ bulamazsa kendi erişim noktasını açıyor
   (`Turnike-Kurulum-XXXXXX` / `kurulum1234`), telefondan ağ seçiliyor ve panelden alınan iki cihaz
   anahtarı yapıştırılıyor. `secrets.h` fallback olarak DURUYOR — duvardaki ünitenin NVS'i boş ve
   onu kurulum moduna düşürmek, çalışan bir kapıyı çalışmayan bir kapıya çevirmek olurdu.

   **YENİ FIRMWARE KARTA ATILMADI.** Derlemesi yeşil (flash %28,8) ama kart bağlı değildi. Duvardaki
   sürüm hâlâ `turnike-v1.2`. Atılınca `turnike-v1.3` etiketlenecek ve **on kez elektrik kesip
   verme** testi yapılacak — dokuz/on düzelmiş değil, arada kalmış demektir.

**Kapananlar:** ~~turnike firmware'i~~ (atıldı, `turnike-v1.0`) · ~~GAMZE BAYKALDI'nın 7 günlük
boşluğu~~ (ölçüldü: 31.05→06.09 ve 06.09→05.12, boşluk yok) · ~~mobilden iş verme ölçümü~~ (bugün
gerek kalmadı).

### Bugün öğrenilen iki tuzak

- **Türkçe arama:** `/fit ?paket/i` deseni **"FİT PAKET" ile eşleşmez** — noktalı İ ASCII `i`'ye
  katlanmaz. Kartta üç satır bu yüzden gözden kaçtı ve "temizlendi" diye rapor edildi. Sessizce az
  sonuç döndüren arama, bulunacak bir şey olmadığı için az döndüren aramayla aynı görünür.
- **Ard arda iki push:** ilk build'in revizyonu ikinci commit'ten SONRA oluşabiliyor ve "commit'ten
  sonra ✓" testini geçiyor — içinde ikinci commit olmadan. Doğru kontrol, App Hosting build
  kayıtlarından **hangi commit'in hangi build'e girdiğine** bakmak.

---

🎬 **There is now a demo studio: `demo`, "Demo Stüdyo".** A broker asked to see the system and the
answer is no longer a screenshot. It lives in the SAME database as Işıl's, which is the whole reason
`tools/seed/demo-guard.ts` exists — see "The demo studio" below before touching any seeding script.
Login: `demo@retroasistan.com`, one-time password `AbQtq33SZ00O` (uid `zhnXax65cmUvm7gvRMGenr75oqL2`).

Panel live at **`build-2026-08-24-003`** (100% of traffic, verified the only way that counts —
Cloud Run's traffic split, OR-17, not the App Hosting listing). **Cloud Functions have NOT been
redeployed since 2026-08-09**; that question is asked every time `packages/core` changes and the
answer today is no — the week's core changes (`buildSession`, the session mapper, the TAMI adapter,
`PortalSession.cost`) are read by the web tier only.

**Mobile 1.7.0 is BUILDING as this is written** — iOS `1.7.0 (12)`, Android `1.7.0 (13)`, both
started 2026-08-25 ~01:20. On success they submit automatically: Android to Play **production at
100%**, iOS to App Store Connect. **iOS still needs "Submit for Review" clicked by hand** —
`eas submit` uploads, it does not release.

⚠️ **Three things are waiting on the owner, and none of them block anything else:**

1. **TAMI is finished but NOT switched on.** `settings/paymentProvider.provider` is still `paytr`.
   Everything else is verified against real money (see 2026-08-24 below). Flipping it in
   Ayarlar → Ödeme is the whole remaining step, and a small live sale should follow it — every test
   so far minted the token OUTSIDE our own flow, so the return path and the package grant have never
   run end to end.
2. **The FCM V1 key is not in EAS**, so Android tokens are issued but nothing is delivered.
   `eas credentials` has no scriptable path; the service account and key are prepared
   (`~/Downloads/eas-fcm-push-key.json`) and the four steps are in the 1.7.0 section below. **No new
   build is needed** — delivery starts the moment it lands.
3. **The dead man's switch is still not deployed.** `HEARTBEAT_URL` is empty in
   `apps/functions/.env.studio-yonetim-prod`; the nightly sweep logs `heartbeat_not_configured`
   every night until the owner creates the external check (`docs/RUNBOOK.md` → "Dış izleme") and the
   functions are redeployed. Loud on purpose: an unconfigured monitor must never read as a passing one.

**The panel's cold start is gone** (2026-08-14). `apphosting.yaml` sets `minInstances: 1`. Reception
used to pay **12.35 / 12.20 / 12.31 s** on the first request back — measured three times, hours
apart, against 0.22 s warm. After the change, and after fifteen minutes of deliberate idling, the
same request took **0.29 / 0.26 / 0.24 s**. Verified by waiting and measuring, not by reading the
Cloud Run setting: the service annotation says `minScale = 1` while the revision template still
reads `0`, so the setting alone would have been an ambiguous answer.

---

## What this is, in one line

A live, multi-tenant Studio Operating System. One studio uses it for real — **Pilates Fitness by
Işıl**, 120 members — and it is the only system they have: they retired the old one on 2026-07-27.
A day this panel cannot open is a day the business cannot run.

- Panel · `panel.pilatesfitnessbyisil.com` (Firebase App Hosting, `studio-yonetim-prod`, europe-west4)
- Public site · `pilatesfitnessbyisil.com` — static HTML at **`~/pilates-site`**, its own git repo
  pushed to the PRIVATE **`yunusyilmaz034/pilatesfitnessbyisil-site`** (2026-08-09; NOT in this repo,
  NOT under `~/Projects`). Two pages, `index.html` and `uyelik.html`; both read live prices from
  `/api/public/products`, so a price change alters nothing in that repo. Deploy: `cd ~/pilates-site &&
  firebase deploy --only hosting` (Hosting site `pilatesfitnessbyisil-web`, same Firebase project).
  The hand-made `.bak-` files in `~/pilates-site-backups` are what stood in for version control until
  now; they are ignored by the repo and can be retired once git has been trusted for a while.
- **The platform's own site · RetroAsistan** — static HTML at **`~/retroasistan-site`**, its own git
  repo, pushed to the PRIVATE **`yunusyilmaz034/retroasistan-site`** (NOT under `~/Projects`, NOT
  part of this repository). One page: AI reception, panel, member
  app, references, the correction trail, contact. No prices — enquiries go to WhatsApp
  `0507 966 67 82`. Deploy: `cd ~/retroasistan-site && firebase deploy --only hosting`.
  - Hosting site **`retroasistan`** → `retroasistan.web.app`. This is where the branded site lives.
  - **`retroasistan.com` is live** (2026-08-09), certificate issued by Google Trust Services. The
    domain was registered at Natro and its nameservers moved to Cloudflare — until that move the
    Cloudflare records were a draft nobody was asked for, and Firebase's Verify would have failed
    while the panel looked correct.
  - **`studyoasistan.com` 301s to it**, and the redirect is a DEPLOY, not a Cloudflare rule: the old
    `studyoasistan` Hosting site now serves nothing but a catch-all 301
    (`~/retroasistan-site/legacy-studyoasistan/`, deployed from that folder). The rule lives in
    version control beside what it redirects, instead of as a setting in a panel nobody remembers
    six months later. **This is why the two domains had to stay on SEPARATE hosting sites** —
    Firebase redirects are path-based, not host-based, so one site serving both would mean duplicate
    content with no way to redirect between them.
  - ⚠️ **`www.retroasistan.com` still points at Natro's redirect service** and does not work. Either
    delete that CNAME and add `www` as a second custom domain, or redirect it at Cloudflare.
  - ⚠️ **The domain's ICANN e-mail verification was still pending** at Natro on the day it was
    registered. Unverified for 15 days and the domain is SUSPENDED — the site and its mail stop.
    It is registered to `Işıl Yılmaz / pilatesbyisil@gmail.com`, i.e. the platform's own address sits
    in a customer's registrar account; fine while they are the same person, worth untangling before
    the trademark is filed.
  - `preview/` is excluded from deploy (`firebase.json`): it holds a references mock-up with invented
    studios, for judging the layout. It must never ship.
  - Its screenshots were taken with the panel's **demo mode** on, which is what that feature exists
    for — masked names, real numbers. Retaking one means turning demo mode back on first.
- Studio id · `retro`. Nothing in the code may assume it is the only one.

---

## Live and working

Reservations, check-in (desk · kiosk · **printed daily QR**), attendance, the credit ledger,
packages incl. hybrids, payments through PAYTR (card, links, wallet), the member portal, the member
mobile app, WhatsApp AI reception, notifications, reports, payroll, and a nightly infrastructure
watchdog (domain expiry, TLS, reachability, renewal dates + a Monday heartbeat).

Members are **Aktif, Duraklatılmış or Pasif** (OR-23) — the first two derived from the ledger, so they
are never stale. Memberships can be frozen, including past the allowance when the owner decides so
(OR-21). The movement guide and an in-app video player are in both the portal and the app.

**Members can buy and renew their own packages** from the app and the portal. A renewal is QUEUED
behind the package it renews so no paid day burns unused; a hybrid queues behind every category it
grants and refuses when they disagree. The studio is notified the moment a self-service sale lands.

## Eğitmenler sisteme girdi (2026-08-30)

Üç eğitmen hesabı zaten vardı ve kullanılmıyordu: **Işıl Hoca · Buse Hoca · Reyhan Hoca**. Owner
onları sisteme sokuyor. Kural [[OR-47]]'de; burada nerede durduğu:

| Eğitmen görüyor | Görmüyor |
|---|---|
| **Derslerim** — kendi dersleri, isim listesi, tek dokunuşla yoklama (offline çalışır) | Genel Görünüm · Kasa · Cari Hesap · Ürün Sat |
| **Rezervasyon Ajandası** · **Check-in** | Resepsiyonun **Üyeler** kartı (`/members`) |
| **Üyeler** (`/trainees`) — ad-soyad, aktif paket, program, ölçüm, fotoğraf | Telefon · geçmiş paketler · fiyat · ödeme · bakiye |
| **Antrenman** — egzersiz kütüphanesi, şablonlar, geri bildirim | Satış Hunisi · Raporlar · Analitik · Bordro · Ayarlar · Personel |
| **Bilgi Merkezi** · **Hakedişim** (kendi hakedişi) | Başka eğitmenin hakedişi · Denetim Kaydı |

**`/trainees` yeni; gerisi zaten açıktı.** Program/ölçüm yazma yetkisi 7. Fazdan beri eğitmende —
eksik olan bir ekrandı, yetki değil.

**Telefon ve para tarayıcıya HİÇ gitmiyor.** `server/trainee-query.ts` iki okuma yapıyor (üyeler +
entitlement'lar) ve yalnızca sunacağı alanları okuyor. `server/trainee-boundary.test.ts` bunu yapısal
olarak kilitliyor — o dosyalara `phone`/`balanceDue`/`priceAgreed`/`payment`/`Kurus` girerse
`pnpm check` düşer. Kanıtlandı: telefon eklendi → test düştü → geri alındı → geçti.

**Owner'ın panelinde `/trainees` yok** — onda zaten `/members` var. Eğitmen görünümünü kontrol etmek
isterse Derslerim'de olduğu gibi kendi eğitmen hesabıyla girer (2026-07-16 düzeni).

**Açık kalan:** eğitmenlerin giriş bilgileri. Hesaplar var ama owner'ın onlara şifre/davet vermesi
gerekiyor — Ayarlar → Personel'den.

## The demo studio (2026-08-26)

**`demo` — "Demo Stüdyo".** Built for a broker who asked whether there was something to show, and
handed to anyone who asks after him. `demo@retroasistan.com` / `AbQtq33SZ00O`, owner role, single
branch `merkez`.

### Read this before you run any seeding script

The demo lives in the **same Firestore database as a studio with 171 real members.** Multi-tenancy
makes that safe architecturally; it does not make it safe against one mistyped id. So the seeders do
not *try* to stay inside `studios/demo/` — `tools/seed/demo-guard.ts` wraps Firestore in a proxy
where every path outside it, **reads included**, throws before reaching the database. Reads are
locked too on purpose: reading the wrong studio and mixing it into demo data is as bad as writing to
it, and harder to notice.

Three scripts, all requiring `--apply` (dry run otherwise):

| Script | What it does |
|---|---|
| `tools/seed/demo-studio.ts` | The skeleton: catalogue, 45 members, renewals, 50 days of agenda, attendance, check-ins |
| `tools/seed/demo-extras.ts` | What the product actually *says*: WhatsApp funnel, leads, AI card, patron briefing, training, turnstile |
| `tools/seed/demo-reset.ts` | Empties `studios/demo/` — keeps `branches`, `settings`, `staff`, so the account survives |

`demo-studio.ts` is **single-pass by design**: it refuses to run when members already exist, and it
does not resume. If it dies halfway, reset and re-run. A resume branch that has never been executed
produces silently wrong data, which is worse than a re-run that costs two minutes.

### What is in it

45 members · 88 subscriptions (renewals, mixed paid/partial/outstanding) · 237 sessions over 50 days ·
936 reservations · 685 attendance records · 12 WhatsApp conversations · 11 leads across five stages ·
16 exercises · 4 published programmes · 20 measurements over 90 days · 2 turnstile devices ·
608 crossings.

The WhatsApp funnel **narrows like a real one**: 12 wrote → 9 engaged → 5 hot → 2 converted. The two
converted conversations use real demo members' phone numbers, because `/ai-report` matches the
conversation's digits against `phoneNormalized` — a made-up number silently scores zero conversions.

**Meta looks configured without being configured.** `settings/ai.whatsappActive` is `true` and the
knowledge card is full (12 FAQs, escalation rules, things-never-to-do). Credentials live in env, not
Firestore, so the flag lights the UI and sends nothing anywhere.

### What is deliberately NOT seeded

- **`settings/aiChecklist`** — it is a *cache*, and the client drops any cached row whose id does not
  match a live advisor id. The checklist fills itself from the underlying signals (outstanding
  balances, expiring packages, empty sessions, hot leads), and those are genuinely present. A faked
  cache does not imitate the real list; it just disagrees with it.
- **`/patron` chat and the AI programme draft** — a live Anthropic call per request. Not seedable.
  The *accepted* output is: two of the four programmes carry the note "AI önerisi".

### Three things measurement caught (and guessing would not have)

- `demo-reset` originally listed what to **delete** and missed `members_by_phone`: 45 members went,
  the phone index stayed, and the next run died on the first member with `phone_already_registered`.
  It now lists what to **keep**. A hand-written delete-list fails silently, and nobody updates it
  when a collection is added.
- One package per member left **24 of 66 future sessions empty** — average occupancy 1.6 in an
  8-person room. The fix was renewals, not bigger packages: giving the 8-class package 30 credits
  would have made the catalogue lie. Occupancy went 1.2 → 4.0.
- Booking randomly chosen members hit the category wall ~1400 times, each one silently returning
  null. The wall is correct; offering a fitness member a reformer slot is what was wrong. Candidates
  are now drawn from members who actually hold a package covering that service.

### A seeded studio needs the nightly jobs run ONCE

Seeding writes history; it does not write the **consequences** of history, because in production
those come from the scheduled sweeps. Right after seeding, 35 of 88 packages had a `validUntil`
weeks in the past and were still `active` — a member's screen showed three "active" packages, two of
them long dead. That reads as a bug, and to a broker it *is* one.

Fixed by running the real sweep rather than flipping a status by hand:

```ts
sweepExpireCredits({ repo: new FirestoreEntitlementRepository(lockedDb), clock: systemClock }, demoCtx)
// → { expired: 35, skipped: 0, failed: 0 }
```

Hand-flipping `status` would have produced no `entitlement.expired` events and no `expired` bucket
in the ledger — and the burned-credit churn signal, which is one of the things the product is FOR,
would have stayed at zero. It is now 71.

**Do this for any future seeded studio.** `auto-resolve-attendance` → `expire-credits`, in that
order (I-19).

### Verified, not assumed

Login was actually performed against Identity Toolkit, not inferred: the token comes back with
`studioId: demo`, `role: owner`, `platformAdmin: false`. So the broker's session cannot read `retro`
at all — the security rules gate on exactly that claim.

### Still open

The remaining ~14 empty future sessions are **kept on purpose** — the dashboard's `empty_session`
signal needs something to point at.

## Store state

**ÖLÇÜLDÜ 2026-09-03, `pnpm android:tracks` ile** — aşağıdaki tablo bu okumadan, hafızadan değil.
Android'in üç kanalı yan yana:

```
ÜRETİM (markette)  1.7.0   versionCode 13   %100
kapalı test        1.6.0   versionCode 12   %100
dahili test        1.0.1   versionCode  5   %100
```

| | In members' hands | Not |
|---|---|---|
| Android | **1.7.0** (versionCode 13) — üretimde, %100 | Ölçüldü 2026-09-03 |
| iOS | **DOĞRULANMADI** | App Store tarafında `android:tracks`ın karşılığı YOK; tek dürüst cevap App Store Connect'ten okunur. Bu satır tahmin taşımaz. |

**BİR SONRAKİ SÜRÜM 1.7.0 OLAMAZ — o numara Android üretiminde ZATEN VAR.** `app.config.js` hâlâ
`1.7.0` diyor; o dosya çıkmış sürümü tarif ediyor, sıradakini değil. Aynı adla ikinci bir yayın
(versionCode 14, sürüm adı 1.7.0) Android'de teknik olarak mümkün ama *"üyede hangi 1.7.0 var"*
sorusunu cevapsız bırakır — `android:tracks` betiği tam olarak bu soruyu cevaplamak için yazılmıştı.
Numara bump edildi: **`1.7.1`** (owner, 2026-09-03) — üç düzeltme taşıyor, yeni ekran yok, yani yama.
`versionCode`/`buildNumber` elle yazılmaz: `eas.json` `appVersionSource: "remote"` + `autoIncrement`.

✅ **Android production access was granted, and the alpha-track trap fired exactly as written
(2026-08-15).** `eas.json` hardcoded `"track": "alpha"`, so 1.6.0 sat in the closed test while the
store served 1.5.0 — the owner noticed because the market showed the old version. `eas.json` now
says `"track": "production"`; future submissions go straight there.

1.6.0 (versionCode 12) was promoted to production at **100%** on the owner's explicit instruction —
a staged 20% rollout was offered for a release that changes every screen, and declined. No rebuild
was needed: the same artefact was already uploaded, so the promotion was a track change, not an
upload.

**It went up with release notes that did not exist.** The build had been uploaded to the closed
track with none, and promoting as-is would have left "Yenilikler" empty on the largest visual change
the app has had. Turkish notes were written and attached with the promotion. The store is
single-language (`tr-TR`).

**"Which version is actually on the market?"** has one honest answer, and it is not the Play Store
listing — Google hides the version there. It is the Play Developer API's track list, read with the
submission service account (`apps/mobile/google-play-service-account.json`, scope
`androidpublisher`): production / alpha / internal with their versionCodes side by side. The Console
route is *Test edin ve yayınlayın → Üretim → Kanal özeti*.

**Ship 1.6.0 and nothing else. 1.1.0 … 1.5.0 are all superseded** — each is contained in the next,
and 1.2.0's video player is broken (OR-22). Several were built, uploaded and never sent for review;
let them lapse rather than spend a review turn on any of them. 1.6.0 carries everything 1.5.0 did —
the late-cancel block (OR-30), workout tracking (OR-33), the consistency strip, one price (OR-31) —
plus the turnstile's six-digit scanner and the premium UI redesign below.

**~~The next mobile build is 1.6.0~~ — STALE.** 1.6.0 shipped, and so did 1.7.0: Android production
serves `1.7.0 (13)` as of the 2026-09-03 reading above. Everything below about 1.6.0 is the record of
releases that have been made, not a plan. What the NEXT build owes is at the top of this document.

1.6.0 was bumped on 2026-08-09 along with the white-label work (A4). It
carries the turnstile's six-digit scanner, which had been sitting in the tree under a 1.5.0 label —
a build made before the bump would have reached the stores calling itself 1.5.0 while behaving
differently from the 1.5.0 under review.

**1.6.0 also carries the premium UI redesign (2026-08-14, owner's UI Board).** It is a RE-SKIN, not a
rewrite: no API contract, no business rule and no screen's information changed. What changed is the
type (serif → Poppins, loaded in `app/_layout.tsx` behind the splash) and the surface (hairline rules
→ layered cards). `src/theme.ts` is now semantic tokens with the old names kept as ALIASES, so a
screen migrates on its own day and the app is never half-broken; `src/components/kit.tsx` is the new
component set and `src/components/ui.tsx` is the old one, retuned to the same proportions so the
not-yet-migrated screens do not look older than the migrated ones. `ui.tsx` shrinks as screens move;
when it is empty it goes.

Migrated onto the kit: Bugün · Ajanda (both views) · Antrenman · Ben · Abonelikler · Mesajlar ·
Rezervasyonlar · Cüzdan · İletişim · Paket Al, plus the tab bar. Verified in the iPhone 17 simulator.
Three real defects were found and fixed while doing it, none of them cosmetic:

- **Ajanda offered "Rezerve" on a row reading "Son 0 yer".** The server refuses it, so the screen was
  announcing a refusal it already knew was coming. A session with no seats is now `Dolu`.
- **`reservations.tsx` printed raw statuses to the member** — `late_cancelled`, `auto_resolved` — for
  anything other than attended/no_show. `STATUS_TR` existed for exactly this and was not being used.
  OR-30 says the member never meets the studio's accounting word.
- The studio-note card said "…'dan sana not" twice, because both the card and its caller added it.

Two things deliberately NOT done, so nobody thinks they were missed: the sender suffix is always
`'dan`, which is correct for "Işıl" and wrong for a second studio whose name needs `'den` — it needs
vowel harmony before the platform has two customers. And `npx expo lint` does not run at all: the
config ignores `src`, so this app has never been linted. `apps/mobile` is not in `pnpm check` either.

**`app.json` is gone**; the manifest is now `app.config.js` + `studios/retro.json`. `npx expo config`
prints the resolved result. The version lives in `app.config.js` and is deliberately NOT per studio.

**Android's 14-day production clock is DONE** — confirmed in Play Console on 2026-08-09: all three
prerequisites struck through (closed test published · 12 testers enrolled · 14 days served) and
"Üretime başvur" is live. Production itself still reads *Etkin değil*: the requirement being met
does not grant access, it only unlocks the application, which Google reviews by hand.

**The campaign permission was switched on for every member (2026-08-18), by the owner's explicit
decision.** 160/160 now carry `notificationPrefs.campaign = true`. He states KVKK notice and written
explicit consent were collected on paper; he is the data controller and that basis is his to assert.

**The distinction was put to him first, because it is the part a script cannot judge.** The app
writes preferences in exactly ONE place — a member flipping a switch in Profil — so the stored state
means something: 111 members had no preference object at all (never opened that screen), 46 had
`campaign: false` in an object they themselves caused to be written (they saw that screen and left
the switch alone), and 3 had already turned it on. He chose all of them, knowingly. Recorded here
rather than only in a commit message, because the question returns the first time someone replies
"beni bu listeden çıkarın".

**Only `campaign` was touched**, with a merge write: push, e-mail, SMS and WhatsApp survived exactly
as they were (48 push, 8 SMS, 5 WhatsApp, unchanged after the run). Missing fields still resolve to
`DEFAULT_PREFS` because both tiers read `{ ...DEFAULT_PREFS, ...stored }` — checked in
`notification-deps.ts` AND `on-event-notify.ts` before running, since a whole-object write there
would silently have muted operational e-mail and SMS for 111 people.

Script: `tools/migration/enable-campaign-consent.ts`, dry-run by default.

**A template exists for the announcement**: `app_available`, category `marketing` (so the permission
above is what gates it), with the STORE LINKS in the body rather than "search for us" — the old
BulutGym "Pilates by Işıl" app is still listed, and a member who installs that one cannot log in and
blames herself. Editable per studio from Ayarlar → Bildirimler without a deploy.

**Two members were sold the wrong product, and it was repaired (2026-08-17).** Gülcan Ayvaz and
Hava Kolu bought a THREE-month fitness package on 2026-08-03; reception picked "Fitness - 6 Aylık"
at 13.000 ₺. Agreed, per the owner: 9.000 ₺ list, 1.000 ₺ discount, 8.000 ₺ cash, no debt either
side. Both now read Fitness - 3 Aylık, 03.08 → 01.11.2026, sale settled at 8.000 ₺.

**Reading the records first is what made this safe** — the two members were NOT in the same state.
Gülcan's first 13.000 ₺ cash payment had already been voided at the desk and a real 8.000 ₺ one
stood: her money was right. Hava's 13.000 ₺ was live and fully allocated, so the books held 5.000 ₺
of cash nobody ever took. Only hers was voided and re-recorded at 8.000 ₺; the till moved −5.000 ₺,
which is the correction, not a loss.

**`AmendPatch` gained `productSnapshot`** (`packages/core/.../entitlements/domain/decide.ts`). The
snapshot is frozen so a catalogue edit cannot rewrite a purchase — but a mis-entry is not a
catalogue edit, and the record described a sale that never happened. The amend event carries the old
product and the new one by id and name, with a mandatory reason. **It is deliberately not exposed in
the panel**: changing what somebody bought is break-glass, not a button reception meets on an
ordinary Tuesday, and the money it implies must be settled in the same breath.

**The sales' GROSS stays 13.000 ₺.** Rewriting it would be the silent edit the ledger exists to
prevent. Two discounts carry the truth instead — 4.000 ₺ "wrong product" and 1.000 ₺ "agreed" — so a
reader sees both facts. Script: `tools/migration/fix-wrong-product-2026-08.ts`, dry-run by default,
written by a `migration` principal.

**The drifted package dates are repaired (2026-08-14).** Seven entitlements across five members —
Çağla Kökener, İrem Kılıç, Gülcan Ayvaz, Buse Ertaş and Şule Gürses; the bundles are two rows each.
The owner supplied the true START dates from his own records and the END dates were recomputed as
start + the product's own duration, the same arithmetic the sale used.

Buse's row proves the method independently: her cancelled first attempt still stands at
`13.08 → 12.09`, which is exactly what the recomputation produced for her live pair.

**İrem's row is the one exception, and deliberately so.** Her window was recorded as 31 days against
a 30-day product, so the drift had added a day at the front without moving the end. Only her
`validFrom` was corrected; her end date was left alone. Moving it too would have handed her a second
day she was never sold, and correcting the start alone takes nothing from her.

The script is `tools/migration/fix-drifted-dates.ts` — dry-run by default, `--apply` to write, and a
second run is a no-op because `amendEntitlement` emits nothing when a patch changes nothing. It
writes as a **`migration` principal** (`mig_2026_08_14_date_drift`), never as reception: she did not
make this change and the log must never say she did. All seven `entitlement.amended` events were
verified in `/studios/retro/events` after the run, each carrying its reason.

The input bug that caused this is already fixed (`STUDIO_UTC_OFFSET_MIN` in
`members/subscriptions.tsx` and `members/member-form.tsx`); this was the repair of the rows it had
already damaged.

⚠️ **Play rejected the Android update on 2026-08-14 — a POLICY rejection, not a build one.** "Sağlık
İçerikleri ve Hizmetleri politikası: Sağlık uygulamaları beyanı yanlış": the app's health features do
not match the Health apps declaration form, and Play named the category **Aktivite ve Fitness**. The
previous version stayed available to members throughout, so nothing in anybody's hands broke.

What the app actually does, health-wise — checked against the code, not assumed: it DISPLAYS body
measurements taken on the studio's own scale (weight, ideal weight, lean mass, muscle, water, fat in
kg and %, plus circumferences — entered by the studio, read by the member), shows trainer-assigned
workout programmes, and records class attendance. Android permissions are `CAMERA` and
`RECORD_AUDIO` only; there is no Health Connect, no sensor and no health-record integration. So the
honest declaration is **Activity and fitness — workout tracking and body measurements — and every
medical category left unchecked**. Anything medical ticked on that form is a false declaration.

The owner corrected the form and resubmitted the same day. **If this rejection ever returns, the fix
is the form, never the build** — a rebuild changes nothing about it.

**Applied on 2026-08-09 at 17:46, without waiting for 1.6.0** — production access is granted to the
app, not to a build, so the review runs in parallel with preparing the turnstile release rather
than behind it. **Keep every tester enrolled until it is approved**: a rejection puts the counter
back in play, and a tester leaving RESETS it. Publishing new builds does not.

**What was answered, kept so a re-application cannot contradict the first.** The application asks in
prose across three steps. The line taken was the honest one, and it was strong because the closed
test was real:

- *Who the testers were* — the studio's own members and reception staff, invited face to face, plus
  a few friends. No paid testing provider.
- *What they did* — used it daily for its actual purpose: booking, cancelling, QR entry, remaining
  credits, workout tracking. **The one divergence from expectation was declared rather than hidden**:
  in-app payment was barely used, because members still prefer to pay at the desk. That is true —
  this system has never executed a single real card charge — and answering "everything went well"
  to a question that asks for divergences is the answer an untested app also gives.
- *What the feedback produced* — **five releases in two weeks (1.1.0 → 1.5.0)**, each traceable to a
  reported fault: the wallet screen that trapped the member with no back button (OR-25), the video
  player that failed on every exercise (OR-22), past reservations burying the agenda (PF-43), the
  show-password eye (PF-44), empty modules on the home screen, workout tracking (OR-33).
- *Audience and scale* — a closed audience (≈120 members of one studio, invite-only), and therefore
  **0–10k installs in the first year**. Claiming a bigger number would have contradicted the
  audience answer one box above it. ⚠️ That answer says the studio is in **İstanbul**; it is in
  **KOCAELİ**. Submitted and not editable, and Google does not reject over a city — but if the
  application comes back and is refiled, correct it.
- *Readiness* — daily real use, every reported item closed, no blocking fault in the last fortnight.
  A crash-free claim was deliberately NOT made: nobody had checked Android vitals, and Google can
  see that data whether or not we cite it.

Submissions are automated: `cd apps/mobile && npx eas-cli submit --platform android --profile
production --latest`. The Play service account key is gitignored at
`apps/mobile/google-play-service-account.json` (`eas-play-submit@studio-yonetim-prod...`); the
`androidpublisher` API is enabled on the project. iOS submits the same way but the App Store version
must still be created and sent for review by hand.

---

**DNS can be changed from this machine (2026-08-17).** A scoped Cloudflare API token lives at
`~/.config/cf-dns-token` — outside the repo, `chmod 600`, never committed. Its scope is deliberately
one line, `Zone → DNS → Edit`, on the studio's zone only; it cannot see billing, other accounts or
anything else, and it **expires** (a TTL was set at creation, so one day it will simply stop working
rather than outliving its purpose). A broad "Cloudflare Agent Token" with 174 permissions across all
zones also exists in that account and was deliberately NOT used — worth deleting if nothing needs it.

First use: the DMARC report address moved off a personal Gmail. `_dmarc.pilatesfitnessbyisil.com`
now reads `v=DMARC1; p=none; rua=mailto:info@pilatesfitnessbyisil.com`, verified through both
Cloudflare's and Google's resolvers.

**The domain's mail is correctly set up**, which the DMARC reports exist to confirm: SPF covers
Natro (the `info@` mailbox), and `resend._domainkey` covers what the panel sends as
`noreply@pilatesfitnessbyisil.com`. DMARC is `p=none` — monitoring only. Tightening it to
`quarantine` would protect the brand from spoofing but must wait until every sender is known to
pass, or it puts the studio's own mail in spam.

## Waiting on the owner

- ✅ **The public site was given the search equipment it never had (2026-08-16).** Repo is
  `~/pilates-site` (separate, private). What was found and fixed, because the finding matters more
  than the fix: **two domains served byte-identical content** — `pilatesbyisil.com` and
  `pilatesfitnessbyisil.com`, both 200, neither redirecting, no canonical anywhere — so Google was
  treating them as two sites and had picked the *other* one. Both point at the same Hosting site, so
  a `canonical` consolidates them without touching DNS.

  Added: canonical, robots meta, Open Graph, `robots.txt`, `sitemap.xml` (6 URLs), and a
  `HealthClub` JSON-LD carrying the real address, the coordinates read off the studio's own Maps pin,
  opening hours, services and the districts served. Four service pages written to be read rather than
  to rank — `/reformer-pilates`, `/hamile-pilates`, `/kadinlara-ozel-fitness`, `/ozel-ders` — linked
  from the home page's own service headings so its layout and animations were left untouched.
  Photographs converted to WebP (3 MB → 1 MB) and everything below the fold lazy-loaded; the hero
  deliberately is not, because deferring the largest paint would look like an optimisation while
  being the opposite. Search Console is verified as a Domain property and the sitemap is accepted.

  **Two things deliberately NOT done.** No district pages — "Gebze pilates" / "Darıca pilates" clones
  are doorway pages and Google penalises them; the districts live in `areaServed` and in honest
  sentences. And the 4.9/124 rating is **not** in the markup: self-serving review markup on your own
  site is prohibited and penalised. It stays on the page as text.

  The two videos are untouched — `tour.mp4` alone is 3.7 MB and autoplays, still the heaviest thing
  on the page. Compressing needs ffmpeg (absent here) and changing autoplay changes how the page
  feels, which is the owner's call.

- ⏳ **The studio's Google Business Profile cannot publish edits — waiting on Google (2026-08-16).**
  Nothing is broken and nothing is lost: the profile is live on Maps with **4.9 / 124 reviews**, the
  owner manages it, and members find it. What does not work is *changing* it — the profile sits in
  "doğrulama gerekiyor", so every edit queues instead of publishing.

  **How it got here, so nobody re-derives it.** There are TWO entries in the owner's Business Profile
  Manager for one studio — "pilates by ışıl" (No:28/T, 41420, marked *Kopya*) and "Pilates Fitness By
  Işıl" (Alyans Sitesi No:28T, 41000, *Doğrulama gerekiyor*) — and **both open the same profile**.
  Video verification was submitted and rejected; the panel then says "başka doğrulama yöntemi
  kalmadı". Deleting the spare entry does nothing: Google refuses, which is a safety net, not a bug.

  **Do not delete either entry.** Both lead to the same profile, so no one can tell from the list
  which deletion destroys what, and the downside is 124 reviews that took years to earn.

  **There is no support form.** Google removed direct contact for Business Profile; "Geri bildirim
  gönder" is an anonymous suggestion box, not a ticket. The only working channel is the **Help
  Community** (`support.google.com/business/community`), where Product Experts escalate. A thread was
  posted on 2026-08-16 under the *"İşletmenizi doğrulama ve başlama"* category, asking for the two
  entries to be merged **with the reviews preserved** and the profile verified. No documents were
  posted — the forum is public.

  **A Product Expert answered the same day** and confirmed the diagnosis: the block is the two
  conflicting entries, not the video. Their instruction — name, address and postcode in ONE correct
  form, matching the signage and official records — was half ours to do, and it is done: the site's
  structured data now reads **"Pilates by Işıl"** (matching the signage and Maps; the SITE was the
  outlier, with "Pilates Fitness by Işıl" kept as `alternateName`), address **Akse Mah. Karasu Cad.
  Alyans Sitesi No:28/T**, postcode **41420**, across the home page and all four service pages. No
  visible copy changed.

  **The postcode was checked, not assumed, and the live profile has it wrong.** Akse Mah., Çayırova
  is **41420**; the profile carries **41000**, which is Kocaeli's generic code and belongs to no
  neighbourhood. Fix it the day editing unlocks — and it may itself be part of why Google sees two
  conflicting records.

  **While it waits**, three things still work and still matter: replying to reviews, uploading
  photos, and the Google review link for the notification template (blocked only because the link
  comes from the profile dashboard). Retry verification weekly — "no methods left" is not permanent,
  and **postcard** often reappears and is what usually succeeds after a video rejection.

- 🟡 **TAMI as a second payment provider — UNBLOCKED on the technical question, still waiting on the merchant
  application (answered 2026-08-17).** Tami's technical support replied with a v3 Postman collection,
  and it settles the thing that mattered: **the hosted page HAS an API.**

  ```
  POST {base}/hosted/create-one-time-hosted-token
  headers: PG-Auth-Token: <merchant>:<terminal>:<hash> · PG-Api-Version: v3 · correlationId: <per txn>
  body:    { amount, orderId, successCallbackUrl, failCallbackUrl, mobilePhoneNumber }
  ```

  No card fields and **no `securityHash`** in that request — so the hosted flow needs none of the JWK
  request-body signing the direct card API demands. We mint a token, the customer enters her card on
  Tami's page, the result returns to our callback. Card data never touches us, which was the whole
  point of choosing this model over `/payment/auth` + `/payment/complete-3ds`.

  The `PG-Auth-Token` hash is derived from merchant + terminal + apiKey via `/admin/generate-hash`
  (basic auth), not computed locally. Sandbox base is `sandbox-paymentapi.tami.com.tr`; the sandbox
  portal is `sandbox-portal.tami.com.tr`, and Tami's advice is to log in with "şifremi unuttum" using
  the phone number belonging to whichever test merchant you are exercising.

  **Credentials are deliberately NOT in this file** — this repo is on GitHub. The shared sandbox
  merchant/terminal/secret sets and the Postman collection are in the mailbox
  (`teknikdestek@tami.com.tr`, thread `ST1708013TFFY`, 2026-08-17). The studio's OWN `k` / `kid` are
  per-merchant and arrive with the real account.

  **PROVEN against sandbox on 2026-08-17**, not assumed: the call below returned a real
  `oneTimeToken`, so the hosted flow is genuinely available to us with the credentials we hold.

  ```
  POST https://sandbox-paymentapi.tami.com.tr/hosted/create-one-time-hosted-token
  headers: PG-Auth-Token · PG-Api-Version: v3 · correlationId · Accept-Language
  body:    { amount, orderId, successCallbackUrl, failCallbackUrl, mobilePhoneNumber }
  →        { "oneTimeToken": "...", "tokenCreateTime": "..." }
  ```

  **The whole contract is known (2026-08-17). It was on Tami's own page all along** — the doc is
  rendered by JavaScript, so every reader that fetches the page sees an empty shell; the text is in
  the raw HTML. Three days of "the documentation is not public" was a fetching problem, not a Tami
  problem. When a vendor page looks empty, read the source before believing it.

  ```
  1. mint    POST {base}/hosted/create-one-time-hosted-token   → { oneTimeToken, tokenCreateTime }
  2. send her to  https://portal.tami.com.tr/hostedPaymentPage?token=<oneTimeToken>
                  (sandbox: sandbox-portal.tami.com.tr, same path)
  3. she pays on Tami's page (Masterpass or a new card), then Tami REDIRECTS her to
     successCallbackUrl. `failCallbackUrl` is currently unused — failures stay on Tami's page.
  4. confirm by ASKING Tami: /payment/query on the orderId.
  ```

  **`PG-Auth-Token` is derivable locally — no admin endpoint needed:**
  `merchant:terminal:Base64(SHA256(merchant + terminal + secretKey))`. Verified by reproducing the
  exact token Tami shipped in their own Postman collection.

  **Step 4 is not optional.** Nothing signed comes back — the customer simply arrives at our URL, and
  a browser redirect is forgeable by anyone who knows the address. Tami's own doc says the same:
  *"İşyerinin cevap alamadığı durumda, tami/Query servisi ile işlem durumunu sorgulaması beklenir."*
  PAYTR is verified by signature; TAMI is verified by query. A `payment.received` written on the
  strength of a redirect would be money invented by whoever typed the URL.

  Token lifetime: 15 min in test, **6 min in production**. Phone must be `905xxxxxxxxx` — Masterpass
  needs it and it is mandatory.

  **THE ADAPTER IS BUILT (2026-08-17, `packages/core/.../infrastructure/tami-provider.ts`).** It is
  the second implementation of `PaymentProviderPort` — the reason that port exists. 20 tests.

  What works today: minting a checkout and producing the hosted-page URL. What refuses today, on
  purpose: `verifyCallback` (always no — the redirect is not evidence), `confirm` (needs the JWK) and
  `refund` (needs the JWK). So a TAMI payment can be STARTED and cannot be COMPLETED, which is the
  correct half to be missing while credentials are absent — nothing can credit a member who has not
  paid.

  `confirm` was added to the port as an OPTIONAL method: providers that prove themselves with a
  signed callback (PAYTR) do not implement it; providers that can only be asked (TAMI) must. The
  signing is written and tested — `securityHash` is a JWT, HS512, `kid` in the header, payload = the
  body with `securityHash: ""`, HMAC key = the base64url-DECODED `k`. Decoding that key is the step
  that will silently produce valid-looking, always-rejected tokens if skipped.

  **Deliberately NOT done: TAMI is not offered to reception anywhere.** Config selects one provider
  per studio (`settings/paymentProvider.provider`), and the env vars are commented out in
  `apphosting.yaml`. Exposing it now would let somebody take a real payment we cannot credit.

  **Tested against sandbox on 2026-08-18, not simulated.** Minting a token works. `/payment/query`
  works and refuses correctly: an order that was never paid answers HTTP 400 with
  `{ success: false, errorCode: 2013, errorMessage: "Bu sipariş üye işyerine ait değildir." }`, and
  that exact answer is now a test. Tami SIGNS its own responses (`securityHash` comes back), which
  we do not currently need — we call them over TLS — but it is there if it is ever wanted.

  **The paid shape is still unobserved.** Nobody has completed a sandbox payment, so `confirm` gates
  on Tami's own `success` flag (which we HAVE seen) and keeps a second, guessed status check behind
  it. Both must agree. The first real sandbox payment should replace the guessed field names with
  the ones Tami returns — until then it refuses rather than assumes, which is the right way round
  for something that grants a package.

  **Tami answered on 2026-08-18** and confirmed by omission what the adapter already assumed: asked
  how the callback is signed, they simply said the result comes back on `successCallbackUrl`. There
  is no signature. Confirming by query is not belt-and-braces, it is the only mechanism.

  **The signing endpoint is usable in sandbox without holding the JWK:**
  `POST /api/v0/admin/generate-jwk-signature` with Basic auth (credential is in Tami's own Postman
  collection) returns the `securityHash` for a given body, and the token it returns carries the test
  merchant's `kid`. Production `k`/`kid` come with the real account.

  **The one thing still missing** is the JWK (`k` / `kid`) that signs `securityHash` on the Query
  call. It is per-merchant, from the portal (işyeri ayarları → POS yönetimi), and arrives with the
  real account.

  **Do not trust the callback when it arrives.** A browser redirect is forgeable by anyone; "payment
  succeeded" must be confirmed by asking Tami ourselves, via `/payment/query` on the orderId. That
  needs `securityHash`, hence the JWK (`k`/`kid`) — the third question in that mail. PAYTR is
  verified by signature; Tami will be verified by query.

  **Still blocked for production:** Tami says the membership is under evaluation, and the hosted page
  can only be requested for the live environment *after* it is approved. Sandbox can be built against
  today; going live is a separate request to them.

- ⏸️ **(superseded) TAMI — the earlier note, kept for the reasoning.** SUSPENDED as of 2026-08-14. Nothing is blocked on us; nothing has been built. Resume when the application
  clears. The research is written down here so nobody repeats it:

  **Use the hosted model, not the direct API.** `dev.tami.com.tr/api-katalog` lists only Tami's
  **direct Sanal POS**, where the merchant posts `card: { number, cvv, expireMonth, expireYear }` to
  `POST /payment/auth`, renders the returned `threeDSHtmlContent` itself, then calls
  `/payment/complete-3ds`. Building that would put card data through our servers and pull the studio
  into PCI DSS scope — a liability far larger than the problem it solves. Tami also sells **Ortak
  Ödeme Sayfası** and **Linkli Ödeme**, which work like PAYTR: the customer enters the card on
  Tami's page and we hold a redirect URL. The owner chose that model on 2026-08-14. Do not quietly
  fall back to the direct API because its documentation is the easy one to find.

  **Where the documentation actually is** (corrected 2026-08-14 — the first note here was wrong).
  `dev.tami.com.tr/api-katalog` has a SOLUTION FILTER on the left: *Tami Sanal POS · Linkli Ödeme ·
  Ortak Ödeme Sayfası · Açık Kaynak Eklentileri*. The default view shows only Sanal POS's 13 APIs,
  which is how "Tami is a direct-card API" becomes the obvious and wrong conclusion. The filter is
  client-side, so fetching the URL with a query parameter returns the same default list.
  `/tami-ortak-odeme-sayfasi` does exist, but it is a product description — no endpoint, no fields,
  no callback, no hash — and it points at `TeknikDestek@tami.com.tr` for the real thing.

  **What must be obtained before any code:** the Ortak Ödeme Sayfası / Linkli Ödeme integration
  document (endpoint, request fields, how the page URL is obtained, callback fields, hash
  verification); the terminal credentials `merchantNumber`, `terminalNumber` and the JWK's `k` and
  `kid`; and sandbox access with test cards. The merchant portal's own banner says integration can
  be completed WHILE the application is under evaluation — "Bu süre zarfında entegrasyon işlemlerini
  tamamlayabilirsin" — behind an **Entegrasyon Portalı** button on `portal.tami.com.tr/dashboard`.
  That button is the first place to look; the owner has access to it (merchant 77030412).

  **The decisive unknown (2026-08-14, after reading every public page).** Tami's entire *API*
  surface — the catalogue's 13 endpoints, the support centre's FAQ, the security-hash doc — is the
  DIRECT Sanal POS. The `/tami-ortak-odeme-sayfasi` and `/tami-linkli-odeme` pages contain no
  endpoint, no request schema, no callback fields and no hash rule; they are written in product/panel
  language ("adres bilgileri talep et", "stok sınırlama"), and the merchant portal has a **Linkli
  Ödeme** page in its own sidebar. So either the hosted products are PANEL-ONLY, or their API doc
  lives behind the Entegrasyon Portalı login. Nobody should write code until that is answered.

  Why it decides everything: our flow needs a link created PROGRAMMATICALLY for one specific sale,
  and a callback we can verify and settle that sale with (OR-37). A link a human makes in Tami's own
  panel cannot be tied to our sale, sends us no callback, and leaves the money to be reconciled by
  hand — which is the work the product exists to remove. A question to `TeknikDestek@tami.com.tr`
  settles it in one round trip; the draft the owner was given asks exactly that.

  **Sandbox test cards are public** at `dev.tami.com.tr/test-kartlari` (Garanti, Ziraat, Vakıfbank,
  QNB, Halkbank, İş, Akbank, TEB), sandbox portal `sandbox-portal.tami.com.tr`. Useless until there
  is an endpoint to call.

  **What is already known about Tami auth** (from the direct-API docs, and likely shared): request
  bodies are signed as a **JWT, HS512**, using the JWK's `k` as the HMAC secret, sent in
  `securityHash`; headers `PG-Api-Version: v3`, `PG-Auth-Token: merchantNumber:terminalNumber:hash`,
  `correlationId` per transaction. Sandbox base `https://sandbox-paymentapi.tami.com.tr`.

  **Our side is ready and small.** `PaymentProviderPort` is four methods — `createCheckout`,
  `verifyCallback`, `refund`, `configured` — and PAYTR is its only implementation. Tami becomes the
  second; the intent, event, callback and reconciliation paths do not change. **PAYTR stays**: the
  owner wants both, selectable at the point of payment ("PAYTR link ile ödeme" / "TAMI ile").

  **Two things to get right when it resumes.** `PaymentIntentCreatedPayload` carries
  `provider: PaymentProviderId`, today the single literal `'paytr'` — widening it to
  `'paytr' | 'tami'` touches an EVENT PAYLOAD. It is additive and backward-compatible (old events
  stay valid, no version bump or upcaster), but event schemas are the owner's call. And do not put
  the TAMI option in reception's dropdown until the provider can actually take money: a dead option
  is worse than none, because the first person to find it is reception, standing in front of a
  member.


- ~~**iOS 1.5.0's App Store version.**~~ Done — it reads *Waiting for Review* as of 2026-08-09.
  Keeping the recipe for next time: App Store Connect → + Version → fill "What's New" in BOTH
  Turkish and English (an empty Turkish field greys out "Add for Review", which cost a day) → pick
  the right build → submit. Reviewer credentials, on both stores: `0500 000 00 01` / `Yu156211` — a
  member with a live package and a programme, excluded from every report. **Say in the notes that
  login is by PHONE NUMBER, not e-mail**, or the reviewer hunts for an e-mail field, fails to sign
  in, and rejects the build.
- **Android production access: applied 2026-08-09 17:46, under review.** Google says usually seven
  days or fewer, by e-mail to the account owner. Nothing to do but wait — and **keep all twelve
  testers enrolled until it is approved**, because a rejection puts the fourteen-day counter back in
  play and a tester leaving resets it. What was answered is in the store section; if it comes back
  rejected, reapply from those answers rather than writing new ones that contradict them.
- **The turnstile — STAGE 4 IS ELECTRICALLY DONE, THE MAPPING IS NOT (2026-08-29, 00:15).**
  Two screens, two identities, one board: both draw, both mint their own codes, both `lastSeenAt`
  are current, and a scan turns the arm. What is NOT settled after a night of re-wiring is **which
  physical screen is which door**, and whether In1/In2 are the right way round.

  Do not sort that out by swapping wires. `-D TESHIS` replaces the QR with a status block that
  prints the door's own name (`giris` / `cikis`) plus code, wifi, heap and uptime — the screen tells
  you what it is. Two minutes: read the names, mount each screen on the side it names, scan, listen
  for which channel clicks, and if the channels are crossed it is one line in the firmware.

  **The trap that ate the night: white is not a colour we draw.** An ILI9341 that never got its init
  sequence shows white. I read "white" as "the drawing stopped half way" and spent hours in the
  wiring, the backlight, continuity, and a second display. The panel had simply never been
  initialised — because both screens shared `RESET`, and the second object's `begin()` pulsed that
  line and left the first panel unconfigured. Giving the second instance `-1` for its reset pin fixed
  it. `TESHIS` mode is what finally showed this, and it exists now because this board emits no serial
  at all (0 bytes, on every combination of `CDC_ON_BOOT` / `USB_MODE` / DTR tried).

  **Known defect, to fix with a test — not at midnight.** The code is consumed BEFORE the check-in is
  decided, so when the check-in is refused (the 45 s debounce, say) the code is already spent, the
  device sees `crossed`, the arm turns and the screen says "Hoş geldin" — while the member's app says
  "geçersiz kod" and nothing is recorded. A door that opens without a record is how counts drift.
  Consume-first exists to stop two phones redeeming one code; reordering must not reopen that race.

- **The turnstile — STAGE 3 WORKS ON THE BENCH (2026-08-28).** Scan → server records the crossing →
  device asks "was my code used?" → relay pulses → greeting. The whole chain, end to end. Firmware
  in `apps/turnstile`; the pairing tool is `pnpm setup:turnstile`. Still to do: the second screen and
  exit device (stage 4), then mounting and the F01–F04 / OP-R / OP-L tests on the real arm.

  **The wiring that works — write it down once, do not re-derive it:**

  ```
  4-pin header (ESP32 side)        3-pin header (coil side)
    Vcc   → ESP32 3V3   ← NOT 5V     JDVcc → USB +5V
    Gnd   → ESP32 GND                Gnd   → USB GND
    In1   → ESP32 GPIO 5             Vcc   → empty
    In2   → ESP32 GPIO 4             JUMPER CAP REMOVED
  ```

  **Why the jumper comes off.** With it on, both the optocoupler and the coil run from 5V, so the IN
  pins sit at 5V — wired to 3.3V GPIOs that is a back-feed: the ESP32 would not boot at all, and with
  the ESP32 off *both relays energised*, which on a wall means the door stands open when the
  controller dies. Splitting the supplies fixes both: inputs at 3.3V, coil at 5V, and no power on the
  input side means the relays sit still. The two grounds stay separate — that is what the optocoupler
  is for.

  Screen (LockerBox 3.2" ILI9341, 240×320): `VCC→3V3 · GND→GND · CS→10 · RESET→8 · DC→13 · SDI→11 ·
  SCK→12 · LED→18`. Touch (`T-*`) and `SDO` unused. The relay is active-LOW; `darbe()` drives the pin
  low for 300 ms and returns it to INPUT, and `setup()` leaves both pins INPUT on purpose so a boot
  glitch cannot open the door.

  **The trap that cost an afternoon.** The screen stopped working and I searched the hardware —
  continuity on all eight lines, a second display, and a serious discussion about whether a 1600 TL
  module was dead. Both displays were fine. The board simply had no valid application on it; a
  reflash brought it back on the first try. The reason it took so long is that
  `ARDUINO_USB_CDC_ON_BOOT` was 0, which sends the log to a UART bridge **this Mac never
  enumerates** — so "nothing on serial" read as *no information* when it meant *we are blind*. It is
  1 now. If a device ever goes quiet again: make the log readable FIRST, then reflash, and only then
  reach for the multimeter.
- ~~**The Meta invite template `uyelik_daveti_v2`.**~~ Approved, and the code switched to it on
  2026-08-09. **Every template we have at Meta is now approved; nothing is pending.** The switch
  also repaired a path that had been quietly broken — see the release note below.
- **Twenty-one members are DURAKLATILMIŞ** — no live package (2026-08-01, measured). After the fitness
  import that is most likely the genuine number (lapsed, or leads entered as members) rather than
  migration debt. They now have their own filter with a count, which is the list to work through.
- **Sixty-six invitations are still unopened.** The invite screen has the filter and a one-tap
  reminder that mints a fresh link.

## Waiting on us

- **The AI receptionist is healthy; demand is what fell.** (2026-08-05) The owner saw a quiet day and
  asked if something was broken. Nothing is: every incoming WhatsApp message got an AI reply, 100% on
  every day of the week, and the webhook logged zero errors. What dropped is INBOUND — 67 messages on
  1 Aug, 21, 15, then 9 on 4 Aug. That is an advertising/seasonality question, not a
  software one. **The reason first written here — "early August empties İstanbul" — was wrong: the
  studio is in KOCAELİ, not İstanbul.** The drop is real; that explanation was not. Worth checking the ad budget and the number's quality rating in
  WhatsApp Manager before assuming either way.

- **`main` was rewritten once, on 2026-08-03, and the original is kept.** Three unrelated changes went
  out under one commit whose message described only the first of them; the tree was identical but the
  log was misleading, and in this repository the log IS the history. It was re-split into three
  commits (`67054b7` reservations · `fdd9ffb` mobile navigation · `c13cf26` PF-44) and force-pushed
  with `--force-with-lease`. **The pre-split commit is preserved as `backup/pre-split-2026-08-03`,
  both a branch and a tag**, and `git diff` between it and `main` is empty — nothing shipped changed.
  If you pulled between roughly 12:30 and 13:00 that day, reset to `origin/main`.

- **Hybrid purchase, tested live.** One sale must produce N entitlements correctly through the real
  PAYTR path. The rules are written and unit-tested; the path has never run in production.
- **Sanal POS, a real charge.** Also never run for real. Together with the hybrid sale these are the
  two money paths this system has never actually executed — close them before a second studio.
- **The freeze initiative (OR-21) has never been used on a real member.** Watch the first one: the
  membership must extend by the APPROVED days (not the budget), her allowance must then read 0, and
  the nightly sweep must resume her on the approved day. It has no unit tests — the owner's call,
  taken knowingly. If it misbehaves the two places to look are `grantedDays` in `decideFreeze` and
  `budgetEndsOn` in the sweep.
- **Twenty-one duraklatılmış members are a work list nobody has worked.** They now have a filter with
  a count; that is the win-back call list.
- **The turnstile's device firmware.** Deliberately unwritten until the S150 is in hand — writing it
  blind means debugging the firmware and the protocol at the same time, against hardware nobody has
  held. Everything on our side is built, tested and live; `pnpm setup:turnstile` mints the pairing.
- **External uptime monitoring.** The watchdog cannot report its own suspension — if the project is
  suspended over an unpaid bill, every alarm goes quiet, which looks exactly like all-clear. The
  Monday heartbeat covers this partially by making silence the signal.
- **Product roadmap Faz A** (`docs/PRODUCT-ROADMAP.md`) — **nothing is left in it that does not
  need a customer.** A3 (`pnpm studio:new`) and A4 (white-label mobile builds) were both done on
  2026-08-09. A1 (per-studio WhatsApp) and A2 (per-studio e-mail sender) are decided and
  deliberately customer-triggered: half of each job is the customer's own Meta account and DNS, so
  building them blind means guessing at the half we cannot see.
- **The next thing is the OPERATIONS gate, not a feature** — external monitoring, a maintenance
  window, a restore rehearsal, and the two money paths that have never run for real. The product
  roadmap's own §1 calls operational readiness a PRECONDITION of selling rather than a comfort, and
  it is the ground the competitor has held for eight years. A second studio (Novozen) has asked;
  nothing is agreed.

---

## What shipped on 2026-08-01 — a long day, four pieces

Panel live at **`build-2026-08-01-008`**. Mobile **1.2.1** uploaded to both stores. All of it is
deployed; none of it needs another push. Read this before assuming something is half-done.

**1 · The freeze initiative (OR-21).** The owner may now freeze a member PAST her allowance — fourteen
days on a seven-day package — deliberately, behind a tick that says what it is about to do. Reception
still sees the plain refusal; only owner/platform_admin may exceed. The freeze records `grantedDays`
(what was approved) and the event carries `overageDays`, present only when the terms were exceeded, so
*"how often, and for whom, do we go past our own terms?"* has an answer. The unfreeze and the nightly
sweep both read the approval, never the budget. Shipped App Hosting + **functions** (the sweep lives
in a function). `098c5f8`.

**2 · The movement guide reached the app, and video plays in place.** Tapping an exercise in the
mobile app opens the panel's guide — target-muscle body diagram, movement summary, correct movement
with photos and cues, common mistakes. Everything it renders was already in the training payload; the
app simply was not showing it. Which muscles to paint is now resolved SERVER-side into
`ExerciseGuide.primaryMuscles/secondaryMuscles`, so a new exercise lights up in both clients with no
app release. Form videos no longer throw her out to YouTube: they play in a popup (iframe on web,
WebView in the app), both built from one shared `youtubeEmbedUrl`. `9a39ecc`.

**3 · Three member states (OR-23).** Aktif · Duraklatılmış · Pasif, all three filters on the members
page with counts. Only *pasif* is stored (it is a decision); the other two are derived from the ledger
at render time, so selling a package moves her to Aktif with nothing to run. The derivation also
checks the DATE, so it never depends on whether the nightly expiry sweep fired. `5b0b5a0`.

**4 · The corrections, which matter more than the features.** Two things were said wrongly and then
fixed — both are written down because a handover that explains a number wrongly is worse than one
that does not explain it:

- 1.2.0 went to both stores with a video player that failed on EVERY exercise. It compiled,
  typechecked, `pnpm check` was green and `next build` was clean. It was found only because the owner
  asked to see it in a simulator. → **OR-22**, and 1.2.1.
- The dashboard's "aktif üye" moving 101 → 105 was attributed to frozen members. There are none. The
  four are members whose package started the NEXT day (three new sales, one renewal bought after the
  old one lapsed). The rule stands; the reason was wrong.

Today's shape: **128 records — 105 aktif · 21 duraklatılmış · 2 pasif.**

### Shipped since, in 1.3.0 (2026-08-03)

Three navigation faults and PF-44. Cüzdanım had no stack entry, so it had no header, no back button
and no tab bar — the member opened her wallet and the app stopped. Üyeliğim was the mirror of it,
passing `header` on a TAB and running under the notch. The training tab derived its own label from
her subscriptions while the screen used the server's answer, so the two could disagree; both read the
server now and it reads "Ölçümlerim". PF-44 put a show-password eye in all six password fields, one
component per platform. **Both navigation fixes were seen in a simulator before upload** (OR-22);
the "Ölçümlerim" label was not — it needs a pilates-only member, so check it on a real account.

Also that day: **recording a class that already happened** (OR-24) — reception adds a walk-in to a
finished class from the attendance panel and the credit is consumed. Web-only; no app change.

### Shipped 2026-08-05 — the desk's day, and measurements that read themselves

Three pieces, in the order they were asked for.

**The dashboard checklist is a to-do list again.** A ticked item used to vanish, so at six o'clock
reception had no idea what she had closed. Done items now stay on the list, struck through, and each
one records **who** closed it (`studios/{sid}/checklistDone/{dayKey}`, `items.{id} = {byName, at}` —
server-only in the rules). Işıl ticking something no longer makes it disappear for whoever opens the
panel next.

**The measurement form asks for what the scale prints.** Kilo · İdeal kilo · Yağsız kütle · Kas ·
Sıvı · Yağ, each in kg AND %, laid out as the printout lays them out. BMI, BMR and visceral left the
FORM but not the RECORD — 56 of the 57 readings taken so far carry them, and a correction still
preserves them.

**And now the form fills itself from the scale's PDF** (OR-27). Reception uploads the Tanita printout,
the model reads the numbers off it, the fields are pre-filled, and **a human still presses Kaydet**.
Unreadable, or not a scale printout at all → "PDF okunamadı", manual fields underneath, nothing saved.
Verified against the live API before shipping (OR-22): a synthetic RD-545 sheet returned all thirteen
fields correctly, ignoring the parenthesised normal ranges — the trap that would otherwise record
`53.09` as an ideal weight of `59.41` — and an invoice PDF was refused rather than mined for numbers.
Round trip ≈ 9 s, so the button says "Okunuyor…" and gives up at 45.

Two things to know about it. **The PDF is never stored** — read once, discarded; it is a data source,
not an attachment. And this is the **only** AI call in the product that carries a member's name: a
printout cannot be tokenised before it is read. OR-27 states the trade and what to do if it stops
being acceptable.

The member sees a **"Son iki ölçüm arası"** summary — in the app and in the portal, from one shared
function (`compareMeasurements` in `@studio/core/client`), computed from the stored readings rather
than the PDF, so it works for every reading taken before PDFs existed. It carries **no verdict**, on
purpose: see OR-27.

Model note: this call uses `claude-opus-5`, not the Haiku the daily briefing uses. A misread digit
lands in a member's record, and the volume is a handful of readings a week.

**Verified against a real RD-545 printout the same evening.** Three findings worth keeping:

- **The sheet has no usable text layer.** Three pages, 146 embedded images, subset fonts — plain text
  extraction returns nothing readable. A regex parser would have scored zero on this file; the model
  reads it visually. That is the reason there is no PDF library in `apps/web`, and the reason to be
  sceptical of any future "just parse the text" simplification.
- **The multi-row trap is real and it is handled.** Page 3 is a full history table (three dated
  readings) and page 2 prints score pairs as `E | S`. The parser took the newest row and the `S` side
  every time. Both rules are now written into the prompt explicitly rather than being got right by
  luck.
- **`Bel (cm)` was on the sheet while Çevre ölçüleri sat empty**, so the waist is now filled in too —
  an existing `Bel` row is updated, never duplicated, and the ratios beside it (`Bel/Kalça 0.78`,
  `Bel/Boy 0.45`) are refused by a 30–250 cm band so `Bel 0.78 cm` can never reach a record.

Three consecutive runs over the same file returned byte-identical output.

**The sheet also carries the member's PREVIOUS readings** (`Fark Analizi`, dated rows). Backfilling
history from them is possible and was deliberately NOT built — nobody asked, the rows carry only four
of the fields, and inventing dated measurements nobody entered is the sort of thing that is hard to
unpick later. It is an option, not a plan.

### Shipped late on 2026-08-05 — Sanal POS, and online sales get a human step

**Sanal POS was broken for every member without an e-mail address, and had been.** The PAYTR token is
an HMAC over fields we also post; the hash signed `''` while the body carried a placeholder, so PAYTR
could not verify it. Confirmed against the live endpoint, fixed, and covered by a test that recomputes
PAYTR's hash from the body actually posted — so a mismatch in *any* field fails, not just this one.
`debug_on` is now always on: with it off, a rejected token comes back as a **zero-byte body**, which is
why the error read `paytr_token_failed` and told nobody anything. See OR-28.

**Online membership sales already existed** — `/uyelik?s=retro`, a public page with the price list, a
KVKK-consented buyer form, rate limiting and PAYTR. What changed is the ending. The callback used to
find-or-create the buyer and grant the package unattended; now it stops at paid and **reception creates
the membership** from a card on the dashboard (OR-29). One press attaches the money, grants the package
and sends the invite. A phone already on the books is shown as a named suggestion, never merged.

The marketing site is done too, and it was never out of reach — it lives at `~/pilates-site` (see the
address list at the top). `uyelik.html` already listed every online package with a Satın Al button;
what was missing was the homepage, where the four package cards offered only "Bilgi al" on WhatsApp.
Each card now offers both, and the buy button carries the **card-inclusive** total read live from
`/api/public/products` — the price printed on the card is the studio's CASH list and is deliberately
lower, so sending someone from a ₺8.000 card to a ₺9.000 checkout would have been a nasty little
surprise. A package that stops being sold online loses its button by itself, with nothing to deploy.

**The site also had to stop promising "üyeliğin anında aktif".** It is not, any more — reception
creates it (OR-29). Every instance on both pages now says the payment is taken and reception creates
the membership. If that human step is ever removed, these lines have to move back with it.

⚠️ **This one needs BOTH deploys.** PAYTR calls the Cloud Function (OR-16), so `firebase deploy --only
functions` is what actually changes what happens after a payment; App Hosting alone only changes the
panel.

### 2026-08-06 — the late-cancel incident

A member late-cancelled the same class twice in fifty-one seconds from her phone and lost two credits.
She rang the studio. **The audit is closed and it is small: those two are the ONLY late cancellations
in the system's entire history**, both hers, both today, both self-service — no other member has ever
been charged this way. Her two credits were restored through the panel's own adjustment path
(`reason: correction`, note recorded, landing in `restored`, never `granted`); her ledger now reads
8 granted − 1 attended − 1 held for her 7 Aug booking = **6 available**, which is correct.

The rule changed with it — see OR-30. A member can no longer cancel inside the window at all, the
refusal lives in the domain rather than in a hidden button, and no member surface says "geç iptal"
any more.

### 2026-08-06 — the member app's new design language, and one price

**Mobile.** The app moved to "Stüdyo Editoryal" — the marketing site's own bone paper, mahogany ink
and Georgia, so the app and the website stop looking like two businesses. Screens kept their layouts
(OR-6's discipline applied to mobile); what changed is material. Four tabs: **Bugün · Ajanda ·
Antrenman|Ölçümlerim · Ben**. The third tab's NAME comes from the server (`TrainingBundle.
showPrograms`) — a pilates-only member never meets the word "Antrenman", not as a label and not as an
empty state. Üyeliğim, Cüzdan, Mesajlar and Profil merged into **Ben**; QR moved to each screen's
top-right.

Two things learned the hard way and worth not repeating: a word-only tab bar (no icons) reads as a
caption strip and was rejected twice; and a fixed `height` on `tabBarStyle` overrides the safe-area
inset, which pushes labels onto the home indicator. Bugün now drops any module with nothing to report
— the empty attendance card and the "∞ kalan hakkın" figure are gone — and shows the studio's next
open day as four lines of timetable instead.

**These mobile changes are NOT in members' hands.** They need a store release (1.4.0), which also
carries OR-30's cancel block.

**One price (OR-31).** The cash/card split is over: every package is one number in cash, by transfer
and on the card, and PAYTR is sent that number. The KK/havale farkı mechanism stays, zeroed to `0` in
every category — visible in Ayarlar › Ödeme and one number away from returning. Written to production
by `pnpm setup:single-price` (each change a `product.updated` event): Pilates 8 Ders ₺5.000 · Fitness
3/6/12 Aylık ₺9.000/₺14.000/₺22.000, with 12 Aylık newly created; **Pilates 16 and 24 Ders are
deactivated** — not sold, no price shown. The four hybrid bundles were re-derived from the same two
anchors (a pilates lesson ₺625, a fitness entry ₺400) rather than simply raised: ₺4.500 · ₺5.500 ·
₺6.500 · ₺18.000. Untouched, and therefore still on the OLD arithmetic: Fitness 1/2 Aylık, Reformer
4 Ders, PT 8 Ders.

**Nothing reached an existing member.** An entitlement freezes its `productSnapshot` at purchase, so
repricing the catalogue cannot rewrite a right already sold — no migration, no reconciliation, and
nothing to tell members about their current packages.

Live already: prices (data, so every surface that reads the catalogue is correct now), the marketing
site, and the WhatsApp AI (functions deployed — it now prints one figure and refuses to invent an
instalment rate). **Waiting on the night deploy: the panel/portal copy** (App Hosting). The mobile
buy screen's new footnote rides with 1.4.0.

### 2026-08-06 (evening) — one price, discounts, and the workout log

**Tek fiyat (OR-31) shipped in full.** Catalogue, marketing site, panel/portal copy and the WhatsApp
AI are all live. The AI's `policies` field had been TEACHING the old model in prose ("nakit fiyata
1.000 TL eklenir", "3 taksitte banka %10 alır") — a correct live price plus an instruction to add a
surcharge to it. Rewritten. The four hybrid bundles were re-derived from two anchors rather than
raised: a pilates lesson ₺625, a fitness entry ₺400 (so ten entries = one unlimited month, which
makes the boundary explain itself).

**İndirim (OR-32).** A price the studio comes down to is now a discount, not a debt. Owner-only,
enforced in the Server Action; reason optional (`manual` still needs a note — I-36); the line keeps
the LIST price so "we came down" never collapses into "we sold something cheaper". History was
audited first: five open balances, none a disguised discount, zero discounts in the system ever.

**Antrenman takibi (OR-33).** The member ticks each exercise, records sets/reps/weight and a note,
and finishes the day; the cycle is walked in order with the refusal in the DOMAIN. Her declaration
is never added to the door's observation — they meet only on the staff adherence view, where the GAP
is the signal.

**Two bugs found by fixing a type.** `/fitness` had been typed as core's `MemberFitness` while the
endpoint returns `{ stats, recent }`: every read was `undefined`, so "Son 30 gün" on Bugün and the
streak line on Ben had never rendered and nothing said so. And the home progress line picked "the
first active programme" when a member can hold several — it now follows the one she trained most
recently. **When a member-facing number never appears, suspect the type before the data.**

**Data corrected in production:** Program B's template had day names that disagreed with their order
(`order:1` was called "2. Gün"), which made a correct cycle look broken. 149 programmes audited, 1
affected, fixed at the template and the programme. Names were moved onto their order, never the
reverse — renumbering would have re-labelled work already done.

### Shipped 2026-08-07 — the discount reaches the desk's real case, and a door gets built

**İndirim after the sale, not only during it (OR-32 extended).** Yesterday's discount lived at the
point of sale, and within a day the desk hit the case it could not reach: reception sells at list,
takes what the member brought, and the rest is agreed away afterwards. A ₺5.000 package with ₺4.200
collected sat at ₺800 *debt* — money the member does not owe, on the owner's collection list. Üye ›
Paket › Düzenle now offers **İndirim Uygula** beside Tahsilat Al: the sale keeps its gross, gains a
discount, and settles. Editing the agreed price down would close the balance too, but it destroys
what the package costs and the fact that anything was given away — **a studio that cannot count what
it discounted cannot decide whether to keep doing it.** A discount larger than what is still OWED is
refused, never clamped: forgiving money already in the till is a *refund*, a different act with cash
going back. Owner-only; `manual` still needs a note (I-36); the event carries `totalBefore`/
`totalAfter` so revenue can be corrected from the log alone.

**The turnstile (OR-34).** A Perkotek S150 — dry contact, no reader, no network, no opinion. A screen
beside the arm shows a six-digit code; the member scans it with her phone; we answer from her
packages, her freeze and her balance. The code lives 45 seconds, is bound to its device, and is
single-use **spent in a transaction** — single use IS the race, and read-then-write would let two
phones pointed at the same screen both in. The code is spent BEFORE the check-in is recorded, so a
race fails as "the door did not open" rather than "two people crossed on one code".

It emits `member.checked_in` with `method: 'device'` — the field has sat unused since the first
commit waiting for exactly this (AD-18), so occupancy keeps one arithmetic and one debounce. The
device is a principal with its own id and secret; only the secret's SHA-256 is stored. The full rule
is OR-34. **`pnpm setup:turnstile` pairs a device and prints the secret ONCE** — there is
deliberately no way to read it back; lose it and you mint a new one and deactivate the old device.

One fault, caught by probing the live endpoint after deploying: `POST /api/turnstile` answered **307,
not 401**. The coarse cookie gate treated it as a panel page and bounced it to `/login`. A box bolted
to a wall has no `__session` cookie, cannot follow a redirect, and would never report one — so the
arm would have stopped opening with nothing anywhere saying why. The exemption went in **as a test**,
not as a line someone can quietly delete. *This is what "probe the live endpoint after deploying"
buys, and it is the second time it has paid (OR-22).*

### Shipped 2026-08-08 — a rule enforced on the way in, and a panel that can be photographed

**A pilates-only member cannot be given a workout programme (OR-35).** The rule was settled on
2026-08-06 and it shaped the member app — but it was only ever enforced where the data is
**displayed**. The app hid the tab while the panel happily assigned a programme anyway, and one was,
to a member holding a single Reformer package. **A rule that lives only on the read side is not a
rule; it is a preference the next screen ignores.** One function (`mayHaveProgram`) now answers it
and both sides call it; the two doors that create a programme refuse, and the panel hides the buttons
*and says why* — a button that is merely absent is a button a second screen still presses. A member
who already HAS a programme keeps it: nothing granted is taken away by a rule written afterwards.

The audit matters more than the fix. Six programmes had no fitness/PT package behind them and only
**two** were this bug — four belonged to fitness members whose package had EXPIRED, and their
programme must be waiting for them when they renew. Archiving those would have looked like tidying
and been a small act of vandalism. The two real ones were **archived, never deleted**: deleting
erases the evidence of the bug being fixed.

**Demo mode.** The platform's marketing screenshots and a second studio's live demo both need the
panel open — with forty women's names, phone numbers and gym times on screen. Names become "Ayşe K.",
phones `+90 5•• ••• •• 47`, and **every number, date, occupancy and amount stays real**: a demo
convinces because it moves like a real business, not because the figures were invented.

Three properties, each deliberate. It **writes nothing** — not to Firestore, not to the event log,
not to studio settings, so turning it off is easier than turning it on. It lives in a **cookie, not
settings**, so the owner enabling it does not mask reception's screen — how the panel looks belongs
to a person, not a studio. And the masking happens on the **server**: sending the real name and
blurring it in CSS is not masking, it is a screenshot that still carries every name in the page
source. Pseudonyms are deterministic, so one member is the same "Ayşe K." on the calendar and in the
member list; the surname is dropped rather than kept as an initial, because in a studio this size
"S. G." is a short list.

It missed one screen, caught in a screenshot the owner had already taken: the **Stüdyodan öneriler**
list still carried real names, and beside each one "23 gündür gelmiyor" — that screen alone would
have published both who the members are and which of them are drifting away. Fixed the same evening.
**A demo mode that works on most screens is not a demo mode, and the screen it misses is the one that
ends up in a screenshot, because nobody re-checks a feature they have already seen working.**

**Demo mode is finished — nothing is outstanding on it.**

### 2026-08-09 — the invite template, and a channel that had been dead without saying so

**`uyelik_daveti_v2` is approved and the code now uses it.** v1 had one placeholder, so the invite
link and the login address had to be crammed into it on a single line (Meta rejects a parameter
containing a newline). v2 prints the login address as static text, so the parameter is the invite
link again.

**The switch repaired something nobody had reported.** Two places send that invitation, and only one
of them built the crammed value: the web tier did, and the **PAYTR callback function** — the one
that actually runs after an online purchase (OR-16) — built `inviteLink` and `loginLink` and never
the combined key. So its WhatsApp invitation went to Meta with an empty parameter and was refused,
while the in-app copy arrived and made the send look fine. The member who had just paid got a
notification in an app she had not installed yet.

The test that guarded this checked the parameter's NAME. It now checks the property that actually
matters: **every key the WhatsApp mapping asks for must be one that every sender builds.** A
parameter only some senders populate is the defect; which key it happened to be never was.

⚠️ **This needed BOTH deploys** — the mapping lives in `packages/core`, and the sender that was broken
is a Cloud Function. App Hosting alone would have changed the panel and left the online-purchase
invitation exactly as broken as it was. **Both went out the same evening**: panel
`build-2026-08-09-007` (100% traffic) and all eleven functions at 16:00–16:01 UTC. Verified after,
not assumed — Cloud Run's traffic split (OR-17), the login page, and `/api/public/products?s=retro`
returning the live price list.

**A near-identical competitor domain surfaced the same day: `studioasistan.com`** — same sector, one
letter apart, and nobody had checked for it when the name was chosen. Neither name is registered at
TÜRKPATENT. The whole picture, and what it means for the trademark, is in `PRODUCT-ROADMAP.md` §9.

---

### 2026-08-10 — the discount that was applied and never shown

The owner opened a settled package and asked where the İndirim button had gone. It had not gone
anywhere: the block is gated on `due > 0`, the debt was already closed by a discount, and a debt
that does not exist cannot be discounted. **The button was right; the screen above it was not.**

"Paket tutarı 5.000 · Tahsil edilen 4.200 · Kalan borç —" — every number correct, and together
nonsense. The first comes from the ENTITLEMENT's own price, which is before any discount; the other
two come from the SALE, which is after it. The 800 that bridges them lived in an event and on the
sale and was printed nowhere, so a settled package read as one whose debt had gone missing.

That is the feature failing on its own terms: it exists because a studio that cannot count what it
discounted cannot decide whether to keep doing it (OR-32), and not one of them was visible on the
screen where the money is. `EntitlementMoney` now carries the sale's discount and the row renders
when there is one.

**Two things worth keeping from the diagnosis.** The feature is in ACTIVE use — several
`sale.discounted` events exist (5.000→4.200, 9.000→8.000, 5.500→5.000), so this was a reporting gap
and never a broken write. And the question was answered from the event log and the code, not from
the screenshot: the screenshot is what raised it, and it could not have said which of the three
numbers was lying.

---

### 2026-08-10 (evening) — the panel wears the studio's name, the login wears ours

The sidebar read "Studio · Yönetim Asistanı" — a name that by then belonged to nobody: not the
customer, and not the platform after the rename. It now reads the studio's own name from
`settings/studio` (`getStudioName`), with the avatar initial derived from that same string so the
two can never disagree. Işıl's panel says **Pilates Fitness By Işıl · Yönetim Paneli**.

This is the white-label decision applied where it actually shows (PRODUCT-ROADMAP §9): a product
whose chrome advertises its supplier is not white-label. The theme already worked this way — her
panel takes its colour from her own settings — and the name was the last thing that did not.

**The login screen goes the other way, deliberately.** No session yet ⇒ no studio to name, which
makes it the one panel screen legitimately ours. It says **RetroAsistan · Stüdyo Yönetim Sistemi**.
The rule reads cleanly in both directions: before sign-in it is our product, after sign-in it is
hers.

**And a false green, walked into rather than avoided.** Four pushes went out in a row and the
rollout was watched for "the revision id changed" — which fired on the PREVIOUS docs commit's
build. The panel was reported live when it was not; only the page's `no-store` header and its
still-old content gave it away. Cloud Run's traffic split answers *did a deploy land*, not *did MY
deploy land*, and with pushes stacked those are different questions. Now in `docs/RUNBOOK.md`:
with pushes stacked, wait for the CHANGE, not for a number to move.

Live at `build-2026-08-10-004`, both changes verified on the page itself.

---

### 2026-08-13 — a payment on a dead sale, and a date that walked backwards

**The reported problem was the smaller one.** A member paid ₺5.000 by link and still showed as
owing ₺5.000. Nothing had failed: reception had cancelled her packages at 10:14 and re-sold the same
hybrid at 10:15, and **cancelling a package does not cancel its sale** — so an orphan open sale sat
there, older than the real one, and `collect` clears debt oldest-first. Now OR-37: money never
settles against a sale whose packages are all cancelled. The root cause runs deeper than the
allocation order: a payment link never records WHICH sale it was created for (`saleId` on the intent
is synthesised from the provider ref in five places), so the callback guesses. **The fix is not
built yet — the owner is choosing between binding the link to its sale and skipping dead sales.**

**What the diagnosis turned up is worse.** Editing a package moved its start date back one day, every
save, silently. The write stores studio-local midnight (`<date>T00:00:00Z − 3h`) and the dialog read
it back with `toISOString()` — three hours earlier, the PREVIOUS day. The input showed a date one
behind the truth and saving wrote that back, so **the damage compounds with care**: the more often
somebody opens a package to check it, the further its dates drift. The correct line was already in
the same file, one line below, in `studioToday`.

**Audit (2026-08-14): 8 entitlements, 15 days, 6 members.** Çağla Kökener −4 · Buse Ertaş −3 (both
hybrid halves) · Gülcan Ayvaz, İrem Kılıç, Şule Gürses, Gamze Baykaldı −1 each. Corrected by hand
from the panel after the fix deployed, using **current date + days lost** rather than the
first-observed value — Şule's package had a later, deliberate date change that the naive restore
would have undone. Gamze's expired in June and was left alone.

`joinedAt` on the member form had the identical defect and was fixed with it, but the audit shows it
never fired: 15 profile updates, none of them touching that field.

**A wider audit followed, and it came back clean.** Every package's span was compared against its
product's duration: **147 of 163 match exactly.** Of the 16 that do not, eleven are migration records
(imported 23–31 July with the old system's real dates — a member arriving mid-package is OR-9's
normal case, not a fault), one is a freeze that extended the end by exactly the seven days used, and
one is a package deliberately made passive with a new one opened in its place.

Two remain unexplained and both are recent hand-entered sales: **Ebru Yıldız and Sezen Sarı, +7 days
each.** Possibly goodwill; the same seven days twice is worth a look rather than an assumption.

Two things to know before running this audit again. The convention is `validUntil = validFrom +
durationDays` — counting both ends makes every one of the 163 look wrong, which is how the first run
came back with 163 false positives. And **"Pasife Al" pulls `validUntil` back to today**, so a
deliberately-ended package will always read as short. Neither is a defect.

**Two smaller faults, same morning.** The five money dialogs reported "Kaydedilemedi." for a thrown
error, hiding the stale-tab cause the desk could actually act on (the helper existed and was used
elsewhere in the same file). And the package-edit dialog holds a collection sub-form with its own
button: typing an amount there and pressing the dialog's own **Kaydet** saves the amendment and
silently discards the payment — which is what happened, twice.

---

### 2026-08-18 — the Fitness campaign, and a second price the model could not express

**The advert went live before the software could describe it.** The poster prices the three fitness
packages twice — 8.500 / 12.750 / 19.500 in cash, 9.500 / 14.000 / 22.000 on the card — and the gaps
are ₺1.000, ₺1.250 and ₺2.500. As a percentage they are 11,8 / 9,8 / 12,8. The KK farkı mechanism
carries **one rule per category**, either a percent or a fixed amount, so it can express neither.

So a product may now carry its own cash price. `product.cashPriceInKurus` is null by default and the
old behaviour is exactly the null case; when it is set, `priceInKurus` is the **card** price and the
new field is the cash one. `productPrices(product, cfg)` in `packages/core/src/shared/pricing.ts` is
the only function that knows which arrangement applies, and it returns `{ cashKurus, cardExtraKurus,
cardKurus }` with `cash + extra = card` in both — asserted in `pricing.test.ts`. Every surface was
moved onto it in the same commit: the desk sale form, the mobile app's buy screen, `/api/public/
products` (which now sends `cashKurus` too), the marketing site, and the WhatsApp assistant.

**The trap this avoided.** The desk sale form pre-filled `product.priceInKurus`. The card prices had
already been written to production the day before, so on the morning the campaign started every cash
sale of a fitness package would have been recorded at the card price — ₺1.000 too much on the
smallest one, and nobody would have noticed until a member argued about it. The form now pre-fills
the cash figure and adds the difference back for a non-cash method. A reception override still takes
the category rule, not the campaign gap: a hand-typed number is a negotiated cash amount, not a new
campaign.

**The assistant sells now, and what it says is data.** Ayarlar › AI Ayarları grew a **Güncel
kampanya** box: free text, owner-editable, injected into the cached half of the system prompt. It
carries no prices — the assistant already reads the live catalogue, and a number repeated there would
go stale the day the owner edits the first. It carries the *instructions*: lead with 12 Aylık, name
the peşin fiyatına 3 taksit (the studio absorbs that vade farkı; 3 and 6 Aylık go to six instalments
with the payment institution's), say capacity is limited **once** without pressure, and offer remote
registration. The prompt gained a step 3.5 — give the price, then ask for the decision — and the live
facts gained a two-price paragraph and a remote-registration line that only appears while a payment
provider is actually active and links are enabled. The assistant offers the link and hands over; it
cannot mint one, and it is told not to promise and leave someone waiting.

**Also written to production:** cash prices on the three products, and the campaign note
(`tools/migration/campaign-2026-08-cash-prices.ts`, dry-run first). The card prices and the
instalment cap 3 → 6 had gone in the day before. Rule recorded as OR-38; OR-31's "one price" still
holds for pilates, hybrid and PT.

**All three deployed the same afternoon** — the owner chose to ship rather than wait for the night
(OR-24), because reception could otherwise have taken a cash sale at the card price. The marketing
site went first, then the WhatsApp function, then the panel; reception was told to reload.

**The 12-month interest-free instalments are configured in the PAYTR merchant panel and confirmed
live by the owner (2026-08-18).** That setting is outside this repository and nothing here can check
it — see OR-38 for why that matters when the campaign ends.

### 2026-08-18 (akşam) — the contract set, and a build that had been failing silently

**TAMI would not advance the merchant application** until the site carried four things: a domestic
address with a telephone, a privacy policy, cancellation terms and a distance-sales contract. Those
were the day's critical path. What they require underneath turned out to be larger, and most of it
was built: `/iletisim`, `/kvkk`, `/iptal-iade`, `/mesafeli-satis`, `/on-bilgilendirme`,
`/acik-riza-saglik`, all public, all on one shell, all linked from every page of the marketing site's
footer along with the seller's identity. `/gizlilik` stopped carrying a personal Gmail address as the
data controller's contact.

**The contract is generated for the package.** `?s=&p=` reads the same public catalogue action the
sales page and the marketing site read, so the figure printed in the Mesafeli Satış Sözleşmesi is the
figure PayTR will charge. Verified live against two products before the reply went to TAMI.

**Checkout now refuses without consent, server-side.** Three mandatory boxes (KVKK · ÖBF+MSS · the
14-day early-start acknowledgement), none pre-ticked, each link opening in a new tab so reading a
contract does not empty the form. Marketing consent is separate, optional, labelled *İsteğe bağlı*,
and flips `notificationPrefs.campaign` — the flag the notification domain actually consults.

**Consents name their version.** `LEGAL_DOCS[…].version` in `apps/web/src/lib/legal.ts`, stamped onto
the payment intent at acceptance and copied to the member as `legalConsents` at fulfilment. The audit
that preceded this found the existing `kvkkConsentAt` died on the intent and was unqueryable from the
member it belonged to. **Bumping a version is a legal act** — change the text and the version in one
commit, and never edit a version's text after somebody has accepted it.

**Every claim was checked against the code before it was written down.** There is no TC kimlik field,
no address field and no accounting integration, so the KVKK notice claims none of them; the
cancellation window is stated as the 6 hours the software enforces, not the 12/6 split the brief
asked for, which would need a domain change (owner chose the text match — OR-38's neighbour).

**The build had been failing since 11:25 UTC and nobody knew.** `SEGMENT_LABEL`/`SEGMENT_KEYS` were
exported from a `'use server'` file, which may export async functions and nothing else. `pnpm check`
does not run `next build` (OR-15), so the gate stayed green while App Hosting rejected every push —
including the notification-segment fix those constants had been added for. Moved to
`apps/web/src/lib/segments.ts`. **Run `pnpm --filter web build` before pushing anything that touches a
`'use server'` file**; it is the only thing that catches this class.

**The app announcement went out**: 124 members, WhatsApp + in-app, 248 delivery attempts, zero errors
(`cor_01M0AK8EP7FQ2N3BQEZVCT6AK7`). The earlier failures were the broken build plus a stale tab —
"Kaydedilemedi" is what a dead Server Action id looks like from the UI, and the logs said so
outright.

**Not built, and each one is a real gap rather than a nicety:**

1. **No purchase e-mail with the details.** `package_created` and `payment_received` fire, but the
   template carries no amount, date, duration or contract copy — §19 of the brief.
2. **The contract TEXT is not snapshotted**, only its version. Proof holds exactly as long as nobody
   edits a version in place.
3. **Health data is still collected with no consent gate.** `/acik-riza-saglik` exists and
   `gizlilik` has always promised açık rıza, but `server/actions/training.ts` checks role only. This
   is the one gap where the published policy and the code disagree.
4. **İYS** — no integration, no entegrasyon noktası yet.
5. **Reception's own sales take none of these consents** — only the online checkout does.
6. **Kamera bilgilendirme levhası** at the physical entrance — the owner's task, not code.

### 2026-08-19 — TAMI: everything works except the one thing TAMI has to turn on

The merchant account was approved this morning. By the end of the day both providers are wired, the
owner picks one in Ayarlar, and every payment path reads that choice. TAMI is **not** live: its
hosted payment page is not provisioned for this merchant, which is a switch on their side.

**What was built.** Three secrets into Secret Manager (`TAMI_SECRET_KEY`, `TAMI_JWK_K`,
`TAMI_JWK_KID`); the settings action stopped forcing `provider: 'paytr'`; five intent-creation sites
stopped hard-coding it too; and `/api/payments/tami/return` was written, because TAMI has no
callback. It redirects the buyer's browser back and tells us nothing — so the return endpoint grants
nothing on arrival and instead asks TAMI, over a JWK-signed query, whether the order was paid.
Everything after the verdict is the same `completePaidIntent` PayTR completes through.

**Where it stands.** `POST /hosted/create-one-time-hosted-token` answers **200 with a valid
oneTimeToken** in production. Opening `portal.tami.com.tr/hostedPaymentPage?token=…` renders
**"Sayfa Bulunamadı"**. The POS Yönetimi screen offers only an **API** terminal — "Ortak Ödeme
Sayfası" is not in the list. So the API mints a token and nothing is provisioned to display it.
Mailed to Aybars Bey with the evidence, plus two standing questions: a sample SUCCESSFUL
`/payment/query` response (the field names are still unobserved, so `confirm()` refuses rather than
guesses), and how interest-free instalments are defined on their side.

**Test mode cannot be used at all.** Production credentials against `sandbox-paymentapi.tami.com.tr`
answer `errorCode 4003`. The merchant panel issues production keys only; sandbox needs its own. So
TAMI testing happens in production, with small amounts.

**Provider is back on PAYTR** and verified end to end afterwards — a real ₺10 link payment: intent
`paid`, collection `pcol_01M0D672…` written `unreconciled`. That test existed because five payment
code paths were edited today and compiling is not the same as working. TAMI's merchant/terminal
numbers survive in settings, so switching back is one dropdown.

### The four silences that cost the afternoon

None of the day's real delays were the integration. They were places where something failed and
**nothing said so** — worth reading as a group, because the pattern repeats.

1. **`<Toaster />` is mounted only in the (staff) layout.** `/pay` and `/uyelik` live outside it, so
   every `toast.error` on the two CUSTOMER-facing payment pages had been called and rendered nowhere
   for as long as those pages existed. A buyer whose checkout was refused saw a page that did
   nothing. Fixed; it is what finally showed the real error.
2. **A refused checkout logged nothing server-side**, and the TAMI adapter reduced the answer to
   `tami_http_400`, discarding a body that said `errorCode 4003`. Both now carry the provider's own
   words.
3. **`settings.successUrl` pointed at `/payments/return`, a page that has never existed.** Every
   member who paid for a package by card was redirected there and got a 307 to the STAFF LOGIN.
   Live on PayTR the whole time; surfaced only because TAMI reuses the same field. Cleared — the
   code already falls back to `/portal`.
4. **The way in was a button labelled "PAYTR Bağlantısı"**, so the owner could not find the TAMI
   settings: the door named one of the two things behind it.

**And one I caused.** Three "it still does nothing" reports were stale Server Action ids — because I
kept deploying while he was testing. Each reload was invalidated by my next rollout. Freeze
deployments during a live test; the fix for the general case is item 1 of the list below.

### ⚠️ App Hosting: a failed rollout stops auto-deploying pushes

Two pushes after the first failed rollout produced **no build at all**, and the most-recent-build
query kept returning the old failure — so it looked like the same error repeating. It was not:
nothing was running. `firebase apphosting:rollouts:create studio-yonetim --git-branch main` starts
one explicitly.

The first failure itself was `fah/misconfigured-secret`: a new secret needs the App Hosting backend
granted access **before** the rollout, which is a separate step from creating it
(`firebase apphosting:secrets:grantaccess <NAME> --backend studio-yonetim`).

**So OR-17 needs a step in front of it.** "Did it deploy?" is answered by the traffic split — but
before that, "did a build even start?" is answered by a NEW build appearing. Checking the latest
build's status alone will happily report a stale failure forever.

### Sırada (TAMI)

1. Aybars Bey'in cevabı — Ortak Ödeme Sayfası tanımı
2. Cevap gelince: Ayarlar → sağlayıcı TAMI → küçük tutarlı gerçek ödeme
3. İlk başarılı ödemede `/payment/query` yanıtını logdan oku ve `tami-provider.ts`'teki alan
   adlarını kesinleştir — şu an tahmin edilen kısım orası, ve "emin değilsem ödenmemiş say" diyor
4. "Bağlantıyı Test Et" kaydedilmemiş değişiklik varken uyarsın (bugün kafa karıştırdı)

### 2026-08-26 — Turnike: ekran, QR ve geçiş çalışıyor; röle 5 volt bekliyor

Firmware `apps/turnstile/` (PlatformIO, pnpm workspace'inin dışında — `pnpm check` oraya bakmaz).
Derleme/yükleme: `~/Library/Python/3.9/bin/pio run -t upload --upload-port /dev/cu.usbmodem…`

**ÇALIŞAN, uçtan uca doğrulanmış:** ekran (ILI9341, 2 MHz) · WiFi · sunucudan kod alma · ekranda QR ·
telefonla okutma · sunucunun geçişi kaydetmesi · cihazın geçişi görüp **"Hoş geldin YUNUS"** yazması.

**Kalan tek şey: röleye gerçek 5 volt.** Polarite **aktif-LOW** olarak kanıtlandı (pini toprağa
çekince `DS1` yanıyor). Bobin 3.3 V'ta çekmiyor — LED yanıyor, kontak kapanmıyor.

⚠️ **Kartın `5Vin` pini bir GİRİŞ, çıkış değil.** Oradan gerilim alınmıyor (röle bağlanınca `DS1`
hiç yanmadı; 3V3'e alınınca yandı). Yani ESP32'nin pininden röle beslenemez. Çözüm: adaptör 5 V'u
**klemensle ikiye ayrılıp** hem `5Vin`e hem röle `Vcc`sine gidecek. Owner **USB dişi klemens**
sipariş edecek.

**DONANIM — acı çekerek öğrenilenler:**
- Kart **YD-ESP32-S3** (klon), **pin şeritleri lehimsiz geliyordu.** Bir akşamın tamamı buna gitti:
  temas tesadüfe kalmış, elle bastırınca değişen bir arıza. Lehimletildi, sonra ilk denemede çalıştı.
- Ekran **LockerBox 3.2" ILI9341, 3.3 V** (regülatörü yok, 5 V yakar). `J1` açık olduğu için arka
  ışığı `LED` pini sürüyor — **GPIO'ya bağlanmalı**, 3V3'e değil.
- `ARDUINO_USB_CDC_ON_BOOT=0` olmalı: 1 yapılırsa `Serial` kartın DİĞER USB portuna gider ve
  UART'tan bakan hiçbir şey göremez.
- **Pin haritası:** SCK 12 · MOSI 11 · DC 13 · RST 8 · CS 10 · LED(arka ışık) 18 · röle IN1/IN2 5/4
  (IN1 geçici olarak 18'e alınmıştı, geri konacak).

**SUNUCU — bugün iki şey değişti:**
1. **Çift okuma koruması turnikede hiç çalışmıyormuş** (`a5da017`). Kural "yön açıkça istenmediyse
   45 sn içinde ikinciyi reddet" diyor; turnike her geçişte yön gönderdiği için muafiyeti her
   seferinde alıyordu — oysa turnikenin yönü istek değil, ÇIKARIM. Ekran 8 sn'de bir yeni kod
   ürettiği için kamerayı açık tutan üye giriyor ve hemen çıkıyordu. Owner on dakikada buldu.
   Süre **45 sn'de bırakıldı** (owner kararı).
2. **Cihaz artık tarafını beyan ediyor** (`9c71d4b`, `TurnstileDevice.side`). Yön sırası: kolun
   raporu → ekranın tarafı → mevcut durum. Eskiden ortadaki yoktu ve çıkışta okutmayı zorunlu
   kılmanın anlamı kayboluyordu: sistemin "içeride" sandığı üye giriş ekranını okutunca **çıkış**
   kaydediliyordu.

**Cihaz:** `dev_8f0a11df8e7e81885000`, adı `polis`, taraf `in`, şube `mutlukent`. Sırrı
`apps/turnstile/src/secrets.h` içinde — **git'in görmediği dosya**, kopyası yok.

**Panelde cihaz ekleme ekranı YOK.** İlk cihaz elle oluşturuldu; ikinci ekran için ikincisi de
gerekecek. `listTurnstilesAction` var ama onu kullanan bir ekran yok.

**Sırada:** klemens gelince röle (Aşama 3 kapanır) → ikinci ekran + ikinci cihaz (Aşama 4) →
turnikeye montaj (Aşama 5: `F01=5 F02=0 F03=0 F04=0`, ve `COM`u `OP-R`ye değdirip hangi yönün
açıldığının **denenmesi** — şemadaki oklar çelişkili).

---

### 2026-08-24/25 — TAMI canlıya hazır, ödeme başına sağlayıcı, ve mobil 1.7.0

Uzun bir gün; sırayla ne olduğu ve **hangi hatanın nasıl bulunduğu**.

#### TAMI — ortak ödeme sayfası açıldı, ve dört tuzak çıktı

Aylardır beklenen ürün tanımlandı. Kod zaten dokümana göre yazılmıştı; asıl iş **gerçek parayla
doğrulamak** oldu, ve tahminle canlıya çıksaydık dördü de sessizce yanlış çalışacaktı.

**Doğrulananlar:** prod token üretimi (HTTP 200) · gerçek **₺1 ödeme** (Garanti, Mastercard, 3D) ·
sorgu · **gerçek iade**. Komisyon %2,85, valör 1 gün. JWK zaten yerindeydi — cevabın kendi
`securityHash`'i bizim `kid`'imizle imzalı geldi, doğruluğunun kanıtı bu.

1. **Alan adları uydurmaymış.** Adaptör `transactionStatus`/`status` arıyordu; TAMI
   **`paymentStatus`** ve **`orderStatus`** gönderiyor. Alan bulunamayınca kod "ödendi" varsayıyordu
   — yani **tesadüfen doğru** çalışıyordu. Testler de aynı uydurma alanı doğruluyordu: kod ve testler
   birbiriyle anlaşıyor, ikisi de TAMI ile anlaşmıyordu. Artık **beyaz liste**.
2. **İade edilmiş ödeme hâlâ "SUCCESS" diyor.** ₺1'i geri alıp tekrar sorunca:
   `orderStatus AUTH → REVERSE`, ama **`paymentStatus` SUCCESS kaldı** ve `amount` 0 oldu. Yani
   `paymentStatus` "ödeme başarılı OLMUŞTU" demek, "para hâlâ burada" değil. Beyaz liste olmasaydı
   parasını geri almış birine paket verirdik. Tutar koruması ikinci kez yakalıyor.
3. **Sabit `correlationId`.** TAMI tekrarı `4001` ile reddediyor, ve `confirm` **tasarım gereği**
   birden fazla çalışıyor (üye sayfayı yeniler, mutabakat tekrar sorar). Gerçek bir ödemenin ikinci
   sorgusu "ödenmemiş" diyordu. Canlıda birebir yaşandı.
4. **Tutar kontrolü yoktu.** Tutar token üretilirken sunucuda sabitlenir ve sayfa değiştiremez —
   dolayısıyla TAMI farklı bir tutar bildirirse bu "az ödedi" değil, **sipariş çakışması, tekrar
   sorgu ya da hata** demektir. Üçünde de paket verilmez. Karar saf fonksiyona çıkarıldı, 7 testi var.

#### Sağlayıcı, ödemenin özelliği oldu — ve iki hata daha buradan çıktı

Owner: *"6 taksit isteyene PayTR'den link veririz."* Bunun çalışması için sağlayıcının stüdyo ayarı
değil **ödemenin kendi kaydı** olması gerekiyordu. Değiştirirken:

- **PayTR webhook'u ayarlı sağlayıcıyla imza doğruluyordu.** TAMI'ye geçtiğimiz an PayTR'den gelen
  her bildirim TAMI'nin doğrulayıcısına düşecekti — o da her zaman `false`. **Para gelir, paket
  verilmez**, ve log'a ikna edici bir "bad hash" yazardı. Canlıya geçmeden bulundu.
- **İade, paranın çıktığı sağlayıcıya değil o anki ayarlıya gidiyordu.**

Resepsiyon artık "Linkle Ödeme"de sağlayıcı seçebiliyor. Ayarla oynamak gerekmiyor ve gerekmemeli.

#### Fiyat ve komisyon ekonomisi ([[OR-44]], [[OR-45]])

Pilates kampanya fiyatları girildi (8 Ders 4.200/5.000, 16 Ders 7.800/8.600) ve **asistanın bir
aydır sessizce yanlış olan kuralı** bulundu: `ai.policies` "fiyatlarımız TEKTİR, iki rakam söyleme"
diyordu. Temmuz'daki fitness kampanyası nakit fiyat kazandığında yanlış olmuştu ve **kimse fark
etmedi** — çünkü asistan doğru rakamları söylemeye devam etti (canlı veri kuralı eziyor). "Nakit daha
ucuz mu?" diye SORAN ilk kişide patlayacaktı.

Taksit tartışması iki kez döndü ve iki kez de **rakam kararı verdi**: 3 taksit sınırı TAMI tarafında
tanımlandı; vade farkı çarpanı reddedildi. İkinci turda owner "biz 4.200 + KDV olarak yorumluyoruz"
deyince **kendi tablomu düzelttim** — KDV kart fiyatının %16,67'si, komisyon %2,85-7,95, yani
**komisyon küçük ortak**. Kart satışı nakdin %83-90'ını getiriyor; eşik %80 olarak yazıldı.

#### Mobil 1.7.0 — beş iş, ve iki aylık bir sessizlik

Liste kapandı: rezervasyon onayı (+ Fit Paket maliyeti), `5/8` doluluk, Android push, push hatasının
bildirilmesi. Ayrıntısı aşağıdaki 1.7.0 bölümünde. **En önemlisi:** Firebase projesinde **Android
uygulaması hiç yokmuş** — Android üyelerin iki aydır token bile alamamasının sebebi buydu, ve boş
`catch` yüzünden hiçbir yer bunu söyleyemiyordu.

#### Panelde iki küçük ama pahalı hata

- **Tahsilat tutarı sessizce siliniyordu.** Resepsiyon 10 yazıp sonra yöntemi "Linkle Ödeme" yapınca
  alan paket tutarına geri dönüyordu — ve açılan sağlayıcı listesi alanın üstünü kapattığı için
  görünmüyordu. Link ₺2.500'e çıktı. Varsayılanı güncellemek doğruydu, **insanın yazdığı rakamı
  atmak** değil.
- **Paketler sekmesi "yavaş" değildi, boştu.** Ölçüldü: üyenin verisi 3 paket/2 satış, sunucu 230 ms.
  Radix sekme içeriğini söküyor, `load()` da listeyi önce boşaltıyordu. Hızlandırılacak sorgu yoktu;
  **gösterilmeyecek boş ekran** vardı.

#### Ve bir faz eklendi

**Faz 3 · Kadın Sağlığı Modülü** ([[ROADMAP]]) — owner'ın "uygulamayı sadece bize abone oldukları
için indirmesinler" sorusunun araştırılmış cevabı. Strateji B2C'ye çıkmak DEĞİL. Sıra: doğum sonrası
→ döngü modu → ölçüm zaman tüneli. Reddedilenler (fal, kalori fotoğrafı) gerekçeleriyle yazılı.

---

### 2026-08-22 (gece) — Fit Paket iki gündür ölüymüş: `buildSession` alanları düşürüyordu

Owner dersi kabul koşuluyla oluşturdu, ekran görüntüsünde kutu işaretliydi, "Seans oluşturuldu"
dedi. Üretimde bakıldığında seans belgesinde **ne `admission` ne `contentLabel`** vardı. Olay
`admission: {categories:['pilates_group']}` yani `defaultAdmission()` yazmıştı — yani veri
alan adama hiç ulaşmamıştı.

**Sebep:** `buildSession` (application/session.ts) her iki alanı da **parametre olarak alıyor ama
döndürdüğü nesneye koymuyordu.** Tip kontrolü geçiyor (ikisi de opsiyonel), 1069 test geçiyor, ve
özellik uçtan uca hiç çalışmıyor.

**İkinci hata, ilkinin arkasında saklıydı:** `infrastructure/mappers.ts` `admission`ı ne yazıyor ne
okuyordu (`contentLabel` vardı, `admission` unutulmuş). İlki düzeltilseydi bile belge yine boş
kalırdı — ve rezervasyon kuralı da üye ajandası da **belgeyi** okuyor.

Yani 20 Ağustos'tan beri yapılan işin tamamı — kategori duvarının genişletilmesi, ders türü
duvarının beyanla aşılması, ajandanın düzeltilmesi — doğruydu ve **hiçbiri devreye giremiyordu.**

**Neden hiçbir test yakalamadı:** her test bir katman sınırında duruyordu. Karar fonksiyonu
`admission`ı ZATEN olan bir seansla test edilmişti; action'ın ne ilettiği test edilmişti. Kimse
"kullanım senaryosuna admission ver, KAYDEDİLEN seansta var mı" diye sormamıştı. Artık soruyor:
`application/session.test.ts` (5 test; düzeltme geri alınınca 3'ü düşüyor — doğrulandı).

**Ders:** bir alanı uçtan uca eklerken kontrol edilecek yer sadece karar fonksiyonu değil, **veriyi
taşıyan her ara kat**: `buildSession` gibi elle yazılmış "nesne kur" fonksiyonları ve mapper'lar,
alanı sessizce düşürür. Tipler bunu yakalamaz çünkü alan opsiyoneldir. Testin katman sınırında değil,
**kullanım senaryosunun ucunda** durması gerekir.

**Bu deploy'dan sonra owner iki seansı yeniden oluşturmalı** (26 ve 28 Ağustos, ikisinin de
rezervasyonu yok) — mevcutları düzeltmek belge ile olayı çelişkiye düşürürdü.

---

### 2026-08-22 — Pilates kampanya fiyatı, ve asistanın kendi kuralıyla çelişmesi

**Yeni fiyatlar** (owner): Reformer Pilates 8 Ders → nakit 4.200 / kart 5.000 · 16 Ders → nakit
7.800 / kart 8.600 (kart fiyatı da 8.500'den yükseldi). `tools/migration/pilates-8-cash-price-2026-08.ts`.
Fiyat yalnızca ürün belgesine yazıldı; asistan katalogdan okuyor, ikinci bir yere yazmak iki doğru
üretirdi.

**Ama asıl bulunan şey ayrı:** `settings/ai.policies` içinde şu vardı —

> "ÖDEME/FİYAT — TEK FİYAT (EN ÖNEMLİ KURAL): Fiyatlarımız TEKTİR… Nakde özel indirimli bir liste
> YOKTUR… 'nakit şu, kartla bu' ŞEKLİNDE İKİ RAKAM SÖYLEME"

Bu kural yazıldığında doğruydu. Temmuz'daki fitness kampanyası üç pakete ayrı nakit fiyatı verdiğinde
**yanlış oldu ve kimse fark etmedi** — çünkü asistan doğru rakamları söylemeye devam etti: CANLI VERİ
bloğu iki fiyatı da yazıyor ve model veriyi kuralın üstüne koyuyor.

Yani hata bir aydır oradaydı ve **görünmüyordu.** Görünürdü: "nakit daha ucuz mu?" diye SORAN birine
kural devreye girer, asistan "fiyatımız tek hanımefendi" der — müşteri az önce iki fiyat almışken.

Üç yerde geçiyordu (`policies`, `examples`, `basics`), üçü de düzeltildi
(`tools/migration/ai-two-prices-2026-08.ts`). Yeni kural **rakam taşımıyor**: "listede kaç rakam
varsa o kadarını söyle". Katalog değişince asistan kendiliğinden doğru kalır.

**Ders:** asistanın prompt'una yazılan her iş kuralı, katalog verisinin ikizidir. Veri değişince
kural sessizce yalancı olur ve bunu hiçbir test yakalamaz. Fiyat/paket kuralı yazarken **rakam ya da
paket adı değil, veriyi nasıl okuyacağını** yaz.

**Son 1 haftada pilates fiyatı soran 4 kişi** vardı. Toplu gönderim yapılmadı — 24 saat penceresi
açık olan tek kişiye (tuğba bilici, sıcak lead) elle düzeltme mesajı gönderildi, sohbet geçmişine
yazıldı ve sohbet asistana geri verildi. Biri zaten stüdyoya davetliydi (resepsiyon yüz yüze
söyleyecek), ikisi fiyat noktasına gelmemişti. **"Kampanya başladı" denmedi, "eksik bilgi verdim"
dendi** — aynı rakam, ama biri reklam (İYS izni gerekir), diğeri müşterinin kendi sorusunun devamı.

**Uygun WhatsApp şablonu yok:** panelde yalnızca `balance_reminder` ve `portal_invite` tanımlı, ikisi
de fiyat bilgilendirmesine uzak. Fiyat duyurusu Meta'da MARKETING kategorisine girer (onay + izin +
İYS) — üç kişi için kurulmadı.

---

### 2026-08-22 — Turnike donanımı kesinleşti, parçalar sipariş edildi

Kararlar verildi, sipariş kilitlendi. Parçalar **24-25 Ağustos**'ta geliyor; firmware ondan sonra.

**Çift yönlü, çıkışta okutma ZORUNLU (owner kararı).** Telefonunu unutan üye içeride kalır ve gidip
alır — owner'a bunun bedeli söylendi, kararı o verdi. Karşılığında doluluk kesin.

**Sunucu tarafında yeni iş yok** — domain zaten bunun için yazılmış: `member.checked_out`,
`member.auto_checked_out` (okutmadan çıkanı gece süpürgesi temizler), `turnstile.opened_manually`
(resepsiyon elle açarsa zorunlu gerekçeyle olay yazılır).

**İki ekran = iki cihaz.** QR cihaza bağlı (`code.deviceId !== device.id → qr_invalid`), yani her
ekranın kendi kimliği, kendi sırrı, kendi QR'ı olacak. Bunun yan faydası: yön **okutulan ekrandan**
kesin gelir, `presence`'a bakıp çıkarmaya gerek kalmaz.

**Tek ESP32-S3, iki ekran.** İki kart önerilmişti, owner sorguladı, haklıydı: ekranlar turnike
gövdesinde 50 cm'den yakın olacak, o mesafede SPI sorun çıkarmaz. Ekranlar MOSI/SCK/DC/RST'yi
paylaşır, ayrı olan sadece **CS**. ~10 pin, S3'te bolca var.

**Parça listesi (sipariş verildi):** ESP32-S3 (elde) · 3.2" ILI9341 SPI ekran ×2 (dokunmatiksiz) ·
2 kanallı 5V röle kartı · buzzer · 5V 2A adaptör + USB-C · dişi-dişi dupont kablo 20cm + 30cm.
Breadboard'dan vazgeçildi (titreşimde gevşer, turnike gövdesine monte edilmez).

**Besleme:** adaptör → USB-C → ESP32-S3, röle VCC'si ESP32'nin **5V pininden** (o pin doğrudan
USB girişine bağlı, 3.3V regülatöre uğramıyor; iki bobin ~140 mA). Kart röle çektiğinde resetlenirse
besleme ayrılır — masada görülür. Kurulumda turnikenin 12V'undan **buck çevirici** ile beslenecek,
ayrı priz gerekmesin diye.

**12V kuru kontak sorun değil:** röle kartındaki "5V" bobin gerilimi, anahtarladığı devrenin değil.
Kontak değeri 10A@30VDC. **NO kullanılacak** (enerji giderse kontak açık kalır), ve turnikenin GND'si
ESP32'ye **bağlanmayacak** — kontak tarafının yalıtımını bozan tek şey odur.

**Owner'ın teknisyene söyleyecekleri** (yazılımla ilgisi yok, güvenlik):
- Enerji kesilince kollar **serbest kalsın** (fail-safe / anti-panik)
- **Yangın alarmı kontağı** turnikeye bağlansın

**Model: Perkotek S310** (S150 değil). Teknik doküman `~/Downloads/perkotekTurnike.pdf`, ve gereken
her şeyi veriyor:

**Menü ayarları (owner yapacak):** `F01 = 5` (açık kalma süresi — turnike KENDİ süresini sayar, yani
firmware'in 300 ms tetik vermesi yeterli, darbe süresi bizim derdimiz değil) · `F02 = 0` (her iki
yöne kilitli — çıkışta da okutma zorunlu, owner'ın kararı) · `F03 = 0` (bel turnikesi) ·
**`F04 = 0`** (hafıza modu 1 olursa röle iki kez tetiklediğinde iki kişi geçer ve doluluk sessizce
bozulur — bu en sinsi ayar).

**Röle girişi üç terminal: `OP-R` · `COM` · `OP-L`** — her yön için ayrı kuru kontak. 2 kanallı röle
kartı doğru seçimdi: kanal 1 → COM+OP-R, kanal 2 → COM+OP-L.

⚠️ **Şemada çelişki var:** karttaki butonlarda `OP-R = GİRİŞ`, `OP-L = ÇIKIŞ` yazıyor ama terminal
okları çaprazlanmış çizilmiş. **Tahmin edilmeyecek** — kurulumda COM bir kabloyla OP-R'ye değdirilip
hangi yönün açıldığına bakılacak. Yanlış bağlanırsa girişte okutan üye çıkış kolunu açar, kimse fark
etmez, doluluk ters döner.

**Yangın güvenliği donanımda çözülmüş:** "düşen kollu mekanizma, acil durumda kol düşerek serbest
geçiş". Enerji kesilince kollar düşüyor — ayrıca bir fail-safe ayarı aranmayacak.

**Besleme planı değişti:** turnike 220V (100-240V, 30W), 12V değil. Ama anakartta okuyucu beslemek
için konmuş bir **`GND`+`12V` çıkışı** var. Buck çevirici fikri geçerli ama önce **Perkotek'e
sorulacak: o çıkış kaç mA veriyor?** Bize ~250 mA lazım.

**Montaj:** gövde 480 mm; ESP32 **ortaya** konacak, böylece her ekrana ~24 cm kalır ve sipariş edilen
30 cm dupont yeter. Bir uca konursa diğer ekrana 50+ cm gerekir — hem kablo yetmez hem SPI zorlanır.

**Firmware sırasında sorulacak küçük ekleme:** `TurnstileDevice`'a **hangi taraf** olduğu alanı
(`giriş`/`çıkış`). Olay şemasına dokunmuyor, durum belgesine eklenen alan. Onunla yön tahmin
edilmez, bilinir.

---

### 2026-08-21 — Fit Paket kimseye görünmüyordu: duvarın yanlışını değil, ikincisini bulmak

Işıl "fit paket derslerini üyeler göremiyor" dedi. 26 Ağustos 18:30'da bir ders vardı ve **hiç
kimsenin ajandasında çıkmıyordu** — ne pilates paketi olanın, ne fitness üyesinin.

Üç ayrı sebep vardı, ve ilk ikisi bulunduktan sonra bile ders hâlâ görünmüyordu:

1. **Kod hatası** — `portal-query.ts` üç yerde `s.category` ile karşılaştırıyordu, kabul listesiyle
   değil. Yani domain'in seve seve kabul edeceği dersi ajanda saklıyordu. Duvarı 20 Ağustos'ta
   genişletirken okuma tarafı unutulmuştu. `admitsOf()` ile tek yerden okunuyor artık.
2. **Seansta kabul koşulu yoktu** — "Başka bir paket türüne de aç" kutusu işaretlenmemişti,
   `admission: null`. Bu fitness tarafını kapatıyordu.
3. **Asıl sebep: ders türü duvarı (I-9.8).** "Fit Paket" **yeni bir ders türü**, ve
   `productSnapshot.serviceIds` satın alma anında donuyor. Üretimde sayıldı:

   ```
   AKTİF PİLATES PAKETLERİ
     Fit Paket dersini KAPSAYAN : 0
     KAPSAMAYAN                 : 50
   ```

   Yani ders, **onun için yapıldığı pilates üyelerine de** kapalıydı. Kategori duvarını geçiyor,
   ders türü duvarına takılıyorlardı. Üç paketi olan üye bile göremezdi — sorun paket sayısı değil,
   dün açılmış bir ders türünün dünden önce satılmış hiçbir pakette yazmaması.

**Owner kararı (OR-43): beyan, ders türü duvarını da aşar.** `admission` beyanı olan seansta
`serviceIds` listesi uygulanmaz. Gerekçe: `serviceIds` bir varsayılan (paket neye karşı satıldı),
`admission` stüdyonun o tek ders hakkındaki açık kararı. Açık karar varsayılanı geçer.

Reddedilen alternatif: elli üyenin dondurulmuş snapshot'ını toplu güncellemek. **D12'nin var oluş
sebebi tam olarak onu engellemek** — bir katalog düzenlemesi satılmış paketin haklarını geriye dönük
değiştirmesin diye. Bir görünürlük sorununu çözmek için onu delmek, sorunu borca çevirmek olurdu.

Maymuncuk olmadığı testlerle yazılı: beyan yalnızca **saydığı kategorileri** alır (listede olmayan
paket hâlâ `category_mismatch`), yalnızca **o seansı** genişletir (kredi yine kendi paketinden
düşer), ve **beyanı olmayan her ders eskisi gibi** yargılanır. Aynı gevşetme `decideReschedule`'da
da yapıldı, yoksa üye dersi alır ama saatini değiştiremezdi; haftalık kota taşımada yeniden
çalıştırılmaz çünkü yer zaten onun.

**Bilinen iki eksik** (owner'a söylendi, ayrıca karar verecek):
- `admission` yalnızca seans **oluşturulurken** verilebiliyor. Var olan dersi sonradan açmanın yolu
  yok; silip yeniden oluşturmak gerekiyor. 26 Ağustos seansında **0 rezervasyon** var, o yüzden
  bedeli sıfır — ama her seferinde böyle olmayacak.
- **Şablonlar kabul koşulunu taşımıyor.** Haftalık üretilen seanslar `admission` olmadan doğuyor,
  yani düzenli bir Fit Paket dersi her hafta elle açılmak zorunda.

---

### 2026-08-20 — dört iş, ve bir tanesi veriye bakmasak yanlış yapacaktık

**QR check-in herkeste bozuktu.** Üye kodunu gösteriyor, resepsiyon okutuyor, "QR kod geçersiz".
İmza hep geçerliydi — bu yüzden görmesi zordu: anlamsız bir iddianın üzerine atılmış kusursuz bir
HMAC. `homeBranchId`'si olmayan bir üyede mobil uygulama `ctx.branchId ?? 'main'` ile **var olmayan
bir şube uyduruyordu**; jeton `'main'` için imzalanıyor, resepsiyon `mutlukent` gönderiyor, eşitlik
kontrolü reddediyordu.

Asıl kusur şubeye **istemcinin** karar vermesiydi. `mintCheckInToken` artık hiç şube almıyor:
üyeninkini, yoksa stüdyonun tek şubesini kullanıyor, çözemezse reddediyor. **Sunucuda düzeltildi**,
yani telefonlarda yüklü olan her sürüm mağaza güncellemesi olmadan düzeldi. Uygulamadaki
`?? 'main'` satırı 1.7.0'da temizlenecek; artık hiçbir etkisi yok.

**Ders türü ve salon düzenlenebilir oldu.** Sunucu üçünü de baştan beri yapabiliyordu
(`updateService`, `publishServicePolicy`, `updateRoom`); eksik olan kapıydı. Kategori bilerek
kilitli kaldı ve diyalog artık sebebini yazıyor. İki sonucu ekranda söylüyoruz: iptal penceresi
**bundan sonraki** derslere işler (D14), ve salon kapasitesini düşürmek açılmış dersleri küçültmez.

**"Paketin doluyor" ikiye ayrıldı.** Owner "süresi bitmiş ama 2 dersi kalmış üyeye rezervasyon
yapamıyoruz" diye başladı; ben uzatma düğmesi yapmaya hazırdım. **Önce veriye baktık:** stüdyonun
tüm geçmişinde 29 kredili paket dolmuş, bunların **6'sında kredi kalmış**, ve o altısındaki
kredilerin yarısı yanmış. Altı vaka bir iş akışı değil, istisna — düğme yapmak alışkanlık yapmak
olurdu. Asıl sorun uzatmak değil, **zamanında görmemekti.**

`expiring_with_credits` artık kendi satırı: ders sayısını başa alıyor, yenileme değil **derse
çağırma** öneriyor, aynı gün sayısındaki düz "doluyor" satırının üstüne çıkıyor. Para zaten
alınmıştı; yanan şey üyeydi — 16 dersin 10'unu kullanamayan kimse yenilemiyor.

**Fit Paket'e ders içeriği eklendi.** "Fit Paket" bir kap: bir hafta CrossFit, bir hafta Pilates
Mat. Üye ders adını görüp rezervasyon yaptığı için, içerik olmadan bir kelime rezerve ediyordu.
`class_session.scheduled` **v4 → v5** + upcaster (v4'te kavram yoktu, `null` bunu söyler — tahmin
değil). İçerik üyenin gördüğü ada **sunum katmanında** ekleniyor (`Fit Paket · CrossFit`), seansın
`serviceName` alanına yazılmıyor: raporlar ders türüne göre grupluyor, oraya yazsak bir tür haftada
bir bölünürdü. `serviceName` seçildi çünkü **mobil uygulamanın zaten bastığı tek alan o** — yüklü
her sürüm mağaza güncellemesi olmadan görüyor.

**İki günde iki olay sürümü (v4, v5) çirkin ama ikisi de dürüst.** Alternatif, seansın durumunda
olup olayında olmayan bir alan bırakmaktı; o, günlüğün var olma sebebini deler.

## 🌐 Tanıtım sitesi — biriken işler

`~/pilates-site` ayrı bir repo; ayrıntılı notlar orada `TODO.md` içinde. Buradaki liste sadece
"unutulmasın" içindir.

| # | İş | Not |
|---|---|---|
| 1 | **Google yorum sayısını siteye koy** — 2026-08-18 itibarıyla **124 yorum** | Sitede şu an hiçbir yerde geçmiyor. ⚠️ `aggregateRating` JSON-LD'si **eklenmeyecek**: Google kendi sitesinde kendi puanını işaretlemeyi (self-serving review) yasaklıyor ve bu manuel işlem sebebi. Görünür metin + Google profiline link doğrusu. |

### 2026-08-20 — Fit Paket: bir ders, iki üye grubu, farklı şartlar

Stüdyo, hem fitness hem pilates üyelerinin katılabildiği tek bir ders istedi: fitness üyeliği
**haftada bir kez ücretsiz**, pilates paketi **1 kredi**. Bu, sistemin en korunaklı kuralına —
kategori duvarı, I-9.7 — dokunuyordu, o yüzden owner onayıyla yapıldı.

**Sandığımızdan küçük çıktı, çünkü ücretlendirme farkı zaten modelde vardı.** Kredili paket
rezervasyonda kredi tutar, süreli üyelik hiçbir şey tutmaz; `selectEntitlement` de krediyi süreliye
tercih ediyor. Yani hibrit üyenin pilates kredisini ödemesi (owner'ın kararı) **sıfır kod** ile
karşılandı. Ayrı bir "ücret" kavramı yazılmadı.

**Duvar kalkmadı, yer değiştirdi.** Eskiden `paket.kategori === seans.kategori` idi; artık seans
`admission.categories` ile kimi kabul ettiğini söylüyor ve hiçbir şey söylemeyen seans kendi
kategorisini kabul ediyor. Mevcut her ders bire bir aynı davranıyor.

**Tek gerçek yeni kural haftalık hak.** Onsuz sınırsız bir üyelik, başkalarının kredi ödediği
dersten sınırsız yer alırdı. Hafta stüdyo saatiyle **pazartesi–pazar**; zamanında iptal hakkı geri
verir (sayıma girmez), gelmemek yakar (girer) — kredinin davranışıyla aynı, aynı gerekçeyle.

**Olay şeması:** `class_session.scheduled` **v3 → v4** + upcaster. Bu upcast "iyi" cinsten: bir v3
seansı **kendi kategorisini kabul ediyordu**, bu bir tahmin değil o sürümün anlamı — v2→v3'teki
iptal penceresinin aksine (o `null` kalır, çünkü bilinemez).

**Denormalize alan:** `reservations.sessionServiceId`. Doc 3 §6 defterine yeniden kurma yoluyla
birlikte yazıldı. Eski satırlarda yok ve geri doldurulmuyor; kotayı yalnızca kota beyan eden
seanslar tetikliyor ve öyle bir seans bu alandan önce yoktu.

**İki şey beni yakaladı, ikisi de mevcut testler sayesinde:**

1. `decideBooking` kategori duvarının **ikinci bir kopyasını** taşıyor — `isEligibleForService`ten
   bağımsız, ve asıl karar veren o. Yalnızca birini genişletseydim panel bir rezervasyonu teklif
   eder, domain reddederdi. Dosyanın kendi yorumu bu riski zaten yazmış.
2. `sessionServiceId`'yi rezervasyona ekleyeceğime **hata nesnesine** eklemişim (aynı satır iki
   yerde geçiyor, ilk eşleşme hataydı). İki eski test yakaladı.

**Yapılmadı, bilerek:** üye mobil uygulamada rezervasyon yaparken bunun ona neye mal olacağını
göremiyor. Fit Paket dersinde pilates üyesinden kredi düşecek, fitness üyesi bedava girecek, ekranda
hiçbir şey yazmıyor. Owner "A" dedi: ders bugünden açılabilsin, uyarı metni 1.7.0'a. **Aradaki
sürede Işıl'ın üyelere sözlü anlatması gerekiyor** — kredisi azalmış bir üye bedava sandığı derse
girip kredisini kaybederse resepsiyona gelir.

**Sırada:** "Fit Paket" ders türünün katalogda açılması (veri, kod değil).

## 📱 Mobil 1.7.4 — biriken işler

**Çıkmadı.** Aynı kural: mobil tarafta bulunan her şey burada birikir, bir arada çıkar. Bulan buraya
yazar.

| # | İş | Neden | Durum |
|---|---|---|---|
| 1 | **Banner detay sayfasında görsel yüklenmiyor** (owner, 8 Eylül) | Ana sayfadaki banner'a basınca `/banner` açılıyor ve görsel gelmiyor — ama AYNI görsel ana sayfadaki kartta sorunsuz görünüyor. İki ekran da aynı `<Image source={{ uri }}>`'yi kullanıyor, yani sorun çizimde değil, URL'in ekrana TAŞINMASINDA. `openBanner` veriyi query param'la yolluyor (`apps/mobile/app/(tabs)/index.tsx:401`) ve kodun kendi yorumu sebebi söylüyor: *"Data rides in query params so the screen needs no extra fetch."* | ⏳ notta, düzeltilmedi |

**En olası sebep — ama CİHAZDA DOĞRULANMADI.** Canlıdaki banner URL'i (salt okuma, 8 Eylül):

```
https://firebasestorage.googleapis.com/v0/b/…/o/studios%2Fretro%2Fmedia%2F1788869295856.png?alt=media&token=…
```

İçinde **üç `%2F`** ve `?alt=media&token=…` var. Bu URL bir query param'a konup `useLocalSearchParams`
ile geri okunduğunda bir kez daha çözülüyor: `%2F` → `/` olursa Storage yolu `studios/retro/media/…`
hâline gelir ve Firebase **404** döner; `&token=` de ayrı bir param'a bölünebilir. İkisi de aynı
belirtiyi verir — görsel yok, hata yok.

**Doğru düzeltme param'ı kaçırmak değil, veriyi taşımamak:** detay ekranına yalnızca banner `id`'si
gitmeli, içerik zaten yüklü olan ana sayfa verisinden okunmalı. Bugünkü tasarım "ekstra istek
olmasın" diye tüm metni ve URL'i adres çubuğundan geçiriyor; 656 karakterlik `detail` metni de aynı
yoldan gidiyor ve aynı riski taşıyor.

**Denenecek:** banner'a bas → detayda görsel çıkıyor mu · uzun `detail` metni tam mı · başlıkta
Türkçe karakterler bozulmuyor mu.

## 📱 Mobil 1.7.1 — biriken işler

**Çıkmadı.** Aynı kural: mobil tarafta bulunan her şey burada birikir, bir arada çıkar. Bulan buraya
yazar.

| # | İş | Neden | Durum |
|---|---|---|---|
| 1 | **Sahte "Ödemen alındı"** — `outcomeFor` URL içinde `/portal` arıyordu | Stüdyo TAMI'ye geçince ödeme sayfası `portal.tami.com.tr` oldu ve `//portal.tami.com.tr` içinde `/portal` geçtiği için WebView sayfayı AÇAR AÇMAZ ekran "Ödemen alındı 🌸" diyordu — kart girilmeden, hiçbir şey olmadan. Canlı kayıtla doğrulandı: 08:36'daki niyet hâlâ `awaiting_payment`, ödeme yok, paket yok. Para hareket etmedi ama **ekran yalan söyledi**. Artık URL ayrıştırılıp HOST'a bakılıyor; sağlayıcının kendi sayfası asla bizim onayımız olamaz. | ✅ kodda (`e5b21db`) |
| 2 | **`0/8 dolu` DOLU diye okunuyordu** | Bomboş bir ders "0/8 dolu" yazıyordu; göz oranı değil kelimeyi görüyor ve üye boş salonu dolu sanıp rezerve etmeden kapatıyordu. Işıl bir üyeden duydu — sessizce rezervasyon kaybettiriyordu. Kelime kalktı, sayı tek başına duruyor; "son 2 yer" uyarısı kaldı, orada mesele oran değil acele. | ✅ kodda (`bc75579`) |
| 3 | ~~**`expo-updates` (EAS Update / OTA)**~~ **KURULDU (11 Eylül)** — ama OTA ancak `expo-updates` taşıyan İLK MAĞAZA SÜRÜMÜ çıktıktan sonra çalışır. Telefonlardaki 1.7.3 build'inde bu kütüphane YOK; ona hiçbir OTA inmez. `runtimeVersion: appVersion` olduğu için her sürüm kendi kanalını taşır. Eski açıklama: | 2 numaradaki gibi bir KELİME düzeltmesi bugün mağaza sürümü istiyor: build, inceleme, yayılma, ve güncellemeyen üyelerde bir süre eski metin. Uygulama Expo 54 ama `expo-updates` kurulu değil. Kurulursa JS tarafındaki düzeltmeler mağazaya uğramadan dakikalar içinde iner. Sınırı net: **native değişiklik yine sürüm ister**. Bir kez kurulur, sonraki her metin düzeltmesi bedavadır. | ⏳ owner onayladı, kurulmadı |

**Neden i18n dosyası çözüm değil.** Metni `tr.json`'a taşımak da uygulamanın içinde paketlenir —
dili değiştirmeyi kolaylaştırır, *sürüm çıkarmadan metin düzeltmeyi* değil. Bugünkü sorun çokdillilik
değil, **düzeltmenin maliyeti**: aynı kelime panelde iki dakika, mobilde günler. Çözüm OTA.

**Her metni sunucuya taşımak da doğru değil** — her yazı için bir ağ isteği, bir yükleme durumu ve
"sunucu susarsa ne yazsın" sorusu doğar. Ayrım şu: **iş kararı olan metin** sunucudan (fiyat, kampanya,
kural), **arayüzün kendi dili** uygulamada. `0/8 dolu` ikinci gruptaydı ve yanlış anlaşıldı.

---

## 📱 Mobil 1.7.0 — biriken işler

**Bu liste bir sonraki mobil sürüme kadar büyür.** Bir mağaza sürümü ucuz değil: build, Apple'ın
incelemesi, Google'ın yayılması, ve güncellemeyen üyelerde bir süre eski davranış. O yüzden mobil
tarafta bulunan her şey tek tek çıkılmaz — burada birikir, sonra bir arada çıkar.

**Kural: bulan buraya yazar.** Aciliyeti olan bir şey çıkarsa (para, veri kaybı, güvenlik) bu liste
beklemez — o ayrı değerlendirilir.

| # | İş | Neden | Durum |
|---|---|---|---|
| 1 | **Android FCM push** — Firebase'de Android app, `google-services.json`, FCM anahtarı EAS'e, `googleServicesFile` config'e | Android üyeler HİÇBİR bildirim almıyor ve sistem bunu hiç raporlamıyor. Ayrıntı aşağıda. | ⏸ owner erteledi (2026-08-18) |
| 3 | **Fit Paket: rezervasyon ekranında ne ödeyeceğini göster** — "1 kredi" / "haftalık hakkın" | Üye bedava sandığı derste kredi kaybedebilir. Domain 2026-08-20'de çıktı, ekran metni çıkmadı. | ⏸ owner onayıyla ertelendi |
| 2 | **Push kaydı sessizce yutulmasın** — `src/lib/push.ts`'teki boş `catch`, hatayı sunucuya bildirsin | 1 numaralı arıza iki aydır sürüyor olabilir ve kimse fark etmedi. Asıl kusur push'un çalışmaması değil, **çalışmadığını söyleyememesi**. | ⏸ 1 ile birlikte |
| 4 | **Rezervasyondan önce onay adımı** — ders adı+içerik, tarih/saat, salon, ve **krediye ne olacağı** ("1 kredi düşecek · sonra 7 dersin kalır" / "haftalık hakkını kullanacaksın · kredi düşmez"). İptal penceresi de yazsın. | Şu an "Rezerve Et"e basınca **anında** yapılıyor: yanlış saate basan üye kredisini kaybediyor, geri almak elle düzeltme demek. Fit Paket'te iki üye grubu **farklı şey ödüyor** ve ekran bunu hiç söylemiyor — 3 numaralı iş bunun içinde eriyor. Owner: "çat diye rezerve ediyor". | ⏸ owner istedi (2026-08-22) |
| 5 | **Kontenjan doluluk olarak gösterilsin** — "3 kaldı" değil **`5/8`** | Kalan sayı dersin ne kadar dolduğunu söylemiyor: "3 kaldı" 8 kişilik derste de 20 kişilik derste de aynı görünüyor. Doluluk hem üyeye aciliyet hissi veriyor hem stüdyoya dürüst bir sinyal. Owner istedi (2026-08-22). | ✅ 1.7.0 |

**2026-08-25 — 1.7.0 çıktı. Beşi de yapıldı.** `1` ✅ · `2` ✅ · `3` ✅ (4'ün içinde) · `4` ✅ · `5` ✅

**Android push nasıl açıldı.** Firebase projesinde Android uygulaması **yoktu** — iki aydır Android
üyelerin token bile alamamasının sebebi buydu. Oluşturuldu
(`1:31996400558:android:78a731005a5efaff60ae3f`, paket `com.pilatesfitnessbyisil.member`),
`google-services.json` indirildi ve `app.config.js`e bağlandı. Dosya sır değil: APK'nın içine
derleniyor, erişimi Firestore kuralları belirliyor.

⚠️ **Bir adım OWNER'da ve build'i beklemiyor.** Expo'nun Android'e mesaj GÖNDEREBİLMESİ için EAS'te
FCM V1 anahtarı olması gerekiyor; `eas credentials` etkileşimli, betikle yüklenemiyor. Servis hesabı
ve anahtar hazırlandı: **`eas-fcm-push@studio-yonetim-prod.iam.gserviceaccount.com`**, anahtar
**`~/Downloads/eas-fcm-push-key.json`**.

```
cd apps/mobile && npx eas-cli credentials --platform android
  → production → Google Service Account
  → Manage your Google Service Account Key for Push Notifications (FCM V1)
  → Set up a Google Service Account Key → dosya yolunu ver
```

Bu yüklenmeden token ALINIR ama bildirim GİTMEZ. Yüklendiği an, zaten kurulu 1.7.0'larda çalışmaya
başlar — **yeni build gerekmez.**

**Rezervasyon onayı (4+3).** Artık "Rezerve"ye basınca doğrudan yapılmıyor: ders adı, gün+saat,
eğitmen/salon, **krediye ne olacağı** ve iptal penceresi gösterilip onay isteniyor. Maliyet cümlesi
sunucudan geliyor (`PortalSession.cost`), rezervasyonu yapan `selectEntitlement`'ın AYNISINDAN —
ekranda hesaplanan bir rakam, domain başka türlü davrandığı gün sessizce yalan olurdu. Alan
**opsiyonel**: eski sunucu/eski uygulama karşılaşırsa satır hiç yazılmıyor, uydurulmuyor.

**Push artık susmuyor (2).** `push.ts`teki boş `catch` gitti; hata `/devices`e bildiriliyor ve üyenin
kaydına `pushStatus` olarak yazılıyor. Asıl kusur push'un çalışmaması değildi — **çalışmadığını
söyleyememesiydi**; "reddetti" ile "bozuldu" buradan bakınca aynı görünüyordu. Artık sorusu sorgu.

### Buraya yazarken

Her satır şunu taşısın: **ne**, **neden** (hangi gerçek durum bunu gerektirdi), ve **doğrulandı mı**.
Doğrulanmamış bir teşhis için build çıkılmaz — 1 numaranın doğrulama adımı aşağıda yazılı.

### 2026-08-18 (gece) — card money on the checklist, a crop tool, and an Android silence

**Three things shipped in `build-2026-08-18-014`:** the legal set (above), the banner crop dialog,
and today's card takings at the top of the dashboard checklist.

**Why the card takings needed a home.** A ₺14.000 package was paid by payment link at 17:24 and the
owner could not find it, and assumed the callback had missed it. It had not: intent `paid`, payment
`pay_a6b8…` written, sale fully settled, entitlement active — the whole chain was correct. The money
simply had **nowhere to be seen**. An online payment carries no `drawerId` (it goes to the bank, not
the drawer, and putting it in the till would leave the evening count short by exactly that amount),
so it appeared in no till view, and the only place to check was PayTR's own panel.

It now sits FIRST on "Bugün İlgilenmen Gerekenler" — above the hot leads, because it is the only
line there describing something that has already happened. Severity `info`, deliberately: money
arriving is good news, and painting it the colour that means trouble teaches the eye to skim that
colour.

**Each line names where the payment came from** — member app · website · a link reception sent ·
Sanal POS at the desk. That was never stored on the payment; it is a property of the intent
(`purpose` + `flow` + who created it), joined by the id the two already share (`pay_<ref>` ↔
`pin_<ref>`). No new field, and it works retroactively for every payment ever taken.

**The banner crop dialog** exists because React Native's `Image` has no focal point — `cover` always
crops from the centre, and a designed campaign poster came out as a slice of itself. Cropping in the
PANEL rather than teaching the app an anchor was the whole point: a mobile change is a store release
plus a week of un-updated members seeing the old behaviour, whereas a cropped file renders correctly
on every phone that already has the app. Frames are measured from the app: 2.5:1 / 1200px for the
home banner, 1:1 / 1080px for the popup (that one is hard-coded to `aspectRatio: 1`). The original
and the transform are kept so re-editing never crops a crop.

### ⚠️ Android members receive no push notifications, and nothing says so

Found while answering "why does Play say 0 downloads?" (that part was a non-issue — Play buckets the
public figure and lags a day or two). Our own numbers, read from the device tokens the app registers
on launch:

```
toplam üye            161
uygulamayı açan üye    52   (%32)
son 24 saatte açan     31    ← the WhatsApp announcement worked
cihaz platformları     { ios: 59 }
```

**Fifty-nine registered devices, every one of them iOS.** Android is roughly two thirds of the
Turkish market; zero is not a coincidence. `apps/mobile/app.config.js` has no `googleServicesFile`
and there is no `google-services.json` in the repo, so `getExpoPushTokenAsync()` throws on Android —
and `src/lib/push.ts` swallows it:

```ts
} catch {
  // Push is a nice-to-have; never block the app on it.
}
```

The app opens and works; the device is simply never registered. So every Android member misses every
class reminder, payment notice and reservation confirmation, **silently**, and the install figure
above undercounts Android entirely.

**Owner's decision (2026-08-18): not now — write it down and pick it up on a free day.** The fix is
a Firebase Android app + `google-services.json` + the FCM key uploaded to EAS + `googleServicesFile`
in the config, then an Android build (1.7.0). Half an hour of work behind a store release.

**Verify before building**: install on one Android handset, sign in, and check whether that member's
`devices` subcollection gains a document. Confirmed diagnosis beats a confident one.

## Where 2026-08-09 ended — the three things somebody else has to do

Everything below is outside this repository. Nothing in the code is blocking any of them, and none
of them can be done from a terminal.

1. **The domain's ICANN verification e-mail, at Natro.** Unclicked for fifteen days and
   `retroasistan.com` is SUSPENDED — the platform's site and its mail stop together. The whole of
   today's rename rests on one confirmation link in `pilatesbyisil@gmail.com`.
2. **The external monitoring accounts** (~10 minutes) — `docs/RUNBOOK.md` → "Dış izleme". Two
   registrations: a healthchecks.io dead man's switch, AND an HTTP check on the panel itself. The
   second is not optional: the switch only proves the scheduled FUNCTION ran, and the panel is App
   Hosting — it can be down while the switch pings happily.
3. **A trademark attorney, for RETROASISTAN.** Neither "stüdyo asistan" nor "studio asistan" is
   registered at TÜRKPATENT, Turkey grants the right to whoever files first, and a competitor one
   letter away (`studioasistan.com`) can file any day. This is the only item on the roadmap whose
   clock somebody else is holding.

Plus, in its own time: **one real card charge** through the hybrid-bundle sale and Sanal POS. Those
are the two money paths this system has never executed for real, and they are the last thing left in
the operations gate.

---

## Things that will bite you

Read `docs/OWNER-RULES.md` §"Traps" before touching the areas it names. In short:

- **Every deploy breaks whatever tab is already open.** Next.js gives each Server Action a
  content-hashed id baked into the page; a new build changes the ids, and a page loaded before it
  gets `Failed to find Server Action … from an older or newer deployment` on the next save. It looks
  like the feature is broken. It is not — that copy of the panel is stale.
  **So: batch fixes into one push while the studio is open, and tell reception to reload once after.**
  Three pushes in ninety minutes on 2026-07-29 cost reception a member registration she could not
  save and a member an invite she could not activate; both were healthy, both tabs were not.
  Staff forms now name the cause and offer a reload button; the invite page reloads itself
  (`apps/web/src/lib/stale-deployment.ts`). Neither helps a page that was already open — only the
  reload does.
- **"Deploy oldu mu?" sorusunun tek doğru cevabı Cloud Run'ın trafik dağılımıdır.** App Hosting'in
  `builds`/`rollouts` listeleme uçları sıralamasız çağrıldığında eski bir sayfa döndürüyor ve
  2026-07-30'da iki kez "deploy tetiklenmedi" diye yanlış teşhise yol açtı — dağıtım çalışıyordu.
  Komut `docs/RUNBOOK.md`'de. Yanlış bir yeşil, kırmızıdan kötüdür: o gün stüdyo açıkken deploy
  edilmediği sanıldığı için resepsiyona haber verilmedi (OR-17).
- **Never hand-write a production document. Go through the use-case.** On 2026-07-31 five documents
  were written directly, each missing or mistyping a field its type declares, and each broke
  something: an `archivedAt` froze the member workspace; an entitlement with numeric dates where
  Timestamps were expected TOOK THE WHOLE PANEL DOWN; a `createdAt` on five exercises broke the
  training panel again; `photoUrl: ''` (the type says `string | null`) crashed the exercise detail;
  and two programme templates written with four of their nine fields showed as passive and
  unlabelled. The type is the contract — the screen you happen to be looking at is one reader of it.
  If no use-case exists for what you need, write one.
- **Core changes need TWO deploys.** Push updates App Hosting; the Cloud Functions need
  `firebase deploy --only functions`. The PAYTR callback that actually runs is the FUNCTION.
- **The emulator does not enforce Firestore indexes.** Ordering changes must be verified in prod.
- **`pnpm check` does not run `next build`.** Some rules only exist there (DEBT-031).
- **Production data is never edited by hand.** A paid-but-not-granted payment is settled through the
  break-glass endpoint on the callback function (`?admin=settle`, token = `WHATSAPP_VERIFY_TOKEN`),
  which runs the same domain path and writes the same events, with the actor recorded as
  `platform_admin/break_glass`.

## The invite templates at Meta — all approved, nothing pending

`uyelik_daveti_v2` was approved and the code switched to it on 2026-08-09. **There is no template
waiting at Meta.** The drafting instructions that lived here are gone with the wait; what is worth
keeping is the trap that cost a submission, because the next template will meet it too:

**Do NOT accept the "Kimlik Doğrulama" category Meta suggests.** Its classifier reads "şifreni
oluştur" and "giriş yaparsın" as authentication and offers that category as *Recommended*.
Authentication templates are locked to a one-time-passcode shape — fixed body, copy-code button, no
arbitrary links — so an invitation cannot exist there at all, and accepting it breaks invitations
entirely. The right category is Utility: this is a message about an account the member already has.
Word the body so it says nothing about passwords or logging in; the invite page explains that step
when she arrives, which is where it belongs.

Meta also refuses to review a template without **sample values** for every placeholder.

## Where the rest lives

| | |
|---|---|
| Why the system is shaped this way | `docs/architecture/` (`AD-nn`, 21 invariants) |
| How we work, milestone policy | `docs/architecture/10-development-workflow.md` |
| Standing owner decisions | `docs/OWNER-RULES.md` |
| Deliberate debt + repayment triggers | `docs/DEBT.md` |
| Ideas raised, not yet built | `docs/PRODUCT-FEEDBACK.md` (`PF-nn`) |
| Selling this to a second studio | `docs/PRODUCT-ROADMAP.md` |
| Operational procedures, backups | `docs/RUNBOOK.md` |
| What changed, milestone by milestone | `CHANGELOG.md` |

**And the git log.** Commit messages in this repository are written to explain *why*, not what —
`git log --oneline` is the honest history of every decision, including the ones that turned out
wrong and were reversed.
