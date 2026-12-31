package com.margelo.nitro.expoobserve

import android.content.Context
import android.content.SharedPreferences
import android.content.pm.PackageManager
import android.os.Bundle
import java.util.UUID

internal object Settings {
  private const val MANIFEST_PREFIX = "expo.modules.observe"
  private const val DEFAULT_ENDPOINT = "https://o.expo.dev"
  private const val CLIENT_ID = "eas-client-id"

  val preferences: SharedPreferences by lazy {
    ObserveApp.context.getSharedPreferences("nitro-expo-observe", Context.MODE_PRIVATE)
  }

  val clientId: String by lazy {
    val easPreferences = ObserveApp.context.getSharedPreferences("dev.expo.EASSharedPreferences", Context.MODE_PRIVATE)
    easPreferences.getString(CLIENT_ID, null)
      ?: UUID.randomUUID().toString().also { easPreferences.edit().putString(CLIENT_ID, it).commit() }
  }

  val easBuildId: String?
    get() = manifestValue("EAS_BUILD_ID")

  val isGrantedByDefault: Boolean
    get() = manifestValue("CONSENT") != "not-granted"

  val projectUrl: String?
    get() {
      val projectId = manifestValue("PROJECT_ID") ?: return null
      val endpoint = manifestValue("ENDPOINT_URL") ?: DEFAULT_ENDPOINT
      return "${endpoint.trimEnd('/')}/$projectId"
    }

  private val manifest: Bundle by lazy {
    val context = ObserveApp.context
    context.packageManager.getApplicationInfo(context.packageName, PackageManager.GET_META_DATA).metaData ?: Bundle.EMPTY
  }

  private fun manifestValue(name: String): String? = manifest.getString("$MANIFEST_PREFIX.$name")?.takeIf { it.isNotBlank() }
}
