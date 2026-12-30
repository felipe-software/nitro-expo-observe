internal import Foundation
internal import UIKit

@MainActor
public enum DeviceInfo {
  public static func resource() -> [String: String] {
    let info = Bundle.main.infoDictionary ?? [:]
    let attributes: [String: String?] = [
      "service.name": Bundle.main.bundleIdentifier,
      "service.version": info["CFBundleShortVersionString"] as? String,
      "os.type": "darwin",
      "os.name": UIDevice.current.systemName,
      "os.version": UIDevice.current.systemVersion,
      "device.model.name": modelName,
      "device.model.identifier": modelIdentifier,
      "browser.language": Locale.preferredLanguages.first,
      "telemetry.sdk.language": "swift",
      "expo.app.name": info["CFBundleDisplayName"] as? String ?? info["CFBundleName"] as? String,
      "expo.app.build_number": info["CFBundleVersion"] as? String,
      "expo.eas_build.id": Settings.easBuildId,
    ]
    return attributes.compactMapValues { $0 }
  }

  public static var thermalState: String {
    switch ProcessInfo.processInfo.thermalState {
    case .nominal: return "nominal"
    case .fair: return "fair"
    case .serious: return "serious"
    case .critical: return "critical"
    @unknown default: return "unknown"
    }
  }

  public static func battery() -> (level: Double, isCharging: Bool)? {
    let device = UIDevice.current
    let wasMonitoring = device.isBatteryMonitoringEnabled
    device.isBatteryMonitoringEnabled = true
    defer { device.isBatteryMonitoringEnabled = wasMonitoring }
    guard device.batteryLevel >= 0 else { return nil }
    return (Double(device.batteryLevel), device.batteryState == .charging || device.batteryState == .full)
  }

  private static var modelName: String {
    #if targetEnvironment(simulator)
    return "\(UIDevice.current.model) (Simulator)"
    #else
    return UIDevice.current.model
    #endif
  }

  private static var modelIdentifier: String? {
    #if targetEnvironment(simulator)
    return ProcessInfo.processInfo.environment["SIMULATOR_MODEL_IDENTIFIER"]
    #else
    var system = utsname()
    uname(&system)
    return withUnsafeBytes(of: &system.machine) { String(decoding: $0.prefix { $0 != 0 }, as: UTF8.self) }
    #endif
  }
}
