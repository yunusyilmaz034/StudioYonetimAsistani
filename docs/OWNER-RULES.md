# Owner Rules — decisions that outlive the conversation they were made in

Standing decisions the owner has made that **cannot be derived from the code**. A fresh session, a
new machine, a different Claude account: this file is where these survive. Everything here was said
once, is binding until the owner says otherwise, and has cost something to learn.

Rules that ARE derivable from the code (invariants, the event model, the module boundaries) live in
`docs/architecture/`. Deliberate debt lives in `docs/DEBT.md`. This file is only for the things a
reader could not work out by looking.

---

## How we work

**OR-1 · Bug → hotfix, improvement → feature, straight to `main`.** (2026-07-18)
The pilot is live and the owner sends real-usage feedback constantly. Classify each item first: wrong
behaviour is a `fix(...)`, a new or better thing is a `feat(...)`. Small related fixes may share a
commit. Finish with commit + push. New ideas that are not being built now go to
`docs/PRODUCT-FEEDBACK.md` as `PF-nn`.

**OR-2 · Inside an approved scope, decide the small things yourself.** (2026-07-15, restated since)
When the owner has given a complete, approved specification, do not stop at every sub-decision —
event field names, test design, UI placement, file structure are yours. Commit and push in sensible
blocks rather than after every step.

**OR-3 · Stop for exactly three things.** An irreversible **event-schema** conflict, a real domain
conflict the existing invariants cannot settle, or anything touching **money or migration**. Nothing
else. Asking about the rest is slower, not safer.

**OR-4 · Say what you assumed.** When running autonomously, collect the decisions taken by default
and list them at the end as "what I took as accepted". The owner reads that list; it is how a fast
run stays reviewable.

---

## Product and UX

**OR-5 · Single Workspace.** A business object (member, reservation, staff, service, room, package)
is managed in ONE workspace: open it and everything about it is there and editable, with minimal
navigation and popups. Desktop uses tabs; mobile uses accordions/sheets **with no loss of
capability** — the same information and the same editing rights. A workspace is a *presentation*
layer: every in-place edit still goes command → decision → event. Canonically Doc 12 · UX-1.

**OR-6 · The redesign is a RE-COLOUR. Screen layouts do not change.** (2026-07-15, emphasised twice)
Apply the palette, typography and component style; do not invent new screens or rearrange existing
ones. **Calendar views are especially untouchable** — the month/week/day grid stays as it is. The
owner and Işıl are used to it and want it. A single-surface list "operations screen" for reservations
was built once and rejected: *"önceki gibi tasarım olsun, sadece renkler şimdiki gibi."*

**OR-7 · Premium, but operation first.** (2026-07-11) The bar is Apple / Linear / Stripe Dashboard /
Notion: calm, professional, trustworthy at first glance. No decorative effects. One design language
across every owner screen. The UI must make the work FASTER — fewer clicks — not merely prettier;
reception uses it eight to ten hours a day.

---

## Domain rules the owner has settled

**OR-8 · A hybrid (demet) is ONE sale + N entitlements.** One per component, each in its own
category, because the category wall means a pilates credit cannot open a fitness door. The whole
price sits on the PRIMARY component; the others are granted at zero — a priceless component is a
GRANT (`assignSubscription`), never a sale. The UI groups them by `productId` into **one card**, and
the active-package counter counts a hybrid **once**. When touching subscription code, preserve these
three: one sale + N entitlements, one card, one count.

**OR-9 · A package keeps its own size; a reduction is an opening balance.** (2026-07-28)
Selling an eight-class package with five credits does not make it a five-class package — it gives her
five of eight, and the screen says `5/8`. This is the migration case and it is normal: a member
coming off the old system arrives part-way through her package, sometimes with a backdated start.
A NEW member is always sold her package whole. Sale-time reductions are recorded with reason
`migration`, never `correction` — nobody made a mistake.

**OR-10 · The catalogue standard is for the DESK, never the member.** (2026-07-28)
"(normalde 8)" explains a reduced package to staff. To a member it reads as being short-changed, and
she cannot know it was her own history that shortened it. Asserted structurally in
`apps/web/src/app/shell-boundary.test.ts`.

**OR-11 · Reservations are coloured by PACKAGE, not by status.** (2026-07-28) Status is already on
the badge; the row's fill answers "which package paid for this". Our colour is exact — the
reservation has held a credit from a named entitlement since booking — where the studio's previous
system had to infer it from dates and warned that overlapping subscriptions break it.

**OR-12 · Freezing asks first.** (2026-07-28) A freeze stops a paid membership and moves its end
date; it is not a toggle. It requires a duration (enforced — the sweep resumes her on that day), a
reason from a closed list, and an optional free note. More days than her budget is **refused, never
clamped**. The reason enum is what makes freezes countable later; the note is prose for people and
lives on state so an erasure can reach it.

**OR-13 · The AI never gives the schedule.** (2026-07-27) Not availability, not occupancy, not "how
many places are left" — under any circumstance, including as an aside. It is not fenced with an
instruction; the data is simply never given to the model, because a model cannot leak what it was
never handed. Seats are held by a human who can see the room and the day.

---

**OR-17 · Deploy at night; the panel is the business during the day.** (2026-07-29) Every deploy
breaks whatever tab is already open — Next.js re-hashes its Server Action ids, and a page loaded
before the build can no longer save. On 2026-07-29 three pushes in ninety minutes cost reception a
member registration and a member her account activation; both were healthy, both tabs were stale.
So: **batch fixes and ship them after hours.** Something genuinely urgent still ships immediately —
that is the owner's call, not a reason to hesitate — but it is announced first so reception reloads
once instead of discovering it in front of a customer.

**OR-18 · Test accounts are excluded from the books, never deleted from the log.** (2026-07-29) The
studio's own people (Işıl ×2, Reyhan, Yunus) tried the system on live accounts: 36.040 ₺ of sales on
17 July and their reversal as −44.473 ₺ on 29 July, all arithmetically correct and operationally
meaningless. The events STAY — an event is never deleted, and that rule is worth more than any
single day's tidiness. What changed is what the read model counts:
`/studios/{sid}/settings/projection.excludedMemberIds`, read by both the live projector and
`pnpm projections:rebuild`. Adding an account to that list and rebuilding is the whole procedure.

**OR-19 · İptal etmediyse kredi düşer — istisnasız.** (2026-07-30) A reservation holds the credit at
booking and consumes it at resolution, whether or not anyone marked attendance. Marking attendance
CONFIRMS the record; it does not change the credit. The only thing that gives a credit back is a
cancellation inside the window (or the studio cancelling the class, I-27).

