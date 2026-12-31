public import Foundation
internal import UIKit

@MainActor
public final class LaunchMonitor {
  public enum Kind {
    case cold, warm, unmeasured
  }

  public static let shared = LaunchMonitor()

  public private(set) var kind = Kind.unmeasured
  public private(set) var duration: TimeInterval = 0
  private var launchedAt: TimeInterval?

  public var secondsSinceLaunch: TimeInterval? {
    return launchedAt.map { ProcessInfo.processInfo.systemUptime - $0 }
  }

  func start() {
    let hasLaunchedAlready = UIApplication.shared.applicationState == .active
    if hasLaunchedAlready {
      finishLaunch()
    } else {
      NotificationCenter.default.addObserver(
        forName: UIApplication.didFinishLaunchingNotification, object: nil, queue: .main
      ) { _ in
        MainActor.assumeIsolated { LaunchMonitor.shared.finishLaunch() }
      }
    }
  }

  private func finishLaunch() {
    launchedAt = ProcessInfo.processInfo.systemUptime
    let isWarm = isSameBootAndBuildAsLastLaunch()
    let isPrewarmed = ProcessInfo.processInfo.environment["ActivePrewarm"] == "1"
    guard !isPrewarmed, !isRunningInBackground, let processStart = Sysctl.processStartTime else { return }
    kind = isWarm ? .warm : .cold
    duration = Date().timeIntervalSince(processStart)
  }

  private var isRunningInBackground: Bool {
    return UIApplication.shared.backgroundTimeRemaining < 60 * 60
  }

  private func isSameBootAndBuildAsLastLaunch() -> Bool {
    let bootKey = "nitro-expo-observe.lastBootTime"
    let buildKey = "nitro-expo-observe.lastBuild"
    let defaults = UserDefaults.standard
    let bootTime = Sysctl.bootTime?.timeIntervalSince1970 ?? 0
    let build = Bundle.main.object(forInfoDictionaryKey: "CFBundleVersion") as? String
    defer {
      defaults.set(bootTime, forKey: bootKey)
      defaults.set(build, forKey: buildKey)
    }
    let isSameBoot = abs(defaults.double(forKey: bootKey) - bootTime) < 1
    return isSameBoot && defaults.string(forKey: buildKey) == build
  }
}
