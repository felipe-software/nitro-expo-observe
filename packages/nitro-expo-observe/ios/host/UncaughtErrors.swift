internal import NitroExpoObserveCore
internal import NitroUIErrors
internal import NitroUIRuntime

enum UncaughtErrors {
  static func observe() {
    nitroui.UncaughtErrorReporter.setObserver { sourcePointer, descriptionPointer in
      let source = sourcePointer.map { String(cString: $0) } ?? "Runtime"
      let description = descriptionPointer.map { String(cString: $0) } ?? "Unknown error"
      UncaughtErrorRelay.report(description)
      Task { @MainActor in
        NitroUIAppDelegate.otaBundleProvider?.reportUncaughtError(source: source, message: description)
      }
    }
  }
}
