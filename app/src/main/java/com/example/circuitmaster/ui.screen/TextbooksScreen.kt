package com.example.circuitmaster.ui.screen

import android.content.Context
import android.content.Intent
import android.widget.Toast
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.core.content.FileProvider
import com.example.circuitmaster.data.model.Textbook
import com.example.circuitmaster.data.model.TextbookPart
import java.io.File
import java.io.FileOutputStream
import java.text.Normalizer

@Composable
fun TextbooksScreen(
    textbooks: List<Textbook>,
    parts: List<TextbookPart>,
    onOpenCourseContents: (initialSubchapterId: String?) -> Unit,
    modifier: Modifier = Modifier
) {
    val context = LocalContext.current
    var query by remember { mutableStateOf("") }
    val normalized = query.trim().lowercase()

    val filteredTextbooks = remember(normalized, textbooks) {
        if (normalized.isBlank()) {
            textbooks
        } else {
            textbooks.filter { book ->
                book.title.lowercase().contains(normalized) ||
                        book.author.lowercase().contains(normalized) ||
                        book.description.lowercase().contains(normalized)
            }
        }
    }

    val matchedSubchapters = remember(normalized, parts) {
        if (normalized.isBlank()) {
            emptyList()
        } else {
            parts.flatMap { part ->
                part.chapters.flatMap { chapter ->
                    chapter.subchapters.filter { sub ->
                        sub.title.lowercase().contains(normalized) ||
                                sub.content.lowercase().contains(normalized) ||
                                sub.terms.any { it.lowercase().contains(normalized) }
                    }
                }
            }
        }
    }

    val availableBookFiles = remember(context) {
        runCatching { context.assets.list("")?.toList().orEmpty() }.getOrDefault(emptyList())
    }

    LazyColumn(
        modifier = modifier.fillMaxSize(),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        item {
            OutlinedTextField(
                value = query,
                onValueChange = { query = it },
                label = { Text("Поиск...") },
                singleLine = true,
                modifier = Modifier.fillMaxWidth()
            )
        }

        items(filteredTextbooks, key = { it.id }) { book ->
            val resolvedAssetName = resolveAssetFileName(book.fileName, availableBookFiles)

            Card(
                modifier = Modifier
                    .fillMaxWidth()
                    .clickable {
                        openBookFromBooksFolder(
                            context = context,
                            assetFileName = resolvedAssetName ?: book.fileName
                        )
                    },
                colors = CardDefaults.cardColors(
                    containerColor = MaterialTheme.colorScheme.primaryContainer
                )
            ) {
                Column(
                    modifier = Modifier.padding(14.dp),
                    verticalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                    Text(
                        text = book.title,
                        style = MaterialTheme.typography.titleMedium,
                        fontWeight = FontWeight.Bold,
                        color = MaterialTheme.colorScheme.onPrimaryContainer
                    )
                    Text(
                        text = book.author,
                        style = MaterialTheme.typography.bodyMedium,
                        color = MaterialTheme.colorScheme.onPrimaryContainer
                    )
                    Text(
                        text = book.description,
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onPrimaryContainer
                    )
                }
            }
        }

        if (normalized.isNotBlank()) {
            if (matchedSubchapters.isNotEmpty()) {
                item {
                    Text(
                        text = "Совпадения в подглавах и терминах",
                        style = MaterialTheme.typography.titleMedium,
                        fontWeight = FontWeight.Bold,
                        modifier = Modifier.padding(top = 4.dp)
                    )
                }

                items(matchedSubchapters, key = { it.id }) { sub ->
                    Card(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clickable { onOpenCourseContents(sub.id) }
                    ) {
                        Column(
                            modifier = Modifier.padding(12.dp),
                            verticalArrangement = Arrangement.spacedBy(4.dp)
                        ) {
                            Text(
                                text = sub.title,
                                style = MaterialTheme.typography.titleSmall,
                                fontWeight = FontWeight.SemiBold
                            )
                            Text(
                                text = sub.terms.joinToString(" • "),
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.primary
                            )
                        }
                    }
                }
            } else if (filteredTextbooks.isEmpty()) {
                item {
                    Text(
                        text = "Ничего не найдено",
                        style = MaterialTheme.typography.bodyMedium,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }
            }
        }
    }
}

private fun resolveAssetFileName(
    expectedFileName: String,
    assetFiles: List<String>
): String? {
    val normExpected = Normalizer.normalize(expectedFileName, Normalizer.Form.NFC).lowercase()
    return assetFiles.firstOrNull { candidate ->
        Normalizer.normalize(candidate, Normalizer.Form.NFC).lowercase() == normExpected
    }
}

private fun openBookFromBooksFolder(context: Context, assetFileName: String) {
    val safeName = File(assetFileName).name
    val booksCacheDir = File(context.cacheDir, "books").apply { mkdirs() }
    val outFile = File(booksCacheDir, safeName)

    runCatching {
        if (!outFile.exists()) {
            context.assets.open(assetFileName).use { input ->
                FileOutputStream(outFile).use { output ->
                    input.copyTo(output)
                }
            }
        }

        val uri = FileProvider.getUriForFile(
            context,
            "${context.packageName}.fileprovider",
            outFile
        )

        val mimeType = when (outFile.extension.lowercase()) {
            "pdf" -> "application/pdf"
            "epub" -> "application/epub+zip"
            "djvu" -> "image/vnd.djvu"
            "txt" -> "text/plain"
            else -> "*/*"
        }

        val intent = Intent(Intent.ACTION_VIEW).apply {
            setDataAndType(uri, mimeType)
            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
        }

        context.startActivity(Intent.createChooser(intent, "Открыть учебник"))
    }.onFailure {
        Toast.makeText(
            context,
            "Не удалось открыть файл: $safeName",
            Toast.LENGTH_SHORT
        ).show()
    }
}