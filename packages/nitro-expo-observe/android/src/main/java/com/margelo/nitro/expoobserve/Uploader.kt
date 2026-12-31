package com.margelo.nitro.expoobserve

import android.util.Log
import java.io.File
import java.io.IOException
import java.net.HttpURLConnection
import java.net.URL

internal object Uploader {
  private const val TIMEOUT_MS = 15_000
  private const val RETRY_AT = "retryAt"
  private val temporaryFailures = setOf(408, 429, 502, 503, 504)

  @Volatile private var connection: HttpURLConnection? = null

  @Synchronized
  fun sendAll(): Boolean {
    val projectUrl = Settings.projectUrl
    for (file in Storage.savedRequests()) {
      if (!Consent.isCollecting) return true
      val isDone = projectUrl == null || (!isWaitingToRetry() && send(file, projectUrl))
      if (!isDone) return false
      file.delete()
    }
    return true
  }

  fun cancel() {
    connection?.disconnect()
  }

  private fun send(file: File, projectUrl: String): Boolean {
    val connection = URL("$projectUrl/v1/${file.extension}").openConnection() as HttpURLConnection
    this.connection = connection
    return try {
      val body = file.readBytes()
      connection.requestMethod = "POST"
      connection.doOutput = true
      connection.connectTimeout = TIMEOUT_MS
      connection.readTimeout = TIMEOUT_MS
      connection.setRequestProperty("Content-Type", "application/json")
      connection.setFixedLengthStreamingMode(body.size)
      connection.outputStream.use { it.write(body) }
      isDone(connection)
    } catch (error: IOException) {
      Log.w(ObserveApp.TAG, "The events will be sent later: $error")
      false
    } finally {
      this.connection = null
      connection.disconnect()
    }
  }

  private fun isDone(connection: HttpURLConnection): Boolean {
    val status = connection.responseCode
    if (status in temporaryFailures) {
      val seconds = connection.getHeaderField("Retry-After")?.toLongOrNull() ?: 0
      Settings.preferences.edit().putLong(RETRY_AT, System.currentTimeMillis() + seconds * 1000).apply()
      return false
    }
    if (status !in 200..299) Log.w(ObserveApp.TAG, "The server rejected the events with status $status.")
    return true
  }

  private fun isWaitingToRetry() = System.currentTimeMillis() < Settings.preferences.getLong(RETRY_AT, 0)
}
