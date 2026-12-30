internal import Foundation
internal import os

public enum Consent {
  public enum State: Sendable {
    case waiting, collecting, stopped
  }

  private static let key = "nitro-expo-observe.consent"
  private static let storedState = OSAllocatedUnfairLock(initialState: initialState())

  public static var state: State { storedState.withLock { $0 } }

  static var isCollecting: Bool { state == .collecting }

  public static func set(isGranted: Bool) async -> State {
    UserDefaults.standard.set(isGranted, forKey: key)
    let newState = storedState.withLock { state in
      if isGranted, state == .waiting { state = .collecting }
      if !isGranted, state == .collecting { state = .stopped }
      return state
    }
    if !isGranted {
      await Uploader.shared.cancel()
      await Storage.shared.erase()
    }
    return newState
  }

  private static func initialState() -> State {
    let isGranted = UserDefaults.standard.object(forKey: key) as? Bool ?? Settings.isGrantedByDefault
    return isGranted ? .collecting : .waiting
  }
}
