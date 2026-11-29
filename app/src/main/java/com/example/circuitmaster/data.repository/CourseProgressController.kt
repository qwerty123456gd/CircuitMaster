package com.example.circuitmaster.data.repository

import android.content.Context
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import com.example.circuitmaster.data.model.Subchapter
import com.example.circuitmaster.data.model.TextbookPart

object CourseProgressController {
    private const val PREFS_NAME = "circuit_master_course_progress_prefs"
    private const val KEY_READ_SUBCHAPTERS = "read_subchapters"
    private const val KEY_USER_NAME = "user_name"
    private const val KEY_USER_STATUS = "user_status"

    const val DEFAULT_USER_NAME = "Елизавета (Liza)"
    const val DEFAULT_USER_STATUS = "Студент / Разработчик"

    private var appContext: Context? = null

    var readSubchapterIds by mutableStateOf<Set<String>>(emptySet())
        private set

    var userName by mutableStateOf(DEFAULT_USER_NAME)
        private set

    var userStatus by mutableStateOf(DEFAULT_USER_STATUS)
        private set

    fun init(context: Context) {
        val ctx = context.applicationContext
        appContext = ctx
        val prefs = ctx.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        val saved = prefs.getStringSet(KEY_READ_SUBCHAPTERS, emptySet()).orEmpty()
        readSubchapterIds = saved.toSet()
        userName = prefs.getString(KEY_USER_NAME, DEFAULT_USER_NAME)
            ?.takeIf { it.isNotBlank() } ?: DEFAULT_USER_NAME
        userStatus = prefs.getString(KEY_USER_STATUS, DEFAULT_USER_STATUS)
            ?.takeIf { it.isNotBlank() } ?: DEFAULT_USER_STATUS
    }

    fun updateProfile(name: String, status: String) {
        val cleanedName = name.trim().ifEmpty { DEFAULT_USER_NAME }
        val cleanedStatus = status.trim().ifEmpty { DEFAULT_USER_STATUS }
        userName = cleanedName
        userStatus = cleanedStatus
        appContext
            ?.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            ?.edit()
            ?.putString(KEY_USER_NAME, cleanedName)
            ?.putString(KEY_USER_STATUS, cleanedStatus)
            ?.commit()
    }

    fun markSubchapterRead(subchapterId: String) {
        if (subchapterId.isBlank() || readSubchapterIds.contains(subchapterId)) return
        val updated = readSubchapterIds + subchapterId
        readSubchapterIds = updated
        persist(updated)
    }

    fun resetReadingProgress() {
        readSubchapterIds = emptySet()
        persist(emptySet())
    }

    fun isSubchapterRead(subchapterId: String): Boolean {
        return readSubchapterIds.contains(subchapterId)
    }

    fun subchaptersReadingRatio(subchapters: List<Subchapter>): Float {
        val total = subchapters.size
        if (total == 0) return 0f
        val readCount = subchapters.count { readSubchapterIds.contains(it.id) }
        return (readCount.toFloat() / total.toFloat()).coerceIn(0f, 1f)
    }

    fun totalReadingRatio(parts: List<TextbookPart>): Float {
        val allSubchapters = parts.flatMap { part ->
            part.chapters.flatMap { it.subchapters }
        }
        return subchaptersReadingRatio(allSubchapters)
    }

    fun totalCourseProgress(parts: List<TextbookPart>, testsRatio: Float = 0f): Float {
        val readingPart = totalReadingRatio(parts) * 0.5f
        val testsPart = testsRatio.coerceIn(0f, 1f) * 0.5f
        return (readingPart + testsPart).coerceIn(0f, 1f)
    }

    private fun persist(ids: Set<String>) {
        appContext
            ?.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            ?.edit()
            ?.putStringSet(KEY_READ_SUBCHAPTERS, HashSet(ids))
            ?.commit()
    }
}