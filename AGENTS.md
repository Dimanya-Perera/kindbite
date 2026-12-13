# KindBite repository guide

KindBite is a phone-first surplus-food redistribution app for donors, volunteers, and verified recipients in Colombo. Read [README.md](README.md) for the product flow, [DESIGN_SPEC.md](DESIGN_SPEC.md) for mobile design rules, and [WORK_DISTRIBUTION.md](WORK_DISTRIBUTION.md) before changing screens or shared navigation.

## Working agreements for the four developers

### Keep ownership clear

Use [WORK_DISTRIBUTION.md](WORK_DISTRIBUTION.md) as the screen ownership register. Each developer owns their feature screens, feature-local components, and related tests.

| ID | Developer | Main area |
| --- | --- | --- |
| `dev1` | Dasun Jayasanka | App entry, authentication and registration, leaderboard, settings, and support |
| `dev2` | Neleesha Peiris | Role home screens, volunteer missions and delivery, and QR scanner |
| `dev3` | Methoo Gunathilake | Food map, search and filters, and donor surplus listing |
| `dev4` | Dimanya Perera | Pet and shop, profile, recipient food and delivery screens, completion screens, and the shared app shell |

Before touching another owner's screen or a shared file, use an issue or draft PR to name the affected areas, the person making the shared edit, and the expected handoff. Coordinate so one person edits that shared area at a time. For unassigned work, such as the Donation History destination, agree on an owner and record it in the work distribution.

### Agree on shared interfaces early

- Keep screen code within its feature area. Put a component in shared UI when multiple features need the same behaviour. Coordinate shared navigation with Dimanya and request review from the destination screen owner.
- Agree on route names, required inputs, status values, and loading or error states before changing a cross-feature interface. Keep common roles, listing data, and QR or delivery statuses in shared definitions. Use shared fixtures when screens are built in parallel.
- Give each app-wide change a named lead. Examples include framework setup, root navigation, design tokens, dependencies and lockfiles, and CI. Land shared setup or interface changes in a small PR first when multiple branches depend on them. If a change affects existing consumers, update them together or provide a compatible transition.
- Follow the [mobile folder ownership map](README.md#run-the-mobile-app). Keep screen logic in `mobile/src/features/` and export it through a thin route in the matching `mobile/app/` directory. Coordinate edits to `mobile/src/ui/`, `mobile/src/navigation/`, `mobile/src/shared/`, root layouts, and framework config as shared changes.

### Branch, review, and merge

1. Start app and shared-code work from current `main` on a branch named `kindBiteUI/<task-name>`. Follow the [branch creation commands](README.md#create-a-task-branch). Keep the PR focused. Leave unrelated formatting, renames, and dependency updates for their own PRs.
2. In the PR, list the affected screens, shared files or interfaces, dependencies on other PRs, and verification performed. Request review from the affected owner for any cross-feature or shared change.
3. Sync with current `main` before merging. If the conflict affects another owner's change, resolve it with that owner and verify both flows. Preserve concurrent edits in the working tree and avoid force-pushing a branch other developers use.
4. Require passing applicable checks before merging, including the GitHub **UI consistency** check. Exercise the changed screen and both sides of any handoff when the app can run. Merge any prerequisite PR first, then sync and verify dependent branches again.

## Working in this repo

- Implement each approved Figma screen exactly as designed. Match its layout, spacing, colours, typography, copy, assets, navigation placement, and component states. Use the approved frame as the source of truth for screen-specific details. Preserve the design when reusing shared components, and raise discrepancies or proposed visual changes with the screen owner before implementing them.
- Use one shared app shell with role-specific screens and actions. Reuse design tokens and components for typography, colour, spacing, inputs, cards, navigation, and status feedback.
- Compare the rendered screen and its states side by side with the matching 390 × 844 px or 440 × 956 px Figma frame before submitting the PR. Preserve the approved composition when adapting to smaller displays, safe areas, the keyboard, and larger text. Verify both themes where designed and check labels in English, Sinhala, and Tamil.
- Use [design tokens](design/tokens.json) for component styles. Use the documented button variant and text role for each action. Derive style observations from resolved component styles when wiring app tests to the checker.
- Keep the manual listing form available alongside voice input. Let donors review and correct captured fields before submission. Treat the AI result as an advisory listing check.
- Keep the volunteer checklist before pickup verification. Preserve separate QR events for pickup and delivery. Gate ratings and completion rewards on confirmed handover. Award speed bonuses only after checklist completion.
- Restrict food requests to verified recipients. Preserve anonymity where selected, including the map identity and post-delivery review prompts. Use fictional details in examples and prototypes.
- Check the work distribution before changing a screen boundary. Update affected handoffs and documentation when behaviour or design tokens change.

Run the [UI consistency checks](README.md#ui-consistency-checks) after changing tokens, style observations, or the checker. For mobile changes, run the [mobile checks](README.md#run-the-mobile-app) and exercise the changed routes in the app.
