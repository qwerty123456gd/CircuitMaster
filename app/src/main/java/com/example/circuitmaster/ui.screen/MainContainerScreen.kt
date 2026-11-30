package com.example.circuitmaster.ui.screen

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Assignment
import androidx.compose.material.icons.filled.AutoAwesome
import androidx.compose.material.icons.filled.Book
import androidx.compose.material.icons.filled.Calculate
import androidx.compose.material.icons.filled.DateRange
import androidx.compose.material.icons.filled.Edit
import androidx.compose.material.icons.filled.Home
import androidx.compose.material.icons.filled.LibraryBooks
import androidx.compose.material.icons.filled.Memory
import androidx.compose.material.icons.filled.Menu
import androidx.compose.material.icons.filled.Person
import androidx.compose.material.icons.filled.Star
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.DrawerValue
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalDrawerSheet
import androidx.compose.material3.ModalNavigationDrawer
import androidx.compose.material3.NavigationDrawerItem
import androidx.compose.material3.NavigationDrawerItemDefaults
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.rememberDrawerState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.example.circuitmaster.data.model.TextbookPart
import com.example.circuitmaster.data.repository.CircuitMasterRepository
import com.example.circuitmaster.data.repository.CourseProgressController
import com.example.circuitmaster.gacha.GachaCollectionScreen
import com.example.circuitmaster.gacha.GachaController
import com.example.circuitmaster.gacha.GachaScreen
import com.example.circuitmaster.gacha.WeeklyLoginScreen
import com.example.circuitmaster.simulator.CircuitSimulatorScreen
import com.example.circuitmaster.ui.theme.ThemeController
import com.example.circuitmaster.ui.theme.ThemeMode
import kotlinx.coroutines.launch
import java.util.Calendar
import kotlin.random.Random

enum class DrawerScreen(val title: String, val icon: ImageVector) {
    HOME("Главная", Icons.Default.Home),
    COURSE("Курс", Icons.Default.Book),
    TEXTBOOKS("Учебники", Icons.Default.LibraryBooks),
    TESTS("Задачки и тесты", Icons.Default.Assignment),
    CALCULATOR("Калькулятор", Icons.Default.Calculate),
    SIMULATOR("Симулятор", Icons.Default.Memory),
    BANNER("Баннер", Icons.Default.AutoAwesome),
    COLLECTION("Коллекция", Icons.Default.Star),
    WEEKLY_LOGIN("Неделя", Icons.Default.DateRange)
}

