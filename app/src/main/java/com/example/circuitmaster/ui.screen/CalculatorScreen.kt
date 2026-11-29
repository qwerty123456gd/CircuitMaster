package com.example.circuitmaster.ui.screen

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Backspace
import androidx.compose.material.icons.rounded.KeyboardArrowDown
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.Popup
import kotlin.math.*

private enum class KeypadCellType {
    SCIENTIFIC,
    ACTION,
    OPERATOR,
    NUMBER,
    EQUALS
}

private data class KeypadCell(
    val label: String,
    val type: KeypadCellType,
    val insertToken: String = label
)

@Composable
fun CalculatorScreen() {
    var expression by remember { mutableStateOf("") }
    var displayValue by remember { mutableStateOf("0") }
    var isResultShown by remember { mutableStateOf(false) }

    var isDegMode by remember { mutableStateOf(true) }
    var isSecondMode by remember { mutableStateOf(false) }
    var memoryValue by remember { mutableDoubleStateOf(0.0) }
    var hasMemory by remember { mutableStateOf(false) }

    var showTrigMenu by remember { mutableStateOf(false) }
    var showFuncMenu by remember { mutableStateOf(false) }

    val bgDark = Color(0xFF202020)
    val surfaceDark = Color(0xFF2B2B2B)
    val sciButtonColor = Color(0xFF323232)
    val numButtonColor = Color(0xFF3B3B3B)
    val opButtonColor = Color(0xFF323232)
    val accentEqualsColor = Color(0xFFC89EE6)
    val onAccentEqualsColor = Color(0xFF1E1426)

    fun formatNumber(value: Double): String {
        if (value.isNaN()) return "Ошибка"
        if (value.isInfinite()) return "Переполнение"
        val rounded = round(value * 1e12) / 1e12
        return if (rounded % 1.0 == 0.0 && abs(rounded) < 1e15) {
            rounded.toLong().toString()
        } else {
            rounded.toString().replace(".", ",")
        }
    }

    fun factorial(n: Int): Double {
        if (n < 0 || n > 170) return Double.NaN
        var acc = 1.0
        for (i in 2..n) acc *= i
        return acc
    }

    fun toAngle(x: Double): Double = if (isDegMode) Math.toRadians(x) else x

    fun evaluateExpression(raw: String): Double {
        val cleaned = raw
            .replace("×", "*")
            .replace("÷", "/")
            .replace("−", "-")
            .replace(",", ".")
            .replace("π", Math.PI.toString())
            .replace("e", Math.E.toString())
            .replace("mod", " % ")
            .trim()

        if (cleaned.isEmpty()) return 0.0

        val tokens = tokenize(cleaned)
        val rpn = toRpn(tokens)
        return evalRpn(rpn, ::toAngle, ::factorial)
    }

    fun commitToken(token: String) {
        if (isResultShown) {
            val isDigitOrConstOrFunc = token.firstOrNull()?.isDigit() == true ||
                    token in listOf("π", "e", "(", "sin(", "cos(", "tan(", "cot(", "sec(", "csc(", "sinh(", "cosh(", "tanh(", "asin(", "acos(", "atan(", "abs(", "floor(", "ceil(", "√(")
            if (isDigitOrConstOrFunc) {
                expression = ""
                displayValue = "0"
            }
            isResultShown = false
        }

        val appended = when (token) {
            "x²" -> if (expression.isEmpty()) "(${displayValue.replace(",", ".")})^2" else "($expression)^2"
            "1/x" -> if (expression.isEmpty()) "1/(${displayValue.replace(",", ".")})" else "1/($expression)"
            "xʸ" -> if (expression.isEmpty()) "${displayValue.replace(",", ".")}^" else "$expression^"
            "10ˣ" -> "${expression}10^("
            "exp" -> "${expression}exp("
            "²√x" -> "${expression}√("
            "n!" -> if (expression.isEmpty()) "${displayValue.replace(",", ".")}!" else "($expression)!"
            "+/-" -> {
                if (expression.isEmpty()) {
                    if (displayValue == "0") "0"
                    else if (displayValue.startsWith("-")) displayValue.removePrefix("-")
                    else "-$displayValue"
                } else {
                    if (expression.startsWith("-")) expression.removePrefix("-") else "-($expression)"
                }
            }
            else -> expression + token
        }

        if (token == "+/-" && expression.isEmpty()) {
            displayValue = appended
            return
        }

        expression = appended
        displayValue = expression.replace(".", ",")
    }

    fun handleClear() {
        expression = ""
        displayValue = "0"
        isResultShown = false
    }

    fun handleBackspace() {
        if (isResultShown) {
            handleClear()
            return
        }
        if (expression.isEmpty()) {
            displayValue = "0"
            return
        }
        val prefixes = listOf(
            "asin(", "acos(", "atan(", "sinh(", "cosh(", "tanh(",
            "floor(", "ceil(", "abs(", "sin(", "cos(", "tan(",
            "cot(", "sec(", "csc(", "log(", "ln(", "exp(", "√(", "10^("
        )
        val matched = prefixes.firstOrNull { expression.endsWith(it) }
        expression = if (matched != null) {
            expression.dropLast(matched.length)
        } else {
            expression.dropLast(1)
        }
        displayValue = if (expression.isEmpty()) "0" else expression.replace(".", ",")
    }

    fun handleEquals() {
        val target = if (expression.isNotEmpty()) expression else displayValue.replace(",", ".")
        val value = try {
            evaluateExpression(target)
        } catch (_: Exception) {
            Double.NaN
        }
        val formatted = formatNumber(value)
        displayValue = formatted
        if (formatted != "Ошибка" && formatted != "Переполнение") {
            expression = formatted.replace(",", ".")
            isResultShown = true
        }
    }

    fun currentDisplayAsDouble(): Double {
        if (expression.isNotEmpty()) {
            val evaluated = try {
                evaluateExpression(expression)
            } catch (_: Exception) {
                Double.NaN
            }
            if (!evaluated.isNaN() && !evaluated.isInfinite()) return evaluated
        }
        return displayValue.replace(",", ".").toDoubleOrNull() ?: 0.0
    }

    val rows = remember(isSecondMode) {
        listOf(
            listOf(
                KeypadCell("2ⁿᵈ", KeypadCellType.SCIENTIFIC),
                KeypadCell("π", KeypadCellType.SCIENTIFIC, "π"),
                KeypadCell("e", KeypadCellType.SCIENTIFIC, "e"),
                KeypadCell("C", KeypadCellType.ACTION),
                KeypadCell("⌫", KeypadCellType.ACTION)
            ),
            listOf(
                KeypadCell(if (isSecondMode) "x³" else "x²", KeypadCellType.SCIENTIFIC, if (isSecondMode) "x³" else "x²"),
                KeypadCell("1/x", KeypadCellType.SCIENTIFIC, "1/x"),
                KeypadCell("|x|", KeypadCellType.SCIENTIFIC, "abs("),
                KeypadCell("exp", KeypadCellType.SCIENTIFIC, "exp"),
                KeypadCell("mod", KeypadCellType.SCIENTIFIC, "mod")
            ),
            listOf(
                KeypadCell(if (isSecondMode) "³√x" else "²√x", KeypadCellType.SCIENTIFIC, if (isSecondMode) "cbrt(" else "²√x"),
                KeypadCell("(", KeypadCellType.SCIENTIFIC, "("),
                KeypadCell(")", KeypadCellType.SCIENTIFIC, ")"),
                KeypadCell("n!", KeypadCellType.SCIENTIFIC, "n!"),
                KeypadCell("÷", KeypadCellType.OPERATOR, "÷")
            ),
            listOf(
                KeypadCell(if (isSecondMode) "ʸ√x" else "xʸ", KeypadCellType.SCIENTIFIC, if (isSecondMode) "yroot(" else "xʸ"),
                KeypadCell("7", KeypadCellType.NUMBER, "7"),
                KeypadCell("8", KeypadCellType.NUMBER, "8"),
                KeypadCell("9", KeypadCellType.NUMBER, "9"),
                KeypadCell("×", KeypadCellType.OPERATOR, "×")
            ),
            listOf(
                KeypadCell(if (isSecondMode) "2ˣ" else "10ˣ", KeypadCellType.SCIENTIFIC, if (isSecondMode) "2^(" else "10ˣ"),
                KeypadCell("4", KeypadCellType.NUMBER, "4"),
                KeypadCell("5", KeypadCellType.NUMBER, "5"),
                KeypadCell("6", KeypadCellType.NUMBER, "6"),
                KeypadCell("-", KeypadCellType.OPERATOR, "-")
            ),
            listOf(
                KeypadCell(if (isSecondMode) "logᵧx" else "log", KeypadCellType.SCIENTIFIC, "log("),
                KeypadCell("1", KeypadCellType.NUMBER, "1"),
                KeypadCell("2", KeypadCellType.NUMBER, "2"),
                KeypadCell("3", KeypadCellType.NUMBER, "3"),
                KeypadCell("+", KeypadCellType.OPERATOR, "+")
            ),
            listOf(
                KeypadCell(if (isSecondMode) "eˣ" else "ln", KeypadCellType.SCIENTIFIC, if (isSecondMode) "exp(" else "ln("),
                KeypadCell("+/-", KeypadCellType.NUMBER, "+/-"),
                KeypadCell("0", KeypadCellType.NUMBER, "0"),
                KeypadCell(",", KeypadCellType.NUMBER, ","),
                KeypadCell("=", KeypadCellType.EQUALS, "=")
            )
        )
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(bgDark)
            .padding(horizontal = 4.dp, vertical = 4.dp)
    ) {
        // Экран ввода / вывода
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .weight(1.35f)
                .padding(horizontal = 12.dp, vertical = 6.dp),
            verticalArrangement = Arrangement.Bottom,
            horizontalAlignment = Alignment.End
        ) {
            if (isResultShown && expression.isNotEmpty()) {
                Text(
                    text = expression.replace(".", ","),
                    color = Color(0xFFA0A0A0),
                    fontSize = 15.sp,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis
                )
            }
            Text(
                text = displayValue,
                color = Color.White,
                fontSize = when {
                    displayValue.length > 12 -> 32.sp
                    displayValue.length > 8 -> 40.sp
                    else -> 48.sp
                },
                fontWeight = FontWeight.SemiBold,
                textAlign = TextAlign.End,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis
            )
        }

        // Режим углов DEG / RAD и F-E
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 8.dp, vertical = 2.dp),
            horizontalArrangement = Arrangement.spacedBy(8.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            Box(
                modifier = Modifier
                    .clip(RoundedCornerShape(4.dp))
                    .clickable { isDegMode = !isDegMode }
                    .padding(horizontal = 8.dp, vertical = 6.dp)
            ) {
                Text(
                    text = if (isDegMode) "DEG" else "RAD",
                    color = Color.White,
                    fontSize = 13.sp,
                    fontWeight = FontWeight.Medium
                )
            }
            Box(
                modifier = Modifier
                    .clip(RoundedCornerShape(4.dp))
                    .clickable {
                        val v = currentDisplayAsDouble()
                        displayValue = String.format("%.6e", v).replace(".", ",")
                        isResultShown = true
                    }
                    .padding(horizontal = 8.dp, vertical = 6.dp)
            ) {
                Text(
                    text = "F-E",
                    color = Color.White,
                    fontSize = 13.sp,
                    fontWeight = FontWeight.Medium
                )
            }
        }

        // Панель памяти MC / MR / M+ / M- / MS / Mv
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 4.dp, vertical = 2.dp),
            horizontalArrangement = Arrangement.SpaceEvenly,
            verticalAlignment = Alignment.CenterVertically
        ) {
            val memAlpha = if (hasMemory) Color.White else Color(0xFF707070)
            listOf("MC", "MR", "M+", "M-", "MS").forEach { item ->
                val color = if (item == "MC" || item == "MR") memAlpha else Color.White
                Box(
                    modifier = Modifier
                        .weight(1f)
                        .clip(RoundedCornerShape(4.dp))
                        .clickable {
                            when (item) {
                                "MC" -> {
                                    memoryValue = 0.0
                                    hasMemory = false
                                }
                                "MR" -> if (hasMemory) {
                                    commitToken(formatNumber(memoryValue).replace(",", "."))
                                }
                                "M+" -> {
                                    memoryValue += currentDisplayAsDouble()
                                    hasMemory = true
                                }
                                "M-" -> {
                                    memoryValue -= currentDisplayAsDouble()
                                    hasMemory = true
                                }
                                "MS" -> {
                                    memoryValue = currentDisplayAsDouble()
                                    hasMemory = true
                                }
                            }
                        }
                        .padding(vertical = 8.dp),
                    contentAlignment = Alignment.Center
                ) {
                    Text(text = item, color = color, fontSize = 13.sp, fontWeight = FontWeight.Medium)
                }
            }
            Box(
                modifier = Modifier
                    .weight(1f)
                    .clip(RoundedCornerShape(4.dp))
                    .clickable {
                        if (hasMemory) {
                            displayValue = formatNumber(memoryValue)
                            isResultShown = true
                        }
                    }
                    .padding(vertical = 8.dp),
                contentAlignment = Alignment.Center
            ) {
                Text(text = "M⌄", color = memAlpha, fontSize = 13.sp, fontWeight = FontWeight.Medium)
            }
        }

        // Выпадающие панели «Тригонометрия» и «Функция»
        Box(modifier = Modifier.fillMaxWidth()) {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 8.dp, vertical = 4.dp),
                horizontalArrangement = Arrangement.spacedBy(8.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                Row(
                    modifier = Modifier
                        .clip(RoundedCornerShape(4.dp))
                        .background(if (showTrigMenu) sciButtonColor else Color.Transparent)
                        .clickable {
                            showTrigMenu = !showTrigMenu
                            showFuncMenu = false
                        }
                        .padding(horizontal = 8.dp, vertical = 6.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(
                        text = "📐 Тригонометрия",
                        color = Color.White,
                        fontSize = 13.sp
                    )
                    Icon(
                        imageVector = Icons.Rounded.KeyboardArrowDown,
                        contentDescription = null,
                        tint = Color(0xFFB0B0B0),
                        modifier = Modifier.size(18.dp)
                    )
                }

                Row(
                    modifier = Modifier
                        .clip(RoundedCornerShape(4.dp))
                        .background(if (showFuncMenu) sciButtonColor else Color.Transparent)
                        .clickable {
                            showFuncMenu = !showFuncMenu
                            showTrigMenu = false
                        }
                        .padding(horizontal = 8.dp, vertical = 6.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(
                        text = "ƒ Функция",
                        color = Color.White,
                        fontSize = 13.sp
                    )
                    Icon(
                        imageVector = Icons.Rounded.KeyboardArrowDown,
                        contentDescription = null,
                        tint = Color(0xFFB0B0B0),
                        modifier = Modifier.size(18.dp)
                    )
                }
            }

            if (showTrigMenu) {
                Popup(
                    alignment = Alignment.TopStart,
                    onDismissRequest = { showTrigMenu = false }
                ) {
                    Surface(
                        modifier = Modifier
                            .padding(start = 8.dp, top = 42.dp)
                            .width(260.dp),
                        shape = RoundedCornerShape(8.dp),
                        color = surfaceDark,
                        tonalElevation = 8.dp,
                        shadowElevation = 8.dp
                    ) {
                        val trigItems = listOf(
                            listOf("2ⁿᵈ", "sin", "cos", "tan"),
                            listOf("hyp", "sec", "csc", "cot")
                        )
                        Column(
                            modifier = Modifier.padding(6.dp),
                            verticalArrangement = Arrangement.spacedBy(4.dp)
                        ) {
                            trigItems.forEach { row ->
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.spacedBy(4.dp)
                                ) {
                                    row.forEach { label ->
                                        Box(
                                            modifier = Modifier
                                                .weight(1f)
                                                .height(44.dp)
                                                .clip(RoundedCornerShape(4.dp))
                                                .background(
                                                    if (label == "2ⁿᵈ" && isSecondMode) Color(0xFF52445C)
                                                    else sciButtonColor
                                                )
                                                .clickable {
                                                    when (label) {
                                                        "2ⁿᵈ" -> isSecondMode = !isSecondMode
                                                        "sin" -> {
                                                            commitToken(if (isSecondMode) "asin(" else "sin(")
                                                            showTrigMenu = false
                                                        }
                                                        "cos" -> {
                                                            commitToken(if (isSecondMode) "acos(" else "cos(")
                                                            showTrigMenu = false
                                                        }
                                                        "tan" -> {
                                                            commitToken(if (isSecondMode) "atan(" else "tan(")
                                                            showTrigMenu = false
                                                        }
                                                        "cot" -> {
                                                            commitToken("cot(")
                                                            showTrigMenu = false
                                                        }
                                                        "sec" -> {
                                                            commitToken("sec(")
                                                            showTrigMenu = false
                                                        }
                                                        "csc" -> {
                                                            commitToken("csc(")
                                                            showTrigMenu = false
                                                        }
                                                        "hyp" -> {
                                                            commitToken("sinh(")
                                                            showTrigMenu = false
                                                        }
                                                    }
                                                },
                                            contentAlignment = Alignment.Center
                                        ) {
                                            Text(
                                                text = if (isSecondMode && label in listOf("sin", "cos", "tan")) {
                                                    "${label}⁻¹"
                                                } else label,
                                                color = Color.White,
                                                fontSize = 14.sp
                                            )
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }

            if (showFuncMenu) {
                Popup(
                    alignment = Alignment.TopStart,
                    onDismissRequest = { showFuncMenu = false }
                ) {
                    Surface(
                        modifier = Modifier
                            .padding(start = 136.dp, top = 42.dp)
                            .width(210.dp),
                        shape = RoundedCornerShape(8.dp),
                        color = surfaceDark,
                        tonalElevation = 8.dp,
                        shadowElevation = 8.dp
                    ) {
                        val funcItems = listOf(
                            listOf("|x|", "⌊x⌋", "⌈x⌉"),
                            listOf("rand", "→dms", "→deg")
                        )
                        Column(
                            modifier = Modifier.padding(6.dp),
                            verticalArrangement = Arrangement.spacedBy(4.dp)
                        ) {
                            funcItems.forEach { row ->
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.spacedBy(4.dp)
                                ) {
                                    row.forEach { label ->
                                        Box(
                                            modifier = Modifier
                                                .weight(1f)
                                                .height(44.dp)
                                                .clip(RoundedCornerShape(4.dp))
                                                .background(sciButtonColor)
                                                .clickable {
                                                    when (label) {
                                                        "|x|" -> commitToken("abs(")
                                                        "⌊x⌋" -> commitToken("floor(")
                                                        "⌈x⌉" -> commitToken("ceil(")
                                                        "rand" -> {
                                                            val r = Math.random()
                                                            displayValue = formatNumber(r)
                                                            expression = r.toString()
                                                            isResultShown = true
                                                        }
                                                        "→dms" -> {
                                                            val deg = currentDisplayAsDouble()
                                                            val d = deg.toInt()
                                                            val rem = abs(deg - d) * 60.0
                                                            val m = rem.toInt()
                                                            val s = (rem - m) * 60.0
                                                            displayValue = "$d.$m${String.format("%02d", s.toInt())}"
                                                            isResultShown = true
                                                        }
                                                        "→deg" -> {
                                                            val v = Math.toDegrees(currentDisplayAsDouble())
                                                            displayValue = formatNumber(v)
                                                            expression = v.toString()
                                                            isResultShown = true
                                                        }
                                                    }
                                                    showFuncMenu = false
                                                },
                                            contentAlignment = Alignment.Center
                                        ) {
                                            Text(text = label, color = Color.White, fontSize = 14.sp)
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }

        // Основная сетка 5×7
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .weight(4.2f),
            verticalArrangement = Arrangement.spacedBy(2.dp)
        ) {
            rows.forEach { row ->
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .weight(1f),
                    horizontalArrangement = Arrangement.spacedBy(2.dp)
                ) {
                    row.forEach { cell ->
                        val containerColor = when (cell.type) {
                            KeypadCellType.SCIENTIFIC -> if (cell.label == "2ⁿᵈ" && isSecondMode) Color(0xFF52445C) else sciButtonColor
                            KeypadCellType.ACTION -> sciButtonColor
                            KeypadCellType.OPERATOR -> opButtonColor
                            KeypadCellType.NUMBER -> numButtonColor
                            KeypadCellType.EQUALS -> accentEqualsColor
                        }
                        val contentColor = when (cell.type) {
                            KeypadCellType.EQUALS -> onAccentEqualsColor
                            else -> Color.White
                        }

                        Box(
                            modifier = Modifier
                                .weight(1f)
                                .fillMaxHeight()
                                .clip(RoundedCornerShape(4.dp))
                                .background(containerColor)
                                .clickable {
                                    when (cell.label) {
                                        "2ⁿᵈ" -> isSecondMode = !isSecondMode
                                        "C" -> handleClear()
                                        "⌫" -> handleBackspace()
                                        "=" -> handleEquals()
                                        else -> commitToken(cell.insertToken)
                                    }
                                },
                            contentAlignment = Alignment.Center
                        ) {
                            if (cell.label == "⌫") {
                                Icon(
                                    imageVector = Icons.Outlined.Backspace,
                                    contentDescription = "Удалить",
                                    tint = contentColor,
                                    modifier = Modifier.size(20.dp)
                                )
                            } else {
                                Text(
                                    text = cell.label,
                                    color = contentColor,
                                    fontSize = when (cell.type) {
                                        KeypadCellType.NUMBER -> 20.sp
                                        KeypadCellType.EQUALS -> 22.sp
                                        KeypadCellType.OPERATOR -> 20.sp
                                        else -> 15.sp
                                    },
                                    fontWeight = if (cell.type == KeypadCellType.NUMBER || cell.type == KeypadCellType.EQUALS) {
                                        FontWeight.Medium
                                    } else {
                                        FontWeight.Normal
                                    },
                                    maxLines = 1
                                )
                            }
                        }
                    }
                }
            }
        }
    }
}

private sealed interface CalcToken {
    data class Number(val value: Double) : CalcToken
    data class Op(val symbol: String) : CalcToken
    data class Func(val name: String) : CalcToken
    data object LeftParen : CalcToken
    data object RightParen : CalcToken
}

private fun tokenize(input: String): List<CalcToken> {
    val tokens = mutableListOf<CalcToken>()
    val funcNames = listOf(
        "asin", "acos", "atan", "sinh", "cosh", "tanh",
        "floor", "ceil", "cbrt", "yroot", "abs",
        "sin", "cos", "tan", "cot", "sec", "csc",
        "log", "ln", "exp", "√"
    ).sortedByDescending { it.length }

    var i = 0
    while (i < input.length) {
        val ch = input[i]
        when {
            ch.isWhitespace() -> i++
            ch.isDigit() || ch == '.' -> {
                val start = i
                var hasDot = ch == '.'
                i++
                while (i < input.length && (input[i].isDigit() || (input[i] == '.' && !hasDot))) {
                    if (input[i] == '.') hasDot = true
                    i++
                }
                val num = input.substring(start, i).toDoubleOrNull() ?: 0.0
                tokens.add(CalcToken.Number(num))
            }
            ch == '(' -> {
                tokens.add(CalcToken.LeftParen)
                i++
            }
            ch == ')' -> {
                tokens.add(CalcToken.RightParen)
                i++
            }
            ch == '!' -> {
                tokens.add(CalcToken.Op("!"))
                i++
            }
            ch == '+' || ch == '-' || ch == '*' || ch == '/' || ch == '^' || ch == '%' -> {
                val isUnaryMinus = ch == '-' && (tokens.isEmpty() ||
                        tokens.last() is CalcToken.LeftParen ||
                        tokens.last() is CalcToken.Op ||
                        tokens.last() is CalcToken.Func)
                tokens.add(CalcToken.Op(if (isUnaryMinus) "u-" else ch.toString()))
                i++
            }
            ch.isLetter() || ch == '√' -> {
                val matchedFunc = funcNames.firstOrNull { input.startsWith(it, startIndex = i) }
                if (matchedFunc != null) {
                    tokens.add(CalcToken.Func(matchedFunc))
                    i += matchedFunc.length
                } else {
                    i++
                }
            }
            else -> i++
        }
    }
    return tokens
}

private fun precedence(op: String): Int = when (op) {
    "!" -> 5
    "u-" -> 4
    "^" -> 3
    "*", "/", "%" -> 2
    "+", "-" -> 1
    else -> 0
}

private fun isRightAssociative(op: String): Boolean = op in listOf("^", "u-")

private fun toRpn(tokens: List<CalcToken>): List<CalcToken> {
    val output = mutableListOf<CalcToken>()
    val stack = ArrayDeque<CalcToken>()

    for (token in tokens) {
        when (token) {
            is CalcToken.Number -> output.add(token)
            is CalcToken.Func -> stack.addLast(token)
            is CalcToken.LeftParen -> stack.addLast(token)
            is CalcToken.RightParen -> {
                while (stack.isNotEmpty() && stack.last() !is CalcToken.LeftParen) {
                    output.add(stack.removeLast())
                }
                if (stack.isNotEmpty() && stack.last() is CalcToken.LeftParen) {
                    stack.removeLast()
                }
                if (stack.isNotEmpty() && stack.last() is CalcToken.Func) {
                    output.add(stack.removeLast())
                }
            }
            is CalcToken.Op -> {
                while (stack.isNotEmpty()) {
                    val top = stack.last()
                    if (top is CalcToken.Op) {
                        val pTop = precedence(top.symbol)
                        val pCur = precedence(token.symbol)
                        if (pTop > pCur || (pTop == pCur && !isRightAssociative(token.symbol))) {
                            output.add(stack.removeLast())
                        } else break
                    } else if (top is CalcToken.Func) {
                        output.add(stack.removeLast())
                    } else {
                        break
                    }
                }
                stack.addLast(token)
            }
        }
    }

    while (stack.isNotEmpty()) {
        val top = stack.removeLast()
        if (top !is CalcToken.LeftParen) {
            output.add(top)
        }
    }

    return output
}

private fun evalRpn(
    rpn: List<CalcToken>,
    toAngle: (Double) -> Double,
    factorial: (Int) -> Double
): Double {
    val stack = ArrayDeque<Double>()

    for (token in rpn) {
        when (token) {
            is CalcToken.Number -> stack.addLast(token.value)
            is CalcToken.Op -> when (token.symbol) {
                "u-" -> {
                    val a = stack.removeLastOrNull() ?: return Double.NaN
                    stack.addLast(-a)
                }
                "!" -> {
                    val a = stack.removeLastOrNull() ?: return Double.NaN
                    if (a % 1.0 != 0.0) return Double.NaN
                    stack.addLast(factorial(a.toInt()))
                }
                "+" -> {
                    val b = stack.removeLastOrNull() ?: return Double.NaN
                    val a = stack.removeLastOrNull() ?: return Double.NaN
                    stack.addLast(a + b)
                }
                "-" -> {
                    val b = stack.removeLastOrNull() ?: return Double.NaN
                    val a = stack.removeLastOrNull() ?: return Double.NaN
                    stack.addLast(a - b)
                }
                "*" -> {
                    val b = stack.removeLastOrNull() ?: return Double.NaN
                    val a = stack.removeLastOrNull() ?: return Double.NaN
                    stack.addLast(a * b)
                }
                "/" -> {
                    val b = stack.removeLastOrNull() ?: return Double.NaN
                    val a = stack.removeLastOrNull() ?: return Double.NaN
                    if (b == 0.0) return Double.NaN
                    stack.addLast(a / b)
                }
                "%" -> {
                    val b = stack.removeLastOrNull() ?: return Double.NaN
                    val a = stack.removeLastOrNull() ?: return Double.NaN
                    if (b == 0.0) return Double.NaN
                    stack.addLast(a % b)
                }
                "^" -> {
                    val b = stack.removeLastOrNull() ?: return Double.NaN
                    val a = stack.removeLastOrNull() ?: return Double.NaN
                    stack.addLast(a.pow(b))
                }
            }
            is CalcToken.Func -> {
                val a = stack.removeLastOrNull() ?: return Double.NaN
                val res = when (token.name) {
                    "sin" -> sin(toAngle(a))
                    "cos" -> cos(toAngle(a))
                    "tan" -> {
                        val c = cos(toAngle(a))
                        if (abs(c) < 1e-12) Double.NaN else tan(toAngle(a))
                    }
                    "cot" -> {
                        val s = sin(toAngle(a))
                        if (abs(s) < 1e-12) Double.NaN else cos(toAngle(a)) / s
                    }
                    "sec" -> {
                        val c = cos(toAngle(a))
                        if (abs(c) < 1e-12) Double.NaN else 1.0 / c
                    }
                    "csc" -> {
                        val s = sin(toAngle(a))
                        if (abs(s) < 1e-12) Double.NaN else 1.0 / s
                    }
                    "asin" -> if (a in -1.0..1.0) asin(a) else Double.NaN
                    "acos" -> if (a in -1.0..1.0) acos(a) else Double.NaN
                    "atan" -> atan(a)
                    "sinh" -> sinh(a)
                    "cosh" -> cosh(a)
                    "tanh" -> tanh(a)
                    "abs" -> abs(a)
                    "floor" -> floor(a)
                    "ceil" -> ceil(a)
                    "√" -> if (a >= 0.0) sqrt(a) else Double.NaN
                    "cbrt" -> cbrt(a)
                    "ln" -> if (a > 0.0) ln(a) else Double.NaN
                    "log" -> if (a > 0.0) log10(a) else Double.NaN
                    "exp" -> exp(a)
                    else -> Double.NaN
                }
                stack.addLast(res)
            }
            else -> Unit
        }
    }

    return stack.lastOrNull() ?: 0.0
}