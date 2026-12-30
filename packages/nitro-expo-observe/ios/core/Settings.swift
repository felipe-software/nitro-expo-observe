public import Foundation

public enum Settings {
  private static let defaultEndpoint = "https://o.expo.dev"

  public static let clientId: String = {
    let key = "expo.eas-client-id"
    if let saved = UserDefaults.standard.string(forKey: key) { return saved }
    let created = UUID().uuidString
    UserDefaults.standard.set(created, forKey: key)
    return created
  }()

  static var isGrantedByDefault: Bool { value("consent") != "not-granted" }

  static var projectURL: URL? {
    guard let projectId = value("projectId") else { return nil }
    return URL(string: value("endpointUrl") ?? defaultEndpoint)?.appendingPathComponent(projectId)
  }

  static var easBuildId: String? { value("easBuildId") }

  private static func value(_ key: String) -> String? {
    let settings = Bundle.main.object(forInfoDictionaryKey: "ExpoObserve") as? [String: Any]
    guard let value = settings?[key] as? String, !value.isEmpty else { return nil }
    return value
  }
}