@Composable
private fun PastelDrawerGradientBox(
    modifier: Modifier = Modifier,
    content: @Composable () -> Unit
) {
    val transition = rememberInfiniteTransition(label = "drawerPastelGradient")
    val progress by transition.animateFloat(
        initialValue = 0f,
        targetValue = 1f,
        animationSpec = infiniteRepeatable(
            animation = tween(durationMillis = 9000, easing = FastOutSlowInEasing),
            repeatMode = RepeatMode.Reverse
        ),
        label = "drawerGradientProgress"
    )

    val gradientColors = listOf(
        Color(0xFFF3F8F5),
        Color(0xFFE3F1EC),
        Color(0xFFE2E9F6),
        Color(0xFFF5F3FA)
    )

    Box(
        modifier = modifier
            .fillMaxSize()
            .background(
                brush = Brush.linearGradient(
                    colors = gradientColors,
                    start = Offset(x = -180f + 420f * progress, y = -120f + 260f * progress),
                    end = Offset(x = 720f + 320f * (1f - progress), y = 1450f - 260f * progress)
                )
            )
    ) {
        content()
    }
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
            ModalDrawerSheet(
                drawerContainerColor = Color.Transparent
            ) {
                PastelDrawerGradientBox {
                    Column(
                        modifier = Modifier.fillMaxSize()
                    ) {
                        Spacer(modifier = Modifier.height(16.dp))
                        Text(
                            text = "CircuitMaster",
                            style = MaterialTheme.typography.headlineMedium,
                            fontWeight = FontWeight.Bold,
                            color = Color(0xFF2B5B84),
                            modifier = Modifier.padding(16.dp)
                        )
                        HorizontalDivider(
                            color = Color(0xFFCBD5E1),
                            modifier = Modifier.padding(horizontal = 16.dp, vertical = 8.dp)
                        )
                        DrawerScreen.entries.forEach { screen ->
                            NavigationDrawerItem(
                                icon = { Icon(screen.icon, contentDescription = screen.title) },
                                label = {
                                    Text(
                                        text = screen.title,
                                        fontWeight = if (selectedScreen == screen) {
                                            FontWeight.SemiBold
                                        } else {
                                            FontWeight.Medium
                                        }
                                    )
                                },
                                selected = selectedScreen == screen,
                                onClick = {
                                    if (screen != DrawerScreen.COURSE) {
                                        selectedSubchapterId = null
                                    }
                                    selectedScreen = screen
                                    scope.launch { drawerState.close() }
                                },
                                colors = NavigationDrawerItemDefaults.colors(
                                    selectedContainerColor = Color(0xFF135D4E),
                                    selectedIconColor = Color.White,
                                    selectedTextColor = Color.White,
                                    unselectedContainerColor = Color.Transparent,
                                    unselectedIconColor = Color(0xFF2B3A4A),
                                    unselectedTextColor = Color(0xFF1E293B)
                                ),
                                modifier = Modifier.padding(NavigationDrawerItemDefaults.ItemPadding)
                            )
                        }
                    }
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
                    DrawerScreen.TESTS -> TestsAndTasksScreen(parts = parts)
                    DrawerScreen.CALCULATOR -> CalculatorScreen()
                    DrawerScreen.SIMULATOR -> CircuitSimulatorScreen()
                    DrawerScreen.BANNER -> GachaScreen()
                    DrawerScreen.COLLECTION -> GachaCollectionScreen()
                    DrawerScreen.WEEKLY_LOGIN -> WeeklyLoginScreen()
                }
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
            "Закон Джоуля — Ленца описывает количество теплоты, выделяемое проводником с током, пропорционально квадрату силы тока.",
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
    val currentFact = remember { baseFacts.random() }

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
        CoinFlipSimulatorCard()
    }
}

private enum class CoinSide(val label: String) {
    HEADS("Орёл"),
    TAILS("Решка")
}

