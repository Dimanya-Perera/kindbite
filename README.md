# KindBite

KindBite is a mobile app for redistributing surplus food in urban and suburban Colombo, Sri Lanka. It connects food donors, volunteers, and verified recipients in one role-based app. The goal is to get usable surplus food to people who need it by making donations easier to list, collect, and deliver.

## How it works

1. **Donors list surplus.** They choose packaged or prepared food, add a photo, and confirm details entered by voice or manually. The app uses AI to flag visible concerns and help read packaged-food labels.
2. **Verified recipients request food.** They review availability, quantity, the food photo, and the listing's time window before requesting food with Kindness Coins. Individuals can be vouched for by a senior religious figure or verified through a registered institution. Recipients can choose an anonymous map identity.
3. **Volunteers collect and deliver.** They claim a nearby run, inspect the food using a pickup checklist, and scan QR codes to confirm pickup and delivery. The AI photo check is advisory. The volunteer inspection is a required step.
4. **Participants see the outcome.** After the confirmed handover, participants can send thanks or ratings and receive rewards. Kindness Coins, XP, pets and home upgrades, badges, and role-specific leaderboards encourage continued participation.

The Round 1 concept also proposes a late-night option for requested surplus to go to a farm or animal care centre when no person can use it. The mobile experience is planned for Sinhala, Tamil, and English, with light and dark modes and voice input.

### Try an order handover in the mobile preview

1. Choose **Recipient**, open a meal from Home or a pin on the food map, and select pickup or delivery. Tap **Claim Food**, choose a quantity, and confirm. **View current order** shows the claimed quantity and the recipient's code.
2. Switch to **Donor** and open **Order handover**. For a pickup claim, scan or enter the recipient's pickup code. For a delivery claim, use this screen to get the donor's pickup code.
3. For delivery, switch to **Volunteer → Verify order handover → Accept delivery**. The recipient's delivery status now shows an estimated arrival. Complete the checklist, verify the donor's pickup code, then verify the recipient's separate delivery code. The recipient can show it full screen under **View delivery → Go to QR Code**. After confirmed handover, send a coin gift from the recipient receipt and check that it appears on the selected donor or volunteer receipt.
4. Open **View completed order** on the relevant role home. The confirmed order adds 20 coins once to the shared preview wallet, and **Skip** returns to that role's home.

Use the same app installation or browser profile when switching preview roles. One sample order, its feedback, and the wallet persist locally. To scan with the camera, display the QR on another screen. The text beside the QR can also be entered on the verification screen.

On the recipient’s delivery status screen, **Simulate successful delivery** opens the demo thank-you screen, and **Simulate failed QR code** shows the retry message. Both demo buttons leave the order and wallet unchanged so you can still verify the handover with its QR codes.

## Repository guide

| File | Purpose |
| --- | --- |
| [AGENTS.md](AGENTS.md) | Instructions for contributors and coding agents |
| [Design specification](DESIGN_SPEC.md) | Mobile UI rules, design tokens, navigation, and flow requirements |
| [Work distribution](WORK_DISTRIBUTION.md) | Screen inventory, team ownership, and cross-owner handoffs |
| [Design tokens](design/tokens.json) | Shared light-theme styles, palette, typography, and layout values |

## Create a task branch

Start each screen or fix on its own branch using `kindBiteUI/<task-name>`. From the repository root, run `git status --short` and commit or stash any existing changes before switching branches. Stop if a command fails.

```sh
git fetch origin
git switch --no-track -c kindBiteUI/dev1-login origin/main
```

Replace `kindBiteUI/dev1-login` with a short name for your task. The examples for the other owners are `kindBiteUI/dev2-volunteer-home`, `kindBiteUI/dev3-food-map`, and `kindBiteUI/dev4-pet-shop`. The new branch starts at the commit you fetched from GitHub's `main`.

After committing your changes, confirm you are on the task branch with `git branch --show-current`, then publish it.

```sh
git push -u origin HEAD
```

Open a pull request into `main`. Follow the [review and merge agreements](AGENTS.md#branch-review-and-merge) when the task touches shared files or another owner's screens.

## UI consistency checks

Run the same checks as GitHub Actions with Python 3. No third-party packages are required.

```sh
python scripts/check_ui.py
python -B -m unittest discover -s scripts -p test_ui.py
```

The default command checks the [reference style data](design/reference/light.json), transcribed from the design rules and labelled using the screen exports. It validates button colours, strokes, dimensions, touch targets, and label text styles, plus the reported text roles. To audit your own style data, use the same JSON structure and run `python scripts/check_ui.py path/to/styles.json`. Report resolved values from the screen or component, using six-digit hex colours, `null` for transparent fills or absent borders, and design units for sizes. Use the `system` text role to check the Inter family where the design supplies no system type scale.

The workflow checks the reference data and the style values resolved by the mobile components on pull requests and pushes to `main`. Device screenshots and visual regression checks are still pending.

## Run the mobile app

KindBite uses Expo SDK 58, React Native, TypeScript, and Expo Router. With Node.js 24 and npm installed, run this from the repository root.

```sh
npm --prefix mobile ci
npm --prefix mobile start
```

Use an Expo Go build that supports SDK 58, or an Android emulator or iOS Simulator with a compatible development client. Run `npm --prefix mobile run web` for a browser smoke test. Mock sign-in opens **Preview a role**, where you can choose Donor, Volunteer, Recipient, or Home without pet. Role registration opens its matching dashboard. The shared Home tab opens the active role's dashboard, with Recipient as the default when no role has been selected.

| Owner | Feature folders under `mobile/src/features/` | Route areas under `mobile/app/` |
| --- | --- | --- |
| `dev1` (Dasun) | `account/`, `onboarding/`, `community/` | `account/`, `onboarding.tsx`, `login.tsx`, `sign-in.tsx`, `email-auth.tsx`, `account/volunteer-details.tsx`, `account/volunteer-safety.tsx`, `account/recipient-details.tsx`, `account/recipient-location.tsx`, `forgot-password.tsx`, `reset-code.tsx`, `set-password.tsx`, `(app)/community/` |
| `dev2` (Neleesha) | `home/`, `volunteer/` | `(app)/home/`, `(app)/volunteer/` |
| `dev3` (Methoo) | `food-map/`, `surplus/` | `(app)/food-map/`, `(app)/surplus/` |
| `dev4` (Dimanya) | `pet/`, `profile/`, `recipient/`, `completion/` | `(app)/pet/`, `(app)/profile/`, `(app)/recipient/`, `(app)/completion/`, `(app)/menu.tsx` |

Keep screen code in the owner’s feature folder and route files as thin entry points. Put feature-specific components next to the screens that use them. Import shared `AppText`, `Button`, `Card`, `Field`, `Screen`, and `StatusBadge` from `@/ui`. The shared header and tabs live in `mobile/src/navigation/`. See [AGENTS.md](AGENTS.md) for the review process before changing navigation or shared code.

```sh
npm --prefix mobile run typecheck
npm --prefix mobile run ui:observe
python scripts/check_ui.py mobile/ui-observations.json
```

The starter applies the approved light-theme tokens with bundled Playpen Sans weights and Inter available for system UI. Dark and disabled-state colours are open design decisions. The button’s preview disabled state uses reduced opacity and prevents presses.

**Team NMDD** · Dimanya Perera, Neleesha Peiris, Methoo Gunathilake, and Dasun Jayasanka
