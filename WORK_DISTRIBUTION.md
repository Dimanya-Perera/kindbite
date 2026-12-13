# KindBite work distribution

Screen ownership follows the Round 2 design specification, PDF pages 1–3. Responsibilities below include each owner's screen variants, states, and shared components listed there.

See the [mobile folder and route map](README.md#run-the-mobile-app) for the implementation directories assigned to each owner.

## dev1 — Dasun Jayasanka

| Screen | Responsibility |
| --- | --- |
| Loading | Logo, app name, and loading animation |
| Language select | Language choice for English, Sinhala, and Tamil |
| Onboarding | Three-banner welcome carousel with pagination, Skip, and Get started |
| Login | Email or phone sign-in form with Show/Hide password, social sign-in entry points, and incorrect-credentials state |
| Social sign-in account chooser | Google and Apple account selection with account cards, alternate-account link, and Continue |
| Forgot password | Email or mobile reset request that hands off the identifier to the reset code screen |
| Reset code | Six-digit OTP entry with a focused-box state, resend countdown, and identifier change |
| Set new password | New and confirm password fields, five-requirement strength meter, and save gating |
| Registration | Account creation and email authentication |
| Recipient registration | Recipient details, visibility option, and verification route |
| Volunteer registration | Volunteer details |
| Donor registration | Donor details |
| Pet creation during registration | Pet selection and initial item purchase |
| Leaderboard | Ranking podium and list with a highlighted entry |
| Settings | Settings destination |
| Help and support | Help and support destination |

## dev2 — Neleesha Peiris

| Screen | Responsibility |
| --- | --- |
| Recipient home with pet | Pet card, level, XP, map, available food, and remaining time for claims |
| Volunteer home with pet | Pet card, level, XP, map, and entry to claim food runs |
| Donor home with pet | Pet card, level, XP, map, Add Surplus, and entry to Donation History |
| Home without pet | Pet card with a Create Your Pet action |
| Volunteer mission details | Food type, locations, distance, deadline, and Claim action |
| Volunteer delivery | Delivery map and Scan action |
| QR scanner | Scan, verification success, and failure with retry |

## dev3 — Methoo Gunathilake

| Screen | Responsibility |
| --- | --- |
| Food map | Donor locations, available food, food filters, and search |
| Map with no results | Empty state for a search with no matches |
| Add Surplus | Choice of packaged or prepared food |
| Packaged surplus | Photo upload, voice entry and preview, manual details, expiry date, AI result, and confirm/edit/discard actions |
| Prepared surplus | Photo upload, voice entry and preview, manual details, usable time window, AI result, and confirm/edit/discard actions |

## dev4 — Dimanya Perera

| Screen or component | Responsibility |
| --- | --- |
| Pet screen | Pet, coins, food, clothes, and shop. Feed, Dress Up, and Decorate actions in a three-tab cupboard |
| Pet shop | Food and clothing items |
| Pet level-up | Level-up pop-up |
| Recipient delivery | Map, recipient QR code, and delivery status |
| Recipient request confirmation | Volunteer acceptance, food-on-the-way status, and recipient QR code |
| Recipient food details | Expanded details for an item selected on the map |
| Recipient order received | Thank the volunteer or donor, send a coin gift or note, and offer an eligible shop review |
| Volunteer and donor order received | Thank-you, coins received, and reward |
| Profile | Change avatar, display name or anonymous identity, role, badges, history, XP, and level |
| Shared header | Notifications, menu, theme toggle, and profile |
| Shared bottom navigation | Home, Pet, and Leaderboard |
| Shared menu | Settings, Help and Support, and Log Out |

## Screen handoffs

| From | To | Information shared |
| --- | --- | --- |
| Dasun's onboarding and registration | Neleesha's home screens and Dimanya's pet screens | Role, recipient verification state, and whether the user has a pet |
| Neleesha's role homes | Methoo's map and Add Surplus | Role and the originating home action |
| Methoo's listing and map | Dimanya's food details and Neleesha's mission details | Listing, food type, quantity, location, expiry or usable window, and advisory check result |
| Neleesha's mission and QR screens | Dimanya's delivery and receipt screens | Claim status, pickup confirmation, delivery confirmation, and reward eligibility |
| Dimanya's recipient claim | Donor and volunteer handover screens | Meal ID and claimed quantity |
| Dimanya's app shell | Neleesha's home and Dasun's leaderboard, settings, and support | Navigation destinations and active role |

Neleesha owns Donation History and its donor home entry point. Methoo’s confirmed surplus listings feed this history (issue #58).