@Composable
private fun CoinFlipSimulatorCard() {
    val scope = rememberCoroutineScope()
    var isFlipping by remember { mutableStateOf(false) }
    var selectedPrediction by remember { mutableStateOf<CoinSide?>(null) }
    var lastOutcomeText by remember { mutableStateOf("Нажмите «Подбросить», чтобы проверить удачу") }
    val rotationY = remember { Animatable(0f) }
    val offsetY = remember { Animatable(0f) }
    val scale = remember { Animatable(1f) }
    var headsCount by remember { mutableIntStateOf(0) }
    var tailsCount by remember { mutableIntStateOf(0) }
    val totalFlips = headsCount + tailsCount
    val normalizedAngle = ((rotationY.value % 360f) + 360f) % 360f
    val showingHeads = normalizedAngle < 90f || normalizedAngle > 270f

    Card(
        modifier = Modifier.fillMaxWidth(),
        border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant),
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface)
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(16.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text(
                    text = "🪙 Подбрасывание монетки",
                    style = MaterialTheme.typography.titleMedium,
                    fontWeight = FontWeight.Bold
                )
                if (totalFlips > 0) {
                    TextButton(
                        onClick = {
                            if (!isFlipping) {
                                headsCount = 0
                                tailsCount = 0
                                selectedPrediction = null
                                lastOutcomeText = "Статистика сброшена"
                            }
                        },
                        contentPadding = PaddingValues(horizontal = 8.dp, vertical = 2.dp)
                    ) {
                        Text("Сброс", style = MaterialTheme.typography.labelMedium)
                    }
                }
            }
            Row(
                horizontalArrangement = Arrangement.spacedBy(8.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                CoinSide.entries.forEach { side ->
                    val isSelected = selectedPrediction == side
                    if (isSelected) {
                        Button(
                            onClick = { if (!isFlipping) selectedPrediction = null },
                            enabled = !isFlipping,
                            contentPadding = PaddingValues(horizontal = 14.dp, vertical = 6.dp)
                        ) {
                            Text(text = "Ставка: ${side.label}", style = MaterialTheme.typography.labelLarge)
                        }
                    } else {
                        OutlinedButton(
                            onClick = { if (!isFlipping) selectedPrediction = side },
                            enabled = !isFlipping,
                            contentPadding = PaddingValues(horizontal = 14.dp, vertical = 6.dp)
                        ) {
                            Text(text = side.label, style = MaterialTheme.typography.labelLarge)
                        }
                    }
                }
            }
            Box(
                modifier = Modifier
                    .height(140.dp)
                    .fillMaxWidth(),
                contentAlignment = Alignment.Center
            ) {
                Box(
                    modifier = Modifier
                        .size(92.dp)
                        .graphicsLayer {
                            translationY = offsetY.value
                            scaleX = scale.value
                            scaleY = scale.value
                            this.rotationY = rotationY.value
                            cameraDistance = 14f * density
                        }
                        .clip(CircleShape)
                        .background(
                            if (showingHeads) {
                                Brush.linearGradient(
                                    colors = listOf(Color(0xFFFDE047), Color(0xFFF59E0B))
                                )
                            } else {
                                Brush.linearGradient(
                                    colors = listOf(Color(0xFF93C5FD), Color(0xFF3B82F6))
                                )
                            }
                        )
                        .border(
                            width = 3.dp,
                            color = if (showingHeads) Color(0xFFFEF08A) else Color(0xFFDBEAFE),
                            shape = CircleShape
                        ),
                    contentAlignment = Alignment.Center
                ) {
                    Text(
                        text = if (showingHeads) "ОРЁЛ" else "РЕШКА",
                        style = MaterialTheme.typography.titleSmall,
                        fontWeight = FontWeight.ExtraBold,
                        color = Color(0xFF0F172A),
                        modifier = Modifier.graphicsLayer {
                            if (!showingHeads) {
                                this.rotationY = 180f
                            }
                        }
                    )
                }
            }
            Text(
                text = if (isFlipping) "Монетка в воздухе..." else lastOutcomeText,
                style = MaterialTheme.typography.bodyMedium,
                fontWeight = FontWeight.SemiBold,
                color = MaterialTheme.colorScheme.primary
            )
            Button(
                onClick = {
                    if (isFlipping) return@Button
                    isFlipping = true
                    val result = if (Random.nextBoolean()) CoinSide.HEADS else CoinSide.TAILS
                    val currentBase = ((rotationY.value / 360f).toInt()) * 360f
                    val targetFaceOffset = if (result == CoinSide.HEADS) 0f else 180f
                    val finalRotation = currentBase + 360f * 4f + targetFaceOffset

                    scope.launch {
                        try {
                            val spinJob = launch {
                                rotationY.animateTo(
                                    targetValue = finalRotation,
                                    animationSpec = tween(durationMillis = 820, easing = FastOutSlowInEasing)
                                )
                            }
                            val jumpJob = launch {
                                offsetY.animateTo(
                                    targetValue = -46f,
                                    animationSpec = tween(durationMillis = 360, easing = FastOutSlowInEasing)
                                )
                                offsetY.animateTo(
                                    targetValue = 0f,
                                    animationSpec = tween(durationMillis = 340, easing = LinearEasing)
                                )
                                offsetY.animateTo(
                                    targetValue = -9f,
                                    animationSpec = tween(durationMillis = 90, easing = FastOutSlowInEasing)
                                )
                                offsetY.animateTo(
                                    targetValue = 0f,
                                    animationSpec = tween(durationMillis = 90, easing = FastOutSlowInEasing)
                                )
                            }
                            val scaleJob = launch {
                                scale.animateTo(
                                    targetValue = 1.24f,
                                    animationSpec = tween(durationMillis = 360, easing = FastOutSlowInEasing)
                                )
                                scale.animateTo(
                                    targetValue = 0.96f,
                                    animationSpec = tween(durationMillis = 340, easing = FastOutSlowInEasing)
                                )
                                scale.animateTo(
                                    targetValue = 1.04f,
                                    animationSpec = tween(durationMillis = 90, easing = FastOutSlowInEasing)
                                )
                                scale.animateTo(
                                    targetValue = 1f,
                                    animationSpec = tween(durationMillis = 90, easing = FastOutSlowInEasing)
                                )
                            }
                            spinJob.join()
                            jumpJob.join()
                            scaleJob.join()

                            if (result == CoinSide.HEADS) headsCount++ else tailsCount++
                            val guessNote = selectedPrediction?.let { guess ->
                                if (guess == result) " • Угадали!" else " • Не угадали"
                            }.orEmpty()
                            lastOutcomeText = "Выпало: ${result.label}$guessNote"
                        } finally {
                            isFlipping = false
                        }
                    }
                },
                enabled = !isFlipping,
                modifier = Modifier.fillMaxWidth(0.75f)
            ) {
                Text(text = if (isFlipping) "Подбрасываем..." else "Подбросить монетку")
            }
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceEvenly
            ) {
                Text(
                    text = "Орёл: $headsCount",
                    style = MaterialTheme.typography.bodySmall,
                    fontWeight = FontWeight.Medium
                )
                Text(
                    text = "Решка: $tailsCount",
                    style = MaterialTheme.typography.bodySmall,
                    fontWeight = FontWeight.Medium
                )
                Text(
                    text = "Всего: $totalFlips",
                    style = MaterialTheme.typography.bodySmall,
                    fontWeight = FontWeight.Medium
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
    val testsRatio = CourseProgressController.testsCompletionRatio(parts)
    val totalProgress = CourseProgressController.totalCourseProgress(parts, testsRatio = testsRatio)
    val readingPercent = (CourseProgressController.totalReadingRatio(parts) * 50).toInt()
    val testsPercent = (testsRatio * 50).toInt()
    val totalPercent = (totalProgress * 100).toInt()
    var isEditingProfile by remember { mutableStateOf(false) }
    var nameDraft by remember(CourseProgressController.userName) {
        mutableStateOf(CourseProgressController.userName)
    }
    var statusDraft by remember(CourseProgressController.userStatus) {
        mutableStateOf(CourseProgressController.userStatus)
    }

    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text("Профиль и прогресс") },
        text = {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .heightIn(max = 420.dp)
                    .verticalScroll(rememberScrollState()),
                verticalArrangement = Arrangement.spacedBy(6.dp)
            ) {
                if (isEditingProfile) {
                    OutlinedTextField(
                        value = nameDraft,
                        onValueChange = { nameDraft = it },
                        label = { Text("Имя") },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )
                    OutlinedTextField(
                        value = statusDraft,
                        onValueChange = { statusDraft = it },
                        label = { Text("Статус") },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        Button(
                            onClick = {
                                CourseProgressController.updateProfile(nameDraft, statusDraft)
                                isEditingProfile = false
                            },
                            modifier = Modifier.weight(1f),
                            contentPadding = PaddingValues(horizontal = 8.dp, vertical = 4.dp)
                        ) {
                            Text("Сохранить", style = MaterialTheme.typography.labelMedium)
                        }
                        OutlinedButton(
                            onClick = {
                                nameDraft = CourseProgressController.userName
                                statusDraft = CourseProgressController.userStatus
                                isEditingProfile = false
                            },
                            modifier = Modifier.weight(1f),
                            contentPadding = PaddingValues(horizontal = 8.dp, vertical = 4.dp)
                        ) {
                            Text("Отмена", style = MaterialTheme.typography.labelMedium)
                        }
                    }
                } else {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text(
                            text = "Пользователь: ${CourseProgressController.userName}",
                            style = MaterialTheme.typography.titleMedium,
                            modifier = Modifier.weight(1f)
                        )
                        IconButton(onClick = {
                            nameDraft = CourseProgressController.userName
                            statusDraft = CourseProgressController.userStatus
                            isEditingProfile = true
                        }) {
                            Icon(
                                imageVector = Icons.Default.Edit,
                                contentDescription = "Изменить имя и статус"
                            )
                        }
                    }
                    Text(
                        text = "Статус: ${CourseProgressController.userStatus}",
                        style = MaterialTheme.typography.bodyMedium
                    )
                }
                HorizontalDivider(modifier = Modifier.padding(vertical = 4.dp))
                Text("Оформление:", style = MaterialTheme.typography.titleSmall)
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                    ThemeMode.entries.forEach { themeOption ->
                        val selected = ThemeController.mode == themeOption
                        if (selected) {
                            Button(
                                onClick = { ThemeController.updateMode(themeOption) },
                                modifier = Modifier.weight(1f),
                                contentPadding = PaddingValues(horizontal = 6.dp, vertical = 4.dp)
                            ) {
                                Text(
                                    text = themeOption.label,
                                    style = MaterialTheme.typography.labelMedium,
                                    maxLines = 1
                                )
                            }
                        } else {
                            OutlinedButton(
                                onClick = { ThemeController.updateMode(themeOption) },
                                modifier = Modifier.weight(1f),
                                contentPadding = PaddingValues(horizontal = 6.dp, vertical = 4.dp)
                            ) {
                                Text(
                                    text = themeOption.label,
                                    style = MaterialTheme.typography.labelMedium,
                                    maxLines = 1
                                )
                            }
                        }
                    }
                }
                HorizontalDivider(modifier = Modifier.padding(vertical = 4.dp))
                Text(
                    text = "Трекер прогресса: $totalPercent% (чтение: $readingPercent% / 50%, тесты: $testsPercent% / 50%)",
                    style = MaterialTheme.typography.titleSmall
                )
                LinearProgressIndicator(
                    progress = { totalProgress },
                    modifier = Modifier.fillMaxWidth()
                )
                if (CourseProgressController.readSubchapterIds.isNotEmpty() || CourseProgressController.passedTestChapterIds.isNotEmpty()) {
                    OutlinedButton(
                        onClick = { CourseProgressController.resetReadingProgress() },
                        modifier = Modifier.fillMaxWidth(),
                        contentPadding = PaddingValues(horizontal = 10.dp, vertical = 4.dp)
                    ) {
                        Text(
                            text = "Сбросить прогресс",
                            style = MaterialTheme.typography.labelMedium
                        )
                    }
                }
                parts.forEach { part ->
                    Spacer(modifier = Modifier.height(4.dp))
                    Text(
                        text = part.title,
                        style = MaterialTheme.typography.labelMedium,
                        color = MaterialTheme.colorScheme.primary
                    )
                    part.chapters.forEach { chapter ->
                        val chapterPercent = (CourseProgressController.subchaptersReadingRatio(chapter.subchapters) * 100).toInt()
                        val testMark = if (chapter.id in CourseProgressController.passedTestChapterIds) " • тест сдан" else ""
                        Text(
                            text = "• ${chapter.title}: $chapterPercent% освоено$testMark",
                            style = MaterialTheme.typography.bodySmall
                        )
                    }
                }
            }
        },
        confirmButton = {
            TextButton(onClick = onDismiss) { Text("Закрыть") }
        }
    )
}