# KindBite mobile design specification

The Round 2 design PDF supplies the screen inventory. The Figma colour and design rules and the four screen exports supply the detailed UI styles. The Round 1 brief supplies the user journeys and behaviour. See [work distribution](WORK_DISTRIBUTION.md) for screen-by-screen responsibilities.

## Mobile layout

Match the approved Figma frame exactly at its reference size of **390 × 844 px** or **440 × 956 px**. Preserve the approved composition when handling device safe areas, smaller screens, and larger text. Use Figma Auto Layout and reusable components for design work.

| Layout element | Reference size |
| --- | --- |
| Screen side margins and section horizontal margins | 20 px |
| Top and bottom content margins | 24 px each |
| Card padding | 16 px |
| Spacing scale | 4, 8, 12, 16, 24, 32, 40 px |
| Primary button height | 52 px |
| Secondary button height | 48 px |
| Text input height | 52 px |
| Card radius | 16 px |
| Button and text input radius | 12 px |
| Small badge radius | 8 px |
| Minimum touch target | 44 × 44 px |

The spacing scale follows the source's 8-point system with 4 px and 12 px steps for smaller gaps.

| Icon usage | Size |
| --- | --- |
| Small inline | 16 × 16 px |
| Bottom navigation, standard action, and card | 24 × 24 px |
| Feature | 32 × 32 px |
| Large decorative | 40–48 px |

## Colours and themes

Green is the primary brand colour, supported by white and black. Provide light and dark appearance modes and a toggle in the shared header.

| Brand swatch | Hex |
| --- | --- |
| Deep green | `#156730` |
| Green | `#4B8514` |
| Olive green | `#728C14` |
| Cream | `#EFEBDF` |
| Lime | `#ADBF15` |

The Figma references use white canvas and cards, cream feature cards, teal ink for card text, and charcoal section headings. The expanded [design tokens](design/tokens.json) contain the UI palette and light-theme button variants. Dark-theme and disabled-state values are still open. Check text contrast when implementing the palette. Use text or icons alongside colour for food type, urgency, and verification states.

| Button variant | Fill | Label | Reference use |
| --- | --- | --- | --- |
| Vibrant primary | `#16A34A` | `#FFFFFF` | Claim Food, Submit Rating, Continue to Home |
| Forest primary | `#156730` | `#EFEBDF` or `#FFFFFF` | Shop, Send Thank-You |
| Wallet pill | `#788B30` | `#EFEBDF` | Pet room coin balance |
| Outlined | `#FFFFFF` | `#156730` or `#173D30` | Volunteer Delivery, Back |
| Mint active | `#ECFDF5` | `#156730` | Selected Pickup, anonymous profile action |
| Soft neutral | `#F9FAF8` | `#173D30` | Cancel logout, close drawer |
| Pet care tile | Earth tones | `#156730` | Feed, Dress Up, Decorate, Play |
| Danger row | `#FEF2F2` | `#DC2626` | Logout in the drawer |
| Ghost | Transparent | `#6B7280` or `#526045` | Cancel Request, Skip |

Use a 44 × 44 px touch area even when the visible control is smaller, such as the 36 px ghost button.

## Typography

Use **Playpen Sans** for app content, controls, and app navigation labels. Use **Inter** for system UI in the reference designs. Use readable, script-appropriate fallbacks for Sinhala and Tamil where needed. Check translated labels and larger text on small screens.

| Text style | Size | Weight |
| --- | --- | --- |
| Display heading | 32 px | Bold (700) |
| Page heading (H1) | 28 px | Bold (700) |
| Section heading (H2) | 22 px | SemiBold (600) |
| Subheading (H3) | 18 px | SemiBold (600) |
| Body | 16 px | Regular (400) |
| Secondary body | 14 px | Regular (400) |
| Caption | 12 px | Regular (400) |
| Button | 16 px | SemiBold (600) |
| Navigation label | 12 px | Medium (500) |

## Navigation and screen flow

- **App shell.** The header contains notifications, menu access, the theme toggle, and profile access. Bottom navigation contains Home, Pet, and Leaderboard. The menu contains Settings, Help and Support, and Log Out.
- **Entry.** Loading leads to onboarding and authentication. Registration includes email authentication, role-specific details, and pet selection. Home supports a Create Your Pet state when the user has no pet.
- **Donor.** Home leads to Add Surplus. The donor chooses packaged or prepared food, uploads a photo, and reviews details entered by voice or manually. Show label and expiry information for packaged food and preparation time and the usable window for prepared food. Show the advisory AI result and support confirm, edit, and discard. Donor home also links to Donation History.
- **Volunteer.** Home and the map lead to a mission showing locations, distance, food type, and deadline. Claiming a run opens the route. Complete the manual inspection checklist before scanning the donor QR at pickup. Scan the recipient QR at drop-off. Show verification success and a retry action on failure.
- **Recipient.** Register through a verification route, view food details, and request eligible food using Kindness Coins. Show photo, donor information and rating, advisory check, and remaining usable time before a request. After volunteer acceptance, show status, the route map, and the QR for delivery. A confirmed receipt opens thanks, gifting or rating, and an optional external shop review for eligible recipients.
- **Progression.** Pet care, clothing, and home decoration use Kindness Coins. The shop and level-up pop-up support progression. Profile shows badges, history, XP, and level. Leaderboards show a podium and ranked list by role.

## Reference screen details

- **Profile and navigation.** Use a circular forest green camera badge with a cream border. The recipient, volunteer, and donor flow exports use a 45% green highlight for the active Home tab. The 440 px mockups reserve a 40 px bottom area for the home indicator with a teal ink accent. Respect the device's safe area and system indicator in the app.
- **Pet shop.** The 440 × 956 px reference has an 812 px wardrobe scroll area. Keep the room floor grounded and the puppy on its fixed, stepped podium while the wardrobe contents scroll.
- **Recipient delivery and completion.** Reuse the selected mint pickup control, the outlined volunteer delivery control, cream QR and rewards cards, and vibrant main actions. Use the forest action for the recipient's thank-you and keep the recipient, volunteer, and donor completion content role-specific.

## Product behaviour

- Verified recipients can request food. Offer verification through a registered institution or a senior religious figure. Show an anonymous marker for recipients who choose anonymity, and omit the external shop-review prompt for them.
- Use donor-confirmed listing details and a volunteer pickup inspection. Phrase AI output as a preliminary check and tell the user what happens next.
- Use the map for search, filters, and the no-results state. The brief proposes closest-first discovery alongside matching by need and distance, with extra priority when a recipient repeatedly receives less than requested.
- QR-confirmed handovers unlock ratings and delivery rewards. Keep any time-based bonus behind checklist completion. Kindness Coins are in-app currency.
- Support English, Sinhala, and Tamil, voice input with a manual fallback, large actionable icons, and low-data mobile use.

## Source references

| Source | Where to look |
| --- | --- |
| `NEXUS_UIUX_NMDD_R1.pdf` | PDF pages 7–14 for design implications, journeys, proposed features, and behaviour. Pages 14–16 for early wireframes. |
| `design spec.pdf` (Round 2) | PDF pages 1–3 for responsibilities, page 4 for palette, page 5 for font and theme toggle, and pages 6–10 for layout and typography. |
| `KindBite_Colors_and_Design_Rules.md` | Figma-derived colours, button variants, typography, layout, and reference component details. |
| `Pet Companion & Shop.pdf`, `Profile & Navigation.pdf`, `Recipient Meal & Delivery Flow.pdf`, `Order Completion R,V,D.pdf` | Round 2 light-theme screen references for the pet room, profile, delivery, and completion flows. |
