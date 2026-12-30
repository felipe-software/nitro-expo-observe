internal import Foundation
internal import NitroExpoObserveCore

@_cdecl("nitroExpoObserveInstallHost")
public func nitroExpoObserveInstallHost() {
  UncaughtErrors.observe()
  if Thread.isMainThread {
    MainActor.assumeIsolated { ObserveApp.start() }
  } else {
    DispatchQueue.main.sync {
      MainActor.assumeIsolated { ObserveApp.start() }
    }
  }
}
