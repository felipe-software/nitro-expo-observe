public import Foundation
internal import UIKit
internal import os

let logger = Logger(subsystem: "nitro-expo-observe", category: "observe")

@MainActor
public enum ObserveApp {
  nonisolated public static let sessionId = UUID().uuidString
  private static var hasStarted = false
  private static var hasRuntime = false

  public static func start() {
    guard !hasStarted else { return }
    hasStarted = true
    NetworkConditions.shared.start()
    LaunchMonitor.shared.start()
    CrashRecorder.shared.start()
    Task { await Uploader.shared.sendAll() }
  }

  public static func claimFirstRuntime() -> Bool {
    defer { hasRuntime = true }
    return !hasRuntime
  }
}
