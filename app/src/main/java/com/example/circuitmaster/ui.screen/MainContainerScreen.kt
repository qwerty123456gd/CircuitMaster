package com.example.circuitmaster.ui.screen

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Assignment
import androidx.compose.material.icons.filled.Book
import androidx.compose.material.icons.filled.Calculate
import androidx.compose.material.icons.filled.Home
import androidx.compose.material.icons.filled.LibraryBooks
import androidx.compose.material.icons.filled.Menu
import androidx.compose.material.icons.filled.Person
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.unit.dp
import com.example.circuitmaster.data.model.TextbookPart
import com.example.circuitmaster.data.repository.CircuitMasterRepository
import kotlinx.coroutines.launch
import java.util.Calendar

enum class DrawerScreen(val title: String, val icon: ImageVector) {
    HOME("Главная", Icons.Default.Home),
    COURSE("Курс", Icons.Default.Book),
    TEXTBOOKS("Учебники", Icons.Default.LibraryBooks),
    TESTS("Задачки и тесты", Icons.Default.Assignment),
    CALCULATOR("Калькулятор", Icons.Default.Calculate)
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun MainContainerScreen() {
    var selectedScreen by remember { mutableStateOf(DrawerScreen.HOME) }
    var selectedSubchapterId by remember { mutableStateOf<String?>(null) }
    var showProfileDialog by remember { mutableStateOf(false) }

    val textbooks = CircuitMasterRepository.textbooks
    val parts = CircuitMasterRepository.textbookStructure

    val drawerState = rememberDrawerState(initialValue = DrawerValue.Closed)
    val scope = rememberCoroutineScope()

    ModalNavigationDrawer(
        drawerState = drawerState,
        drawerContent = {
            ModalDrawerSheet {
                Spacer(modifier = Modifier.height(16.dp))
                Text(
                    text = "CircuitMaster",
                    style = MaterialTheme.typography.headlineMedium,
                    color = MaterialTheme.colorScheme.primary,
                    modifier = Modifier.padding(16.dp)
                )
                HorizontalDivider(modifier = Modifier.padding(horizontal = 16.dp, vertical = 8.dp))

                DrawerScreen.entries.forEach { screen ->
                    NavigationDrawerItem(
                        icon = { Icon(screen.icon, contentDescription = screen.title) },
                        label = { Text(screen.title) },
                        selected = selectedScreen == screen,
                        onClick = {
                            if (screen != DrawerScreen.COURSE) {
                                selectedSubchapterId = null
                            }
                            selectedScreen = screen
                            scope.launch { drawerState.close() }
                        },
                        modifier = Modifier.padding(NavigationDrawerItemDefaults.ItemPadding)
                    )
                }
            }
        }
    ) {
        Scaffold(
            topBar = {
                TopAppBar(
                    title = { Text(text = selectedScreen.title) },
                    navigationIcon = {
                        IconButton(onClick = { scope.launch { drawerState.open() } }) {
                            Icon(
                                imageVector = Icons.Default.Menu,
                                contentDescription = "Открыть меню"
                            )
                        }
                    },
                    actions = {
                        IconButton(onClick = { showProfileDialog = true }) {
                            Icon(
                                imageVector = Icons.Default.Person,
                                contentDescription = "Профиль и прогресс"
                            )
                        }
                    }
                )
            }
        ) { paddingValues ->
            Surface(
                modifier = Modifier
                    .fillMaxSize()
                    .padding(paddingValues)
            ) {
                when (selectedScreen) {
                    DrawerScreen.HOME -> HomeScreen()
                    DrawerScreen.COURSE -> CourseContentScreen(
                        parts = parts,
                        initialSubchapterId = selectedSubchapterId
                    )
                    DrawerScreen.TEXTBOOKS -> TextbooksScreen(
                        textbooks = textbooks,
                        parts = parts,
                        onOpenCourseContents = { subchapterId ->
                            selectedSubchapterId = subchapterId
                            selectedScreen = DrawerScreen.COURSE
                        }
                    )
                    DrawerScreen.TESTS -> TestsPlaceholderScreen()
                    DrawerScreen.CALCULATOR -> CalculatorScreen()
                }
            }

            if (showProfileDialog) {
                ProfileProgressDialog(
                    parts = parts,
                    onDismiss = { showProfileDialog = false }
                )
            }
        }
    }
}

@Composable
fun HomeScreen() {
    val formulas = remember {
        listOf(
            Triple("Закон Ома для участка цепи", "I = U / R", "Сила тока в участке цепи прямо пропорциональна напряжению и обратно пропорциональна его сопротивлению."),
            Triple("Закон Ома для полной цепи", "I = E / (R + r)", "Сила тока в полной цепи равна отношению ЭДС источника к полному сопротивлению цепи."),
            Triple("Электрическая мощность", "P = U * I", "Мощность электрического тока равна произведению напряжения на силу тока."),
            Triple("Закон Джоуля — Ленца", "Q = I² * R * t", "Количество теплоты, выделяемое проводником с током, пропорционально квадрату тока, сопротивлению и времени."),
            Triple("Емкостное сопротивление", "Xc = 1 / (2 * π * f * C)", "Сопротивление конденсатора переменному току, зависящее от частоты и емкости."),
            Triple("Индуктивное сопротивление", "Xl = 2 * π * f * L", "Сопротивление катушки индуктивности переменному току, зависящее от частоты и индуктивности.")
        )
    }

    val baseFacts = remember {
        mutableStateListOf(
            "Густав Кирхгоф сформулировал свои знаменитые правила для электрических цепей в 1845 году, когда ему было всего 21 год!",
            "Георг Ом опубликовал свой закон в 1827 году, но сначала его работы были проигнорированы и холодно приняты научным сообществом.",
            "Томас Эдисон и Никола Тесла вели знаменитую «Войну токов» за выбор между постоянным (DC) и переменным (AC) током.",
            "Первый транзистор был создан в лабораториях Bell Labs в 1947 году Джоном Бардином, Уолтером Браттейном и Уильямом Шокли.",
            "Единица измерения электрической емкости — Фарад — названа в честь Майкла Фарадея, открывшего электромагнитную индукцию."
        )
    }

    val dayOfYear = Calendar.getInstance().get(Calendar.DAY_OF_YEAR)
    val formulaIndex = dayOfYear % formulas.size
    val currentFormula = formulas[formulaIndex]

    val currentFact by remember { mutableStateOf(baseFacts.random()) }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .padding(16.dp)
            .verticalScroll(rememberScrollState()),
        verticalArrangement = Arrangement.spacedBy(16.dp)
    ) {
        Card(
            modifier = Modifier.fillMaxWidth(),
            colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.primaryContainer)
        ) {
            Column(modifier = Modifier.padding(16.dp)) {
                Text(
                    text = "⚡ Формула дня",
                    style = MaterialTheme.typography.labelLarge,
                    color = MaterialTheme.colorScheme.primary
                )
                Spacer(modifier = Modifier.height(8.dp))
                Text(
                    text = currentFormula.first,
                    style = MaterialTheme.typography.titleMedium
                )
                Spacer(modifier = Modifier.height(4.dp))
                Text(
                    text = currentFormula.second,
                    style = MaterialTheme.typography.headlineLarge,
                    color = MaterialTheme.colorScheme.onPrimaryContainer
                )
                Spacer(modifier = Modifier.height(4.dp))
                Text(
                    text = currentFormula.third,
                    style = MaterialTheme.typography.bodyMedium
                )
            }
        }

