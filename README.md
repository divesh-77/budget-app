# Budget App

A local-first personal finance app built with React Native, Expo, and Expo Router. It supports budgets, transaction history, categories, merchants, recurring bills, subscriptions, BNPL plans, and configurable currency preferences, with LKR as the default.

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
node --test tests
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
