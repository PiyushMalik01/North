# North - Demo Script

A walkthrough for showing North end to end.
Everything below was verified against a production build on the shared Supabase database.
Where a screen is still static rather than database-backed, this document says so, because a demo that oversells is worse than one that is honest about its edges.

---

## 1. Setup

### Seed the demo data

```bash
npm install
SEED_DEMO_CONTENT=true SEED_ADMIN_EMAIL=admin@north.dev SEED_PASSWORD=north1234 npm run db:seed
npm run build && npm start
```

The seed is idempotent and it reconciles.
Re-running it puts the accounts back to exactly the state below, which is what you want if a rehearsal leaves the data messy.

### Accounts

| Email | Role | XP | Streak | Leaderboard |
|---|---|---|---|---|
| `admin@north.dev` | ADMIN | 0 | 0 | off |
| `piyush@north.dev` | STUDENT | 1250 | 6 | on |
| `aanya@north.dev` | STUDENT | 1330 | 11 | on |
| `meera@north.dev` | STUDENT | 1250 | 8 | on |
| `rohan@north.dev` | STUDENT | 830 | 3 | on |
| `kabir@north.dev` | STUDENT | 830 | 2 | off |

The password for all of them is whatever you passed as `SEED_PASSWORD`.

Aanya is deliberately ahead of Piyush, so the leaderboard has a real position to climb.
Kabir is deliberately opted out, so you can prove the opt-in is real.
The admin has no learner progress, so it cannot claim XP it never earned.

### Pre-flight, five minutes before

Sign in once as each account to warm the pages.
Open two browsers, or one plus an incognito window, so you can hold the student and admin sessions side by side without logging in and out on stage.
Keep `/trace/course/c-cs50x` open in a spare tab: it is the video moment and the slowest page to first paint.

---

## 2. The script

### Act 1 - The gate is real (2 min)

Start signed out.

Go straight to `/nest`.
You are bounced to `/login`, and the URL carries `?callbackUrl=/nest`.

Say: every internal route is deny-by-default, and there is no anonymous fallback identity anywhere in the app.

Sign in as **piyush@north.dev**.
You land on `/nest`, the page you originally asked for, not a generic home.

Say: it remembered where you were going.

Sign out, then sign in as **admin@north.dev**.
You land on `/admin`, not the student dashboard.

Say: the destination is decided on the server, by role, because the client is never asked where it thinks it should go.

### Act 2 - The student surface (5 min)

Signed in as Piyush, open `/nest`.

Point at the numbers: 1250 XP, level 3, Explorer, a 6-day streak.

Say: none of these are literals.
XP is summed from the courses that are actually complete, the streak is computed from the activity log, and the rank is derived from the XP.
Earlier in this project every visitor started with 2340 XP and a 7-day streak whether they had done anything or not.

Open `/trace`, then the **CS50x** course.

Show the curriculum: 7 providers, 10 real courses, 67 modules and 46 skill tags, all from the database.

Expand **Lecture 0 - Scratch**.
The lecture plays inline.

Say: course material is real and watchable in place.
The player is click-to-play against youtube-nocookie, so nothing loads and no tracking cookie is set until you actually press play.

Tick a material complete, then go back to `/nest` and show the XP move.

Open `/perch`.
Aanya is first, Piyush is second, and Kabir is missing.

Say: the leaderboard describes itself as opt-in, and it is.
Kabir has not opted in, so he is not here.
That footnote used to be a lie.

Open `/huddle` and show posts, comments, votes and a DM thread.

### Act 3 - The integrity story (3 min)

This is the act for a technical audience.

Open a terminal next to the browser.

```bash
curl -X POST http://localhost:3000/api/progress \
  -H "Content-Type: application/json" \
  -d '{"op":"addXp","amount":999999999}'
```

It returns `400`, and the error names the only two operations the endpoint accepts.

