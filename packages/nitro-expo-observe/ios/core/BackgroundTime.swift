internal import UIKit

@MainActor
public enum BackgroundTime {
  private static var task = UIBackgroundTaskIdentifier.invalid

  public static func begin() {
    guard task == .invalid else { return }
    task = UIApplication.shared.beginBackgroundTask(withName: "nitro-expo-observe") {
      MainActor.assumeIsolated { end() }
    }
  }

  public static func end() {
    guard task != .invalid else { return }
    UIApplication.shared.endBackgroundTask(task)
    task = .invalid
  }
}
