import { useColorScheme } from 'nitro-ui-renderer'

const lightColors = { background: '#f2f2f7', card: '#ffffff', text: '#111111', secondaryText: '#5f6368', accent: '#0a66d6' }
const darkColors = { background: '#000000', card: '#1c1c1e', text: '#f5f5f5', secondaryText: '#a0a4ab', accent: '#6cb1ff' }

export function useColors() {
  return useColorScheme() === 'dark' ? darkColors : lightColors
}
