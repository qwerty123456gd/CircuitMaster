package com.example.circuitmaster.ui.screen

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.IntrinsicSize
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.automirrored.filled.ArrowForward
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.ExpandMore
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.mutableStateSetOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.rotate
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.example.circuitmaster.data.model.Subchapter
import com.example.circuitmaster.data.model.TextbookPart
import com.example.circuitmaster.data.repository.CircuitMasterRepository
import com.example.circuitmaster.data.repository.CourseProgressController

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
    val listState = rememberLazyListState()

    LaunchedEffect(subchapter.id) {
        listState.scrollToItem(0)
        CourseProgressController.markSubchapterRead(subchapter.id)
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
        }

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

@Composable
private fun FormulaParagraphCard(text: String) {
    Card(
        modifier = Modifier.fillMaxWidth(),
        colors = CardDefaults.cardColors(
            containerColor = MaterialTheme.colorScheme.secondaryContainer.copy(alpha = 0.75f)
        )
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .height(IntrinsicSize.Min)
        ) {
            Box(
                modifier = Modifier
                    .width(4.dp)
                    .fillMaxHeight()
                    .clip(MaterialTheme.shapes.small)
                    .background(MaterialTheme.colorScheme.primary)
            )
            Column(
                modifier = Modifier.padding(12.dp),
                verticalArrangement = Arrangement.spacedBy(4.dp)
            ) {
                Text(
                    text = "ФОРМУЛА / ПАРАМЕТРЫ",
                    style = MaterialTheme.typography.labelSmall,
                    fontWeight = FontWeight.Bold,
                    color = MaterialTheme.colorScheme.primary
                )
                Text(
                    text = text,
                    style = MaterialTheme.typography.bodyMedium.copy(
                        fontFamily = FontFamily.Monospace
                    ),
                    color = MaterialTheme.colorScheme.onSecondaryContainer
                )
            }
        }
    }
}