<img src="assets/icon.svg" width="64" height="64" alt="">

# nitro-expo-observe

[Expo Observe](https://docs.expo.dev/eas/observe/introduction/) for [NitroUI](https://nitro-ui.com) apps, written from scratch in about 3,000 lines.

- [Package documentation](packages/nitro-expo-observe/README.md): install, configure, differences from `expo-observe`
- [Example app](example): one button for each feature, and a local collector

## How it works

| Part | Folder in `packages/nitro-expo-observe` |
| --- | --- |
| What to record, the OTLP format, sampling, spans, navigation, components | `src` |
| Launch time, crashes, consent, storage and sending on Android | `android` |
| The same on iOS | `ios/core`, with the Nitro Hybrid Object in `ios/hybrid` |

1. TypeScript builds each record in its final OTLP format and appends it to a journal file.
2. When the app goes to the background, or on `dispatchEvents()`, TypeScript takes the journal, applies sampling and writes complete HTTP bodies to an outbox folder.
3. Native code sends the outbox and deletes what the server took. The rest is tried again: on Android by a job that waits for a network connection, on iOS at the next launch or dispatch.

A native crash is written straight to the journal, so the next dispatch sends it.

### Design notes

- **`ObserveHost.nitro.ts` is the whole native API.** Both platforms implement only that.
- **`NitroExpoObserveHost` is a separate Swift target.** Importing `NitroUIRuntime` next to code that Nitrogen generated breaks the generated `Promise` extensions.
- **Uncaught errors.** NitroUI has one native error observer, which `nitro-ota` also uses. The package forwards to the observer that was there before. NitroUI keeps the process alive after an uncaught error, so these errors are reported as not fatal.
- **The wire format and names match `expo-observe` 58.1.2,** so EAS accepts the data. The version is in `src/journal.ts`.

## Develop

You need Bun, the Android SDK (`ANDROID_HOME`) and Xcode 27.

```sh
bun install
bun run codegen
bun run prepare:example
bun run collector
```

The collector prints everything the example sends to `http://localhost:4318`. For a phone on USB, run `adb reverse tcp:4318 tcp:4318`. Then start the app from `example` with `bun run ios` or `bun run android`.

`bun run typecheck` checks the types.

## License

MIT
