# LoopBook — Monthly members, booked in one tap

**LoopBook helps local spas, salons and gyms run monthly memberships and
time-slot bookings from one simple page — no more notebooks, no more
forgotten expiries.**

Built for the AWS Amplify **"Amplify Your Ideas"** hackathon
(Commercial potential category). Live demo:
**https://loopbook.amplify.app** (staff view: `/#staff`).
Demo video: **https://youtu.be/Mw4Lu7yIE24**

## The problem

Local wellness businesses love monthly passes: predictable revenue, loyal
regulars. But the operations behind them are stuck in notebooks and chat
threads:

- **Members forget when their pass expires** — and quietly churn instead
  of renewing.
- **Staff track bookings by hand**, so nobody sees the day at a glance.
- **Quiet hours stay empty while peak hours overflow**, even though the
  same staff and rooms are paid for either way.

This is a real problem from a real spa: a ¥998/month pass, members asking
"how many days do I have left?", staff answering from memory.

## What LoopBook does

**For members** (scan a QR code at the counter, no app install):

- See your pass at a glance: days left (countdown ring), expiry date,
  visits used — with an early warning when expiry is within 7 days.
- Book a time slot for today or the next three days; full slots and
  remaining spots are always visible.
- **Quiet-hour treats** (free foot soak, +15 min massage) steer demand
  into empty hours instead of crowding the peak.
- Renew in one tap; the 30 days stack on top of the current pass, so
  renewing early never loses days.

**For staff** (one dashboard):

- Today's bookings, slot-by-slot occupancy, capacity utilisation.
- **Expiring-within-7-days win-back list** with one-tap renewal nudges —
  the churn you can see coming, while there's still time to save it.
- Full member table sorted by expiry, with status badges.
- **Revenue at risk** on the dashboard: passes expired or expiring within
  7 days × pass price, so staff see the money the win-back list protects.
- One-tap **check-in** for today's bookings (visits counted once), and a
  one-booking-per-member-per-day rule so peak slots stay fair.

The demo ships with seeded data (a fictional "Serenity Spa", 12 members
with staggered expiries, a day of bookings) generated relative to today,
so it always looks alive. State persists in `localStorage`; a reset link
in the footer restores the seed.

## Tech

Zero-build static web app — plain HTML/CSS/JavaScript, no framework, no
bundler, no dependencies. That keeps hosting trivially cheap and the page
fast on the low-end phones customers actually scan QR codes with.

```
index.html      markup for member view + staff dashboard
styles.css      responsive design system (teal, card-based)
app.js          seed data, state, booking/renewal/nudge logic
amplify.yml     Amplify build spec for manual/zip deploy (no build step)
amplify.jsonc   Amplify Gen 3 config (app name, no-op build, spa_fallback)
.amplifyignore  paths excluded from Gen 3 deploys
docs/           Agent Toolkit Amplify skill proof log
```

## Built with the AWS Agent Toolkit Amplify skill

The AWS Amplify skill from the AWS Agent Toolkit was installed with the
official command from the AWS docs:

```bash
aws agent-toolkit add-skill --skill-name aws-amplify --region us-east-1
#   Installed aws-amplify (v3) to Codex — ~/.agents/skills/.
aws agent-toolkit list-installed-skills
```

The full install log is committed at `docs/agent-toolkit-proof.txt`.
Following the skill's Gen 3 guidance, the project then gained
`amplify.jsonc` (committed build settings, `spa_fallback` for deep links
instead of a `/*` rewrite), `.amplifyignore` (the skill notes
`deploy.exclude_files` is not read), and a `.gitignore` covering
`.amplify/`, `.secrets/` and `amplify.local.json`. The skill also
confirmed a plain HTML site needs no build step, and that production
deploys wait for the owner's explicit yes — so this iteration was
verified locally and shipped as a zip for the owner to deploy.

## Run locally

```bash
cd project
python3 -m http.server 8000
# open http://localhost:8000
```

Any static file server works; there is nothing to install or build.

## Deploy on AWS Amplify (free tier)

1. Push this folder to a GitHub repository.
2. In the AWS Amplify console, choose **Create new app → Host web app**,
   connect the repository and branch.
3. Amplify detects `amplify.yml`; there is no build step — it publishes
   the folder as-is. Confirm and deploy.
4. The app is live on the Amplify-provided domain with HTTPS and CDN
   included. Every push to the branch redeploys automatically.

Alternatively, drag-and-drop the folder into Amplify's manual deploy.

## Running cost

Within the Amplify free tier this demo costs **$0**: a few tens of KB of
static files, no backend, no database — state lives in the visitor's
browser. A production version would add Amplify-hosted APIs (AppSync /
Lambda + DynamoDB) for shared multi-device data and payments; at
single-shop scale that still fits comfortably in free/low-cost tiers,
which is the point: the subscription a shop pays for LoopBook
(target ~$19/month per location) is almost all margin, and one saved
monthly member pays for it several times over.

## Roadmap

- Shared cloud data (DynamoDB) + member phone-number login
- WeChat/SMS expiry reminders and renewal payment links
- Multi-location support and staff roles
- Demand-based quiet-hour offers tuned per shop
