package com.margelo.nitro.expoobserve

import android.content.Intent
import android.content.IntentFilter
import android.net.ConnectivityManager
import android.net.NetworkCapabilities
import android.os.BatteryManager
import android.os.Build
import android.os.PowerManager
import androidx.core.content.pm.PackageInfoCompat
import java.util.Locale

internal object DeviceInfo {
  fun resource(): Map<String, String> {
    val context = ObserveApp.context
    val packageManager = context.packageManager
    val packageInfo = packageManager.getPackageInfo(context.packageName, 0)
    val model = Build.MODEL
    return listOfNotNull(
        "service.name" to context.packageName,
        packageInfo.versionName?.let { "service.version" to it },
        "os.type" to "linux",
        "os.name" to "Android",
        "os.version" to Build.VERSION.RELEASE,
        "device.model.name" to Build.DEVICE,
        "device.model.identifier" to if (model.startsWith(Build.MANUFACTURER)) model else "${Build.MANUFACTURER} $model",
        "browser.language" to Locale.getDefault().stripExtensions().toLanguageTag(),
        "telemetry.sdk.language" to "kotlin",
        "expo.app.name" to context.applicationInfo.loadLabel(packageManager).toString(),
        "expo.app.build_number" to PackageInfoCompat.getLongVersionCode(packageInfo).toString(),
        Settings.easBuildId?.let { "expo.eas_build.id" to it },
      )
      .toMap()
  }

  fun conditions(): DeviceConditions {
    val context = ObserveApp.context
    val power = context.getSystemService(PowerManager::class.java)
    val battery = context.registerReceiver(null, IntentFilter(Intent.ACTION_BATTERY_CHANGED))
    val level = battery?.getIntExtra(BatteryManager.EXTRA_LEVEL, -1) ?: -1
    val scale = battery?.getIntExtra(BatteryManager.EXTRA_SCALE, -1) ?: -1
    val plug = battery?.getIntExtra(BatteryManager.EXTRA_STATUS, -1)
    val connectivity = context.getSystemService(ConnectivityManager::class.java)
    val network = connectivity?.getNetworkCapabilities(connectivity.activeNetwork)
    val isConnected = network?.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET) == true
    return DeviceConditions(
      lowPowerMode = power?.isPowerSaveMode,
      thermalState = power?.let(::thermalState),
      batteryLevel = if (level >= 0 && scale > 0) level.toDouble() / scale else null,
      batteryCharging = plug == BatteryManager.BATTERY_STATUS_CHARGING || plug == BatteryManager.BATTERY_STATUS_FULL,
      networkConnected = isConnected,
      networkType = networkType(network),
      networkIsExpensive =
        network?.takeIf { isConnected }?.hasCapability(NetworkCapabilities.NET_CAPABILITY_NOT_METERED)?.not(),
      networkIsConstrained = null,
      dataSaverEnabled =
        connectivity?.restrictBackgroundStatus == ConnectivityManager.RESTRICT_BACKGROUND_STATUS_ENABLED,
    )
  }

  private fun thermalState(power: PowerManager): String? {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) return null
    return when (power.currentThermalStatus) {
      PowerManager.THERMAL_STATUS_NONE -> "nominal"
      PowerManager.THERMAL_STATUS_LIGHT,
      PowerManager.THERMAL_STATUS_MODERATE -> "fair"
      PowerManager.THERMAL_STATUS_SEVERE -> "serious"
      else -> "critical"
    }
  }

  private fun networkType(network: NetworkCapabilities?): String =
    when {
      network == null -> "none"
      network.hasTransport(NetworkCapabilities.TRANSPORT_WIFI) -> "wifi"
      network.hasTransport(NetworkCapabilities.TRANSPORT_CELLULAR) -> "cellular"
      network.hasTransport(NetworkCapabilities.TRANSPORT_ETHERNET) -> "ethernet"
      else -> "other"
    }
}
