package com.margelo.nitro.expoobserve

import android.app.ActivityManager
import android.app.ApplicationExitInfo
import android.os.Build
import androidx.annotation.RequiresApi
import org.json.JSONObject

internal object CrashRecorder {
  private const val LAST_SESSION = "lastSession"
  private const val LAST_NATIVE_CRASH = "lastNativeCrash"
  private const val MAX_FRAMES = 50
  private const val MAX_CAUSES = 5
  private val signalNames =
    mapOf(4 to "SIGILL", 5 to "SIGTRAP", 6 to "SIGABRT", 7 to "SIGBUS", 8 to "SIGFPE", 9 to "SIGKILL", 11 to "SIGSEGV")

  fun start() {
    val previousHandler = Thread.getDefaultUncaughtExceptionHandler()
    Thread.setDefaultUncaughtExceptionHandler { thread, error ->
      runCatching { recordException(error) }
      previousHandler?.uncaughtException(thread, error)
    }
    Storage.executor.execute {
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) runCatching { recordNativeCrash() }
      Settings.preferences.edit().putString(LAST_SESSION, ObserveApp.sessionId).apply()
    }
  }

  private fun recordException(error: Throwable) {
    val causes = generateSequence(error.cause) { it.cause }.take(MAX_CAUSES).map { "Caused by: $it" }
    val frames = error.stackTrace.take(MAX_FRAMES).map { it.toString() }
    val hiddenCount = error.stackTrace.size - frames.size
    val hiddenFrames = if (hiddenCount > 0) listOf("… +$hiddenCount more frames") else emptyList()
    append(
      session = ObserveApp.sessionId,
      time = System.currentTimeMillis(),
      type = error.javaClass.name,
      message = (sequenceOf(error.toString()) + causes).joinToString("\n"),
      stacktrace = (frames + hiddenFrames).joinToString("\n"),
    )
  }

  @RequiresApi(Build.VERSION_CODES.R)
  private fun recordNativeCrash() {
    val manager = ObserveApp.context.getSystemService(ActivityManager::class.java)
    val exit = manager?.getHistoricalProcessExitReasons(null, 0, 1)?.firstOrNull() ?: return
    val preferences = Settings.preferences
    val isNew = exit.timestamp > preferences.getLong(LAST_NATIVE_CRASH, 0)
    if (exit.reason != ApplicationExitInfo.REASON_CRASH_NATIVE || !isNew) return
    preferences.edit().putLong(LAST_NATIVE_CRASH, exit.timestamp).apply()
    val signal = signalNames[exit.status] ?: "SIG${exit.status}"
    append(
      session = preferences.getString(LAST_SESSION, null),
      time = exit.timestamp,
      type = signal,
      message = exit.description ?: signal,
      details = mapOf("signal" to signal, "signal_number" to exit.status, "termination_reason" to exit.description),
    )
  }

  private fun append(
    session: String?,
    time: Long,
    type: String,
    message: String,
    stacktrace: String? = null,
    details: Map<String, Any?> = emptyMap(),
  ) {
    val line =
      JSONObject()
        .put("kind", "crash")
        .put("session", session)
        .put("time", time)
        .put("type", type)
        .put("message", message)
        .put("stacktrace", stacktrace)
        .put("details", JSONObject(details.filterValues { it != null }))
    Storage.append(line.toString())
  }
}
