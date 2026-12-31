import { useImperativeHandle, useRef, type ComponentProps, type ComponentRef, type Ref } from 'react'
import { NavigationContainer } from 'nitro-ui-navigation'
import { ObserveNavigationProvider, type ObserveNavigationProviderProps } from './ObserveNavigationProvider'

type Container = ComponentRef<typeof NavigationContainer>

export type ObserveNavigationContainerProps = Omit<ComponentProps<typeof NavigationContainer>, 'ref'> & {
  ref?: Ref<Container>
}

/** A `NavigationContainer` that records how long each screen takes to render and to become interactive. */
export function ObserveNavigationContainer({ ref, ...props }: ObserveNavigationContainerProps) {
  const containerRef = useRef<Container>(null)
  useImperativeHandle(ref, () => containerRef.current as Container, [])
  return (
    <ObserveNavigationProvider navigationRef={containerRef as ObserveNavigationProviderProps['navigationRef']}>
      <NavigationContainer {...props} ref={containerRef} />
    </ObserveNavigationProvider>
  )
}
