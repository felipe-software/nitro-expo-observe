import { useEffect } from 'react'
import { useObserve } from 'nitro-expo-observe'
import { Text, View, useSafeAreaInsets } from 'nitro-ui-renderer'
import { useColors } from './colors'

export function DetailsScreen() {
  const colors = useColors()
  const insets = useSafeAreaInsets()
  const { markInteractive } = useObserve()
  useEffect(() => {
    const timer = setTimeout(() => markInteractive({ params: { loaded: true } }), 150)
    return () => clearTimeout(timer)
  }, [markInteractive])
  return (
    <View layout={{ flex: 1, padding: 24, paddingTop: insets.top + 24 }} style={{ background: colors.background }}>
      <Text color={colors.text} iosRenderer="label">
        This screen reports its own time to render and time to interactive.
      </Text>
    </View>
  )
}
