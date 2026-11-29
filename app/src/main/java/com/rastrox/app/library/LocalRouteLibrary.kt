package com.rastrox.app.library

import android.content.Context
import android.net.Uri
import com.rastrox.app.importer.GpxDocument
import com.rastrox.app.importer.GpxImporter
import java.io.File
import java.io.FileOutputStream
import java.util.UUID

data class SavedRoute(
    val id: String,
    val name: String,
    val description: String?,
    val trackCount: Int,
    val segmentCount: Int,
    val pointCount: Int,
    val waypointCount: Int,
    val distanceMeters: Double,
    val importedAtEpochMillis: Long
)

/**
 * Device-local GPX library. Route files are kept in app-private storage;
 * no account, internet permission or remote service is needed.
 */
class LocalRouteLibrary(context: Context) {
    private val appContext = context.applicationContext
    private val routesDirectory = File(appContext.filesDir, "routes")

    fun importGpx(uri: Uri, fallbackName: String? = null): SavedRoute {
        check(routesDirectory.exists() || routesDirectory.mkdirs()) {
            "No se pudo crear la biblioteca local"
        }

        val temporaryFile = File.createTempFile("route-import-", ".gpx", appContext.cacheDir)
        try {
            val input = appContext.contentResolver.openInputStream(uri)
                ?: throw IllegalArgumentException("No se pudo abrir el archivo seleccionado")

            input.use { source ->
                FileOutputStream(temporaryFile).use { destination ->
                    copyBounded(source, destination)
                }
            }

            val document = temporaryFile.inputStream().use { GpxImporter.parse(it) }
            val routeId = UUID.randomUUID().toString()
            val destinationFile = File(routesDirectory, routeId + ".gpx")

            if (!temporaryFile.renameTo(destinationFile)) {
                temporaryFile.copyTo(destinationFile, overwrite = false)
            }

            val resolvedName = document.name
                ?: fallbackName?.substringAfterLast('/')
                    ?.substringAfterLast('\\')
                    ?.substringBeforeLast('.')
                    ?.takeIf { it.isNotBlank() }
                ?: "Recorrido importado"

            try {
                File(routesDirectory, routeId + ".name").writeText(resolvedName, Charsets.UTF_8)
            } catch (exception: Exception) {
                destinationFile.delete()
                throw exception
            }

            return toSavedRoute(routeId, destinationFile, document, resolvedName)
        } finally {
            temporaryFile.delete()
        }
    }

    fun listRoutes(): List<SavedRoute> {
        if (!routesDirectory.exists()) return emptyList()
        return routesDirectory.listFiles { file ->
            file.isFile && file.extension.equals("gpx", ignoreCase = true)
        }.orEmpty()
            .sortedByDescending { it.lastModified() }
            .mapNotNull { file ->
                runCatching {
                    val id = file.nameWithoutExtension
                    val document = file.inputStream().use { GpxImporter.parse(it) }
                    val savedName = File(routesDirectory, id + ".name")
                        .takeIf { it.isFile }
                        ?.readText(Charsets.UTF_8)
                        ?.trim()
                        ?.takeIf { it.isNotBlank() }
                    toSavedRoute(
                        id,
                        file,
                        document,
                        document.name ?: savedName ?: "Recorrido " + id.take(8)
                    )
                }.getOrNull()
            }
    }

    fun loadDocument(id: String): GpxDocument? {
        val file = routeFile(id) ?: return null
        if (!file.isFile) return null
        return file.inputStream().use { GpxImporter.parse(it) }
    }

    fun deleteRoute(id: String): Boolean {
        val file = routeFile(id) ?: return false
        val nameFile = File(routesDirectory, id + ".name")
        val fileDeleted = !file.exists() || file.delete()
        val nameDeleted = !nameFile.exists() || nameFile.delete()
        return fileDeleted && nameDeleted
    }

    private fun routeFile(id: String): File? {
        if (!UUID_REGEX.matches(id)) return null
        return File(routesDirectory, id + ".gpx")
    }

    private fun toSavedRoute(
        id: String,
        file: File,
        document: GpxDocument,
        resolvedName: String
    ): SavedRoute = SavedRoute(
        id = id,
        name = resolvedName,
        description = document.description,
        trackCount = document.tracks.size,
        segmentCount = document.segmentCount,
        pointCount = document.pointCount,
        waypointCount = document.waypoints.size,
        distanceMeters = document.totalDistanceMeters,
        importedAtEpochMillis = file.lastModified()
    )

    private fun copyBounded(
        source: java.io.InputStream,
        destination: FileOutputStream
    ) {
        val buffer = ByteArray(8 * 1024)
        var total = 0
        while (true) {
            val count = source.read(buffer)
            if (count < 0) break
            total += count
            require(total <= GpxImporter.DEFAULT_MAX_BYTES) {
                "El GPX supera el tamaño máximo permitido"
            }
            destination.write(buffer, 0, count)
        }
    }

    private companion object {
        val UUID_REGEX = Regex("[0-9a-fA-F-]{36}")
    }
}
