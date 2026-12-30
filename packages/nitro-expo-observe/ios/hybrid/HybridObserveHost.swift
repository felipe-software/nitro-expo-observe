internal import Foundation
internal import Network
internal import NitroExpoObserveCore
internal import NitroModules

final class HybridObserveHost: HybridObserveHostSpec {
  let clientId = Settings.clientId
  let sessionId = ObserveApp.sessionId
  let isFirstRuntime = MainActor.assumeIsolated { ObserveApp.claimFirstRuntime() }
  let resource = MainActor.assumeIsolated { DeviceInfo.resource() }

  var isDebugBuild: Bool {
    #if DEBUG
    return true
    #else
    return false
    #endif
  }

  var collectionState: CollectionState { Self.collectionState(Consent.state) }

  var deviceConditions: DeviceConditions {
    let network = NetworkConditions.shared
    let (thermalState, battery) = MainActor.assumeIsolated { (DeviceInfo.thermalState, DeviceInfo.battery()) }
    return DeviceConditions(
      lowPowerMode: ProcessInfo.processInfo.isLowPowerModeEnabled,
      thermalState: thermalState,
      batteryLevel: battery?.level,
      batteryCharging: battery?.isCharging,
      networkConnected: network.path.status == .satisfied,
      networkType: network.type,
      networkIsExpensive: network.path.isExpensive,
      networkIsConstrained: network.path.isConstrained,
      dataSaverEnabled: nil
    )
  }

  func getLaunch() throws -> Launch? {
    return MainActor.assumeIsolated {
      let monitor = LaunchMonitor.shared
      guard let secondsSinceLaunch = monitor.secondsSinceLaunch else { return nil }
      let type: LaunchType =
        switch monitor.kind {
        case .cold: .cold
        case .warm: .warm
        case .unmeasured: .unmeasured
        }
      return Launch(type: type, duration: monitor.duration, secondsSinceLaunch: secondsSinceLaunch)
    }
  }

  func setConsent(granted: Bool) throws -> any Promise<CollectionState> {
    return .async { Self.collectionState(await Consent.set(isGranted: granted)) }
  }

  func setUncaughtErrorListener(listener: any Callback<String, Void>) throws {
    UncaughtErrorRelay.setListener { description in listener.callAndForget(description) }
  }

  func appendToJournal(line: String) throws {
    Storage.shared.append(line)
  }

  func takeJournal() throws -> any Promise<String> {
    MainActor.assumeIsolated { BackgroundTime.begin() }
    return .async { await Storage.shared.takeJournal() }
  }

  func sendRequests(requests: [ExportRequest]) throws -> any Promise<Void> {
    let files = requests.map { (signal: $0.signal.stringValue, body: $0.body) }
    return .async {
      defer { Task { @MainActor in BackgroundTime.end() } }
      try await Storage.shared.save(files)
      await Uploader.shared.sendAll()
    }
  }

  private static func collectionState(_ state: Consent.State) -> CollectionState {
    switch state {
    case .waiting: return .waiting
    case .collecting: return .collecting
    case .stopped: return .stopped
    }
  }
}
