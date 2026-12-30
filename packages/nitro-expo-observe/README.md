# nitro-expo-observe

[Expo Observe](https://docs.expo.dev/eas/observe/introduction/) for [NitroUI](https://nitro-ui.com) apps: startup and navigation timing, errors, native crashes, events, feedback, traces and network requests, sent to EAS or to any OTLP endpoint.

It has the same API and sends the same data as `expo-observe`, but contains none of its code. On both platforms it only uses what the system provides.

## Install

```sh
bun add nitro-expo-observe
```

It is made for NitroUI 0.8. Rebuild the app after you install it. There is no config plugin, so put your EAS project ID in the native projects.

`ios/<App>/Info.plist`:

```xml
<key>ExpoObserve</key>
<dict>
  <key>projectId</key>
  <string>YOUR_EAS_PROJECT_ID</string>
</dict>
```

`android/app/src/main/AndroidManifest.xml`, inside `<application>`:

```xml
<meta-data android:name="expo.modules.observe.PROJECT_ID" android:value="YOUR_EAS_PROJECT_ID" />
```

| Setting | iOS (`ExpoObserve` key) | Android (`meta-data` name) | Default |
| --- | --- | --- | --- |
| EAS project ID | `projectId` | `expo.modules.observe.PROJECT_ID` | None. Without it, nothing is sent |
| OTLP base URL | `endpointUrl` | `expo.modules.observe.ENDPOINT_URL` | `https://o.expo.dev` |
| Consent at first launch | `consent` | `expo.modules.observe.CONSENT` | `granted` |
| EAS build ID | `easBuildId` | `expo.modules.observe.EAS_BUILD_ID` | None |

The app sends to `<base URL>/<project ID>/v1/metrics`, `/v1/logs` and `/v1/traces`.

## Use

```tsx
import { Observe, ObserveRoot } from 'nitro-expo-observe'
import { ObserveNavigationContainer } from 'nitro-expo-observe/integrations/react-navigation'
import { registerApp } from 'nitro-ui-renderer'

Observe.configure({
  environment: 'production',
  networkTraces: true,
  integrations: { 'react-navigation': true },
})

function App() {
  return (
    <ObserveRoot>
      <ObserveNavigationContainer>{/* your navigators */}</ObserveNavigationContainer>
    </ObserveRoot>
  )
}

registerApp(App)
```

The API is the one in the [expo-observe reference](https://docs.expo.dev/versions/latest/sdk/observe/). Change the import from `expo-observe` to `nitro-expo-observe`.

```ts
Observe.logEvent('cart.checkout_started', { attributes: { items: 3 } })
Observe.reportError(error, { attributes: { 'api.operation': 'syncCart' } })
Observe.reportFeedback({ id: 'checkout', message: 'The pay button is hard to find.' })
await Observe.withSpan('checkout', async (span) => { /* ... */ })
await Observe.setConsent('not-granted')
```

Mount `<ObserveInteractiveMarker />` or call `useObserve().markInteractive()` when a screen is ready to use. As in Expo Observe, a debug build sends nothing unless you set `dispatchInDebug: true`.

The navigation integration needs `nitro-ui-navigation`. With your own navigation container, use `ObserveNavigationProvider` and give the same React ref to both.

## What it collects

| | iOS | Android |
| --- | --- | --- |
| Launch, bundle load, first render, time to interactive | Yes | Yes. Before Android 15, every launch counts as warm, as in Expo Observe |
| Navigation: cold and warm time to render, time to interactive | Yes | Yes |
| Uncaught, reported and render errors | Yes | Yes |
| Native crashes | Yes, through MetricKit | Uncaught Java and Kotlin exceptions. Crashes in C and C++ need Android 11 and have no stack |
| Events, feedback, spans, global attributes, consent | Yes | Yes |
| Requests made with `fetch` | Yes | Yes |

## Differences from expo-observe

- **No `AppMetrics`,** so no reading of stored sessions in the app and no `useNetworkRequestObserver`. Expo has deprecated that API.
- **Network spans come from `fetch` only.** They end when the response headers arrive and have no protocol version, sizes, cache information or redirects. Requests from images and native code are not recorded.
- **iOS crash stacks are not symbolicated on the device.** Each frame has the binary name and offset, and the event has the binary UUIDs to find the dSYM.
- **No `expo.navigation.tbt`.** NitroUI has no long-task observer.
- **React Navigation API only.** The Expo Router and Reanimated integrations are not included.
- **No update metadata.** `nitro-ota` is not connected.
- **No check of the privacy manifest.** If you use `reportFeedback` on iOS, declare `NSPrivacyCollectedDataTypeOtherUserContent` in the app's manifest.
- **Launch time on iOS includes running the bundle,** because NitroUI runs it before the app finishes launching.
- **`expo.react_native.version` is `0.0.0`.** The protocol requires the field, and NitroUI has no React Native.
- **Release JavaScript stack traces are not symbolicated.** They contain Hermes bytecode offsets.

### Errors thrown in a gesture callback on iOS

In NitroUI 0.8.0, an error thrown in `onTap`, or in a pan or long-press callback, crashes the iOS app before any JavaScript can handle it. The cause is in `nitro-ui-renderer`: `@objc func handleTap(_:) throws` is used as a UIKit action, so Swift writes the error to an invalid address. Catch errors inside gesture callbacks until NitroUI fixes this. Errors in timers, effects and rendering are reported as usual.
