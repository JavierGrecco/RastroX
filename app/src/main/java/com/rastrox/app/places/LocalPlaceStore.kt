package com.rastrox.app.places

import android.content.ContentValues
import android.content.Context
import android.database.sqlite.SQLiteDatabase
import android.database.sqlite.SQLiteOpenHelper

data class SavedPlace(
    val id: Long,
    val name: String,
    val latitude: Double,
    val longitude: Double,
    val notes: String?,
    val category: String,
    val source: String?,
    val createdAtEpochMillis: Long
)

/** Local, account-free storage for personal destinations and GPS coordinates. */
class LocalPlaceStore(context: Context) :
    SQLiteOpenHelper(context.applicationContext, DATABASE_NAME, null, DATABASE_VERSION) {

    override fun onCreate(db: SQLiteDatabase) {
        db.execSQL(
            """
            CREATE TABLE places (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                latitude REAL NOT NULL,
                longitude REAL NOT NULL,
                notes TEXT,
                category TEXT NOT NULL DEFAULT 'Destino',
                source TEXT,
                created_at INTEGER NOT NULL
            )
            """.trimIndent()
        )
        db.execSQL("CREATE INDEX index_places_created_at ON places(created_at DESC)")
    }

    override fun onUpgrade(db: SQLiteDatabase, oldVersion: Int, newVersion: Int) {
        // Future schema changes must use additive migrations to preserve user data.
    }

    fun add(
        name: String,
        latitude: Double,
        longitude: Double,
        notes: String? = null,
        category: String = "Destino",
        source: String? = null
    ): Long {
        require(name.isNotBlank()) { "El nombre del lugar no puede estar vacío" }
        require(latitude.isFinite() && latitude in -90.0..90.0) { "Latitud fuera de rango" }
        require(longitude.isFinite() && longitude in -180.0..180.0) { "Longitud fuera de rango" }

        val values = ContentValues().apply {
            put("name", name.trim())
            put("latitude", latitude)
            put("longitude", longitude)
            put("notes", notes?.takeIf { it.isNotBlank() })
            put("category", category)
            put("source", source)
            put("created_at", System.currentTimeMillis())
        }
        return writableDatabase.insertOrThrow("places", null, values)
    }

    fun list(): List<SavedPlace> {
        val result = mutableListOf<SavedPlace>()
        readableDatabase.query(
            "places",
            arrayOf("id", "name", "latitude", "longitude", "notes", "category", "source", "created_at"),
            null,
            null,
            null,
            null,
            "created_at DESC, id DESC"
        ).use { cursor ->
            while (cursor.moveToNext()) {
                result += SavedPlace(
                    id = cursor.getLong(0),
                    name = cursor.getString(1),
                    latitude = cursor.getDouble(2),
                    longitude = cursor.getDouble(3),
                    notes = if (cursor.isNull(4)) null else cursor.getString(4),
                    category = cursor.getString(5),
                    source = if (cursor.isNull(6)) null else cursor.getString(6),
                    createdAtEpochMillis = cursor.getLong(7)
                )
            }
        }
        return result
    }

    fun addIfNotExists(
        name: String,
        latitude: Double,
        longitude: Double,
        notes: String?,
        category: String,
        source: String?
    ): Boolean {
        require(name.isNotBlank()) { "El nombre del lugar no puede estar vacío" }
        require(latitude.isFinite() && latitude in -90.0..90.0) { "Latitud fuera de rango" }
        require(longitude.isFinite() && longitude in -180.0..180.0) { "Longitud fuera de rango" }

        val exists = readableDatabase.query(
            "places", arrayOf("id"),
            "name = ? AND latitude = ? AND longitude = ?",
            arrayOf(name.trim(), latitude.toString(), longitude.toString()),
            null, null, null, "1"
        ).use { cursor -> cursor.moveToFirst() }

        if (exists) return false
        add(name, latitude, longitude, notes, category, source)
        return true
    }

    fun delete(id: Long): Boolean =
        writableDatabase.delete("places", "id = ?", arrayOf(id.toString())) > 0

    companion object {
        private const val DATABASE_NAME = "rastrox_places.db"
        private const val DATABASE_VERSION = 1
    }
}
