package com.margelo.nitro.expoobserve

import android.app.job.JobInfo
import android.app.job.JobParameters
import android.app.job.JobScheduler
import android.app.job.JobService
import android.content.ComponentName
import kotlin.concurrent.thread

class UploadJobService : JobService() {
  override fun onStartJob(params: JobParameters): Boolean {
    thread(name = "NitroExpoObserveUpload") {
      val isDone = Uploader.sendAll()
      jobFinished(params, !isDone)
    }
    return true
  }

  override fun onStopJob(params: JobParameters): Boolean {
    Uploader.cancel()
    return true
  }

  internal companion object {
    private const val JOB_ID = 0x0B5E47E
    private const val DELAY_MS = 10_000L

    private val scheduler: JobScheduler?
      get() = ObserveApp.context.getSystemService(JobScheduler::class.java)

    fun schedule() {
      val service = ComponentName(ObserveApp.context, UploadJobService::class.java)
      val job =
        JobInfo.Builder(JOB_ID, service)
          .setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY)
          .setMinimumLatency(DELAY_MS)
          .build()
      scheduler?.schedule(job)
    }

    fun cancel() {
      scheduler?.cancel(JOB_ID)
    }
  }
}
