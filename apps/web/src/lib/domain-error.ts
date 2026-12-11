import type { DomainError } from '@studio/core'

// Every DomainError code maps to exactly one Turkish message, in one file (Doc 6
// §7). The domain layer never contains a Turkish string.
/** Dakika → `SS:DD`. Çalışma süresi mesajları saat ve dakikayı birlikte söyler. */
const sure = (dakika: number): string =>
  `${Math.floor(Math.max(0, dakika) / 60)}:${String(Math.max(0, dakika) % 60).padStart(2, '0')}`

export function domainErrorMessage(error: DomainError): string {
  switch (error.code) {
    case 'invalid_phone':
      return 'Geçerli bir cep telefonu girin (örn. 0532 123 45 67).'
    case 'phone_already_registered':
      return 'Bu telefon numarası zaten kayıtlı bir üyeye ait.'
    case 'reason_required':
      return 'Bir sebep girin.'
    case 'note_required':
      return 'Bir açıklama girin.'
    case 'paytr_collection_not_open':
      return 'Bu tahsilat zaten eşleştirilmiş ya da iptal edilmiş.'
    case 'document_empty':
      return 'En az bir sayfa yükleyin.'
    case 'document_not_found':
      return 'Belge bulunamadı.'
    case 'consent_not_own':
      return 'Onayı yalnızca üyenin kendisi verebilir.'
    case 'consent_member_closed':
      return 'Bu üyelik kapatılmış.'
    case 'consent_version_missing':
      return 'Onaylanan metnin sürümü belirtilmeli.'
    case 'health_consent_declined':
      return 'Bu üye uygulamada sağlık verisi izni vermedi; ölçüm ve fotoğraf kaydedilemez. Üye izni Profil > Kişisel verilerim bölümünden açabilir.'
    case 'health_consent_missing':
      return 'Bu üyenin sağlık verisi izni yok. Üye uygulamada Profil > Kişisel verilerim bölümünden izin versin ya da imzalı açık rıza formu belge arşivine yüklensin.'
    case 'branch_mismatch':
      return 'Seçilen salon bu şubeye ait değil.'
    case 'invalid_time_range':
      return 'Bitiş saati başlangıç saatinden sonra olmalı.'
    case 'session_not_editable':
      return 'Başlamış, tamamlanmış veya iptal edilmiş seans düzenlenemez.'
    case 'capacity_below_booked':
      return `Kapasite mevcut rezervasyon sayısının (${error.bookedCount}) altına inemez.`
    case 'room_not_active':
      return 'Seçilen salon aktif değil.'
    case 'insufficient_credits':
      return `Yeterli kredi yok (kalan: ${error.available}).`
    case 'operation_already_applied':
      return 'Bu işlem zaten uygulandı. Aynı işlem ikinci kez uygulanamaz.'
    case 'operation_not_applicable':
      return 'Bu işlem uygulanabilir durumda değil.'
    case 'bundle_start_conflict':
      return 'Bu paket, mevcut üyeliklerinizle çakışıyor. Doğru başlangıç tarihi için lütfen stüdyoyla iletişime geçin.'
    case 'invalid_freeze_days':
      return 'Geçerli bir gün sayısı girin (en az 1 gün).'
    case 'freeze_days_exceed_budget':
      return `Bu üyeliğin kalan dondurma hakkı ${error.remaining} gün. Daha fazlası dondurulamaz.`
    case 'entitlement_frozen':
      return 'Bu paket dondurulmuş. Dondurulmuş paketler toplu işlemlere dahil edilmez; ayrıca ele alınmalıdır.'
    case 'entitlement_not_active':
      return 'Bu paket aktif değil.'
    case 'not_a_credit_entitlement':
      return 'Bu paket kredi bazlı değil.'
    case 'no_held_credit':
      return 'Bu rezervasyon için tutulmuş bir kredi yok.'
    case 'invalid_adjustment':
      // Serves two paths now: a credit adjustment, and taking back a discount (2026-08-11). Worded
      // for both — the old copy said "kredi" and would have been simply wrong on the discount card.
      return 'Geçerli bir değişim girin: sıfır olamaz ve mevcut tutarı aşamaz.'
    case 'held_credits_block_expiry':
      return 'Tutulan kredisi olan paket süre sonuna erdirilemez.'
    case 'invalid_amount':
      return 'Geçerli bir tutar girin.'
    case 'no_active_membership':
      // Kapıda okunacak. Suçlayıcı değil, yönlendirici: üye kapıda kalmışken "hakkınız yok" demek,
      // "resepsiyona uğrayın" demekten hem daha kırıcı hem daha az işe yarar.
      // OR-78: paket yok, dersler bitti ya da giriş hakkı bitti — üç durum, tek yönlendirici cümle.
      return 'Kullanılabilir paket hakkınız görünmüyor. Lütfen resepsiyona uğrayın 🌸'
    case 'expired_credits_cannot_revive':
      // The sentence has to say what the system DID, not only that it refused — otherwise the owner
      // reads it as a bug and tries again. The credits are gone; giving them back is a separate act.
      return 'Bu paketin süresi dolduğunda kalan dersleri yanmıştı. Sadece tarihi ileri almak, dersi olmayan bir paket bırakır. Üyeye yeni paket satın ya da önce Kredi düzenle ile kalan ders sayısını verin, sonra tarihi ileri alın.'
    case 'entitlement_not_cancelled':
      return 'Yalnızca iptal edilmiş bir abonelik yeniden aktifleştirilebilir.'
    case 'branch_not_open':
      return 'Şube kapalı. Önce şubeyi açın.'
    case 'session_not_bookable':
      return 'Bu seansa rezervasyon yapılamaz (iptal edilmiş veya başlamış).'
    case 'session_too_old':
      return `Bu ders geçmişe dönük eklenemeyecek kadar eski (en fazla ${new Date(error.earliest).toLocaleDateString('tr-TR')} tarihine kadar geri gidilebilir). Kredi düzeltmesi kullanın.`
    case 'entitlement_started_after_session':
      return 'Seçilen paket bu dersten SONRA başlamış — o dersi bu paket ödeyemez.'
    case 'class_full':
      return `Seans dolu (kapasite: ${error.capacity}).`
    case 'already_booked':
      return 'Bu üye bu seansa zaten kayıtlı.'
    case 'category_mismatch':
      return 'Bu paket bu ders türü için geçerli değil.'
    case 'service_not_covered':
      return 'Bu paket bu dersi kapsamıyor. Üyenin bu dersi kapsayan bir paketi olmalı.'
    case 'product_requires_service':
      return 'Paketin kapsadığı en az bir ders seçilmelidir.'
    case 'session_not_assigned_to_member':
      return 'Bu özel ders başka üyelere ayrılmış. Yalnızca ayrıldığı üyeler rezerve edilebilir.'
    case 'assignment_exceeds_capacity':
      return `Bu seansta ${error.capacity} kişilik yer var, ${error.assignedCount} üye ayrılmak isteniyor. Önce kapasiteyi artırın.`
    case 'member_not_eligible_for_service':
      return 'Bu üyenin bu PT hizmetini kapsayan aktif bir paketi yok. Önce uygun bir paket tanımlayın.'
    case 'assignment_requires_private_session':
      return 'Yalnızca PT (özel) seansları bir üyeye ayrılabilir.'
    case 'session_has_reservations':
      return 'Bu seansta rezervasyon var. Önce rezervasyonu iptal edin, sonra üyeyi değiştirin.'
    case 'invite_invalid':
      return 'Bu davet artık geçerli değil. Lütfen stüdyodan yeni bir bağlantı isteyin.'
    case 'member_not_active':
      return 'Bu üye aktif değil. Önce üyeliği aktifleştirin.'
    case 'qr_invalid':
      return 'QR kod geçersiz. Üyeden kodu yenilemesini isteyin veya manuel arama kullanın.'
    case 'qr_expired':
      return 'QR kodun süresi doldu. Üyeden ekranı yenilemesini isteyin.'
    case 'qr_used':
      return 'Bu QR kod zaten kullanıldı. Üyeden yeni kod isteyin.'
    case 'member_self_booking_disabled':
      return 'Bu ders için online rezervasyon kapalı. Lütfen stüdyoyla iletişime geçin.'
    case 'weak_password':
      return 'Şifre en az 8 karakter olmalıdır.'
    case 'cancellation_window_unresolved':
      return 'İptal süresi belirlenemedi. Stüdyo ayarlarından varsayılan iptal süresini tanımlayın.'
    case 'entitlement_expires_before_session':
      return 'Paketin süresi seans tarihinden önce doluyor.'
    case 'duplicate_sale_suspected':
      return 'Bu üyeye aynı paket az önce satıldı. Mükerrer kayıt olmasın diye durduruldu — üyenin paketlerini kontrol edin. Gerçekten ikinci bir paket satıyorsanız bir dakika sonra tekrar deneyin.'
    case 'already_inside':
      return 'Bu üye zaten içeride görünüyor.'
    case 'already_outside':
      return 'Bu üye zaten dışarıda görünüyor — çıkışı daha önce kaydedilmiş.'
    case 'checkin_too_soon':
      return 'Bu giriş az önce kaydedildi. Yanlışlıkla iki kez okutulmuş olabilir.'
    case 'no_bookable_entitlement':
      return 'Bu seans için kullanılabilir bir paket yok.'
    case 'reservation_not_open':
      return 'Bu rezervasyon artık açık değil.'
    case 'auto_resolve_too_early':
      return 'Seansın bekleme süresi henüz dolmadı; otomatik sonuçlandırılamaz.'
    case 'checkin_outside_class_window':
      return 'Girişiniz alındı. Ders saatinize yakın bir zaman değil, yoklamanız daha sonra işlenecek.'
    case 'checkin_session_cancelled':
      return 'Girişiniz alındı. Bu seans iptal edilmiş.'
    case 'payment_already_pending':
      return 'Bir ödemeniz zaten başlatıldı. Lütfen onu tamamlayın ya da birkaç dakika sonra tekrar deneyin.'
    case 'seat_hold_note_required':
      return 'Yeri kimin için ayırdığınızı yazın.'
    case 'seat_hold_not_open':
      return 'Bu yer ayırma zaten kaldırılmış.'
    case 'guest_arrival_not_today':
      return 'Misafirin gelişi yalnızca dersin olduğu gün işaretlenebilir.'
    case 'reservation_not_resolved':
      return 'Yalnızca sonuçlanmış bir rezervasyon düzeltilebilir.'
    case 'outside_cancellation_window':
      return 'Ücretsiz değiştirme süresi doldu. Bu seansı yalnızca stüdyo bir gerekçeyle taşıyabilir.'
    case 'waitlist_not_open':
      return 'Bu seans için bekleme listesi açık değil.'
    case 'already_waitlisted':
      return 'Bu seansın bekleme listesinde zaten yer alıyorsunuz.'
    // ── finance (v1.24) ──
    case 'discount_exceeds_ceiling':
      return `İndirim, stüdyo limitinin (%${error.ceilingPercent}) üzerinde. Bu indirimi yalnızca yönetici uygulayabilir.`
    case 'drawer_required':
      return 'Nakit ve POS tahsilatı için bir kasa seçilmelidir.'
    case 'drawer_not_open':
      return 'Kasa kapalı. Önce kasayı açın.'
    case 'drawer_already_open':
      return 'Bu kasa zaten açık.'
    case 'drawer_open_cannot_archive':
      return 'Açık kasa arşivlenemez. Önce Gün Sonu ile kapatın.'
    case 'giftcard_not_found':
      return 'Hediye kartı bulunamadı.'
    case 'giftcard_not_active':
      return 'Hediye kartı kullanıma kapalı.'
    case 'giftcard_insufficient':
      return `Hediye kartında yeterli bakiye yok (kalan: ${(error.remaining / 100).toLocaleString('tr-TR')} ₺).`
    case 'allocation_exceeds_payment':
      return 'Bu ödemeden kalan tutardan fazlası mahsup edilemez.'
    case 'allocation_target_invalid':
      return 'Bu ödeme, bağlı olduğu satışa işlenemedi (satış bulunamadı ya da iptal edilmiş). Ödeme kaydedildi, tahsilatı elle eşleştirin.'
    case 'allocation_exceeds_sale':
      return 'Satışın kalan borcundan fazlası mahsup edilemez. Fazla tutar üyenin alacağı olarak kalır.'
    case 'payment_exceeds_due':
      return `Alınan tutar borçtan fazla (en fazla ${(error.dueKurus / 100).toLocaleString('tr-TR')} ₺). Üyede alacak bırakılmaz — fazla alındıysa paketin tutarını gerçekten alınan tutara göre düzeltin.`
    case 'plan_total_mismatch':
      return 'Taksitlerin toplamı satışın kalan borcuna eşit olmalı.'
    case 'coupon_invalid':
      return 'Kupon geçersiz veya süresi dolmuş.'
    case 'lead_not_open':
      return 'Bu aday kaydı artık açık değil.'
    case 'ad_period_label_required':
      return 'Reklam dönemine bir ad verin (en fazla 60 karakter).'
    case 'ad_period_in_future':
      return 'Reklam dönemi ileri bir tarihte başlatılamaz — reklam yayına girince başlatın.'
    case 'ad_period_not_after_current':
      return 'Yeni dönem, şu anki reklam döneminden sonra başlamalı.'
    // ── notifications (v1.25) ──
    case 'template_not_found':
      return 'Bildirim şablonu bulunamadı.'
    case 'template_params_missing':
      return 'Bildirim metni oluşturulamadı: eksik bilgi var. Boş alanlı mesaj gönderilmez.'
    case 'daily_limit_reached':
      return `Günlük bildirim limiti (${error.limit}) doldu. Yeni bildirim oluşturulmuyor.`
    case 'notification_not_found':
      return 'Bildirim kaydı bulunamadı.'
    case 'correction_credit_unsupported':
      return 'Bu düzeltme bir kredinin yeniden düşülmesini gerektiriyor; şu an desteklenmiyor.'
    case 'erasure_requires_platform_admin':
      return 'Üye kaydını anonimleştirme yetkisi yalnızca platform yöneticisindedir.'
    case 'workout_day_out_of_order':
      return 'Bu antrenman günü sırada değil. Programındaki sıradaki günü tamamla.'
    case 'staff_admin_required':
      return 'Personel yetkilerini yalnızca stüdyo sahibi düzenleyebilir.'
    case 'name_required':
      return 'Ad soyad zorunludur.'
    case 'cannot_deactivate_self':
      return 'Kendi hesabınızı pasife alamazsınız.'
    case 'last_owner_required':
      return 'Stüdyoda en az bir aktif sahip bulunmalıdır. Önce başka bir sahip yetkilendirin.'
    case 'freeze_not_allowed':
      return 'Bu pakette dondurma hakkı yok.'
    case 'freeze_budget_exhausted':
      return 'Dondurma hakkı doldu.'
    case 'freeze_blocked_by_reservation':
      // The owner's own words (2026-07-13). Nothing is changed for her behind her back.
      return 'Önce mevcut rezervasyonlarınızı iptal edin, ardından üyeliğinizi dondurabilirsiniz.'
    case 'entitlement_already_frozen':
      return 'Bu paket zaten dondurulmuş.'
    case 'entitlement_not_frozen':
      return 'Bu paket dondurulmuş değil.'
    // ── Dondurma planı (owner, 2026-08-31) ──
    case 'freeze_override_reason_required':
      // The sentence says WHY it is being asked, not just that a field is empty. "Sebep zorunlu"
      // reads as bureaucracy; this reads as the studio keeping a record of its own exceptions.
      return 'Paketin dondurma hakkını aşıyorsunuz. Devam etmek için sebebini yazın — bu işlem kayda geçer.'
    case 'freeze_already_scheduled':
      return 'Bu pakette planlanmış bir dondurma zaten var. Önce onu iptal edin.'
    case 'freeze_start_not_future':
      return 'Planlanan dondurma ileri bir tarihte başlamalı. Bugünden başlatmak için "Şimdi dondur" kullanın.'
    // ── Geçmiş tarihli dondurma (owner, 2026-10-19) ──
    case 'freeze_start_not_past':
      return 'Geçmiş tarihli dondurmanın başlangıcı bugünden önce olmalı. Bugünden başlatmak için "Şimdi dondur" kullanın.'
    case 'freeze_before_package_start':
      return 'Dondurma, paketin başlangıç tarihinden önce başlayamaz.'
    case 'freeze_window_has_activity':
      return 'Üye bu tarihler arasında stüdyoya gelmiş (giriş ya da katıldığı ders var). Kullandığı günler dondurulamaz; başlangıcı son gelişinden sonraya alın.'
    case 'national_id_invalid':
      return 'TC kimlik numarası geçerli değil. 11 haneyi kontrol edin.'
    case 'freeze_not_scheduled':
      return 'Bu pakette planlanmış bir dondurma yok.'
    case 'freeze_not_due':
      return 'Planlanan dondurmanın başlama tarihi henüz gelmedi.'
    // AG-1 — the studio's own opening hours. It refuses, and it says WHICH hours it refused against:
    // "kapalı saatte olamaz" leaves reception guessing what the hours are.
    case 'studio_closed_on_day':
      return 'Stüdyo o gün kapalı. Çalışma saatlerini Ayarlar’dan değiştirebilirsiniz.'
    case 'outside_working_hours':
      return `Bu saat stüdyonun çalışma saatleri dışında (${error.open}–${error.close}). Dersin tamamı bu aralığa sığmalı.`
    // ── Package Rules 2.0 (Plus Phase 3) — each says WHICH rule refused, never a bare failure. ──
    case 'invalid_weekday':
      return 'Geçersiz gün seçimi.'
    case 'invalid_hour_range':
      return 'Geçersiz saat aralığı. Bitiş, başlangıçtan sonra olmalı ve aralık gün içinde kalmalı.'
    case 'invalid_allowance':
      return 'Geçersiz iptal hakkı değeri.'
    case 'invalid_limit':
      return 'Geçersiz limit değeri.'
    case 'invalid_trainer':
      return 'Eğitmen kısıtı için en az bir eğitmen seçilmelidir.'
    case 'invalid_validity_range':
      return 'Geçersiz geçerlilik aralığı. Bitiş tarihi başlangıçtan sonra olmalı.'
    case 'template_inactive':
      return 'Bu şablon pasif durumda; gönderim yapılmadı.'
    // ── Plus Phase 6 (Commerce & Payments) ──
    case 'payment_ref_mismatch':
      return 'Ödeme referansı eşleşmiyor.'
    case 'payment_not_pending':
      return 'Bu ödeme artık beklemede değil.'
    case 'payment_not_refundable':
      return 'Bu ödeme iade edilebilir durumda değil.'
    case 'refund_exceeds_paid':
      return 'İade tutarı ödenen tutardan fazla olamaz.'
    case 'payment_provider_not_configured':
      return 'Ödeme sağlayıcısı yapılandırılmamış. Ayarlar › Entegrasyonlar’dan PAYTR’ı bağlayın.'
    case 'payment_checkout_failed':
      return 'PAYTR ödeme başlatılamadı (sağlayıcı reddetti).'
    case 'payment_not_paid':
      return 'Bu satışın ödemesi henüz alınmamış.'
    case 'payment_already_fulfilled':
      return 'Bu ödeme için üyelik zaten oluşturulmuş.'
    case 'member_required':
      return 'Önce üyeyi seçin veya yeni üye oluşturun.'
    case 'online_sale_not_found':
      return 'Bu online satış bulunamadı. Listeyi yenileyin.'
    case 'retail_out_of_stock':
      return `Yeterli stok yok (mevcut: ${error.available}).`
    // ── Plus Phase 7 (Training & Progress) ──
    case 'program_archived':
      return 'Arşivlenmiş program düzenlenemez. Yeni bir program oluşturun.'
    case 'program_empty':
      return 'Programda en az bir gün ve hareket olmalı.'
    case 'program_version_conflict':
      return 'Program versiyonu çakıştı. Sayfayı yenileyip tekrar deneyin.'
    case 'template_name_required':
      return 'Şablon adı gerekli.'
    case 'template_empty':
      return 'Şablonda en az bir gün ve her günde en az bir hareket olmalı.'
    case 'template_not_found_pt':
      return 'Program şablonu bulunamadı.'
    // ── Plus Phase 9 (Trainer Payroll & Commission) ──
    case 'invalid_compensation_rate':
      return 'Geçersiz ücret. Seçilen modelin gerektirdiği ücreti girin (negatif olamaz).'
    case 'invalid_commission_percent':
      return 'Komisyon yüzdesi 0 ile 100 arasında olmalı.'
    case 'compensation_plan_missing':
      return 'Bu eğitmen için önce bir ücret planı tanımlayın.'
    case 'payroll_already_finalized':
      return 'Bu dönem zaten kesinleştirilmiş. Kesinleşen bir hakediş yeniden hesaplanmaz.'
    case 'statement_not_finalized':
      return 'Önce hakedişi kesinleştirin, sonra ödendi olarak işaretleyin.'
    case 'statement_already_paid':
      return 'Bu hakediş zaten ödendi olarak işaretlenmiş.'
    case 'cancellation_allowance_exhausted':
      return `İptal hakkı doldu (${error.allowance} hakkın tamamı kullanıldı). Bu rezervasyon iptal edilemez; üye derse katılabilir.`
    case 'day_not_allowed':
      return 'Bu üye bu gün için rezervasyon yapamıyor (Kısıtlı Üyelik: izin verilen günler).'
    case 'time_not_allowed':
      return 'Bu üye bu saat için rezervasyon yapamıyor (Kısıtlı Üyelik: izin verilen saatler).'
    case 'trainer_not_allowed':
      return 'Bu üye bu eğitmenden rezervasyon yapamıyor (Kısıtlı Üyelik: izin verilen eğitmenler).'
    case 'daily_reservation_limit_reached':
      return `Günlük rezervasyon limitine ulaşıldı (en fazla ${error.limit}).`
    case 'active_reservation_limit_reached':
      return `Aktif rezervasyon limitine ulaşıldı (en fazla ${error.limit}).`
    case 'weekly_quota_reached':
      return error.limit === 1
        ? 'Bu derse üyeliğinle haftada bir kez katılabilirsin; bu haftaki hakkını kullandın.'
        : `Bu derse üyeliğinle haftada en fazla ${error.limit} kez katılabilirsin; bu haftaki hakkını kullandın.`
    case 'wallet_insufficient':
      return `Cüzdan bakiyesi yetersiz (bakiye ${(error.balance / 100).toLocaleString('tr-TR')} ₺, istenen ${(error.requested / 100).toLocaleString('tr-TR')} ₺).`
    // ── Mesai (owner, 2026-09-01) ──
    case 'own_shift_only':
      return 'Yalnızca kendi mesaini başlatıp bitirebilirsin.'
    case 'shift_already_open':
      return 'Zaten açık bir mesain var. Önce onu bitir.'
    // ── İzin (2026-09-11) ──
    case 'invalid_range':
      return 'Bitiş tarihi başlangıçtan önce olamaz.'
    case 'leave_overlaps':
      return 'Bu tarihlerde zaten bir izin kaydın var. Önce onu düzelt.'
    case 'week_plan_invalid':
      return 'Plandaki bir saat ya da gün geçersiz. Saatleri SS:DD biçiminde ve bu haftanın günlerine girin.'
    case 'week_plan_past':
      return 'Geçmiş bir haftanın planı değiştirilemez.'
    case 'week_plan_editor_required':
      return 'Vardiya planını yalnızca resepsiyon ve owner düzenleyebilir.'
    case 'week_plan_approver_required':
      return 'Vardiya planını yalnızca owner onaylayabilir ya da geri gönderebilir.'
    case 'week_plan_unchanged':
      return 'Yayındaki plana göre değişen bir şey yok; onaya gönderilecek bir değişiklik bulunmuyor.'
    case 'week_plan_not_submitted':
      return 'Bu plan onay beklemiyor. Önce onaya gönderilmesi gerekiyor.'
    case 'leave_document_rapor_only':
      return 'Dosya yalnızca "Rapor" türündeki izne eklenebilir.'
    case 'leave_document_forbidden':
      return 'Rapor dosyasını yalnızca izin sahibi ve stüdyo sahibi ekleyebilir ya da kaldırabilir.'
    case 'leave_document_too_many':
      return 'Bir rapora en fazla 10 sayfa eklenebilir.'
    case 'no_open_shift':
      return 'Açık bir mesain yok. Önce mesaiyi başlat.'
    // ── Çalışma süresi (owner, 2026-10-06/07) ──
    case 'break_already_open':
      return 'Zaten açık bir molan var. Önce onu bitir.'
    case 'no_open_break':
      return 'Açık bir molan yok.'
    case 'break_overlaps':
      return 'Bu saatlerde zaten bir mola kaydın var.'
    case 'retro_entry_window_closed':
      return 'Geçmişe dönük mola girişi cumartesi gecesi kapanır ve yalnızca o hafta için yapılabilir. Daha eskisi için yöneticine başvur.'
    case 'break_correction_forbidden':
      return 'Mola kaydını yalnızca stüdyo sahibi ve resepsiyon düzeltebilir.'
    case 'timesheet_already_signed':
      return 'Bu çizelge imzalanmış. Düzeltme yeni bir çizelge sürümü üretir.'
    case 'timesheet_unchanged':
      return 'Çizelgede değişen bir şey yok; yeni sürüm üretilmedi.'
    case 'working_time_limits_missing':
      return 'Çalışma süresi sınırları tanımlı değil. Ayarlar → Genel bölümünden girilmesi gerekiyor.'
    case 'weekly_normal_work_exceeded':
      return `Bu plan haftalık normal çalışma süresini aşıyor. Planlanan net süre: ${sure(error.netMinutes)} · İzin verilen: ${sure(error.allowedMinutes)}.`
    case 'daily_net_work_exceeded':
      return `Günlük net çalışma sınırı aşılıyor. Planlanan: ${sure(error.netMinutes)} · İzin verilen: ${sure(error.allowedMinutes)}.`
    case 'break_below_minimum':
      return `${sure(error.netMinutes)} net çalışma için en az ${sure(error.requiredMinutes)} ara dinlenmesi gerekir; planlanan ${sure(error.breakMinutes)}.`
    // ── Program sürümü geri çekme (owner onayı, 2026-09-03) ──
    case 'program_version_not_found':
      return 'Bu sürüm bulunamadı. Sayfayı yenileyip tekrar deneyin.'
    case 'program_version_already_retracted':
      return 'Bu sürüm zaten geri çekilmiş.'
    case 'program_version_not_retracted':
      return 'Bu sürüm zaten yayında.'
    // Cümle NE YAPILACAĞINI söylüyor, yalnızca reddi değil: programın tamamını kaldırmanın ayrı bir
    // yolu var ve kullanıcı burada onu arıyor olabilir.
    // Kasa çıkışı (owner onayı, 2026-09-04). Cümle ne yapılacağını söylüyor: fark burada görünmeli,
    // ileri bir tarihe taşınmamalı.
    case 'drawer_insufficient':
      return 'Kasada bu kadar para görünmüyor. Önce eksik tahsilatları girin ya da gün sonu yapıp farkı kaydedin.'
    case 'program_last_version':
      return 'Son kalan sürüm geri çekilemez — üyenin görebileceği bir program kalmazdı. Programın tamamını kaldırmak için durumunu "Arşiv" yapın.'
    // ── Kalori takibi (2026-10-13). Üyeye söyleniyor: hangi alanın düzeltileceğini adıyla söyle. ──
    case 'energy_consent_required':
      return 'Devam etmek için bilgilerinin işlenmesine izin vermen gerekiyor.'
    case 'energy_profile_invalid':
      return {
        weightKg: 'Kilo 30 ile 250 kg arasında olmalı. Yazdığını kontrol eder misin?',
        heightCm: 'Boy 120 ile 220 cm arasında olmalı. Yazdığını kontrol eder misin?',
        birthYear: 'Doğum yılını dört haneli yaz (örn. 1992).',
        bodyFatPercent: 'Yağ oranı %5 ile %60 arasında olmalı. Bilmiyorsan boş bırak.',
      }[error.field]
    case 'energy_already_started':
      return 'Kalori takibin zaten açık.'
    case 'energy_not_started':
      return 'Önce kalori takibini başlatman gerekiyor.'
    case 'energy_entry_invalid':
      return {
        steps: 'Adım sayısı 0 ile 100.000 arasında olmalı.',
        minutes: 'Süre 1 ile 300 dakika arasında olmalı.',
        kcal: 'Kalori 1 ile 3.000 arasında olmalı. Ekranda yoksa boş bırak, biz hesaplarız.',
        distanceKm: 'Mesafe 0 ile 100 km arasında olmalı.',
        slot: 'Öğünü seç: kahvaltı, öğle, akşam ya da ara.',
        items: 'Bir öğünde 1 ile 20 arasında yiyecek olabilir.',
        name: 'Yiyeceğin adını yaz (en fazla 80 harf).',
        portion: 'Porsiyonu seç: az, normal ya da çok.',
        mealKcal: 'Bir yiyeceğin kalorisi 0 ile 3.000 arasında olmalı.',
      }[error.field]
    case 'energy_date_out_of_range':
      return 'Yalnızca bugün ve son 7 gün için giriş yapabilirsin.'
    case 'energy_entry_not_found':
      return 'Bu kayıt bulunamadı; silinmiş olabilir.'
    case 'energy_meals_off':
      return 'Öğün takibi kapalı. Ayarlardan açabilirsin.'
    case 'content_invalid':
      return {
        title: 'Başlık boş olamaz ve en fazla 120 karakter olabilir.',
        format: 'Gönderi türü Reels, fotoğraf ya da hikâye olmalı.',
        clips: 'Çekim kartında 1 ile 8 arasında klip olmalı; her klip 1–60 saniye.',
        caption: 'Açıklama en fazla 2.200 karakter olabilir (Instagram sınırı).',
        hashtags: 'En fazla 30 hashtag kullanılabilir (Instagram sınırı).',
        scheduledFor: 'Paylaşım zamanı geçmişte olamaz.',
        hook: 'İlk 3 saniye yazısı en fazla 120 karakter olabilir.',
        media:
          'Dosya bu gönderi türüne uymuyor. Reels: dikey video, 3 sn–15 dk, en fazla 300 MB. Hikâye: video en fazla 60 sn / 100 MB ya da fotoğraf. Fotoğraf: JPG, en-boy 4:5 ile 1.91:1 arası.',
        consent: 'Görüntüdeki üyelerin izni alındı kutusu işaretlenmeden yayın onaylanamaz.',
      }[error.field]
    case 'comment_invalid':
      return error.field === 'price'
        ? 'Açık yorumda fiyat yazılmaz. Fiyatı DM ya da WhatsApp’tan iletin.'
        : 'Cevap boş olamaz ve en fazla 2.200 karakter olabilir.'
    case 'invoice_in_progress':
      return 'Bu tahsilatın e-Arşiv faturası şu an Paraşüt’te kesiliyor. Birkaç dakika bekleyin.'
    case 'invalid_email':
      return 'E-posta adresi geçerli görünmüyor. Kontrol edin ya da gönderme kutusunu kaldırın.'
    case 'invoice_not_configured':
      return 'e-Arşiv için önce Belge ayarlarında KDV oranı girilmeli ve Paraşüt bağlanmalı.'
    case 'comment_forbidden':
      return 'Şikâyet cevabını ve yorum gizlemeyi yalnızca stüdyo sahibi yapabilir; eğitmenler stüdyo adına cevap yazmaz.'
    case 'comment_not_open':
      return 'Bu yorum zaten cevaplanmış, geçilmiş ya da gizlenmiş.'
    case 'content_approve_forbidden':
      return 'Gönderiyi yalnızca stüdyo sahibi onaylayabilir.'
    case 'content_not_editable':
      return 'Bu gönderi şu an değiştirilemez (plandan çıkarılmış, yayınlanıyor ya da yayınlanmış).'
    case 'ad_invalid':
      return {
        name: 'Kampanya adı boş olamaz ve en fazla 80 karakter olabilir.',
        dailyBudget: 'Günlük bütçe en az 1 TL olmalı.',
        dates: 'Başlangıç bugün ya da sonrası olmalı; bitiş başlangıçtan önce olamaz.',
        duration: 'Bir kampanya en fazla 90 gün sürebilir.',
        targeting: 'Hedefleme geçersiz: yarıçap 1–80 km, yaş 18–65 arası olmalı.',
        creative: 'Bir Instagram gönderisi seçin ve reklam metni yazın (en fazla 2.200 karakter).',
      }[error.field]
    case 'ad_over_cap':
      return error.which === 'daily'
        ? `Günlük bütçe tavanı aşıyor (en fazla ${(error.cap / 100).toLocaleString('tr-TR')} TL).`
        : `Bu kampanyanın toplam harcaması tavanı aşıyor (kampanya başına en fazla ${(error.cap / 100).toLocaleString('tr-TR')} TL). Bütçeyi ya da süreyi azaltın.`
    case 'ad_approve_forbidden':
      return 'Reklam harcamasını yalnızca stüdyo sahibi onaylayabilir.'
    case 'ad_not_editable':
      return 'Bu kampanya artık taslak değil; değişiklik ancak onaylı talep olarak yapılabilir.'
    case 'ad_not_approved':
      return 'Kampanya onaylanmadan yayınlanamaz.'
    default: {
      const exhaustive: never = error
      void exhaustive
      return 'Bir hata oluştu.'
    }
  }
}
