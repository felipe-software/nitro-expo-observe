internal import Foundation
internal import os

public actor Uploader {
  public static let shared = Uploader()

  private static let temporaryFailures: Set<Int> = [408, 429, 502, 503, 504]

  private let session = URLSession(configuration: .ephemeral)
  private var current: Task<Void, Never>?
  private var retryAt = Date.distantPast

  public func sendAll() async {
    let previous = current
    let task = Task {
      await previous?.value
      await sendSavedRequests()
    }
    current = task
    await task.value
  }

  func cancel() {
    current?.cancel()
  }

  private func sendSavedRequests() async {
    let projectURL = Settings.projectURL
    for file in await Storage.shared.savedRequests() {
      guard Consent.isCollecting, !Task.isCancelled else { return }
      if let projectURL {
        guard retryAt < Date(), await send(file, to: projectURL) else { return }
      }
      try? FileManager.default.removeItem(at: file)
    }
  }

  private func send(_ file: URL, to projectURL: URL) async -> Bool {
    var request = URLRequest(url: projectURL.appendingPathComponent("v1/\(file.pathExtension)"))
    request.httpMethod = "POST"
    request.setValue("application/json", forHTTPHeaderField: "Content-Type")
    do {
      let (_, response) = try await session.upload(for: request, fromFile: file)
      guard let response = response as? HTTPURLResponse else { return false }
      if Self.temporaryFailures.contains(response.statusCode) {
        let seconds = response.value(forHTTPHeaderField: "Retry-After").flatMap(TimeInterval.init) ?? 0
        retryAt = Date(timeIntervalSinceNow: seconds)
        return false
      }
      if !(200..<300).contains(response.statusCode) {
        logger.warning("The server rejected the events with status \(response.statusCode).")
      }
      return true
    } catch {
      logger.warning("The events will be sent later: \(error)")
      return false
    }
  }
}
