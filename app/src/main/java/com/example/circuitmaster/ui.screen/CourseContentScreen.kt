package com.example.circuitmaster.ui.screen

import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.pdf.PdfRenderer
import android.os.Environment
import android.os.ParcelFileDescriptor
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.foundation.Image
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.automirrored.filled.ArrowForward
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.ExpandMore
import androidx.compose.material.icons.rounded.PictureAsPdf
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.mutableStateSetOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.rotate
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.core.content.FileProvider
import com.example.circuitmaster.data.model.Subchapter
import com.example.circuitmaster.data.model.TextbookPart
import com.example.circuitmaster.data.repository.CircuitMasterRepository
import com.example.circuitmaster.data.repository.CourseProgressController
import java.io.File

private const val CIRCUITS_SOURCE_DIR =
    "C:/Users/User/AndroidStudioProjects/CircuitMaster/app/src/main/java/com/example/circuitmaster/circ"

@Composable
fun CourseContentScreen(
    parts: List<TextbookPart>,
    modifier: Modifier = Modifier,
    initialSubchapterId: String? = null
) {
    val flatSubchapters = remember(parts) {
        parts.flatMap { part ->
            part.chapters.flatMap { chapter ->
                chapter.subchapters
            }
        }
    }

    var selectedSubchapterId by remember(initialSubchapterId) {
        mutableStateOf(
            initialSubchapterId?.let { id ->
                CircuitMasterRepository.findSubchapterById(id, parts)?.id
            }
        )
    }

    val currentIndex = remember(selectedSubchapterId, flatSubchapters) {
        selectedSubchapterId?.let { id ->
            flatSubchapters.indexOfFirst { it.id == id }
        } ?: -1
    }

    val selectedSubchapter = flatSubchapters.getOrNull(currentIndex)
    val previousSubchapter = if (currentIndex > 0) flatSubchapters[currentIndex - 1] else null
    val nextSubchapter = if (currentIndex in 0 until flatSubchapters.lastIndex) {
        flatSubchapters[currentIndex + 1]
    } else {
        null
    }

    val expandedPartIds = remember { mutableStateSetOf<String>() }
    val expandedChapterIds = remember { mutableStateSetOf<String>() }
    val readSubchapterIds = CourseProgressController.readSubchapterIds

    if (selectedSubchapter != null) {
        SubchapterDetailView(
            subchapter = selectedSubchapter,
            previousSubchapter = previousSubchapter,
            nextSubchapter = nextSubchapter,
            onSelectSubchapter = { target -> selectedSubchapterId = target.id },
            onBack = { selectedSubchapterId = null },
            modifier = modifier
        )
    } else {
        LazyColumn(
            modifier = modifier.fillMaxSize(),
            contentPadding = PaddingValues(16.dp),
            verticalArrangement = Arrangement.spacedBy(16.dp)
        ) {
            item {
                Text(
                    text = "Содержание курса",
                    style = MaterialTheme.typography.headlineSmall,
                    fontWeight = FontWeight.Bold
                )
            }

            items(parts, key = { it.id }) { part ->
                val isPartExpanded = part.id in expandedPartIds
                val partChevronAngle by animateFloatAsState(
                    targetValue = if (isPartExpanded) 180f else 0f,
                    label = "partChevron"
                )

                Card(
                    modifier = Modifier.fillMaxWidth(),
                    colors = CardDefaults.cardColors(
                        containerColor = MaterialTheme.colorScheme.surfaceVariant
                    )
                ) {
                    Column(
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .clickable {
                                    if (isPartExpanded) {
                                        expandedPartIds.remove(part.id)
                                    } else {
                                        expandedPartIds.add(part.id)
                                    }
                                }
                                .padding(16.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.SpaceBetween
                        ) {
                            Text(
                                text = part.title,
                                style = MaterialTheme.typography.titleMedium,
                                fontWeight = FontWeight.Bold,
                                color = MaterialTheme.colorScheme.primary,
                                modifier = Modifier.weight(1f)
                            )
                            Spacer(modifier = Modifier.width(8.dp))
                            Icon(
                                imageVector = Icons.Rounded.ExpandMore,
                                contentDescription = if (isPartExpanded) "Свернуть часть" else "Раскрыть часть",
                                tint = MaterialTheme.colorScheme.primary,
                                modifier = Modifier.rotate(partChevronAngle)
                            )
                        }

                        AnimatedVisibility(visible = isPartExpanded) {
                            Column(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .padding(
                                        start = 12.dp,
                                        end = 12.dp,
                                        bottom = 16.dp
                                    ),
                                verticalArrangement = Arrangement.spacedBy(10.dp)
                            ) {
                                part.chapters.forEach { chapter ->
                                    val isChapterExpanded = chapter.id in expandedChapterIds
                                    val chapterChevronAngle by animateFloatAsState(
                                        targetValue = if (isChapterExpanded) 180f else 0f,
                                        label = "chapterChevron"
                                    )

                                    Card(
                                        modifier = Modifier.fillMaxWidth(),
                                        colors = CardDefaults.cardColors(
                                            containerColor = MaterialTheme.colorScheme.surface.copy(alpha = 0.65f)
                                        )
                                    ) {
                                        Column(modifier = Modifier.fillMaxWidth()) {
                                            Row(
                                                modifier = Modifier
                                                    .fillMaxWidth()
                                                    .clickable {
                                                        if (isChapterExpanded) {
                                                            expandedChapterIds.remove(chapter.id)
                                                        } else {
                                                            expandedChapterIds.add(chapter.id)
                                                        }
                                                    }
                                                    .padding(horizontal = 12.dp, vertical = 12.dp),
                                                verticalAlignment = Alignment.CenterVertically,
                                                horizontalArrangement = Arrangement.SpaceBetween
                                            ) {
                                                Text(
                                                    text = chapter.title,
                                                    style = MaterialTheme.typography.titleSmall,
                                                    fontWeight = FontWeight.SemiBold,
                                                    modifier = Modifier.weight(1f)
                                                )
                                                Spacer(modifier = Modifier.width(8.dp))
                                                Icon(
                                                    imageVector = Icons.Rounded.ExpandMore,
                                                    contentDescription = if (isChapterExpanded) "Свернуть главу" else "Раскрыть главу",
                                                    modifier = Modifier.rotate(chapterChevronAngle)
                                                )
                                            }

                                            AnimatedVisibility(visible = isChapterExpanded) {
                                                Column(
                                                    modifier = Modifier
                                                        .fillMaxWidth()
                                                        .padding(
                                                            start = 12.dp,
                                                            end = 12.dp,
                                                            bottom = 12.dp
                                                        ),
                                                    verticalArrangement = Arrangement.spacedBy(8.dp)
                                                ) {
                                                    chapter.subchapters.forEach { sub ->
                                                        val isRead = sub.id in readSubchapterIds
                                                        Card(
                                                            modifier = Modifier
                                                                .fillMaxWidth()
                                                                .clickable { selectedSubchapterId = sub.id },
                                                            colors = CardDefaults.cardColors(
                                                                containerColor = MaterialTheme.colorScheme.surface
                                                            )
                                                        ) {
                                                            Column(modifier = Modifier.padding(12.dp)) {
                                                                Row(
                                                                    modifier = Modifier.fillMaxWidth(),
                                                                    verticalAlignment = Alignment.CenterVertically,
                                                                    horizontalArrangement = Arrangement.SpaceBetween
                                                                ) {
                                                                    Text(
                                                                        text = sub.title,
                                                                        style = MaterialTheme.typography.bodyMedium,
                                                                        fontWeight = FontWeight.Medium,
                                                                        modifier = Modifier.weight(1f)
                                                                    )
                                                                    if (isRead) {
                                                                        Spacer(modifier = Modifier.width(8.dp))
                                                                        Icon(
                                                                            imageVector = Icons.Rounded.CheckCircle,
                                                                            contentDescription = "Прочитано",
                                                                            tint = MaterialTheme.colorScheme.primary,
                                                                            modifier = Modifier.size(18.dp)
                                                                        )
                                                                    }
                                                                }
                                                                if (sub.terms.isNotEmpty()) {
                                                                    Spacer(modifier = Modifier.height(4.dp))
                                                                    Text(
                                                                        text = sub.terms.joinToString(" • "),
                                                                        style = MaterialTheme.typography.bodySmall,
                                                                        color = MaterialTheme.colorScheme.primary
                                                                    )
                                                                }
                                                            }
                                                        }
                                                    }
                                                }
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}

@Composable
fun CourseContentsScreen(
    parts: List<TextbookPart>,
    modifier: Modifier = Modifier,
    initialSubchapterId: String? = null
) {
    CourseContentScreen(
        parts = parts,
        modifier = modifier,
        initialSubchapterId = initialSubchapterId
    )
}

private val subscriptMap = mapOf(
    '0' to '₀', '1' to '₁', '2' to '₂', '3' to '₃', '4' to '₄',
    '5' to '₅', '6' to '₆', '7' to '₇', '8' to '₈', '9' to '₉',
    'a' to 'ₐ', 'e' to 'ₑ', 'i' to 'ᵢ', 'o' to 'ₒ', 'u' to 'ᵤ',
    'x' to 'ₓ', 'в' to 'ᵥ', 'и' to 'ᵢ', 'к' to 'ₖ', 'л' to 'ₗ',
    'м' to 'ₘ', 'н' to 'ₙ', 'р' to 'ₚ', 'с' to 'ₛ', 'т' to 'ₜ',
    'х' to 'ₓ'
)

private fun prettifyMathText(raw: String): String {
    var text = raw.removePrefix("•").trim()
    text = Regex("""_([A-Za-zА-Яа-яЁё0-9]+)""").replace(text) { match ->
        val token = match.groupValues[1]
        if (token.length == 1 && subscriptMap.containsKey(token[0])) {
            subscriptMap.getValue(token[0]).toString()
        } else {
            "_$token"
        }
    }
    return text
}

private fun looksLikeFormulaLine(line: String): Boolean {
    val formulaMarkers = listOf("=", "·", "∫", "²", "Ψ", "Σ", "Φ")
    return formulaMarkers.any { it in line }
}

@Composable
private fun FormulaParagraphCard(
    text: String,
    modifier: Modifier = Modifier
) {
    Card(
        modifier = modifier.fillMaxWidth(),
        colors = CardDefaults.cardColors(
            containerColor = MaterialTheme.colorScheme.secondaryContainer
        )
    ) {
        Text(
            text = text,
            style = MaterialTheme.typography.bodyMedium,
            fontFamily = FontFamily.Monospace,
            color = MaterialTheme.colorScheme.onSecondaryContainer,
            modifier = Modifier.padding(12.dp)
        )
    }
}

private data class PresentationTarget(
    val chapterNum: String,
    val subNum: String,
    val relativePath: String
)

private fun resolvePresentationTarget(subchapter: Subchapter): PresentationTarget? {
    val idMatch = Regex("""sub_(\d+)_(\d+)""").find(subchapter.id)
    if (idMatch != null) {
        val ch = idMatch.groupValues[1]
        val sub = idMatch.groupValues[2]
        return PresentationTarget(ch, sub, "circ/materials_shem/$ch/${ch}_$sub.pdf")
    }
    for (raw in listOf(subchapter.title, subchapter.id)) {
        val match = Regex("""\b(\d+)[._](\d+)\b""").find(raw)
        if (match != null) {
            val ch = match.groupValues[1]
            val sub = match.groupValues[2]
            return PresentationTarget(ch, sub, "circ/materials_shem/$ch/${ch}_$sub.pdf")
        }
    }
    return null
}

private fun candidateFileNames(target: PresentationTarget): List<String> {
    val base = "${target.chapterNum}_${target.subNum}"
    return listOf("$base.pdf", "${base}pdf", base)
}

private val presentationSubDirs = listOf(
    "circ/materials_shem",
    "materials_shem",
    "circ/materials",
    "materials",
    "circ",
    ""
)

private fun findExistingPresentationFile(context: Context, target: PresentationTarget): File? {
    val names = candidateFileNames(target)
    val subDirs = listOf(
        "circ/materials_shem/${target.chapterNum}",
        "materials_shem/${target.chapterNum}",
        "circ/materials/${target.chapterNum}",
        "materials/${target.chapterNum}"
    ) + presentationSubDirs
    val downloadsDir = Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS)
    val roots = buildList {
        add(context.filesDir)
        context.getExternalFilesDir(null)?.let { add(it) }
        add(File("/sdcard"))
        if (downloadsDir != null) add(downloadsDir)
        add(File("/sdcard/Download"))
    }

    for (root in roots) {
        for (subDir in subDirs) {
            for (name in names) {
                val candidate = if (subDir.isEmpty()) File(root, name) else File(root, "$subDir/$name")
                if (candidate.exists() && candidate.isFile && candidate.length() > 0L) {
                    return candidate
                }
            }
        }
    }
    return null
}

private fun copyPresentationFromAssets(context: Context, target: PresentationTarget): File? {
    val names = candidateFileNames(target)
    val assetDirs = listOf(
        "circ/materials_shem/${target.chapterNum}",
        "materials_shem/${target.chapterNum}",
        "circ/materials/${target.chapterNum}",
        "materials/${target.chapterNum}"
    ) + presentationSubDirs

    for (dir in assetDirs) {
        for (name in names) {
            val assetPath = if (dir.isEmpty()) name else "$dir/$name"
            val outFile = File(context.filesDir, "circ/materials_shem/${target.chapterNum}/$name")
            val copied = runCatching {
                context.assets.open(assetPath).use { input ->
                    outFile.parentFile?.mkdirs()
                    outFile.outputStream().use { output ->
                        input.copyTo(output)
                    }
                }
                if (outFile.exists() && outFile.length() > 0L) outFile else null
            }.getOrElse { null }
            if (copied != null) {
                return copied
            }
        }
    }
    return null
}

private fun locatePresentationFile(context: Context, target: PresentationTarget): File? {
    return findExistingPresentationFile(context, target)
        ?: copyPresentationFromAssets(context, target)
}

private fun openPresentationExternally(context: Context, pdfFile: File): Boolean {
    return runCatching {
        val authority = "${context.packageName}.fileprovider"
        val uri = FileProvider.getUriForFile(context, authority, pdfFile)
        val intent = Intent(Intent.ACTION_VIEW).apply {
            setDataAndType(uri, "application/pdf")
            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        context.startActivity(intent)
        true
    }.getOrElse { false }
}

private fun renderPresentationPages(pdfFile: File): List<Bitmap> {
    val bitmaps = mutableListOf<Bitmap>()
    var pfd: ParcelFileDescriptor? = null
    var renderer: PdfRenderer? = null
    try {
        pfd = ParcelFileDescriptor.open(pdfFile, ParcelFileDescriptor.MODE_READ_ONLY)
        renderer = PdfRenderer(pfd)
        val densityDpi = 180
        for (i in 0 until renderer.pageCount) {
            renderer.openPage(i).use { page ->
                val width = (page.width * densityDpi) / 72
                val height = (page.height * densityDpi) / 72
                val bitmap = Bitmap.createBitmap(
                    width.coerceAtLeast(1),
                    height.coerceAtLeast(1),
                    Bitmap.Config.ARGB_8888
                )
                bitmap.eraseColor(android.graphics.Color.WHITE)
                page.render(bitmap, null, null, PdfRenderer.Page.RENDER_MODE_FOR_DISPLAY)
                bitmaps.add(bitmap)
            }
        }
    } catch (_: Exception) {
        bitmaps.forEach { it.recycle() }
        bitmaps.clear()
    } finally {
        try {
            renderer?.close()
        } catch (_: Exception) {
        }
        try {
            pfd?.close()
        } catch (_: Exception) {
        }
    }
    return bitmaps
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun SubchapterDetailView(
    subchapter: Subchapter,
    previousSubchapter: Subchapter?,
    nextSubchapter: Subchapter?,
    onSelectSubchapter: (Subchapter) -> Unit,
    onBack: () -> Unit,
    modifier: Modifier = Modifier
) {
    val context = LocalContext.current
    val listState = rememberLazyListState()

    LaunchedEffect(subchapter.id) {
        listState.scrollToItem(0)
        CourseProgressController.markSubchapterRead(subchapter.id)
    }

    val presentationTarget = remember(subchapter.id, subchapter.title) {
        resolvePresentationTarget(subchapter)
    }

    var foundPdfFile by remember(presentationTarget) {
        mutableStateOf(
            presentationTarget?.let { target ->
                locatePresentationFile(context, target)
            }
        )
    }

    var isPresentationOpen by remember(subchapter.id) { mutableStateOf(false) }
    var statusMessage by remember(subchapter.id) { mutableStateOf<String?>(null) }

    val renderedPages = remember(isPresentationOpen, foundPdfFile) {
        if (!isPresentationOpen || foundPdfFile == null) return@remember emptyList<Bitmap>()
        renderPresentationPages(foundPdfFile!!)
    }

    DisposableEffect(renderedPages) {
        onDispose {
            renderedPages.forEach { bmp ->
                if (!bmp.isRecycled) bmp.recycle()
            }
        }
    }

    val paragraphs = remember(subchapter.content) {
        subchapter.content
            .split("\n\n", "\n")
            .map { prettifyMathText(it) }
            .filter { it.isNotEmpty() }
    }

    LazyColumn(
        state = listState,
        modifier = modifier.fillMaxSize(),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        item {
            Button(onClick = onBack) {
                Icon(
                    imageVector = Icons.AutoMirrored.Filled.ArrowBack,
                    contentDescription = null,
                    modifier = Modifier.padding(end = 6.dp)
                )
                Text("К оглавлению")
            }
        }

        item {
            Text(
                text = prettifyMathText(subchapter.title),
                style = MaterialTheme.typography.headlineSmall,
                fontWeight = FontWeight.Bold
            )
            if (presentationTarget != null) {
                Spacer(modifier = Modifier.height(6.dp))
                Spacer(modifier = Modifier.height(10.dp))
                Button(
                    onClick = {
                        val file = foundPdfFile ?: locatePresentationFile(context, presentationTarget).also {
                            foundPdfFile = it
                        }
                        if (file == null) {
                            statusMessage =
                                "Файл для подглавы не найден на устройстве (${File(context.filesDir, presentationTarget.relativePath).absolutePath}).\nИсточник: $CIRCUITS_SOURCE_DIR/materials_shem/${presentationTarget.chapterNum}/${presentationTarget.chapterNum}_${presentationTarget.subNum}.pdf"
                            return@Button
                        }
                        if (!openPresentationExternally(context, file)) {
                            isPresentationOpen = !isPresentationOpen
                            statusMessage = null
                        }
                    },
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Icon(
                        imageVector = Icons.Rounded.PictureAsPdf,
                        contentDescription = null,
                        modifier = Modifier.padding(end = 8.dp)
                    )
                    Text(
                        text = if (isPresentationOpen) "Скрыть презентацию" else "Открыть презентацию"
                    )
                }
            }
        }

        if (statusMessage != null) {
            item {
                Card(
                    modifier = Modifier.fillMaxWidth(),
                    colors = CardDefaults.cardColors(
                        containerColor = MaterialTheme.colorScheme.surfaceVariant
                    )
                ) {
                    Text(
                        text = statusMessage!!,
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                        modifier = Modifier.padding(12.dp)
                    )
                }
            }
        }

        if (isPresentationOpen && renderedPages.isNotEmpty()) {
            itemsIndexed(renderedPages) { index, pageBitmap ->
                Card(
                    modifier = Modifier.fillMaxWidth(),
                    colors = CardDefaults.cardColors(
                        containerColor = MaterialTheme.colorScheme.surface
                    )
                ) {
                    Column(
                        modifier = Modifier.padding(8.dp),
                        verticalArrangement = Arrangement.spacedBy(6.dp)
                    ) {
                        Text(
                            text = "Слайд ${index + 1} из ${renderedPages.size}",
                            style = MaterialTheme.typography.labelMedium,
                            color = MaterialTheme.colorScheme.primary
                        )
                        Image(
                            bitmap = pageBitmap.asImageBitmap(),
                            contentDescription = "Слайд ${index + 1}",
                            contentScale = ContentScale.FillWidth,
                            modifier = Modifier.fillMaxWidth()
                        )
                    }
                }
            }
        } else {
            items(paragraphs) { paragraph ->
                if (looksLikeFormulaLine(paragraph)) {
                    FormulaParagraphCard(text = paragraph)
                } else {
                    Card(
                        modifier = Modifier.fillMaxWidth(),
                        colors = CardDefaults.cardColors(
                            containerColor = MaterialTheme.colorScheme.surfaceVariant
                        )
                    ) {
                        Text(
                            text = paragraph,
                            style = MaterialTheme.typography.bodyMedium,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                            modifier = Modifier.padding(12.dp)
                        )
                    }
                }
            }
        }

        if (subchapter.terms.isNotEmpty()) {
            item {
                Text(
                    text = "Ключевые термины",
                    style = MaterialTheme.typography.titleMedium,
                    fontWeight = FontWeight.SemiBold,
                    modifier = Modifier.padding(top = 4.dp)
                )
                FlowRow(
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                    verticalArrangement = Arrangement.spacedBy(8.dp),
                    modifier = Modifier.padding(top = 8.dp)
                ) {
                    subchapter.terms.forEach { term ->
                        Surface(
                            shape = MaterialTheme.shapes.small,
                            color = MaterialTheme.colorScheme.secondaryContainer
                        ) {
                            Text(
                                text = prettifyMathText(term),
                                style = MaterialTheme.typography.labelLarge,
                                color = MaterialTheme.colorScheme.onSecondaryContainer,
                                modifier = Modifier.padding(horizontal = 10.dp, vertical = 6.dp)
                            )
                        }
                    }
                }
            }
        }

        if (previousSubchapter != null || nextSubchapter != null) {
            item {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(top = 8.dp),
                    horizontalArrangement = Arrangement.spacedBy(12.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    if (previousSubchapter != null) {
                        OutlinedButton(
                            onClick = { onSelectSubchapter(previousSubchapter) },
                            modifier = Modifier.weight(1f),
                            contentPadding = PaddingValues(horizontal = 12.dp, vertical = 10.dp)
                        ) {
                            Icon(
                                imageVector = Icons.AutoMirrored.Filled.ArrowBack,
                                contentDescription = "Предыдущая подглава",
                                modifier = Modifier.padding(end = 6.dp)
                            )
                            Text(
                                text = prettifyMathText(previousSubchapter.title),
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis
                            )
                        }
                    } else {
                        Spacer(modifier = Modifier.weight(1f))
                    }

                    if (nextSubchapter != null) {
                        Button(
                            onClick = { onSelectSubchapter(nextSubchapter) },
                            modifier = Modifier.weight(1f),
                            contentPadding = PaddingValues(horizontal = 12.dp, vertical = 10.dp)
                        ) {
                            Text(
                                text = prettifyMathText(nextSubchapter.title),
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis,
                                modifier = Modifier.weight(1f, fill = false)
                            )
                            Icon(
                                imageVector = Icons.AutoMirrored.Filled.ArrowForward,
                                contentDescription = "Следующая подглава",
                                modifier = Modifier.padding(start = 6.dp)
                            )
                        }
                    } else {
                        Spacer(modifier = Modifier.weight(1f))
                    }
                }
            }
        }
    }
}