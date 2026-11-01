# SouvLucky Mobile App 🧿

The loyalty and digital-menu app for **SouvLucky Greek Kitchen** (Parkmore & Prison Break Market, Johannesburg).
Built with Expo SDK 58, Expo Router and Reanimated 4.

## Run it

```bash
npm install
npx expo start
```

Scan the QR code with **Expo Go** (iOS or Android). Press `w` for the web version.

Useful scripts: `npm run typecheck`, `npm run lint`.

## Features

| Area | What it does |
| --- | --- |
| **Video splash** | `assets/video/splash.mp4` plays on launch, hands off seamlessly from the native splash, can be tapped to skip, and has a 6-second safety cap. |
| **Accounts** | Join with email + password, confirm the email address via the link Supabase sends, then sign in. Sign-up asks for name, optional date of birth, agreement to the Terms of Use, and a separate marketing opt-in. |
| **Home** | Greeting, loyalty progress, News & events, popular dishes, Order on Uber Eats, branch open/closed status, Instagram, Facebook and TikTok. |
| **News & events** | Posts written in Supabase appear in the app immediately. |
| **Menu** | Search, "Saved" favourites, sticky category chips, a detail sheet per dish. |
| **Rewards** | The loyalty card (ten evil-eye slots in a ring around the free gyro), tear-off reward tickets, lifetime stats, the birthday perk, confetti and live updates while the customer waits. |
| **Member pass** | A QR code that refreshes every 50 s; staff scan it to stamp or redeem. |
| **Staff scanner** | Staff-only screen: scan a pass, add a stamp, redeem rewards. Rules are enforced in the database. |
| **Account** | Add a birthday (once), email opt-in/out, socials, sign out, delete account. |
| **Visit** | Map, swipeable branch cards, directions, call, Uber Eats. |

## Backend (Supabase)

Project: `uklodhqpzdyrflrdqocf` (Europe). Connection settings live in `.env` (public values only — never add the `service_role` key).

**Set up once:**
1. Run [`supabase/schema.sql`](supabase/schema.sql) in Supabase → SQL Editor. It creates the tables, security rules, staff functions, the daily birthday job (06:00 SAST) and push notifications. (If you ran an older copy before 29 Oct 2026, run [`supabase/update-001-birth-year.sql`](supabase/update-001-birth-year.sql) instead.)
2. Authentication → Sign In / Providers → Email → keep **"Confirm email" on** (members confirm their address before first sign-in).
3. Authentication → URL Configuration → **Site URL**: where people land after tapping the confirmation link (e.g. your website or Instagram page).
4. Before launch, set up custom SMTP (Authentication → Emails → SMTP Settings). Supabase's built-in email only reaches your own team's addresses.

**Rules** (constants in `schema.sql`): 10 stamps per card · one stamp per customer every 2 hours · welcome gift = Free Gyro · birthday = Free Baklava with any purchase, valid 7 days.

### Day-to-day

- **Make someone staff:** they sign up in the app, then run
  `update profiles set is_staff = true where email = 'name@example.com';`
  Staff see "Staff: scan a customer" on the Rewards tab. Set it back to `false` when they leave.
- **Post news or an event:** Table Editor → `posts` → Insert row. For a photo, upload it to Storage → `posts`, copy its public URL into `image_url`. Tick `notify` to send a push notification to everyone.
- **Email list:** run
  `select name, email from profiles where marketing_opt_in order by created_at;`
  and export to CSV (or connect a mailing tool). Only email people who opted in, and always include an unsubscribe link.
- **See activity:** `stamp_events` (who stamped whom, where, when) and `rewards` (issued and redeemed).
- **Test the rewards screens:** in development builds (Expo Go / `npx expo start`), the **DEV** pill on the Rewards tab and the member pass opens a test panel to add or remove evil eyes, fill the card, add rewards and simulate staff redeeming one. The test data stays on that phone, resets when the app reloads, and the pill never appears in store builds.

## Project structure

```
src/
  app/                    Expo Router routes
    _layout.tsx           fonts, session, auth guards (Stack.Protected), video splash, notification taps
    welcome.tsx           join / sign in (email + password)
    confirm-email.tsx     "check your email" step after joining
    terms.tsx             Terms of Use with "I agree"
    redeem.tsx            member pass (rotating QR)
    staff.tsx             staff scanner
    account.tsx           profile, birthday, email preferences, delete account
    news/[id].tsx         post detail
    menu/[id].tsx         dish detail
    (tabs)/               Home · Menu · Rewards · Visit
  components/             UI building blocks (brand/, menu/, news/, ui/)
  data/                   menu, branches (hours, Uber Eats links), socials
  lib/                    supabase client, session store, news, push notifications
  theme/                  colours (dark navy "Aegean night" theme with the logo blue), type and spacing
supabase/schema.sql       the whole backend
```

## Editing content

- **Menu:** `src/data/menu.ts` (prices in Rand; `veg` / `popular` flags). Dishes, prices and photos follow the Parkmore menu on souvlucky.co.za; photos are in `assets/images/menu/` (square, 800 × 800).
- **Branches, hours & Uber Eats links:** `src/data/locations.ts`.
- **Social links:** `src/data/socials.ts`.
- **Colours & fonts:** `src/theme/index.ts`.