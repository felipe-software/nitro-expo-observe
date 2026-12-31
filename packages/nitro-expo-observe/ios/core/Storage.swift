public import Foundation
internal import os

public final class Storage: Sendable {
  public static let shared = Storage()

  private static let maxJournalBytes = 5 * 1024 * 1024
  private static let maxSavedRequests = 100

  private let queue = DispatchQueue(label: "nitro-expo-observe.storage", qos: .utility)
  private let directory = URL.applicationSupportDirectory.appendingPathComponent("nitro-expo-observe")

  private var outbox: URL { directory.appendingPathComponent("outbox") }
  private var journal: URL { directory.appendingPathComponent("journal.jsonl") }
  private var takenJournal: URL { directory.appendingPathComponent("journal-taken.jsonl") }

  public func append(_ line: String) {
    queue.async { [self] in
      guard Consent.isCollecting else { return }
      do {
        try createDirectory(directory)
        try append(Data("\(line)\n".utf8), to: journal)
      } catch {
        logger.warning("A record was not saved: \(error)")
      }
    }
  }

  public func takeJournal() async -> String {
    return await run { [self] in
      if let previous = try? Data(contentsOf: takenJournal) {
        let current = (try? Data(contentsOf: journal)) ?? Data()
        try? (previous + current).write(to: takenJournal, options: .atomic)
        try? FileManager.default.removeItem(at: journal)
      } else {
        try? FileManager.default.moveItem(at: journal, to: takenJournal)
      }
      return (try? String(contentsOf: takenJournal, encoding: .utf8)) ?? ""
    }
  }

  public func save(_ requests: [(signal: String, body: String)]) async throws {
    try await run { [self] in Result { try write(requests) } }.get()
  }

  func savedRequests() async -> [URL] {
    return await run { [self] in savedFiles() }
  }

  func erase() async {
    await run { [self] in try? FileManager.default.removeItem(at: directory) }
  }

  private func write(_ requests: [(signal: String, body: String)]) throws {
    guard Consent.isCollecting else { return }
    try createDirectory(outbox)
    let time = Int(Date().timeIntervalSince1970 * 1000)
    for (index, request) in requests.enumerated() {
      let name = String(format: "%ld-%04ld.%@", time, index, request.signal)
      try Data(request.body.utf8).write(to: outbox.appendingPathComponent(name))
    }
    try? FileManager.default.removeItem(at: takenJournal)
    for file in savedFiles().dropLast(Self.maxSavedRequests) { try? FileManager.default.removeItem(at: file) }
  }

  private func savedFiles() -> [URL] {
    let files = try? FileManager.default.contentsOfDirectory(at: outbox, includingPropertiesForKeys: nil)
    return (files ?? []).sorted { $0.lastPathComponent < $1.lastPathComponent }
  }

  private func append(_ data: Data, to file: URL) throws {
    guard let handle = try? FileHandle(forWritingTo: file) else { return try data.write(to: file) }
    defer { try? handle.close() }
    guard try handle.seekToEnd() < Self.maxJournalBytes else { return }
    try handle.write(contentsOf: data)
  }

  private func createDirectory(_ url: URL) throws {
    guard !FileManager.default.fileExists(atPath: url.path) else { return }
    try FileManager.default.createDirectory(at: url, withIntermediateDirectories: true)
    var root = directory
    var values = URLResourceValues()
    values.isExcludedFromBackup = true
    try root.setResourceValues(values)
  }

  private func run<Output: Sendable>(_ work: @escaping @Sendable () -> Output) async -> Output {
    return await withCheckedContinuation { continuation in
      queue.async { continuation.resume(returning: work()) }
    }
  }
}
