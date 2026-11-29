package com.example.circuitmaster.gacha

import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.ArrowDownward
import androidx.compose.material.icons.filled.Bolt
import androidx.compose.material.icons.filled.Check
import androidx.compose.material.icons.filled.Star
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp

@Composable
fun GachaScreen(
    modifier: Modifier = Modifier
) {
    val state = GachaController.state
    val canSingle = GachaEngine.canPullSingle(state)
    val canTen = GachaEngine.canPullTen(state)
    val isDark = isSystemInDarkTheme()

    val vibrantBannerBrush = rememberIridescentBrush(
        colors = if (isDark) {
            listOf(
                Color(0xFF2563EB),
                Color(0xFF7C3AED),
                Color(0xFF0891B2),
                Color(0xFF4F46E5)
            )
        } else {
            listOf(
                Color(0xFF38BDF8),
                Color(0xFF818CF8),
                Color(0xFFC084FC),
                Color(0xFF2DD4BF)
            )
        },
        durationMillis = 3600,
        phaseOffset = 0.08f,
        spanPx = 780f
    )

    val glassPanelColor = if (isDark) {
        Color(0xFF0F172A).copy(alpha = 0.58f)
    } else {
        Color.White.copy(alpha = 0.72f)
    }
    val bannerTextColor = if (isDark) Color(0xFFF8FAFC) else Color(0xFF0F172A)
    val bannerSubtleTextColor = if (isDark) Color(0xFFE2E8F0) else Color(0xFF1E293B)

    LazyColumn(
        modifier = modifier.fillMaxSize(),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        item {
            Text(
                text = "Синтез компонентов",
                style = MaterialTheme.typography.headlineSmall,
                fontWeight = FontWeight.Bold
            )
        }

        item {
            Card(
                modifier = Modifier.fillMaxWidth(),
                shape = RoundedCornerShape(16.dp),
                border = BorderStroke(
                    width = 1.5.dp,
                    color = if (isDark) Color(0xFF7DD3FC).copy(alpha = 0.65f)
                    else Color.White.copy(alpha = 0.85f)
                ),
                colors = CardDefaults.cardColors(
                    containerColor = Color.Transparent
                )
            ) {
                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .background(vibrantBannerBrush)
                        .padding(10.dp)
                ) {
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(12.dp))
                            .background(glassPanelColor)
                            .padding(14.dp),
                        verticalArrangement = Arrangement.spacedBy(10.dp)
                    ) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(8.dp)
                            ) {
                                Box(
                                    modifier = Modifier
                                        .size(28.dp)
                                        .clip(CircleShape)
                                        .background(
                                            Brush.linearGradient(
                                                colors = listOf(Color(0xFF38BDF8), Color(0xFFA855F7))
                                            )
                                        ),
                                    contentAlignment = Alignment.Center
                                ) {
                                    Icon(
                                        imageVector = Icons.Default.Bolt,
                                        contentDescription = null,
                                        tint = Color.White,
                                        modifier = Modifier.size(16.dp)
                                    )
                                }
                                Text(
                                    text = "Энерго-импульсы: ${state.currency}",
                                    style = MaterialTheme.typography.titleMedium,
                                    fontWeight = FontWeight.Bold,
                                    color = bannerTextColor
                                )
                            }

                            Text(
                                text = "Осколки: ${state.shards}",
                                style = MaterialTheme.typography.bodyMedium,
                                fontWeight = FontWeight.SemiBold,
                                color = bannerSubtleTextColor
                            )
                        }

                        if (state.beginnerFreePulls > 0) {
                            Surface(
                                shape = MaterialTheme.shapes.small,
                                color = MaterialTheme.colorScheme.primaryContainer.copy(alpha = 0.92f)
                            ) {
                                Text(
                                    text = "Доступно круток: ${state.beginnerFreePulls}",
                                    style = MaterialTheme.typography.labelMedium,
                                    fontWeight = FontWeight.SemiBold,
                                    color = MaterialTheme.colorScheme.onPrimaryContainer,
                                    modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp)
                                )
                            }
                        }

                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Text(
                                text = "Гарант 5★: ${state.pityCounter} / ${state.hardPity} • Круток: ${state.totalPulls}",
                                style = MaterialTheme.typography.bodySmall,
                                color = bannerSubtleTextColor
                            )
                            Surface(
                                shape = MaterialTheme.shapes.small,
                                color = MaterialTheme.colorScheme.secondaryContainer.copy(alpha = 0.92f)
                            ) {
                                Text(
                                    text = "Открыто: ${state.ownedCounts.size}/${CircuitGachaCatalog.items.size}",
                                    style = MaterialTheme.typography.labelMedium,
                                    color = MaterialTheme.colorScheme.onSecondaryContainer,
                                    modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp)
                                )
                            }
                        }
                    }
                }
            }
        }

        item {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                OutlinedButton(
                    onClick = { GachaController.pullSingle() },
                    enabled = canSingle,
                    modifier = Modifier.weight(1f)
                ) {
                    Text(
                        if (state.beginnerFreePulls >= 1) "Крутить x1"
                        else "Крутить x1 (${state.singlePullCost})"
                    )
                }
                Button(
                    onClick = { GachaController.pullTen() },
                    enabled = canTen,
                    modifier = Modifier.weight(1f)
                ) {
                    Text(
                        if (state.beginnerFreePulls >= 10) "Крутить x10"
                        else "Крутить x10 (${state.tenPullCost})"
                    )
                }
            }
        }

        if (state.lastPulls.isEmpty()) {
            item {
                Card(
                    modifier = Modifier.fillMaxWidth(),
                    colors = CardDefaults.cardColors(
                        containerColor = MaterialTheme.colorScheme.surface
                    )
                ) {
                    Text(
                        text = "Забирайте монетки с молнией за вход по дням и крутите баннер, чтобы собирать компоненты по электротехнике и схемотехнике.",
                        style = MaterialTheme.typography.bodyMedium,
                        modifier = Modifier.padding(16.dp)
                    )
                }
            }
        } else {
            item {
                Text(
                    text = "Результаты последней попытки",
                    style = MaterialTheme.typography.titleMedium,
                    fontWeight = FontWeight.SemiBold
                )
            }

            items(state.lastPulls) { reward ->
                PullRewardCard(reward = reward)
            }
        }
    }
}

