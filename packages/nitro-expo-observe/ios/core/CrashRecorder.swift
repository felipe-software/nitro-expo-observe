internal import Foundation
internal import MetricKit

final class CrashRecorder: NSObject, MXMetricManagerSubscriber {
  @MainActor static let shared = CrashRecorder()

  private static let lastSessionKey = "nitro-expo-observe.lastSession"
  private let crashedSession = UserDefaults.standard.string(forKey: lastSessionKey)

  @MainActor
  func start() {
    UserDefaults.standard.set(ObserveApp.sessionId, forKey: Self.lastSessionKey)
    MXMetricManager.shared.add(self)
  }

  func didReceive(_ payloads: [MXDiagnosticPayload]) {
    for payload in payloads {
      for crash in payload.crashDiagnostics ?? [] { record(crash, at: payload.timeStampEnd) }
    }
  }

  private func record(_ crash: MXCrashDiagnostic, at time: Date) {
    let signal = crash.signal.map { Self.name(of: $0.intValue, in: Self.signalNames, prefix: "SIG") }
    let exception = crash.exceptionType.map { Self.name(of: $0.intValue, in: Self.exceptionNames, prefix: "EXC_") }
    let stack = CrashStack(json: crash.callStackTree.jsonRepresentation())
    var type = exception ?? signal ?? "NativeCrash"
    var messages = [crash.terminationReason]
    var details: [String: Any?] = [
      "exception_type": exception,
      "exception_type_code": crash.exceptionType,
      "exception_code": crash.exceptionCode,
      "signal": signal,
      "signal_number": crash.signal,
      "termination_reason": crash.terminationReason,
      "virtual_memory_region": crash.virtualMemoryRegionInfo,
      "thread_count": stack.threadCount,
      "thread_attributed": stack.isThreadAttributed,
      "rendered_frame_count": stack.frames.count,
      "total_frame_count": stack.totalFrameCount,
      "binary_uuids": stack.binaryUUIDs,
    ]
    if #available(iOS 17.0, *), let reason = crash.exceptionReason {
      type = reason.exceptionName
      messages.append(reason.composedMessage)
      details["objc_exception_type"] = reason.exceptionType
      details["objc_exception_message"] = reason.composedMessage
    }
    let message = messages.compactMap { $0 }.filter { !$0.isEmpty }.joined(separator: "\n")
    let line: [String: Any?] = [
      "kind": "crash",
      "session": crashedSession,
      "time": Int(time.timeIntervalSince1970 * 1000),
      "type": type,
      "message": message.isEmpty ? signal ?? type : message,
      "stacktrace": stack.text,
      "details": details.compactMapValues { $0 },
    ]
    guard let json = try? JSONSerialization.data(withJSONObject: line.compactMapValues { $0 }) else { return }
    Storage.shared.append(String(decoding: json, as: UTF8.self))
  }

  private static let signalNames = [
    4: "SIGILL", 5: "SIGTRAP", 6: "SIGABRT", 8: "SIGFPE", 9: "SIGKILL", 10: "SIGBUS", 11: "SIGSEGV",
  ]
  private static let exceptionNames = [
    1: "EXC_BAD_ACCESS", 2: "EXC_BAD_INSTRUCTION", 3: "EXC_ARITHMETIC", 4: "EXC_EMULATION", 5: "EXC_SOFTWARE",
    6: "EXC_BREAKPOINT", 10: "EXC_CRASH", 11: "EXC_RESOURCE", 12: "EXC_GUARD",
  ]

  private static func name(of code: Int, in names: [Int: String], prefix: String) -> String {
    return names[code] ?? "\(prefix)\(code)"
  }
}
