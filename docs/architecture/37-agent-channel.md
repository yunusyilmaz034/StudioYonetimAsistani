# 37 — Agent Channel (FAZ AG) — PROPOSAL

> **Status:** AG-1 + AG-2 approved and built (2026-12-16, OR-143); AG-3/AG-4 not approved. `member_agent` source
> approved for AG-4. Each milestone is approved separately (Doc 10).
>
> **As built (AG-1/AG-2):** `apps/web/src/server/agent-channel/` (`shape.ts` pure, `mcp.ts` pure dispatcher, `data.ts`
> Firestore) · routes `/agent/{studio}/llms.txt` and `/agent/{studio}/mcp` (stateless Streamable HTTP, JSON responses,
> GET 405, 300 req/h/IP) · `/uyelik` JSON-LD (`ExerciseGym`, `@id` = site `#studio`) · `PaymentIntent.context.acquisition`
> (`utm_source` + referrer host) · switch `settings/agentChannel {enabled, summary, audience, siteUrl}` · marketing site
> `~/pilates-site`: `/llms.txt` + `audience` in its JSON-LD. Review prompt NOT built (needs a mobile release + owner copy).

## 1. Why

People increasingly ask an AI assistant (ChatGPT, Claude, Gemini) instead of a search engine:
*"yakınımda kadınlara özel spor salonu"*, *"yarın akşam pilates rezervasyonu yap"*. Two problems:

| Track | Question the assistant answers | What we need |
|---|---|---|
| **A · Acquisition** | "Is there a place near me?" | To be **found** and **understood** — listings, reviews, machine-readable site |
| **B · Member use** | "Book me Tuesday 19:00" | A **channel** the assistant can call, acting **as that member**, under the same rules as the app |

**Honest limit:** no one can buy or force a place in an assistant's answer. Track A raises the odds and
makes us measurable; it guarantees nothing.

## 2. Five-question gate

0. **Real operational problem?** A: yes — a second free acquisition channel beside ads. B: partly — members
   already book in the app; the gain is convenience and a sales argument for the platform.
1. **Changes an owner decision?** Measurement in AG-0 tells her where new members come from.
2. **Five years?** MCP is the de facto standard (Anthropic, OpenAI, Google support it). We build on the
   existing member API, so the protocol layer is thin and replaceable.
3. **More than Phase needs?** Commerce protocols (ACP/UCP) and multi-studio discovery are **deferred** (§6).
4. **One developer?** Yes — tools wrap existing server code; no new business logic.
5. **AI-safe?** Writes go through the same domain functions as the app; the agent cannot do what the member
   cannot. Every write is attributable (§5.3).

## 3. Track A — Acquisition

### AG-0 · Baseline + listings (owner work, no code)
- **Measure first.** Ask ChatGPT/Claude/Gemini, location on: *"yakınımda kadınlara özel spor salonu"*,
  *"Mutlukent reformer pilates"*, *"Çayırova / Gebze kadınlara özel pilates stüdyosu"*. Screenshot who appears. Repeat
  monthly (same queries, same phone).
- **Bing Places** — claim/import from Google Business Profile (ChatGPT web search leans on Bing).
- **Google Business Profile** — categories "Pilates studio" + "Gym"; "kadınlara özel" in the description;
  hours, photos, price list current.
- **Apple Maps** (Business Connect).
- **One identity everywhere** — name, address, phone identical on Google, Bing, Apple, Instagram, site.

### AG-1 · Machine-readable site (code: site + panel `/uyelik`)
- **`/llms.txt`** — plain-text summary for assistants: who we are, women-only, branches, programs, where the
  live price list and the class schedule are. Generated from the catalogue, never hand-written prices (AD-41).
- **schema.org JSON-LD** on the site and `/uyelik`:
  `ExerciseGym` / `SportsActivityLocation` (address, geo, hours, `audience` women), `Offer` per active product
  (price from the catalogue), `Event`/`Schedule` for the coming week's public classes, `AggregateRating` only
  if it mirrors a real public source.
- **Review prompt** — member app asks satisfied members (e.g. after 8 attended classes) to leave a Google
  review. **No incentive** (Google policy). Owner approves the copy.
- **Attribution** — record `utm_source`/referrer on `/uyelik` visits and online sales (assistants add
  e.g. `utm_source=chatgpt.com`); AI receptionist asks new leads "bizi nereden buldunuz" once.
- ⚠️ The public site lives in `~/pilates-site` (separate, partly stale — HANDOVER 11 Kasım). AG-1 must
  either generate the JSON-LD there or move those pages under the panel domain. Decide at AG-1 planning.

## 4. Track B — Members use the app through an agent

