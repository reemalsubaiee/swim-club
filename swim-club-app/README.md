# Swim Club (React Native · Expo)

Parents browse swimming seasons, pick a period, time and age group for each child, get the family discount
(2 children 10% off, 3+ 15% off), pay, and see bookings with phone reminders. English and Arabic (right-to-left),
light and dark mode, shadcn/ui-style design.

## Run it

```powershell
cd swim-club-app
npx expo start
```

- **On your phone:** install **Expo Go** (App Store / Google Play), make sure the phone and laptop are on the same Wi-Fi,
  then scan the QR code shown in the terminal (iPhone: Camera app; Android: inside Expo Go).
- **In a browser:** press `w` in the terminal, or run `npx expo start --web`.

## Where things are

| Path | What it holds |
|---|---|
| `src/app/` | Screens (Expo Router). `(tabs)/` = Home, Classes, My bookings. `book/` = the 4 booking steps + success. |
| `src/lib/data.ts` | Seasons, dates, times, age groups, prices, class size (`CAP`), sample full classes. **Edit club details here.** |
| `src/lib/i18n.ts` | All English and Arabic text. |
| `src/lib/logic.ts` | Prices, family discount, seats left, alternatives, class dates. |
| `src/lib/notify.ts` | Phone reminders (evening before at 7 pm, 1 hour before). |
| `src/components/ui.tsx` | Buttons, cards, badges, alerts, inputs, toast, dialog. |
| `src/lib/heroHtml.ts` | The 3D diving scene, generated from `../index.html` by `node scripts/build-hero.mjs`. |

## Checks

```powershell
npx tsc --noEmit
npx expo lint
```

## Supabase (database)

The app uses the Supabase project **swim-club** (region eu-central-1).

- **Keys:** copy `.env.example` to `.env` and fill in the project URL and the **publishable** key
  (Supabase → Project Settings → API Keys). `.env` is ignored by Git. Never put the secret / service_role key in the app.
- **Schema:** `supabase/migrations/` holds the tables, security rules and functions:
  - catalog tables (`seasons`, `periods`, `shifts`, `age_groups`) that everyone can read;
  - `orders` and `bookings`, where each parent sees and changes only their own rows (Row Level Security);
  - `reserved_seats` for seats held outside the app (never readable by the app);
  - `class_availability()`: seats left in every class, counted across all parents (counts only, no names);
  - `place_order(items)`: books a basket in one step, checks the 8-seat limit under a lock, the age group,
    and duplicate children, and computes prices and the family discount on the server.
- **Sign-up for parents:** no form before browsing. Each phone gets a private account automatically (anonymous sign-in,
  turned on in **Authentication → Sign In / Providers → Allow anonymous sign-ins**). At the first payment the parent
  enters only their name and mobile number (table `parents`, one row per account, saved on each order for the club).
  Returning parents see "Booking as …" and skip it.
- **Family discount:** counts every child the family has in the same season, also children booked in an earlier order
  (book Omar today and Sara tomorrow: Sara still gets 10%). The server computes it; the app shows the same numbers.
- **Full classes:** seats are re-checked when the class picker and review screens open. If a class fills up mid-booking,
  the review screen marks it and offers "Choose another time" with the child's details kept.
- **No connection:** if Supabase can't be reached, the app falls back to sample seats on the device.

## Security

- **Sign-up only through the app:** the only sign-in method switched on in Supabase is anonymous sign-in (used by the
  app). Email, phone and social sign-ins are off, so nobody can create a password account through the API.
- **Data:** row-level security on every table. Visitors can read the class catalogue and seat counts only; a parent can
  read their own orders, bookings and details, change only their reminders, name and phone, and book only through
  `place_order` (which checks seats, ages and prices on the server, allows at most 6 children per family per season,
  and rejects the same child twice). New tables are closed to the browser keys by default.
- **Keys:** the app only holds the publishable key (meant to be public). Never put the secret key in the app, `.env`,
  Vercel or GitHub.
- **Website headers** (`vercel.json`): a Content Security Policy, no framing (clickjacking), no MIME sniffing.
  The policy allows the hero's one inline script by its hash: after re-running `scripts/build-hero.mjs`, update the
  `sha256-…` value in `vercel.json` or the 3D hero won't load.
- **Still to do:** turn on CAPTCHA for sign-ins (Supabase → Authentication → Attack Protection) to stop bots creating
  accounts in bulk; it needs a small change in the app to send the CAPTCHA token.

## Prototype limits

- Payment is simulated: no money is charged. A real payment needs a provider (for example KNET or Stripe)
  called from a Supabase Edge Function, with the order marked paid only after the provider confirms.
- Anonymous accounts live on one device: a parent who deletes the app loses access to their bookings.
  Adding email sign-in later lets them keep their bookings across devices.
- Reminders work on phones only (not in the web version).
