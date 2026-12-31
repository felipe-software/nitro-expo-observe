import { useCallback, useState } from 'react'
import { Observe, ObserveInteractiveMarker } from 'nitro-expo-observe'
import { useNavigation } from 'nitro-ui-navigation'
import { ScrollView, ScrollViewContent, Text } from 'nitro-ui-renderer'
import { ActionRow } from './ActionRow'
import { RenderErrorRow } from './RenderErrorRow'
import {
  fetchRequests,
  grantConsent,
  logEvent,
  recordSpans,
  reportCaughtError,
  revokeConsent,
  sendFeedback,
  throwInTimer,
} from './actions'
import { useColors } from './colors'

export function HomeScreen() {
  const colors = useColors()
  const navigation = useNavigation<any>()
  const [status, setStatus] = useState('Events go out in the background, or now with "Send now".')
  const openDetails = useCallback(() => navigation.navigate('Details', { id: 7, token: 'secret' }), [navigation])
  const send = useCallback(() => {
    setStatus('Sending…')
    Observe.dispatchEvents().then(
      () => setStatus('Sent.'),
      (error) => setStatus(String(error)),
    )
  }, [])
  return (
    <ScrollView layout={{ flex: 1 }} style={{ background: colors.background }}>
      <ScrollViewContent layout={{ padding: 16 }}>
        <Text fontSize={13} color={colors.secondaryText} layout={{ marginBottom: 12 }} iosRenderer="label">
          {`Client ${Observe.clientId}`}
        </Text>
        <ActionRow title="Open details" onPress={openDetails} />
        <ActionRow title="Log an event" onPress={logEvent} />
        <ActionRow title="Report a caught error" onPress={reportCaughtError} />
        <ActionRow title="Throw in a timer" onPress={throwInTimer} />
        <RenderErrorRow />
        <ActionRow title="Record spans" onPress={recordSpans} />
        <ActionRow title="Fetch two URLs" onPress={fetchRequests} />
        <ActionRow title="Send feedback" onPress={sendFeedback} />
        <ActionRow title="Revoke consent" onPress={revokeConsent} />
        <ActionRow title="Grant consent" onPress={grantConsent} />
        <ActionRow title="Send now" onPress={send} />
        <Text fontSize={13} color={colors.secondaryText} layout={{ marginHorizontal: 16, marginBottom: 12 }} iosRenderer="label">
          {status}
        </Text>
        <ObserveInteractiveMarker params={{ source: 'home' }} />
      </ScrollViewContent>
    </ScrollView>
  )
}
