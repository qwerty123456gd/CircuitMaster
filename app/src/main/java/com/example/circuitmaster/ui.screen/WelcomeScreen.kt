package com.example.circuitmaster.ui.screen

import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.background
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.MaterialTheme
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
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp

@Composable
private fun rememberWelcomeIridescentBrush(
    colors: List<Color>,
    durationMillis: Int = 3600,
    spanPx: Float = 1200f
): Brush {
    val transition = rememberInfiniteTransition(label = "welcome_iridescent")
    val progress by transition.animateFloat(
        initialValue = 0f,
        targetValue = 1f,
        animationSpec = infiniteRepeatable(
            animation = tween(durationMillis = durationMillis, easing = FastOutSlowInEasing),
            repeatMode = RepeatMode.Reverse
        ),
        label = "welcome_gradient_progress"
    )

    val travel = (progress - 0.5f) * spanPx

    return Brush.linearGradient(
        colors = colors,
        start = Offset(x = -spanPx * 0.25f + travel, y = -spanPx * 0.25f + travel),
        end = Offset(x = spanPx * 0.95f + travel, y = spanPx * 0.95f + travel)
    )
}

@Composable
fun WelcomeScreen(onStartClicked: () -> Unit) {
    val isDark = isSystemInDarkTheme()

    val backgroundBrush = rememberWelcomeIridescentBrush(
        colors = if (isDark) {
            listOf(
                Color(0xFF1D4ED8),
                Color(0xFF6D28D9),
                Color(0xFF0E7490),
                Color(0xFF4338CA)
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
        spanPx = 1200f
    )

    val textPlateColor = if (isDark) {
        Color(0xFF0F172A).copy(alpha = 0.62f)
    } else {
        Color.White.copy(alpha = 0.78f)
    }
    val titleColor = if (isDark) Color(0xFF93C5FD) else Color(0xFF0F172A)
    val subtitleColor = if (isDark) Color(0xFFF1F5F9) else Color(0xFF1E293B)

    Surface(
        modifier = Modifier.fillMaxSize(),
        color = Color.Transparent
    ) {
        Box(
            modifier = Modifier
                .fillMaxSize()
                .background(backgroundBrush)
                .padding(24.dp),
            contentAlignment = Alignment.Center
        ) {
            Column(
                modifier = Modifier.fillMaxWidth(),
                verticalArrangement = Arrangement.Center,
                horizontalAlignment = Alignment.CenterHorizontally
            ) {
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(20.dp))
                        .background(textPlateColor)
                        .padding(horizontal = 20.dp, vertical = 22.dp),
                    horizontalAlignment = Alignment.CenterHorizontally
                ) {
                    Text(
                        text = "CircuitMaster",
                        style = MaterialTheme.typography.headlineLarge,
                        fontWeight = FontWeight.Bold,
                        color = titleColor
                    )
                    Spacer(modifier = Modifier.height(8.dp))
                    Text(
                        text = "Электротехника и электроника",
                        style = MaterialTheme.typography.titleMedium,
                        color = subtitleColor,
                        textAlign = TextAlign.Center
                    )
                }

                Spacer(modifier = Modifier.height(28.dp))

                Button(
                    onClick = onStartClicked,
                    modifier = Modifier.fillMaxWidth(0.72f),
                    colors = ButtonDefaults.buttonColors(
                        containerColor = if (isDark) Color(0xFF38BDF8) else Color(0xFF1565C0),
                        contentColor = if (isDark) Color(0xFF0B1120) else Color.White
                    )
                ) {
                    Text(
                        text = "Начать обучение",
                        fontWeight = FontWeight.SemiBold
                    )
                }
            }
        }
    }
}