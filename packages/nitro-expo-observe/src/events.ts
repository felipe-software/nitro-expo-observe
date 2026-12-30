import { maxTextLength, writeLog } from './logs'
import { validName } from './names'
import type { LogEventOptions, ObserveFeedback } from './types'
import { attempt, warn } from './warn'

const maxDisplayNameLength = 128
const defaultScale = { min: 0, max: 10 }

export function logEvent(name: string, options?: LogEventOptions): void {
  attempt('logEvent', () => {
    const eventName = validName(name, 'logEvent')
    if (!eventName) return
    const { displayName, body, attributes, severity } = options ?? {}
    writeLog({
      name: eventName,
      severity: severity ?? 'info',
      body: body?.slice(0, maxTextLength),
      sdkAttributes: { 'expo.log.display_name': displayName?.trim().slice(0, maxDisplayNameLength) || undefined },
      attributes,
    })
  })
}

export function reportFeedback(feedback: ObserveFeedback): void {
  attempt('reportFeedback', () => {
    const problem = feedbackProblem(feedback)
    if (problem) {
      warn(`\`reportFeedback\` dropped the report: ${problem}.`)
      return
    }
    const { id, message, rating, attributes } = feedback
    const scale = feedback.scale ?? defaultScale
    const ratingAttributes = rating != null && {
      'expo.feedback.rating': rating,
      'expo.feedback.scale.min': scale.min,
      'expo.feedback.scale.max': scale.max,
    }
    writeLog({
      name: 'expo.feedback',
      severity: 'info',
      body: message?.trim() ? message.slice(0, maxTextLength) : undefined,
      sdkAttributes: { 'expo.feedback.id': id, ...ratingAttributes },
      attributes,
    })
  })
}

function feedbackProblem({ id, message, rating, scale }: ObserveFeedback): string | undefined {
  if (typeof id !== 'string' || !id.trim()) return '`id` must be a non-empty string'
  if (message != null && typeof message !== 'string') return '`message` must be a string'
  if (rating == null) {
    if (scale != null) return 'set `rating` when you set `scale`'
    return message?.trim() ? undefined : 'set `message` or `rating`'
  }
  const { min, max } = scale ?? defaultScale
  if (![rating, min, max].every(Number.isSafeInteger)) return '`rating` and `scale` must be whole numbers'
  if (min < 0 || max > 10 || min >= max) return '`scale` must be a range from 0 to 10'
  if (rating < min || rating > max) return `\`rating\` must be from ${min} to ${max}`
  return undefined
}
