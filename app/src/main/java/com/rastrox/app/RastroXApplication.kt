package com.rastrox.app

import android.app.Application
import org.mapsforge.map.android.graphics.AndroidGraphicFactory

class RastroXApplication : Application() {
    override fun onCreate() {
        super.onCreate()
        AndroidGraphicFactory.createInstance(this)
    }
}
