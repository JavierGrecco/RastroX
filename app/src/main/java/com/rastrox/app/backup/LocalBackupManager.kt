package com.rastrox.app.backup

import android.content.Context
import com.rastrox.app.importer.GpxImporter
import com.rastrox.app.places.LocalPlaceStore
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.io.InputStream
import java.io.OutputStream
import java.security.MessageDigest
import java.util.Properties
import java.util.UUID
import java.util.zip.ZipEntry
import java.util.zip.ZipInputStream
import java.util.zip.ZipOutputStream

data class BackupRestoreResult(
    val routesAdded: Int,
    val placesAdded: Int,
    val duplicateRoutesSkipped: Int,
    val duplicatePlacesSkipped: Int
)

/**
 * Portable backup for user-created RastroX data.
 * Original GPX files and destinations are included. Maps are excluded because
 * map packages can be very large and can be re-imported from their source.
 */
class LocalBackupManager(
    context: Context,
    private val placeStore: LocalPlaceStore
) {
    private val appContext = context.applicationContext
    private val routesDirectory = File(appContext.filesDir, "routes")

    fun exportTo(output: OutputStream) {
        val routes = routesDirectory.listFiles { file ->
            file.isFile && file.extension.equals("gpx", ignoreCase = true)
        }.orEmpty()
        val places = placeStore.list()

        ZipOutputStream(output.buffered()).use { zip ->
            val manifest = Properties().apply {
                setProperty("format", BACKUP_FORMAT)
                setProperty("version", BACKUP_VERSION.toString())
                setProperty("created_at", System.currentTimeMillis().toString())
                setProperty("routes_count", routes.size.toString())
                setProperty("places_count", places.size.toString())
                setProperty("maps_included", "false")
            }
            val manifestBytes = java.io.ByteArrayOutputStream().use { buffer ->
                manifest.store(buffer, "RastroX portable backup")
                buffer.toByteArray()
            }
            writeEntry(zip, "manifest.properties", manifestBytes)

            val placesJson = JSONArray()
            places.forEach { place ->
                placesJson.put(
                    JSONObject()
                        .put("name", place.name)
                        .put("latitude", place.latitude)
                        .put("longitude", place.longitude)
                        .put("notes", place.notes ?: JSONObject.NULL)
                        .put("category", place.category)
                        .put("source", place.source ?: JSONObject.NULL)
                )
            }
            writeEntry(zip, "places.json", placesJson.toString(2).toByteArray(Charsets.UTF_8))

            routes.forEach { routeFile ->
                addFile(zip, routeFile, "routes/" + routeFile.name)
                val nameFile = File(routesDirectory, routeFile.nameWithoutExtension + ".name")
                if (nameFile.isFile) addFile(zip, nameFile, "routes/" + nameFile.name)
            }
            zip.finish()
        }
    }

    fun restoreFrom(input: InputStream): BackupRestoreResult {
        val staging = File(appContext.cacheDir, "rastrox-restore-" + UUID.randomUUID())
        check(staging.mkdirs()) { "No se pudo preparar la restauración" }

        try {
            extractSafely(input, staging)

            val manifestFile = File(staging, "manifest.properties")
            require(manifestFile.isFile) { "El archivo no contiene un manifiesto RastroX" }
            val manifest = Properties().apply {
                manifestFile.inputStream().use { load(it) }
            }
            require(manifest.getProperty("format") == BACKUP_FORMAT) {
                "El archivo no es una copia de seguridad RastroX"
            }
            require(manifest.getProperty("version")?.toIntOrNull() == BACKUP_VERSION) {
                "La versión de la copia no es compatible"
            }

            val placesFile = File(staging, "places.json")
            require(placesFile.isFile) { "La copia no contiene la biblioteca de destinos" }
            val restoredPlaces = parsePlaces(placesFile)

            val stagedRoutesDirectory = File(staging, "routes")
            val stagedRoutes = stagedRoutesDirectory.listFiles { file ->
                file.isFile && file.extension.equals("gpx", ignoreCase = true)
            }.orEmpty()

            // Validate every GPX before modifying the existing library.
            val validatedRoutes = stagedRoutes.map { file ->
                val parsed = file.inputStream().use { GpxImporter.parse(it) }
                val nameFile = File(stagedRoutesDirectory, file.nameWithoutExtension + ".name")
                val storedName = nameFile.takeIf { it.isFile }
                    ?.readText(Charsets.UTF_8)
                    ?.trim()
                    ?.takeIf { it.isNotBlank() }
                Triple(file, parsed, storedName ?: parsed.name ?: file.nameWithoutExtension)
            }

            check(routesDirectory.exists() || routesDirectory.mkdirs()) {
                "No se pudo abrir la biblioteca de recorridos"
            }
            val existingHashes = routesDirectory.listFiles { file ->
                file.isFile && file.extension.equals("gpx", ignoreCase = true)
            }.orEmpty().mapNotNull { runCatching { sha256(it) }.getOrNull() }.toMutableSet()

            var routesAdded = 0
            var duplicateRoutesSkipped = 0
            validatedRoutes.forEach { (sourceFile, _, routeName) ->
                val digest = sha256(sourceFile)
                if (digest in existingHashes) {
                    duplicateRoutesSkipped += 1
                } else {
                    val newId = UUID.randomUUID().toString()
                    sourceFile.copyTo(File(routesDirectory, newId + ".gpx"), overwrite = false)
                    File(routesDirectory, newId + ".name").writeText(routeName, Charsets.UTF_8)
                    existingHashes += digest
                    routesAdded += 1
                }
            }

            var placesAdded = 0
            var duplicatePlacesSkipped = 0
            restoredPlaces.forEach { place ->
                val inserted = placeStore.addIfNotExists(
                    name = place.name,
                    latitude = place.latitude,
                    longitude = place.longitude,
                    notes = place.notes,
                    category = place.category,
                    source = place.source ?: "Copia de seguridad"
                )
                if (inserted) placesAdded += 1 else duplicatePlacesSkipped += 1
            }

            return BackupRestoreResult(
                routesAdded,
                placesAdded,
                duplicateRoutesSkipped,
                duplicatePlacesSkipped
            )
        } finally {
            staging.deleteRecursively()
        }
    }

    private fun parsePlaces(file: File): List<BackupPlace> {
        val json = JSONArray(file.readText(Charsets.UTF_8))
        require(json.length() <= MAX_PLACES) { "La copia contiene demasiadas ubicaciones" }

        return (0 until json.length()).map { index ->
            val item = json.getJSONObject(index)
            val name = item.optString("name").trim()
            val latitude = item.getDouble("latitude")
            val longitude = item.getDouble("longitude")
            require(name.isNotBlank()) { "Una ubicación no tiene nombre" }
            require(latitude.isFinite() && latitude in -90.0..90.0) {
                "La copia contiene una latitud fuera de rango"
            }
            require(longitude.isFinite() && longitude in -180.0..180.0) {
                "La copia contiene una longitud fuera de rango"
            }
            BackupPlace(
                name,
                latitude,
                longitude,
                item.optString("notes").takeUnless { it == "null" || it.isBlank() },
                item.optString("category").ifBlank { "Destino" },
                item.optString("source").takeUnless { it == "null" || it.isBlank() }
            )
        }
    }

    private fun extractSafely(input: InputStream, staging: File) {
        var totalBytes = 0L
        var entryCount = 0

        ZipInputStream(input.buffered()).use { zip ->
            while (true) {
                val entry = zip.nextEntry ?: break
                if (entry.isDirectory) {
                    zip.closeEntry()
                    continue
                }
                entryCount += 1
                require(entryCount <= MAX_ENTRIES) { "La copia contiene demasiados archivos" }

                val normalized = entry.name.replace('\\', '/')
                require(!normalized.startsWith("/") && !normalized.split('/').any { it == ".." }) {
                    "La copia contiene una ruta de archivo no válida"
                }
                val routeRelativePath = normalized.removePrefix("routes/")
                val isRouteFile = normalized.startsWith("routes/") &&
                    !routeRelativePath.contains('/') &&
                    (normalized.endsWith(".gpx", true) || normalized.endsWith(".name", true))
                val allowed = normalized == "manifest.properties" ||
                    normalized == "places.json" || isRouteFile
                require(allowed) { "La copia contiene un archivo no reconocido: " + normalized }

                val target = File(staging, normalized).canonicalFile
                val root = staging.canonicalFile
                require(target.path.startsWith(root.path + File.separator)) {
                    "La copia contiene una ruta fuera de su carpeta"
                }
                val parent = target.parentFile
                check(parent != null && (parent.exists() || parent.mkdirs())) {
                    "No se pudo preparar la carpeta de restauración"
                }

                target.outputStream().buffered().use { output ->
                    val buffer = ByteArray(DEFAULT_BUFFER_SIZE)
                    var entryBytes = 0L
                    while (true) {
                        val count = zip.read(buffer)
                        if (count < 0) break
                        entryBytes += count
                        totalBytes += count
                        require(entryBytes <= MAX_SINGLE_ENTRY_BYTES) {
                            "Un archivo de la copia supera el tamaño permitido"
                        }
                        require(totalBytes <= MAX_BACKUP_EXPANDED_BYTES) {
                            "La copia supera el tamaño total permitido"
                        }
                        output.write(buffer, 0, count)
                    }
                }
                zip.closeEntry()
            }
        }
    }

    private fun addFile(zip: ZipOutputStream, file: File, entryName: String) {
        zip.putNextEntry(ZipEntry(entryName))
        file.inputStream().buffered().use { input -> input.copyTo(zip) }
        zip.closeEntry()
    }

    private fun writeEntry(zip: ZipOutputStream, entryName: String, bytes: ByteArray) {
        zip.putNextEntry(ZipEntry(entryName))
        zip.write(bytes)
        zip.closeEntry()
    }

    private fun sha256(file: File): String {
        val digest = MessageDigest.getInstance("SHA-256")
        file.inputStream().buffered().use { input ->
            val buffer = ByteArray(DEFAULT_BUFFER_SIZE)
            while (true) {
                val count = input.read(buffer)
                if (count < 0) break
                digest.update(buffer, 0, count)
            }
        }
        return digest.digest().joinToString("") { byte -> "%02x".format(byte) }
    }

    private data class BackupPlace(
        val name: String,
        val latitude: Double,
        val longitude: Double,
        val notes: String?,
        val category: String,
        val source: String?
    )

    private companion object {
        const val BACKUP_FORMAT = "RastroX"
        const val BACKUP_VERSION = 1
        const val MAX_ENTRIES = 5_000
        const val MAX_PLACES = 20_000
        const val MAX_SINGLE_ENTRY_BYTES = 25L * 1024L * 1024L
        const val MAX_BACKUP_EXPANDED_BYTES = 512L * 1024L * 1024L
    }
}
