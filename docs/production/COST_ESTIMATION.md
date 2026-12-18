# TOKEN — Cost Estimation (0.17.0)

> Prices checked on **18 Dec 2026** from the providers' public pages (sources at the end). Prices, free tiers and exchange rates change; **re-check every line before any purchase.** Nothing has been purchased or provisioned.
> Target set by the PO: **USD 12–20 per month** of infrastructure, excluding variable messaging, store fees, domain and optional paid services.

## 1. Fixed monthly infrastructure — Option A (recommended start)

| Item | Choice | Monthly (USD) | Notes |
|---|---|---|---|
| Server | OVHcloud **VPS-2** (2027 range): 4 vCores, 8 GB RAM, 75 GB NVMe, daily backup of the previous 24 h, unlimited traffic | **≈ 8.50–11.64** | "From" prices differ by region/currency: US$8.50 (OVHcloud US page), €7.21 ex. VAT (EU), US$11.64 (some CA-site regions). Commitment discounts possible |
| Staging | separate Compose project on the same VPS | 0 | or a second **VPS-1** (2 vCores / 4 GB) ≈ US$4.54 if isolation is preferred |
| Off-site encrypted backups + files | Cloudflare **R2** free tier: 10 GB-month storage, 1 M Class A, 10 M Class B ops / month, no egress fees | 0 | beyond: $0.015 / GB-month, $4.50 / M Class A, $0.36 / M Class B |
| Optional extra backup | OVHcloud premium automatic backup (7-day restore) | ≈ 1.40 | optional; R2 backups already cover off-site |
| DNS / TLS | Cloudflare free DNS (+ optional proxy) · Caddy automatic certificates | 0 | |
| Push notifications | Firebase Cloud Messaging | 0 | no-cost product |
| Crash reporting | Firebase Crashlytics | 0 | no-cost product |
| Maps | Google Maps Platform pay-as-you-go with free caps per SKU (Essentials 10,000 / month; Pro 5,000; Enterprise 1,000) | 0 expected | TOKEN uses maps only in location/address pickers; budget alerts + quotas set to stay inside caps |
| Code push | Shorebird **Hobby** (5,000 patch installs / month, 1 user) | 0 | Pro $20 / month when installs or seats exceed Hobby (pricing page shows plan variants — verify) |
| Monitoring | self-hosted on the VPS or Grafana Cloud free tier; free uptime probe | 0 | |
| CI | GitHub Actions on a **private** repo — Linux minutes from the plan's monthly allowance | 0 expected | macOS runners consume minutes 10× faster (≈ 200 macOS minutes from 2,000); iOS builds only on tags, or on a local Mac. GitHub announced billing changes in late 2026 — verify |
| **Total Option A** | | **≈ 8.50–13 (VPS-2 alone) · ≈ 13–17.5 with a separate staging VPS-1 and premium backup** | **inside the USD 12–20 target** |

## 2. Fixed monthly infrastructure — Option B

| Item | Monthly (USD) |
|---|---|
| Application VPS (2–4 vCPU) | ≈ 5–12 |
| Managed PostgreSQL with PITR (smallest production-grade plans; e.g. DigitalOcean managed PostgreSQL from ≈ $15; 2 GB plans ≈ $30) | ≈ 15–30 |
| Redis (only if E8 triggers) | 0–15 |
| Everything else as Option A | 0 |
| **Total Option B** | **≈ 20–45+** — above the target; justified only by the triggers in INFRASTRUCTURE_AND_DEPLOYMENT §2 |

Free database tiers (Neon, Supabase) are acceptable for **dev/staging only**: they pause or limit resources and are not appropriate for production child data without a paid plan and a data-processing agreement.

## 3. Variable and one-time costs (excluded from the target)

| Item | Cost | Driver |
|---|---|---|
| WhatsApp Business Cloud API (Egypt) | per delivered message, billed in USD: **utility ≈ $0.0036–0.0043**, **authentication ≈ $0.0036–0.0043**, marketing ≈ $0.064–0.077; **+14 % VAT** in Egypt; volume tiers lower utility/authentication rates. From **1 Oct 2026** Meta also charges service and in-window utility messages (third-party summaries report 1,000 free service messages per number per month) | number of invitations, resets, booking reminders |
| Apple Developer Program | $99 / year | required for App Store / TestFlight |
| Google Play Console | $25 once | new personal accounts must run a closed test (12 testers × 14 days) before production; an organisation account avoids this but needs a D-U-N-S number |
| Domain | ≈ $10–15 / year (.com); `.eg` / `.org.eg` registrations differ | |
| Penetration test before real data | quote needed | recommended, optional |
| Lawyer review (PDPL, consent texts) | quote needed | required before real data (M4) |
| Shorebird Pro | $20 / month or yearly plan | only if Hobby limits are exceeded |

### WhatsApp worked example (one church, 1,500 members)