Say: the client cannot award itself XP.
It can say "I finished this material", and the server decides what that is worth from the course row.
The `addXp` operation does not exist any more.

Then, still signed in as the student, try the admin API:

```bash
curl http://localhost:3000/api/admin/stats
```

It returns `401`.

Say: every handler checks for itself.
The route gate is the outer layer, not the only one.

### Act 4 - The admin surface (5 min)

Switch to the admin window.

**Stats and health.**
Open `/admin`.
The KPI cards and the health panel are live queries and real probes.

Say: these cards used to be hardcoded JSX, and one of them permanently claimed the database was degraded.

**Moderation.**
As Piyush, report a post in `/huddle`.
Switch to the admin, open `/admin/moderation`, and the report is in the queue with its reason and an excerpt.
Remove it, then go back to the student window and refresh the feed: it is gone.

Say: Approve and Remove used to be local state and a success toast, and nothing persisted.

**The kill switch.**
Open `/admin/system` and turn off a zone, for example **trace**.
Wait a few seconds, then refresh the student window at `/trace`.
The student is redirected to the dashboard.
The admin can still reach `/trace`, so the platform can be repaired while it is paused.
Turn it back on.

Say: feature flags used to live in each admin's localStorage.
They hid a nav tab and nothing else, so the route stayed reachable by typing the URL.
Now they are rows in the database, enforced server-side for every non-admin.

Flags are cached for 15 seconds, so give it a moment before you refresh.
Do not toggle and refresh instantly on stage.

**The CMS.**
Open `/admin/content` and create a course.
Switch to the student window, refresh `/trace`, and it is there.

### Act 5 - Close (1 min)

Say: authentication and roles, the catalog, progress, XP, streaks, the activity log, the community, moderation and the whole admin panel are real rows in Postgres behind a versioned migration history.
The parts that are still a static catalogue are the ones nobody has authored data for yet, and the code says so rather than pretending.

---

## 3. What is real, and what is not

Say this out loud if anyone asks.
It is the most credible thing in the demo.

**Database-backed, end to end:**
authentication and roles, the course catalog, per-user progress and XP, streaks, the activity log, the leaderboard, huddle, moderation, feature flags, onboarding, and every `/api/admin/*` screen.

**Still a static catalogue in `src/data/platform/`:**
`prove` assessments, `spark` quests, the `drift` feed, `flare` events, `ping` notifications, `chart` academics and the `field` job market.
These render from authored content, not from user data.
Do not claim they persist.

**Stubbed:**
thirteen zone sub-routes render a placeholder.
Avoid the sub-tabs under `chart`, `field` and `halo` unless you want to talk about the roadmap.

---

## 4. Ideas worth adding before the demo

Roughly in order of impact per hour of work.

**Video on more courses.**
Three courses have an embeddable lecture today: CS50x, CS50 AI and the AWS Cloud Practitioner course.
Adding one per course is a data change in `src/data/platform/catalog.ts` plus a re-seed, with no code to write.
Verify each id through `https://www.youtube.com/oembed?url=...&format=json` first, so nothing 404s on stage.

**A reset command.**
`npm run db:seed` already restores the accounts.
Wrapping it as `npm run demo:reset` and running it between rehearsals removes the risk of demoing a half-modified database.

**Maintenance mode.**
It works, and it is a strong five-second moment: flip it, the student sees the maintenance page, the admin keeps working.
It is left out of the script above only because it overlaps with the zone kill switch.

**Suspend a user live.**
`/admin/users` can suspend an account, and the session is dropped on the next request.
Rehearse it first so you know exactly how fast it takes effect.

**Widen the activity history.**
The activity chart has a modest shape because progress is spread across each account's streak.
Widening that spread in `prisma/seeds/demo-progress.ts` would make the graph read better from the back of a room.

**Do not** demo anything under `prove`, `spark`, `drift`, `flare`, `chart` or `field` as though it persists.
It does not, and someone will ask.