@Composable
fun WeeklyLoginScreen(
    modifier: Modifier = Modifier
) {
    val state = GachaController.state
    val nextClaimableDay = GachaController.nextClaimableDay()
    val days1to6 = WeeklyLoginSchedule.filter { !it.isBigReward }
    val day7 = WeeklyLoginSchedule.first { it.isBigReward }

    Column(
        modifier = modifier
            .fillMaxSize()
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        Column {
            Text(
                text = "Ежедневный вход (7 дней)",
                style = MaterialTheme.typography.headlineSmall,
                fontWeight = FontWeight.Bold
            )
            Text(
                text = "Забрано дней: ${state.claimedWeeklyDays.size}/7 • Всего круток: ${state.beginnerFreePulls}",
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )
        }

        Row(
            modifier = Modifier
                .fillMaxWidth()
                .weight(1f),
            horizontalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            Column(
                modifier = Modifier
                    .weight(2f)
                    .fillMaxHeight(),
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                for (rowIndex in 0 until 2) {
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .weight(1f),
                        horizontalArrangement = Arrangement.spacedBy(10.dp)
                    ) {
                        val rowDays = days1to6.subList(rowIndex * 3, rowIndex * 3 + 3)
                        rowDays.forEach { dayItem ->
                            val claimed = state.claimedWeeklyDays.contains(dayItem.day)
                            val canClaim = nextClaimableDay == dayItem.day && !claimed
                            SmallDayCard(
                                dayItem = dayItem,
                                isClaimed = claimed,
                                canClaim = canClaim,
                                onClaim = { GachaController.claimWeeklyDay(dayItem.day) },
                                modifier = Modifier
                                    .weight(1f)
                                    .fillMaxHeight()
                            )
                        }
                    }
                }
            }

            BigDaySevenCard(
                dayItem = day7,
                isClaimed = state.claimedWeeklyDays.contains(day7.day),
                canClaim = nextClaimableDay == day7.day && !state.claimedWeeklyDays.contains(day7.day),
                onClaim = { GachaController.claimWeeklyDay(day7.day) },
                modifier = Modifier
                    .weight(1.05f)
                    .fillMaxHeight()
            )
        }
    }
}

