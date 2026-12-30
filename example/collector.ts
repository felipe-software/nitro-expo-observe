import { appendFile } from 'node:fs/promises'

interface KeyValue {
  key: string
  value: Record<string, unknown>
}

const outputPath = process.env.OBSERVE_OUTPUT
const port = Number(process.env.PORT ?? 4318)

function plainValue(value: any): unknown {
  if (value?.arrayValue) return (value.arrayValue.values ?? []).map(plainValue)
  if (value?.kvlistValue) return attributesOf(value.kvlistValue.values)
  return Object.values(value ?? {})[0]
}

function attributesOf(attributes: KeyValue[] = []): Record<string, unknown> {
  return Object.fromEntries(attributes.map(({ key, value }) => [key, plainValue(value)]))
}

function recordsOf(signal: string, body: any): { name: string; value?: unknown; attributes: Record<string, unknown> }[] {
  if (signal === 'metrics') {
    return body.resourceMetrics.flatMap((resource: any) =>
      resource.scopeMetrics.flatMap((scope: any) =>
        scope.metrics.flatMap((metric: any) =>
          (metric.gauge ?? metric.sum).dataPoints.map((point: any) => ({
            name: metric.name,
            value: point.asDouble ?? point.asInt,
            attributes: attributesOf(point.attributes),
          })),
        ),
      ),
    )
  }
  if (signal === 'logs') {
    return body.resourceLogs.flatMap((resource: any) =>
      resource.scopeLogs.flatMap((scope: any) =>
        scope.logRecords.map((record: any) => ({
          name: record.eventName ?? 'log',
          value: plainValue(record.body),
          attributes: attributesOf(record.attributes),
        })),
      ),
    )
  }
  return body.resourceSpans.flatMap((resource: any) =>
    resource.scopeSpans.flatMap((scope: any) =>
      scope.spans.map((span: any) => ({
        name: span.name,
        value: `${(Number(span.endTimeUnixNano) - Number(span.startTimeUnixNano)) / 1e6} ms`,
        attributes: { ...attributesOf(span.attributes), parent: span.parentSpanId, status: span.status?.code },
      })),
    ),
  )
}

Bun.serve({
  port,
  async fetch(request) {
    const signal = new URL(request.url).pathname.split('/').at(-1) ?? ''
    if (!['metrics', 'logs', 'traces'].includes(signal)) return new Response('Not found', { status: 404 })
    const body = await request.json()
    if (outputPath) await appendFile(outputPath, `${JSON.stringify({ signal, body })}\n`)
    for (const { name, value, attributes } of recordsOf(signal, body)) {
      console.log(`${signal.padEnd(8)}${name}  ${value ?? ''}\n        ${JSON.stringify(attributes)}`)
    }
    return Response.json({})
  },
})
console.log(`Collecting OTLP on http://localhost:${port}`)
