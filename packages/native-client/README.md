# Actual for iOS and Android, with native screens

A React Native (Expo) app that runs Actual's own engine, `loot-core`, on the
phone. Budgets are ordinary Actual budgets: they are stored on the device, work
without a connection, and sync with any Actual server.

This is not the app in `packages/mobile-client`, which shows the web app in a
web view. Both can be installed next to each other.

## What it can do

- Connect to a server with a password or OpenID, or go without one
- Open, download, create and upload budgets, including end-to-end encrypted ones
- Envelope and tracking budgets, with moving money between categories, covering
  overspending and holding money for the next month
- Accounts, transactions, transfers and splits, with your rules filling in
  categories
- Adding, renaming, hiding and deleting categories, and merging payees
- Reconciling, and getting transactions for accounts linked to a bank
- Schedules: what is due, adding it, skipping it, and changing schedules
- Reports of net worth, income and spending, and spending by category
- Offline use, with changes syncing once the server can be reached

Not included yet: editing rules, linking accounts to a bank, importing files,
budget templates, custom reports, and languages other than English.

## Running it

From the root of the repository, after `yarn install`:

```bash
yarn start:native-ios      # needs a Mac with Xcode and CocoaPods
yarn start:native-android  # needs the Android SDK and JDK 17
```

Both build the engine, generate the `ios` or `android` folder (which is not
committed) and start the app. Expo Go does not work, because the app contains
native code of its own. After a change in `loot-core`, run
`yarn workspace native-client build:engine`.

The simulator reaches a server on your computer at `http://localhost:5006`, the
Android emulator at `http://10.0.2.2:5006`.

## How it fits together

| Part                         | What it does                                                                        |
| ---------------------------- | ----------------------------------------------------------------------------------- |
| `loot-core` `main.native.ts` | The engine in one file, built by `yarn workspace @actual-app/core build:native`     |
| `packages/native-sqlite`     | SQLite in C++, because the engine needs SQL functions written in JavaScript         |
| `src/engine/device-host.ts`  | Files, keychain and network for the engine                                          |
| `src/session`                | Server, sign-in, open budget and sync state                                         |
| `src/data`                   | Queries, and `useEngineData`, which loads again when a sync or edit changes a table |
| `src/navigation`             | Bars and tabs; files ending in `.ios` use the system's own                          |
| `src/app`                    | The screens; the folders are the routes                                             |

On iOS the tab bar and navigation bars are the system's own, which are Liquid
Glass from iOS 26 on. Don't give them a background: that replaces the glass. On
Android `GlassScreen` and `GlassTabBar` draw frosted glass, from Android 12 on.

## Tests

`yarn workspace native-client test` runs the engine as it is built for phones,
on Node, against a real sync server: signing in, offline edits on two devices,
encryption and everything the forms save.
