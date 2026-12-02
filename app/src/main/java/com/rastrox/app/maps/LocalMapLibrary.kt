package com.rastrox.app.maps

import android.content.Context
import android.net.Uri
import android.provider.OpenableColumns
import org.mapsforge.map.reader.MapFile
import java.io.File
import java.io.FileOutputStream
import java.io.InputStream
import java.util.UUID

data class OfflineMap(
    val id: String,
    val name: String,
    val sizeBytes: Long,
    val importedAtEpochMillis: Long
)

/** Stores Mapsforge vector map files in app-private storage. */
class LocalMapLibrary(context: Context) {
    private val appContext = context.applicationContext
    private val mapsDirectory = File(appContext.filesDir, "offline-maps")

    fun importMap(uri: Uri): OfflineMap {
        check(mapsDirectory.exists() || mapsDirectory.mkdirs()) {
            "No se pudo crear la biblioteca de mapas"
        }

        val mapName = queryDisplayName(uri) ?: "Mapa importado.map"
        require(mapName.endsWith(".map", ignoreCase = true)) {
            "El archivo seleccionado no tiene extensión .map"
        }

        val temporaryFile = File.createTempFile("map-import-", ".tmp", appContext.cacheDir)
        try {
            val input = appContext.contentResolver.openInputStream(uri)
                ?: throw IllegalArgumentException("No se pudo abrir el mapa seleccionado")
            input.use { source ->
                FileOutputStream(temporaryFile).use { destination ->
                    copyBounded(source, destination)
                }
            }

            val mapFile = try {
                MapFile(temporaryFile)
            } catch (exception: Exception) {
                throw IllegalArgumentException("El archivo no es un mapa Mapsforge válido", exception)
            }
            try {
                require(mapFile.mapFileInfo.fileSize > 0L) { "El mapa no contiene datos" }
            } finally {
                mapFile.close()
            }

            val id = UUID.randomUUID().toString()
            val destination = File(mapsDirectory, id + ".map")
            if (!temporaryFile.renameTo(destination)) {
                temporaryFile.copyTo(destination, overwrite = false)
            }

            try {
                File(mapsDirectory, id + ".name").writeText(mapName, Charsets.UTF_8)
            } catch (exception: Exception) {
                destination.delete()
                throw exception
            }

            return OfflineMap(
                id = id,
                name = mapName,
                sizeBytes = destination.length(),
                importedAtEpochMillis = destination.lastModified()
            )
        } finally {
            temporaryFile.delete()
        }
    }

    fun listMaps(): List<OfflineMap> {
        if (!mapsDirectory.exists()) return emptyList()
        return mapsDirectory.listFiles { file ->
            file.isFile && file.extension.equals("map", ignoreCase = true)
        }.orEmpty()
            .sortedByDescending { it.lastModified() }
            .map { file ->
                val id = file.nameWithoutExtension
                val storedName = File(mapsDirectory, id + ".name")
                    .takeIf { it.isFile }
                    ?.readText(Charsets.UTF_8)
                    ?.trim()
                    ?.takeIf { it.isNotBlank() }
                OfflineMap(
                    id = id,
                    name = storedName ?: file.name,
                    sizeBytes = file.length(),
                    importedAtEpochMillis = file.lastModified()
                )
            }
    }

    fun getMapFile(id: String): File? {
        if (!UUID_REGEX.matches(id)) return null
        return File(mapsDirectory, id + ".map").takeIf { it.isFile }
    }

    fun deleteMap(id: String): Boolean {
        val file = getMapFile(id) ?: return false
        val nameFile = File(mapsDirectory, id + ".name")
        val mapDeleted = file.delete()
        val nameDeleted = !nameFile.exists() || nameFile.delete()
        return mapDeleted && nameDeleted
    }

    private fun queryDisplayName(uri: Uri): String? {
        var cursor: android.database.Cursor? = null
        return try {
            cursor = appContext.contentResolver.query(
                uri, arrayOf(OpenableColumns.DISPLAY_NAME), null, null, null
            )
            if (cursor != null && cursor.moveToFirst()) {
                cursor.getString(cursor.getColumnIndexOrThrow(OpenableColumns.DISPLAY_NAME))
            } else null
        } catch (_: Exception) {
            null
        } finally {
            cursor?.close()
        }
    }

    private fun copyBounded(source: InputStream, destination: FileOutputStream) {
        val buffer = ByteArray(64 * 1024)
        var total = 0L
        val maxBytes = MAX_MAP_BYTES
        while (true) {
            val count = source.read(buffer)
            if (count < 0) break
            total += count
            require(total <= maxBytes) {
                "El mapa supera el límite de " + (MAX_MAP_BYTES / (1024L * 1024L)) + " MiB"
            }
            require(total <= mapsDirectory.usableSpace - MINIMUM_FREE_SPACE_BYTES) {
                "No hay espacio suficiente para importar este mapa"
            }
            destination.write(buffer, 0, count)
        }
    }

    private companion object {
        val UUID_REGEX = Regex("[0-9a-fA-F-]{36}")
        const val MAX_MAP_BYTES = 4L * 1024L * 1024L * 1024L
        const val MINIMUM_FREE_SPACE_BYTES = 32L * 1024L * 1024L
    }
}
