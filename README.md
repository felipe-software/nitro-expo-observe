# nitro-expo-observe

[Expo Observe](https://docs.expo.dev/eas/observe/introduction/) for [NitroUI](https://nitro-ui.com) apps.

- [Package documentation](packages/nitro-expo-observe/README.md): install, configure, differences from `expo-observe`
- [Example app](example): one button for each feature, and a local collector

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
