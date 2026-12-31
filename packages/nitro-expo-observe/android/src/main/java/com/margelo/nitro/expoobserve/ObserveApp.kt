package com.margelo.nitro.expoobserve

import android.app.Application
import android.content.Context
import java.util.UUID

internal object ObserveApp {
  const val TAG = "NitroExpoObserve"

  lateinit var context: Context
    private set

  val sessionId = UUID.randomUUID().toString()

  private var hasRuntime = false

  fun start(context: Context) {
    this.context = context.applicationContext
    LaunchMonitor.start(this.context as Application)
    CrashRecorder.start()
  }

  fun claimFirstRuntime(): Boolean {
    val isFirst = !hasRuntime
    hasRuntime = true
    return isFirst
  }
}
