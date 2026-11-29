package com.example.circuitmaster.ui.theme

import android.content.Context
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue

enum class ThemeMode(val label: String) {
    SYSTEM("Система"),
    LIGHT("Светлая"),
    DARK("Тёмная")
}

object ThemeController {
    private const val PREFS_NAME = "circuit_master_theme_prefs"
    private const val KEY_THEME_MODE = "theme_mode"

    private var appContext: Context? = null

    var mode by mutableStateOf(ThemeMode.SYSTEM)
        private set

    fun init(context: Context) {
        val ctx = context.applicationContext
        appContext = ctx
        val savedName = ctx.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            .getString(KEY_THEME_MODE, ThemeMode.SYSTEM.name)
        mode = runCatching { ThemeMode.valueOf(savedName ?: ThemeMode.SYSTEM.name) }
            .getOrDefault(ThemeMode.SYSTEM)
    }

    fun updateMode(newMode: ThemeMode) {
        mode = newMode
        appContext?.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            ?.edit()
            ?.putString(KEY_THEME_MODE, newMode.name)
            ?.apply()
    }

    @Composable
    fun resolveDarkTheme(): Boolean {
        return when (mode) {
            ThemeMode.SYSTEM -> isSystemInDarkTheme()
            ThemeMode.LIGHT -> false
            ThemeMode.DARK -> true
        }
    }
}