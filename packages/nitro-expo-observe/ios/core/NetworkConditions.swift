public import Network

public final class NetworkConditions: Sendable {
  public static let shared = NetworkConditions()

  private let monitor = NWPathMonitor()

  public var path: NWPath { monitor.currentPath }

  public var type: String {
    let path = monitor.currentPath
    if path.status != .satisfied { return "none" }
    if path.usesInterfaceType(.wifi) { return "wifi" }
    if path.usesInterfaceType(.cellular) { return "cellular" }
    if path.usesInterfaceType(.wiredEthernet) { return "ethernet" }
    return "other"
  }

  func start() {
    monitor.start(queue: .global(qos: .utility))
  }
}
