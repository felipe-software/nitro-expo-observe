import { useMemo } from 'react'
import { TapGestureRecognizer, Text, View } from 'nitro-ui-renderer'
import { useColors } from './colors'

interface ActionRowProps {
  title: string
  onPress: () => void
}

export function ActionRow({ title, onPress }: ActionRowProps) {
  const colors = useColors()
  const gestureRecognizers = useMemo(() => {
    const tap = new TapGestureRecognizer()
    tap.onTap = onPress
    return [tap]
  }, [onPress])
  return (
    <View
      layout={{ paddingVertical: 14, paddingHorizontal: 16, marginBottom: 8 }}
      style={{ background: colors.card, cornerRadius: 12 }}
      gestureRecognizers={gestureRecognizers}
    >
      <Text color={colors.accent} fontWeight="medium" numberOfLines={1} iosRenderer="core-text">
        {title}
      </Text>
    </View>
  )
}
