package com.example.circuitmaster.simulator

import kotlin.math.max

object CircuitSolver {

    fun solve(
        components: List<PlacedComponent>,
        wires: List<WireConnection>
    ): SimulationReport {
        val sources = components.filter { it.type.isSource }
        val grounds = components.filter { it.type.isGround }

        if (sources.isEmpty() || grounds.isEmpty()) {
            return SimulationReport(
                isLoopComplete = false,
                isShortCircuit = false,
                totalCurrentMa = 0.0,
                ledBrightness = 0f,
                statusText = "Нужен источник и GND",
                explanation = "Поставьте на сетку источник (9V) и общий провод (GND), затем соедините их проводами."
            )
        }

        val closedComponents = components.filter { !it.type.isSwitch || it.isClosed }
        val adjacency = mutableMapOf<GridCell, MutableSet<GridCell>>()

        fun link(a: GridCell, b: GridCell) {
            adjacency.computeIfAbsent(a) { mutableSetOf() }.add(b)
            adjacency.computeIfAbsent(b) { mutableSetOf() }.add(a)
        }

        wires.forEach { wire ->
            link(wire.a, wire.b)
        }

        // Соседние активные детали соединяются напрямую, кроме разомкнутых ключей
        val openSwitchCells = components
            .filter { it.type.isSwitch && !it.isClosed }
            .map { it.cell }
            .toSet()

        for (first in closedComponents) {
            for (second in closedComponents) {
                if (first.cell != second.cell && first.cell.isAdjacentTo(second.cell)) {
                    if (first.cell !in openSwitchCells && second.cell !in openSwitchCells) {
                        link(first.cell, second.cell)
                    }
                }
            }
        }

        val startCells = sources.map { it.cell }
        val targetCells = grounds.map { it.cell }.toSet()

        val visited = mutableSetOf<GridCell>()
        val queue = ArrayDeque<GridCell>()
        startCells.forEach { cell ->
            visited.add(cell)
            queue.add(cell)
        }

        var reachedGround = false
        while (queue.isNotEmpty()) {
            val current = queue.removeFirst()
            if (current in targetCells) {
                reachedGround = true
            }
            adjacency[current].orEmpty().forEach { next ->
                if (next !in visited) {
                    visited.add(next)
                    queue.add(next)
                }
            }
        }

        if (!reachedGround) {
            return SimulationReport(
                isLoopComplete = false,
                isShortCircuit = false,
                totalCurrentMa = 0.0,
                ledBrightness = 0f,
                statusText = "Цепь разомкнута",
                explanation = "Нет замкнутого пути от источника к GND или ключ находится в положении «разомкнут»."
            )
        }

        val reachableComponents = closedComponents.filter { it.cell in visited }
        val sourceVoltage = sources.sumOf { it.type.voltageDropV }
        val totalResistance = reachableComponents.sumOf { it.type.resistanceOhm }
        val nonSourceVoltageDrop = reachableComponents
            .filter { !it.type.isSource }
            .sumOf { it.type.voltageDropV }

        if (totalResistance <= 1.5) {
            return SimulationReport(
                isLoopComplete = true,
                isShortCircuit = true,
                totalCurrentMa = 9999.0,
                ledBrightness = 0f,
                statusText = "Короткое замыкание!",
                explanation = "В контуре почти нет сопротивления: ток возрастает аварийно. Добавьте резистор в цепь."
            )
        }

        val effectiveVoltage = max(0.0, sourceVoltage - nonSourceVoltageDrop)
        val currentAmp = effectiveVoltage / totalResistance
        val currentMa = currentAmp * 1000.0

        val hasLed = reachableComponents.any { it.type.isLed }
        val brightness = if (hasLed && currentMa > 0.5) {
            (currentMa / 25.0).coerceIn(0.25, 1.0).toFloat()
        } else {
            0f
        }

        val formattedCurrent = String.format("%.1f", currentMa)
        return SimulationReport(
            isLoopComplete = true,
            isShortCircuit = false,
            totalCurrentMa = currentMa,
            ledBrightness = brightness,
            statusText = "Цепь замкнута • I ≈ $formattedCurrent мА",
            explanation = "Эффективное напряжение: ${String.format("%.1f", effectiveVoltage)} В, сопротивление: ${totalResistance.toInt()} Ом."
        )
    }
}