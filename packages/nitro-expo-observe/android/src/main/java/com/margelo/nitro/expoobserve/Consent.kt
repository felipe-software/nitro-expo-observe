package com.margelo.nitro.expoobserve

internal object Consent {
  private const val KEY = "consent"

  @Volatile
  var state = initialState()
    private set

  val isCollecting: Boolean
    get() = state == CollectionState.COLLECTING

  @Synchronized
  fun set(isGranted: Boolean): CollectionState {
    if (isGranted && state == CollectionState.WAITING) state = CollectionState.COLLECTING
    if (!isGranted) {
      if (isCollecting) state = CollectionState.STOPPED
      UploadJobService.cancel()
      Uploader.cancel()
      Storage.erase()
    }
    check(Settings.preferences.edit().putBoolean(KEY, isGranted).commit()) { "The consent could not be saved." }
    return state
  }

  private fun initialState(): CollectionState {
    val isGranted = Settings.preferences.getBoolean(KEY, Settings.isGrantedByDefault)
    return if (isGranted) CollectionState.COLLECTING else CollectionState.WAITING
  }
}
