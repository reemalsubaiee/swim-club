# Swim Club

A booking app for a children's swimming club. Parents pick a season, period, time and age group for each child, get a
family discount, pay, and receive reminders before each class. It works in English and Arabic (right-to-left), in
light and dark mode, on phones and in the browser.

**Live site:** https://swim-club-psi.vercel.app (also https://swim-club-2.vercel.app)

> Payment is a demo: no money is charged. See [Limits](#limits).

## Features

- **Book in 4 steps:** class → children → review → pay. No sign-up form; parents enter only their name and mobile at
  their first payment.
- **Live seat counts:** classes hold 8 children. Seats are counted across all parents, and a full class offers other
  times instead.
- **Family discount:** 10% off for 2 children and 15% off for 3 or more in the same season, including children
  booked in an earlier order.
- **My bookings:** see every booking and turn reminders on or off per class (evening before and 1 hour before, on
  phones).
- **Bilingual and accessible:** English and Arabic, screen-reader labels, respects Reduce Motion, follows the phone's
  light or dark setting.
- **3D pool hero** on the home screen, and a bubble loading screen while the app connects.

## Built with

| Part | Technology |
|---|---|
| App | [Expo](https://expo.dev) SDK 58, React Native 0.88, TypeScript, Expo Router |
| Database and accounts | [Supabase](https://supabase.com) (Postgres, row-level security, anonymous sign-in) |
| Website hosting | [Vercel](https://vercel.com), deployed automatically from `main` |
| 3D hero | three.js |

## Repository layout

| Path | What it is |
|---|---|
| [`swim-club-app/`](swim-club-app) | The app (Expo). Full developer notes are in [its README](swim-club-app/README.md). |
| [`swim-club-app/supabase/migrations/`](swim-club-app/supabase/migrations) | Database tables, security rules and booking functions. |
| [`swim-club-app/vercel.json`](swim-club-app/vercel.json) | Website build settings and security headers. |
| [`index.html`](index.html) | The original single-file prototype; also the source of the app's 3D hero. |

## Run it locally

You need [Node.js](https://nodejs.org) (LTS) installed.

```powershell
cd swim-club-app
npm install
copy .env.example .env
npx expo start
```

- Fill in `.env` with your Supabase project URL and **publishable** key. Without them, the app runs in demo mode with
  sample seats saved on the device.
- **Phone:** install **Expo Go**, connect to the same Wi-Fi as your computer, and scan the QR code in the terminal.
- **Browser:** press `w` in the terminal.

To set up your own database, apply the files in `swim-club-app/supabase/migrations/` in order to a new Supabase
project, and turn on **Allow anonymous sign-ins** in Supabase → Authentication.

## Checks

```powershell
cd swim-club-app
npx tsc --noEmit
npx expo lint
```

## Deployment

Every push to `main` rebuilds the website on Vercel (`npx expo export -p web`, output `dist/`). Database changes are
not deployed by a push: new migration files must be applied to Supabase separately.

## Security

- The only way to get an account is the app's automatic sign-in. Email, phone and social sign-ins are switched off.
- Every table uses row-level security: visitors see only the class list and seat counts, and each parent sees only
  their own bookings and details.
- Prices, seats, ages and discounts are checked on the server when booking, so they can't be changed from the browser.
- The app holds only Supabase's publishable key, which is meant to be public. Secret keys are never stored in the app,
  the repository or Vercel. `.env` files are ignored by Git.
- The website sends a Content Security Policy and other security headers.

More detail is in the [app README](swim-club-app/README.md#security).

## Limits

- **Payment is simulated.** A real payment needs a provider such as KNET or Stripe, called from the server.
- **Accounts live on one device.** A parent who clears the browser or deletes the app loses access to their
  bookings; adding email sign-in would fix this.
- **Reminders work on phones only,** not on the website.
- **CAPTCHA is not on yet** for sign-ins.
