package com.margelo.nitro.expoobserve

import android.app.Activity
import android.app.ActivityManager
import android.app.ActivityManager.RunningAppProcessInfo
import android.app.Application
import android.app.ApplicationStartInfo
import android.os.Build
import android.os.Bundle
import android.os.Process
import android.os.SystemClock

internal object LaunchMonitor : Application.ActivityLifecycleCallbacks {
  private const val MAX_COLD_LAUNCH_MS = 60_000

  private lateinit var application: Application
  private var isForegroundStart = false
  private var createdAt: Long? = null
  private var resumedAt: Long? = null
  private var type = LaunchType.UNMEASURED
  private var durationMs = 0L

  fun start(application: Application) {
    this.application = application
    val process = RunningAppProcessInfo().also(ActivityManager::getMyMemoryState)
    isForegroundStart = process.importance == RunningAppProcessInfo.IMPORTANCE_FOREGROUND
    application.registerActivityLifecycleCallbacks(this)
  }

  fun launch(): Launch? {
    val resumedAt = resumedAt ?: return null
    return Launch(type, durationMs / 1000.0, (SystemClock.uptimeMillis() - resumedAt) / 1000.0)
  }

  override fun onActivityCreated(activity: Activity, savedInstanceState: Bundle?) {
    if (createdAt == null) createdAt = SystemClock.uptimeMillis()
  }

  override fun onActivityResumed(activity: Activity) {
    application.unregisterActivityLifecycleCallbacks(this)
    val now = SystemClock.uptimeMillis()
    val createdAt = createdAt ?: return
    val sinceProcessStart = now - Process.getStartUptimeMillis()
    val isCold = isForegroundStart && sinceProcessStart <= MAX_COLD_LAUNCH_MS && startedCold()
    type = if (isCold) LaunchType.COLD else LaunchType.WARM
    durationMs = if (isCold) sinceProcessStart else now - createdAt
    resumedAt = now
  }

  private fun startedCold(): Boolean {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.VANILLA_ICE_CREAM) return false
    val manager = application.getSystemService(ActivityManager::class.java)
    val start = manager?.getHistoricalProcessStartReasons(1)?.firstOrNull() ?: return false
    val isFromLauncher =
      start.reason == ApplicationStartInfo.START_REASON_LAUNCHER ||
        start.reason == ApplicationStartInfo.START_REASON_LAUNCHER_RECENTS
    return isFromLauncher && start.startType == ApplicationStartInfo.START_TYPE_COLD
  }

  override fun onActivityStarted(activity: Activity) = Unit

  override fun onActivityPaused(activity: Activity) = Unit

  override fun onActivityStopped(activity: Activity) = Unit

  override fun onActivitySaveInstanceState(activity: Activity, outState: Bundle) = Unit

  override fun onActivityDestroyed(activity: Activity) = Unit
}
