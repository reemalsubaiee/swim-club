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

## Prototype limits

- Payment is simulated: no money is charged. A real app needs a payment provider (for example KNET or Stripe) and a server.
- Seats taken by other families are sample numbers; bookings are saved only on the device. Real availability needs a shared server.
- Reminders work on phones only (not in the web version).
