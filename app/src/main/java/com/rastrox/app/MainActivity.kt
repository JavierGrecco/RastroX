package com.rastrox.app

import android.app.Activity
import android.os.Bundle
import android.widget.TextView

/**
 * Minimal Android entry point. Feature screens are added as their modules
 * become available; this first shell deliberately has no network dependency.
 */
class MainActivity : Activity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val content = TextView(this).apply {
            text = "RastroX\n\nBiblioteca y navegación GPS offline"
            textSize = 22f
            setPadding(40, 64, 40, 40)
        }
        setContentView(content)
    }
}