@Composable
private fun rememberIridescentBrush(
    colors: List<Color>,
    durationMillis: Int = 3600,
    phaseOffset: Float = 0f,
    spanPx: Float = 650f
): Brush {
    val transition = rememberInfiniteTransition(label = "iridescent_gradient")
    val rawProgress by transition.animateFloat(
        initialValue = 0f,
        targetValue = 1f,
        animationSpec = infiniteRepeatable(
            animation = tween(durationMillis = durationMillis, easing = FastOutSlowInEasing),
            repeatMode = RepeatMode.Reverse
        ),
        label = "gradient_progress"
    )

    val progress = ((rawProgress + phaseOffset) % 1f).let { if (it < 0f) it + 1f else it }
    val travel = (progress - 0.5f) * spanPx

    return Brush.linearGradient(
        colors = colors,
        start = Offset(x = -spanPx * 0.25f + travel, y = -spanPx * 0.25f + travel),
        end = Offset(x = spanPx * 0.85f + travel, y = spanPx * 0.85f + travel)
    )
}

@Composable
private fun LightningCoinBadge(
    countText: String,
    coinSize: Int,
    iconSize: Int,
    showPrefixX: Boolean = false
) {
    val coinBrush = Brush.linearGradient(
        colors = listOf(Color(0xFF7CE8FF), Color(0xFF8B8CFF), Color(0xFFE08BFF))
    )

    Column(
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.spacedBy(6.dp)
    ) {
        Box(
            modifier = Modifier
                .size(coinSize.dp)
                .clip(CircleShape)
                .background(coinBrush)
                .border(2.dp, Color.White.copy(alpha = 0.85f), CircleShape),
            contentAlignment = Alignment.Center
        ) {
            Box(
                modifier = Modifier
                    .size((coinSize - 8).dp)
                    .clip(CircleShape)
                    .background(Color(0xFF1A1F36).copy(alpha = 0.72f)),
                contentAlignment = Alignment.Center
            ) {
                Icon(
                    imageVector = Icons.Default.Bolt,
                    contentDescription = null,
                    tint = Color(0xFF8EF0FF),
                    modifier = Modifier.size(iconSize.dp)
                )
            }
        }

        Text(
            text = if (showPrefixX) "x$countText" else countText,
            style = if (showPrefixX) MaterialTheme.typography.titleMedium else MaterialTheme.typography.labelLarge,
            fontWeight = FontWeight.ExtraBold,
            color = Color.White,
            maxLines = 1
        )
    }
}

@Composable
private fun SmallDayCard(
    dayItem: WeeklyLoginDay,
    isClaimed: Boolean,
    canClaim: Boolean,
    onClaim: () -> Unit,
    modifier: Modifier = Modifier
) {
    val iridescentGradient = rememberIridescentBrush(
        colors = listOf(
            Color(0xFF3E64FF),
            Color(0xFF6A5AE0),
            Color(0xFF28B5B5),
            Color(0xFF5CE1E6)
        ),
        durationMillis = 3800,
        phaseOffset = (dayItem.day - 1) * 0.12f,
        spanPx = 550f
    )

    Card(
        modifier = modifier,
        shape = RoundedCornerShape(14.dp),
        border = BorderStroke(
            width = if (canClaim) 2.dp else 1.dp,
            color = if (canClaim) Color(0xFFA5F3FC) else Color.White.copy(alpha = 0.35f)
        ),
        colors = CardDefaults.cardColors(containerColor = Color.Transparent)
    ) {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .background(iridescentGradient)
                .padding(8.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.SpaceBetween
        ) {
            Text(
                text = "День ${dayItem.day}",
                style = MaterialTheme.typography.labelLarge,
                fontWeight = FontWeight.Bold,
                color = Color.White,
                maxLines = 1
            )

            Box(
                modifier = Modifier.weight(1f),
                contentAlignment = Alignment.Center
            ) {
                LightningCoinBadge(
                    countText = "${dayItem.pullsReward}",
                    coinSize = 38,
                    iconSize = 20,
                    showPrefixX = false
                )
            }

            Row(
                horizontalArrangement = Arrangement.spacedBy(2.dp),
                modifier = Modifier.padding(bottom = 4.dp)
            ) {
                repeat(4) {
                    Icon(
                        imageVector = Icons.Default.Star,
                        contentDescription = null,
                        tint = Color(0xFFE0F7FA),
                        modifier = Modifier.size(11.dp)
                    )
                }
            }

            Surface(
                onClick = onClaim,
                enabled = canClaim,
                shape = RoundedCornerShape(50),
                color = when {
                    isClaimed -> Color.White.copy(alpha = 0.35f)
                    canClaim -> Color.White
                    else -> Color.White.copy(alpha = 0.65f)
                },
                modifier = Modifier.fillMaxWidth()
            ) {
                Row(
                    modifier = Modifier.padding(vertical = 5.dp),
                    horizontalArrangement = Arrangement.Center,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Icon(
                        imageVector = if (isClaimed) Icons.Default.Check else Icons.Default.ArrowDownward,
                        contentDescription = null,
                        tint = Color(0xFF15192B),
                        modifier = Modifier.size(13.dp)
                    )
                    Spacer(modifier = Modifier.size(3.dp))
                    Text(
                        text = if (isClaimed) "Взято" else "Забрать",
                        style = MaterialTheme.typography.labelSmall,
                        fontWeight = FontWeight.Bold,
                        color = Color(0xFF15192B),
                        maxLines = 1
                    )
                }
            }
        }
    }
}