### AG-2 · Public MCP server, read-only, no login
Endpoint per studio: `https://panel.<studio-domain>/api/mcp` (multi-tenant: studio resolved from host, never
from a tool argument). Discovery: linked from `llms.txt` (+ `.well-known` card if the spec settles).

| Tool | Returns | Source |
|---|---|---|
| `studio_info` | name, women-only, address, hours, contact, branches | studio settings |
| `list_programs` | services/categories with a one-line description | catalogue |
| `list_packages` | active products: name, price, duration/credits, campaign line | catalogue (AD-41) |
| `class_schedule` | sessions in a date range: time, program, trainer first name, free spots | scheduling |
| `membership_link` | the ready `/uyelik?s=…&p=…` link for a package | same as AI receptionist |

Rules: **zero member data**, no counts that reveal individuals, rate-limited per IP, same "do not say"
list as the AI receptionist (e.g. internal cancellation rule — OR from 17.09). Pure read, no events.

### AG-3 · Member connects her assistant (OAuth) + reads her own data
- MCP authorisation is **OAuth 2.1** (authorization code + PKCE, dynamic client registration).
  Firebase Auth is not an OAuth server, so we add a small one: `/oauth/authorize` shows **our** member
  login (phone + password, same as the app), then a consent screen in Turkish: *"ChatGPT şunları yapabilecek:
  paketlerini ve rezervasyonlarını görmek · ders rezerve etmek / iptal etmek"*. Tokens are short-lived,
  scoped (`read`, `book`), stored hashed, **revocable**.
- Profile → **"Bağlı asistanlar"**: list + "Bağlantıyı kaldır".
- Tools (scope `read`): `my_packages` (remaining credits, validity), `my_reservations`, `my_profile_summary`
  (first name only).
- KVKK: a new transfer clause — *the member herself* chooses to send her data to her assistant provider.
  Aydınlatma metni + the consent screen. Health/measurement data is **never** exposed through this channel.

### AG-4 · Book and cancel through the agent
Tools (scope `book`): `book_class(sessionId)`, `cancel_reservation(reservationId)`.
- Same server path as the app: `bookReservation` / `cancelReservation` with `selfService: true`
  (inside the cancellation window → **refused**, exactly like the app).
- **Confirmation step:** the tool returns a preview ("Salı 19:00 Reformer, 1 hak tutulur, kalan 5") and
  needs a second call with the preview token. An agent cannot book on a single ambiguous call.
- **No payment through the agent.** Renewal = `membership_link` / the app's purchase link only.

## 5. Cross-cutting

### 5.1 Same rules, no new logic
Tools are adapters over `server/member-api.ts` functions. If a rule changes in the app, it changes for agents.

### 5.2 Security
Rate limits per token and per IP · scopes · token revocation · request log (tool, member, result — no
payload PII) · kill switch `settings/agentChannel.enabled` per studio.

### 5.3 Attribution — ⚠️ owner decision (event schema)
Today member writes carry `source: 'member_app' | 'member_portal'`. Agent bookings should be
distinguishable (otherwise we can never measure the channel). Proposal: add `'member_agent'` to the source
enum. **Adding an enum value to the event envelope is a schema change → owner decides before AG-4.**
Fallback: `member_portal` + a note — loses the metric permanently for those events.

### 5.4 Multi-tenant
Everything keyed by the studio from the host. Works for every RetroAsistan studio by turning it on.

## 6. Deferred (not in FAZ AG)
- **Agentic commerce (OpenAI/Stripe ACP, Google UCP)** — buying a package inside the assistant. Money +
  young protocols; revisit when one settles and PayTR/TAMI support it.
- **Cross-studio discovery** ("RetroAsistan studios near me") — only meaningful with a second customer.
- **Agent-to-agent (A2A)** — letting other agents talk to our AI receptionist. No demand yet.

## 7. Order and size (estimate, one developer)

| # | Milestone | Who | Size |
|---|---|---|---|
| AG-0 | Baseline + listings | owner | 1–2 h |
| AG-1 | `llms.txt` + JSON-LD + review prompt + attribution | code (+ owner copy) | 2–3 days |
| AG-2 | Public read-only MCP | code | 2–3 days |
| AG-3 | OAuth + "Bağlı asistanlar" + read tools + KVKK clause | code + owner (text) | 4–6 days |
| AG-4 | Book/cancel with confirmation | code + owner (5.3) | 2–3 days |

**Test of done** — AG-2: Claude/ChatGPT with our connector answers "yarın 19:00 boş reformer var mı" with the
real number. AG-4: a member says "salı 19:00'a beni yaz" → preview → "evet" → reservation in the panel,
credit held, event `source` shows the agent channel; inside the window "iptal et" is refused with the app's text.
