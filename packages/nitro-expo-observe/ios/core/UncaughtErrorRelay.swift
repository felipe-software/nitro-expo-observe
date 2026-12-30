internal import os

public enum UncaughtErrorRelay {
  public typealias Listener = @Sendable (_ description: String) -> Void

  private static let listener = OSAllocatedUnfairLock<Listener?>(initialState: nil)

  public static func setListener(_ newListener: @escaping Listener) {
    listener.withLock { $0 = newListener }
  }

  public static func report(_ description: String) {
    listener.withLock { $0 }?(description)
  }
}
