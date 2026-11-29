package com.example.circuitmaster.simulator

import kotlin.math.abs

enum class ComponentType(
    val title: String,
    val shortLabel: String,
    val resistanceOhm: Double = 0.0,
    val voltageDropV: Double = 0.0,
    val isSource: Boolean = false,
    val isGround: Boolean = false,
    val isSwitch: Boolean = false,
    val isLed: Boolean = false
) {
    BATTERY_9V(
        title = "Источник 9 В",
        shortLabel = "9V",
        resistanceOhm = 1.0,
        voltageDropV = 9.0,
        isSource = true
    ),
    RESISTOR_220(
        title = "Резистор 220 Ом",
        shortLabel = "220Ω",
        resistanceOhm = 220.0
    ),
    RESISTOR_1K(
        title = "Резистор 1 кОм",
        shortLabel = "1kΩ",
        resistanceOhm = 1000.0
    ),
    LED_RED(
        title = "Светодиод (2 В)",
        shortLabel = "LED",
        resistanceOhm = 15.0,
        voltageDropV = 2.0,
        isLed = true
    ),
    SWITCH(
        title = "Ключ",
        shortLabel = "SW",
        isSwitch = true
    ),
    GROUND(
        title = "Земля (GND)",
        shortLabel = "GND",
        isGround = true
    )
}

enum class EditorTool(val label: String) {
    PLACE("Деталь"),
    WIRE("Провод"),
    TOGGLE_OR_ERASE("Ключ / Ластик")
}

data class GridCell(
    val row: Int,
    val col: Int
) {
    fun isAdjacentTo(other: GridCell): Boolean {
        return abs(row - other.row) + abs(col - other.col) == 1
    }
}

data class PlacedComponent(
    val id: String,
    val type: ComponentType,
    val cell: GridCell,
    val isClosed: Boolean = true
)

data class WireConnection(
    val a: GridCell,
    val b: GridCell
) {
    fun connects(x: GridCell, y: GridCell): Boolean {
        return (a == x && b == y) || (a == y && b == x)
    }
}

data class SimulationReport(
    val isLoopComplete: Boolean,
    val isShortCircuit: Boolean,
    val totalCurrentMa: Double,
    val ledBrightness: Float,
    val statusText: String,
    val explanation: String
)

object CircuitPresets {
    fun ledWithResistor(): Pair<List<PlacedComponent>, List<WireConnection>> {
        val components = listOf(
            PlacedComponent("bat1", ComponentType.BATTERY_9V, GridCell(0, 1)),
            PlacedComponent("res1", ComponentType.RESISTOR_220, GridCell(0, 3)),
            PlacedComponent("led1", ComponentType.LED_RED, GridCell(2, 4)),
            PlacedComponent("sw1", ComponentType.SWITCH, GridCell(4, 2), isClosed = true),
            PlacedComponent("gnd1", ComponentType.GROUND, GridCell(4, 0))
        )
        val wires = listOf(
            // Верхняя ветка: 9V -> клетка(0,2) -> 220Ω -> клетка(0,4)
            WireConnection(GridCell(0, 1), GridCell(0, 2)),
            WireConnection(GridCell(0, 2), GridCell(0, 3)),
            WireConnection(GridCell(0, 3), GridCell(0, 4)),
            // Правая ветка вниз к светодиоду
            WireConnection(GridCell(0, 4), GridCell(1, 4)),
            WireConnection(GridCell(1, 4), GridCell(2, 4)),
            // Нижняя ветка: светодиод -> (3,4) -> (4,4) -> (4,3) -> ключ -> (4,1) -> GND
            WireConnection(GridCell(2, 4), GridCell(3, 4)),
            WireConnection(GridCell(3, 4), GridCell(4, 4)),
            WireConnection(GridCell(4, 4), GridCell(4, 3)),
            WireConnection(GridCell(4, 3), GridCell(4, 2)),
            WireConnection(GridCell(4, 2), GridCell(4, 1)),
            WireConnection(GridCell(4, 1), GridCell(4, 0)),
            // Левая ветка вверх от GND к 9V
            WireConnection(GridCell(4, 0), GridCell(3, 0)),
            WireConnection(GridCell(3, 0), GridCell(2, 0)),
            WireConnection(GridCell(2, 0), GridCell(1, 0)),
            WireConnection(GridCell(1, 0), GridCell(0, 0)),
            WireConnection(GridCell(0, 0), GridCell(0, 1))
        )
        return components to wires
    }

    fun voltageDividerDemo(): Pair<List<PlacedComponent>, List<WireConnection>> {
        val components = listOf(
            PlacedComponent("bat1", ComponentType.BATTERY_9V, GridCell(0, 1)),
            PlacedComponent("r1", ComponentType.RESISTOR_1K, GridCell(1, 2)),
            PlacedComponent("r2", ComponentType.RESISTOR_1K, GridCell(3, 2)),
            PlacedComponent("gnd1", ComponentType.GROUND, GridCell(4, 1))
        )
        val wires = listOf(
            WireConnection(GridCell(0, 1), GridCell(0, 2)),
            WireConnection(GridCell(0, 2), GridCell(1, 2)),
            WireConnection(GridCell(1, 2), GridCell(2, 2)),
            WireConnection(GridCell(2, 2), GridCell(3, 2)),
            WireConnection(GridCell(3, 2), GridCell(4, 2)),
            WireConnection(GridCell(4, 2), GridCell(4, 1)),
            WireConnection(GridCell(4, 1), GridCell(3, 1)),
            WireConnection(GridCell(3, 1), GridCell(2, 1)),
            WireConnection(GridCell(2, 1), GridCell(1, 1)),
            WireConnection(GridCell(1, 1), GridCell(0, 1))
        )
        return components to wires
    }
}