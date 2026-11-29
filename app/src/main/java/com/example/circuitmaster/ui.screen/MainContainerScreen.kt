package com.example.circuitmaster.ui.screen

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Assignment
import androidx.compose.material.icons.filled.AutoAwesome
import androidx.compose.material.icons.filled.Book
import androidx.compose.material.icons.filled.Calculate
import androidx.compose.material.icons.filled.Home
import androidx.compose.material.icons.filled.LibraryBooks
import androidx.compose.material.icons.filled.Memory
import androidx.compose.material.icons.filled.Menu
import androidx.compose.material.icons.filled.Person
import androidx.compose.material.icons.filled.Star
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.unit.dp
import com.example.circuitmaster.data.model.TextbookPart
import com.example.circuitmaster.data.repository.CircuitMasterRepository
import com.example.circuitmaster.gacha.GachaCollectionScreen
import com.example.circuitmaster.gacha.GachaController
import com.example.circuitmaster.gacha.GachaScreen
import com.example.circuitmaster.simulator.CircuitSimulatorScreen
import kotlinx.coroutines.launch
import java.util.Calendar

enum class DrawerScreen(val title: String, val icon: ImageVector) {
    HOME("Главная", Icons.Default.Home),
    COURSE("Курс", Icons.Default.Book),
    TEXTBOOKS("Учебники", Icons.Default.LibraryBooks),
    TESTS("Задачки и тесты", Icons.Default.Assignment),
    CALCULATOR("Калькулятор", Icons.Default.Calculate),
    SIMULATOR("Симулятор", Icons.Default.Memory),
    BANNER("Баннер", Icons.Default.AutoAwesome),
    COLLECTION("Коллекция", Icons.Default.Star)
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
                    DrawerScreen.SIMULATOR -> CircuitSimulatorScreen()
                    DrawerScreen.BANNER -> GachaScreen()
                    DrawerScreen.COLLECTION -> GachaCollectionScreen()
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
    val gachaState = GachaController.state
    var showWelcomeGiftDialog by remember { mutableStateOf(!gachaState.welcomeBonusClaimed) }

    LaunchedEffect(gachaState.welcomeBonusClaimed) {
        if (!gachaState.welcomeBonusClaimed) {
            showWelcomeGiftDialog = true
        }
    }

    if (showWelcomeGiftDialog && !gachaState.welcomeBonusClaimed) {
        AlertDialog(
            onDismissRequest = {
                GachaController.claimWelcomeBonus(10)
                showWelcomeGiftDialog = false
            },
            title = { Text("Добро пожаловать в CircuitMaster!") },
            text = {
                Text(
                    "Добро пожаловать в приложение! Вот вам 10 круток в качестве подарка за первый вход."
                )
            },
            confirmButton = {
                Button(
                    onClick = {
                        GachaController.claimWelcomeBonus(10)
                        showWelcomeGiftDialog = false
                    }
                ) {
                    Text("Принять")
                }
            }
        )
    }

