package com.margelo.nitro.expoobserve

import android.content.pm.ApplicationInfo
import com.margelo.nitro.core.Callback
import com.margelo.nitro.core.Promise
import com.margelo.nitro.core.invoke

class HybridObserveHost : HybridObserveHostSpec() {
  override val clientId = Settings.clientId

  override val sessionId = ObserveApp.sessionId

  override val isDebugBuild = ObserveApp.context.applicationInfo.flags and ApplicationInfo.FLAG_DEBUGGABLE != 0

  override val isFirstRuntime = ObserveApp.claimFirstRuntime()

  override val collectionState: CollectionState
    get() = Consent.state

  override val resource = DeviceInfo.resource()

  override val deviceConditions: DeviceConditions
    get() = DeviceInfo.conditions()

  override fun getLaunch(): Launch? = LaunchMonitor.launch()

  override fun setConsent(granted: Boolean): Promise<CollectionState> =
    Promise.parallel(Storage.executor) { Consent.set(granted) }

  override fun setUncaughtErrorListener(listener: Callback<(description: String) -> Unit>) =
    UncaughtErrors.forwardTo { description -> listener(description) }

  override fun appendToJournal(line: String) = Storage.executor.execute { Storage.append(line) }

  override fun takeJournal(): Promise<String> = Promise.parallel(Storage.executor) { Storage.takeJournal() }

  override fun sendRequests(requests: Array<ExportRequest>): Promise<Unit> =
    Promise.parallel {
      Storage.save(requests)
      if (Storage.savedRequests().isNotEmpty()) {
        UploadJobService.schedule()
        if (Uploader.sendAll()) UploadJobService.cancel()
      }
    }

  companion object : HybridObserveHostSpec.Companion {
    override fun constructor() = HybridObserveHost()
  }
}
