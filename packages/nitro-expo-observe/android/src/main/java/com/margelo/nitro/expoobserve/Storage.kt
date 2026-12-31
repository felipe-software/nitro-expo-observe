package com.margelo.nitro.expoobserve

import java.io.File
import java.util.concurrent.Executors

internal object Storage {
  private const val MAX_JOURNAL_BYTES = 5 * 1024 * 1024
  private const val MAX_SAVED_REQUESTS = 100

  val executor = Executors.newSingleThreadExecutor { task -> Thread(task, "NitroExpoObserveStorage") }

  private val directory by lazy { File(ObserveApp.context.noBackupFilesDir, "nitro-expo-observe") }
  private val outbox by lazy { File(directory, "outbox") }
  private val journal by lazy { File(directory, "journal.jsonl") }
  private val takenJournal by lazy { File(directory, "journal-taken.jsonl") }

  @Synchronized
  fun append(line: String) {
    if (!Consent.isCollecting || journal.length() > MAX_JOURNAL_BYTES) return
    directory.mkdirs()
    journal.appendText("$line\n")
  }

  @Synchronized
  fun takeJournal(): String {
    if (takenJournal.exists()) {
      if (journal.exists()) takenJournal.appendBytes(journal.readBytes())
      journal.delete()
    } else {
      journal.renameTo(takenJournal)
    }
    return if (takenJournal.exists()) takenJournal.readText() else ""
  }

  @Synchronized
  fun save(requests: Array<ExportRequest>) {
    if (!Consent.isCollecting) return
    outbox.mkdirs()
    val time = System.currentTimeMillis()
    requests.forEachIndexed { index, request ->
      File(outbox, "$time-${index.toString().padStart(4, '0')}.${request.signal.stringValue}").writeText(request.body)
    }
    takenJournal.delete()
    savedRequests().dropLast(MAX_SAVED_REQUESTS).forEach(File::delete)
  }

  fun savedRequests(): List<File> = outbox.listFiles().orEmpty().sortedBy(File::getName)

  @Synchronized
  fun erase() {
    directory.deleteRecursively()
  }
}