    val formulas = remember {
        listOf(
            Triple("Закон Ома для участка цепи", "I = U / R", "Сила тока в участке цепи прямо пропорциональна напряжению и обратно пропорциональна его сопротивлению."),
            Triple("Закон Ома для полной цепи", "I = E / (R + r)", "Сила тока в полной цепи равна отношению ЭДС источника к полному сопротивлению цепи."),
            Triple("Электрическая мощность", "P = U * I", "Мощность электрического тока равна произведению напряжения на силу тока."),
            Triple("Закон Джоуля — Ленца", "Q = I² * R * t", "Количество теплоты, выделяемое проводником с током, пропорционально квадрату тока, сопротивлению и времени."),
            Triple("Емкостное сопротивление", "Xc = 1 / (2 * π * f * C)", "Сопротивление конденсатора переменному току, зависящее от частоты и емкости."),
            Triple("Индуктивное сопротивление", "Xl = 2 * π * f * L", "Сопротивление катушки индуктивности переменному току, зависящее от частоты и индуктивности."),
            Triple("Полное сопротивление (импеданс) RLC", "Z = √(R² + (Xl - Xc)²)", "Полное сопротивление последовательной цепи переменного тока с резистором, катушкой и конденсатором."),
            Triple("Резонансная частота LC-контура", "f₀ = 1 / (2 * π * √(L * C))", "Частота колебательного контура, при которой индуктивное и емкостное сопротивления равны."),
            Triple("Постоянная времени RC-цепи", "τ = R * C", "Время, за которое напряжение на конденсаторе при заряде изменяется примерно на 63,2% от установившегося значения."),
            Triple("Постоянная времени RL-цепи", "τ = L / R", "Характерное время нарастания или спада тока в цепи с индуктивностью и активным сопротивлением."),
            Triple("Делитель напряжения", "U_out = U_in * (R2 / (R1 + R2))", "Выходное напряжение на нижнем резисторе R2 последовательного делителя без учета нагрузки."),
            Triple("Усиление неинвертирующего ОУ", "Ku = 1 + (R_f / R1)", "Коэффициент усиления по напряжению идеального операционного усилителя в неинвертирующем включении."),
            Triple("Усиление инвертирующего ОУ", "Ku = -(R_f / R1)", "Коэффициент усиления по напряжению инвертирующего усилителя с учетом смены фазы сигнала на 180°."),
            Triple("Энергия конденсатора", "W = (C * U²) / 2", "Энергия электрического поля, накопленная в конденсаторе емкостью C при напряжении U."),
            Triple("Энергия катушки индуктивности", "W = (L * I²) / 2", "Энергия магнитного поля, накопленная в катушке индуктивности L при токе I."),
            Triple("Коэффициент мощности", "cos(φ) = P / S", "Отношение активной мощности P (в ваттах) к полной мощности S (в вольт-амперах) в цепи переменного тока."),
            Triple("Первый закон Кирхгофа", "∑I_вх = ∑I_вых", "Алгебраическая сумма токов в узле электрической цепи равна нулю: входящие токи равны исходящим."),
            Triple("Второй закон Кирхгофа", "∑E = ∑(I * R)", "В замкнутом контуре алгебраическая сумма ЭДС равна алгебраической сумме падений напряжений на элементах."),
            Triple("Сопротивление проводника", "R = ρ * (l / S)", "Электрическое сопротивление проводника зависит от удельного сопротивления ρ, длины l и площади сечения S."),
            Triple("Заряд электрического тока", "q = I * t", "Электрический заряд, перенесенный через поперечное сечение проводника при постоянном токе I за время t.")
        )
    }

