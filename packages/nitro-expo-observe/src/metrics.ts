import { withGlobalAttributes } from './attributes'
import { writeRecord } from './journal'
import { encodeAttributes, nanoseconds } from './otlp'
import type { MetricAttributes, ObserveMetricName } from './types'

export function recordMetric(
  name: ObserveMetricName,
  seconds: number,
  { routeName, params }: MetricAttributes = {},
  time = Date.now(),
): void {
  const customParams = withGlobalAttributes(params)
  const attributes = encodeAttributes({
    'expo.route_name': routeName,
    'expo.custom_params': Object.keys(customParams).length > 0 ? JSON.stringify(customParams) : undefined,
  })
  writeRecord('metrics', name, { timeUnixNano: nanoseconds(time), asDouble: seconds, attributes })
}
