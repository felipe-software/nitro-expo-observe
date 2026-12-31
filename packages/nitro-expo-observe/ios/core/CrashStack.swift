internal import Foundation

struct CrashStack {
  private static let maxFrames = 50

  private struct Tree: Decodable {
    let callStacks: [Thread]
  }

  private struct Thread: Decodable {
    let threadAttributed: Bool?
    let callStackRootFrames: [Frame]?
  }

  private struct Frame: Decodable {
    let binaryName: String?
    let binaryUUID: String?
    let address: UInt64?
    let offsetIntoBinaryTextSegment: UInt64?
    let subFrames: [Frame]?

    var withSubFrames: [Frame] { [self] + (subFrames ?? []).flatMap(\.withSubFrames) }

    var text: String {
      if let binaryName, let offsetIntoBinaryTextSegment { return "\(binaryName) + \(offsetIntoBinaryTextSegment)" }
      if let address { return "0x\(String(address, radix: 16))" }
      return binaryName ?? "<unknown>"
    }
  }

  let frames: [String]
  let totalFrameCount: Int
  let threadCount: Int
  let isThreadAttributed: Bool
  let binaryUUIDs: [String]

  var text: String? {
    guard !frames.isEmpty else { return nil }
    let hiddenCount = totalFrameCount - frames.count
    return (frames + (hiddenCount > 0 ? ["… +\(hiddenCount) more frames"] : [])).joined(separator: "\n")
  }

  init(json: Data) {
    let threads = (try? JSONDecoder().decode(Tree.self, from: json))?.callStacks ?? []
    let crashedThreads = threads.filter { $0.threadAttributed == true }
    let allFrames = (crashedThreads.isEmpty ? threads : crashedThreads)
      .flatMap { $0.callStackRootFrames ?? [] }
      .flatMap(\.withSubFrames)
    let shownFrames = allFrames.prefix(Self.maxFrames)
    frames = shownFrames.map(\.text)
    totalFrameCount = allFrames.count
    threadCount = threads.count
    isThreadAttributed = !crashedThreads.isEmpty
    binaryUUIDs = Set(shownFrames.compactMap { frame in
      frame.binaryName.flatMap { name in frame.binaryUUID.map { "\(name):\($0)" } }
    }).sorted()
  }
}
