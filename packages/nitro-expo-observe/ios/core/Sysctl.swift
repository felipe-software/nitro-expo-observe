internal import Foundation

enum Sysctl {
  static var bootTime: Date? {
    return read([CTL_KERN, KERN_BOOTTIME], initial: timeval()).map(date)
  }

  static var processStartTime: Date? {
    return read([CTL_KERN, KERN_PROC, KERN_PROC_PID, getpid()], initial: kinfo_proc())
      .map { date($0.kp_proc.p_un.__p_starttime) }
  }

  private static func read<Value>(_ name: [Int32], initial: Value) -> Value? {
    var name = name
    var value = initial
    var size = MemoryLayout<Value>.stride
    return sysctl(&name, UInt32(name.count), &value, &size, nil, 0) == 0 ? value : nil
  }

  private static func date(_ time: timeval) -> Date {
    return Date(timeIntervalSince1970: TimeInterval(time.tv_sec) + TimeInterval(time.tv_usec) / 1_000_000)
  }
}
