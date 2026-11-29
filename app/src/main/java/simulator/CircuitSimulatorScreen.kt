package com.example.circuitmaster.simulator

import androidx.compose.animation.animateColorAsState
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.Bolt
import androidx.compose.material.icons.filled.Delete
import androidx.compose.material.icons.filled.Edit
import androidx.compose.material.icons.filled.Lightbulb
import androidx.compose.material.icons.filled.Power
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.material3.AssistChip
import androidx.compose.material3.AssistChipDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import java.util.UUID

@Composable
fun CircuitSimulatorScreen(
    modifier: Modifier = Modifier
) {
    val initialPreset = remember { CircuitPresets.ledWithResistor() }
    var components by remember { mutableStateOf(initialPreset.first) }
    var wires by remember { mutableStateOf(initialPreset.second) }

    var selectedTool by remember { mutableStateOf(EditorTool.PLACE) }
    var selectedComponentType by remember { mutableStateOf(ComponentType.RESISTOR_220) }
    var selectedWireStart by remember { mutableStateOf<GridCell?>(null) }

    val report = remember(components, wires) {
        CircuitSolver.solve(components, wires)
    }

    Column(
        modifier = modifier
            .fillMaxSize()
            .background(MaterialTheme.colorScheme.background)
            .padding(16.dp)
            .verticalScroll(rememberScrollState()),
        verticalArrangement = Arrangement.spacedBy(16.dp)
    ) {
        // Заголовок экрана
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Column {
                Text(
                    text = "Интерактивный симулятор",
                    style = MaterialTheme.typography.titleLarge,
                    fontWeight = FontWeight.Bold,
                    color = MaterialTheme.colorScheme.onBackground
                )
                Text(
                    text = "Собирайте и анализируйте электрические цепи",
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
            }
            Icon(
                imageVector = Icons.Default.Bolt,
                contentDescription = null,
                tint = MaterialTheme.colorScheme.primary,
                modifier = Modifier.size(32.dp)
            )
        }

        // Кнопки готовых схем (Preset Chips)
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .horizontalScroll(rememberScrollState()),
            horizontalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            AssistChip(
                onClick = {
                    val preset = CircuitPresets.ledWithResistor()
                    components = preset.first
                    wires = preset.second
                    selectedWireStart = null
                },
                label = { Text("LED + Резистор") },
                leadingIcon = {
                    Icon(
                        imageVector = Icons.Default.Lightbulb,
                        contentDescription = null,
                        modifier = Modifier.size(18.dp)
                    )
                }
            )
            AssistChip(
                onClick = {
                    val preset = CircuitPresets.voltageDividerDemo()
                    components = preset.first
                    wires = preset.second
                    selectedWireStart = null
                },
                label = { Text("Делитель напряжения") },
                leadingIcon = {
                    Icon(
                        imageVector = Icons.Default.Power,
                        contentDescription = null,
                        modifier = Modifier.size(18.dp)
                    )
                }
            )
            AssistChip(
                onClick = {
                    components = emptyList()
                    wires = emptyList()
                    selectedWireStart = null
                },
                label = { Text("Очистить") },
                leadingIcon = {
                    Icon(
                        imageVector = Icons.Default.Refresh,
                        contentDescription = null,
                        modifier = Modifier.size(18.dp)
                    )
                },
                colors = AssistChipDefaults.assistChipColors(
                    labelColor = MaterialTheme.colorScheme.error,
                    leadingIconContentColor = MaterialTheme.colorScheme.error
                )
            )
        }

        // Выбор режима/инструмента
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            EditorTool.entries.forEach { tool ->
                FilterChip(
                    selected = selectedTool == tool,
                    onClick = {
                        selectedTool = tool
                        selectedWireStart = null
                    },
                    label = { Text(tool.label) },
                    leadingIcon = {
                        val icon = when (tool) {
                            EditorTool.PLACE -> Icons.Default.Add
                            EditorTool.WIRE -> Icons.Default.Edit
                            EditorTool.TOGGLE_OR_ERASE -> Icons.Default.Delete
                        }
                        Icon(imageVector = icon, contentDescription = null, modifier = Modifier.size(16.dp))
                    },
                    modifier = Modifier.weight(1f)
                )
            }
        }

        // Если выбран инструмент "Деталь" - показываем список доступных элементов
        if (selectedTool == EditorTool.PLACE) {
            Column {
                Text(
                    text = "Выберите элемент для установки:",
                    style = MaterialTheme.typography.labelMedium,
                    color = MaterialTheme.colorScheme.primary,
                    modifier = Modifier.padding(bottom = 6.dp)
                )
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .horizontalScroll(rememberScrollState()),
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    ComponentType.entries.forEach { type ->
                        FilterChip(
                            selected = selectedComponentType == type,
                            onClick = { selectedComponentType = type },
                            label = { Text(type.title) }
                        )
                    }
                }
            }
        } else if (selectedTool == EditorTool.WIRE) {
            Surface(
                color = MaterialTheme.colorScheme.secondaryContainer,
                shape = RoundedCornerShape(8.dp),
                modifier = Modifier.fillMaxWidth()
            ) {
                Text(
                    text = if (selectedWireStart == null)
                        "Нажмите на первую клетку для прокладки провода"
                    else
                        "Нажмите на соседнюю клетку, чтобы провести провод",
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSecondaryContainer,
                    modifier = Modifier.padding(8.dp),
                    textAlign = TextAlign.Center
                )
            }
        }

        // Поле взаимодействия — Сетка 5x5
        Card(
            modifier = Modifier.fillMaxWidth(),
            colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceVariant),
            elevation = CardDefaults.cardElevation(defaultElevation = 2.dp)
        ) {
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .aspectRatio(1f)
                    .padding(12.dp)
            ) {
                // Отрисовка проводов
                val wireColor = MaterialTheme.colorScheme.primary
                val wireActiveColor = if (report.isLoopComplete && !report.isShortCircuit) Color(0xFF4CAF50) else wireColor
                val activeWireColor = if (report.isShortCircuit) Color(0xFFF44336) else wireActiveColor

                Canvas(modifier = Modifier.fillMaxSize()) {
                    val cellSize = size.width / 5f

                    wires.forEach { wire ->
                        val startX = wire.a.col * cellSize + cellSize / 2f
                        val startY = wire.a.row * cellSize + cellSize / 2f
                        val endX = wire.b.col * cellSize + cellSize / 2f
                        val endY = wire.b.row * cellSize + cellSize / 2f

                        drawLine(
                            color = activeWireColor,
                            start = Offset(startX, startY),
                            end = Offset(endX, endY),
                            strokeWidth = 6.dp.toPx(),
                            cap = StrokeCap.Round
                        )
                    }
                }

                // Сетка клеток (5x5)
                Column(modifier = Modifier.fillMaxSize()) {
                    for (row in 0 until 5) {
                        Row(
                            modifier = Modifier
                                .weight(1f)
                                .fillMaxWidth()
                        ) {
                            for (col in 0 until 5) {
                                val cell = GridCell(row, col)
                                val comp = components.find { it.cell == cell }
                                val isWireStart = selectedWireStart == cell

                                Box(
                                    modifier = Modifier
                                        .weight(1f)
                                        .fillMaxSize()
                                        .padding(3.dp)
                                        .clip(RoundedCornerShape(8.dp))
                                        .background(
                                            when {
                                                isWireStart -> MaterialTheme.colorScheme.tertiaryContainer
                                                comp != null -> MaterialTheme.colorScheme.surface
                                                else -> MaterialTheme.colorScheme.surface.copy(alpha = 0.4f)
                                            }
                                        )
                                        .border(
                                            width = if (isWireStart) 2.dp else 1.dp,
                                            color = if (isWireStart) MaterialTheme.colorScheme.tertiary
                                            else MaterialTheme.colorScheme.outline.copy(alpha = 0.3f),
                                            shape = RoundedCornerShape(8.dp)
                                        )
                                        .clickable {
                                            when (selectedTool) {
                                                EditorTool.PLACE -> {
                                                    // Установка детали
                                                    components = components.filter { it.cell != cell } +
                                                            PlacedComponent(UUID.randomUUID().toString(), selectedComponentType, cell)
                                                }
                                                EditorTool.WIRE -> {
                                                    val start = selectedWireStart
                                                    if (start == null) {
                                                        selectedWireStart = cell
                                                    } else if (start == cell) {
                                                        selectedWireStart = null
                                                    } else if (start.isAdjacentTo(cell)) {
                                                        val existingWire = wires.find { it.connects(start, cell) }
                                                        wires = if (existingWire != null) {
                                                            wires - existingWire
                                                        } else {
                                                            wires + WireConnection(start, cell)
                                                        }
                                                        selectedWireStart = null
                                                    } else {
                                                        selectedWireStart = cell
                                                    }
                                                }
                                                EditorTool.TOGGLE_OR_ERASE -> {
                                                    if (comp != null) {
                                                        if (comp.type.isSwitch) {
                                                            // Переключить тумблер
                                                            components = components.map {
                                                                if (it.id == comp.id) it.copy(isClosed = !it.isClosed) else it
                                                            }
                                                        } else {
                                                            // Удалить деталь
                                                            components = components.filter { it.id != comp.id }
                                                            wires = wires.filter { it.a != cell && it.b != cell }
                                                        }
                                                    } else {
                                                        // Удалить связанные провода
                                                        wires = wires.filter { it.a != cell && it.b != cell }
                                                    }
                                                }
                                            }
                                        },
                                    contentAlignment = Alignment.Center
                                ) {
                                    if (comp != null) {
                                        Column(
                                            horizontalAlignment = Alignment.CenterHorizontally,
                                            verticalArrangement = Arrangement.Center
                                        ) {
                                            val isLedGlowing = comp.type.isLed && report.ledBrightness > 0f
                                            val ledColor by animateColorAsState(
                                                if (isLedGlowing) Color(0xFFFF5252) else MaterialTheme.colorScheme.onSurface
                                            )

                                            if (comp.type.isLed) {
                                                Box(
                                                    modifier = Modifier
                                                        .size(24.dp)
                                                        .shadow(
                                                            elevation = if (isLedGlowing) 8.dp else 0.dp,
                                                            shape = CircleShape,
                                                            spotColor = Color(0xFFFF5252)
                                                        )
                                                        .background(
                                                            if (isLedGlowing) Color(0xFFFF5252) else MaterialTheme.colorScheme.surfaceVariant,
                                                            CircleShape
                                                        ),
                                                    contentAlignment = Alignment.Center
                                                ) {
                                                    Icon(
                                                        imageVector = Icons.Default.Lightbulb,
                                                        contentDescription = null,
                                                        tint = if (isLedGlowing) Color.White else MaterialTheme.colorScheme.onSurfaceVariant,
                                                        modifier = Modifier.size(16.dp)
                                                    )
                                                }
                                            } else {
                                                Text(
                                                    text = comp.type.shortLabel,
                                                    style = MaterialTheme.typography.labelLarge,
                                                    fontWeight = FontWeight.Bold,
                                                    color = ledColor
                                                )
                                            }

                                            if (comp.type.isSwitch) {
                                                Text(
                                                    text = if (comp.isClosed) "[ВКЛ]" else "[ВЫКЛ]",
                                                    style = MaterialTheme.typography.labelSmall,
                                                    color = if (comp.isClosed) Color(0xFF4CAF50) else Color(0xFFF44336),
                                                    fontSize = 9.sp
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

        // Панель отчета симуляции (Simulation Report Card)
        val containerColor = when {
            report.isShortCircuit -> MaterialTheme.colorScheme.errorContainer
            report.isLoopComplete -> MaterialTheme.colorScheme.primaryContainer
            else -> MaterialTheme.colorScheme.surfaceContainerHigh
        }

        val contentColor = when {
            report.isShortCircuit -> MaterialTheme.colorScheme.onErrorContainer
            report.isLoopComplete -> MaterialTheme.colorScheme.onPrimaryContainer
            else -> MaterialTheme.colorScheme.onSurface
        }

        Card(
            modifier = Modifier.fillMaxWidth(),
            colors = CardDefaults.cardColors(containerColor = containerColor)
        ) {
            Column(
                modifier = Modifier.padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(
                        text = report.statusText,
                        style = MaterialTheme.typography.titleMedium,
                        fontWeight = FontWeight.Bold,
                        color = contentColor
                    )
                    if (report.ledBrightness > 0f) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Icon(
                                imageVector = Icons.Default.Lightbulb,
                                contentDescription = null,
                                tint = Color(0xFFFFC107),
                                modifier = Modifier.size(20.dp)
                            )
                            Spacer(modifier = Modifier.width(4.dp))
                            Text(
                                text = "Светится",
                                style = MaterialTheme.typography.labelMedium,
                                color = contentColor
                            )
                        }
                    }
                }

                Text(
                    text = report.explanation,
                    style = MaterialTheme.typography.bodyMedium,
                    color = contentColor.copy(alpha = 0.9f)
                )
            }
        }
    }
}