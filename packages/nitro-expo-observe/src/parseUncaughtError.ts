export interface ErrorDescription {
  type?: string
  message: string
  stacktrace?: string
}

const typedMessage = /^([A-Za-z_$][\w$.]*(?:Error|Exception)): ([\s\S]*)$/

export function parseUncaughtError(description: string): ErrorDescription {
  const stackStart = description.search(/\n\s+at /)
  if (stackStart === -1) return splitType(description)

  const separator = description.lastIndexOf('\n\n', stackStart)
  const hasSeparator = separator !== -1
  const message = hasSeparator ? description.slice(0, separator) : description.slice(0, stackStart)
  const stacktrace = hasSeparator ? description.slice(separator + 2) : description
  const { type } = splitType(stacktrace.slice(0, stacktrace.search(/\n\s+at /)))
  return { type, message: splitType(message).message, stacktrace }
}

function splitType(text: string): ErrorDescription {
  const match = typedMessage.exec(text)
  return match ? { type: match[1], message: match[2] } : { message: text }
}
