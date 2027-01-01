# Budget App

A local-first personal finance app built with React Native, Expo, and Expo Router. It supports budgets, transaction history, categories, merchants, recurring bills, subscriptions, BNPL plans, and configurable currency preferences, with LKR as the default.

## Recorded balances and activity

Open **Home → Accounts → Manage** to add or reorder wallets, set a default, edit opening balances, reconcile or archive an account. The built-in choices start at zero. Bank and wallet icons are generic. No banking credentials are needed. All balances are local records.

The combined balance includes active accounts marked for inclusion. A transaction's account is independent of its payment method. The ledger applies income and expenses, both sides of a transfer, and signed adjustments to the opening value in LKR cents. A transfer has one record and an optional separate expense for the fee. Only transactions feed the activity chart. Excluding a wallet from the combined balance does not remove its history from all-account analytics.

Existing records without an account appear in **Legacy · Unassigned**. Reassign a record with **History → transaction → Edit transaction**. Migration is additive under the existing AsyncStorage key and version. The next serialized save persists the new fields.

Use Home to scrub income and expenses by day or month. Switch between Income and Expenses above the line. Open the account selector to search active wallets or return to All accounts. The period and account stay selected when you switch series. The Add control yields to deletion feedback for five seconds. Personal budgets, category limits and goals remain available without an allocation target or score.

## Customize Home

In **Settings → Personalization → Customize Home Screen**, use the switches to hide sections. Hold a handle and drag, or use the up and down arrows. Preview Home Layout shows the draft. Save Layout applies it. Reset to Default changes the draft until you save. Layout preferences are stored separately from the financial ledger.

The greeting and avatar stay visible. Tap the avatar for a read-only preview. The optional quote changes at midnight in Sri Lanka and uses 102 offline entries. For the original surfaces choose **Settings → Theme → Classic**. Existing theme selections are preserved.

## Currency, profile and appearance

[Rates By Exchange Rate API](https://www.exchangerate-api.com) supplies daily public quotes from [the LKR endpoint](https://open.er-api.com/v6/latest/LKR). The app sends no financial records. It inverts quotes for the eight foreign currencies, caches them locally and checks freshness on launch and foreground. Under **Settings → Exchange rates**, refresh manually or override a quote. Existing manually configured rates take precedence. Tap Auto once a cached rate exists to remove an override.

LKR remains the ledger currency. Account currencies are display denominations. Transfers and adjustments use LKR. New foreign entries retain their original amount, currency and rate. A refreshed quote can change a displayed equivalent while the recorded LKR value stays fixed.

Edit your photo and personal details from the Settings header. Themes include the original twelve presets, Classic, AMOLED with a black dark variant, and named custom palettes. Basic mode edits the accent. Advanced mode adds surface, text and financial colors. Tap a swatch to use the graphical controls or enter a HEX value.

## Development

```sh
npm ci
npx @expo/agent-cli dev --ios
```

Use `npx @expo/agent-cli dev --android` or `--web` for those platforms. Expo Go is currently compatible with the installed SDK and dependencies.

Run the project checks before opening a change:

```sh
npx @expo/agent-cli lint
npx @expo/agent-cli typecheck
node --test
```

## Data and permissions

Financial records and preferences are stored on-device in AsyncStorage; profile pictures are saved in the app's document directory. The app does not currently provide account-based cloud sync. Local bill reminders request notification permission when enabled. Profile photo selection and camera capture request access only when the user chooses those actions; the Expo image-picker plugin supplies the corresponding permission descriptions.

AsyncStorage is not an app-level encrypted vault. Users should protect their device and consider platform backup behavior when handling financial information.

## Release preparation

EAS build profiles are defined in [`eas.json`](./eas.json):

```sh
npx eas-cli@latest build --profile preview --platform all
npx eas-cli@latest build --profile production --platform all
```

Before building or submitting, choose and configure the final iOS bundle identifier and Android application ID in `app.json`, then link this app to the intended Expo project with EAS CLI. Neither identifier nor an EAS project ID is currently configured, so builds cannot be started yet. Store release also requires the owner's signing credentials, store accounts, final branded assets, and applicable privacy disclosures. No signed binary or store submission is included in this repository.

## Branch stack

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
| `design/restore-classic-ui` | `fddf3e7` |
| `refine/home-profile-and-greeting` | `f45d6f3` |
| `fix/floating-button-position` | `bef8ef3` |
| `feature/separate-line-charts` | `4c2e5d7` |
| `refine/account-selectors` | `e8f5372` |
| `feature/customizable-home` | `b6a1c92` |
| [integration/final-dashboard](https://github.com/divesh-77/budget-app/commits/integration/final-dashboard) | Integration tip |

## Verification and release notes

- 53 Node tests passed. Expo Agent CLI lint and typecheck passed. The project is primarily JavaScript. The TypeScript check covers the configured inputs, including generated route declarations.
- Expo SDK 58 reports Expo Go compatibility. Production exports generated iOS and Android Hermes bundles and static web routes. The line chart uses the SDK-compatible react-native-svg package included with Expo Go.
- A 390 × 844 Chromium check exercised chart periods, account creation, account details, transfers, Settings, profile navigation and named theme creation and duplication. A test wallet opened at LKR 350, sent LKR 120 to FriMi and paid LKR 2. Its balance became LKR 228 and its expense chart showed only the LKR 2 fee.
- Before release, test on iOS and Android with a safe-area inset and a small screen. Verify both sheet backdrops, full-screen edges, back gestures, chart scrubbing, keyboard avoidance, haptics, Reduce Motion, camera access, photo persistence, Undo timing and foreground refresh after going offline. No native device or simulator was available.
- Standalone signing, application identifiers and EAS project linking remain with the owner. No IPA or APK was built.

See the [development report](FINAL_REPORT.md) for data and testing limitations.