Until 2026-07-30 one path disagreed: `noShowConsumesCredit: false` refunded the credit when a trainer
marked a member absent. The same absent member got a different answer depending on whether a human
bothered to mark her — doing nothing was strict, being diligent was generous. It had never fired
(zero no-shows in the studio's history) and is now `true` on all three services. The default for
newly created services was fixed in the same change, so it cannot come back through the front door.

**OR-20 · Çıkışı kimse okutmaz — çıkışı sistem kapatır.** (2026-07-31) There is no turnstile, and
there never will be one in this studio: nobody scans on the way out, and reception has a customer in
front of her. So the exit is the one door event that will never be recorded reliably, and the
occupancy board can only be kept honest by the sweep.

Three things follow, and they are policy, not implementation detail:

1. **A labelled button states a direction; only a QR toggles.** Reception's buttons say "Giriş" and
   "Çıkış". Pressing "Çıkış" twice used to check the member back IN — which is how a member left at
   18:41:27 and was inside again at 18:41:49. A stated direction that contradicts the state is now
   REFUSED. A QR has no label (one code, both ways), so it stays a toggle.
2. **Two crossings inside 45 seconds are one press.** A double-tap or a scanner repeat is not a
   forty-second visit. Refused in the domain, not in the button — the button is not the only caller.
3. **`system` closes a visit after 2.5 hours, hourly.** Long enough for a class, changing and a
   coffee; short enough that the board is right within the hour. It emits `member.auto_checked_out`,
   never `member.checked_out` — a presumption is not an observation (#11).

Owner: *"süpürge çok sık çalışmasın o kadar, sadece bunun için."* Hourly, not every fifteen minutes.

**OR-21 · The dondurma allowance is the studio's standard, and the owner may exceed it — deliberately.**
(2026-08-01) Owner: *"admin yine de istediği kadar dondurabilsin, bazı üyelere inisiyatif
kullanabiliyoruz."* A seven-day package can be frozen for fourteen. This does not soften OR-12; it
adds a named exception on top of it, and the shape of that exception is the rule:

1. **The refusal stays the default.** Reception sees exactly what she saw before — more days than the
   budget is refused, never clamped. The exception is an opt-in flag (`FreezePlan.override`) that a
   caller who does not know about it cannot set by accident.
2. **It belongs to the owner.** `override: true` is authorized against `['owner', 'platform_admin']`
   in the Server Action; reception may spend the terms the studio sells, not exceed them.
3. **It is an act, not a typo.** The screen refuses first and offers the initiative second, behind a
   tick that says what it is about to do. A greyed-out button that will not say why is
   indistinguishable from a broken one — that is how "dondur tuşu çalışmıyor" reached the owner on
   2026-07-31.
4. **What was approved is what is paid back.** The freeze carries `grantedDays`; the unfreeze and the
   nightly sweep both read it, never the budget. Otherwise an approved fortnight would stop her for
   fourteen days and return seven — the studio quietly not doing what it said.
   The owner settled the edge case this creates (2026-08-01): if the sweep fails and a member stays
   frozen SIX days on a THREE-day approval, she is extended by **three**. *"Doğrusu bu — ne söz
   verildiyse o ödenir."* The alternative — paying for the days our own sweep forgot — was
   considered and rejected: the approved duration is the promise, and a bug in our scheduler is not
   a new agreement. It is also the safer failure: a sweep that silently stops running cannot inflate
   memberships behind us.
5. **The exception is countable.** `entitlement.frozen` carries `overageDays`, present only when the
   allowance was exceeded, so *"how often, and for whom, do we go past our own terms?"* has an answer
   that does not depend on anyone remembering. It shows in the activity feed as a warning.

Her allowance afterwards reads **0 gün**, which is exactly true: she has spent fourteen of seven, and
the counter floors at zero rather than going negative. A package with **no** freeze right at all
(Pilates) is untouched by this — there is nothing to exceed, and giving it days is a catalogue
change, made once, for everyone.

**OR-22 · A mobile change that touches a NATIVE surface is run before it is shipped.** (2026-08-01)
WebView, camera, files, notifications, payments — anything where the answer comes from iOS or from a
third party rather than from our own code. 1.2.0 went to both stores with a video player that showed
YouTube's *"Hata 153 · video oynatıcı yapılandırma hatası"* on every exercise. It compiled, it
typechecked, `pnpm check` was green and `next build` was clean; none of those can tell you how a
WebView looks to YouTube. It was found only because the owner asked to see it in a simulator.

So: build it, open it, press the button. Once. The simulator is enough to catch this class of fault —
though **not** to clear video playback, which the simulator's media stack fails at even when the code
is right; that one needs a real device or a real browser.

When a third party refuses, get the fact instead of guessing: a plain HTML page at a real origin
settled in one minute what two rounds of speculation had not. And prefer the honest configuration —
the fix was to stop claiming the page came from `youtube.com` and declare our own domain, which is
what the web player already does.

**OR-23 · A member is Aktif, Duraklatılmış or Pasif — and only one of the three is stored.**
(2026-08-01) The studio had two words doing three jobs: a member whose package simply ran out was
called "pasif", the same word used for a member the studio wants out of the system entirely. One of
those is someone to call this week; the other is someone to delete.

- **Aktif** — she has a live package. A FROZEN package counts: it is paused, not finished, and she
  has already paid. "Donmuş" stays a separate filter, so nothing about her is lost.
- **Duraklatılmış** — her package ended. She is the win-back list, and she stays in "Tümü".
- **Pasif** — the studio wants her out and her data gone. She is hidden from "Tümü" (OR from
  2026-07-31 stands) and one tap away under her own chip.

**Two of these are derived and one is declared, and that is why there is no `state` field on the
member document.** Aktif and duraklatılmış are facts about the credit ledger that change BY
THEMSELVES — a package expires at midnight and nobody presses anything. Storing them would mean every
expiry has to write to the member record: a nightly job that can fail and leave a member reading
"Aktif" with nothing to book. Pasif is the opposite — nothing can compute a human's intention to
remove someone — so it stays where it always was (`Member.status`, written by `member.deactivated`
with a reason). The stored vocabulary is untouched; the three words the studio speaks are derived in
one place (`lib/members/filters.ts`) and read by the list, the member's card, search and the reports.

Two consequences the owner asked for by name:

1. **Selling a package moves her to Aktif instantly.** Nothing runs, nothing syncs — the state is a
   question asked at render time, so the answer is already true the moment the sale lands.
2. **"Aktif üyemiz kaç?" means members who really hold a package.** One number, everywhere — the
   dashboard and the list had been answering it differently. It read 101 and now reads 105 (128
   records: 105 aktif · 21 duraklatılmış · 2 pasif).

   The four are members whose package **starts tomorrow** — three new sales and one renewal bought
   after the old package lapsed. The dashboard's old test asked *"can she book right now?"*; the
   right question for this number is *"is she a customer?"*, and a woman who has paid for a package
   beginning on Sunday is not a win-back target. Frozen members would count too, for the same reason,
   though on the day this shipped there were none.

The state also checks the DATE, not just the stored status, so it never depends on whether the
nightly expiry sweep fired. A frozen package is exempt from that check — freezing stops the clock and
`validUntil` is not extended until it is lifted.

**OR-24 · A class that already happened can be recorded, for thirty days, and it takes the credit.**
(2026-08-02) Owner: *"Üye bugün kimseye sormadan çıkmış gelmiş, biz derste yer vardı aldık ama
sistemin bundan haberi yok, dolayısıyla kadının kredisi düşmedi."* The studio gave away a class it
was owed, and nothing in the system could put that right.

Reception adds her from the session's attendance panel. One transaction writes what happened, in the
order it happened: `reservation.booked` → credit **held** → `reservation.attended` → credit
**consumed**. Both halves or neither — a booking without its attendance would leave a credit held
against a class that is over and can never resolve.

The attendance is an **observation** (#11): a human is stating she was in the room, so it is
`reservation.attended` with a human source, never the `system` actor and never `auto_resolved`. Its
`minutesAfterStart` therefore reads in days, which is the truth about when it was recorded.

The owner's three decisions, and each is a refusal the code makes:

1. **Full class → refused.** If the room really held one more, raise the class's capacity first.
   Overfilling silently would make the occupancy report stop meaning anything.
2. **Thirty days.** Beyond that the instrument is a credit adjustment with a reason, not a rewritten
   past: a month that has been reported on should stay reported on.
3. **Reception + owner.** It happens at the desk and reception is who must fix it; every write
   records who did it.

Everything else is decided by the SAME functions the live path uses, so capacity, the category wall,
the service wall, credit availability and double-booking refuse exactly as they always do — a
parallel "past booking" decision function would be a second place for the invariants to be got wrong.
Backdating changes only what it must: the past opens (opt-in, so no caller reaches it by accident),
the studio's opening hours are not re-litigated (the class is its own evidence the studio was open),
and one NEW check appears because only backdating can trip it — **a package that started after the
class cannot pay for it.** The per-member reservation limits are deliberately skipped: they ration
what she may still book, and a class she has already attended cannot be rationed.

**OR-25 · Every pushed screen needs a way back.** (2026-08-02) Cüzdanım had no entry in the mobile
stack, so it fell through to `headerShown: false` — no header, no back button, and no tab bar
underneath it. The member opened her wallet and the app stopped. The mirror of it on the same day:
the Üyeliğim TAB passed `header`, which tells a screen a stack header is already above it, so it
skipped the top inset and ran up under the notch. **A screen either has a header above it or draws
its own; `Screen header` is a statement about what is above, not a style.**

**OR-26 · The trainer keeps her own row, and it now holds two of reception's screens.** (2026-08-03)
Owner: *"Bizim hocalar biraz da resepsiyona bakıyor, o yüzden tam resepsiyon olmasa da rezervasyon
ajandasını falan görsün."* Buse and Reyhan cover the desk in practice, so **Rezervasyon Ajandası and
Check-in** are theirs — with real rights, not a read-only view: they book, cancel, hold seats and take
entries. A screen whose buttons are all refused is worse than no screen, and that is a fault this
studio has already paid for twice.

What did NOT move, and why the trainer still has her own row rather than "reception minus a few
things": the members list (the studio's PII at large — she sees the names in HER classes, which is
what her craft needs), the till, the sales funnel, the reports, the analytics, the studio-wide
payroll, and the AI advisor. Each of those either reveals the business or hands her data she has no
work to do with.

One act inside a screen she now holds stays at the desk: **recording a class that already happened**
(OR-24). It consumes a credit and rewrites a day that has been reported on, and OR-24 named who may
do it. Widening the agenda is not a reason to widen that too — so it is not merely refused for a
trainer, it is not drawn for her.

**OR-27 · The scale's printout is a data source, and reading it is the one AI call that carries a
name.** (2026-08-05) Owner: *"pdf den alanları okuyalım, ölçümdeki o alanları biz otomatik dolduralım
ve isterse admin veya resepsiyonist kaydetsin, böylece data girişi pdf üzerinden olur daha güvenilir;
okunamazsa okunmadı deriz."* So: reception uploads the Tanita PDF, the model reads the numbers, **the
form is filled in and a human still presses Kaydet.** The model never writes a measurement — a misread
digit is caught by the person holding the paper, because what she is looking at is what is on her
screen. Manual entry stays, unchanged, for the day the printer has no paper.

Two consequences worth writing down:

- **The PDF is never stored.** It is read once and discarded. No bucket, no retention window, nothing
  to erase when a member asks to be forgotten. It is a data source, not an attachment — which is what
  the owner asked for after first considering an attachment field.
- **This is the exception to "PII never leaves for the model".** Every other AI call in this product
  tokenises the member's name before it goes out (⟦m1⟧). A printout cannot be tokenised before it is
  read: her name is on the sheet and the sheet is what we send. The prompt forbids returning it and
  nothing but numbers is ever kept, but the document itself does leave. The alternative is typing
  every reading by hand. **If that trade stops being acceptable, the feature comes out — the manual
  fields underneath it are the whole fallback.**

The comparison a member sees between her last two readings is computed from the STORED readings, not
from the PDF, and carries **no verdict** — owner: *"yorumlayacağımız bir şey yok aslında."* A member
who traded two kilos of fat for one of muscle must not be told she gained weight and therefore did
worse. Numbers and a direction; the trainer interprets, in person.

**OR-29 · Online satış: para gelir, üyeliği bir insan kurar.** (2026-08-05) The public sales page
(`/uyelik?s=<studio>`) already took card payments and granted the package unattended. It no longer
does. Owner: *"panelde admine dashboarda düşsün, buradan üyelik oluşturma ve paket ataması yapılır ve
üye ile ödeme eşleştirilir."*

So the PAYTR callback now stops at **paid**: the money is recorded, the membership is not. Reception
sees the purchase on the dashboard, says who the buyer is, and one press grants the package, attaches
the payment and sends the invite. What was given up is speed — the buyer used to have her package
seconds after paying. What was bought is that the studio meets a new member by name, and that a phone
already on the books is looked at by a person instead of matched by a machine (AD-40).

Three things that follow, and must survive any later change:

- **The pending list is meant to be EMPTY.** Every row is someone who has paid and has nothing. It
  sits above the day's checklist, turns amber after three hours, and vanishes when there is nothing
  waiting. If it is ever quietly hidden, the failure mode this whole design introduced goes unwatched.
- **One grant, two triggers.** A staff sale is granted by the callback, an online sale by reception,
  through the SAME function — so the two can never drift into granting different things.
- **The grant happens BEFORE the purchase is marked fulfilled.** A crash in between leaves the row on
  the list: visible and repeatable. The other order would hide a purchase that never got a package.

**The buyer is told what actually happens**, not "üyeliğin hazır": payment received, reception will
create the membership and send the invite, and the studio's own number to call — read from settings,
never typed into the code, because this page belongs to the product and not to one studio.

**Not built, on purpose: a basket.** A studio sells one package at a time; a cart means lines,
quantities and a second model of everything for a case nobody has had. Adding it later is easy.

**OR-30 · A member cannot cancel late, and never meets the words "geç iptal".** (2026-08-06) A member
cancelled the same 12:00 class twice within fifty-one seconds from her own phone, lost two credits,
then rang the studio to ask why. The system had applied the policy exactly as written. The policy was
the problem: her screen offered an "İptal" button with a warning underneath, and she read it as an
ordinary cancellation — which, from where she stands, is what it was.

Owner: *"bizde geç iptal falan diye bişey olmasın… üyeler bunu normal kredi iptali olarak görüyor
sonra kredim niye eksildi derler."* So the rule has two halves, and both are enforced, not hoped for:

- **Inside the cancellation window a member's own cancellation is REFUSED** — in the DOMAIN
  (`decideCancellation`, `selfService`), not by hiding a button. The reservation stays, no credit
  moves, and the app tells her to call the studio. It costs her nothing she had: if she does not
  come, the class resolves under the attendance default and takes the same single credit — but under
  an honest name, and after a phone call in which somebody could have offered her the seat back.
- **RECEPTION can still late-cancel.** A person at the desk can see the case in front of her and
  explain it; a member alone with a phone cannot. That asymmetry is the whole point.

**"Geç iptal" is the studio's accounting word.** On any member surface the label is "İptal edildi".
Asserted structurally in `apps/web/src/app/member-vocabulary.test.ts`, which also checks the desk
still has the distinction — so nobody can satisfy the test by deleting the concept.

The same incident exposed a second confusion, fixed with it: the reservation roster listed
`late_cancelled` members as participants while the session counter did not count them, so a panel
showed five names above a "5/8" that meant three bookings plus two seats held for guests. The roster
now lists `booked` / `attended` / `no_show` only — someone who cancelled is not on the class — and
the counter says its own split out loud when seats are held.

**OR-31 · One price. Cash, transfer and card are the same number.** (2026-08-06) — **superseded for
Fitness by [OR-38](#or-38); still in force for Pilates, hybrid and PT.** The studio used to
quote a cash list and add a KK/havale farkı on top — 10% on pilates and PT, a flat ₺1.000 on fitness.
Every surface then had to explain which number it was showing, and the member met whichever one she
happened to land on: the website printed the cash price, the checkout charged the card price, and the
gap between them was discovered at the payment step.

From today there is one number per package and it is the same in cash, by bank transfer, and on the
card. PAYTR is sent exactly that number.

**The surcharge MECHANISM stays and is zeroed as DATA, not deleted as code** (owner: *"kk farkı
sistemi kalsın ama hepsi şuanda 0 olacak"*). Every category carries an explicit `0` in Ayarlar ›
Ödeme, so the rule is visible and one number away from coming back — no deploy, no migration. Ripping
it out would be a one-way door for a pricing decision that may not be permanent. Everywhere that
compares the two prices already guards on `total !== cash`, so at zero the second number simply stops
being rendered.

**Instalments are the bank's business, and we say so.** The card offers a plan, PAYTR applies the
bank's vade farkı, and the studio quotes no rate because it sets none. Every buying surface carries
the same sentence, and the AI receptionist is told in the same breath never to invent an instalment
figure: *"taksit seçeneklerine göre vade farkı oluşuyor, ödeme ekranında net tutarı görebilirsiniz."*

The opening list (prices are DATA — this is the record of the decision, not the source of the
numbers): Pilates 8 Ders ₺5.000 · Fitness 3 Aylık ₺9.000 · 6 Aylık ₺14.000 · 12 Aylık ₺22.000 (new).
**Pilates 16 and 24 Ders are no longer sold and carry no price** — deactivated rather than left on a
shelf at a number nobody honours. Written by `pnpm setup:single-price`, through the product's own
domain path, so each change is a `product.updated` event.

**The hybrids were re-derived rather than raised.** (approved 2026-08-06) Their old prices had no
formula in them: pilates was always charged at list, but a fitness entry cost between ₺325 and ₺525
depending on which bundle it sat in — four bundles, four arithmetics. Raising them would have raised
the inconsistency too. Two anchors now, both read off the single-price list: **a pilates lesson =
₺625** (5.000 ÷ 8, and the 4-Ders package independently agrees) and **a fitness entry = ₺400**, chosen
so ten entries equal one unlimited month — which makes the boundary explain itself and stops the two
products competing. The three-month bundle takes a further −10% for the commitment. Result: ₺4.500 ·
₺5.500 · ₺6.500 · ₺18.000. The first is the owner's own number, not the formula's (₺4.100 would have
been a price CUT inside a general increase) and is marked as such in the script.

**A price change never reaches a sale already made.** An entitlement carries its own
`productSnapshot` — name, category, grant, listPrice, serviceIds, package rules — frozen at purchase,
and a payment records what was actually agreed. Editing the catalogue tomorrow cannot rewrite a right
someone already paid for, which is why repricing needs no migration and no member communication about
the past (owner: *"geçmişte bu paketleri alanları dokunma"*).


<a id="or-38"></a>
**OR-38 · Fitness has two prices again, and the gap is a number, not a rule.** (2026-08-18) The
August campaign prices the three fitness packages differently in cash and on the card: the gaps are
₺1.000, ₺1.250 and ₺2.500 — 11,8 %, 9,8 % and 12,8 %. Neither a fixed amount nor a percentage fits,
so no category rule can express it, and OR-31's zeroed mechanism cannot carry it.

So a product may now carry **its own cash price** (`product.cashPriceInKurus`, editable in Paketler ›
ürün formu, empty by default). When it is set, `priceInKurus` is the **card** price and the field is
the cash one; when it is empty the product is unchanged and the category rule still derives the card
price from the base. `productPrices()` is the single place that knows which arrangement applies, and
every surface reads it — desk sale, mobile app, marketing site, public price API, WhatsApp assistant.
A product with one price returns both figures equal, so those surfaces keep showing one number.

**The desk sale form pre-fills the CASH price** and adds the difference back for a non-cash method.
The alternative — pre-filling `priceInKurus` — would have overcharged every cash sale of a fitness
package by the campaign gap on the day the prices changed.

**Instalments are still the bank's business (OR-31), with one exception the studio pays for itself:**
12 Aylık is sold as *peşin fiyatına 3 taksit* — the member pays no vade farkı and the price does not
change. 3 and 6 Aylık go to six instalments with the vade farkı applied by the payment institution.
The interest-free arrangement lives in the PAYTR merchant panel (Peşin Fiyatına Taksit + Alt Limit),
not in this repository — **owner confirmed it configured and live on 2026-08-18**. The studio's own
`maxInstallments` was raised 3 → 6 so the six can be offered at all.

**Nothing in this repository can verify that setting, and nothing will warn you when it changes.** It
is the one part of the advert's promise that lives outside the system: if somebody switches it off in
the PAYTR panel, the checkout quietly starts quoting a vade farkı on a package advertised without
one, and the first sign will be a member arguing at the desk. Whoever ends the campaign should turn
it off deliberately, in the same hour they empty the AI's campaign note.

**What the assistant is told, and where it comes from.** Prices are read live from the catalogue, as
always. What to *do* with them — push 12 Aylık, name the interest-free instalments, mention limited
capacity once without pressure, offer remote registration — is owner-editable text in Ayarlar › AI
Ayarları › **Güncel kampanya**, and it deliberately contains **no numbers**: a price repeated there
would be a second source of truth that goes stale the day the owner edits the first. When the
campaign ends the owner empties that one field; nothing is deployed.

<a id="or-39"></a>
**OR-39 · A legal text is versioned, and a version is never edited in place.** (2026-08-18) Every
contract, notice and consent text carries a version string in `apps/web/src/lib/legal.ts`. When a
customer accepts one, the version is what gets stored — on the payment intent at acceptance, on the
member as `legalConsents` at fulfilment.

**Why it is a rule and not a convention.** A consent that does not name a version proves nothing.
"She accepted the terms" stops meaning anything the moment the terms are edited: the text she agreed
to no longer exists anywhere, and the record points at whatever is current. So changing the wording
of a legal page means bumping its version **in the same commit**, and a version that somebody has
already accepted is frozen — you add a new one, you do not correct the old one.

**What the texts may say.** Only what the software actually does. Before these pages were written the
codebase was audited against the brief, and three things in the brief were not true of the system:
there is no TC kimlik field, no address field, and no accounting or e-fatura integration. None of
them appear in the KVKK notice. The cancellation window is stated as the **6 hours the code
enforces**, not the 12/6 time-of-day split the brief asked for — the owner chose to match the text to
the system rather than promise a behaviour that does not exist yet (*"metne 6 saat yaz, kodu
değiştirme"*). If that rule ever changes, the code changes first.

**Reformer 16 and 24 Ders are named in the contracts** at the owner's instruction, though both are
currently deactivated and carry no price. They cannot be sold until he sets prices; the Ön
Bilgilendirme Formu is generated per package, so it will be correct the moment they are.

<a id="or-40"></a>
**OR-40 · `pnpm check` cannot see a `'use server'` violation. Run the real build.** (2026-08-18)
App Hosting rejected every push for two hours and nine minutes while the gate stayed green:
`SEGMENT_LABEL` and `SEGMENT_KEYS` had been exported from a `'use server'` file, which may export
**async functions and nothing else**. TypeScript accepts it, eslint accepts it, dependency-cruiser
accepts it, and `next build` fails with *"A 'use server' file can only export async functions, found
object"*.

The cost was not the outage — the panel kept serving the old revision — it was the **silence**. A
notification fix shipped that morning never went live, the owner tried to use it, and the failure
looked like a bug in the feature rather than a deploy that had never happened. OR-15 already said the
gate does not run `next build`; this is what that costs in practice.

**So: touch a `'use server'` file, run `pnpm --filter web build` before pushing.** Values belong in
`lib/`, actions belong in `server/actions/`, and the two do not mix.

<a id="or-41"></a>
**OR-41 · Both payment providers stay. The owner picks one, and everything reads that pick.**
(2026-08-19) TAMI was approved and PAYTR is not being retired. Ayarlar → Ödeme Sağlayıcısı Ayarları
carries the choice; `paymentProviderFor` resolves it and every write path goes through that one
function. A payment intent records the provider it was **minted under**, so switching providers never
strands a payment already in flight — the link a member is holding still completes on the provider
that issued it.

**One refusal is load-bearing and stays:** TAMI cannot be activated without the JWK (`K`/`Kid`).
Without it a checkout still mints and she still pays — we simply cannot establish that she did, so
nothing credits her. The settings action refuses that state rather than warning about it, because a
warning is something a tired person clicks past at 19:00 on a Friday.

**TAMI has no sandbox for us.** Production credentials answer `errorCode 4003` against the sandbox
host; the merchant panel issues production keys only. TAMI testing therefore happens in production
with small amounts, and that is a deliberate accepted cost, not an oversight.

<a id="or-42"></a>
**OR-42 · A failure the user cannot see is worse than the failure.** (2026-08-19) Four separate
silences cost an afternoon, and none of them were the feature that was being built:

- `<Toaster />` was mounted only in the `(staff)` layout, so every error on the two **customer-facing
  payment pages** was raised and rendered nowhere. A buyer whose checkout was refused saw a page that
  simply did nothing.
- A refused checkout logged nothing server-side, and the payment adapter reduced the provider's
  answer to an HTTP status while discarding a body that named the actual cause.
- `successUrl` pointed at a page that had never existed, so members who paid by card were redirected
  to the staff login — live on PayTR for weeks, noticed only by accident.
- The way into the payment settings was a button named after one of the two providers behind it.

**So: any surface a CUSTOMER can reach must be able to show an error.** A public page that calls
`toast.error` without a `<Toaster />` is not a small bug — it is a payment failure with no symptom.
And an adapter that hides the provider's own error code makes every future failure a research
project. When something "does nothing", suspect the reporting before the logic.
**OR-32 · A price we came down on is a DISCOUNT, never a debt.** (2026-08-06) The single-price move
(OR-31) raised every package, and the studio still comes down for individual members — a ₺5.000
pilates package sold to a regular for ₺4.200. Recording that as ₺4.200 collected against a ₺5.000
sale left ₺800 open: a balance the member does not owe, sitting in her cari hesap and on the owner's
"to collect" list forever. Owner: *"800 tl borç yazamamalı, 800 tl indirim yapıldı borçsuz tahsilat
yapılacak."*

The ledger was already built for this and nothing had ever used it: `Sale.discounts`, with
`total = gross − Σ discounts`. What was missing was a field at the desk. Three decisions the owner
made with it:

- **Only the owner may discount.** Enforced in the Server Action — the same place the catalogue's
  write rule lives (AD-46) — because it is an authorisation question, not a domain one: the ledger's
  job is to make the arithmetic true, not to know the studio's staffing. A discount from anyone else
  is **refused, not dropped**; dropping it would record the sale at full price with less money
  against it, which is the exact bug this exists to prevent. Reception sells at the list price.
- **The reason is optional**, defaulting to `gift`. The one exception is not ours: `manual` requires
  a note in the DOMAIN (I-36 — "a discount without a reason is a hole"), so the form offers that
  reason only together with the note.
- **The line keeps the LIST price.** Collapsing the discount into a lower `unitPrice` would settle
  the sale just as well and lose the fact that a discount was ever given. Gross stays ₺5.000, the
  discount stays its own ₺800, and "we came down on the price" never becomes indistinguishable from
  "we sold a cheaper package". A discount is an AMOUNT, never a percentage re-evaluated later (I-34).

History was checked before shipping it: five open balances, none of them a disguised discount, and
**zero discounts recorded in the system's entire history** — the rule was born with the price rise
rather than papering over anything.

**It also applies AFTER the sale.** (2026-08-07) The sale-time field could not reach the commonest
case at the desk: reception sells at list, takes what the member brought, and the rest is agreed away
afterwards. Within a day of shipping, a ₺5.000 package with ₺4.200 collected was sitting at ₺800
"debt" for exactly this reason.

Üye › Paket › Düzenle now offers **İndirim Uygula** beside Tahsilat Al, owner-only, and it does the
same thing the sale-time one does: the sale keeps its `gross`, gains a discount, and settles. Two
refusals matter — a discount **larger than what is still owed** (forgiving money already in the till
is a REFUND, a different act with cash going back), and `manual` with no note.

Editing the agreed price down still works and still closes the balance — but it destroys two facts
while doing it: what the package costs, and that anything was given away. **A studio that cannot
count what it discounted cannot decide whether to keep doing it.**

**OR-33 · The door observes; the member declares. They are never added together.** (2026-08-06) The
member app now lets her tick off each exercise in her programme day and finish the day, with sets,
reps, weight and a note. That is a SECOND "I trained" signal beside the one the studio already has —
`member.checked_in`, written at the door — and the two will disagree constantly: she trains and
forgets to tick; she ticks at home.

So they are separate events, separate counters, and never summed (#11 — a presumption is never
written down as an observation):

- **check-in = the studio's observation.** Attendance, occupancy, continuity, the churn signal, and
  every renewal decision read from this and nothing else.
- **`workout.day_completed` = the member's declaration.** Programme progress only.

They meet in exactly ONE place: the desk's adherence view, side by side and labelled, because the
GAP is the signal. "Six workouts ticked, nine days since she was last in the building" is a phone
call; summing them would destroy the only thing worth knowing.

Three decisions the owner made with it:

- **The cycle is walked in order** — 1 → 2 → 3 → 1, no skipping and no repeating the day she just
  did (*"sıralama atlamaya izin yok"*). Refused in the DOMAIN, not by hiding buttons: `nextDayOrder`
  is derived from her completed logs rather than stored, so it cannot drift and a replayed request
  cannot jump ahead.
- **The programme's numbers are placeholders, not values.** An untouched field stores `null`, meaning
  "done as prescribed" — the common case costs zero taps, and only a DIFFERENCE is recorded.
- **The note is read by the trainer, and she is told so** under the field. A note she believes is
  private and a note she knows Işıl reads are different notes.

**What the member is never shown is what she MISSED.** No "bu hafta sadece 2 gün geldin" — it reads
as an accusation to someone who had a reason the app cannot know, and the app she feels judged by is
the one she stops opening. Only what has accumulated ("3. turdasın · toplam 11 antrenman"). The gap
belongs on the staff screen, where a human can pick up a phone. Same rule as the motivation line.

**OR-34 · The turnstile is a door, not a decider.** (2026-08-07) The studio is fitting a Perkotek
S150 — a dry-contact turnstile with no reader, no network and no opinion: it waits for "open" and
turns once. Every decision stays here.

**How it works.** A small screen beside the arm shows a six-digit code that the device asks us for
every few seconds. The member scans it with her phone, the app asks whether she may cross, and we
answer from her packages, her freeze and her balance. The owner chose this over a reader because it
is what the gyms he uses do, and because the member already knows the gesture.

The rules that make a screen in a public corridor safe, all of them in the DOMAIN rather than in a
screen that happens to refresh:

- **The code lives 45 seconds.** A photographed code must be worth nothing a minute later.
- **It is single use**, spent in a TRANSACTION — two phones pointed at the same screen in the same
  second produce one winner and one `qr_used`. Read-then-write would let both in.
- **It is bound to its device.** A code minted at one door never opens another.
- **The code is spent BEFORE the check-in is recorded.** If the two race, the failure we want is "the
  door did not open" — one rescan — never "two people crossed on one code".

**It emits `member.checked_in`, not a new event type.** The architecture wrote this rule down before
the hardware existed: *"a reception tap, a QR scan, and a 2027 turnstile all emit
`member.checked_in` — `method` is metadata"* (AD-18). `method: 'device'` had sat unused since the
first commit; today it is used. The same `recordCheckIn` runs, so occupancy has one arithmetic and
one debounce.

**The device is a principal** (#5): its own id and secret, `actor: { type: 'device' }` on every
crossing. When the log says the door opened at 07:14 it names the door, not whichever receptionist
was signed in. Only the secret's SHA-256 is stored — a key readable from the database is a key
everybody who reads the database has, and this one opens a physical door.

**Direction: the arm wins.** Presence infers it (inside ⇒ leaving), but the S150's direction output
is wired in, and what the arm DID beats what we assumed she meant. That wire is what repairs a
drifted presence.

**Reception can open it by hand** for a guest, a Multisport visitor or a dead phone. That records
*who opened it* and *nothing about a member* — a guest is not a check-in, and pretending otherwise
would put a stranger into occupancy and into somebody's attendance.

**Known limit, accepted by the owner:** the code is on the door but the identity is on the phone, so
a member can hand her phone to somebody. A reader would move identity through the turnstile and close
that. The mitigation is the 45-second life; the decision was: the gyms do it this way, and it works.

**OR-35 · A training programme belongs to fitness and PT members only — enforced on the WAY IN.**
(2026-08-08) A pilates-only member trains in a class, led by a trainer; what she wants tracked is her
MEASUREMENTS. The owner settled this on 2026-08-06 and it shaped the member app: she never meets the
word "Antrenman", not as a tab and not as an empty state.

But it was only ever enforced where the data is DISPLAYED. The app hid the tab while the panel
happily assigned a programme anyway — and one was, to a member holding a single Reformer package.
**A rule that lives only on the read side is not a rule; it is a preference the next screen ignores.**

Now one function answers it, and both sides call it: `mayHaveProgram`. The two doors that create a
programme (`createProgramAction`, `assignTemplateAction`) REFUSE, and the panel hides the buttons and
says why. Hiding alone would not have been enough — a button that is merely absent is a button a
second screen still presses.

**The escape hatch is deliberate:** a member who already HAS a programme keeps it and may be given
another. Nothing granted is taken away by a rule written afterwards.

The audit that followed found six programmes without a fitness/PT package, and only **two** were the
bug: four belonged to fitness members whose package had EXPIRED, and their programme must be waiting
when they renew. The two real ones were **archived, never deleted** — deleting would erase the
evidence of the bug being fixed.

**OR-36 · Nothing may happen to Pilates Fitness by Işıl's DATA or her WORKING CODE.** (2026-08-09)
Said at the start of the productisation work. That studio retired its old system on 2026-07-27; this
panel is the only one it has, and every member, package, credit and payment it has recorded since
lives in one place. Productisation is for the *second* customer — the first customer's records and
her working day cannot be its cost.

The rule is about **harm, not motion.** Shipping is normal and expected; regression and data damage
are not. Concretely:

- **Her data is never written to for our convenience.** No setup script, no break-glass, no console,
  no migration, no batch, no "small correction" to make a new feature fit. Reading is fine and
  encouraged. Corrections to her records happen only when *she* needs them, through the domain, with
  a `reason` — never as a side effect of platform work.
- **Nothing of the platform's is attached to her settings.** This is why `studyoasistan.com` was NOT
  added to the nightly watchdog: that document lives under her studio, so monitoring the platform's
  own domain would have meant writing into a customer's configuration (DEBT-042).
- **What works today still works tomorrow.** A change made for another customer must not alter her
  panel's behaviour. New behaviour sits **behind a per-studio setting** whose value for `retro` is
  empty, so her side keeps doing exactly what it did.

**Deploying is not the risk; breaking is.** One code base was chosen deliberately
(`PRODUCT-ROADMAP.md` §2), so Faz A's code — the per-studio WhatsApp number, the e-mail sender,
`studio:new` — runs on her panel the moment it ships. That is fine, and reading this rule as "never
deploy" is reading it wrong. The existing deploy discipline still applies for its own reasons: at
night when the studio is open, because every deploy breaks whatever tab is already loaded (see the
Traps below), and "did it deploy?" is answered from Cloud Run's traffic split, never a guess
(OR-17). On a day the studio is closed, that constraint simply is not in play.

If a piece of Faz A cannot be built without touching her data or changing her behaviour, it stops
and the owner decides.

**OR-37 · A payment is NEVER matched to a passive subscription.** (2026-08-13) Said in these words
after it cost a morning: *"pasif aboneliğe hiçbir zaman link ve sanal pos ödeme eşleştirilmez."*

**What happened.** A member was sold a hybrid at 10:10 and a payment link went out. At 10:14
reception cancelled the packages — the member had changed her mind about something — and at 10:15
sold the same hybrid again, with a fresh link. At 10:18 PAYTR reported the second link paid, and the
money landed on the FIRST sale: the one whose packages no longer existed. Her live packages sat on
an unpaid sale, so a member who had just paid ₺5.000 showed as owing ₺5.000.

**Nothing was broken in the callback.** It did what it was written to do — `collect` clears the
member's debt oldest-first, and both sales were open. The gap is that **cancelling a package does
not cancel its sale**, so reception's entirely reasonable "cancel and redo" left an orphan: an open
sale with no live packages, older than the real one, first in line for any money that arrived.

**The rule.** Money never settles against a sale whose packages are all cancelled — not from a
payment link, not from Sanal POS, not from any automatic matching. If the only open sale is such an
orphan, the payment stays unallocated and says so, which reception can see and act on. An
unallocated payment is a question; money attached to a dead sale is a wrong answer that looks
right — and it looks right on the member's screen, which is where she reads it.

**How it is enforced, since 2026-08-14.** A payment link created for a package now CARRIES that
sale. `createPackageLinkSaleAction` passes the real `saleId` from `sellPackage` into the payment
intent — it used to fabricate a `sal_<random>` that matched nothing, which is why the callback had
nothing to go on and could only guess. Both callback copies read it and pass `allocateTo` to
`collect`, which settles that sale and stops. `allocateTo` had been declared on `CollectInput` for
some time and was never implemented: a caller could pass it and silently get oldest-first anyway.

A named sale that is cancelled, or is not this member's, is **refused** (`allocation_target_invalid`)
rather than falling back to oldest-first — the fallback is the bug. A surplus stays unallocated as
member credit (I-33) instead of spilling onto another sale.

Unchanged on purpose: a collection with NO named sale still pays oldest debt first, because that is
what reception means by "bakiyesine yaz". Covered by
`packages/core/src/modules/finance/application/collect-allocation.test.ts`, refusals included.

⚠️ **The residual hazard is manual collection.** A link now cannot land on an orphan, but reception
collecting from Cari Hesap by hand still pays oldest-first and an orphan sale is still first in line.
Closing that needs the decision below.

**What this does not decide.** Whether cancelling the last live package should also cancel its sale
is the deeper question and is deliberately left open: a sale can carry several packages (a hybrid is
one sale, N entitlements) and non-package lines, so "the sale is dead now" is not always true when
one component is cancelled. Until that is decided, the orphans remain — which is one more reason the
suspicious-transaction screen the owner asked for on the same day has something real to show.

---

**OR-47 · Eğitmen sisteme giriyor: üyenin ADI ve ANTRENMANI evet, TELEFONU ve PARASI hayır.** (2026-08-30)

Owner eğitmenleri sisteme aldı. Görecekleri: rezervasyon ajandası, üyelerin ad-soyadı, antrenman
bilgisi (ekleme/değiştirme/görme), ölçüm, ve **aktif** paket. Görmeyecekleri: **telefon**, **geçmiş
paketler**, ve stüdyonun parasına dair her şey — kasa, cari hesap, ödeme, fiyat.

**Resepsiyonun üye kartı bu ekran OLAMAZ, ve bu bir tercih değil.** `/members/{id}` başlığında
telefonu, sekmelerinde Cari Hesap · Cüzdan · Belgeler · paket geçmişini taşıyor. O kapıyı eğitmene
açmak, owner'ın "göremesin" dediği her şeyi aynı hareketle vermek olurdu. Bu yüzden ikinci ve dar bir
ekran açıldı: `/trainees`.

**Sınır ekranda değil, sorguda.** `server/trainee-query.ts` göstermediği alanı **okumaz** — telefon
tarayıcıya hiç gitmez, sayfa kaynağında da ağ sekmesinde de yoktur. CSS ile gizlenen telefon,
gizlenmiş telefon değildir. `server/trainee-boundary.test.ts` bunu yapısal olarak tutuyor: bu
dosyalara `phone`, `balanceDue`, `priceAgreed`, `payment` ya da herhangi bir `Kurus` girerse
`pnpm check` düşer. Kural, altı ay sonra "eğitmen ders değişikliği için arasın diye telefonu da
koyalım" cümlesini durdurmak için var — kimsenin kasım ayında hatırlamadığı kural, aralıkta yoktur.

**Hangi üyeler: HEPSİ.** (owner'ın kararı; alternatif "sadece kendi derslerindekiler" idi.) Dersi
devralan hoca anında çalışabiliyor. Bedeli açıkça söylendi ve kabul edildi: stüdyonun üye **isimleri**
artık üç hesapta daha okunabilir. Para ve telefon değil — isim.

**Owner'ın panelinde yok, kasten.** Owner'da zaten zengin olan `/members` var; ikinci bir "Üyeler"
aynı odaya iki kapı demek. Eğitmen görünümünü, Derslerim'i kontrol ettiği gibi kendi eğitmen hesabıyla
girerek görür (2026-07-16 düzeni).

Yazma yetkisi zaten hazırdı — program, şablon, ölçüm action'ları 7. Fazdan beri
`['owner','trainer','platform_admin']`. Eksik olan yetki değil, **ekrandı.**

---

**OR-48 · Toplu gönderim ÖNİZLEMESİZ yapılmaz. Ve her sayı açılabilir olmalı.** (2026-08-31)

Owner Stüdyodan ekranına iki şey istedi, ve ikisi de aynı şikâyetin iki yüzü: **rakamı görüyorum,
insanları göremiyorum.**

**1 · "Gönder" artık göndermez.** Eskiden "173 üyeye gönder" düğmesi basıldığı anda 173 geri
alınamaz mesaj yolluyordu; arada duran tek şey, owner'ın ekranda zaten gördüğü sayıyı tekrar eden bir
`confirm()`'di. O bir kontrol değildir. Artık düğme **kimin ne alacağını sunucuya sorar**, gösterir,
ve gönderim ikinci ve bilinçli bir onaydır.

**Önizleme kuralları yeniden yazmaz — aynı fonksiyonları çağırır.** Kitleyi `resolveAudience` ile
çözer (gönderimin kullandığının aynısı), kanalları `selectChannels` ile hesaplar (pipeline'ın saf
fonksiyonu), aynı `marketing` kategorisi ve aynı kanal geçersiz kılmasıyla. Kuralın ikinci bir kopyası
olsaydı, ilk değişiklikte önizleme **var olmayan bir gönderimin** önizlemesine dönerdi — ve hiçbir şey
kırılmadığı için kimse fark etmezdi. `engagement-preview.test.ts` bunu yapısal olarak tutuyor.

**Şaşırtan sayı toplam değil, erişim.** 173 üyeye "Sadece e-posta" seçilirse **23 kişiye** gider,
çünkü 23'ünün e-posta adresi var. Eski düğme 173 diyordu ve stüdyonun bunu öğrenmesinin bir yolu yoktu.
Önizleme kanal kanal kaç kişi + ulaşılamayanların **sebebini** gösterir (izin yok · adres yok · üye o
kanalı kapatmış), çünkü bastırılmış bir kampanya sessiz olamaz.

**2 · Her kitle sayısı tıklanabilir.** "Sürekli iptal edenler (9)" — dokuz kim? Açılamayan sayı,
üzerine hareket edilemeyen sayıdır.

**3 · Elle üye grupları.** Buradaki her kitle bir KURALDAN hesaplanır; bazı kitlelerin kuralı yoktur
(Salı 10:00 grubu, arkadaşını getirenler). Onlar elle seçilir ya da hiç var olmaz. Gruplar
segmentlerden **ayrı satırda** durur, çünkü ikisi farklı şeydir: segment her açılışta yeniden sorulan
canlı bir soru, grup donmuş bir liste. Bayatlamış bir segment hatadır; bayatlamış bir grup sadece
güncellenmemiş bir listedir. Ayrılan üye gönderimden **düşer**, ve ekrandaki sayı da onunla düşer.

---

**OR-49 · Personele davet linki ÜRETİLİR, e-postayla gönderilmez.** (2026-08-31)

Üç eğitmen hesabı haftalardır duruyordu ve **hiçbiri hiç giriş yapmamıştı**. Sebebi kayıt değil,
onboarding: bir meslektaşı sisteme sokmak, owner'ın geçici bir şifre uydurup sözlü iletmesi demekti.
Üstelik üç adresten ikisi henüz mail almayan `@pilatesfitnessbyisil.com` kutuları — Firebase'in kendi
"sıfırlama e-postası gönder" akışı daveti boşluğa postalardı.

Bu yüzden link **üretilir, gönderilmez**: owner kopyalar ve personeliyle zaten nasıl konuşuyorsa
öyle iletir. Kutunun çalışması gerekmez.

**Geçici şifreden daha iyi olmasının sebebi kolaylık değil: owner şifreyi hiç öğrenmez.** Paylaşılan
geçici şifre aylarca yaşar, tekrar kullanılır, ve bir WhatsApp konuşmasında öylece durur. Burada
meslektaş kendi şifresini belirler ve link kendiliğinden geçersizleşir.

Kapılar: sadece owner · sadece **bu stüdyonun** personeli (yoksa istenen her uid için link basardı) ·
**pasif hesaba link yok** — link erişimdir, pasif meslektaş tam da erişmemesi gereken kişidir.

---

**OR-50 · Dondurma ileri tarihe planlanabilir. Hak aşılabilir — ama sebepsiz aşılamaz.** (2026-08-31)

Owner iki şey istedi:

**1 · Başlangıç ve bitiş tarihi.** *"O tarihlerde dondurma işlemi yapabilsin."* Üye 31 Ağustos'ta
"5–15 Eylül yokum" diyor. Eskiden masa onu ancak BUGÜN durdurabiliyordu; bunu onurlandırmanın tek
yolu 5 Eylül'de birinin hatırlamasıydı — yani olmuyordu, ve üye gelmeyeceği söylenen günlerin parasını
ödemeye devam ediyordu.

**Planlanan dondurma, dondurma DEĞİLDİR.** Üye pencere başlayana kadar **aktif** kalır ve derse
gelebilir. Hiçbir tarih planlama anında oynamaz — uzatma yine çözülünce, üyeliğin gerçekten durduğu
günler kadar ödenir. Üç ayrı olay var çünkü üç ayrı günde üç ayrı şey oluyor: `freeze_scheduled`
(masa pencereyi kaydetti) · `frozen` (o gün geldi ve durdu) · `freeze_schedule_cancelled` (üye
vazgeçti, hiçbir şey donmadı). Bunları tek olaya indirmek, kaydın stüdyonun NE ZAMAN hareket ettiği
konusunda yalan söylemesi olurdu.

**Süpürücü gecikirse pencere yine söz verilen günde başlar**, süpürücünün uyandığı günde değil.
Stüdyo söylediğini borçludur, zamanlayıcısının becerdiğini değil.

**2 · Hak aşımı artık sessiz değil.** İnisiyatif 31 Temmuz'dan beri serbestti ([[OR-21]] hattı) ama
kayıt sadece KAÇ gün aşıldığını tutuyordu, NEDEN'i hiç tutmuyordu. Artık hakkı aşan işlemde zorunlu
bir sebep kutusu çıkıyor ve ekran ne olacağını açıkça yazıyor: *"Bu işlem paketin 7 günlük dondurma
hakkını 3 gün aşıyor. Sistemde dikkat çekecek ve kayda geçecektir."*

**Sebep DOMAIN'de zorunlu, formda değil** (`freeze_override_reason_required`). Sadece ekranın
uyguladığı kural, aynı action başka bir yerden çağrıldığı gün biter.

**Sebebin kendisi olaya YAZILMAZ, duruma yazılır.** `note` ile aynı sebep (#6): "ameliyat sonrası"
kalıcı bir kayda düşerse kimse geri çıkaramaz. Olay `overageDays` taşır — owner'ın gerçekten
soracağı şey odur: *"kendi şartlarımızı ne sıklıkla, kimin için aşıyoruz?"*

**Kural iki yönlü.** Pencerede dersi olan üye dondurulamaz — ve pencere planlandıktan sonra o
aralığa ders de alınamaz. İkincisi ilk turda atlanmıştı: owner "bilerek yapmadığın şeyi anlamadım"
diye sorunca anlatmak, ucuz yolu görmemi sağladı. Pencere entitlement'ta **iki biçimde** duruyor —
kayıt olan tarihler, ve kıyaslanabilir olan anlık karşılıkları. Çevrimi saat dilimini zaten bilen
Server Action bir kez yapıyor; `isEligibleForService` iki sayı karşılaştırıyor ve saat diliminden
habersiz kalıyor. **Hiçbir çağrı yeri değişmedi** — rezervasyon, bekleme listesi, tekrarlayan
rezervasyon ve üye uygulamasının ajandası dördü de otomatik miras aldı.

Aynı bilginin iki kopyası, ve gerekçesi hız değil **doğruluk** — CLAUDE.md'nin "mimari" ile "kılık
değiştirmiş borç" arasına çektiği çizgi tam burada. Ayrıntı ve kanıt: [`DEBT-037`](DEBT.md).

---

**OR-51 · Toplu gönderim DURDURULABİLİR olmalı, ve nerede kaldığı görünmeli.** (2026-08-31)

Resepsiyon pazartesi motivasyon mesajını **tüm listeye** gönderdi, bekledi, uzun sürdüğünü düşünüp
"iptal etti" — yani ekranı kapattı. **İptal edecek bir şey kalmamıştı:** gönderim 16:43:18'de
başlamış, 16:46:56'da bitmişti. 154 üyeye WhatsApp gitti, 174 uygulama içi, 20 e-posta; tek bir hata
bile yok.

İki ayrı kusur, ve ikincisi daha sinsi: **(1)** durdurma yoktu, **(2)** durdurulacak bir şey olup
olmadığını öğrenmenin de yolu yoktu. Ekranı kapatmak sunucudaki döngüyü durdurmaz — gönderim hiçbir
zaman o sekmede değildi.

**Çözüm: gönderim kendi kaydını açar.** `engagementRuns/{opId}` belgesi hem **kumanda** hem
**kayıttır**: döngü ilerledikçe oraya yazar ve her beş üyede bir "durduruldum mu" diye okur. Ekran o
belgeyi 1,5 saniyede bir sorar; **Durdur** ise `cancelling` yazar. Sekme kapansa gönderim devam eder
ve ekran tekrar açıldığında onu bulur.

**Durdurma ÖLDÜRMEZ, RİCA EDER.** Uçmakta olan bir mesaj geri alınamaz — mesaj ya çıktı ya çıkmadı.
Ekran "durduruldu" demeden önce döngünün gerçekten durmasını bekler; arada "durduruluyor…" der.
*Bitmeden bitti demek, bu ekranın söylememek için var olduğu yalandır.*

**Sonuç sayıyla söylenir:** *"Gönderim durduruldu — 134 üyeye gitti, 40 kişiye gönderilmedi."* Kuru
bir "durduruldu", cevaplaması gereken soruyu davet eder.

Beş üyede bir kontrol bilinçli: her üyede okumak, mesaj başına bir okuma daha demek — cevabı neredeyse
hep "hayır" olan bir soru için gönderim maliyetini ikiye katlar. Üye başına ~1 saniyede bu, düğmeye
basmakla durması arasında ~5 saniye bırakır.

**Bilinen sınır:** gönderim hâlâ tek bir uzun istek. 174 kişi 3,5 dakika sürdü; liste 600'e çıkarsa
istek zaman aşımına uğrayabilir. O gün olduğunda **yarım kalan gönderim sessiz olmaz** — kayıt
belgesi `running`'de asılı kalır ve nerede durduğunu söyler. Gerçek çözüm (kuyruk + arka plan işi)
o gün gelir; bugün gereken şey görünürlüktü.

---

**OR-52 · Bitiş tarihi ileri alınan paket CANLANIR. Kendisiyle çelişen kayıt yazılamaz.** (2026-08-31)

Işıl iki üyenin bitiş tarihini 7 Eylül'e aldı, kaydetti — ikisi de **pasif** kaldı. Biri kapıda QR
okuttu, sistem "pasif" gösterdi.

**Sebep:** `decideAmend` tarihi taşıyordu, **duruma hiç dokunmuyordu**. Başka bir yol da yoktu:
`decideReactivate` yalnızca `cancelled` kabul ediyor ("expired terminaldir"), `decideExtend` aktif
olmayanı reddediyor. Sonuç: **kendisiyle çelişen bir kayıt** — "süresi doldu", ama bir hafta daha
geçerli — ve rezervasyon yapamayan iki ödeyen üye.

**Asıl kusur eksik canlandırma değildi.** Hiçbir kuralın üretemeyeceği ve hiçbir ekranın
açıklayamayacağı bir durumu üreten bir kaydın **kabul edilmesiydi.**

**Kural, hangi alanın değiştiğine değil ORTAYA ÇIKAN DURUMA bakar.** "Süresi doldu" ama tarihi
gelecekte olan bir kayıt, oraya nasıl geldiyse gelsin çelişkilidir; sebebi yazılmış her bilinçli
düzenleme onu onarmak için doğru andır. (İlk yazdığım hâli "validUntil değişti mi?" diye soruyordu —
o zaman **zaten bozuk olan kayıt** hiçbir zaman onarılamazdı, çünkü aynı tarihi tekrar kaydetmek bir
değişiklik değildir.)

**KREDİLİ paket REDDEDİLİR.** Süre dolarken kalan dersler yanar (`decideExpire`). Sadece tarihi ileri
almak, **dersi olmayan "aktif" bir paket** bırakır — reddetmekten kötüdür, çünkü düzelmiş görünür ve
kimse bir daha bakmaz. Ekran ne olduğunu söyler ve ne yapılacağını önerir.

**DARALTILDI (owner, 2026-10-08) — reddedilen "kredili paket" değil, İÇİ BOŞ pakettir.** Burçin Göknil
Kaya'nın 8'liği bir hafta erken başlatılmıştı; owner tarihi düzeltmek istediğinde tarama 3 dersini
çoktan yakmıştı ve kural onarımı toptan reddediyordu. Ekranın kendi önerisi ("Kredi düzenle ile kalan
dersi belirleyin") de çıkmaz sokaktı: dersler geri geliyor, paket yine canlanamıyordu. Owner'ın kararı:
*3 dersi geri ver, paketi canlandır.* Kural artık `available < 1` iken reddeder. Dersler önce **kayıtlı
bir düzeltmeyle** geri verilir (`entitlement.adjusted`, `restored` +n — `expired` sayacı SİLİNMEZ), sonra
tarih ileri alınır ve paket süreli paketin yolundan canlanır. Sıra önemli ve masada da aynı: önce Kredi
düzenle, sonra tarih.

**Canlanma AYRI bir olaydır** (`entitlement.reactivated`), `amended` içinde bir alan değil. "Sönmüş
bir üyeliği ne sıklıkla geri getiriyoruz?" birinin soracağı sorudur; fiyat düzeltmeleri ve yazım
hatalarının arasına gömülürse bir daha ayrıştırılamaz.

Canlıdaki iki kayıt elle değil, **domain üzerinden** onarıldı — sebebi olayla birlikte yazıldı
(`tools/migration/revive-expired-with-future-date-2026-08.ts`). Konsoldan elle düzeltme durumu doğru,
kaydı sessiz bırakırdı; oysa bir üyeliğin neden geri döndüğünü sonradan yalnızca kayıt söyleyebilir.

---

**OR-53 · Paketi olmayan üyeye TURNİKE açılmaz. Ama çıkış asla engellenmez.** (2026-08-31)

Owner sordu: *"pasif olan üye qr okutabiliyor mu ya"* — evet, okutabiliyordu. `decideCheckIn` yalnızca
şubenin açık olmasına, "zaten içeride/dışarıda" durumuna ve QR'ın geçerliliğine bakıyordu; paketi
hiç sormuyordu. Karar: **paketi olmayan pasif sayılır**, kol dönmez, ekran resepsiyona yönlendirir.

**Üç şey bilerek böyle:**

**1 · Yalnızca GİRİŞTE.** Çıkışta asla sorulmaz. İçeride olan biri paketi bittiği için içeride kalamaz —
o bir kural değil, bir arızadır. Dersi sırasında süresi dolan üye tam çıkarken kapıda kalırdı.

**2 · Yalnızca TURNİKEDE.** Resepsiyon ve kiosk aynı kontrolden geçmez: paketi olmayan üye ödemeye,
konuşmaya, bakmaya gelmiş olabilir ve **insan karar verir.** Kapı karar veremez, o yüzden kapı hayır
der. `recordCheckIn` bilerek dokunulmadan bırakıldı — girişin KAYDI hâlâ mümkün, çünkü kişi gerçekten
girdiyse bunu yazmamak başka bir yalan olurdu.

**3 · Geçerlilik penceresi de sayılır.** `listActiveByMember` yalnızca `status` bakar; **ileri tarihli**
bir paket (7 Eylül'de başlayan) bugün canlı DEĞİLDİR ve bugün kapıyı açmaz. Gamze'nin durumu tam
buydu; testte de o şekilde yazılı.

**Ret KODU HARCAMAZ.** Üye resepsiyona uğrayıp paketini yeniletince aynı ekranı okutabilmeli. Ama bu
bir yan etki doğurdu: ekran geçişleri *"kod kullanıldı mı?"* diye sorarak öğreniyor, yani harcanmamış bir
kod ekran için **hiç olmamış bir okutma** demek — üye kapıda hiçbir şey görmez, turnike sessizce
açılmaz ve bozuk sanılırdı. Bu yüzden cihaz başına **tek bir "son ret" kaydı** tutuluyor: 20 saniye
yaşar, ekran bir kez gösterir ve siler. Kodun kimliğine alan eklenmedi — ret geçici bir arayüz
sinyalidir.

**Ekranda suçlama yok:** *"Merhaba <ad> · Lütfen resepsiyona uğrayın"*. Kapıda kalmış birine "hakkınız
yok" demek hem kırıcı hem işe yaramaz; ne yapacağını söylemek işe yarar. Ses de karşılamadan
farklı (2 bip), böylece üye ekrana bakmadan da anlar.

---

**OR-54 · Süresi dolmuş paketin YANAN hakkı bir derse saydırılabilir — masa açıkça seçerek.** (2026-09-01)

Owner: *"Paket süresi biten üyenin kredisi kalınca bazen Işıl bu üyeye süre de vermeden direkt o
kredisine binaen bir ders rezerve etmek istiyor. Süre vermektense direkt bir ders belirleyip rezerve
etmek daha mantıklı oluyor."*

**Süre eklemek paketi bir ay daha açar; bir ders saydırmak yalnızca o dersi verir.** İkincisi hem
daha az hem daha dürüst.

**AKIŞ (owner'ın sırası):** üyenin bu dersi ödeyebilecek **aktif paketi varsa hiçbir şey sorulmaz** —
rezervasyon normal yolundan gider. Diyalog yalnızca o yol tıkandığında ve gerçekten yanmış hak varsa
açılır; birden fazla paketi olabileceği için hangisine sayılacağı sorulur.

**"Aktif paket" KATEGORİ bazlıdır** (owner kararı). Aktif fitness paketi, pilates dersini zaten
ödeyemez — kategori duvarı. O yüzden soru "herhangi bir aktif paketi var mı" değil, *"bu DERSİ
ödeyebilecek aktif paketi var mı"*.

**Yalnızca `expired`. `cancelled` asla** (owner: *"sadece süresi dolmuş paketleri göster"*). İptal
alınmış bir karardır; listeye koymak onu kazara geri getirmek olurdu.

**Defter: geri ver, sonra harca.** Süre dolarken krediler `expired` kovasına yakılır ve `available`
sıfırlanır — yani "o krediyle rezerve et" aslında **yanmış hakkı geri verip harcamak**tır. Sayaçların
üstüne YAZILMAZ: `expired` azaltılmaz, `restored` bir artırılır. Telafi kaydı, sessiz düzeltme değil
(#9), sebebi `correction` ve notu olayla birlikte durur — *"kendi kuralımızı kaç kez esnettik"*
sonradan cevaplanabilir. **Paket dirilmez, kalan yanık dersler yanık kalır.**

**Kapı bir gevşetme değil, ayrı bir kapıdır.** `honourExpiredCredit` yalnızca masa yolundan ve
yalnızca `entitlementId` AÇIKÇA verildiğinde geçer. Otomatik seçim buraya asla düşmez — sessiz bir
yedek olsaydı süresi dolmuş paketler zamanla normal bir kaynağa dönüşür ve "süre doldu" diye bir şey
kalmazdı. Üye kendi uygulamasından bunu hiç yapamaz.

**Diğer bütün korumalar yerinde:** kontenjan, kategori duvarı, hizmet duvarı, kredinin gerçekten var
olması. Ayrı bir "süresi dolmuş rezervasyon" karar fonksiyonu yazmak, değişmezlerin yanlış
yapılabileceği ikinci bir yer açmak olurdu — aynı `decideBooking` kullanılıyor.

---

**OR-55 · Lead etiketi SIRADAKİ ADIMI söyler. Huniyi AI doldurur, kapanışı insan yapar.** (2026-09-01)

Owner: *"Sıcaklık ılıklık rankını daha tutarlı yapalım… satış hunisine bu durumları entegre et,
orası atıl kaldı, otomatik doldursun."*

**Ölçüm, şikâyeti doğruladı ve sebebini gösterdi:** 192 lead'in **190'ı `new`de sıkışmıştı**; 184
sohbetin **82'si "sıcak"**tı. Panoda 24 satır vardı ve 24'ü de "Sıcak lead" diyordu.

**Sıcaklık İLGİYİ ölçer; masanın ihtiyacı SIRADAKİ ADIM.** Nüfusun yarısına uyan etiket hiçbir şeyi
sıralamaz. Yeni dil — owner'ın A kararı — her satırda ne yapılacağını söylüyor:
**Bilgi alıyor → Fiyat verildi → Randevulu.**

**"Yanıt yok" bir AŞAMA DEĞİL.** İlk önerim buydu ve yanlıştı: aşama yapılsaydı, fiyat alıp susan
biriyle hiç konuşmadan susan biri aynı kutuya düşerdi — oysa ilki çok daha değerli. **Aşama nereye
kadar geldiğidir; sessizlik son mesajdan hesaplanır ve YANINA yazılır:** *"Fiyat verildi · 6 gündür
sessiz"*. Bir kutu iki şeyi birden tutamaz.

**`trial` kaldırıldı:** stüdyoda deneme dersi yok (bilgi kartının kendi kuralı), aşama hiç
doldurulamıyordu. Boş bir kutu, huniyi okuyan herkese olmayan bir adım gösterir.

**Huniyi AI ilerletir, ama üç sınırla:** yalnızca İLERİ (fiyat almış biri soru sorunca geri
düşmez) · kapanışa (`won`/`lost`) ASLA dokunmaz — satış bir karardır, kayıp bir sebep ister ·
huni yazılamazsa loglanır ama sohbet düşmez.

**Geriye dönük doldurma "Bilgi alıyor"da durdu, bilerek.** Eski sıcaklığı aşamaya çevirmek cazipti;
82 "sıcak"ı toptan "Fiyat verildi" yapmak huniyi doğru rakamla değil **güvenilir görünen** bir
rakamla doldururdu, ve bir daha kimse sorgulamazdı. Kanıtlanabilir tek şey vardı: bu kişi yazdı, biz
cevapladık.

---

**OR-56 · Sessiz lead'e otomatik mesaj YOK; otomatik HATIRLATMA var.** (2026-09-01)

Owner sordu: *"WP lead'lerine belirli aralıklarla tekrar sorulsun mu, ilgilenir misin diye?"*

**Ölçek ölçüldü:** 82 "sıcak" sohbetin **61'i 7+ gündür, 55'i 14+ gündür sessiz.**

**Otomatik gönderim yapılmadı** ve gerekçesi üç maddeydi: 24 saat penceresi dışında her mesaj Meta'ya
**konuşma başına ücret** · istenmeyen takip mesajı engelleme/şikâyet getirir ve **numaranın kalite
puanını** düşürür — ki o numara artık stüdyonun satış hattı ([[OR-53]] hattı değil, satış hattı) ·
bunlar üye değil, **kampanya izinleri yok.**

Riske atılacak olan bir kampanya değil, **hattın kendisi.**

**Onun yerine hatırlatma otomatikleştirildi** (owner onayı: *"önerin hatırlatma olsun"*): fiyat almış
ve susmuş kişi panoda *"Fiyat verildi: Selin · 6 gündür sessiz"* diye çıkar, tek tıkla sohbeti açılır,
yazıp yazmamaya insan karar verir. Bedeli sıfır, riski sıfır.

**Panoya çıkma eşiği 3 gün, ve "Bilgi alıyor" olanlar sessizleşmeden çıkmaz.** Panonun işi her sohbeti
listelemek değil, bugün dokunulması gerekeni söylemek — her şeyi gösteren liste hiçbir şey söylemez.

---

**OR-57 · Dördüncü bir hareket listesi açılmadı; olan büyütüldü.** (2026-09-01)

Owner *"sistemde doğal gözükmeyen hareketler gün gün"* bir ekran istedi. **Zaten vardı:** Denetim
Kaydı, ve tarif edilenlerin çoğunu listeliyordu. Yeni bir ekran, Hareket Merkezi ve Denetim Kaydı'nın
yanında **üçüncü bir "gerçek"** olurdu — hangisine bakılacağı belirsiz.

Bunun yerine: adı **"Elle Yapılan İşlemler"** oldu (ne olduğunu söylüyor), **gün gün gruplandı**,
**konu filtresi** ve **sayfa başına** eklendi, ve eksik üç tür listeye girdi: **dondurma**, **yanan
hak hareketleri**, **giden bildirimler**.

**Filtre olay adına göre değil KONUYA göre.** Otuz olay adı arasından "hangisi kredi düzeltmesiydi"
diye seçmek, aranan şeyin adını zaten bilmeyi gerektirir — oysa buraya bakan kişi tam da onu bilmediği
için bakıyordur.

**Süzme bellekte, bilerek:** Firestore'da `type in [...]` en fazla 30 değer alır ve liste şimdiden ona
yakın; ayrıca her yeni tür bileşik bir indeks isterdi — bu depoyu bir kez, yalnızca üretimde var olan
bir indeks yüzünden durdurmuş bir tuzak ([[OR-14]]).

### OR-58 · Personelin mesaisi turnikeden değil, panelden yazılır

> ⚠️ **YERİNE [[OR-74]] GEÇTİ (2026-09-13).** Owner kuralı bilerek tersine çevirdi. Aşağısı neden
> böyle başladığımızın kaydı olarak duruyor; bugün geçerli olan kural OR-74.

> *"personel de giriş çıkış yapabilsin pdks gibi değil de en azından saat kaçta girdi çıktı görsek
> yeterli"* — ve aynı mesajda: *"personel gün içinde içeriye girip çıkmak durumunda çok kalıyor."*

İki ihtiyaç aynı cümlede duruyor ama aynı şey değil, ve birleştirmek ikisini de bozardı:

- **Turnikeden geçiş sürtünmesiz kalır.** Personel gün içinde defalarca geçer — kargo, öğle, komşu
  dükkân. Her geçişi kaydetmek "saat kaçta geldi" sorusunun cevabını otuz satır yapar.
- **Mesai günde iki kez, elle yazılır.** `/mesai` ekranı: *Mesaiye başla · Mesaiyi bitir*. Hocaların
  artık hesabı var, telefonlarından da girebiliyorlar.

Kural: **öğle çıkışı ile mesai bitişi aynı şekle sahiptir; ayıran tek şey niyettir, ve niyeti yalnızca
kişinin kendisi bildirir.** Bu yüzden vardiyayı turnike değil kişi yazar, ve kimse bir başkasının
adına yazamaz (`own_shift_only`).

Mesai üye doluluğuna KARIŞMAZ: `member.checked_in` salondaki üye sayısıdır, personel oraya girseydi o
sayı kalıcı olarak yanlış olurdu — check-in/attendance karışıklığının aynısı.

### OR-59 · Turnikeyi yalnızca uygulama değil, tarayıcı da açar

Montajdan önce ölçüldü: 177 aktif üyenin **138'i** portalı açmış, ama mobil uygulaması olan **58**.
Turnike o hâliyle canlıya alınsaydı üç üyeden ikisi kapıda kalır, resepsiyon bütün gün elle açardı —
yani turnikenin var olma sebebi ortadan kalkardı.

Kural: **turnike kodunu tanıyan her okuyucu kapıyı açar.** Tarayıcıdaki portal okuyucusu da mobil
uygulama da aynı üç kodu dener; üye hangi koda baktığını bilmek zorunda değil. Ayırt eden şey ŞEKİL:
turnike kodu altı hane, çünkü birkaç saniyede bir küçük bir ekrana yeniden çiziliyor.

### OR-60 · Bir pin iki kez suçlanmışsa, üçüncü kez denenmez

`GPIO 6` bu kartta ekranları iki kez bozdu: bir kez çıkış ekranının `CS`'i olarak, bir kez buzzer'ı
susturmak için HIGH sürülünce. Mekanizmasını **bilmiyoruz** ve bilmediğimiz için de açıklama
uydurmuyoruz — kayda geçen şey hangisinin çalıştığı.

Kural: donanımda sebebi bilinmeyen ama **tekrarlanan** bir davranış, teori bulunana kadar bir
kısıttır. `GPIO 6` yalnızca öterken LOW çekilir, asla HIGH sürülmez.

Ve teşhis yöntemi kuralın diğer yarısı: **şüpheliyi bayrakla ayır, tornavidayla değil.** Ekranlar
silikonlanmıştı; `-D TESHIS` ve `-D BUZZERSIZ` ile iki flash, sökmeden cevabı verdi.

### OR-61 · "Bu satır hiçbir şey yapamaz" dediğin an, modelinde olmayan bir parça vardır

Turnikede bir akşam şuna gitti: `pinMode(16, INPUT)` iki ekranı birden öldürüyordu. Satır zararsız —
bağlı olmayan bir pini girişe almak. O cümleye güvendiğim için sırayla pini, donanımı ve lehim
temasını suçladım; owner ise ısrarla *"bir şey yapmadık, birden gitti"* dedi ve haklıydı.

Eksik parça, o pine takılı buzzer'dı. Boşta bırakılan pin, buzzer'a 3.3 V rayından akım yolu açıyordu.
Satır gerçekten hiçbir şey yapmıyordu — **devrede bir şey varken yapıyordu.**

Kural: bir belirti "imkânsız" görünüyorsa, yanlış olan belirti değil modeldir. O noktada teori
üretmeyi bırak, **devrede o an fiziksel olarak neyin bağlı olduğunu sor** — cevap çoğu zaman senin
sormadığın şeydedir. (Owner bu bilgiyi kendiliğinden verdi: *"buzzer çıkartmadım şuanda takılı"*.
Hata o cümleyle çözüldü.)

İkinci yarısı: **kontrol deneyini tekrarla.** Çalışan sürüm iki kez atıldı, iki kez çalıştı; ancak
ondan sonra "kod suçlu" demek kanıt oldu.

## Traps that have already cost something

**OR-14 · Firestore indexes are a production-only trap.** The emulator does NOT enforce them, so a
missing or wrongly-ordered composite index passes every test and fails for every user. It happened
once: an `orderBy(... DESC)` against an `ASCENDING` index took down every member page while the whole
suite was green. After changing any query's ordering, deploy and check the index in production.

**OR-15 · `pnpm check` does not run `next build`.** Some rules — notably "every export of a
`'use server'` file must be an async Server Action" — exist only inside that build. Recorded as
DEBT-031 with the reasoning for not simply adding it to the gate.

**OR-16 · Two copies of the PAYTR callback exist, and PAYTR calls the FUNCTION.** `apps/web`'s copy
is a mirror (DEBT-PAYTR-CALLBACK). A core change reaches App Hosting on push but reaches the callback
only on `firebase deploy --only functions`. This has cost two withheld customer payments; when
touching either copy, check the other.

**OR-28 · The PAYTR token signs what it sends, and `debug_on` stays on.** (2026-08-05) Sanal POS
refused every attempt with "PAYTR: paytr_token_failed". PAYTR was fine — live mode, valid credentials.
The token is an HMAC over fields we also post, and for a member with **no e-mail address** the hash
signed `''` while the body carried a placeholder. A token PAYTR cannot verify, so **no member without
an e-mail could ever pay by card at the desk.**

The reason it took an evening rather than a minute: `debug_on` was tied to test mode, so in live mode
PAYTR answered a rejected token with a **zero-byte body** — no status, no reason — and our code turned
that into one generic sentence. `debug_on` is now always `'1'`. PAYTR advises `'0'` in production; the
advice is about error text returned TO THE MERCHANT, we consume that server-side and never render it,
and the alternative is an empty reply that makes every failure look identical. **If you ever see a
PAYTR failure with no reason again, that flag has been turned back off.**

The rule this leaves behind: **any field inside a provider hash must be computed once and used in both
places.** The Link flow already carried this lesson in a comment; POS did not, and now there is a test
that recomputes PAYTR's hash from the body actually posted — so a mismatch in *any* field fails, not
just the one we thought of.

---

**OR-43 · Yeni bir ders türü, satılmış hiçbir pakette yoktur.** (2026-08-21) Fit Paket ayrı bir ders
türü olarak açıldı, kabul koşulu (`admission`) da çalışıyordu — ve ders **hiç kimseye görünmedi**.
Sebep kategori değildi: `productSnapshot.serviceIds` satın alma anında donuyor, yani dün açılan bir
ders türü elli paketin hiçbirinde yazmıyor. Üç paketi olan üye bile göremezdi.

Owner'ın kuralı: **bir seans kimi kabul ettiğini açıkça söylüyorsa, paketin "neye karşı satıldığı"
listesi o seansta geçerli değildir.** Beyan varsayılanı geçer. Alternatif — elli üyenin dondurulmuş
paket snapshot'ını toplu güncellemek — reddedildi; dondurulmuş olmalarının sebebi tam olarak bu.

Bunun operasyonel karşılığı: **kabul koşulu güçlü bir anahtardır.** İşaretlenen seans, seçilen
kategorideki *tüm* paketlere açılır. Kutuyu işaretlemek bir tercih değil, bir karardır.

**Ve `admission` yalnızca seans OLUŞTURULURKEN verilebilir.** Var olan bir dersi sonradan açmanın
yolu yok — silip yeniden oluşturmak gerekiyor. Şablonlar da taşımıyor: haftalık üretilen seanslar
kabul koşulunu kaybeder. İkisi de bilinen eksik; owner isterse ayrıca yapılacak.

---

**OR-44 · TAMI en fazla 3 taksit. Daha fazlasını isteyen PayTR linkiyle gider.** (2026-08-24)
TAMI'nin ortak ödeme sayfasında tutar token üretilirken **sunucuda sabitleniyor**, müşteri taksit
sayısını sonra sayfada seçiyor. TAMI teyit etti: *"vade farkına göre değişkenlik gösteren bir taksit
yapımız bulunmuyor"* — yani vade farkını taksit sayısına göre fiyata yansıtmak **teknik olarak
mümkün değil.** Komisyonu stüdyo üstleniyor.

Komisyon: 1 taksit **%2,85** · 2 taksit %5,89 · 3 taksit **%7,95** · 6 taksit %13,47 · 12 taksit %24,32.

Sınır 3'te, çünkü ölçüldü: **6 taksitte kartla satış nakitten AZ kazandırıyor.**

| Paket | Nakit | Kart | 3 taksit net | 6 taksit net |
|---|---|---|---|---|
| Fitness 12 Aylık | 19.500 | 22.000 | 20.251 ✅ | 19.036 ❌ |
| Fitness 6 Aylık | 12.750 | 14.000 | 12.887 ✅ | 12.114 ❌ |
| Fitness 3 Aylık | 8.500 | 9.500 | 8.745 ✅ | 8.220 ❌ |
| Pilates 16 Ders | 7.800 | 8.600 | 7.916 ✅ | 7.443 ❌ |

Kart fiyatındaki marj (%9,8–19) 3 taksidi karşılıyor, 6'yı karşılamıyor. 6 taksit, nakit-kart fiyat
mantığını tersine çevirirdi.

> ⚠️ **Yukarıdaki "net" sütunları KDV'yi hesaba KATMIYOR** ve tek başına okunursa kart satışını
> olduğundan iyi gösterir. Tam tablo [[OR-45]]'te. Sonuç değişmiyor — 3 taksit hâlâ doğru sınır —
> ama gerekçe farklı: komisyon küçük ortak, asıl kalem KDV.

**Sınır TAMI tarafında tanımlı** (Masterpass'te 3'ten fazlası görünmüyor), yani resepsiyonun
hatırlaması gereken bir kural değil. Daha fazla taksit isteyen üye için: paket satarken
**Linkle Ödeme → sağlayıcı: PayTR**. Orada vade farkını ödeme kuruluşu müşteriye yansıtıyor.

**Ayarla oynanmaz.** Ödeme, oluşturulduğu sağlayıcıyla tamamlanır ([[OR-41]] hâlâ geçerli: ikisi bir
arada durur). Stüdyo ayarını ileri geri çevirmek gerekmiyor ve gerekmemeli.

---

**OR-45 · Kartla satış bilerek nakitten az getiriyor. Eşik %80.** (2026-08-25)

Owner'ın kararı, kendi cümlesiyle: *"rekabet zor… ödeme kolaylığına binaen sürümden kazanalım
mantığıyla, kartta nakite göre zarar etsek de tolere edebilecek seviyelere kadar idare ediyoruz."*
Bu bir kabul, bir kaza değil — ve tartışması yapılmıştır, yeniden açılmaz.

**Kart tahsilatından stüdyoya kalan:**

```
kalan = kart fiyatı − KDV − TAMI komisyonu
KDV (%20, fiyata dahil) = fiyat ÷ 6        → %16,67
komisyon = %2,85 (tek çekim) … %7,95 (3 taksit)
```

**2026-08 fiyatlarıyla, 3 taksit senaryosunda:**

| Paket | Kart | Kalan | Nakit fiyat | **Oran** |
|---|---|---|---|---|
| Pilates 8 Ders | 5.000 | 3.769 | 4.200 | **%90** |
| Fitness 12 Aylık | 22.000 | 16.584 | 19.500 | %85 |
| Fitness 3 Aylık | 9.500 | 7.161 | 8.500 | %84 |
| Pilates 16 Ders | 8.600 | 6.483 | 7.800 | %83 |
| Fitness 6 Aylık | 14.000 | 10.554 | 12.750 | **%83** |

**Eşik: bu oran %80'in altına düşerse fiyat gözden geçirilir.** Şu an hepsi üstünde ve dağılım dar
(%83–90) — yani "şu pakette kart orantısız kötü" diye bir yamukluk yok. **Eşiği ilk kıracak olan
Fitness 6 Aylık**; komisyon oranı artarsa ya da KDV değişirse önce oraya bakılır.

**Komisyon küçük ortak.** Kart fiyatının **%16,67'si KDV**, komisyon %2,85–7,95. Bunun iki sonucu
var ve ikisi de tekrar tartışılmasın diye yazılıyor:

- **Taksit kararı ikinci derecedendir.** Tek çekimle 3 taksit arası fark kart fiyatının %5,1'i —
  Pilates 8'de 255 ₺. "Ödeme kolaylığıyla hacim" stratejisinin en ucuz parçası taksit. 3 taksidi
  komisyon gerekçesiyle tekrar sorgulamaya değmez ([[OR-44]]).
- **Vade farkı çarpanı REDDEDİLDİ.** TAMI'nin tablosundaki çarpanla (3 taksit ×1,0864) tutarı baştan
  şişirmek gündeme geldi. Üç sebeple yapılmadı: **(1)** çok daha büyük bir açığın yalnızca %7,95'ini
  kapatır; **(2)** taksit sayısı önceden bilinemez — TAMI teyit etti, token'da sabitleyen parametre
  yok — yani 3 taksit için şişirilen tutarda müşteri tek çekim seçerse ondan fazla tahsil edilir, ve
  tek çekim en yaygın seçenek; **(3)** ilan edilen fiyatla tahsil edilen fiyat ayrışır, ki mesafeli
  satış metinlerini bu ay yayınladık.

**Fiyat, müşteriye söylendikten günler sonra değişen bir şey değildir.** İnce marjlı paketler bir
sonraki DOĞAL fiyat güncellemesinde (zam, yeni sezon, yeni paket) düzeltilir — ortasında değil.
Güveni aşındıran şey rakamın kendisi değil, oynaklığı.

---

**OR-46 · Demo, Işıl'ın verisiyle aynı veritabanında yaşar — ve oraya ULAŞAMAZ.** (2026-08-26)

Bir aracı sistemi görmek istedi. Owner'ın koyduğu üç şart net: **(1)** Işıl'ın verisiyle karışmayacak,
**(2)** stüdyonun adı "Demo Stüdyo" olacak, **(3)** aracıya ve isteyen herkese erişim verilecek.

Owner'ın kendi cümlesi kuralın gerekçesi: *"bak sakın ışıl a bulaşma orayı bozarsak hiç bir şeyin
önemi yok."*

**Ayrı bir proje açılmadı, kasten.** Ayrı proje demoyu izole ederdi ama demoyu ÜRÜNDEN de izole
ederdi: ikinci bir dağıtım, ikinci bir sürüm, ve birkaç hafta sonra aracıya gösterilen şeyin canlı
üründen farklı olduğu bir durum. Çok kiracılılık zaten bunun için var. Riski taşıyan şey mimari
değil, **elle yazılan bir stüdyo id'si.**

**Bu yüzden demoya yazan hiçbir script'e "dikkatli ol" denmiyor.** `tools/seed/demo-guard.ts`
Firestore'u bir proxy'ye sarıyor; `studios/demo/` dışındaki her yol — **okumalar dahil** — veritabanına
ulaşmadan istisna atıyor. Okumanın da kilitli olması bilinçli: yanlış stüdyodan okuyup demo verisine
karıştırmak, yanlış yere yazmak kadar kötü ve fark edilmesi daha zor.

**Demoya yazan her yeni script bu kilidi kullanmak zorundadır.** Kilitsiz bir `getFirestore()` ile
demo verisi yazmak, kuralı çiğnemektir — çalışsa bile.

Doğrulama, her seferinde, tek yol: script'ten önce ve sonra `retro`'nun sayıları. 2026-08-26'da
171 üye → 171 üye.


---

### OR-62 · Bir kere arananı yarın tekrar arama listesine koyma

*(2026-09-03 · owner: "2 üye uzaklaşıyor diyor ya, bir kere üstü çizildi; onu bugün tekrar aramak
gibi bir iş olamaz. 1 hafta kadar çıkarmaması lazım bunları.")*

Panodaki tik, satırına göre iki ayrı şey demek — ve liste ikisini aynı sanıyordu. **"9 boş seans"
bugüne aittir**: yarınki boş seans başka bir seanstır, başka bir kimliktir, tikin sabah silinmesi
doğrudur. **"ESRA — 34 gündür gelmiyor · bir arayın" bugüne ait değildir**; yapılmış bir telefon
görüşmesine aittir ve güneşin doğması onu geri almaz.

Ölçü: **tik, yapılmış bir insan temasını mı kaydediyor?** Öyleyse iş bir süre listeden çıkar.

| İş | Süre |
|---|---|
| uzaklaşıyor · bir arayın | 7 gün |
| açık bakiye · tahsilat | 7 gün |
| ders hakkı azaldı | 7 gün |
| hakkı yanmak üzere · derse çağırın | **3 gün** |
| paket doluyor · yenileme | **3 gün** |

Son iki satır kısa, çünkü arkalarında bir **son tarih** var: paket dolmadan önceki son hatırlatma
meşru bir iştir, bir haftalık soğuma onu yutardı, ve yanan hak geri gelmiyor. Boş seans ve eşleşmemiş
tahsilat hiç soğumaz — biri üç saat sonra başlıyor, öbürü bir arama değil bir kayıt işi.

**Üç sınır, ve üçü de kuralın parçası:**

1. **Tiklendiği gün satır yerinde kalır**, üstü çizili — 5 Ağustos'ta konmuş kuralın aynısı (*"resepsiyon
   tiklesin, gün sonunda görsün ne kadar iş kapatmış"*): tik "bunu ben yaptım" demektir, "bu hiç
   yoktu" değil. Ayrıca tek geri dönüş yolu budur — satır aynı gün kaybolsaydı, yanlışlıkla atılan
   bir tik işi bir haftalığına kimsenin göremediği bir yere koyardı. Tiki kaldırmak soğumayı iptal eder.
2. **Silme değil, erteleme.** Süre dolduğunda sebep hâlâ duruyorsa satır geri gelir.
3. **Liste kaç işin beklediğini söyler.** İz bırakmadan kaybolan bir satır, gitmeyen satırın tersten
   aynı yalanıdır — ve bir kez yalan söyleyen liste okunmadan tiklenir.

### OR-63 · Üyeye lead gibi davranılmaz

*(2026-09-03 · bir üyenin aldığı cevap üzerine: "bu nasıl bir cevap ya")*

WhatsApp asistanı her mesajı reklamdan gelen bir yabancı gibi karşılıyordu — karşıla, stüdyoyu tanıt,
ismini sor, satışa götür. Dün burada ders yapmış kadın için dördü de yanlış, ve stüdyonun onu
tanımadığını ilan ediyor.

- Numaradan **üye araması** yapılır. Üyeyse modele *üyedir* + **adı** gider; paketi, kredisi, katılımı
  GİTMEZ — nazik olmak için gerekmiyor, ve ders programı asistandan zaten bilerek saklanıyor ([[OR-13]]).
- Üyeye **isim sorulmaz**, stüdyo **tanıtılmaz**, kendiliğinden **satış yapılmaz**.
- Üye **başka bir numaraya yönlendirilmez.** 0533 yönlendirmesi satış dışı yabancılar için doğrudur;
  zaten stüdyoya yazmış bir üyeyi ikinci bir hatta göndermek onu kapıdan geri çevirmektir. Cevap
  bilinmiyorsa: "kontrol edip size döneceğiz" + devir, ve resepsiyon **aynı sohbetten** yazar.
- **Üye lead değildir.** İlk kez WhatsApp'tan yazan bir üye huniye düşmez: "39 WhatsApp lead'i" listesi
  paket ortasındaki üyeyi satılacak kişi diye gösterirdi, ve huninin ölçmek için var olduğu sayıyı
  şişirirdi.

Ayrıca: **yazdığı mesaj son hâlidir.** "canım… pardon, hanımefendi" gibi bir düzeltme müşterinin önünde
yapılmaz — düşünme bütçesi kapalı bir model, fikrini değiştirecek özel bir yer bulamazsa kararını
ekranda verir. Doğru cevap yasak kelimeyi yazıp düzeltmek değil, hiç yazmamaktır.

---

### OR-64 · Yanlış yayınlanan program sürümü GERİ ÇEKİLİR, silinmez

*(2026-09-03 · owner: "silmek de bir ihtiyaç değil mi, yanlış işlem olabilir" — ve haklıydı)*

Yanlış sürüm yayınlanır: eğitmen yarım bırakır, yanlış üyeye yazar, ya da 3 Eylül'deki gibi bayat bir
sekme yayınlamayı 404'e düşürüp tekrar denetir ve tek oturumda dört sürüm birikir. **"Yayınladım, geri
alamıyorum" kabul edilebilir bir eksik değildir.**

**Ama silme değil GERİ ÇEKME.** Bu düğmeye eğitmen basıyor — hata olasılığının en yüksek olduğu yerde
geri dönüşü olmayan bir işlem olmamalı. Ekranda sonuç silmeyle aynıdır: sürüm listeden kalkar, üyenin
telefonuna hiç gitmez. Ama kaydı durur, sebebi durur, geri alınabilir, ve bir üye *"geçen ay
programımda şu vardı"* dediğinde cevap verilebilir.

**Üç ret, ve üçü de kuralın parçası:**

1. **Son yayındaki sürüm geri çekilemez** — programsız bir program olmaz, ve "program yok" ile
   "programı kaldırdık" aynı ekranla anlatılamaz. Programın tamamını kaldırmanın kendi yolu var:
   durumu **Arşiv** yapmak. Hata mesajı bunu söylüyor, çünkü kullanıcı orada onu arıyordur.
2. **Sebep zorunlu** — kredi düzeltmesindeki kuralın aynısı ([[AD-39]] hattı). Bir yıl sonra "bu neden
   kalktı" sorusunun tek cevabı o alandır, ve sebepsiz bir düzeltme sessiz bir üzerine yazmadır (#9).
3. **Aynı sürüm iki kez geri çekilemez** — ikinci kayıt, ilkinin sebebini gölgeler.

**Güncel sürüm geri çekilebilir ve en çok istenecek şey odur** (*"az önce yayınladığımı geri al"*).
O zaman yayında kalanların **en yükseği** güncel olur — aradaki geri çekilmişler atlanır. Devralan
sürüm hem olayın içine yazılır (`becameCurrent`) hem de düğmeye basılmadan ÖNCE ekranda söylenir:
"hangi programı görecek", kullanıcının tahmin etmesi gereken bir şey değildir.

**Geri alınan sürüm GÜNCEL OLMAZ.** Yayına dönmek, yeniden yayınlanmak değildir; üyenin gördüğü
programı değiştirmek ayrı ve bilinçli bir karardır ve yolu yeni sürüm yayınlamaktır.

**Süzme sunucuda.** Geri çekilen sürüm üyenin telefonuna hiç gitmez — arşivlenmiş programda konan
kuralın aynısı, aynı yerde: üyenin görmemesi gerekeni istemciye göndermek, istemciyi tek doğruluk
noktası yapmaktır.


---

### OR-65 · AI numarayı SOHBETİN SONUNDA bir kez verir

*(2026-09-04 · owner: "her cevabın sonunda değil, görüşmenin sonunda, teşekkür ederiz dedikten sonra")*

Kapanış mesajında — müşteri teşekkür edip vedalaştığında — stüdyonun telefonu **bir kez** yazılır.
Her cevabın sonuna eklenmez: her mesajda tekrarlanan bir numara okunmayan bir imzaya döner ve sohbeti
resmîleştirir.

Numara **bilgi kartındaki İLETİŞİM satırından** okunur, koda yazılmaz — stüdyo başına değişir ve
ezberden yazılan yanlış bir numara, hiç vermemekten kötüdür. Zaten o numaraya yönlendirilmişse ikinci
kez yazılmaz.

### OR-66 · Aranan lead ertesi gün listeye düşmez, ve NE OLDUĞU kaydedilir

*(2026-09-04 · owner: "tiklendiyse bir daha çıkmasın, hatta not ekleyebilsin — aradım açmadı, aradım
gelecek gibi")*

`hot_lead` [[OR-62]]'nin soğuma listesine girdi: **7 gün**. Aranmış bir lead ertesi gün yeniden
aranmaz — hele "8 gündür sessiz" diye listelenen biri. Bir hafta sonra hâlâ sessizse satır geri gelir,
çünkü o zaman gerçekten yeni bir iştir.

**Not için yeni bir kavram uydurulmadı.** Bu tam olarak `Interaction`: `kind: 'call'` ve
`outcome: 'reached' | 'no_answer' | 'callback'` — yani "görüşüldü / açmadı / gelecek" modelde aylardır
duruyordu ve bu ekran onu kullanmıyordu.

**Üç düğme, not isteğe bağlı.** Resepsiyonun günde kırk kez yapacağı bir iş yazı işine
dönüştürülemez; not boş bırakılırsa sonucun kendisi yazılır ("Arandı, açmadı"). Zorunlu bir metin
alanı, üç tıkla biten işi bir forma çevirir ve o form doldurulmadığı için kayıt hiç tutulmaz.

**İki yazım, ikisi de bilinçli:** kalıcı kayıt lead'in `Interaction` geçmişinde (bir hafta sonra satır
geri geldiğinde "geçen sefer ne olmuştu"nun cevabı) · tik yanındaki kısa not yalnızca BUGÜNÜN ekranı
için, ve tik kaydı gibi atılabilir.


---

### OR-67 · Soğuma, tik anında ne bildiğimize değil, TİKİN KENDİSİNE dayanır

*(2026-09-04, owner ikinci kez bildirdikten sonra: "dünün tekrarı olmasın diye konuştuk seninle ama
yine aynı, dün tıklanan işler bugün yine gelmiş")*

İlk sürüm soğumayı **tik anında** ayrı bir belgeye yazıyordu. Çalışıyordu — ama yalnızca o an
soğuması tanımlı olan türler için. `hot_lead` soğuması 4 Eylül **16:23**'te dağıtıldı, o günün lead
tikleri ise **16:09**'da atılmıştı: **25 lead ertesi sabah listeye geri geldi.**

Hata bir unutkanlık değil, bağımlılığın yanlış yerde olmasıydı: soğuma *"tik atıldığında ne
biliyorduk"*a bağlıydı. Oysa gerçek olan şey **tikin kendisi** ve o zaten kayıtlı.

**Soğuma artık günlük tik kayıtlarından TÜRETİLİYOR.** Üç sonucu var, üçü de kuralın parçası:

1. **Yeni bir tür listeye eklendiğinde GEÇMİŞE DÖNÜK çalışır.** Dağıtım anı önemsizdir; dün tiklenmiş
   bir iş bugün de susar.
2. **Sürüklenebilecek ikinci bir belge yok.** Tek doğruluk noktası günlük tik kaydı.
3. **Tiki kaldırmak soğumayı da kaldırır**, çünkü kayıt siliniyor — ayrıca bir iptal yolu gerekmiyor.

Bedeli, en fazla yedi küçük belge okuması: sabit, ve stüdyo büyüdükçe artmıyor.

**Genel ders:** bir kural, o kuralın *uygulandığı an* hakkında bilgi taşıyan bir kayda dayanıyorsa,
kuralı sonradan değiştirdiğinde geçmiş sessizce dışarıda kalır. Kuralı, olguya dayandır.

---

### OR-68 · Kasa 23:00'te otomatik kapanır, 09:00'da otomatik açılır — ama kapanış SAYIM İDDİA ETMEZ

*(2026-09-05, owner: "otomatik kapansın ya 23'te, sabah da otomatik 9'da açılsın")*

Sebebi ölçülmüştü: Merkez Kasa 17 Temmuz'dan 4 Eylül'e **açık kaldı** ve beklenen bakiye
**774.061 ₺**'ye çıktı. Kimse gün sonu yapmıyordu, ve yapılmayan bir kasa hiç kapanmıyor.

**İtiraz edildi, owner karar verdi, ve kayıt yalan söylemiyor.** İtirazım kodun kendi cümlesiydi:
*"sayıları sessizce uydurup denkleştiren bir gün sonu, bir kontrol değil, bir örtbastır."* Otomatik
kapanış hiçbir çekmece sayamaz.

Çözüm, iddiayı kaldırmak: kapanış notu HER SEFERİNDE şunu yazıyor —

> *"Otomatik gün sonu (23:00) — SAYIM YAPILMADI. Fark sıfır görünüyorsa denklik değil, sayılmamış
> olmasıdır."*

Yani fark sıfır çıkar ama neden sıfır olduğu kayıtta duruyor. **Elle yapılan gün sonu bunun yerini
alır ve almalıdır** — gerçek sayım, farkı olan tek kapanıştır. Bu döngü yalnızca kasanın sonsuza
kadar açık kalmasını engelliyor.

**Açılış SIFIRDAN.** `expected` artık O GÜNÜN nakit hareketini gösteriyor, devreden bakiye taşımıyor.
Devretseydi 774 binlik hata her sabah yeniden doğardı. Çekmecede fiziksel kalan para bankaya
yatırıldığında `bank_deposit` çıkışıyla yazılır ([[OR-…]] kasa çıkışı) — onun yeri gün sonu değil.

**Arşivlenmiş kasa açılmaz:** emekliye ayrılmış bir kasayı her sabah diriltmek, listeyi kimsenin
kullanmadığı kasalarla doldurur
### OR-69 · AI, stüdyoda birinin gidip yapacağı hiçbir işe SÖZ VERMEZ

*(2026-09-08, owner: "böyle şeylerden muhattap olmasın diğer numarayı yazsın")*

Bir üye "eşyalarımı 5 numaralı dolaba koymuştuk, bakabilir misiniz" yazdı. AI *"hemen 5 numaralı
dolaba baktırıyoruz 🌸 bulur bulmaz size haber vereceğiz 🙏"* dedi — ve arkasında kimse yoktu.
Devretmediği için resepsiyon da öğrenmedi. Yani üyeye verilen söz hem tutulmadı hem de tutulacağı
kimseye ulaşmadı.

**Kapsam:** unutulan eşya, dolap, kayıp, arıza, temizlik, ısı/klima, ekipman, personel şikâyeti,
sağlıkla ilgili her olay. Ortak yanları: stüdyoda FİZİKSEL bir iş isterler. AI bunları ne yapabilir
ne de yapıldığını görebilir.

**Davranış:** "baktırıyoruz / hallediyoruz / haber vereceğiz" YAZILMAZ. Kısa bir anlayış cümlesi,
bilgi kartındaki `İLETİŞİM` numarası, ve `[[DEVRET]]` — böylece sohbet panoda "operatör bekliyor"
olarak çıkar ve dolaba gerçekten bakılır.

**Numara koda yazılmaz.** Bilgi kartının `İLETİŞİM` satırından okunur; [[OR-65]] ile aynı kaynak.
Kaynak dosyaya bir stüdyonun numarasını yazmak, ikinci stüdyonun üyelerini Işıl'ın hattına
yönlendirmek demektir.

**Neden bu boşluk vardı:** kurallar fiyat/program uydurmayı ve rezervasyon/ödeme taahhüdünü zaten
yasaklıyordu. "Yapamayacağın bir İŞE söz verme" diye bir kural yoktu, ve eksik olan tam da oydu.

### OR-70 · Stüdyo bir seansı iptal ettiğinde krediler ANINDA iade edilir, ve kimin etkilendiği onaydan ÖNCE gösterilir

*(2026-09-10, owner: "iade edilecek kredilere ait kişileri de verip onaydan sonra o seansı iptal edip
o üyelerin kredisini iade etmesi gerekiyor")*

Eskiden seans iptal ediliyor, **rezervasyonlara hiç dokunulmuyordu**. Krediler `held` kalıyor,
üyenin kullanılabilir hakkı düşük görünüyor, yeniden rezervasyon yapamıyordu. [[I-14]] doğru cevabı
zaten biliyordu ama onu yalnızca **gece süpürmesi** soruyordu — hem de seansın kendi bitiş saati
geçtikten sonra. Kredi kaybolmuyordu; akşam boyunca rehin kalıyordu, ki üye için ikisi aynı şey.

**Sıra kuralın kendisidir:** önce seans iptal edilir, sonra rezervasyonlar. Ters sırada her
rezervasyon "geç iptal" sayılır ve krediler yanardı.

**İade seçenek DEĞİLDİR.** Ekran kimin etkilendiğini ve kaç kredi döneceğini listeler, onay ister;
"iade etme" düğmesi yoktur. Stüdyo iptal ettiğinde üyenin kusuru yok — ve oraya bir anahtar koymak,
[[I-14]]'ü delebilen bir anahtar koymaktır.

---

### OR-71 · Geç iptalde krediye POLİTİKA değil İNSAN karar verir, varsayılan İADE

*(2026-09-10, owner: "admin rezervasyon iptal edeceği zaman her zaman sistem sorsun kredi iade
edelim mi yoksa etmeyelim mi, loglara da eklensin, elle yapılan işlemler ekranımıza eklensin")*

Ölçülen durum: pencere 6 saat, `lateCancellationConsumesCredit = true`. Yani 6 saatten yakın **her**
resepsiyon iptali, kimseye sorulmadan bir kredi yakıyordu ve hiçbir yerde "buna resepsiyon karar
verdi" yazmıyordu. Üye ertesi gün "kredim niye eksildi" dediğinde cevap verecek kayıt yoktu.

**Varsayılan İADE.** Gerekçe: kaza ile kredi yakmak, kaza ile iade etmekten pahalıdır — biri üyeyi
kızdırır ve telefonla çözülür, öbürü bir kredidir.

**Pencere dışında soru sorulmaz.** Orada kredi zaten iade edilir; "yak" seçeneği koymak, resepsiyona
politikanın bedava dediği bir krediyi yakma yetkisi vermek olurdu.

**Yalnızca SAPMA kayda geçer** (`reservation.credit_decided`), ve sebebiyle birlikte. Kuralla aynı
kararı vermek bir müdahale değildir; her iptale olay yazmak, gerçek müdahaleleri gürültüde
kaybederdi. Olay hem verilen kararı hem **kuralın ne diyeceğini** taşır — sapma görünmezse bu
olayın varlık sebebi kalmaz.

**Elle müdahaleler kendi ailesinde:** Aktivite Merkezi → *Elle Müdahaleler*. Nadirdirler, ve nadir
olan bir şey sık olanın arasında aranamaz.

### OR-72 · İzin sistemi bir İK yazılımı değildir: tutulan şey BAKİYE değil YOKLUK

*(2026-09-11, owner: "mesaiye bir de izin yönetim sistemi eklesek mi ne dersin" — öneri sunuldu,
owner onayladı)*

**Yazılan:** eğitmen bir tarih aralığını yokluk olarak bildirir (izin · rapor · eğitim · diğer),
owner onaylar ya da sebebiyle reddeder. Sistem tek bir soruyu cevaplar ve o soru bu özelliğin
varlık sebebidir: **o aralıkta bu eğitmene atanmış hangi dersler sahipsiz kalıyor?**

**YAZILMAYAN, ve bilerek:** yıllık izin hakkı, devreden gün, kıdeme göre 14/20/26 gün aritmetiği,
çok kademeli onay zinciri. Bunlar İK yazılımıdır — otuz kişilik bir şirket için yazılır, İş
Kanunu'nu koda gömer ve her yıl çürür. Beş eğitmenli bir stüdyoda owner'ın hiçbir günlük kararını
değiştirmez.

**Faz testi neden geçti:** bakiye aritmetiği sonradan, **veriye dokunmadan** eklenebilir. Yokluğun
kendisi eklenemez — bugün kaydedilmeyen izin, yarın raporlanamaz.

**Onay olayı `affectedSessions` taşır.** Altı ay sonra "kaç dersin sahipsiz kalacağını biliyor
muydun?" diye sorulduğunda cevabı olan tek kayıt odur.

**Kimse kendi iznini onaylayamaz.** Onaylayabildiği bir sistemde onay diye bir şey yoktur, yalnızca
bir form vardır.

**Panoya izin değil DERS düşer.** *"Ayşe 12–15 izinli"* bir bilgidir; *"Perşembe 14:00 Reformer
eğitmensiz"* bir iştir. Panonun işi haber vermek değil, bugün dokunulması gerekeni söylemek.

**Büyümeye en yatkın yer onaydır** ve şimdiden yazılıyor: bildirim, hatırlatma, itiraz, çok
kademeli onay derken bu İK yazılımına döner. Orada durulacak.

### OR-73 · Bu hat SATIŞ hattıdır: satış dışı hiçbir şeye cevap verilmez, numara verilir ve orada bitirilir

*(2026-09-11, owner: "satış dışındaki hiçbirşeye yanıt vermeden 0533 199 41 23 numaralı telefona
yazın desin" · "AI bu şekilde yaparsa bizi zor durumda bırakıyor")*

Bir üye *"bugün son günümdü ama gelemeyeceğim, haftaya gelsem olur mu"* yazdı. AI cevapladı:
*"hemen resepsiyonumuza iletelim, size dönüş yapsınlar."* **Kimse iletmedi, kimse dönmedi** — çünkü
AI ne iletebilir ne de iletildiğini görebilir. [[OR-69]]'un aynısı, başka bir kılıkta: tutulmayan
söz, sözü stüdyonun sırtına bırakıyor.

**Satış olan:** fiyat · paketler · hizmetler · stüdyo/adres · nasıl başlanır · gelip görme ·
kayıt olmak isteyen yeni müşteri · mevcut üyenin YENİ paket alması.

**Satış olmayan (yönlendirilir):** mevcut üyenin dersi/hakkı/rezervasyonu/telafisi/dondurması/
ödemesi · "bugün gelemeyeceğim" · unutulan eşya, dolap, arıza, temizlik · şikâyet · sağlık ·
personel · ve tanınmayan her konu.

**ÜYE OLMAK İSTİSNA DEĞİL, TAM TERSİ.** Yazanı tanıyor olmak cevap verme yetkisi vermiyor: üyenin
işini resepsiyon yürütüyor.

**MULTISPORT:** tek cümle bilgi + numara. *"Kartımız yalnızca pilates (reformer grup) derslerinde
geçiyor; detaylar için <numara> numaralı hattımıza yazmanız yeterli."* Saat, rezervasyon, hak
sayısı — hiçbiri anlatılmaz.

**YASAK CÜMLELER, tek tek yazılı:** "resepsiyonumuza iletelim" · "size dönüş yapsınlar" · "hemen
ilgilenirler" · "kontrol edip döneriz" · "not aldım". Hepsi BAŞKASININ tutmak zorunda kalacağı bir
sözdür.

**Doğru cevap tek cümledir** ve arkasına hiçbir şey eklenmez — ne çözüm önerisi, ne soru, ne
"bu arada". Numara bilgi kartından okunur, koda yazılmaz ([[OR-65]] ile aynı kaynak).

**Bu kural prompt'ta BİRİNCİ sıradadır**, yirmi kuraldan biri değil — çünkü sürekli kırılan kural bu.

### OR-74 · Eğitmenin mesaisi turnikeden türetilir: günün ilk geçişi başlangıç, son geçişi çıkış

*(2026-09-13, owner: "Eğitmenlerin gün içinde ilk QR okutması mesai başlangıcı, son okutması mesai
çıkışı sayılsın; gün içinde çoklu giriş yapabilirler.")* — **[[OR-58]]'i tersine çevirir.**

OR-58 "öğle çıkışı ile mesai bitişi aynı şekle sahip, niyeti yalnızca kişi bildirir" demişti. Owner
başka bir soruya cevap veriyor: *elle basılmayan mesai hiç yazılmıyor.* İlk ve son geçiş, niyeti
bilmese de günün sınırlarını doğru çiziyor — ve arada kaç kez geçildiği önemsizleşiyor.

**Nasıl:**
- Eğitmen kapıdaki ekranın kodunu **kendi panelinden** okutur (`/mesai`). Kol döner, ekran adını söyler,
  kalan hak göstermez.
- Geçiş `staff.crossed` olarak yazılır. **`member.checked_in` YAZILMAZ**, doluluk ve yoklama etkilenmez.
  Personeli üye yapmak yasak: bir kez karışan doluluk ayrıştırılamaz.
- **Günün ilk geçişi** vardiyayı açar (`staff.shift_started`); sonrakiler yalnızca son geçişi ilerletir.
  "Gün" stüdyonun yerel günüdür.
- **Gece 23:00** açık vardiya o günün **son geçiş saatine** kapanır. Kapanış saati işin çalıştığı an değil,
  son gözlenen geçiştir. İş bir gece kaçarsa ertesi günün ilk geçişi dünkünü aynı kurala göre kapatır.
- Geçişi olmayan (elle açılmış) vardiyaya gece işi **dokunmaz**: `system` gözlenmemiş bir bitiş yazamaz
  (#11). Ertesi günün ilk geçişi onu başladığı ana, 0 dk olarak kapatır — uydurulmuş saat yerine göze
  batan bir sıfır.
- Turnikesi olan stüdyoda elle **Başlat / Bitir düğmeleri gösterilmez.** İkisi yan yana dururken 17:00'de
  elle biten mesai 17:02'deki çıkışla yeniden açılırdı.

**Geçiş ile vardiya ayrı olaylar, bilerek:** geçiş bir gözlem, vardiya bir yorum. `staff.crossed`
vardiya kimliği taşımaz — yorum kuralı yarın değişirse (öğle arası düşülsün…) geçişler yeniden okunabilir.

### OR-75 · Turnikede kayıt uyuşmazlığı kolu kilitlemez; ne olduğu kendi olayıyla yazılır

*(2026-09-14, owner: "qr ile giriş yapmayan biri yandan geçmiş olabilir o an enerji kesik olabilir ama
çıkış yapmak istediğinde çıkış yapamıyor üye bunu düzeltmemiz lazım")* — **[[OR-53]]'ün "çıkış asla
engellenmez" cümlesinin deliğini kapatır.**

Çıkış ekranı "bu üye içeride görünmüyor" (`already_outside`) diye kolu çevirmiyordu. Paket kontrolü
çıkışta zaten sorulmuyordu; ama kayıt uyuşmazlığı soruluyordu ve sonuç aynıydı: insan kapıda kalıyor,
telefonunda da "geçersiz kod" yazıyor.

**Owner iki karar verdi (seçenekler sunuldu, önerilenler seçildi):**

1. **Kaydı olmayan çıkış → kol döner, ayrı olay yazılır.** `member.exited_without_entry`. Doluluk
   oynamaz (onu hiç saymamıştık). Önce "girmiş gibi" bir giriş yazmak seçenek bile değildi: görülmeyen
   bir girişi gözlem diye yazmak #11'i bozar. Olayın değeri: owner Hareket Merkezi'nde kaç kez yandan
   geçildiğini görüyor.
2. **Aynası da düzelir.** Açık ziyareti varken (yandan çıkmış) giriş ekranını okutan üye "zaten içeride"
   diye girişte kalmaz: eski ziyaret `member.exit_unobserved` ile **süresiz** kapanır, ardından olağan
   `member.checked_in`.

**Sınırlar, bilerek:**
- **Yalnızca bir KOL varken.** Check-in ekranının "Çıkış" düğmesi yalnızca kayıt yazar; orada
  `already_outside` doğru cevap ve 2026-07-31'deki çift basmayı durduran şey o. Üye sayfasındaki
  Turnike Giriş/Çıkış düğmesi, o yönde cihaz varsa turnike sayılır.
- **Son geçişten 45 sn içinde tekrar okutma uyuşmazlık değil, aynı geçiştir** — hâlâ reddedilir.
  Sınır: 44,999 sn reddedilir, 45 sn kabul edilir.
- **Şube kapalı görünse de çıkış engellenmez.** Kapalı şube yalnızca girişi durdurur.

### OR-76 · Ayrılan yerdeki misafiri resepsiyon turnikeden geçirir; geldiği o misafire bağlı yazılır

*(2026-09-14, owner: "multispor ya da genel olarak yer ayırdığımız kişiler var rezervasyon ajandasında,
bunlar da sistemde olmayabilir dolayısıyla qr okutamazlar … burada hemen turnike giriş - çıkış butonu
koyalım, sağında çarpı butonu kalsın, buradan resepsiyon elle giriş - çıkışına izin versin ve olay
kaydında bu üyeye ilişkilendirilsin … yoklamalar daha tutarlı olacak")*

**Nasıl:**
- Seansın **Ayrılan yerler** listesinde her satırda **Giriş / Çıkış**, sağında **X** yerinde.
- **Giriş:** önce misafir **geldi** yazılır (`class_session.guest_arrived`, ayrılan yer belgesinde
  `arrivedAt`), sonra giriş kolu açılır. Kayıt reddedilirse kol dönmez.
- **Çıkış:** yalnızca çıkış kolu. Hiçbir şey sorulmaz — çıkış engellenmez ([[OR-53]], [[OR-75]]).
- İki yönde de `turnstile.opened_manually` olayı `related`inde **bu ayrılan yeri ve dersi** taşır.
- **Yoklama** sekmesinde "Misafirler · x/y geldi" bölümü; misafir üye listesine karışmaz.

**Sınırlar, bilerek:**
- **Olayda isim ve kart numarası YOK** (#6). İsim ayrılan yer belgesinde kalır, olay yalnızca hangi yer
  olduğunu bilir. Misafir, bu stüdyonun kaydına girmeyi kabul etmiş biri değil.
- **Yalnızca dersin günü.** Geçmiş bir dersin satırından bugün basılan Giriş o derse bugün gelinmiş gibi
  yazardı; düğmeler başka günde çizilmez, sunucu da reddeder (`guest_arrival_not_today`).
  Sınır: dersin günü stüdyonun yerel günüdür; günün ilk milisaniyesinde başlayan ders o gündür.
- **İkinci giriş yeni "geldi" yazmaz** — ilk geliş saati kalır; kol yine döner.
- **Doluluğa girmez.** Misafir üye değil; `member.checked_in` yazılmaz. Check-in ekranındaki "içeride"
  sayısı misafirleri saymaz.

### OR-77 · Haftalık vardiya planı: resepsiyon hazırlar, owner onaylar, personel görür — plan ile turnike karşılaştırılır

*(2026-09-14, owner: "günlük giriş çıkışlarını mesai ekranında göreyim … haftalık mesai planlaması olsun
… cuma bu planlama yapılsın cumartesi onaylansın ve hafta hazır olsun herkes bilsin, personelde kendi
ekranında bu mesai tablosunu görüp ben şu gün şu saatte gelip gitmeliyim diye bilsin … sağlık raporu
yükleyebilsin")* — seçenekler sunuldu, önerilenlerin hepsi seçildi.

**Üç ayrı iş, bu sırayla:** (1) mesai ekranında seçilen günün tüm turnike geçişleri · (2) haftalık vardiya
planı · (3) "rapor" türündeki izne dosya eklemek.

**Kararlar:**
1. **Günde tek blok.** Bir personelin bir günü tek giriş–çıkış saatidir ya da "çalışmıyor". [[OR-74]]'ün
   "günün ilk geçişi giriş, son geçişi çıkış" kuralıyla birebir örtüşür; bölünmüş mesai yazılmaz.
2. **Onaydan sonra değişiklik:** resepsiyon düzenler, değişen gün **yeniden owner onayı** bekler; personel
   onaylanana kadar eski saatini görür. Kim neyi ne zaman değiştirdi kayıtta kalır.
3. **Plan ile gerçekleşen karşılaştırılır:** "planlı 09:00 · geldi 09:25 (25 dk geç)". **Kesinti, ceza,
   puantaj YOK** — yalnızca görünür. [[OR-58]]'in "PDKS gibi olmasın" kaygısının sınırı burası.
4. **Sağlık raporu yalnızca yükleyen ve owner** tarafından görülür. KVKK'da özel nitelikli veri: dosya
   dışarıya kapalı, açılınca kısa ömürlü link. Yükleme **isteğe bağlı**, sonradan eklenebilir.

**Cuma / cumartesi kilit değildir.** Sistem günü zorlamaz; panoya "önümüzdeki haftanın planı hazırlanmadı /
onay bekliyor" hatırlatması düşer. Onaylı izinli bir güne vardiya yazılırsa uyarı çıkar.

**Büyümeye en yatkın yer** (OR-72 ile aynı): fazla mesai hesabı, takas onay zinciri, puantaj. Orada durulacak.

> ⚠️ **KARAR 3'ÜN "PUANTAJ YOK" YARISININ YERİNE [[OR-119]] GEÇTİ (2026-10-07).** Owner çizgiyi bilerek
> taşıdı: planlanan/gerçek net çalışma, ara dinlenmesi ve plan dışı mola artık kaydediliyor ve
> raporlanıyor. **Kesinti ve ceza hâlâ YOK** — karar 3'ün o yarısı aynen duruyor. Yukarısı neden
> böyle başladığımızın kaydı olarak kalıyor.

**Ekran kararları (2026-09-14, owner onayladı — hepsi önerilen seçenek):**
- **Haftalık tablo:** masaüstünde satırlar personel, sütunlar günler; telefonda aynı veri gün gün açılır.
  Hücrede saat, izinli günde "İzinli/Raporlu" işareti; izinli güne saat yazılırsa kırmızı uyarı. Yayındakinden
  farklı hücre sarı çerçeveli. "Geçen haftayı kopyala" ve "Hafta içi her güne" kısayolları.
- **Owner beğenmezse sebep yazıp geri gönderir;** resepsiyon sebebi planın üstünde görür. Yayındaki plan değişmez.
- **Onaylanmamış hafta:** personel "Plan henüz onaylanmadı" görür, taslağı değil. Panoda owner'a acil uyarı.
- **Plana giren personel:** aktif resepsiyon ve eğitmenler. Owner ve kiosk hesabı listede yok; planda kaydı
  olup sonradan pasife alınan kişi görünmeye devam eder.
- **Pano hatırlatması yalnızca planı kullanmaya başlamış stüdyoda:** hiç plan belgesi yoksa panoya hiçbir şey
  düşmez — her gün "plan yok" demek gürültüdür.

**Rapor dosyası (iş 3, 2026-09-14):** "Rapor" türündeki izne fotoğraf ya da **PDF** (e-Nabız raporu PDF'tir),
en fazla 10 sayfa, sayfa başı 10 MB. Ekleyen ve gören: **izin sahibi ve owner**; resepsiyon ve diğer hocalar
satırda ne düğme ne sayı görür — bir sağlık raporunun **varlığı** da bilgidir. Bekleyen ve onaylı izne
eklenir (rapor çoğu zaman sonradan alınır); geri çekilmiş/reddedilmiş izne eklenmez. Kaldırmak sebep ister.
Linkler 5 dakika yaşar. Olayda dosya yolu yok.

**Kim planlanır (2026-09-14, owner):** *"burada resepsiyon ve ışıl hocayı kaldıralım, onların öyle bir görevi yok —
biri genel bir pozisyon, biri patron."* Plana giren kişi bir rol değil bir karar. İsim koda yazılmadı: personel
belgesinde `inShiftPlan` bayrağı, tablonun altındaki etiketlerden **yalnızca owner** değiştirir (× çıkar, + geri
ekler), kayıt altında (`staff.shift_plan_membership_set`). Yeni eğitmen kendiliğinden planda görünür. Plandan
çıkarılan kişi "Haftam" kartını da görmez; planda saati olan biri çıkarılsa bile saatleri kaybolmasın diye
tabloda kalır.

### OR-78 · Turnike, elinde HAK kalmayan üyeye kolu çevirmez — dersleri biten ve fitness hakkı biten de kapıda kalır

*(2026-09-14, owner: "üyeliği olmayan, üyeliği biten kişi kapıda kalsın içeriye giremesin resepsiyona gitsin
dimi öyleydi zaten ama teyit et")* — **[[OR-53]]'ü genişletir.** Seçenekler sunuldu; iki soruda da "kapıda
kalsın" seçildi.

**Teyitte bulunan boşluk:** OR-53 "paketi olmayan"ı tarih penceresiyle ölçüyordu. Son ders kullanılınca paketin
durumu değişmiyor (`active` kalıyor, yalnızca `entitlement.exhausted` yazılıyor) — yani 8 dersin 8'ini bitirmiş
ama tarihi dolmamış üye kapıdan geçiyordu. Teyit anında canlıda böyle **2 üye** vardı (başka geçerli paketleri yok).
Limitli fitness hakkı bitince de kapı bilerek açılıyordu (v1.27: "aşım kaydedilir, kapı asla reddedilmez").

**Kural (yalnızca TURNİKEDE, yalnızca GİRİŞTE):** üye girer, eğer bugün geçerli paketlerinden en az birinde
- sınırsız erişim, **ya da** kalan ders, **ya da** bugüne tutulan (rezerve) ders, **ya da** kalan fitness girişi var;
- **ya da** hakkı bitmiş olsa bile **bu saate denk gelen bir ders rezervasyonu** var (derse gelen kapıda kalmaz).

Aksi hâlde kol dönmez, kod harcanmaz, ekran ve telefon **"resepsiyona uğrayın"** der, olay `member.entry_refused`
sebebiyle yazılır: `no_active_membership` · `no_credits_left` (dersleri bitti) · `no_entries_left` (fitness hakkı
bitti). Panoda "Dersleri bitmiş, turnikeden geçemedi — yenileme için arayın."

**Değişmeyenler, bilerek:** çıkış hiç sormaz; resepsiyonun panelden "Turnike Giriş"i ve elle açma paket sormaz
(insan karar verir); hibrit pakette fitness hakkı bitmiş ama pilates dersi kalan üye girer — kapı neden geldiğini
bilemez. Kalan hak aritmetiği entitlements modülünden gelir, kapıda ikinci kez yazılmadı.

### OR-79 · Kol dönmediyse üye aynı kapıyı 45 saniye içinde tekrar okutur ve kol BİR KEZ daha açılır

*(2026-09-14, owner: "olur olur öyle yap" — önerilen iyileştirmeye onay)* · Bağlam: *"hoşgeldiniz diyor yine geçiş
vermiyor kol ilerlemiyor."* Kaydı yazılmış ama kapıdan geçememiş üye tekrar okutunca çift-okuma koruması "az önce
geçti" diye reddediyordu; 45 saniye kapıda kalıyordu.

**Kural (yalnızca turnikede):** üyenin son geçişi **turnikeden**, **aynı yönde**, **45 sn içinde** ve **henüz yeniden
açılmamışsa**, tekrar okutma kodu harcar ve kolu bir kez daha çevirir. **Yeni giriş/çıkış yazılmaz** — doluluk,
yoklama, paket hakkı etkilenmez. Olay `turnstile.reopened { deviceId, direction, secondsSinceCrossing }`.

**Bilinen bedel (owner kabul etti):** üye aynı telefonla ikinci açılışta bir kişiyi daha sokabilir. Bu yüzden **bir
kez** ve kayıt altında: Hareket Merkezi'nde uyarı rengiyle görünür. Resepsiyonun elle geçirmesinden sonra yeniden
açma yok (orada resepsiyon zaten kapıda).

**OR-80 · Every ad campaign is its own sales period.** (2026-09-15)
*"Satış hunisini aslında her reklam döneminde yenilemek gerekir … 15 eylül reklamından gelenler diye ayraç
olsun, eski konuşmaları getirmesine gerek yok, en altta eski konuşmaları getir deyince getirsin."*

- The **owner** starts a period from Satış Hunisi (label + start day). Reception does not see the button.
- The funnel shows only the current period's leads. Older leads are **not touched and not marked lost**; they
  load on demand ("Eski adayları getir") and can still be advanced from there.
- The WhatsApp list (Sohbetler and Mesaj Hattı, formerly "WP Hattı") has three groups: first contact in this period ("… reklamından
  gelenler"), **known contacts who wrote in this period** (never hidden — the line is also the members' line),
  and older conversations on demand.
- First period: "15 Eylül reklamı", from 2026-09-15 00:00 TRT.

**OR-81 · The AI explains ad prices up front; the card/cash gap is bank commission.** (2026-09-15)
The 15 September Instagram ad shows the **cash/transfer** price for Fitness 3 and 6 months, Reformer 8 and PT 8,
but the **card** price (22.000 ₺) for Fitness 12 months. The ad stays as it is (owner chose B); the AI says so in
its **first price sentence** and gives the card amount from live data. A customer paying cash/transfer gets the
cash price from the panel. Asked why card costs more: *bank commissions*. Asked for more detail: call
0533 199 41 23. Hibrit packages have no campaign but the AI may still suggest them, prices from live data only.
The "prices valid until 15 September" sentence was removed.

**OR-82 · Members do not see their past reservations.** (2026-09-15)
*"Geçmiş rezervasyonların gün ve saati bize gözüksün, üyeye gözükmesin."* The member app and the web portal
show **upcoming** reservations only; the server returns `past: []` (the store build reads the same answer, so it
closed without a release). The panel keeps the full record with day, time and cancellations. Trigger: a member
disputed a class booked from her own account after seeing it in her past list — the history is discussed with
the studio, not argued from the member's screen. Replaces the 2026-09-01 "which statuses appear in the past" rule.

**OR-83 · "Bilgi alabilir miyim?" gets the packages in the first reply.** (2026-09-15)
An ad lead wrote *"Bilgi alabilir miyim?"* and the assistant only greeted and asked her name. Owner: *"direk paketler
hakkında bilgi versin."* Like a price question (02.09), a topic-less info request is answered in the SAME message:
package groups with live prices (cash and card together when they differ), the current campaign first, then "which
one interests you?" and a short name question. A plain greeting is not covered. Rule in `whatsapp-webhook.ts` (no
product names or prices in source); the studio's own example in `settings/ai.examples` matches it.

**OR-84 · Some packages are the desk's, and the AI never quotes them.** (2026-09-16)
*"AI fitness 1 aylık paket vermesin, o stüdyoda resepsiyona özgü, bundan hiç bahsetmesin; fitness 3 aylık, 6 aylık ve
12 aylık olarak fiyat verebilir."* Fitness 1 and 2 months (owner confirmed the second) are **desk-only**: they stay in
the catalogue and reception keeps selling them, but the WhatsApp assistant never sees them. Enforced by data, not by an
instruction: a product's **"AI bu paketin fiyatını verebilir"** switch (Paketler → paket formu) keeps the package out of
the live facts the model reads. Default is on; an older setup script that does not know the field leaves it as it is.

**OR-85 · PT is offered on a ladder, not to everyone, and it is not split by discipline.** (2026-09-16)
Owner: a PT package is **not** labelled fitness or pilates — *"kişinin hedefi ve sağlığına en uygun hangisiyse onunla
başlar, gerekirse hibrit devam ediyoruz"* — and that is sold as an advantage: there is no wrong package to pick. The default sales priority stays the **current campaign** (12-month fitness). PT is not offered to everyone from the
start. When someone names a **weight-loss goal or a health complaint**, the assistant first asks whether she has trained
before, then walks a ladder, one package at a time: **never trained / long break → PT** (road map with her trainer, a body
that adapts safely); **has trained → 12-month fitness**; **time or budget does not fit → hybrid**; **and only if she asks →
the rest**. PT is also the answer to *"başımızda hoca var mı"* — anyone asking for one-to-one attention. Said once, never
pushed; health details go to a human.

The three-way answer when she asks whether fitness has a trainer: **fitness** — first-day measurement, a programme built
for her goal, loaded into the app with video for every movement, feedback through the app, trainers on the floor to ask
any time, periodic weight and measurement follow-up; **reformer pilates** — every class led by a trainer, groups of up to
8, her own reformer; **PT** — entirely hers, the whole session with her trainer. In `settings/ai` (basics + the trainer
FAQ), not in code. PT 8 and PT 16 stay quotable by the AI; only PT PİLATES 6 AY is desk-only ([[OR-84]]).

**OR-86 · A balance older than a week is reception's job, at the door.** (2026-09-16)
Owner: *"1 haftadan fazladır borçlu olanlar dashboard'daki iş listesine eklensin; pilates rezervasyonu varsa şu gün şu
saatte gelecek, resepsiyon tahsilata baksın; QR ile içeride görülürse özellikle uyarı gelsin — bu kişi bir haftadan uzun
süredir borçlu, tahsilat için uygunluk sor."* The checklist row now carries the member's **next booked class** and says
plainly when she is **inside right now**; a QR check-in raises a warning at reception that does not auto-dismiss. The
reads happen only for balances at or over seven days — the threshold the insight rules already call "attention".

**OR-87 · Every dashboard tile opens its own screen, and a sale's events read as one line.** (2026-09-16)
*"Hepsi aynı ekranı aynı filtrelerle açıyor, anlaşılmıyor."* Sales → the sales report, collections → Kasa, open balance
and pending payments → Borçlular. In Hareket Merkezi the events of ONE operation (sale · payment · allocation, same
second) collapse into a single line that opens on press; grouping is by operation id, never by member — the same
member's two sales are two decisions. Payment lines now name the member, and the name links to her page.


**OR-88 · A late cancellation does not decide the credit for you, and going against the policy needs a reason.** (2026-09-16)
Owner, after a 18:30 booking was cancelled late and the credit refunded without anyone being asked: *"krediyi iade
etmesinde sorun yok öyle kalsın ama sormadı ne yapayım diye — yansın mı kalsın mı diye sorsun."* Inside the late window
the panel now preselects **nothing**: the staff member picks "kredi yansın" or "kredi iade" deliberately, and the cancel
button stays disabled until she does. Refunding against the policy also requires a written **reason** — it is a
correction, and a correction without a reason is an untraceable one ([[OR-86]] is the same instinct at the door). The
policy itself did not change; only the panel stopped answering on reception's behalf.

**OR-89 · Bir özel dersin kaç kişilik olduğuna owner karar verir, ve düet iki isme birden ayrılır.** (2026-09-16)
Owner: *"düet derslerimiz var, isme özel ders açabiliyoruz, 1 isim ekleyebiliyoruz ama 2. isme izin vermiyor"* →
**"özel derste kişi sayısını serbest bırakmak (2 kişi de, 3 kişi de açılabilir)"**. İki engel vardı: PT'nin en çok iki
kişilik olabileceğini söyleyen kural ve dersin **tek** bir üyeye kilitlenmesi. İkisi de kalktı. Artık bir özel ders kaç
koltuksa o kadar isme ayrılabilir; tek kural aritmetik — **isim sayısı koltuk sayısını aşamaz**. Düetin iki üyesi de
dersi kendi uygulamasında görür ve rezerve edebilir; başkası göremez. Rezervasyon alınmışken **isim eklenebilir**
(düet böyle dolar), ama **çıkarılamaz**: çıkarılan kişi rezervasyonu yapan olabilir, önce rezervasyon iptal edilmeli.
Kayıt tarafında `assignedMemberId` çoğullaştı (`class_session.scheduled` v6 + upcaster); eski dersler tek isimli
hâllerinden okunmaya devam ediyor, hiçbir kayıt geriye dönük değiştirilmedi.

**OR-90 · Borçlu satırın kendi tahsilat düğmesi vardır, ve o para o borca gider.** (2026-09-16)
Owner: *"satışlarda borçlu olan hareketin sağına, iptalin yanına bir de tahsilat al butonu koy; direk bu borca ilişkin
ödemeyi al ve borcundan düş, tam borç karşılıysa bu parçayı kapat."* Üye cari hesabında **kalanı olan** her satış
satırında "Tahsilat Al" düğmesi çıkar: diyalog o satışın kalan tutarıyla açılır ve tahsilat **yalnızca o satışa**
mahsup edilir — tam karşılarsa satış "Tahsil edildi"ye döner. Üstteki genel "Tahsilat Al" düğmesi eskisi gibi
çalışmaya devam eder: hedef verilmediğinde para **en eski borçtan** başlayarak dağılır. Hedefli tahsilat, hedefi
alamıyorsa reddedilir; sessizce başka bir borca kaymaz ([[OR-37]] — bir paket linkinin başka bir satışı kapatması
tam olarak bu yüzden yasak). Satış borçtan azını istiyorsa fazlası üyenin alacağı olarak durur, uydurulmaz.

**OR-91 · Herkese açık her yerde TEK fiyat yazar, o da kart fiyatıdır ve "kredi kartı" denmez.** (2026-09-16)
Owner, reklamdan gelen bir müşterinin sitede 8.500 ₺ görüp panelde 9.500 ₺ ile karşılaşması üzerine: *"tek fiyat kk
olsun, kk vs demeyelim; o da kk fiyatları gelsin, onda da kk demesin."* Tanıtım sitesi ve `/uyelik` sayfası artık paket
başına **tek rakam** gösteriyor — kart fiyatı, etiketsiz. Nakit fiyat stüdyonun içindeki iştir; herkese açık sayfada
iki rakam göstermek, müşterinin aklına küçük olanı yazıp kasada büyüğünü bulması demekti ([[OR-81]]'in devamı).
**Taksit:** genel kural **3 taksite kadar, vade farkı uygulanır**; 12 Aylık Fitness'ta kampanya gereği **peşin fiyatına
3 taksit** (vade farkı yok). Sitede yazan "6 taksite kadar" yanlıştı ve kaldırıldı — tutulamayacak söz, sözsüzlükten
kötüdür. Panel ayarındaki `maxInstallments` hâlâ 6; ödeme linkleri onu okuyor, owner 3'e çekecek.

**OR-92 · Bir üye pilatese günde bir kez rezervasyon yapar.** (2026-09-17)
Owner: *"pilatese bugün hem 19 hem de 20'ye rezervasyon yapan olmuş, günde 1 randevu yapılsın."* Kontenjan sekiz
kişilik ve ikinci koltuk başka bir üyenin hakkıydı. Kural KOD DEĞİL VERİ: `dailyReservationLimit` Package Rules
2.0'dan beri rezervasyon kararında uygulanıyordu, ama paketlerde boş bırakılmıştı — yalnızca PT 8 Ders'te 1 yazılıydı.
Dört reformer paketi ve pilates içeren beş hibrit pakete **1** yazıldı (`tools/migration/daily-reservation-limit-2026-09-17.ts`).
Kapsam owner'ın cümlesi kadar: *"reformer da hibritin pilatesinde de"*. **Hibritte fitness etkilenmez** — fitness tarafı
rezervasyon değil GİRİŞ hakkıdır (ajandada fitness seansı yoktur; rezervasyon yalnızca pilates ve PT içindir).
Geçmişe dönük iptal yok: kural yeni rezervasyonu bağlar, bugün alınmış çift kayıtlar durur.

**OR-93 · Kırmızı liste: sürekli iptal edenler görünür olur.** (2026-09-17)
Owner: *"bir yerde devamlı iptal edenler diye kırmızı liste adında bir şey olsa güzel olur… günlük, 1 hafta ve 30 gün
şeklinde en çok iptal edenleri bir listede görelim ve 30 gün boyunca sayalım."* Panoda **"Kırmızı liste — en çok iptal
edenler"** kutusu (son 30 gün, çoktan aza) ve Raporlar'da **"Kırmızı liste (iptaller)"** raporu: üye × bugün · son 7 gün
· dönem toplamı · **geç iptal** · son iptal. Sayım **iptal anına** göredir (`resolvedAt`), dersin saatine göre değil —
bugün iptal edilen ders gelecek haftaya ait olabilir. Geç iptal ayrı sütundur: dersi bir gün önce bırakmakla başlamasına
iki saat kala bırakmak stüdyoya aynı şeyi yapmaz. Üç ve üzeri iptal panoda uyarı rengine döner; liste bir CEZA değil,
konuşma başlatma listesidir.

**OR-94 · Ders iptali/erteleme AI'ın işi değildir — kural bile söylemez.** (2026-09-17)
Bir üye *"7'deki dersimi 8'e alabilir miyiz"* diye yazdı; AI *"maalesef ders iptallerimiz 6 saate kadardır"* dedi.
Owner: *"bu gibi durumlarda iptal yok 6 saate kadar; bir de AI buna karışmasın, 0533 199 41 23 numaralı telefondan
ulaşın desin."* Altı saat kuralı **iç bilgidir**: resepsiyon uygular ve gerektiğinde esnetir. AI'ın kuralı okuması,
stüdyonun jest yapabileceği bir yerde kapıyı kapatıyor — üstelik AI o esnekliğe karar veremez. `settings/ai`
(`neverDo` + `policies`) güncellendi: iptal/erteleme/saat değiştirme konusuna hiç girilmez, tek cevap kısa bir
anlayış cümlesi + telefon. Yönlendirme zaten `escalation`'da vardı; eksik olan, AI'ın süreyi ezbere söylemesini
yasaklamaktı.

**OR-95 · Katalogda karşılığı olmayan satış: serbest kalem.** (2026-09-17)
Owner 6 aylık bir paketi 12 aya tamamlayıp 6.750 ₺ aldı ve bunu sisteme yazacak yer yoktu. Katalogda "tamamlama"
ürünü AÇILMADI: fark her seferinde başka bir sayıdır (ne zaman alındığına, kart mı nakit mi olduğuna göre) ve her
istisna için ürün açmak fiyat listesini çöplüğe çevirir. Üye → Cari Hesap'ta **"Satış Ekle"**: açıklama + tutar,
tahsilat aynı işlemde alınır ya da borç olarak bırakılır. Paket farkı, ek hizmet, telafi — hepsi buradan.
**Bilinen sınır:** mahsup edilmemiş bir ödeme, sonradan açılan satışa KENDİLİĞİNDEN bağlanmaz. Panelin bunu vaat
eden cümlesi düzeltildi; para zaten alınmışsa doğru yol o tahsilatı iptal edip satışı tahsilatıyla yeniden yazmaktır
(kasa etkisi sıfır, kayıt tek harekete iner).

**OR-96 · Tek check-in raporu, ve gün gün kaç giriş olduğu.** (2026-09-17)
Owner: *"üstteki check-in günlük haftalık aylık olmasına gerek yok, altta filtre var zaten."* Üç rapor aynı soruyu üç
kez soruyordu; dönemi zaten tarih aralığı seçicisi belirliyor. Tek **"Check-in raporu"** kaldı: satır = bir üye,
seçilen aralıkta kaç kez girdi, ilk girişi, son çıkışı, hangi yoldan. "Dönem" sütunu kalktı.
Ve ikinci istek: *"gün gün toplam kaç giriş olmuş o da olmalı — dün 15, bugün 10, 2 gün içinde 25 gibi."* Özet satırı
artık toplamın yanında **günlük dağılımı** da yazıyor (14 günden uzun aralıkta ilk 14 gün + "+N gün daha"), çünkü
"kaç kişi geldi" ile "hangi gün kalabalıktık" ayrı sorulardır ve ikincisini yalnızca kırılım cevaplar.

**OR-97 · Reklam yayındayken çalışan hatta dokunulmaz.** (2026-09-18)
WhatsApp'a düğmeli/menülü ilk karşılama (Cloud API `interactive`) konuşuldu ve owner **istemedi**:
*"neyse ya hiçbir şey yapmayalım, reklam zamanındayız, şimdi operasyonel risk almayalım, böyle kalsın."*
Karar teknik değil zamanlamayla ilgili — iş küçüktü, ama reklam akarken AI hattındaki her değişiklik canlı bir satış
kanalını riske atar. **Gerekçe kayıtta kalsın ki ileride sıfırdan tartışılmasın:** düğmeler eklenecekse gönderme ve
`button_reply` yanıtını OKUMA birlikte yapılmalı — webhook bugün `type !== 'text'` olan her mesajı iz bırakmadan
atıyor (`whatsapp-webhook.ts`), yani yarım kurulum "düğmeye bastım, kimse cevap vermedi" demektir. Tasarım da
kararlaştırılmıştı: düğmeler yalnızca İLK temasta, AI'ın normal cevabının ardından tek mesaj (üç düğme —
fiyatlar · nasıl başlarım · üyeyim işlemim var; üçüncüsü AI'a hiç uğramadan 0533'e yönlendirir).
0850 numarasına geçiş de aynı sebeple ertelendi: teknik engel yok (WhatsApp numara türüne bakmaz), ama numara
değişince sohbet geçmişi taşınmaz ve reklamdaki numara değişir.

**OR-98 · Borçlu satırında tik, "ne dedi" diye sorar; not üyeye bağlı kalır.** (2026-09-18)
Owner: *"burada da tıklayınca not olsun — ödeme yapacak şu gün falan diye, ya da iptal edecek."* İş listesindeki borç
satırı tek dokunuşla "tamamlandı" oluyordu; oysa dört ayrı sonuç var ve hepsi ayrı iş: **para alındı** (satır kapanır),
**bir güne sözlendi** (satır o güne kadar susar, not durur), **üye ayrılmak istiyor**, **ulaşılamadı**. Not artık günlük
tik kaydında değil — o atılabilir sayılıyor ve sabah siliniyor — **üyeye bağlı** kendi kaydında duruyor, borç kapanana
kadar satırın altında görünüyor. Tarih verilirse satır o sabaha kadar listeden düşer: *"22'sinde ödeyecek"* diyen birini
19'unda tekrar aramak tahsilat değil tacizdir; tarih geçince satır notuyla birlikte geri gelir.
**"İptal edecek" notu ayrıca ÜYENİN KENDİ KAYDINA işlenir** (owner'ın isteği): borç kapanınca takip notu anlamını
yitirir, ama "ayrılmak istiyor" üyenin geçmişidir ve orada kalmalıdır. Mevcut not ezilmez, tarih ve personel adıyla
üstüne eklenir.

**OR-99 · Uygulama öne geldiğinde veriyi tazeler; gün dönmüşse koşulsuz.** (2026-09-18)
Owner: *"uygulama açıldı, dün ajandaya baktı, arka plana aldı, bir gün sonra açtı — yenilenme olmadığı için eski
ajandayı görüyor, 'boşmuş' diyor ama dolu çıkıyor, alamıyorum diye bizi arıyor."* Üye uygulamayı kapatmaz, arka plana
atar; ekran kurulu kaldığı için hiçbir yükleme yeniden çalışmıyordu. Bu bir hata mesajı değil, **yanlış bir gerçeklik**:
dolu dersi boş gösterir. `useFetch` artık öne dönüşte tazeliyor — son yüklemeden 60 sn geçtiyse, **gün değiştiyse
süreye bakmadan**. Tazeleme sessiz: `loading` yakılmaz, yoksa uygulamaya her dönüşte ekran iskelete düşer. Ajandada
seçili gün de haftadan çıkmışsa bugüne döner. Kanca 13 ekranın ortak yükleyicisi olduğu için düzeltme hepsini kapsar.

**OR-100 · Üyeye yalnızca İPTAL bildirimi gider.** (2026-09-18)
Owner kendi telefonunda arka arkaya *"Ödeme Onayı · Ödeme Onayı · Abonelik Eklendi"* gördü ve kesti:
*"hiçbir şeyden iptal haricinde bildirim gönderme."* Bir paket satışı üyeye üç mesaj birden düşürüyordu; stüdyonun
sesi, üyenin gerçekten önemsediği mesajın yanında değersizleşir.
**Susan:** üyeye (`member`) ve derse kayıtlı herkese (`roster`) giden bildirimlerin tamamı — ödeme alındı, paket
tanımlandı, kredi azaldı/bitti, paket bitiyor/doldu, rezervasyon onayı/taşındı, ders hatırlatma, cüzdan, taksit,
iade, program yayınlandı, geri bildirim yanıtlandı.
**Susmayan:** **iptal** — hem üyenin rezervasyon iptali (`booking_cancelled`) hem stüdyonun ders iptali
(`session_cancelled`). İptali duyurmamak üyeyi kapalı kapıya göndermektir.
**Ve paket tanımlandı** (`package_created`, owner aynı gün): *"paket eklendi diye bildirim gitsin ama tutar
gitmesin."* Şablon zaten tutar taşımıyor — *"{paket} üyeliğiniz tanımlandı"*. Parayı söyleyen bildirim
`payment_received`'dı ve kapalı kalıyor: üyenin bilmek istediği şey hakkının başladığıdır, ne ödediği değil.
**Dokunulmayan:** sahibe/resepsiyona giden arıza uyarıları (kasa farkı, işlem hatası, sistem hatası, iletilemeyen
bildirim). Onlar müşteriye değil stüdyoya gider; susturulmaları arızayı görünmez yapardı ve owner'ın cümlesi
müşteriye giden gürültü hakkındaydı.
**Ve iptal bildirimi de WhatsApp'a/e-postaya GİTMEZ** (owner, aynı gün): *"sadece iptal ederse bildirim gitsin,
wp'a gerek yok, maile de."* Üyeye giden bildirimler `forceChannels` ile **yalnızca `in_app` + `push`**'a indirildi:
telefonda uygulamanın bildirimi çıkar, uygulamada kaydı durur. Stüdyonun WhatsApp hattı satış ve gerçek konuşma
içindir; oraya düşen otomatik mesaj, üyenin okuduğu tek kanalı gürültüye çevirir.
Kural tablosu **silinmedi**, bir izin listesiyle süzülüyor (`on-event-notify.ts`): fikir değişirse tek satırda geri
açılır ve o zamana kadar hangi bildirimlerin var olduğu kayıtta kalır.

**OR-101 · "Gelmeyecek" bir iptal değildir: koltuk boşalır, hak yanar, kayıt durur — ve ÜYE BUNU GÖRMEZ.** (2026-09-18)
Owner: *"bazen gelmeyen kişi oluyor, orada boşluk oluyor ama sistem bilmiyor; kontenjan düzenlenerek yeni üye
atayabilelim."* Ardından, kritik cümle: *"yanacak evet, üye derse gelememiş bu bizim problemimiz değil — ama
rezervasyon düşmüş gözükmemeli sakın, sonra kredisinin peşine düşerler."*
Çözüm **kapasite artırmak değil**: Reformer Salonu sekiz reformerli, dokuzuncu kişiye alet yok. Çözüm **iptal de
değil**: iptal, üyeye "rezervasyonum silindi, kredim geri gelsin" demek için haklı bir zemin verir.
Doğru model **gelmedi (no-show)**: rezervasyon kaydı YERİNDE kalır, hak politikaya göre yanar (Reformer'da yanar),
ve ders **henüz başlamamışsa koltuk boşalır** — resepsiyon yerine başkasını alır. Ders başladıktan sonra işaretlenen
no-show koltuğa DOKUNMAZ: o dersin doluluğu artık bir kayıttır, geçmişe dönük düşürmek raporu bozar.
**Üyeye bildirim gitmez** — no-show'un bildirim kuralı yoktur ([[OR-100]] ile zaten yalnızca iptal ve paket bildirimi
gidiyor). Rezervasyon satırındaki düğme yalnızca ders başlamadan görünür; onay kutusu hakkın yanacağını söyler.

**BU YÖNETİMSEL BİR İŞARETTİR, ÜYEYE GÖRÜNMEZ** (owner, aynı gün, netleştirme): *"üye rezervasyonunu kendi ekranında
görsün, her şey olağan akışında gözüksün; bunu sadece panelde biz görecez."* Üyenin uygulamasında rezervasyonu
**yerinde durur** — yaklaşan listesinden DÜŞMEZ (`portal-query`: `booked` VEYA `no_show`). Hakkı yanmıştır ve bunu
paket kartındaki kredi sayısında görür, ama rezervasyonunun silindiğini görmez: silinmiş görünse, kredisinin peşine
düşmek için haklı bir zemini olurdu. Aynı derse ikinci kez rezervasyon yapması da engellenir (kendi hakkını ikinci
kez yakmasın). Koltuk boşaldığı için yerine atanan yeni üye NORMAL akışta ilerler: kredisi düşer, rezervasyonu her
yerde görünür.

**OR-102 · Duraklatılmış üyenin de paketi görünür.** (2026-09-18)
Owner: *"duraklatılmış üyelerin paket bilgileri neden yok? Başlangıç ve bitiş olsun, kalan kredi falan olsun."*
Üye listesi yalnızca AKTİF paketi okuyordu; paketi bitmiş üyede okuyacak bir şey bulamayınca bütün sütunlar "—"
kalıyordu — oysa geri kazanma listesinin sorduğu şey tam da budur: ne almıştı, ne zaman bitti, üstünde kaç ders kaldı.
Artık aktif paket yoksa **en son sona eren** paket gösteriliyor. Aktif paket her zaman kazanır (varken bitmişi
göstermek üyeyi olduğundan kötü gösterir). "Kalan gün" bitmiş pakette yazılmaz: "0 gün" ile "bugün bitiyor" aynı şey
değildir ve ikisini aynı hücrede göstermek okuyanı yanıltır — tarihler zaten bitişi söyler.

**OR-103 · Hibrit, Pilates de Fitness de değildir: üçüncü bir paket türüdür.** (2026-09-18)
Owner: *"Üye filtrelerinde hibriti de Pilates'te sayıyor, hâlbuki Pilates ile hibrit farklı paketler; aynı şekilde
Fitness'ta da hibrit var — buradaki ayrımı sağla."* Bir demet teknik olarak bir pilates + bir fitness bileşeni verir,
ve kod bunu doğru okuyordu: aynı üye üç çipte birden çıkıyordu (Pilates 80 · Fitness 117 · Hibrit 18, toplamı üye
sayısını aşıyor). Ama stüdyonun dilinde **"Pilates üyesi" pilates paketi SATIN ALMIŞ kişidir**; hibrit üye kendi
adıyla anılan üçüncü şeydir. Demet bileşenleri artık kategori filtrelerine girmez — çiplerin üstündeki rakam
toplanabilir olmalıdır, çünkü o rakam ekranın bütün varlık sebebidir. Demetin YANINDA ayrıca düz bir paket almışsa
o paketin çipinde görünmeye devam eder: kural demetin verdiği şeyle ilgilidir, üyeyle değil.

**OR-104 · Check-in ekranı bugün kimin NE İÇİN geldiğini de sayar.** (2026-09-18)
Owner: *"Kaç tanesi fitness, kaç tanesi pilates için gelmiş diye sayı versene."* Bir check-in kaydı niyeti bilmez —
kapıdan geçiş dersin kendisi değildir (Doc 2: check-in ≠ attendance). Amacı **rezervasyon** söyler: o gün rezervasyonu
olan üye o dersin kategorisi için gelmiştir; rezervasyonu olmayan giriş serbest kullanımdır, yani fitness — bu
stüdyoda reformer ve PT rezervasyonsuz kullanılamaz, sınırsız fitness ise hiç rezervasyon yapmaz. İptal edilen
rezervasyon sayılmaz: iptal ettiği dersin kategorisi, o gün kapıdan geçmesinin sebebi olamaz. Sayım **kişi başınadır**
(aynı üyenin ikinci girişi ayrı bir "kim geldi" değildir), bu yüzden üç rakamın toplamı "Farklı üye"ye eşittir.

**OR-105 · Panodaki tik notu O GÜNE aittir; kalıcı yeri adayın/üyenin kendi kaydıdır.** (2026-09-19)
Owner: *"Bugün ilgilenmen gerekenlerde doldurulan notları nerden görüyorum?"* — 18 Eylül'de on not yazılmıştı
("pazartesi gelecek", "arandı bakmadı dönüş yapmadı", "konuşuldu arkadaşını bekliyor…"), ertesi sabah pano yeni günle
sıfırdan doldu ve notlar görünmez oldu. Notlar kaybolmamıştı: `checklistDone/{gün}` içinde o günün kaydı olarak,
ayrıca adayın **arama kaydı** (`interactions`) olarak duruyordu — ama ikincisini görmenin tek yolu Canlı akış'tı.
**Kural:** günlük not günlüktür, kalıcı not sorulduğu yerde durur. Satış Hunisi'ndeki aday kartı artık son görüşmeyi
ve tarihini gösterir (huni başına TEK okuma; boş metinli kayıt atlanır — kartta boş satır, notun kaybolduğunu
düşündürür). Üye tarafında karşılığı zaten vardı: "iptal edecek" notu üyenin kendi **Not** alanına işleniyor ([[OR-98]]).

**OR-106 · Paket sütunu, bakılan filtreyi izler.** (2026-09-19)
Owner: *"Pilates'te fitness paketi gördüm ya; hem fitness hem pilates varsa burada pilates desin, niye fitness diyor?"*
Filtre doğru üyeyi buluyordu — o üyenin ayrıca pilates paketi var — ama satır tek bir **birincil** paket taşıyordu ve o
her zaman "en geç biten"di ([[OR-102]]). Kategori filtresi (Pilates · Fitness · PT) açıkken satır artık **o kategorinin**
paketini, tarihlerini, kalan gününü ve kredisini gösterir; aynı kategoride birden fazla paket varsa aktif olan kazanır.
Kategori dışı filtrelerde (Tümü, Borçlu, Bitecek…) davranış değişmez: orada "en geç biten" doğru cevaptır, çünkü üyeyi
en uzun süre aktif tutan pakettir. **İlke:** ekran hangi soruyla açıldığını bilir, ve sütun o sorunun cevabını yazar.

**OR-107 · Panoya yazılan notların bir adresi vardır: Raporlar → Notlar.** (2026-09-22)
Owner: *"Şuradaki işlere not ekliyorlar, bunu bir ekran yap da görelim bir yerde."* Tik notu o günün belgesinde
(`checklistDone/{gün}`) duruyor ve pano her sabah yeniden kurulduğu için ertesi gün görünmüyordu ([[OR-105]]).
Artık aralıktaki bütün notlar tek raporda: tarih · yazan · iş · ilgili kişi · not. **İşin başlığı tik anında
donduruluyor** (`TickedItem.title`), çünkü satır yarın yeniden kurulamaz — kimlikten geriye isim çözmek yalnızca
konuyu verir, işi vermez; başlığı olmayan eski kayıtlarda iş TÜRÜ yazılır. Notu olmayan tik rapora girmez: bu rapor
"ne yazıldı"yı sorar, "ne tiklendi"yi değil. Okuma aralık kadar gündür, en çok 120 gün.

**OR-108 · "Sistem donuyor" iki ayrı arızaydı: eski sekme ve soğuk sunucu.** (2026-09-22)
Owner: *"Resepsiyon sistem bazen donuyor, arada çok yavaş diyor; bende öyle problem olmuyor."* Fark, sekmeyi bütün
gün açık bırakmaktı.

**1. Eski sekme.** Panele sürüm çıktığında açık sekmenin çağırdığı Server Action sunucuda yok olur. Turnike
yoklamaları (check-in ekranı 30 sn, her sayfadaki dock 60 sn) bu hatayı YUTUP kapıları *"çevrimdışı"* gösteriyordu:
resepsiyon turnikeyi açamıyor, ekran tepki vermiyor — gördüğü şey "donma". Log kanıtı: 19 Eylül 17:36–21:13 arası
kesintisiz dakikada iki hata; 22 Eylül 13:10 deploy'undan sonra 13:20–13:37 arası 100+ hata. **Kural:** bir sekmenin
sürüm geride kalması GEÇİCİ BİR AĞ HATASI DEĞİLDİR — kendiliğinden düzelmez. Yoklama da olsa, kaydetme de olsa
tek doğru davranış `isStaleDeployment` ile tanıyıp kullanıcıya söylemek ve sayfayı yenilemektir. Panele ayrıca bir
hata sınırı (`(staff)/error.tsx`) eklendi: render sırasında düşen sayfa artık boş ekran değil, sebebini söyleyen ekran.

**2. Soğuk sunucu.** `apphosting.yaml`'da 14 Ağustos'tan beri `minInstances: 1` yazıyordu ve App Hosting bunu BUILD
yapılandırmasına kaydediyordu — ama Cloud Run servisine uygulamamıştı (`minScale: 0`). Sonuç: boştan dönen ilk istek
12.3 saniye; ısınmış istek 0.07 saniye. 22 Eylül'de Cloud Run'a elle uygulandı (`gcloud run services update
--min-instances=1`). **Ayar her rollout'ta siliniyor** — 22 Eylül'de üç deploy, üç sıfırlama. Bu yüzden elle
kontrol bırakılmadı: **`minInstancesGuard`** (Cloud Function, **10 dakikada bir**) sıfırı görüp 1'e geri koyuyor.
**Koruyucu sıfırlamayı ÖNLEMEZ, onu atlatır:** canlı ölçümde koruyucu katı 1'e çekti, App Hosting'in rollout'u 22
saniye sonra üzerine yazdı. Yani deploy ile koruyucunun bir sonraki turu arasında panelin uyuyabildiği kısa bir
pencere kalır — gündüz deploydan sonra tek bir isteğin 12 saniye beklemesi hâlâ mümkün, ama akşam boyu sürmesi değil.
**Sıfır bir YOKLUK olarak görünür:** Cloud Run kat sıfırken `minInstanceCount` alanını hiç döndürmüyor, ve koruyucunun
ilk sürümü "tam 0 mı?" diye sorduğu için tam da var olma sebebi olan durumda sessiz kalıyordu — canlı serviste kat
bilerek sıfırlanıp denenerek yakalandı. Artık okunabilen bir `scaling` nesnesinde kat yoksa sıfır sayılır. Daha yüksek
bir değer birinin bilinçli kararıdır ve otomasyon insanın kararını geri almaz; `scaling` hiç yoksa (API şekli
değişmiştir) hiçbir şey yapmaz. Her onarım loga `minInstances: floor was 0 after a rollout` diye
düşer, ve o satırların sayısı yukarı akış hatasının (firebase-tools #10775 · #10606) hâlâ sürdüğünün kanıtıdır.

**OR-109 · Çift-okuma koruması AYNI YÖNE bakar; girip hemen çıkmak bir tekrar değildir.** (2026-09-22)
Owner: *"Turnike çıkış QR okutuyorsun, ötüyor ama kol dönmüyor."* Koruma son geçişe bakıyordu, o geçişin YÖNÜNE
değil — 17:00:41'de giriş yapan owner 17:00:56 ve 17:01:25'te çıkış okuttu, ikisi de `checkin_too_soon` ile
reddedildi, kod harcanmadı, kol dönmedi. OR-79'un "kol dönmediyse bir kez daha aç" kuralı da kurtarmıyordu: o kural
AYNI yönde tekrar okutmayı arar. Artık 45 saniyelik pencere yalnızca **aynı yöndeki** son geçişe uygulanır; aynı
kapıyı iki kez okutmak hâlâ reddedilir. Yön bilinmiyorsa (resepsiyonun elle kaydı) eski davranış sürer.
**Ders:** "aynı geçiş iki kez" demek, aynı KAPIYI iki kez okutmak demektir — girip çıkmak iki ayrı harekettir.

**OR-110 · Kontenjan adminindir: geçmiş derste de değişir, oda kapasitesi tavan değildir.** (2026-09-22)
Owner: *"Kontenjanı elle yükseltebilelim… stüdyonun kapasitesi seni ilgilendirmez, default neyse o kalsın ama admin
değiştirmek isterse yapsın, itiraz etmesin. Bunu kesinlikle yap!"* ve *"geçmişte olsa ne olursa olsun kontenjan
artırabilelim."* İki itiraz kaldırıldı: **(1)** "başlamış ders düzenlenemez" artık kontenjanı kapsamıyor — dokuzuncu
kişi masaya ders bittikten sonra geliyor ("Sonradan üye ekle") ve kontenjan kapalıyken sisteme hiç giremiyordu;
**(2)** oda kapasitesi tavanı kalktı — odanın kaç makinesi olduğunu stüdyo bilir, varsayılan hâlâ odadan gelir.
Eğitmen · salon · saat için "başlamış ders düzenlenemez" aynen duruyor: olmuş bir şeyi değiştirmek olurdu.
**Kalan iki sınır itiraz değil, tutarlılık:** kontenjan ne mevcut rezervasyon sayısının ne de yeri söz verilmiş
isimlerin altına düşebilir, ve iptal edilmiş seansın kontenjanı yoktur.

**OR-111 · Panel kendi sürümünü bilir; eski sekme kayıt yapamadığını SÖYLER.** (2026-09-22)
Işıl: *"Çok sıkıntı yaşıyoruz. İki bilgisayarda aynı."* Sabahtan açık iki sekme, gün içinde üç deploy — üye kaydı ve
paket satışı *"Kaydedilemedi. Lütfen tekrar deneyin."* diyordu. Cümle, yapılabilecek TEK yanlış şeyi öneriyordu:
17:58–17:59 arasında saniyede bir 404, hiçbiri sunucuya ulaşmadı; tekrar denemek sekme yenilenene kadar asla çalışmaz.
**Teşhis metne bakarak yapılamaz:** Next'in istemciye verdiği hata, sunucunun logladığı "Failed to find Server Action"
değil — `isStaleDeployment` bu yüzden tutmadı. Artık karşılaştırma var: çalışan revizyonun adı sayfaya gömülüyor,
`/api/version` sunucunun o anki adını veriyor. **Arka plandaki sekme sessizce yenilenir** (kimse bir şey yazmıyor,
kaybedilecek bir şey yok), **öndeki sekme sorar** — yarım doldurulmuş bir üye formunu ayağının altından çekmek,
çözdüğünden büyük bir sorun yaratır. Sekmeye dönüldüğü anda da kontrol edilir; gün içi açık kalan sekmenin en
kritik anı odur.

**OR-112 · Başarılı bir okumadan sonra kamera kapanır — ikinci okuma bir KARAR olmalıdır.** (2026-09-22)
Owner: *"Üyeler giriş QR okuttuktan sonra kamera açık kalıyor ya, ellerinde o ara çıkışı da mı okutuyorlar?"*
Kayıt doğruladı: **19:10:16 giriş, 19:10:27 çıkış — aynı üye, on bir saniye, ikisi de turnikeden.** İki kapı yan
yana; giriş kodunu okutup içeri yürüyen üyenin elindeki telefon, çıkış ekranının kodunu da görüyor ve kamera onu
sormadan okuyor. Üye içeride, sistem onu dışarıda sanıyor.
Mevcut `handled` kilidi bunu engellemiyordu: o kilit AYNI karenin saniyede birkaç kez çözülmesine karşı ve 2,5
saniyede açılıyor — on bir saniye sonrası onun için meşru bir yeni okumadır, ve teknik olarak öyle de (kod farklı,
kapı farklı). **Kural:** bir geçiş kaydedildiği anda kamera kapanır; tekrar okutmak isteyen "Tara"ya basar, ki bu
bir insan kararıdır. Web portalı bunu zaten yapıyordu (`setScanning(false)`), mobil uygulama yapmıyordu.
**Bu, 45 saniyelik çift-okuma korumasının yerini tutar değil, tamamlayıcısıdır** ([[OR-109]]): koruma aynı kapının
tekrarına bakar, bu ise iki ayrı kapının birbirini takip etmesine.

**OR-113 · Ters kapı saniyeler içinde okutulamaz: o bir insan değil, açık kalmış bir kameradır.** (2026-09-25)
Owner: *"Gözümle görüp şahit oldum, çıkış yaptı bu üye — kamerası açıktı, girişte de yaptı aynı anda. Zaten anlık
çıkış yapan kişi giriş niye yapsın, di mi?"* Kayıt onu doğruladı: **12:42:22 çıkış, 12:42:26 giriş** — dört saniye,
aynı üye, iki ayrı kapı; üye dışarıdayken sistem onu içeride sandı. Bir gün önce aynı şeyin tersi olmuştu: girişten
**11 saniye** sonra çıkış.
Yön bazlı koruma ([[OR-109]]) ters kapıyı BİLEREK serbest bırakmıştı — girip hemen çıkmak meşrudur ve owner haklı
olarak "kapıda bekliyorum" demişti. Meşru olmayan, bunun saniyeler içinde olması. **Kural:** aynı kapı 45 saniye,
**ters kapı 15 saniye**. On beş, iki ölçümün arasına düşen tek aralık: kamera kazası 4–11 saniyede oluyor, kapıdan
geçip dönüp öbür kapıya varmak bundan uzun sürüyor. Resepsiyonun elle yazdığı kayıt muaf — orada yönü söyleyen bir
insan var. Telefon tarafındaki kalıcı çözüm ayrıca yapıldı ([[OR-112]]): okuma biter bitmez kamera kapanıyor.

**OR-114 · Odanın kapasitesi bir VARSAYILANDIR, tavan değil — seans açarken de.** (2026-09-25)
Owner: *"Düet derse 2 kişi de bazen 3 de ekleyebiliyoruz; adıyla uyumlu değil ama PT dersi açarken 3 de yapılabilsin."*
Düet Salonu 2, PT Salonu 1 kişilik tanımlıydı ve bu sayılar **seans açmayı engelliyordu**: ekrandaki kapasite alanı
serbest olsa da domain reddediyordu. Kontenjan kararı bir gün önce adminin olmuştu ([[OR-110]]); aynı şeyin seans
AÇILIRKEN ve salon DEĞİŞTİRİLİRKEN geçerli olmaması tutarsızlıktı. Artık üç yerde de oda kapasitesi kontrol edilmiyor.
**Kalan iki ret tercih değil, veri hatasıdır:** başka şubenin odası, ve kapalı salon. Bu değişiklik **I-23 invariant'ını
ve AD-48'i gevşetir**; gerekçe `docs/architecture/11-scheduling-foundation.md` içinde yazılıdır.

**OR-115 · Dönüşüm = üye olan ÷ bütün adaylar; ve "üye oldu"yu huni kendisi görür.** (2026-09-27)
Owner: *"Satış hunisinde üye olanlar… dönüş %0 değildir ya, illa kaydolan yok mu soranlarda?"* Değildi. Ölçüm:
15 Eylül döneminin **74 adayından ikisinin telefonu üye kaydına denk geliyordu** (Betül Gürsoy, Fatma Karagülle) —
yani gerçek dönüşüm %3'tü, %0 değil. İki ayrı kusur rakamı sıfıra kilitlemişti:
**(1) Formül** `kazanılan ÷ (kazanılan + kaybedilen)` idi — 74 açık adayı paydaya hiç almıyordu. "Dönüşüm" bir
reklamın sorusudur: kaç kişi sordu, kaçı üye oldu. Payda bütün adaylardır.
**(2) Akış** — `stage = 'won'` hiç yazılmıyor, çünkü resepsiyon üyeyi Üyeler ekranından açıyor, huninin "Üye Yap"
düğmesinden değil. Kayıt doğru yapılıyor; kapanmayan şey aday.
**Kural:** huni, üye olmayı İKİ kaynaktan okur — kendi işareti VEYA adayın telefonunun bir üyeye denk gelmesi
(`members_by_phone`, AD-40'ın zaten tuttuğu benzersizlik indeksi; huni başına tek `getAll`). Kimse bir düğmeye
basmasa bile rakam doğruyu söyler. **Kart görünür kalır** ve üstünde "Üye oldu — kaydı aç" rozeti taşır: sayıyı
düzeltmek yetmez, resepsiyon o kartı görmeden huniyi kapatamaz. Başlıktaki "açık aday" sayısı üye olanları saymaz.

**GENİŞLETİLDİ (owner, aynı gün):** *"Hangi aşamada olursa olsun sistemde kayıt olmuşsa her şekilde bunu dönüşüme
yaz ve üye oldu diye etiketle."* Eşleşme artık **üç listede birden** çalışıyor: dönemin açık adayları, **kaybedilenler**
ve **eski dönem adayları**. Kaybedildi işaretlenip sonra üye olan biri listede kayıp görünmeye devam ederse hem rakam
hem hafıza yanlış kalır — o satır da yeşil "Üye oldu" rozetini taşır. Telefon anahtarı (`90` + son on hane) tek bir
yerde yaşıyor: eşleşmeyi KURAN ile SORAN aynı kuralı kullanmazsa harita dolu görünür, sorgu hep boş döner ve bunu
kimse fark etmez.

**OR-116 · Stüdyonun verdiği söz, bir iş satırıdır — kimse hatırlamak zorunda kalmasın.** (2026-09-29)
Owner bir sohbet gösterdi: üye *"bana uygulama için kod yollamadınız, o yüzden randevu alamadım"* yazmış, AI
*"hemen kontrol edip size dönelim"* demiş, ve **o söz hiçbir yere düşmemiş.** Panoda satırı yok, "bekleyen"
filtresinde yok. İki elek birden kaçırıyordu: lead listesi `stage` ya da `needsAttention` ister (yazan kişi ÜYE,
satış hunisinde değil), "bekleyen" filtresi de yalnızca `needsAttention`a bakar — AI devretmediği için o da yok.
**Kural:** bir sohbetin son sözü BİZDEYSE ve bir dönüş vaadi taşıyorsa, o bir iştir ve panoda görünür. Karar okuma
anında veriliyor (`awaiting-us.ts`), AI'a yeni bir işaret yazdırılarak değil: model işbirliğine bağlı bir kayıt,
tutulmamış bir sözü yakalamak için fazla kırılgan, ve yalnızca bugünden sonrasını kapsardı. Okuma tarafı geçmişe
dönük çalışır. **Sıra lead'lerin tersi — en uzun bekleyen önde:** lead bir fırsattır, tazesi değerlidir; tutulmamış
bir söz borçtur, eskisi daha çok zarar verir ([[OR-115]] ile karıştırılmasın).


**OR-117 · Rapor ekranı bir PIN ile açılır; PIN gösterilmez, yalnızca değiştirilir.** (2026-09-30)
Owner: *"Satış raporları ekranını şifreli açmamız mümkün mü? Bu rol admin açık bırakıyor, resepsiyondaki biri de
görebiliyor, görmesini istemiyorum."* Önce ÖLÇÜLDÜ: resepsiyonun kendi hesabı `/reports`'u zaten açamıyor — hem
`permissions.ts` hem `loadReportAction` owner şartı koyuyor. Yani korunan şey rol değil, **açık bırakılmış owner
oturumu**. Doğru araç bu yüzden ikinci bir kapı.
**Kural:** **dört rapor** altı haneli bir PIN ister — **satış · tahsilat · gün sonu · kasa**. Kilit on beş dakika
açık kalır. Ortak yanları paranın TOPLAMI: ne sattık, ne tahsil ettik, gün nasıl kapandı, kasada ne var. Ötekiler
(üyelik, rezervasyon, check-in, eğitmen, borçlular, iptaller, notlar) operasyondur ve eskisi gibi açılır.
Kilit ekranda değil VERİDEDİR: `loadReportAction` rapor bazında sorar, ekran yalnızca sonucu gösterir.
**Kapsam bilinçli olarak dar.** Önce kilit bütün rapor ekranına, sonra Analiz/AI Rapor/Patron/Bordro'ya ve panodaki
para kutularına yayılmıştı; owner geri aldırdı: *"sadece raporların içindeki satış, tahsilat, gün sonu ve kasa
raporunu kapat, başka hiçbir yere dokunma."* Bir güvenlik özelliğinin doğru ölçüsü, korunanın değeri kadar
korunmayanın maliyetidir — her ekranı kilitlemek, sahibinin kendi panelini kullanamaz hale gelmesidir.
**PIN panelde HİÇBİR YERDE gösterilmez.** Ayarlar → Genel'de yalnızca "değiştir" vardır ve mevcut PIN bir bilgi değil,
bir KANITTIR: bilen değiştirebilir. Owner'ın gerekçesi: *"eskisini söylemesin, böylece gizlilik sağlanmış olur; biri
değiştirirse zaten bilgi okunmuş anlamına gelir, o ayrı bir mesele."* Değişiklik owner'ın e-postasına bildirilir ve
kaydı tutulur (ne zaman, kim — **PIN'in kendisi ne loga ne e-postaya yazılır**).
**Bu iş bir AÇIK kapattı:** PIN'in doğal yeri `settings` görünüyordu, ama `firestore.rules`'un son kuralı `desk()`e
(owner + resepsiyon) bütün koleksiyonları okutuyor ve `settings` sunucuya-özel listede değildi — yani resepsiyonun
oturumu PIN özetini veritabanından okuyabilirdi ve altı hane saniyeler içinde denenirdi. Sır artık `secrets`
koleksiyonunda ve o koleksiyon listeye eklendi. Özet HMAC ile alınıyor (alan ayrımlı), düz sha256 ile değil.

**GENİŞLETİLDİ (owner, 2026-10-08) — Kasa ekranında BUGÜN açık, gerisi aynı PIN'in arkasında.** *"Bu ekranda
sadece bugün açık olsun, diğer her filtre PIN kodu ile sorulsun — raporlara eklediğimiz PIN'in aynısı."* Bugün
masanın işi (kasayı sayan kişi o gün gireni görmek zorunda); önceki günler ve hafta/ay/yıl toplamları stüdyonun
cirosu, ve rapor ekranında kilitlenen şey bu ekrandan PIN'siz okunabiliyordu. **Kilit sunucuda**
(`loadCashMovementsAction`): kapalıyken istenen pencere ne olursa olsun dönen şey bugündür — düğmeyi gizlemek
yetmezdi. Aynı çerez, aynı on beş dakika, aynı deneme sınırı. **Kilidi açmak artık masaya da açık**
(`unlockReportsAction` resepsiyonu kabul ediyor): Kasa onun da ekranı ve kanıt rol değil PIN'in kendisi.
Raporlar yine role bağlı — bu genişleme resepsiyona rapor açmaz. **Özet satırı içinde bulunulan dönemi
söyler** ("Bugün / Bu hafta / Bu ay / Bu yıl · Giren"); eskiden hangi düğme seçili olursa olsun son 12 ayın
toplamını gösteriyordu, yani hiçbir dönemin sayısını.

**OR-118 · Engel bir uyarıdır, duvar değil — ama her istisna sebebiyle birlikte yazılır.** (2026-10-02)
Owner: *"Üyenin paketinin tarihi bitiyor, biz bitse de inisiyatif kullanıp süre dışındaki bir yere rezervasyon
yapmak istiyoruz. Paketi yok ya da başka engeli varsa uyarı olarak çıkarsın, yine de 'kabul et rezervasyon yap'
derse rezervasyon yapsın."*
**İki kural, owner'ın kendi netleştirmesiyle:**
1. **Kredisi 0 ise defter HİÇ oynamaz.** Eksiye gitmez (*"1 b olsun"*). Rezervasyon açılır, sayaçlara dokunulmaz.
2. **Paketin süresi bittiyse ama kredisi varsa, kredi HER ZAMAN düşer** ve *"uyarı vermesi yeterli, bir engel koyma."*
**Yetki patron + resepsiyon** (*"1 bende ve resepisyonda olsun"*) — eğitmen ajandanın geri kalanını tutuyor ama
stüdyonun kendi kuralını esnetme yetkisi onda değil. Backdating'de çekilen aynı çizgi.
**AŞILABİLİRLER KAPALI BİR LİSTE** (`ExemptableGuard`): paketin süresi, paketin aktif olmaması, kredi, günlük/aktif
rezervasyon limiti, haftalık hak, gün/saat/eğitmen kısıtı. Hepsinin ortak yanı: bunları stüdyo KENDİ koydu, o yüzden
bilinçli olarak geri alabilir.
**AŞILAMAYANLAR, ve sebepleri:** kontenjan (odadaki alet sayısı — kural değil fizik), kategori duvarı (pilates dersini
fitness paketine yazmak istisna değil yanlış kayıttır ve raporların tamamı bu ayrımın üstünde durur), mükerrer
rezervasyon (aynı kişiyi iki kez yazmak), geçmiş ders (kendi kapısı var — backdating), iptal edilmiş paket (alınmış bir
karardı), dondurulmuş paket (tarihli ve kasıtlı bir askı; stüdyo o günleri geri ödüyor — dondurma penceresine ders
yazmak zaten kapatılmamış bir açık, [[DEBT-037]], izinle açmak onu genişletmek olurdu). *"Engele rağmen yap"* özelliğinin asıl riski,
zamanla *"her şeye rağmen yap"*a dönüşmesi; bu yüzden listenin kapalı olması işin yarısı.
**SEBEP ZORUNLU ve AYRI BİR OLAYA YAZILIR** (`reservation.credit_exempted`): hangi koruma aşıldı, kredi düştü mü,
o anki bakiye ne, ve neden. `reservation.booked` kurallara uygun bir rezervasyonla esnetilerek yapılmış olanı ayırt
etmez — ayırt edilemezse *"kendi kuralımızı ayda kaç kez esnetiyoruz, neden"* sorusu sonradan hiç cevaplanamaz, oysa
bu sorunun cevabı kuralın kendisinin doğru kurulup kurulmadığını söyleyen tek şey. Engel gerçekten aşılmadıysa olay
yazılmaz: aynı karar bir müdahale değildir.
**BİR ŞEY BİLİNÇLİ OLARAK YAPILMADI:** *"paketi yok"* hâli, yani üyenin hiç paketi olmaması. Rezervasyon her zaman bir
pakete bağlıdır (`entitlementId` zorunlu) ve iptal, yoklama, kredi iadesi, I-17'nin tamamı o bağın üstünde duruyor.
Paketsiz rezervasyon, kredi defterinin taşıyıcı duvarını değiştirmek demek — ayrı bir karar, owner'a soruldu. Pratikte
owner'ın anlattığı iki somut durum (süresi dolmuş paket · kredisi 0) paketin üstüne yazılarak çözülüyor.

**GENİŞLETİLDİ (owner, 2026-10-04) — listeyi ben fazla dar kurmuşum.** *"Bu tür şeylerde adminin dediğini her türlü
yap, logla sadece — bu esnekliğimizi azaltıyor."* İlk hâlde kontenjan, kategori duvarı ve hizmet kapsamı "kural değil
fizik" diye aşılamazlar arasındaydı; paketin durumu da yalnızca `expired` için açılıyordu. Owner üçünü de geri aldı ve
gerekçesi doğru: odadaki aleti, odayı ve paketi bilen kişi masadaki insandır, ve her reddin bedeli onun telefonla
çözmek zorunda kaldığı bir iştir. Sistem o kararın YERİNE geçmiyor, **kaydını tutuyor** — hangi koruma aşıldı, hangi
durumdaki paketin üstüne yazıldı, kim ve neden.
**Artık aşılabilenler:** kontenjan · kategori duvarı · hizmet kapsamı · paketin durumu (iptal edilmiş ve dondurulmuş
dahil) · paketin süresi · kredi · günlük/aktif limit · haftalık hak · gün/saat/eğitmen kısıtı.
**Hâlâ aşılmayan iki şey**, ve ikisi de esneklik değil KAYIT HATASI olurdu: aynı kişiyi aynı derse iki kez yazmak
(`already_booked` — yoklamada iki satır, iki kredi tutması), ve geçmiş ders (`session_not_bookable` / `session_too_old`)
— onun kendi kapısı var (backdating, 30 gün, [[OR-24]]) ve o kapı krediyi doğru tarihten harcıyor. Adı yazılı başka bir
üyenin özel dersi (`session_not_assigned_to_member`) de dışarıda: o esneklik değil, başkasının yerini almak olurdu.
**Seçenek listesi de süzülmüyor artık.** Ekran eskiden yalnızca aktif/süresi dolmuş ve kategorisi uyan paketleri
gösteriyordu — domain'in kabul ettiği seçenekleri ekrandan saklamak demekti. Tıklanamayan bir esneklik, esneklik
değildir. Her satır paketin **durumunu** ve kredi etkisini ("1 ders düşecek" / "kredi düşmeyecek") tıklamadan önce yazar.


**OR-119 · Çalışma süresi ve ara dinlenmesi kaydediliyor: kesinti yok, kayıt var — ve sayılar KODDA DEĞİL.** (2026-10-07)
Owner: *"Tam zamanlı eğitmenlerin çalışma ve ara dinlenme sürelerini doğru ve denetlenebilir şekilde takip etmek
istiyoruz… Bu özellik bir bordro veya otomatik ücret kesme sistemi değildir."*
**[[OR-77]] karar 3'ün "puantaj YOK" yarısını geçersiz kılar; "kesinti/ceza YOK" yarısını KORUR.**

**Kurallar, ve hiçbiri koda yazılı değil.** Haftalık normal çalışma en çok **45:00 net**, günlük net en çok
**11:00**, ara dinlenmesi NET çalışmaya göre en az **15 / 30 / 60 dk** (≤4:00 · >4:00–≤7:30 · >7:30). Üçü de
`StudioSettings`te **sürümlü veri** — çünkü OR-72 bir İK yazılımını reddederken sebebini yazmıştı: *"İş
Kanunu'nu koda gömer ve her yıl çürür."* Sayılar veride durursa kanun değişince kod değişmez.
**Bütün sınırlar KAPSAYICI** (`≤45`, `≤11`, `≥min`): owner'ın kendi şablonları üç sınırın tam üstünde duruyor,
bir karşılaştırma "kesin küçük" olsa sistem stüdyonun kendi çizelgesini reddederdi.
**Süre tamsayı DAKİKA**, float saat değil — `45.000000001 > 45` çıkar.

**45 saat bir TAVAN, hedef değil.** Sistem kimseyi 45'e tamamlamaya çalışmaz. Sözleşme süresi
(`contractWeeklyMinutes`, örn. 40:00) ayrı bir kavramdır ve planı **REDDETMEZ** — raporda bir satırdır. Reddeden
tek şey yasal tavandır; sözleşmeyi ret sebebi yapmak 45 saati yeniden bir zorunluluğa çevirirdi.

**A/B hafta döngüsü.** Cumartesisiz (A) ve cumartesili (B) haftalar sırayla. Parite saklanan bir sayaçtan değil
**çapa tarihinden** hesaplanır: sayaç olsaydı bir hafta atlandığında döngü sessizce kayardı. Hesap ay ve yıl
görmez, iki pazartesi arasındaki gün farkının paritesini alır. **Çapa değiştirilemez** — değişirse geçmiş
haftaların paritesi kayar ve imzalanmış çizelgelerle sistem çelişir; döngü kaydırılacaksa yeni şablon açılır.
**Şablon ÜRETİR, onaylanmış plan KARAR VERİR:** şablon yalnızca taslağı doldurur, böylece "bu hafta kaçta?"
sorusunun tek cevabı olur ve OR-77'nin resepsiyon → owner → yayın zinciri korunur.

**Mola, işyerinde bulunmak değildir.** `PRESENT + WORKING` ile `PRESENT + ON_BREAK` iki ayrı durumdur; mola
çalışma süresine EKLENMEZ. Planlı mola tek parça olmak zorunda değil, her mola ayrı kayıttır. Planlı süre aşılırsa
**sistem engellemez**: `Planlanan 03:00 · Gerçekleşen 03:27 · Plan dışı +00:27` olarak kaydeder. Gerçeği gizlemek
için olay oluşmasını engellemek, ihlali kayıttan silmek olurdu.
**Vardiyası olmayan mola REDDEDİLİR:** molanın düşüleceği bir çalışma süresi yoksa kayıt yetim kalır.

**`source` ve bu pazarlık konusu değil (#11).** Her mola nasıl kaydedildiğini taşır: `live` (o an basıldı —
GÖZLEM) · `retro_entry` (sonradan beyan edildi) · `auto_closed` (23:00 vardiyayı kapatırken kapattı, gözlenmiş
bitiş yok). Üçü sonsuza kadar ayırt edilebilir kalır ve rapor üçünü ayrı gösterir. Bir kez karışırsa *"bu mola
gerçekten o saatte mi tutuldu"* sorusu hiç cevaplanamaz.

**Geriye dönük giriş: EKLEME, düzeltme değil.** Personel molaya basmayı unuttuysa **pazartesi–cumartesi
23:59** arası, **yalnızca o hafta** ve **yalnızca kendisi** eksik molayı ekler; kaydedilmiş bir molayı
**değiştiremez ve silemez**. Olayın `occurredAt`i beyan edilen saattir, beyanın yapıldığı an değil (D2).

**Pazar çizelge üretilir, pazartesi ıslak imzayla imzalanır.** Çizelge **DONMUŞ bir snapshot** taşır ve her sürüm
**kendi belgesidir**: imzalanan kâğıt ile kayıt sonsuza kadar birebir kalmalı. Yeniden hesaplanan bir çizelge,
sonradan yapılan bir düzeltmeyle kâğıdın söylediğini sessizce değiştirirdi. Düzeltme `version`'ı artırır, **yeni
bir kâğıt** üretir ve **imzasız başlar** (önceki imza yeni kâğıdı kapsamaz); eski sürüm silinmez (#9). Aynı içerik
yeniden üretilmez — imzalanacak kâğıdı çoğaltmak hiçbir şey söylemez. İmzanın alındığı sistemde işaretlenir
(kâğıdın kendisi dışarıda), böylece *"hangi hafta imzalanmadı"* sorusu cevaplanabilir.

**Düzeltme yetkisi masada:** patron ve resepsiyon, **sebep zorunlu**, öncesi/sonrası kayda geçer. Personel kendi
geçmiş molasına dokunamaz. Değişen bir şey yoksa olay yazılmaz — aynı değer bir düzeltme değildir.

**Bu bir bordro DEĞİL ve yapısal olarak da değil:** bordro gerçekleşen DERS ve atfedilmiş SATIŞtan hesaplanıyor,
çalışma saatinden değil. Yeni özellik bordronun tükettiği hiçbir girdiyi üretmiyor. **Büyümeye en yatkın yer:**
saat bazlı bir kazanç satırı ya da fazla molanın bordro düzeltmesine bağlanması. Orada durulacak.

**Plan doğrulaması (2026-10-07, Faz 4 — uygulandı).** Üç kural artık `decideSaveWeekPlanDraft`'ta REDDEDİYOR,
ekranda değil: haftalık net > 45:00, günlük net > 11:00, ya da mola kademenin altında. Sayılar
`settings.workingTime`'dan geliyor; **yapılandırılmamışsa (`null`) hiç sınanmıyor** — olmayan bir kuralı uydurmak,
yanlış bir kuralı uygulamaktan kötüdür. Editör sınırı **yazarken** gösteriyor (net süre, o süre için gereken en az
mola, haftanın yürüyen toplamı): ret, kaydetmeye basınca gelen bir sürpriz olmamalı.

**"Mola yazılmamış", "0 mola" DEĞİLDİR.** Alanı olmayan bir gün mola-minimumu denetiminden muaf ama haftalık
toplama `net = brüt` olarak giriyor. Sonuç bilinçli: molası yazılmamış eski bir 5×11:00 planı **reddedilir** —
doğru cevap bu, ve resepsiyonun molaları doldurması gerektiği anlamına geliyor. Sayım bu yüzden bloke etme
yönünde hata yapıyor, serbest bırakma yönünde değil.

**Ayarları kaydetmek limitleri SİLMEZ:** form onları henüz taşımıyor, kaydetme mevcut değeri koruyor. **Yeni
stüdyo yasal varsayılanlarla açılıyor** (`null` "doğrulama kapalı" demek olurdu). Ayarlar olayı bu alanın
**değerlerini de** loglar — `company`/`qr` PII olduğu için loglanmıyordu, bunlar sayı ve bir KURAL: ayar belgesi
yalnızca bugünkü değeri tutuyor, değerler loglanmazsa geçmiş bir ret hiç yeniden kurulamaz.

**İstemci bileşeni çekirdeğin BARREL'ından değer almaz** (7 Ekim, canlı build bu yüzden çöktü). `'use client'`
bir dosyada `@studio/core`'dan DEĞER import etmek `firebase-admin`i tarayıcı paketine sokuyor ve `next build`
düşüyor; `pnpm check` bunu göremez. Kapı `@studio/core/client` (AD-71). `pnpm lint` artık bunu tarıyor.

**Testleri yazmak, canlıda duran üç hata ortaya çıkardı** ve üçü de aynı aileden — mola alanı taşınmıyordu:
`normalize` her bloğu `{start, end}` olarak yeniden kurup `breakMinutes`'ı **düşürüyordu** (kaydedilen plan molayı
hiç taşımazdı, doğrulama brütü net sanırdı); hücre imzası `start-end` olduğu için **yalnızca molayı değiştirmek
"0 gün değişti"** sayılıyor ve olay yanlış sayı taşıyordu; molanın kendisi hiç denetlenmiyordu (ondalık, negatif,
ya da mesainin kendisinden uzun mola kabul ediliyordu).

---

**OR-120 · İptal edilen ödeme, ALINDIĞI günden düşer — iptal edildiği günden ve o günün kasasından değil.** (2026-10-08)

Owner: *"Dün iki ödeme yanlış kaydedilmişti, sildim. Dünden düşmüş, tamam — bugünden de düşmüş, yanlış."*

Ölçülen: 7 Ekim'in iki ödemesi (9.500 ₺ kredi kartı, 12.000 ₺ nakit) 8 Ekim'de iptal edildi. Kasa Hareketleri ve
raporlar ödeme belgelerini okuduğu için ikisini de 7'sinden düşmüştü (41.500 ₺). Pano ise iptali **iptal gününe**
yazıyordu ("bugün −21.500 ₺"), ve nakit olanı **bugünün kasasından** düşmüştü ("beklenen −12.000 ₺"). Aynı para iki
ekranda iki ayrı günden eksilmiş görünüyordu.

**İptal ile iade aynı şey değildir.** İptal "bu ödeme hiç olmadı" der — düzelttiği gün, kaydın yazıldığı gündür.
İade, gerçekten geri verilen paradır — verildiği günde kalır. Bu ayrım iki yerde uygulanır:

- **Pano (günlük okuma modeli).** `payment.voided` olayı artık `receivedAt` taşıyor (eklemeli, isteğe bağlı alan —
  sürüm artışı yok). Projektör eksiyi o güne yazar; olayın kendi günü yalnızca "görüldü" olarak işaretlenir, yani
  `projection_lag` yalan söylemez. **Bu tarihten önceki iptaller alanı taşımaz ve taşımayacak** — olay
  değiştirilmez. Günleri, ödemenin kendi `receivedAt`inden bir kez kopyalanan `settings/projection.voidReceivedAt`
  tablosundan okunur (aynı gün içinde eklendi: kuralın owner'ın baktığı iki iptali düzeltmemesi, hiçbir şeyi
  düzeltmemesiydi). Tablo uydurma değil, kayıtlı bir tarihin projektörün ulaşabileceği yere yazılması.
- **Kasa.** İptal yalnızca paranın **konduğu oturuma** dokunur (`voidReachesDrawer`). Kapanmış bir günün ödemesi
  bugünün kasasını oynatmaz — "kapalı kasadan para çıkmaz" kuralının öbür yüzü. "Bu oturum", `receivedAt` ile değil
  ödemenin **girildiği an** ile ölçülür (kimliğindeki ULID'den okunur): geçmiş tarihli girilen bir nakit bugünün
  kasasına girmiştir ve iptali oradan çıkmalıdır.

**Dünün kapanışı DEĞİŞMEZ.** 7 Ekim 44.000 ₺ beklenen/sayılan olarak (otomatik, "sayım yapılmadı" notuyla) kapandı
ve öyle duruyor; gerçekte 32.000 ₺ olduğu, tutarı ve sebebiyle duran iptal kaydından okunur. Mühürlenmiş bir sayımı
sonradan düzeltmek, sayımı anlamsız kılar.

**Eksi kasa neden yalnızca çirkin değil, tehlikeliydi:** kasa eksiyken kapatılamaz (`counted` sıfırın altına inemez),
yani 23:00 otomatik gün sonu reddedilir ve eksi ertesi güne taşınırdı.

---

**OR-121 · Ders paketi turnikeyi TEK BAŞINA açmaz — kapıyı dersin saati açar.** (2026-10-08)

Owner: *"Pilatesi var ama bugüne rezervasyonu yok, içeri girmiş. Pilates paketi alır, rezervasyon yapmaz, fitness'ı
kullanabilir şu anda."* — **[[OR-78]]'i daraltır.** OR-78 "kalan dersi olan girer" diyordu; yani bir ders paketi,
salonun süresiz anahtarıydı.

**Kural (yalnızca TURNİKEDE, yalnızca GİRİŞTE):**
- **Fitness hakkı** (fitness kategorisinde sınırsız paket, kalan giriş, kalan ders) **duran haktır**: üye istediği
  saatte girer. Değişmedi.
- **Ders paketi** (fitness dışındaki her kategori: pilates, PT) yalnızca **rezervasyonlu dersinin saatinde** açar:
  başlamasına **en fazla 1 saat** kala, ders bitene kadar (owner seçti; eşik `EARLY_ARRIVAL_MS`, zaten "derse
  gelmiş sayılır" eşiği). Kalan ders de, başka güne tutulan ders de tek başına yetmez.
- **Hibrit:** fitness hakkı duruyorsa her saatte girer; fitness hakkı bitmişse yalnızca dersinin saatinde. (OR-78'de
  "kapı neden geldiğini bilemez, girer" idi — artık bilmesine gerek yok, fitness hakkı yoksa salon da yok.)
- Ret sebebi yeni bir değer: `member.entry_refused { reason: 'no_class_now' }`. Paketi sağlam, saati değil — bir
  **yenileme işi değildir** ve panodaki "kapıda kaldı, arayın" listesine girmez.

**Değişmeyenler:** çıkış hiç sormaz; resepsiyonun "Turnike Giriş"i ve elle açma paket de ders de sormaz (insan karar
verir); üyeye ve kapı ekranına giden cümle tek ve aynı ("resepsiyona uğrayın").

**ÖLÇÜLDÜ, ve varsayım yanlış çıktı.** Son 14 günde 585 turnike girişinin **6'sı** (5 üye) yeni kuralda kapıda
kalırdı. Bunların **5'i fitness'ı kullanmıyordu**: rezervasyonsuz gelmiş, kapıdan geçmiş ve masa onları **sonradan**
derse yazmıştı (Behice 11:45'te girdi, 12:50'de 12:00 dersine yazılıp "katıldı" işaretlendi). Yalnızca bir giriş
hiçbir derse bağlanmadı. Yani kapatılan asıl açık "pilatesçi fitness yapıyor" değil, **"rezervasyon yapmadan
gelinebiliyor"** — ve geriye dönük kayıt bunu görünmez kılıyordu (ilk ölçüm bu yüzden 1 buldu). Betik:
`tools/migration/tani-ders-paketiyle-serbest-giris-2026-10-08.ts`.

**Kapıda kalan üye masaya O AN söylenir** (owner, aynı gün: *"panelde hemen en üstten toast gibi popup çıkıp söylesin,
dikkat çeksin"*). Her turnike reddi owner ve resepsiyonun ekranında kırmızı, **kendiliğinden kapanmayan** bir kart
açar: kim, neden, "Üyeyi aç". Bu ikisi birlikte çalışır: kapı durdurur, masa görür, rezervasyonu yazar, üye tekrar
okutur. Olay günlüğü tarayıcıya açılmadı — panel altı saniyede bir sunucuya sorar, sekme görünmezken sormaz.

**Bilinen kusur:** üyenin telefonunda görünen cümle hâlâ *"Kullanılabilir paket hakkınız görünmüyor"* — dersi olmayan
ama paketi sağlam üye için yanıltıcı. Düzeltmek yeni bir hata kodu, yani mobil uygulama sürümü ve kapı ekranı
firmware'i demek; bilerek bu işe katılmadı.

**OR-122 · İptal edilen satış, SATILDIĞI günün satışından düşer — iptal edildiği günden değil; kasaya ve tahsilata hiç dokunmaz.** (2026-10-12)

Owner: *"Ücret alınmadıysa neden bugün eksiye düşüyor? … ödeme alınmadıysa hiç düşme olmamalı, borç listesinden
düşebilirsin en fazla."* → sorulan tek karar: *"Satıldığı günden düşsün."*

Ölçülen: 16 Eylül'de 2.500 ₺'ye satılıp hiç ödenmemiş bir paket 12 Ekim'de iptal edildi. O gün başka satış yoktu ve
pano "bugün −2.500 ₺" dedi. Kasa ve tahsilat zaten etkilenmemişti; borç listesinden de düşmüştü. Eksi görünen, panonun
"satış" (anlaşılan tutar) sayacıydı: iptali iptal gününe yazıyordu.

- **Satış sayacı (`salesKurus`).** `sale.cancelled` artık `soldAt` taşıyor (eklemeli, isteğe bağlı alan; sürüm artmadı).
  Projektör eksiyi o güne yazar; iptal günü yalnızca olayı "görmüş" olur. [[OR-120]]'nin satış karşılığı, aynı mekanizma.
- **Para.** İptal hiçbir zaman `collectedKurus`a ya da kasaya yazmaz. Alınmış para geri verildiyse o iade/ödeme iptalidir,
  kendi olayı ve kendi günü vardır ([[OR-120]]).
- **Eski iptaller.** Alan eklenmeden önce yazılmış 60 iptalin günü `settings/projection.saleSoldAt` tablosunda (satış →
  panonun o satışı saydığı an). Rebuild ve verify aynı tabloyu okur. Olaylar değiştirilmedi.

**Bilinen sınır:** geriye dönük kurulmuş bir satışta (`soldAt` ≠ kaydın yazıldığı an) pano satışı YAZILDIĞI güne sayar;
böyle bir satış iptal edilirse eksi `soldAt` gününe gider. Bugüne kadar iptal edilen 60 satışın hiçbirinde bu fark yoktu.

**OR-123 · Kalori takibi: kapsam ve sınırlar.** (2026-10-13)

Owner'ın bu ekran için verdiği kararlar; her biri sorulup alındı:

- **Kimlere:** tüm üyelere açık (pilates-only dahil). Davet Antrenman/Ölçümlerim sekmesinde; başlatmayan üyenin ana sayfasında HİÇBİR ŞEY çıkmaz.
- **Cinsiyet sorulmaz** — *"kadınlara özel olacak."* Formül cinsiyete göre değişir; değer koda gömülmedi, profile yazılıyor
  ve tek yerden veriliyor (`apps/web/src/server/energy.ts` → `STUDIO_MEMBER_SEX`). İkinci stüdyo sihirbaza bir adım ekler.
- **Adım şimdilik elle.** Günün TOPLAMI girilir; ikinci giriş öncekinin yerine geçer.
- **Antrenman süresi** programdan tahmin edilir, üye değiştirebilir; değiştirdiği kalır.
- **Kardiyo fotoğrafı SORMADAN eklenir** — *"kullanıcıya sorma bir daha."* Okunan değer satırda görünür, üye silebilir.
  Okunamazsa elle giriş açılır. Fotoğraf saklanmaz.
- **Gün sonu özeti** hem ekranda hem bildirim (21:30, yalnızca uygulama içi + telefon bildirimi). O gün hiçbir şey
  girmeyen üyeye GİTMEZ.
- **"Diyet" denmez.** İkinci adımda: admin üyeye beslenme planı atar — genel (öğün sayısı, öğün başına protein/karbonhidrat/yağ, su)
  ve isteğe bağlı detaylı liste. Altındaki notun metni HENÜZ KARARLAŞTIRILMADI: owner "diyet önerisidir" dedi, ben
  "beslenme önerisidir, kişiye özel tıbbi diyet değildir" önerdim (diyet yazmak diyetisyenin yetkisinde). Yazmadan önce SOR.
- **Arayüzde hareketli grafik istendi** (dolan halka, sayan rakam, yükselen çubuklar).

Benim koyduğum ve owner'a söylediğim sınırlar (itiraz gelmedi): rakamlar "yaklaşık" ve 10'a yuvarlı gösterilir · kilo/boy/yağ
ve onlardan hesaplanan hiçbir sayı olay günlüğüne girmez · açık rıza olmadan başlamaz · takibi kapatmak profili ve tüm
günleri siler · aralık dışı değer reddedilir, kırpılmaz · yalnızca bugün ve son 7 gün düzenlenir.

**OR-124 · Çıkış kolu serbest; çıkışta QR isteğe bağlı; ziyareti otomatik çıkış bitirir.** (2026-10-14)
Owner: *"çıkışta QR da okutulabilsin, güle güle desin, ama çıkış yönünde kol serbest olsun"* ve *"pilatese gelenler
1 saat, fitness'a gelenler 2 saat sonra otomatik çıktı sayılsın"*. Kolun serbestliği turnikenin kendi menüsünde
(Perkotek S310 `F02`, bugün `0` = iki yön kilitli); yazılımda değişen bir şey yok — çıkış ekranı aynen çalışır.
Otomatik çıkış: sabit 1 saat ölçüye uymadı (son 30 gün, ders günü ziyaretlerin %43'ü 60 dk'yı aşıyor), owner'a sunulan
ve onaylanan biçim: **ders günü gelen dersin bitişi + 30 dk, dersi olmayan girişten 2 saat sonra** (eskiden herkes 2,5 s).
Olay aynı: `member.auto_checked_out` (bir varsayım, gözlem değil — [[AD-38]] ruhu); `thresholdHours` o ziyaretin girişten
kaç saat sonra kapandığını yazar. Sayılar `apps/functions/src/scheduled/auto-check-out.ts`'te, karar `autoCheckOutDeadline`'da.

**OR-125 · Öğün fotoğrafı (kalori takibi 1.9.0): aldığını da kaydet.** (2026-10-14)
Owner: *"öğün fotoğrafını çek, kalorisini hesaplayalım, kaç kalori aldığını da günlük kaydedelim"*; ekranlar onaylandı
(https://claude.ai/artifact/ErQjHP7Jb7AcSQoK36axMd), *"bildirime de eklensin"*. Kararlar:
- **Öğün SORMADAN kaydedilmez** (kardiyonun tersi, [[OR-123]]): tabaktan okuma bir öneridir; üye satırları görür, porsiyonu
  Az/Normal/Çok yapar, siler, gözden kaçanı yazarak ekler, öğünü (kahvaltı/öğle/akşam/ara) seçer, sonra kaydeder.
- Üç yol: fotoğraf çek · galeriden seç · yazarak ekle ("1 kase mercimek çorbası, 2 dilim ekmek").
- **"Rakamları gizle"** ayarı: öğünler kaydolur ama alınan kalori ne ekranda ne bildirimde görünür — sunucu hiç göndermez.
  **"Öğün takibi"** kapatılabilir. Yargı yok: "fazla yedin", kırmızı uyarı, hedef aşımı yok; yalnızca iki rakam yan yana.
- 21:30 özeti: aldığı da eklenir (gizli değilse); yalnızca öğün girilen gün de özet gider.
- Fotoğraf ve yazdığı metin saklanmaz; yemek adları ve kaloriler yalnızca üyenin gün belgesinde, olaylarda yok (#6).
- Hedef kalori/makrolar ve Işıl'ın beslenme planı BU SÜRÜMDE YOK — 2. adımda (not metni hâlâ sorulacak).

**OR-126 · Reklamın ilk 3 günü WhatsApp lead'leri tiklense de panoda kalır.** (2026-10-17)
Owner: *"13 kişi yazmış, onlar niye yok · hepsi not bırakılmış o zaman anladım ama ilk 3 gün hepsi gelsin"* — seçenekten
"reklamın ilk 3 günü". Reklam dönemi başladıktan sonraki 3 gün (`startedAt` + 72 saat) tiklenen lead ertesi gün notuyla
geri gelir; sonra 28 Eylül kuralı (tiklenen lead 3 gün gizli) aynen. Yalnızca `hot_lead`; diğer işlerin soğuması değişmedi.
Kod: `checklist-snooze.ts` `LEAD_GRACE_DAYS`, `leadGraceUntil`.

**OR-127 · Geçmiş tarihli dondurma var; üyenin GELDİĞİ günler dondurulamaz.** (2026-10-19)

Owner: *"Sude Yavuz geçmiş tarihli dondurma yapmak istiyoruz, bize bunu yapmamıza imkan vermen lazım."* Dondur
penceresinde üçüncü seçenek **"Geçmiş tarihli"**: başlangıç bugünden önce, bitiş istenen gün (geçmiş, bugün ya da ileri).

- Yeni olay yok: aynı `entitlement.frozen` geçmiş `from` ile; bitiş bugün/geçmişse `entitlement.unfrozen` AYNI yazımda,
  süre hemen uzar. Bitiş ileride ise o güne kadar donuk kalır, sweep açar.
- Hak/inisiyatif kuralları aynı: reception hak içinde, owner hakkı aşarak (sebep zorunlu).
- **Reddedilir:** paketin başlangıcından önce başlayan; aralıkta turnike GİRİŞİ ya da KATILDIĞI dersi olan (kullanılmış gün
  dondurulmaz — başlangıcı son gelişinden sonraya alın); aralıkta hâlâ rezervasyonu olan; planlı dondurması olan.

**OR-128 · Yanlış girilen ölçüm SİLİNİR; olay kalır, değer kalmaz.** (2026-10-21)

Owner: *"Nur Bahar Yılmaz ölçümleri yanlış olmuş, silmek istedik ama silme yoktu, silme özelliği yap."* Üye → Antrenman →
Ölçümler'de her satırda çöp kutusu; sebep kapalı listeden: Yanlış girildi · Başka üyenin ölçümü · Aynı ölçüm iki kez.
Ölçüm kaydı silinir (vücut değerleri üyenin verisidir — fotoğraf kaldırmayla aynı), `measurement.removed` olayı kalır ve
yalnızca ölçüm kimliği + tarihi + sebebi taşır; değer ya da serbest metin YOK. Yetki: ölçüm girebilen (owner, eğitmen).
Yeni olay tipi — owner'ın açık talebiyle eklendi, golden fixture `measurement.removed.v1.json`.

**OR-129 · Müşteriye nakit/kart ayrımı YOK — panel hariç her yerde tek fiyat.** (2026-10-23)

Owner: *"kk farkı veya kk ile farklı fiyat olması suç teşkil ediyor, tek fiyata gitmek istiyoruz … panel haricinde hiçbir
yerde nakit/kk diye bir ayrım olmayacak."*

- **AI resepsiyonist:** fiyatı `settings/ai.priceList`'ten verir (panel → AI ayarları → "Fiyat listesi"; Işıl'ın metinleri:
  Fitness 3/6/12 Aylık 8.500/13.000/19.500 · Reformer 8 Ders 4.200 · Özel Ders ve Hamile Pilatesi 8/16 Ders 12.000/20.000).
  Liste doluyken katalogdaki nakit/kart çifti modele HİÇ gösterilmez. Kart/nakit/taksit sorulursa tek cümle: *"Kredi kartı
  geçerlidir … 0533 199 41 23 … dilerseniz biz de sizi arayalım."* "Fark var" da "fark yok/tek fiyat" da DEMEZ. Listede
  olmayan paketin (hibrit, 16 ders…) fiyatını vermez, telefona yönlendirir.
- **Site, sözleşme sayfaları, üye uygulaması/portalı:** yalnız KART fiyatı (`priceInKurus`). Müşteriye giden API'ler nakit
  alanını kart fiyatına EŞİT gönderir (eski uygulama sürümleri de "stüdyoda nakit" satırı çizmez). "Fiyatlar nakit, havale
  ve kartta aynıdır" cümlesi kaldırıldı (masada nakit fiyat durduğu için artık doğru değil).
- **Panel:** nakit/kart ayrımı KALIR (owner).
- ~~Owner bilerek seçti: AI Işıl'ın fiyatını (ör. 3 Aylık 8.500), uygulama kart fiyatını (9.500) söyler.~~ **KALDIRILDI 2026-11-03** (owner: *"ai da web sitesi ve üye uygulaması ile aynı fiyatları söylesin ayrım olmasın"*): AI'ın fiyat listesi = kataloğun KART fiyatı = site = uygulama. Liste elle tutuluyor (`settings/ai.priceList`) — katalogda fiyat değişince AI listesi de aynı gün eşitlenmeli.
- **Kartla alan KART fiyatını öder — buna karışılmaz** (owner, aynı gece). "Uygulamada/linkte farklı yazıyor, neden?" ya da
  "yasal mı, şikâyet ederim" denirse AI sebep AÇIKLAMAZ (komisyon/banka/fark/indirim demez), farkı kabul ya da inkâr etmez,
  tartışmaz: *"Bu konuda size en doğru bilgiyi yetkilimiz versin … 0533 199 41 23 … ya da notunuzu alalım, biz sizi
  arayalım"* + masaya devir (`[[DEVRET:SATIS]]`). "Arayın" diyene "Not aldım, en kısa sürede sizi arayacağız".

**OR-130 · Fatura Takibi — tahsilat başına "fatura kesildi" tiki, PIN'li ayrı ekran.** (2026-11-03)

Owner: *"Fatura kesmemiz gerekiyor, sistemde en azından takibi olsun, ayrı bir ekran olsun, PIN ile koruma olsun. Kişi ad
soyad, TC varsa yoksa 11 tane 1, ödeme yöntemi, tarih; fatura kestiysek tikleyelim, fatura kesildi notu olsun."*

- Ekran: Para → **Fatura Takibi** (`/invoices`), owner'a özel, rapor PIN'iyle kilitli (aynı kilit — biri açılınca öteki de açık).
- Satır = iptal edilmemiş her tahsilat (test hesapları hariç), tarih = paranın alındığı gün. Sütunlar: tik · tarih · ad soyad ·
  TC · yöntem · tutar · not. Varsayılan süzgeç "Kesilmedi".
- TC üyenin kaydında (`members.nationalId`), resmî sağlama algoritmasıyla doğrulanır; yoksa ekranda ve CSV'de `11111111111`.
  TC olay kaydına girmez; üye silinince (KVKK) TC de silinir. KVKK aydınlatma metnine eklendi (sürüm 2026-11-03.1).
- Sistem faturayı KESMEZ (e-arşiv entegrasyonu yok); yalnız kesildiğini kaydeder: `invoice.issued`. Tiki kaldırmak bir düzeltme,
  sebep ister: `invoice.reverted`. Not serbest metin, yalnız durum belgesinde (`invoiceMarks/{paymentId}`), olayda değil.
- Tahsilat raporunda ayrıca ödeme yöntemine göre süzgeç: Tümü · Nakit · Kredi kartı · POS · Online · Havale/EFT · Diğer.
- **Kesilen tutar** (aynı gün): tiklerken girilir, varsayılan tahsilat tutarı. Sistem kaydeder, yargılamaz — tahsilattan farklı
  olabilir. `invoice.issued` olayında `invoicedAmount` olarak da durur.
- **Havale/EFT 7 gün** (aynı gün): havale/EFT'de fatura 7 gün içinde kesilmeli. Ekranda "N gün kaldı / Bugün son gün / Süre geçti"
  rozeti; her sabah 09:00 (`invoiceDeadline` fonksiyonu) son 3 gününe giren ya da süresi geçen (30 güne kadar) tiksiz havaleler
  TEK e-postayla bütün aktif owner'lara gider. Tiklenen satır ertesi sabahki mailden düşer.
- Owner nakitte fatura kesmeme / tutarın altında kesme ve "maliye fark etmesin diye yavaş yavaş geçiş" planı istedi; bu konuda
  plan yapılmadı, mali müşavire yönlendirildi. Sistem tutarı yalnızca kayıt eder.

**OR-131 · Instagram: onaysız paylaşım ve harcama YOK; Instagram lead'i telefonla açılır; çekim stüdyoda.** (2026-11-03)

Owner: *"telefonu alınca girsin"* · *"sosyal medya çekimlerini tabi ki biz yapalım, sen bize ne olması gerektiğini nasıl
çekilmesini gerektiğini söyle biz çekelim, sen editle ve onaydan sonra yayınla"* · reklam yönetimi soruldu, onaylı harcama
şartıyla kabul edildi.

- **Lead telefonla açılır.** Instagram'dan yazan biri Satış Hunisi'ne ancak sohbette telefon numarası yazınca girer
  (`source: instagram`, `sourceDetail: 'Instagram DM'`). Numara üyeninse lead açılmaz; aynı numarayla lead varsa (ör. WhatsApp'tan)
  ikincisi açılmaz — bir kişi, bir lead, bir sayım.
- **DM modu** `settings/ai.instagramMode`: Kapalı (varsayılan) · Taslak (AI hazırlar, insan gönderir — önerilen, ilk iki hafta) ·
  Otomatik. Taslak modunda kod hiçbir yoldan gönderemez (`instagramAction`, testli).
- **Onaysız hiçbir şey yayınlanmaz** (IG-2): paylaşım ancak owner onay olayından sonra çıkar.
- **Onaysız tek kuruş harcanmaz** (IG-5): her yeni kampanya ve her bütçe değişikliği owner onayıyla.
- **Reklamda HER değişiklik onaylı** (owner, 2026-11-03: *"herşeyi yapsın sadece onay verince yayınlasın vs reklam düzenleme kapama vs onayla yapsın"*): AI analiz eder, önerir, kampanyayı/reklamı HAZIRLAR; yayınlama, düzenleme, bütçe değişikliği, DURDURMA ve kapatma — hepsi owner onayından sonra. İstisna yok (durdurma dahil). Ödeme yöntemi reklam hesabında kayıtlı (owner); panel ödeme bilgisine dokunmaz.
- **Reklam tavanı (owner, 2026-11-04):** günlük bütçe en fazla **300 TL**, kampanya başına toplam en fazla **6.000 TL**. Tavanı
  aşan taslak KAYDEDİLMEZ (AI dahil). Bitiş tarihi zorunlu — süresiz kampanya yok. Taslak YALNIZ panelde bekler; Meta'ya ilk yazma
  onaydan sonra. Hedef: WhatsApp mesajı (AI orada otomatik). Görsel: mevcut bir Instagram gönderisi. Konum: stüdyo adresi
  (Akse Mah. Karasu Cad. No: 28/T, Çayırova) + 7 km. Gece senkronu gerçek harcama tavanı aşarsa owner'a e-posta. Tavanlar veri:
  `settings/ads` (kod sabiti değil).
- **Çekim stüdyoda** — panel çekim kartı verir (ne, nasıl, kaç saniye), kurgular, onaya sunar.
- Sahte takipçi/beğeni/otomatik takip-bırak YOK (Instagram kuralı; hesap kapanma riski — geçim bu hesaptan).

**OR-132 · Fatura belgesi: kart/POS ÖKC otomatik, nakit fiş ya da e-Arşiv, havale/online e-Arşiv — HER ZAMAN elle.** (2026-11-04)

Owner: *"her nakit üyeye e arşiv kesilmeyecek çoğu zaman ökç den kesebiliriz hem bu kontörü düzgün kullanmayı sağlar, ama paytr
ve havale de e-arşiv kesmeliyiz"* · *"kk … fiziksel pos ökç den oluyor anında fiş kesiliyor"* · *"nakit bazen e arşiv de olabilir"*
· *"her zaman manuel tetikleme olsun havale ve online da da"*.

- Ödeme yöntemi → varsayılan belge **ayardır** (kod sabiti değil): kredi kartı/POS → ÖKC fişi · nakit → ÖKC fişi ·
  havale/EFT → e-Arşiv · online (PayTR) → e-Arşiv.
- **Kart/POS**: fişi cihaz basıyor; satır "ÖKC · otomatik" görünür, "Kesilmedi" listesine girmez. Sistem bunun için
  "kesildi" olayı YAZMAZ — kimse görmedi; bu bir varsayım, gözlem değil (AD-38 ilkesi).
- **Nakit**: elle "Fiş kesildi" tiki (kontör harcamaz) ya da elle "e-Arşiv kes". Biri yapılınca öteki kapanır — bir tahsilat,
  bir belge.
- **e-Arşiv hiçbir yöntemde kendiliğinden kesilmez.** Havale ve online dahil: insan basar, onay penceresinde kişi/TC/tutar/
  hizmet/KDV'yi görür, onaylar. Sistem yalnız hatırlatır (havale 7 gün rozeti + 09:00 maili, OR-130).
- Tutarı yine insan girer (OR-130); sistem tutar önermez.
- `invoice.issued` v2 belge türünü taşır; v1 kayıtlar "elle işaretlendi" okunur (şema değişikliği owner onaylı, 2026-11-04).
- **KDV %20** (owner, 2026-11-05: *"bizim kdv oranımız bellidir … %20 ile çalışıyoruz"*) — yazıldı.
- **Hizmet satırı yalnız KATEGORİ** (owner, 2026-11-05: *"pilates 8 ders almış ama sadece biz pilates yazacaz … fitnessta da
  sadece fitness detay yok"*): Pilates · Fitness · Özel Ders; paket adı/ders sayısı faturaya yazılmaz. Paket dışı tahsilat:
  "Hizmet bedeli". Hibrit paket iki kategoriyi "Pilates, Fitness" diye yazar.
- **Fiş sınırı 12.000 ₺** (owner): üstündeki nakit/kart satırında "Fiş sınırı üstü" uyarısı.
- **Alıcı adresi yalnız il/ilçe: Kocaeli / Çayırova** (owner) — her alıcı için stüdyonunki; üyeden adres istenmez.
- **Online (PayTR) faturası KARTTAN ÇEKİLEN tutardan** (owner, 2026-11-05: *"satış bedeli üzerinden fatura kesilmiyor komisyon
  oranıyla biz kesiyoruz mesela 14 bin olan şey aslında 15 bin küsür"*): taksit komisyonu dahil `paymentIntents.paidAmount`
  (PayTR `total_amount`). Gelir/kasa yine satış bedeli (`amount`) — değişmez. Fatura Takibi'nde "kartta X ₺ (komisyonlu)" ve
  kesilen tutar varsayılanı o. Eski ödemeler `ft2-paytr-odenen-tutar-2026-11-05.ts` ile olaydan kopyalanır.
- **PDF e-postayla** (owner, 2026-11-05: *"fatura kesilince pdf gitsin mi gitmesin mi diye tik olsun ve hangi mail adresine
  gideceğini yazabilelim"*): e-Arşiv onay penceresinde satır başına "Fatura PDF'i e-postayla gönderilsin" kutusu + adres (üyenin
  kayıtlı e-postası varsa o, kutu işaretli gelir). Fatura kesilip PDF hazır olunca bizim Resend hesabımızdan, PDF ekli gider;
  adres yalnız durum belgesinde (olayda değil). Satır penceresinde "PDF x adresine gönderildi/gönderilemedi" yazar.
- **Yöntem süzgeci** (owner): Tüm yöntemler · Havale/EFT · Fiziksel KK (kredi kartı + POS) · Online (PayTR) · Nakit.
- **Ayarların yeri:** Ayarlar → **Fatura** sekmesi (owner, 2026-11-05: *"paraşüt ayarları panelde ayarlar altında olsun"*). Yalnız
  sahip; rapor PIN'i istemez (orada müşteri/TC listesi yok). Fatura Takibi'ndeki "Fatura ayarları" düğmesi oraya götürür.

**OR-133 · KVKK: yurt dışı aktarım standart sözleşmeyle; Tanita AI okuma kapalı; ilk cevaba aydınlatma linki.** (2026-11-10)

Owner, 2027 KVKK ceza tablosunu gösterip *"bizim sistemimiz bunlara uygun mu … bir açığımız varsa düzeltelim"*; önerilere
*"katılıyorum"*, danışman yerine *"danışmanın yapacağı işi de biz yapalım"*. Uyum dosyası: https://claude.ai/artifact/Uv4s6mHmavGrzVijagc9rx

- **Yurt dışı aktarımın dayanağı standart sözleşme** (KVKK m.9, 2024): Google, Anthropic, Meta, Resend, Expo. Açık rıza
  düzenli aktarımda dayanak DEĞİL. Şirket imzalar, imzadan sonra 5 iş günü içinde Kurul'a bildirim (owner gönderir).
- **Tartı (Tanita) çıktısını AI ile okuma KAPALI**: çıktıda ad + vücut ölçümü var, maskelenemiyor. ~~Resepsiyon elle yazar.~~
  → 2026-11-12'den beri çıktı **AI'sız, kendi sunucumuzda** okunuyor ([[OR-134]]); AI ile okuma kapalı kalır.
- **Üye olmayan yazışana aydınlatma**: WhatsApp/Instagram sohbetinin İLK cevabının altına bir kez link
  (`settings/ai.privacyNoticeUrl`, veri; yoksa satır eklenmez).
- Aydınlatma metni sistemin GERÇEKTE yaptığını söyler; aktarımın hukuki dayanağı yalnız sözleşmeler imzalanınca yazılır.
- Veri ihlali: 72 saat kuralı, RUNBOOK "Personal data breach".
- **Pratik plan (owner, 2026-11-11: "mümkün olan en güzel yolu pratik bişey yapalım"):** (1) Google ile Türkçe SCC imzala
  (Google evet dedi; form, ödeme profili kontrolü); (2) AI'ı Vertex AI (AB) üzerinden çalıştır (Anthropic KVKK eki yok);
  (3) **üyeye e-posta YOK** (`settings/studio.notifications.memberEmail=false`; Resend imzalamadı) — personel e-postası kalır;
  e-Arşiv "PDF e-postayla" kutusu da kalkar; **anlık bildirim kişisel veri taşımaz** (genel başlık/metin; Expo imzalamadı);
  (4) Meta (WhatsApp/Instagram) **kabul edilmiş kalan risk** — yerine konacak sağlayıcı yok, aydınlatmada açıkça yazılı.
  ELIG'e soru gönderilmez (owner).

**OR-134 · Tartı çıktısı AI'sız okunur — kendi sunucumuzda, hiçbir yere gönderilmeden.** (2026-11-12)

Ekip *"üyelerin ölçümlerinin pdf'ini yükleyemiyoruz"* dedi (OR-133 ile kapatılmıştı). Owner: *"bunu ücretsiz yapan bir
google ai bişey yok mu"* → ücretsiz Gemini veriyi eğitimde kullanır, reddedildi; owner *"direk tanita dan gelen pdf bu
bence yapabilirsin"*. Stüdyonun tartısı PERFECTO yazılımıyla **metinli PDF** üretiyor; etiket + ilk sayı okunur
(`apps/web/src/server/measurement-pdf.ts`, `unpdf`). Sonuç: ücretsiz, PDF dışarı çıkmaz ve saklanmaz, ad hiçbir alana
okunmaz. Tanımadığı çıktı (başka cihaz, tarama, fotoğraf) **"okunamadı"** — tahmin etmez; resepsiyon elle yazar.
Form yine doldurulur, **Kaydet'e insan basar** (OR-27'nin özü aynen). Başka bir tartı formatı gelirse örnek PDF'le
okuyucuya eklenir; AI'ya geri dönülmez.

**OR-135 · Sahiplerin kendi yazışmaları Sohbetler'e gelmez.** (2026-11-12)

Owner: *"ışıl ve benim yunus olan yazışmalar buraya gelmesin"*. Liste veri: `settings/ai.ignoredContacts` (WhatsApp
numarası Meta'nın verdiği biçimde `905…`, Instagram `ig_<igsid>`). Listedeki kişiden gelen mesaj **hiç saklanmaz**,
lead sayılmaz, AI cevap vermez (`apps/functions/src/http/ignored-contacts.ts`, iki webhook). Eski sohbetler silinmedi,
`conversationsPrivate/` altına taşındı (`tools/migration/ozel-sohbetler-2026-11-12.ts`). Yeni bir kişi eklemek =
listeye anahtarını eklemek; kod değişmez.

**OR-136 · Müşteri olmayan sohbetler hatta görünmez — kararı insan verir.** (2026-11-24)

Owner: *"instagram hattında müşteri dışındaki konuşmalar varsa hiç gösterme … iş için yazanlar, reklam pazarlama vs
müşteri dışındakileri getirme"*. Sohbetin üstünde **"Müşteri değil"** düğmesi (dock + Sohbetler) anahtarı OR-135'in
listesine (`settings/ai.ignoredContacts`) ekler: yeni mesaj saklanmaz, AI cevap/taslak yazmaz, aday açılmaz; saklanmış
sohbet silinmez, hattan ve panodan (sıcak adaylar, cevap bekleyenler) çekilir, Sohbetler → "Müşteri değil" filtresinden
**geri alınır**. Otomatik (AI) sınıflandırma YOK: yanlış gizlenen bir müşteri sessizce kaybolur.

**OR-137 · "Resepsiyon Special": panonun para/üye sayısı kutuları ve Üyeler listesi ayrı bir şifreyle açılır.** (2026-12-01)

Owner: *"buraları da resepsiyon şifreli olarak görsün, onun da şifresi ayrı olsun, şu anda default 112233 … görmesini
istemediğim şey üye sayısı, açık bakiye, anlaşılan tutar ve kasaya giren; üyeler sayfasına da bu şifre ile girebilsin."*
**Kural:** Genel Görünüm'deki **anlaşılan tutar · kasaya giren · açık bakiye · paketi olan üye** kutuları ister. **Üyeler listesi** (`/members`) şifresiz açılır — arama, filtreler,
"Yeni Üye" çalışır — ama **toplam üye sayısı ve filtre sayıları** gizlidir; "Sayıları göster" şifreyi sorar (owner,
aynı gün düzeltti: *"yeni üye ekleme sayfası da şifreli oldu, o olmasın"* → *"üye listesini de görsün ama üstteki
filtreleri, toplam sayıyı şifre ile görebilsin"*). Satırlar görünür olduğundan bu bir göz kilidi, veri kilidi değil. **Tek üyenin kartı (`/members/[id]`) açık** — masa oradan satış/ödeme
yapıyor (owner seçimi: "sadece liste"). Şifre **herkese** sorulur, rolden bağımsız (owner seçimi): masadaki açık oturum
çoğu zaman owner'ın (resepsiyon hesabı Temmuz'dan beri kullanılmamış), OR-117'deki gerekçenin aynısı.
**Mekanizma OR-117'nin AYNISI, sır AYRI:** `server/report-pin.ts` artık kilit türü alıyor (`'report' | 'desk'`) — ayrı
belge (`secrets/deskPin`), ayrı çerez, ayrı HMAC alanı, **5 dk** (owner 2.12: "15 dk çokmuş"; rapor PIN'i 15 dk kalır), 10 dakikada 5 deneme, değişince e-posta. Biri ötekini
açmaz. Kilit **sunucuda**: kapalıyken sayılar sıfırlanmış gider (`lib/widgets/desk-lock.ts`), 
Hangi kutuların kilitli olduğu bir LİSTE (`DESK_LOCKED_WIDGETS`) — kutu eklemek bir satır. Ayarlar → Genel'de "Rapor
PIN'i"nin altında **"Resepsiyon Special"** kartı: gösterilmez, yalnızca değiştirilir (owner). Açılış değeri owner'ın
verdiği; "sonra değiştiririz" dedi — **değiştirilene kadar kart uyarı gösterir.**
**Kapsam dışı (bilinçli):** panodaki "Bekleyen ödemeler" listesi (kimin ne kadar borcu) ve üye kartındaki bakiye açık —
istenmedi; istenirse aynı listeye eklenir.

**OR-138 · Stüdyo "açık/kapalı" bilgisi turnikenin sinyalinden okunur; giriş kilidine dokunmaz.** (2026-12-04)
Owner: *"turnike açıldığı zaman ve kapandığında aslında biz biliyoruz ki dükkan açıldı ve kapandı."* Ölçüldü: turnikeler
kapanışta kapatılıyor (3 Aralık son sinyal 21:03, 4 Aralık ilk sinyal 09:59, arada sıfır istek). Kural: son 5 dakikada bir
aktif turnikeden sinyal geldiyse **Açık**. Açılış = 3 saatten uzun sessizlikten sonraki ilk sinyal; kapanış = son sinyal;
saatler yalnızca bugünse gösterilir. **`branch.isOpen`'a bağlanmaz** — o alan girişin kilidi; sessizliğe bağlansaydı bir
internet kesintisi üyeleri kapıda bırakırdı. Bir çıkarımdır, gözlem değil: olay yazılmaz, rapora "kapandı" diye geçmez.
Geçmiş açılış/kapanış raporu istenirse olay şeması owner onayı ister. Şifresiz (Resepsiyon Special dışında).

**OR-139 · Kartla taksitte vade farkını stüdyo öder; müşteri yalnızca paket tutarını görür.** (2026-12-07)
Owner: *"kk komisyonunu biz üstlenecez müşteri yalnızca paket tutarını görecek"*. OR-91'deki "genel kural 3 taksite kadar, vade farkı
uygulanır; yalnız 12 Aylık peşin fiyatına" bununla **değişti**: 2 ve 3 taksit her pakette peşin fiyatına. Ayar VERİ:
`settings/paymentProvider.pftInstallments` (3). **PAYTR panelindeki mağaza ayarı bizim linklere geçmiyor** — Link API'de her
link kendi `pft`'sini taşır (16.11'de 22.000 ₺ link 3 taksitte 24.202,42 ₺ gösterdi); bu yüzden panelin oluşturduğu her linke
`pft` = min(ayar, linkin taksit tavanı) eklenir. `pft` token'a girmez. Kapatmak: alanı 0 yap (panel kodu okur, deploy yok).
PAYTR panelinden ELLE kurulan linklerde "PFT Düzenle" hâlâ elle işaretlenir.

**OR-140 · Postür analizi: fotoğraf telefondan çıkmaz, yalnızca sayılar saklanır.** (2026-12-10)

Owner *"mobil versiyonda bir de postür analizi özelliği olmasını istiyorum … kvvk konusunda da önemli"*; GymBul'daki örnek
(antrenör önden + yandan çeker, baş/omuz/pelvis/diz hizası, 100 üzerinden skor, aydan aya karşılaştırma) incelendi; önerilere
*"tamam önerilerine katılıyorum"*. Kararlar: (1) **analiz cihazda** (ML Kit/MediaPipe sınıfı poz tespiti) — fotoğraf sunucuya
ya da yurt dışına GİTMEZ, bir yapay zekâ servisine gönderilmez; (2) **önce/sonra fotoğrafı saklanmaz** — sunucuya yalnızca
açılar/hizalar ve skor yazılır; (3) **antrenör çeker** (stüdyoda, aynı mesafe/ışık); (4) skorun formülü açık ve
belgelenmiş (hangi sapma kaç puan); (5) sağlık verisi sayılır → ayrı açık rıza + aydınlatmaya satır; metin "teşhis" değil
"postür değerlendirmesi". **Plan onaylandı (2026-12-11, owner: "önerilerine katılıyorum"):** analiz **antrenörün
tabletinde, panelin içinde, tarayıcıda** (MediaPipe Pose) — native modül/mağaza sürümü GEREKMEZ, üyenin sonuç kartı OTA;
**sağlık rızası yoksa değerlendirme reddedilir**; KVKK metinleri postür yayına girdiği gün güncellenir (onay ekranı bir kez
daha çıkar). Önce deneme: `/training/posture-trial` (hiçbir şey kaydetmez) — aynı kişi 3 çekimde ±3° içinde değilse durulur.
**Model değişti (2026-12-11, owner):** *"tüm analiz ve fotoğraflar client cihazda kalsın … panele vs yansımasın"* →
analiz **üye uygulamasında, üyenin kendi telefonunda**; antrenör stüdyoda üyenin telefonuyla çeker ve telefonda yorumlar;
fotoğraf + analiz + skor **yalnızca o telefonda** kalır (panel/tablet modeli yerine). İsteğe bağlı **"Stüdyoya da kaydet"**:
owner *"orada bir checkbox çıkartalım kvvk izni onun içinde ayrı alalım"* → o anda AYRI bir açık rıza kutusu (postür raporu
rızası, kendi metni ve sürümü); yalnızca RAPOR (tarih, açılar, skor) gider, **fotoğraf asla**; üye "Stüdyodan sil" ile
geri alır → raporlar silinir. Telefon silinirse stüdyoya gönderilmiş raporlar geri gelir, fotoğraflar gelmez.
**Onaylandı (2026-12-11, owner: "ikisi de tamam"):** (a) rıza metni — *"Postür raporumun (ölçüm tarihi, açı değerleri ve
postür skoru) gelişimimin takibi amacıyla stüdyoya gönderilmesine ve saklanmasına açık rıza veriyorum. Fotoğraflarım
gönderilmez, yalnızca telefonumda kalır. Raporlar stüdyonun yazılım altyapısını sağlayan Google'ın Avrupa Birliği'ndeki
sunucularında saklanır. Rızamı dilediğim an uygulamadaki "Stüdyodan sil" ile geri alabilirim; bu durumda raporlarım
silinir."* — işaretsiz kutu, kendi sürümü; (b) olaylar — `posture.report_shared` {reportId, takenOn, consentVersion,
formulaVersion, metrics: ad listesi} (açı/skor değerleri olaya GİRMEZ, rapor durumunda) ve `posture.report_deleted`
{reportId, reason: 'member_request' | 'consent_withdrawn'}. Uygulama, deneme sonucu (±3°) geldikten sonra başlar.

**OR-141 · KVKK onay ekranı: aydınlatma zorunlu, açık rızalar ayrı ve isteğe bağlı.** (2026-12-10)

Owner *"sisteme ilk giriş yapan üyelerden kvvk ile alakalı tüm sözleşmeleri onaylamasını isteyelim"*; uyarı (toplu, zorunlu
rıza Kurul'ca geçersiz sayılır) sonrası önerilen şekle ve olay şemasına *"tamam"*. Kurallar: (1) **aydınlatma** okundu
onayı tek zorunlu adım; (2) **sağlık** ve **kampanya** rızaları ayrı kutu, hiçbiri zorunlu değil, reddeden uygulamayı tam
kullanır; (3) mesafeli satış / ön bilgilendirme bu ekranda YOK (her satın almada ayrıca); (4) herkese çıkar (yalnız yeni
üyeye değil) ve bir metnin sürümü değişince yeniden; (5) Profil > Kişisel verilerim'den her an değiştirilir/geri alınır;
(6) kayıt `member.consent_recorded` — metin sürümleri + evet/hayır, kişisel veri yok; yalnızca üyenin kendisi verebilir
(resepsiyon "onayladı" diyemez). Kampanya kutusu, ekranı hiç cevaplamamış üyede Ağustos'taki kağıt rıza bayrağından
(`notificationPrefs.campaign`) gelir. Sürümler `apps/web/src/lib/legal.ts` (`LEGAL_DOCS`) — metin değişince sürümü artır.

**OR-142 · Sağlık verisi izni yoksa ölçüm/gelişim fotoğrafı yok — uygulama açık kalır (seçenek A); geçiş 30 Ocak 2027.** (2026-12-11)

Owner *"işaretlemezse hiç uygulamayı kullanmasın"* dedi; uyarı (hizmeti rızaya bağlamak rızayı geçersiz kılar) sonrası
*"tamam A olsun"*. Kural (`healthDataPermission`, core): uygulamada **evet** → izin; **hayır** → ret (en yeni beyan kazanır,
eski kağıt formdan bile); **cevap yok + imzalı kağıt açık rıza formu Belgeler'de** → izin; **cevap yok + form yok** →
**30 Ocak 2027 sonuna kadar uyarıyla izin**, 31 Ocak'tan itibaren ret (owner: *"2 olsun son tarih 30 ocak olsun"*; tarih
`HEALTH_CONSENT_GRACE_UNTIL`, `apps/web/src/lib/legal.ts`). Kapsam: ölçüm kaydı/düzeltmesi + gelişim fotoğrafı (silme serbest).
Onay ekranında her kutunun altında "Vermezsen: …" açıklaması; 12 Aralık 03:00'ten önce sağlığa **hayır** demiş üyeye ekran
bir kez daha çıkar (`CONSENT_REASK`). Owner: *"silmeden önce bu kişileri bir kez daha çıkarmalıyız"* → hayır diyenlerin eski
ölçümleri ancak ikinci cevaptan sonra, owner onayıyla silinir. Kampanya izni: kağıt form geçerli; uygulamadaki daha yeni
"hayır" onu geçer. 11 Aralık: Belgeler'de HİÇ açık rıza formu yoktu (379 aktif üye cevapsız) — formlar yüklenmeli.

**OR-143 · Asistan kanalı (FAZ AG): yalnız herkese açık bilgi; asistanla yapılan üye işlemi `member_agent` kaynağıyla ayrı görünür.** (2026-12-16)

Owner Doc 37 planını istedi, sonra *"tamam AG-1 ve AG-2'ye başla, evet member_agent olsun"* dedi.
- AG-1/AG-2 yalnızca **zaten herkese açık** olanı yayınlar (stüdyo bilgisi, saatler, online paketler ve fiyatları, ders
  programı + boş yer). Üye adı, rezerve PT seansı, iç kural metinleri (`settings/ai`) **asla** bu kanaldan çıkmaz; eğitmen
  yalnız adıyla. Kanal stüdyo başına açılır (`settings/agentChannel.enabled`), başka stüdyo kendiliğinden yayınlanmaz.
- AG-4'te (asistanla rezervasyon/iptal) olay zarfının `source` değerine **`member_agent`** eklenecek — owner onaylı şema
  kararı; "asistandan kaç rezervasyon geldi" ölçülebilsin diye. AG-4 başlamadan eklenmez.

**OR-144 · İzin vermeyenler 30 Ocak'a kadar not edilir; sonra SAĞLIK verileri silinebilir — üyelik kaydı değil.** (2026-12-16)

Owner: *"sağlık ve kampanya izni vermeyenleri not et, 30 Ocak'a kadar izin vermezlerse silebiliriz onların bilgilerini"* ve
*"kampanya ile bilgilendirme ayrı şeyler"*.
- Liste repoya yazılmaz (isim kişisel veri); canlıdan `tools/migration/tani-izin-vermeyenler.ts` ile alınır. 16.12: sağlık
  HAYIR 47, kampanya HAYIR 48.
- **Sağlık HAYIR** → 31 Ocak 2027'de hâlâ hayırsa yalnız **sağlık verisi** (ölçümler, gelişim fotoğrafları, kalori kayıtları)
  silinir; olaylar silinmez (#1), silme sebepli/izli bir betikle ve **owner "sil" deyince** yapılır. Üye kaydı, paket,
  ödeme, rezervasyon sözleşmenin/kanunun gereği — izin reddi yüzünden **silinmez**.
- **Kampanya HAYIR** → silinecek bir şey yok. Yalnız `marketing` kategorisi gitmez (core `decide.ts`: `no_consent` ile
  bastırılır); ders iptali, ödeme, rezervasyon gibi **bilgilendirme** mesajları izinden bağımsız gider.
- Üye izinlerini istediği an değiştirebilir: uygulama Profil › Kişisel verilerim; portal Profil › Kişisel verilerim
  (`/portal/kisisel-verilerim`). İlk açılışta portal da aynı onay ekranını gösterir (`needsAnswer`).
- Kalori takibi sağlık iznine bağlı (owner 16.12): sağlığa HAYIR diyen yeni veri giremez; durdurma/silme serbest.

**OR-145 · Panodaki lead satırı: dönüş yapıldıysa gelmez; sonucu açılır listeden seçilir.** (2026-12-17)
Owner: *"burada dönüş yaptıysak buraya gelmesin … düşünecek, dönecek veya düşünmüyor diye bir dropdown ile seçenek
çıksın, böyle dediyse ona göre buraya gelsin gelmesin"*. Kural `apps/web/src/lib/lead-visibility.ts` (saf, testli).
- **Bir insan cevap verdiyse** (panelden, ya da Instagram uygulamasından) ve kişi o zamandan beri yazmadıysa satır gelmez.
  Kişi yeniden yazınca geri gelir. AI'ın cevabı dönüş SAYILMAZ. Operatör bekleyen satır her zaman gelir.
- **Sonuç (tik → açılır liste):** Devam ediyor → listede kalır, tiklenmez, notu satırın altında (AI anlatıcısına gitmez) · Düşünecek, dönecek →
  7 gün gelmez, sonra notuyla gelir · Düşünmüyor → bir daha gelmez, Satış Hunisi'nde lead `lost/not_interested` ·
  Aradım, açmadı → eski soğuma. Seçimden sonra kişi yazarsa seçim eskir, satır gelir.
- Sonuç sohbet belgesinde (`conversations/{key}.leadFollowUp`) durur; günlük tik belgesi gibi atılmaz.

**OR-146 · Lead sonuçları ayardır; hatırlatma tarihi satırın görünürlüğünü yönetir; WhatsApp ve Instagram ayrı başlık.** (2026-12-23)
Owner: *"bana bunu hatırlat seçeneği olsun… yarın, 3 gün, 1 hafta, 2 hafta, 1 ay… ne dedi'yi seçmeden sadece not ekleyerek de
kaydedebilsin… ne dedi kısmını özelleştirebilsin, ayarlarda… devam ediyor, düşünüyor ve aradım açmadı'da mutlaka hatırlatma
sorulsun, düşünmüyor'da sorulmasın… operatör kendi istediği gibi özelleştirsin"*. OR-145'i genişletir.
- **Sonuç listesi veri:** `settings/leadOutcomes` (Ayarlar → Tanımlar → Lead sonuçları; sahip düzenler, resepsiyon kullanır).
  Her sonuç: ad · `askReminder` (hatırlatma zorunlu) · `closesLead` (bir daha gelmez + Satış Hunisi'nde `lost/not_interested`).
  Varsayılan: Devam ediyor / Düşünecek, dönecek / Aradım, açmadı → hatırlatma zorunlu; Düşünmüyor → kapatır, hatırlatma sorulmaz.
- **Sonuç seçmek zorunlu değil:** yalnızca not da kaydedilir; o zaman hatırlatma isteğe bağlı.
- **Hatırlatma** (Yarın · 3 gün · 1 hafta · 2 hafta · 1 ay) satırı o günün 00:00'ına (İstanbul) kadar susturur; o gün "cevap verdik"
  kuralı onu yeniden susturamaz. Hatırlatma yoksa satır her gün listede kalır. Kişi yeniden yazarsa her durumda hemen gelir.
- Lead satırı artık **tiklenmez** (kapatan sonuç hariç): tikin 3 günlük soğuması "yarın hatırlat"ı yutardı. Eski "düşünecek → 7 gün"
  yalnızca `remindAt` alanı olmayan eski kayıtlarda.
- **Gereksiz tekrar yok** (owner, 2026-12-23 akşam: *"bugün ilgilenmen gerekenler bölümü gereksiz tekrar etmesin"*): hatırlatma
  seçilmeden kaydedilen not da (ya da hatırlatma sormayan bir sonuç) satırı **3 gün** susturur — eski tikin kuralı. Önceden hiç
  susturmuyordu ve aranmış kişi her gün aynen geliyordu. Kişi yeniden yazarsa hemen döner.
- **Operatör bekleyen satır da notla susar** (owner, 2026-12-24: *"bunlara not yazdığında buradan gitmesi doğru olmaz mı"*):
  not/sonuç yazıldıysa hatırlatma gününe kadar (lead kapatan sonuçta hiç) gelmez; nottan sonra kişi yazarsa hemen döner. Yalnızca
  insan cevabı (not yok) onu hâlâ susturmaz. Önceki kural ("yalnızca cevapla kapanır") bununla değişti — `leadRowHidden`.
- Panoda **"N WhatsApp lead'i"** ve **"N Instagram lead'i"** iki ayrı başlık (satırın `kind`'ı aynı: `hot_lead`; ayrım `ig:` önekinden).
- **Lead Notları** sayfası (menü → Üyeler; sahip + resepsiyon): bütün notlar tek ekranda; filtreler tarih · kanal (WhatsApp/Instagram) ·
  ne dedi · hatırlatma (bekleyen / zamanı geldi / yok) · yazan · arama; "Yeni not" aynı pencereyi açar. Her kayıt `leadNotes`'a da
  yazılır (sohbetteki `leadFollowUp` yalnızca sonuncusu). 23.12 öncesinden yalnızca kişi başı son not var. Hatırlatma yalnızca kişinin son notunda geçerli.

<a id="or-147"></a>
**OR-147 · AI, sahibin işaretlediği hazır ödeme linkini müşteri isteyince kendisi gönderir.** (2026-12-23)
Owner: *"böyle durumlarda hemen üyelik için ödeme linki atsın"*. Hülya Şen 18:30'da "3 aylık paket almak istiyorum"
dedi; AI "yetkilimiz birkaç dakikada linkinizi iletecek" deyip bekletti.
- AI **link üretmez, tutar söylemez**. Yalnızca Ayarlar › Ödeme Linkleri'nde **"AI gönderebilir"** işaretli VE aktif
  linkleri gönderebilir (`settings/ai.paymentLinkIds`, sahip). Model kısa kod yazar (`[[LINK:L1]]`), gerçek URL'yi
  sunucu ekler; listede olmayan kod hiçbir link çıkarmaz (`apps/functions/src/http/ai-payment-link.ts`).
- Linkte olmayan paket (pilates, PT, 6/12 aylık…) için eski kural: `[[DEVRET:SATIS]]`.
- Link gittiğinde de sohbet **sıcak devir** olur (masa bildirimi), çünkü ödeme kasaya "eşleştirilecek tahsilat" olarak
  düşer ve üyeye resepsiyon bağlar. Gönderilen son link sohbette `aiPaymentLink` alanında.
- Ödeme sonrası tek cümle: "ödemeniz ulaşınca ekibimiz üyeliğinizi başlatıp size buradan yazacak" — başka vaat yok.
- Yalnızca WhatsApp. Instagram'da (taslak modu) bu kural yok.
- 3 Aylık linkinde (9.500 TL, 3 taksit) peşin fiyatına taksit owner tarafından ödeme ekranında doğrulandı (23.12).

**OR-148 · Panodaki lead listesi yalnız son 7 günü gösterir.** (2026-12-25)
Owner: *"bu kadar WP lead bugün mü ilgilenmesi gerekiyor gerçekten?"* — ölçüm gösterildi (7 gün → 18, 14 → 53, sınırsız → 90),
owner 7'yi seçti. 2026-10-02 "kampanyanın hepsi gelsin" kararını daraltır: sınır hâlâ güncel reklam dönemi, ama dönem içinde son
7 günde yazışılmamış satır "Bugün ilgilenmen gerekenler"e gelmez. İstisna: operatör bekleyen satır ve hatırlatma günü gelmiş
satır. Satış Hunisi ve Sohbetler'den hiçbir şey düşmez. WhatsApp ve Instagram için aynı. Kod: `leadTooOld` (lead-visibility).