| Message | Category | Per month | Cost / month |
|---|---|---|---|
| Activation invitations (first months only) | utility | 1,500 (one-off) → then ≈ 50 | ≈ $5.4 + VAT once, then ≈ $0.2 |
| Password reset links | authentication or utility | ≈ 100 | ≈ $0.4 |
| Booking / payment reminders (opted-in guardians only, D64) | utility | ≈ 1,000 | ≈ $3.6–4.3 |
| **Typical steady state** | | ≈ 1,150 | **≈ $4–5 + 14 % VAT ≈ $5–6** |

Marketing-category templates are avoided (≈ 18× more expensive). Push notifications (free) are the default channel; WhatsApp is used only for invitations, recovery and opted-in reminders.

## 4. Usage-based model

| Resource | Formula (per church) | Example: 1 church, 1,500 members, 120 servants | Example: 10 churches, 15,000 members |
|---|---|---|---|
| Attendance rows / year | members × ~3 sessions/week × 45 weeks | ≈ 200 k | ≈ 2 M |
| Ledger rows / year | ≈ 1.6 × attendance rows (rewards, holds, spends) | ≈ 320 k | ≈ 3.2 M |
| DB size / year incl. indexes, audit, change feed (180-day retention) | ≈ 1 KB × (attendance + ledger) × 2.5 | ≈ 1.3 GB | ≈ 13 GB |
| Photos in R2 | members with consent × 2 sizes × ~120 KB | ≈ 0.25 GB | ≈ 2.5 GB |
| Backups in R2 (compressed, 30 daily + 12 monthly, incremental WAL) | ≈ 3 × DB size | ≈ 4 GB (free) | ≈ 40 GB → ≈ $0.45 / month |
| Sync requests | active devices × (pull every app open + push batches) ≈ 30 / device / day | 1,600 devices → 48 k/day | 480 k/day — still one VPS |
| TOKEN Live concurrency | participants per live event | 150 | 1,000 across churches at the same time |
| WhatsApp | §3 | ≈ $5–6 | ≈ $50–60 |

## 5. Scaling thresholds (when to spend more)

| Signal (sustained 2 weeks unless noted) | Action | Approx. new monthly cost |
|---|---|---|
| VPS CPU > 70 % or RAM > 75 % at peak hours, or API p95 > 300 ms | upgrade VPS-2 → VPS-3 (6 vCores / 12 GB) | ≈ $12.3–16.8 |
| DB > 40 GB, or restore drill > 2 h, or team cannot cover DB operations | Option B (managed PostgreSQL) | ≈ $20–45 |
| Concurrent live participants > 1,000, or a second API instance needed for availability | 2 API instances + **Redis** (E8) + sticky WebSocket routing | + $5–15 |
| Job queue backlog > 1 min at peaks | separate worker VPS or Redis-backed queue | + $5 |
| R2 storage > 10 GB | pay as you go | $0.015 / GB-month |
| Shorebird patch installs > 5,000 / month | Shorebird Pro | $20 |
| > 20 churches or > 30,000 members | review architecture (read replica, partitioning of attendance/ledger by year) | case by case |

## 6. Summary

- **Option A meets the USD 12–20 / month target** with headroom: ≈ $8.50–13 for the VPS-2 alone, ≈ $13–17.5 with a separate staging VPS and premium backups; every other selected service starts on a free tier.
- Fixed external fees: Apple $99/year, Google $25 once, domain ≈ $10–15/year.
- Variable: WhatsApp ≈ $5–6 per month per 1,500-member church at typical use (+VAT), dominated by utility reminders.
- Biggest cost risks: macOS CI minutes (mitigate: build iOS locally or only on tags), WhatsApp marketing-category misuse (mitigate: utility templates only), Maps over-use (mitigate: quotas), moving to Option B early.

## Sources (checked 18 Dec 2026)

- [OVHcloud VPS range and prices](https://www.ovhcloud.com/en/vps/compare/) · [EU prices](https://www.ovhcloud.com/en-ie/vps/)
- [Cloudflare R2 pricing](https://developers.cloudflare.com/r2/pricing/)
- [WhatsApp Business Platform pricing (Meta)](https://developers.facebook.com/docs/whatsapp/pricing) · [Egypt rates summary (ChatMaxima, from Meta's rate card)](https://chatmaxima.com/whatsapp-api-pricing/egypt/) · [Oct 2026 changes (SleekFlow)](https://sleekflow.io/blog/whatsapp-business-price)
- [Google Maps Platform pricing categories](https://developers.google.com/maps/billing-and-pricing/pricing-categories) · [price list](https://developers.google.com/maps/billing/pricing)
- [Shorebird pricing](https://shorebird.dev/pricing)
- [GitHub Actions billing](https://docs.github.com/en/billing/concepts/product-billing/github-actions)
- [Firebase pricing](https://firebase.google.com/pricing) · [Apple Developer Program](https://developer.apple.com/programs/) · [Google Play Console registration](https://support.google.com/googleplay/android-developer/answer/6112435) · [DigitalOcean managed databases pricing](https://www.digitalocean.com/pricing/managed-databases)
