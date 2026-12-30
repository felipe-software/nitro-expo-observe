package com.margelo.nitro.expoobserve

import com.margelo.nitro.core.UncaughtErrorReporter

internal object UncaughtErrors {
  private val previousObserver = UncaughtErrorReporter.observer

  @Volatile private var listener: ((description: String) -> Unit)? = null

  fun forwardTo(newListener: (description: String) -> Unit) {
    listener = newListener
    UncaughtErrorReporter.observer = { source, description ->
      previousObserver?.invoke(source, description)
      listener?.invoke(description)
    }
  }
}