        Card(
            modifier = Modifier.fillMaxWidth(),
            colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.secondaryContainer)
        ) {
            Column(modifier = Modifier.padding(16.dp)) {
                Text(
                    text = "💡 Интересный факт",
                    style = MaterialTheme.typography.labelLarge,
                    color = MaterialTheme.colorScheme.secondary
                )
                Spacer(modifier = Modifier.height(8.dp))
                Text(
                    text = currentFact,
                    style = MaterialTheme.typography.bodyLarge
                )
            }
        }
    }
}

@Composable
fun PlaceholderScreen(title: String) {
    Box(
        modifier = Modifier.fillMaxSize(),
        contentAlignment = Alignment.Center
    ) {
        Text(text = title, style = MaterialTheme.typography.titleLarge)
    }
}

@Composable
fun ProfileProgressDialog(
    parts: List<TextbookPart>,
    onDismiss: () -> Unit
) {
    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text("Профиль и прогресс") },
        text = {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .heightIn(max = 400.dp)
                    .verticalScroll(rememberScrollState()),
                verticalArrangement = Arrangement.spacedBy(6.dp)
            ) {
                Text("Пользователь: Елизавета (Liza)", style = MaterialTheme.typography.titleMedium)
                Text("Статус: Студент / Разработчик", style = MaterialTheme.typography.bodyMedium)
                HorizontalDivider(modifier = Modifier.padding(vertical = 4.dp))
                Text("Трекер прогресса по всем главам:", style = MaterialTheme.typography.titleSmall)
                LinearProgressIndicator(progress = { 0.09f }, modifier = Modifier.fillMaxWidth())

                parts.forEach { part ->
                    Spacer(modifier = Modifier.height(4.dp))
                    Text(part.title, style = MaterialTheme.typography.labelMedium, color = MaterialTheme.colorScheme.primary)
                    part.chapters.forEachIndexed { index, chapter ->
                        val isCompleted = (part.id == "part_1" && index == 0)
                        val statusText = if (isCompleted) "100% освоено" else "0% освоено"
                        Text("• ${chapter.title}: $statusText", style = MaterialTheme.typography.bodySmall)
                    }
                }
            }
        },
        confirmButton = {
            TextButton(onClick = onDismiss) { Text("Закрыть") }
        }
    )
}