    val baseFacts = remember {
        mutableStateListOf(
            "Густав Кирхгоф сформулировал свои знаменитые правила для электрических цепей в 1845 году, когда ему было всего 21 год!",
            "Георг Ом опубликовал свой закон в 1827 году, но сначала его работы были проигнорированы и холодно приняты научным сообществом.",
            "Томас Эдисон и Никола Тесла вели знаменитую «Войну токов» за выбор между постоянным (DC) и переменным (AC) током.",
            "Первый транзистор был создан в лабораториях Bell Labs в 1947 году Джоном Бардином, Уолтером Браттейном и Уильямом Шокли.",
            "Единица измерения электрической емкости — Фарад — названа в честь Майкла Фарадея, открывшего электромагнитную индукцию.",
            "Операционный усилитель (ОУ) в идеале имеет бесконечное входное сопротивление, нулевое выходное сопротивление и бесконечный коэффициент усиления.",
            "Закон Джоуля — Ленца описывает количество теплоты, выделяющейся в проводнике при прохождении электрического тока: оно пропорционально квадрату силы тока.",
            "В трехфазной сети с симметричной нагрузкой сумма мгновенных токов в фазных проводах в любой момент времени равна нулю.",
            "Скин-эффект заставляет переменный ток высокой частоты вытесняться к поверхности проводника, уменьшая эффективное сечение и увеличивая сопротивление.",
            "Дроссель или катушка индуктивности препятствует мгновенному изменению тока, а конденсатор — мгновенному изменению напряжения.",
            "Слово «диод» происходит от греческих корней «ди-» (два) и «одоб» (путь/электрод), поскольку изначально это был двухэлектродный вакуумный прибор.",
            "Шмиттовский триггер обладает гистерезисом — двумя порогами переключения, что помогает устранять дребезг контактов и подавлять шум.",
            "Реактивная мощность в цепях переменного тока не совершает полезной механической или тепловой работы, но нагружает линии электропередачи и генераторы.",
            "КМОП-технология (CMOS) потребляет энергию в основном в момент переключения логических состояний, а в статическом режиме её токи утечки минимальны.",
            "Закон электромагнитной индукции Фарадея гласит, что ЭДС индукции пропорциональна скорости изменения магнитного потока через контур.",
            "Делитель напряжения на двух резисторах прост в расчете, но его выходное напряжение проседает под нагрузкой, если сопротивление нагрузки сопоставимо с резисторами делителя.",
            "Трансформатор работает только на переменном токе, так как для наведения ЭДС во вторичной обмотке нужен изменяющийся во времени магнитный поток.",
            "Сверхпроводники при температуре ниже критической обладают нулевым электрическим сопротивлением и выталкивают магнитное поле (эффект Мейснера).",
            "В мостовом выпрямителе используются четыре диода, позволяющие преобразовывать оба полупериода переменного напряжения в пульсирующее постоянное.",
            "Полевые транзисторы (MOSFET) управляются напряжением на затворе, тогда как биполярные транзисторы (BJT) — током базы.",
            "Короткое замыкание возникает при соединении точек с разными потенциалами через очень малое сопротивление, что приводит к резкому росту тока.",
            "УЗО (устройство защитного отключения) сравнивает токи в фазном и нулевом проводниках и отключает цепь при появлении тока утечки, например через тело человека.",
            "Стабилитрон работает в режиме обратного электрического пробоя и поддерживает практически постоянное напряжение на своих выводах при изменении тока.",
            "Волновое сопротивление коаксиального кабеля зависит от отношения диаметров внешнего и внутреннего проводников и диэлектрической проницаемости изоляции.",
            "Широтно-импульсная модуляция (ШИМ / PWM) позволяет плавно регулировать среднюю мощность на нагрузке с помощью быстрых переключений ключа между состояниями «вкл» и «выкл».",
            "Правило правой руки (и правило буравчика) помогает определить направление магнитных линий вокруг проводника с током или направление силы Ампера.",
            "Развязывающие конденсаторы 0,1 мкФ ставят как можно ближе к выводам питания микросхем, чтобы сглаживать высокочастотные импульсные помехи.",
            "Заземление защитное соединяет металлические корпуса электроприборов с землей, чтобы при пробое изоляции защитить человека от поражения током.",
            "В колебательном LC-контуре происходит периодический обмен энергией между электрическим полем конденсатора и магнитным полем катушки.",
            "Оптопара гальванически развязывает цепи с помощью светодиода и фотоприемника, защищая чувствительную логику от высоких напряжений и помех.",
            "Теорема Тевенина позволяет заменить любой сложный линейный участок цепи с источниками и резисторами на один эквивалентный источник напряжения и последовательный резистор.",
            "Дребезг контактов механических кнопок длится обычно от нескольких миллисекунд до десятков миллисекунд и вызывает ложные срабатывания цифровых входов.",
            "Индуктивность катушки растет при увеличении числа витков в квадрате, если геометрические размеры и сердечник остаются неизменными.",
            "В дифференциальном каскаде усиливаются только разностные сигналы между двумя входами, а синфазные помехи эффективно подавляются.",
            "Ферритовые сердечники применяют в высокочастотных трансформаторах и дросселях, так как феррит имеет высокое удельное сопротивление и меньше греется от вихревых токов.",
            "Фазовый сдвиг между током и напряжением в чисто емкостной цепи составляет 90 градусов: ток опережает напряжение по фазе.",
            "Защита от обратной полярности на диоде проста, но создает падение напряжения около 0,3–0,7 В, поэтому в низковольтных схемах часто ставят P-канальный или N-канальный MOSFET.",
            "Резонанс токов в параллельном LC-контуре наступает тогда, когда реактивные сопротивления катушки и конденсатора равны по модулю, а токи в ветвях компенсируют друг друга.",
            "В резистивном делителе с коэффициентом деления 1:2 напряжение на нижнем резисторе равно половине входного напряжения при холостом ходе.",
            "Эффект Холла позволяет измерять магнитную индукцию и ток бесконтактно по возникновению поперечной разности потенциалов в проводнике или полупроводнике.",
            "Синфазное подавление (CMRR) операционного усилителя показывает, насколько сильно схема ослабляет одинаковый сигнал на обоих входах относительно полезного дифференциального сигнала.",
            "Эквивалентное последовательное сопротивление (ESR) реального конденсатора определяет его нагрев на пульсирующих токах и качество фильтрации в импульсных блоках питания.",
            "В полумостовом или мостовом драйвере важно учитывать «мертвое время» (dead time), чтобы верхний и нижний ключи не открылись одновременно и не устроили сквозное короткое замыкание.",
            "Пьезоэлектрический эффект возникает в некоторых кристаллах и керамике, когда механическая деформация создает электрический заряд, и наоборот.",
            "Обратный ток восстановления диода (trr) важен в импульсных преобразователях: при быстром запирании диод на короткое время пропускает ток в обратном направлении.",
            "Закон Ленца объясняет знак минус в законе электромагнитной индукции: индукционный ток всегда направлен так, чтобы противодействовать причине, его вызывающей.",
            "Феррорезонанс возникает в цепях с нелинейной индуктивностью (например, с насыщающимся сердечником) и конденсатором и способен вызывать скачки тока и напряжения.",
            "В логических схемах TTL вход при неподключенном выводе («в воздухе») часто ведет себя как логическая единица, тогда как у КМОП-входов плавающий вывод непредсказуем и требует подтяжки.",
            "Подтягивающие резисторы (pull-up и pull-down) задают определенный логический уровень на линии связи или кнопке, когда ключ разомкнут.",
            "Коэффициент мощности (cos φ) в однофазной цепи синусоидального тока равен отношению активной мощности к полной мощности.",
            "Пробивной ток и рабочее напряжение изоляции кабеля зависят от толщины диэлектрика и его электрической прочности, измеряемой обычно в кВ/мм.",
            "В импульсном стабилизаторе понижающего типа (buck) дроссель накапливает энергию на открытом состоянии ключа и отдает в нагрузку через диод или синхронный ключ при закрытом.",
            "Терморезистор с отрицательным температурным коэффициентом (NTC) уменьшает сопротивление при нагреве и часто используется для ограничения пусковых токов.",
            "Позистор (PTC) при превышении пороговой температуры резко увеличивает сопротивление и работает как самовосстанавливающийся предохранитель.",
            "В цепях с длинными линиями при высоких частотах важно согласовывать волновое сопротивление линии, источника и нагрузки, чтобы избежать отражений сигнала.",
            "Обратная связь в усилителях бывает отрицательной и положительной: отрицательная стабилизирует усиление и снижает искажения, а положительная используется в генераторах и триггерах.",
            "Гальваническая развязка разделяет цепи по постоянному току и потенциалам, сохраняя передачу энергии или сигнала через магнитное поле, свет или емкость.",
            "Закон Ома для участка цепи связывает силу тока, напряжение и сопротивление: при постоянном сопротивлении ток прямо пропорционален напряжению.",
            "В силовой электронике диоды Шоттки имеют меньшее прямое падение напряжения и быстрее переключаются по сравнению с обычными p-n диодами, но обычно допускают меньшее обратное напряжение.",
            "Постоянная времени RC-цепи равна произведению сопротивления на емкость и показывает, за какое время напряжение при заряде изменяется примерно на 63,2% от установившегося значения."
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