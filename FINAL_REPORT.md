# Classic Home refinement

The final dashboard branch retains the premium ledger and financial workflows. The visual reference was production-ready commit `4f64884`. Classic uses the original surfaces and stronger contrast for financial text. Explicit theme choices are preserved. The profile preview is read-only. The greeting and 102 offline quotes follow Colombo time.

A single SVG chart switches between income and expenses. The reusable account selector expands in place. Home preferences use a versioned order and hidden list. Hiding a section leaves its financial data untouched. See the [branch table](README.md#branch-stack).

## Checks

- 53 tests passed, including theme migration, clock rollover, chart selection, account choices, layout persistence and the existing ledger regressions.
- Expo lint and typecheck passed. TypeScript covers the configured inputs and generated route declarations. Expo exported iOS and Android Hermes bundles and 17 static web routes.
- Chromium at 390 × 844 verified light and dark Classic, chart filtering and scrubbing, the profile preview, Settings editing, income and expense account changes, layout preview, arrow and long-press reordering, reset and reload. Tests used synthetic records.
- Native positioning is unverified. Test the shared Add and Undo offset with iOS safe areas and Android gesture and three-button navigation. Also check native gestures, haptics and Reduce Motion. No mobile device or simulator was available.

## Earlier premium integration

The integration branch extends the theme engine and retains the shared data provider, serialized saves, native tab stacks and Expo sheets. All seven changes are stacked in the order below. Master is unchanged.

| Branch | Published commit |
| --- | --- |
| `feature/theme-engine` | `c284e96` |
| `fix/snackbar-and-floating-action` | `1d7f26f` |
| `refactor/remove-fixed-budget-rules` | `91a812f` |
| `feature/multiple-accounts` | `e29ecfc` |
| `feature/automatic-exchange-rates` | `7187cdb` |
| `design/profile-settings` | `a44f46a` |
| `feature/interactive-dashboard` | `91af431` |
| `refine/theme-customization` | `9c10abc` |
| Premium base | `46206a4` |

The GitHub connector assigned new commit IDs. The first published commit shares its subject with the following refactor. Its tree contains the floating button and Undo changes. Each published tree was compared against its local checkpoint.

## Recorded balances and activity

Open **Home → Accounts → Manage** to add or reorder wallets, set a default, edit opening balances, reconcile or archive an account. The built-in choices start at zero. Bank and wallet icons are generic. No banking credentials are needed. All balances are local records.

The combined balance includes active accounts marked for inclusion. A transaction's account is independent of its payment method. The ledger applies income and expenses, both sides of a transfer, and signed adjustments to the opening value in LKR cents. A transfer has one record and an optional separate expense for the fee. Only transactions feed the activity chart. Excluding a wallet from the combined balance does not remove its history from all-account analytics.

Existing records without an account appear in **Legacy · Unassigned**. Reassign a record with **History → transaction → Edit transaction**. Migration is additive under the existing AsyncStorage key and version. The next serialized save persists the new fields.

Use Home to scrub income and expenses by day or month. Tap the legend to focus a series. The Add control yields to deletion feedback for five seconds. Personal budgets, category limits and goals remain available without an allocation target or score.

## Currency, profile and appearance

[Rates By Exchange Rate API](https://www.exchangerate-api.com) supplies daily public quotes from [the LKR endpoint](https://open.er-api.com/v6/latest/LKR). The app sends no financial records. It inverts quotes for the eight foreign currencies, caches them locally and checks freshness on launch and foreground. Under **Settings → Exchange rates**, refresh manually or override a quote. Existing manually configured rates take precedence. Tap Auto once a cached rate exists to remove an override.

LKR remains the ledger currency. Account currencies are display denominations. Transfers and adjustments use LKR. New foreign entries retain their original amount, currency and rate. A refreshed quote can change a displayed equivalent while the recorded LKR value stays fixed.

Edit your photo and personal details from the Settings header. Themes include the original twelve presets, AMOLED with a black dark variant, and named custom palettes. Basic mode edits the accent. Advanced mode adds surface, text and financial colors. Tap a swatch to use the graphical controls or enter a HEX value.

## Implementation and limits

- The provider checks cached timestamps after hydration and on foreground. Requests use a 12-second timeout, a one-hour automatic retry delay and no credentials or account parameters. A failed or incomplete quote leaves the cache intact. The [open API terms](https://www.exchangerate-api.com/docs/free) permit cached personal and commercial conversion with attribution. The live LKR response was checked for all supported codes. Automated UI checks used a captured public response.
- Local balances do not represent bank statements. Generic icons avoid unlicensed logos. Reconciliation posts a separate adjustment. Transfers and adjustments remain outside ordinary spending history. Review them on the account detail screen. Correct a transfer by recording the reverse direction.
- BNPL and subscription posting updates the schedule and account ledger together. Later editing or deleting the resulting expense changes the ledger but does not rewind the billing schedule. Historical transactions without conversion metadata retain their original LKR values.
- The web tab bar now occupies its own row after phone-width testing exposed an overlap. Native full-page routes use an opaque theme background. The existing modal presentations and sheet configurations were inspected in source. Native behavior still needs device confirmation.

## Verification and release notes

- 46 Node tests passed. Expo Agent CLI lint and typecheck passed. The project is primarily JavaScript. The TypeScript check covers the configured inputs, including generated route declarations.
- Expo SDK 58 reports Expo Go compatibility. Production exports generated iOS and Android Hermes bundles and 13 static web routes. No new runtime dependencies were added.
- A 390 × 844 Chromium check exercised chart periods, account creation, account details, transfers, Settings, profile navigation and named theme creation and duplication. A test wallet opened at LKR 350, sent LKR 120 to FriMi and paid LKR 2. Its balance became LKR 228 and its expense chart showed only the LKR 2 fee.
- Before release, test on iOS and Android with a safe-area inset and a small screen. Verify both sheet backdrops, full-screen edges, back gestures, chart scrubbing, keyboard avoidance, haptics, Reduce Motion, camera access, photo persistence, Undo timing and foreground refresh after going offline. No native device or simulator was available.
- Standalone signing, application identifiers and EAS project linking remain with the owner. No IPA or APK was built.

A separate phone-width run expanded Add, opened the income sheet, recorded LKR 240 in My Purse and verified the balance and income after reloading the page. The web sheet dimmed the underlying screen.

<details>
<summary>Earlier production readiness report</summary>

# Production Readiness Sprint Report

## Summary

Implemented and integrated the production-readiness changes on `integration/production-ready`, stacked from `integration/ux-refinement`. No changes were made to `main` or `master`, and no dependencies were added.

## Completed work

- **Shared data integrity:** Moved budget state and serialized persistence to one root provider so screens use a shared snapshot and write queue. Added versioned migration and validation; stored categories are preserved, and malformed saved data is surfaced instead of being silently replaced with defaults.
- **Financial workflows:** Added payment-method selection to transaction flows, BNPL plan creation and payment logging, and explicit subscription payment logging with duplicate-period protection. Subscription projections use configured exchange rates and identify unpriced currencies.
- **Transaction experience:** Added swipe-dismissable entry sheets with discard confirmation, on-demand date/time controls, validated history filters, and virtualized history grouped by Colombo date with daily totals.
- **Motion and accessibility:** Migrated shared motion primitives to Reanimated 4 while retaining the animation preference, system Reduce Motion behavior, and optional haptics.
- **Release preparation:** Added preview and production EAS profiles and replaced the Expo starter README with project setup, local-data, permission, and release notes.

## Branches and commits

| Branch | Commit |
| --- | --- |
| `fix/production-data-integrity` | `03d94d0` |
| `feat/production-financial-workflows` | `b8280b3` |
| `design/production-interactions` | `3d22b88` |
| `design/production-animation` | `b1c2625` |
| `release/production-preparation` | `6817125` |
| `integration/production-ready` | Fast-forwarded through `6817125`; includes this final report |

The five work branches above were pushed to `origin`. The integration branch is not merged into `main` or `master`.

## Verification

- `npx @expo/agent-cli lint` — passed.
- `npx @expo/agent-cli typecheck` — passed with no type errors.
- `node --test tests` — 30 passed, 0 failed.
- `npx expo export --platform ios` — passed; this verifies the JavaScript export, not an iOS archive.
- `npx expo export --platform android` — passed; this verifies the JavaScript export, not an Android APK/AAB.
- `npx expo config --type public` — resolved the Expo configuration.
- EAS JSON/profile structure and `git diff --check` — passed.

Node reports existing module-type performance warnings while running the test suite. Expo CLI also reports a child-process deprecation warning; neither caused a check to fail.

## Data and permissions

Financial records and preferences are stored in AsyncStorage; profile pictures are saved in the app document directory. The app currently has no account-based cloud sync, and AsyncStorage is not an app-level encrypted vault. Camera and photo-library access are requested when the user selects those actions. Local bill reminders request notification permission when enabled.

## Outstanding release requirements

- The owner must choose the iOS `bundleIdentifier` and Android `package` before native builds can be produced. They were intentionally not guessed.
- The app is not linked to an EAS project (`extra.eas.projectId` is absent). The EAS profile inspection command could not complete because the project is not linked; no project was created or linked.
- No EAS build, signed IPA/AAB, store submission, or OTA update was run.
- Expo status found no simulator/emulator bound to this worktree, so runtime smoke tests and physical-device checks remain outstanding.
- Before store release, configure the owner-approved identifiers and EAS project, signing credentials, final branding, store accounts, privacy policy/disclosures, and validate permission prompts and backup behavior on real devices.

## Environment

Expo reports SDK 58.1.5 and Expo Go compatibility. Native `ios/` and `android/` projects are generated through Continuous Native Generation and were not created or edited manually.

</details>
