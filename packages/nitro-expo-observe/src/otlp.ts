export type OtlpValue =
  | { stringValue: string }
  | { boolValue: boolean }
  | { intValue: number }
  | { doubleValue: number }
  | { arrayValue: { values: OtlpValue[] } }
  | { kvlistValue: { values: OtlpAttribute[] } }

export interface OtlpAttribute {
  key: string
  value: OtlpValue
}

const maxDepth = 8

export function encodeValue(value: unknown, depth = 0): OtlpValue | undefined {
  if (depth > maxDepth) return undefined
  if (typeof value === 'string') return { stringValue: value }
  if (typeof value === 'boolean') return { boolValue: value }
  if (typeof value === 'number') return encodeNumber(value)
  if (Array.isArray(value)) {
    const values = value.map((item) => encodeValue(item, depth + 1)).filter((item) => item !== undefined)
    return { arrayValue: { values } }
  }
  if (typeof value === 'object' && value !== null) return { kvlistValue: { values: encodeAttributes(value, depth + 1) } }
  return undefined
}

export function encodeAttributes(attributes: object, depth = 0): OtlpAttribute[] {
  return Object.entries(attributes).flatMap(([key, value]) => {
    const encoded = encodeValue(value, depth)
    return encoded ? [{ key, value: encoded }] : []
  })
}

export function nanoseconds(milliseconds: number): number {
  return Math.round(milliseconds) * 1_000_000
}

function encodeNumber(value: number): OtlpValue | undefined {
  if (!Number.isFinite(value)) return undefined
  return Number.isSafeInteger(value) ? { intValue: value } : { doubleValue: value }
}
