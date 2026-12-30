import { warn } from './warn'

const maxNameLength = 256

export function validName(name: string, source: string): string | undefined {
  const trimmed = name.trim()
  if (!trimmed) {
    warn(`\`${source}\` needs a name.`)
  } else if (trimmed.startsWith('expo.')) {
    warn(`\`${source}\` dropped "${trimmed}": the \`expo.\` prefix is reserved.`)
  } else if (trimmed.length > maxNameLength) {
    warn(`\`${source}\` dropped a name longer than ${maxNameLength} characters.`)
  } else {
    return trimmed
  }
}
