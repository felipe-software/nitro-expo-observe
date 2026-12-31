import { encodeAttributes, encodeValue, type OtlpAttribute } from './otlp'
import type { ObserveAttributes } from './types'
import { warn } from './warn'

const maxAttributes = 128
const reservedKey = /^(expo\..+|session\.id|event\.name)$/

interface SanitizedAttributes {
  values: ObserveAttributes
  droppedCount: number
}

let globalAttributes: ObserveAttributes = {}

export function setGlobalAttributes(attributes?: ObserveAttributes | null): void {
  globalAttributes = sanitizeAttributes(attributes, 'setGlobalAttributes').values
}

export function sanitizeAttributes(
  attributes: ObserveAttributes | null | undefined,
  source: string,
  extraReservedKeys: string[] = [],
): SanitizedAttributes {
  const values: ObserveAttributes = {}
  const droppedKeys: string[] = []
  for (const [key, value] of Object.entries(attributes ?? {})) {
    const name = key.trim()
    const isReserved = reservedKey.test(name) || extraReservedKeys.includes(name)
    if (!name || isReserved || encodeValue(value) === undefined) {
      droppedKeys.push(key)
    } else {
      values[name] = value
    }
  }
  if (droppedKeys.length > 0) {
    warn(`\`${source}\` dropped attributes with a reserved key or an unsupported value: ${droppedKeys.join(', ')}.`)
  }
  return { values, droppedCount: droppedKeys.length }
}

export function mergeAttributes(
  sdkAttributes: object,
  attributes: Record<string, unknown>,
): { attributes: OtlpAttribute[]; overflow: number } {
  const byKey = (first: OtlpAttribute, second: OtlpAttribute) => (first.key < second.key ? -1 : 1)
  const merged = [...encodeAttributes(sdkAttributes).sort(byKey), ...encodeAttributes(attributes).sort(byKey)]
  return { attributes: merged.slice(0, maxAttributes), overflow: Math.max(0, merged.length - maxAttributes) }
}

export function withGlobalAttributes(attributes?: Record<string, unknown>): Record<string, unknown> {
  return { ...globalAttributes, ...attributes }
}