@Composable
private fun BigDaySevenCard(
    dayItem: WeeklyLoginDay,
    isClaimed: Boolean,
    canClaim: Boolean,
    onClaim: () -> Unit,
    modifier: Modifier = Modifier
) {
    val iridescentGrandGradient = rememberIridescentBrush(
        colors = listOf(
            Color(0xFF5B3DF5),
            Color(0xFF9C42F5),
            Color(0xFF00C2D1),
            Color(0xFF8EF0FF)
        ),
        durationMillis = 3200,
        phaseOffset = 0.25f,
        spanPx = 850f
    )

    Card(
        modifier = modifier,
        shape = RoundedCornerShape(14.dp),
        border = BorderStroke(
            width = if (canClaim) 2.5.dp else 1.5.dp,
            color = if (canClaim) Color(0xFFCFFAFE) else Color.White.copy(alpha = 0.45f)
        ),
        colors = CardDefaults.cardColors(containerColor = Color.Transparent)
    ) {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .background(iridescentGrandGradient)
                .padding(10.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.SpaceBetween
        ) {
            Text(
                text = "День ${dayItem.day}",
                style = MaterialTheme.typography.titleMedium,
                fontWeight = FontWeight.Bold,
                color = Color.White,
                maxLines = 1
            )

            Box(
                modifier = Modifier.weight(1f),
                contentAlignment = Alignment.Center
            ) {
                Column(horizontalAlignment = Alignment.CenterHorizontally) {
                    LightningCoinBadge(
                        countText = "${dayItem.pullsReward}",
                        coinSize = 60,
                        iconSize = 32,
                        showPrefixX = true
                    )

                    Spacer(modifier = Modifier.height(10.dp))

                    Row(horizontalArrangement = Arrangement.spacedBy(3.dp)) {
                        repeat(5) {
                            Icon(
                                imageVector = Icons.Default.Star,
                                contentDescription = null,
                                tint = Color(0xFFE0F7FA),
                                modifier = Modifier.size(15.dp)
                            )
                        }
                    }
                }
            }

            Surface(
                onClick = onClaim,
                enabled = canClaim,
                shape = RoundedCornerShape(50),
                color = when {
                    isClaimed -> Color.White.copy(alpha = 0.35f)
                    canClaim -> Color.White
                    else -> Color.White.copy(alpha = 0.65f)
                },
                modifier = Modifier.fillMaxWidth()
            ) {
                Row(
                    modifier = Modifier.padding(vertical = 8.dp),
                    horizontalArrangement = Arrangement.Center,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Icon(
                        imageVector = if (isClaimed) Icons.Default.Check else Icons.Default.ArrowDownward,
                        contentDescription = null,
                        tint = Color(0xFF15192B),
                        modifier = Modifier.size(15.dp)
                    )
                    Spacer(modifier = Modifier.size(4.dp))
                    Text(
                        text = if (isClaimed) "Взято" else "Забрать",
                        style = MaterialTheme.typography.labelMedium,
                        fontWeight = FontWeight.Bold,
                        color = Color(0xFF15192B),
                        maxLines = 1
                    )
                }
            }
        }
    }
}

