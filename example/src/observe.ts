import { Observe } from 'nitro-expo-observe'

Observe.configure({
  environment: 'example',
  dispatchInDebug: true,
  networkTraces: true,
  integrations: { 'react-navigation': { filteredParams: ['token'] } },
})
Observe.setGlobalAttributes({ 'app.theme': 'system' })
