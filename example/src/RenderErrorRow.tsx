import { useCallback, useState } from 'react'
import { ObserveErrorBoundary } from 'nitro-expo-observe'
import { ActionRow } from './ActionRow'
import { BrokenView } from './BrokenView'

export function RenderErrorRow() {
  const [isBroken, setBroken] = useState(false)
  const breakRender = useCallback(() => setBroken(true), [])
  return (
    <ObserveErrorBoundary
      fallback={({ resetError }) => (
        <ActionRow
          title="Render error caught. Tap to reset"
          onPress={() => {
            setBroken(false)
            resetError()
          }}
        />
      )}
    >
      {isBroken ? <BrokenView /> : <ActionRow title="Throw while rendering" onPress={breakRender} />}
    </ObserveErrorBoundary>
  )
}