@Composable
fun GachaCollectionScreen(
    modifier: Modifier = Modifier
) {
    val state = GachaController.state

    LazyColumn(
        modifier = modifier.fillMaxSize(),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        item {
            Text(
                text = "Компоненты (${state.ownedCounts.size}/${CircuitGachaCatalog.items.size})",
                style = MaterialTheme.typography.headlineSmall,
                fontWeight = FontWeight.Bold
            )
        }

        items(CircuitGachaCatalog.items, key = { it.id }) { item ->
            val count = state.ownedCounts[item.id] ?: 0
            CatalogItemCard(item = item, ownedCount = count)
        }
    }
}

@Composable
private fun PullRewardCard(reward: PullReward) {
    val color = reward.item.rarity.accentColor
    Card(
        modifier = Modifier.fillMaxWidth(),
        border = BorderStroke(1.5.dp, color.copy(alpha = 0.85f)),
        colors = CardDefaults.cardColors(
            containerColor = MaterialTheme.colorScheme.surface
        )
    ) {
        Column(
            modifier = Modifier.padding(14.dp),
            verticalArrangement = Arrangement.spacedBy(4.dp)
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text(
                    text = reward.item.rarity.label,
                    style = MaterialTheme.typography.labelLarge,
                    fontWeight = FontWeight.Bold,
                    color = color
                )
                Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    if (reward.isNew) {
                        Surface(
                            shape = MaterialTheme.shapes.small,
                            color = MaterialTheme.colorScheme.primaryContainer
                        ) {
                            Text(
                                text = "НОВЫЙ",
                                style = MaterialTheme.typography.labelSmall,
                                fontWeight = FontWeight.Bold,
                                color = MaterialTheme.colorScheme.onPrimaryContainer,
                                modifier = Modifier.padding(horizontal = 6.dp, vertical = 2.dp)
                            )
                        }
                    } else if (reward.duplicateShards > 0) {
                        Text(
                            text = "+${reward.duplicateShards} осколков",
                            style = MaterialTheme.typography.labelSmall,
                            color = MaterialTheme.colorScheme.secondary
                        )
                    }
                }
            }

            Text(
                text = "${reward.item.name} (${reward.item.shortCode})",
                style = MaterialTheme.typography.titleSmall,
                fontWeight = FontWeight.Bold
            )
            Text(
                text = "${reward.item.category.title} • ${reward.item.specSummary}",
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.primary
            )
            Text(
                text = reward.item.loreNote,
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )
        }
    }
}

@Composable
private fun CatalogItemCard(
    item: GachaPartItem,
    ownedCount: Int
) {
    val unlocked = ownedCount > 0
    Card(
        modifier = Modifier.fillMaxWidth(),
        border = BorderStroke(
            width = 1.dp,
            color = if (unlocked) item.rarity.accentColor.copy(alpha = 0.7f)
            else MaterialTheme.colorScheme.outlineVariant
        ),
        colors = CardDefaults.cardColors(
            containerColor = if (unlocked) MaterialTheme.colorScheme.surface
            else MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.4f)
        )
    ) {
        Column(
            modifier = Modifier.padding(14.dp),
            verticalArrangement = Arrangement.spacedBy(4.dp)
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween
            ) {
                Text(
                    text = item.rarity.label,
                    style = MaterialTheme.typography.labelMedium,
                    fontWeight = FontWeight.Bold,
                    color = item.rarity.accentColor
                )
                Text(
                    text = if (unlocked) "В наличии: x$ownedCount" else "Не открыто",
                    style = MaterialTheme.typography.labelMedium,
                    color = if (unlocked) MaterialTheme.colorScheme.primary
                    else MaterialTheme.colorScheme.onSurfaceVariant
                )
            }
            Text(
                text = item.name,
                style = MaterialTheme.typography.titleSmall,
                fontWeight = FontWeight.SemiBold
            )
            Text(
                text = "${item.category.title} • ${item.specSummary}",
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )
            Text(
                text = item.loreNote,
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )
        }
    }
}