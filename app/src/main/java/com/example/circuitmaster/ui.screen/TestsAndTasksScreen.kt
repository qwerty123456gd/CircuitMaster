package com.example.circuitmaster.ui.screen

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.Lock
import androidx.compose.material.icons.rounded.PlayArrow
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.RadioButton
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateMapOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.example.circuitmaster.data.model.Chapter
import com.example.circuitmaster.data.model.TextbookPart
import com.example.circuitmaster.data.repository.CourseProgressController
import kotlinx.coroutines.launch
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll

private enum class QuestionKind(val label: String) {
    THEORY("Теория")
}

private sealed interface ChapterQuestion {
    val id: String
    val kind: QuestionKind
    val prompt: String
    val explanation: String

    data class Choice(
        override val id: String,
        override val kind: QuestionKind,
        override val prompt: String,
        val options: List<String>,
        val correctIndex: Int,
        override val explanation: String
    ) : ChapterQuestion
}

private fun isFirstChapter(chapter: Chapter): Boolean {
    val idLower = chapter.id.lowercase()
    val titleTrimmed = chapter.title.trim()
    return idLower.endsWith("_ch1") ||
            idLower.endsWith("_1") ||
            idLower == "ch1" ||
            idLower == "chapter_1" ||
            titleTrimmed.startsWith("1.") ||
            titleTrimmed.startsWith("1 ") ||
            titleTrimmed.startsWith("Глава 1", ignoreCase = true)
}

private fun isSecondChapter(chapter: Chapter): Boolean {
    val idLower = chapter.id.lowercase()
    val titleTrimmed = chapter.title.trim()
    return idLower.endsWith("_ch2") ||
            idLower.endsWith("_2") ||
            idLower == "ch2" ||
            idLower == "chapter_2" ||
            titleTrimmed.startsWith("2.") ||
            titleTrimmed.startsWith("2 ") ||
            titleTrimmed.startsWith("Глава 2", ignoreCase = true)
}

private fun isThirdChapter(chapter: Chapter): Boolean {
    val idLower = chapter.id.lowercase()
    val titleTrimmed = chapter.title.trim()
    return idLower.endsWith("_ch3") ||
            idLower.endsWith("_3") ||
            idLower == "ch3" ||
            idLower == "chapter_3" ||
            titleTrimmed.startsWith("3.") ||
            titleTrimmed.startsWith("3 ") ||
            titleTrimmed.startsWith("Глава 3", ignoreCase = true)
}

private fun isFourthChapter(chapter: Chapter): Boolean {
    val idLower = chapter.id.lowercase()
    val titleTrimmed = chapter.title.trim()
    return idLower.endsWith("_ch4") ||
            idLower.endsWith("_4") ||
            idLower == "ch4" ||
            idLower == "chapter_4" ||
            titleTrimmed.startsWith("4.") ||
            titleTrimmed.startsWith("4 ") ||
            titleTrimmed.startsWith("Глава 4", ignoreCase = true)
}

private fun isFifthChapter(chapter: Chapter): Boolean {
    val idLower = chapter.id.lowercase()
    val titleTrimmed = chapter.title.trim()
    return idLower.endsWith("_ch5") ||
            idLower.endsWith("_5") ||
            idLower == "ch5" ||
            idLower == "chapter_5" ||
            titleTrimmed.startsWith("5.") ||
            titleTrimmed.startsWith("5 ") ||
            titleTrimmed.startsWith("Глава 5", ignoreCase = true)
}

private fun isSixthChapter(chapter: Chapter): Boolean {
    val idLower = chapter.id.lowercase()
    val titleTrimmed = chapter.title.trim()
    return idLower.endsWith("_ch6") ||
            idLower.endsWith("_6") ||
            idLower == "ch6" ||
            idLower == "chapter_6" ||
            titleTrimmed.startsWith("6.") ||
            titleTrimmed.startsWith("6 ") ||
            titleTrimmed.startsWith("Глава 6", ignoreCase = true)
}

private fun isSeventhChapter(chapter: Chapter): Boolean {
    val idLower = chapter.id.lowercase()
    val titleTrimmed = chapter.title.trim()
    return idLower.endsWith("_ch7") ||
            idLower.endsWith("_7") ||
            idLower == "ch7" ||
            idLower == "chapter_7" ||
            titleTrimmed.startsWith("7.") ||
            titleTrimmed.startsWith("7 ") ||
            titleTrimmed.startsWith("Глава 7", ignoreCase = true)
}

private fun isEighthChapter(chapter: Chapter): Boolean {
    val idLower = chapter.id.lowercase()
    val titleTrimmed = chapter.title.trim()
    return idLower.endsWith("_ch8") ||
            idLower.endsWith("_8") ||
            idLower == "ch8" ||
            idLower == "chapter_8" ||
            titleTrimmed.startsWith("8.") ||
            titleTrimmed.startsWith("8 ") ||
            titleTrimmed.startsWith("Глава 8", ignoreCase = true)
}

private fun isNinthChapter(chapter: Chapter): Boolean {
    val idLower = chapter.id.lowercase()
    val titleTrimmed = chapter.title.trim()
    return idLower.endsWith("_ch9") ||
            idLower.endsWith("_9") ||
            idLower == "ch9" ||
            idLower == "chapter_9" ||
            titleTrimmed.startsWith("9.") ||
            titleTrimmed.startsWith("9 ") ||
            titleTrimmed.startsWith("Глава 9", ignoreCase = true)
}

private fun isTenthChapter(chapter: Chapter): Boolean {
    val idLower = chapter.id.lowercase()
    val titleTrimmed = chapter.title.trim()
    return idLower.endsWith("_ch10") ||
            idLower.endsWith("_10") ||
            idLower == "ch10" ||
            idLower == "chapter_10" ||
            titleTrimmed.startsWith("10.") ||
            titleTrimmed.startsWith("10 ") ||
            titleTrimmed.startsWith("Глава 10", ignoreCase = true)
}

private fun isEleventhChapter(chapter: Chapter): Boolean {
    val idLower = chapter.id.lowercase()
    val titleTrimmed = chapter.title.trim()
    return idLower.endsWith("_ch11") ||
            idLower.endsWith("_11") ||
            idLower == "ch11" ||
            idLower == "chapter_11" ||
            titleTrimmed.startsWith("11.") ||
            titleTrimmed.startsWith("11 ") ||
            titleTrimmed.startsWith("Глава 11", ignoreCase = true)
}

private fun isTwelfthChapter(chapter: Chapter): Boolean {
    val idLower = chapter.id.lowercase()
    val titleTrimmed = chapter.title.trim()
    return idLower.endsWith("_ch12") ||
            idLower.endsWith("_12") ||
            idLower == "ch12" ||
            idLower == "chapter_12" ||
            titleTrimmed.startsWith("12.") ||
            titleTrimmed.startsWith("12 ") ||
            titleTrimmed.startsWith("Глава 12", ignoreCase = true)
}

private fun isThirteenthChapter(chapter: Chapter): Boolean {
    val idLower = chapter.id.lowercase()
    val titleTrimmed = chapter.title.trim()
    return idLower.endsWith("_ch13") ||
            idLower.endsWith("_13") ||
            idLower == "ch13" ||
            idLower == "chapter_13" ||
            titleTrimmed.startsWith("13.") ||
            titleTrimmed.startsWith("13 ") ||
            titleTrimmed.startsWith("Глава 13", ignoreCase = true)
}

private fun isFourteenthChapter(chapter: Chapter): Boolean {
    val idLower = chapter.id.lowercase()
    val titleTrimmed = chapter.title.trim()
    return idLower.endsWith("_ch14") ||
            idLower.endsWith("_14") ||
            idLower == "ch14" ||
            idLower == "chapter_14" ||
            titleTrimmed.startsWith("14.") ||
            titleTrimmed.startsWith("14 ") ||
            titleTrimmed.startsWith("Глава 14", ignoreCase = true)
}

private fun isFifteenthChapter(chapter: Chapter): Boolean {
    val idLower = chapter.id.lowercase()
    val titleTrimmed = chapter.title.trim()
    return idLower.endsWith("_ch15") ||
            idLower.endsWith("_15") ||
            idLower == "ch15" ||
            idLower == "chapter_15" ||
            titleTrimmed.startsWith("15.") ||
            titleTrimmed.startsWith("15 ") ||
            titleTrimmed.startsWith("Глава 15", ignoreCase = true)
}

private fun buildFirstChapterQuestions(chapterId: String): List<ChapterQuestion> {
    return listOf(
        ChapterQuestion.Choice(
            id = "${chapterId}_th1",
            kind = QuestionKind.THEORY,
            prompt = "Каким является внутреннее сопротивление идеального источника ЭДС (напряжения) и идеального источника тока?",
            options = listOf(
                "У источника ЭДС — 0, у источника тока — бесконечность",
                "У обоих источников — 0",
                "У источника ЭДС — бесконечность, у источника тока — 0"
            ),
            correctIndex = 0,
            explanation = "Идеальный источник ЭДС имеет внутреннее сопротивление, равное нулю, а идеальный источник тока — бесконечности."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th2",
            kind = QuestionKind.THEORY,
            prompt = "Как ведёт себя идеальная катушка индуктивности и идеальный конденсатор в цепи установившегося постоянного тока?",
            options = listOf(
                "Напряжение на катушке равно 0, а ветвь с конденсатором равносильна разомкнутой",
                "Катушка равносильна разомкнутой ветви, а напряжение на конденсаторе равно 0",
                "Оба элемента имеют одинаковое ненулевое активное сопротивление"
            ),
            correctIndex = 0,
            explanation = "При постоянном токе явления самоиндукции нет (напряжение на L равно 0), а постоянный ток через конденсатор не проходит (ветвь разомкнута)."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th3",
            kind = QuestionKind.THEORY,
            prompt = "Какой элемент называется линейным по вольт-амперной характеристике (ВАХ)?",
            options = listOf(
                "Элемент, ВАХ которого является прямой линией",
                "Элемент, работающий только на постоянном токе",
                "Элемент с нулевой проводимостью"
            ),
            correctIndex = 0,
            explanation = "Линейными называют элементы, вольт-амперные характеристики которых являются прямыми линиями."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th4",
            kind = QuestionKind.THEORY,
            prompt = "Сколько независимых уравнений можно составить по первому и второму законам Кирхгофа для цепи с m узлами и p ветвями?",
            options = listOf(
                "(m − 1) по 1-му закону и p − (m − 1) по 2-му закону",
                "m по 1-му закону и p по 2-му закону",
                "(p − 1) по 1-му закону и m по 2-му закону"
            ),
            correctIndex = 0,
            explanation = "Число независимых уравнений по 1-му закону Кирхгофа равно (m − 1), а по 2-му закону — p − (m − 1)."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th5",
            kind = QuestionKind.THEORY,
            prompt = "Какое соединение источников или элементов не допускается без учёта внутренних параметров?",
            options = listOf(
                "Последовательное идеальных источников тока и параллельное идеальных источников напряжения",
                "Последовательное реальных резисторов и параллельное конденсаторов",
                "Последовательное идеальных источников ЭДС и параллельное идеальных источников тока"
            ),
            correctIndex = 0,
            explanation = "Последовательное соединение идеальных источников тока и параллельное идеальных источников напряжения приводят к неопределённости."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th6",
            kind = QuestionKind.THEORY,
            prompt = "Чему равно взаимное сопротивление двух контуров в методе контурных токов, если контурные токи в общей ветви направлены встречно?",
            options = listOf(
                "Оно равно сумме сопротивлений общей ветви со знаком «минус»",
                "Оно всегда равно нулю",
                "Оно равно произведению сопротивлений контуров"
            ),
            correctIndex = 0,
            explanation = "Взаимное сопротивление равно сумме сопротивлений общей ветви: со знаком «+» при согласном направлении контурных токов и «−» при встречном."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th7",
            kind = QuestionKind.THEORY,
            prompt = "В чём состоит суть метода эквивалентного генератора при расчёте тока в одной ветви сложной цепи?",
            options = listOf(
                "Оставшаяся часть цепи заменяется эквивалентным источником с ЭДС E_эг и внутренним сопротивлением R_эг",
                "Все резисторы схемы заменяются на идеальные источники тока",
                "Потенциал всех узлов приравнивается к нулю"
            ),
            correctIndex = 0,
            explanation = "По отношению к исследуемой ветви цепь заменяется эквивалентным генератором с параметрами E_эг и R_эг, после чего I = E_эг / (R_эг + R)."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th8",
            kind = QuestionKind.THEORY,
            prompt = "Какое свойство линейных цепей лежит в основе метода наложения?",
            options = listOf(
                "Любой ток или напряжение равны алгебраической сумме частичных составляющих от каждого источника",
                "Ток в ветви всегда пропорционален квадрату напряжения",
                "Энергия конденсатора при параллельном включении всегда убывает"
            ),
            correctIndex = 0,
            explanation = "По принципу наложения в линейной цепи ток или напряжение определяются суммой частичных составляющих от действия отдельных источников."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th9",
            kind = QuestionKind.THEORY,
            prompt = "Какова главная особенность параллельного соединения элементов?",
            options = listOf(
                "Все элементы находятся под одним и тем же напряжением",
                "Во всех элементах течёт строго одинаковый ток",
                "Эквивалентная ёмкость всегда меньше наименьшей из ёмкостей"
            ),
            correctIndex = 0,
            explanation = "При параллельном соединении начала всех элементов соединены в один узел, а концы — в другой, поэтому напряжение на них одинаково."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th10",
            kind = QuestionKind.THEORY,
            prompt = "Что принимают за неизвестные в методе узловых потенциалов для схемы с m узлами?",
            options = listOf(
                "Потенциалы (m − 1) узлов относительно одного узла, потенциал которого принят равным 0",
                "Только токи во всех контурах схемы",
                "Только мощности источников ЭДС"
            ),
            correctIndex = 0,
            explanation = "Потенциал одного узла выбирают равным 0, а неизвестными являются потенциалы остальных (m − 1) узлов."
        )
    )
}

private fun buildSecondChapterQuestions(chapterId: String): List<ChapterQuestion> {
    return listOf(
        ChapterQuestion.Choice(
            id = "${chapterId}_th1",
            kind = QuestionKind.THEORY,
            prompt = "Как связаны сдвиг фаз φ = ψ_u − ψ_i и фазовые соотношения тока и напряжения на идеальных элементах R, L и C?",
            options = listOf(
                "На R: φ = 0; на L: φ = +π/2 (ток отстаёт от напряжения); на C: φ = −π/2 (напряжение отстаёт от тока)",
                "На R: φ = π/2; на L: φ = 0; на C: φ = +π",
                "На всех трёх элементах сдвиг фаз всегда равен 0"
            ),
            correctIndex = 0,
            explanation = "В резистивном элементе ток и напряжение совпадают по фазе (φ = 0), в индуктивном ток отстаёт от напряжения на π/2 (φ = +π/2), а в ёмкостном напряжение отстаёт от тока на π/2 (φ = −π/2)."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th2",
            kind = QuestionKind.THEORY,
            prompt = "Чему равен коэффициент формы кривой k_f для синусоидальных тока, напряжения или ЭДС?",
            options = listOf(
                "k_f = π / (2√2) ≈ 1,11",
                "k_f = √2 ≈ 1,41",
                "k_f = 2 / π ≈ 0,637"
            ),
            correctIndex = 0,
            explanation = "Коэффициент формы равен отношению действующего значения к среднему за полупериод: k_f = (I_m / √2) / ((2 / π) • I_m) = π / (2√2) ≈ 1,11."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th3",
            kind = QuestionKind.THEORY,
            prompt = "Как изменяются реактивное индуктивное сопротивление X_L и реактивное ёмкостное сопротивление X_C при росте частоты ω?",
            options = listOf(
                "X_L = ωL увеличивается, а X_C = 1/(ωC) уменьшается",
                "Оба сопротивления увеличиваются пропорционально ω",
                "X_L уменьшается, а X_C увеличивается"
            ),
            correctIndex = 0,
            explanation = "Индуктивное сопротивление X_L = ωL прямо пропорционально угловой частоте, а ёмкостное X_C = 1/(ωC) обратно пропорционально ей."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th4",
            kind = QuestionKind.THEORY,
            prompt = "Какой знак имеет реактивная мощность Q в цепи с индуктивным и ёмкостным характером нагрузки?",
            options = listOf(
                "При индуктивном характере Q > 0, при ёмкостном — Q < 0",
                "При индуктивном характере Q < 0, при ёмкостном — Q > 0",
                "Реактивная мощность всегда равна нулю"
            ),
            correctIndex = 0,
            explanation = "Из выражения комплекса полной мощности Ṡ = U̇ • İ* = P ± jQ следует, что при индуктивном характере цепи Q положительна, а при ёмкостном — отрицательна."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th5",
            kind = QuestionKind.THEORY,
            prompt = "Какое условие выполняется при резонансе в цепи синусоидального тока?",
            options = listOf(
                "Ток и напряжение на входе совпадают по фазе, а мнимая часть входного сопротивления (или проводимости) равна 0 при ω_0 = 1/√(LC)",
                "Активное сопротивление равно нулю, а ток равен бесконечности",
                "Сдвиг фаз между током и напряжением равен π/2"
            ),
            correctIndex = 0,
            explanation = "При резонансе на частоте ω_0 = 1/√(LC) реактивная составляющая компенсируется, ток и напряжение совпадают по фазе, а при последовательном соединении X_L = X_C."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th6",
            kind = QuestionKind.THEORY,
            prompt = "В чём состоит главное конструктивное отличие автотрансформатора от обычного трансформатора и каков его главный недостаток?",
            options = listOf(
                "Одна общая обмотка с отводами; недостаток — отсутствие гальванической развязки между первичной и вторичной цепями",
                "Три отдельные обмотки на разных сердечниках; недостаток — невозможность изменять напряжение",
                "Отсутствие сердечника; недостаток — работа только на постоянном токе"
            ),
            correctIndex = 0,
            explanation = "В автотрансформаторе первичная и вторичная цепи связаны одной общей обмоткой, поэтому нет гальванической развязки и ниже электробезопасность при пробое."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th7",
            kind = QuestionKind.THEORY,
            prompt = "Какой четырёхполюсник называют симметричным и обратимым?",
            options = listOf(
                "Симметричный не меняет режимов при перестановке входа и выхода (Ȧ = Ḋ); обратимый позволяет передавать энергию в обоих направлениях (ȦḊ − ḂĊ = 1)",
                "Симметричный содержит только источники тока; обратимый работает только на постоянном токе",
                "Симметричный всегда имеет только два вывода; обратимый не имеет потерь"
            ),
            correctIndex = 0,
            explanation = "Для линейного обратимого четырёхполюсника выполняется соотношение ȦḊ − ḂĊ = 1, а для симметричного дополнительно Ȧ = Ḋ."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th8",
            kind = QuestionKind.THEORY,
            prompt = "Как определяется действующее значение периодического несинусоидального тока I через действующие значения гармоник?",
            options = listOf(
                "Как корень квадратный из суммы квадратов действующих значений постоянной составляющей и всех гармоник: √(I_0² + I_1² + I_2² + …)",
                "Как алгебраическая сумма амплитуд всех гармоник",
                "Как среднеарифметическое значение первой и третьей гармоник"
            ),
            correctIndex = 0,
            explanation = "Действующее значение периодической несинусоидальной величины равно геометрической сумме действующих значений постоянной составляющей и гармоник."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th9",
            kind = QuestionKind.THEORY,
            prompt = "Какой тип электрического фильтра пропускает сигналы на частотах ниже частоты среза и подавляет на частотах выше неё?",
            options = listOf(
                "Фильтр нижних частот (ФНЧ)",
                "Фильтр верхних частот (ФВЧ)",
                "Полосо-заграждающий (режекторный) фильтр"
            ),
            correctIndex = 0,
            explanation = "ФНЧ пропускает частоты ниже частоты среза с малым затуханием и ослабляет более высокие частоты."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th10",
            kind = QuestionKind.THEORY,
            prompt = "Что такое частота среза (граничная частота) электрического фильтра и от чего зависят АЧХ и ФЧХ?",
            options = listOf(
                "Частота спада амплитуды выходного сигнала до 0,7 от входного; АЧХ и ФЧХ зависят от параметров и схемы элементов, а не от амплитуд и фаз входного сигнала",
                "Частота, на которой выходной сигнал всегда равен нулю; АЧХ зависит только от начальной фазы",
                "Максимально возможная частота генератора; АЧХ зависит только от нагрузки"
            ),
            correctIndex = 0,
            explanation = "По материалам раздела частотные характеристики (АЧХ и ФЧХ) определяются элементами схемы и их соединением, а частота среза соответствует спаду до уровня 0,7."
        )
    )
}

private fun buildThirdChapterQuestions(chapterId: String): List<ChapterQuestion> {
    return listOf(
        ChapterQuestion.Choice(
            id = "${chapterId}_th1",
            kind = QuestionKind.THEORY,
            prompt = "Чему равен сдвиг фаз между фазными ЭДС симметричной трёхфазной системы и чему равна их сумма?",
            options = listOf(
                "Сдвиг фаз равен 120° (2π/3), а сумма мгновенных и комплексных фазных ЭДС равна 0",
                "Сдвиг фаз равен 90°, а сумма фазных ЭДС равна 3E",
                "Сдвиг фаз равен 60°, а сумма фазных ЭДС равна E"
            ),
            correctIndex = 0,
            explanation = "В симметричной трёхфазной системе фазные ЭДС сдвинуты на 120° (2π/3), при этом e_A + e_B + e_C = 0 и Ė_A + Ė_B + Ė_C = 0."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th2",
            kind = QuestionKind.THEORY,
            prompt = "Как соотносятся линейные и фазные токи и напряжения при соединении симметричной нагрузки «звездой» и «треугольником»?",
            options = listOf(
                "При звезде: I_л = I_ф, U_л = √3•U_ф; при треугольнике: U_л = U_ф, I_л = √3•I_ф",
                "При звезде: U_л = U_ф, I_л = √3•I_ф; при треугольнике: I_л = I_ф, U_л = √3•U_ф",
                "В обоих соединениях линейные и фазные величины всегда равны между собой"
            ),
            correctIndex = 0,
            explanation = "При соединении звездой линейный ток равен фазному, а линейное напряжение в √3 раз больше фазного; при соединении треугольником — наоборот."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th3",
            kind = QuestionKind.THEORY,
            prompt = "Зачем нужен нейтральный провод в трёхфазной цепи и почему нельзя ставить в него предохранитель?",
            options = listOf(
                "Выравнивает фазные напряжения при несимметричной нагрузке и позволяет подключать однофазные приёмники; предохранитель ставить нельзя, так как его обрыв вызывает перенапряжения на фазах",
                "Увеличивает линейное напряжение в 3 раза; предохранитель обязателен для защиты от короткого замыкания",
                "Нужен только при симметричной нагрузке для уменьшения активной мощности"
            ),
            correctIndex = 0,
            explanation = "Нейтральный провод предотвращает смещение нейтрали при несимметричной нагрузке, а обрыв нейтрали (например, при перегорании предохранителя) приводит к опасным перенапряжениям."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th4",
            kind = QuestionKind.THEORY,
            prompt = "Какое чередование фаз называют прямым и в чём практическое преимущество трёхфазных цепей перед однофазными?",
            options = listOf(
                "Прямое чередование — A-B-C; трёхфазная цепь передаёт энергию с меньшими потерями и меньшим расходом провода, а также даёт два уровня напряжения (U_ф и U_л)",
                "Прямое чередование — A-C-B; трёхфазная цепь всегда требует шести проводов",
                "Прямое чередование зависит только от нагрузки; преимущество — работа только на постоянном токе"
            ),
            correctIndex = 0,
            explanation = "При вращении ротора по часовой стрелке образуется прямое чередование A-B-C, а объединённая трёхфазная система экономичнее по проводу и потерям."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th5",
            kind = QuestionKind.THEORY,
            prompt = "В чём состоят первый и второй законы коммутации?",
            options = listOf(
                "Ток в индуктивности i_L(0_+) = i_L(0_−) и напряжение на ёмкости u_C(0_+) = u_C(0_−) не могут изменяться мгновенно из-за конечной скорости изменения энергии поля",
                "Ток в индуктивности и напряжение на ёмкости в момент коммутации всегда скачком обращаются в ноль",
                "Напряжение на индуктивности и ток через ёмкость никогда не меняются при коммутации"
            ),
            correctIndex = 0,
            explanation = "Мгновенное изменение i_L или u_C означало бы мгновенное изменение энергии W_M = L•i_L²/2 или W_Э = C•u_C²/2, что потребовало бы бесконечно большой мощности."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th6",
            kind = QuestionKind.THEORY,
            prompt = "Что относится к независимым начальным условиям (НУ) и как определяются зависимые начальные условия?",
            options = listOf(
                "Независимые НУ — i_L(0_+) и u_C(0_+) из докоммутационного режима; зависимые НУ — остальные токи, напряжения и производные в t = 0_+ из законов Кирхгофа",
                "Независимые НУ — производные токов; зависимые НУ — всегда нулевые значения ЭДС",
                "Все начальные условия всегда равны нулю независимо от режима до коммутации"
            ),
            correctIndex = 0,
            explanation = "Независимые НУ задаются значениями i_L(0_+) = i_L(0_−) и u_C(0_+) = u_C(0_−), а зависимые вычисляются для t = 0_+ с помощью законов Кирхгофа."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th7",
            kind = QuestionKind.THEORY,
            prompt = "Из каких составляющих складывается полное решение при расчёте переходного процесса классическим методом и в какой интервал практически завершается переходный процесс?",
            options = listOf(
                "Из принуждённой (установившейся) и свободной составляющих; практически переходный процесс длится около (3 ÷ 5)•τ",
                "Только из свободной составляющей; длится ровно 1 секунду",
                "Из принуждённой составляющей и суммы квадратов всех корней; длится бесконечно мало"
            ),
            correctIndex = 0,
            explanation = "Решение ищется в виде x(t) = x_пр(t) + x_св(t), где постоянная времени τ = |1/p|, а длительность процесса на практике оценивают как (3 ÷ 5)•τ."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th8",
            kind = QuestionKind.THEORY,
            prompt = "Какой вид имеет свободная составляющая x_св(t) цепи второго порядка, если корни характеристического уравнения комплексно-сопряжённые p_1,2 = −δ ± jω_0?",
            options = listOf(
                "x_св(t) = A•e^(−δt)•sin(ω_0•t + ψ)",
                "x_св(t) = A_1•t + A_2",
                "x_св(t) = A_1 + A_2•e^(−δt)"
            ),
            correctIndex = 0,
            explanation = "При комплексно-сопряжённых корнях p_1,2 = −δ ± jω_0 свободная составляющая представляет собой затухающее синусоидальное колебание A•e^(−δt)•sin(ω_0•t + ψ)."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th9",
            kind = QuestionKind.THEORY,
            prompt = "В чём состоит основная идея операторного метода расчёта переходных процессов?",
            options = listOf(
                "Оригиналы f(t) переводятся преобразованием Лапласа в изображения F(p), дифференцирование и интегрирование заменяются алгебраическими действиями, после чего находится оригинал",
                "Все нелинейные элементы заменяются на источники постоянного тока без перехода в область p",
                "Переходный процесс рассчитывается только графически без составления уравнений"
            ),
            correctIndex = 0,
            explanation = "Операторный метод сводит интегро-дифференциальные уравнения к алгебраическим относительно изображений F(p) с последующим обратным переходом к оригиналу f(t)."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th10",
            kind = QuestionKind.THEORY,
            prompt = "Какое операторное изображение имеет постоянная величина A (или единичная функция Хевисайда при A = 1) и как записывается формула теоремы разложения для простых корней знаменателя?",
            options = listOf(
                "Изображение A равно A/p; по теореме разложения f(t) = Σ [F_1(p_k) / F_2'(p_k)]•e^(p_k•t)",
                "Изображение A равно p•A; по теореме разложения f(t) = F_1(0) + F_2(0)",
                "Изображение A равно 1/(p + A); по теореме разложения f(t) = ∫ F(p) dp"
            ),
            correctIndex = 0,
            explanation = "Преобразование Лапласа от A даёт A/p, а для F(p) = F_1(p)/F_2(p) с простыми корнями p_k знаменателя оригинал равен Σ [F_1(p_k)/F_2'(p_k)]•e^(p_k•t)."
        )
    )
}

private fun buildFourthChapterQuestions(chapterId: String): List<ChapterQuestion> {
    return listOf(
        ChapterQuestion.Choice(
            id = "${chapterId}_th1",
            kind = QuestionKind.THEORY,
            prompt = "В чём состоит особенность смешанного метода расчёта переходных процессов по сравнению с классическим и операторным?",
            options = listOf(
                "Решение ищется как x(t) = x_св(t) + x_пр(t): принуждённая составляющая находится как в классическом методе, а свободная — операторным методом с начальным условием x_св(0) = x(0) − x_пр(0)",
                "Все величины находятся только численным интегрированием в среде MATLAB без составления операторной схемы",
                "В смешанном методе полностью отсутствует принуждённая составляющая при любых воздействиях"
            ),
            correctIndex = 0,
            explanation = "В смешанном методе x_пр определяется как в классическом методе, а x_св — операторным методом для схемы без внешних источников при x_св(0) = x(0) − x_пр(0)."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th2",
            kind = QuestionKind.THEORY,
            prompt = "Как изображаются в операторной схеме замещения резистор R, катушка индуктивности L с начальным током i(0) и конденсатор C с начальным напряжением u(0)?",
            options = listOf(
                "Резистор — сопротивлением R; катушка — сопротивлением pL и источником ЭДС Li(0); конденсатор — сопротивлением 1/(pC) и источником ЭДС −u(0)/p",
                "Резистор — 1/(pR); катушка — только pL без источника; конденсатор — только pC без источника",
                "Все элементы заменяются на источники постоянного тока без зависимости от p"
            ),
            correctIndex = 0,
            explanation = "В операторной схеме R остаётся R, ветвь с L содержит pL и источник ЭДС Li(0), а ветвь с C — сопротивление 1/(pC) и источник ЭДС −u(0)/p."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th3",
            kind = QuestionKind.THEORY,
            prompt = "Какое условие должно выполняться для сигнала f(t), чтобы существовало преобразование Фурье в спектральном (частотном) методе?",
            options = listOf(
                "Сигнал должен удовлетворять условию абсолютной интегрируемости ∫(−∞..+∞) |f(t)| dt < ∞ (затухать до нуля при t → ±∞)",
                "Сигнал обязательно должен быть периодическим (синус, косинус или меандр)",
                "Сигнал должен неограниченно расти со временем (например, f(t) = t)"
            ),
            correctIndex = 0,
            explanation = "Преобразование Фурье применимо к абсолютно интегрируемым сигналам (затухающим при t → ±∞); периодические, растущие и постоянные сигналы этому условию не удовлетворяют."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th4",
            kind = QuestionKind.THEORY,
            prompt = "Каковы основные ограничения частотного (спектрального) метода анализа переходных процессов?",
            options = listOf(
                "Неприменим к неабсолютно интегрируемым сигналам, нелинейным цепям и цепям с изменяющимися во времени параметрами, а также неудобен при ненулевых начальных условиях",
                "Применим только к нелинейным цепям с переменными параметрами R(t), L(t), C(t)",
                "Не имеет ограничений и всегда проще операторного метода при ненулевых НУ"
            ),
            correctIndex = 0,
            explanation = "Спектральный метод опирается на суперпозицию и стационарность цепи, не работает в нелинейных и нестационарных цепях и неудобен при ненулевых НУ."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th5",
            kind = QuestionKind.THEORY,
            prompt = "Как связаны спектральная характеристика выходного сигнала и комплексная передаточная функция в частотном методе?",
            options = listOf(
                "İ_вых(jω) = İ_вх(jω) • K̇_I(jω) и U̇_вых(jω) = U̇_вх(jω) • K̇_U(jω)",
                "İ_вых(jω) = İ_вх(jω) + K̇_I(jω)",
                "İ_вых(jω) = K̇_I(jω) / İ_вх(jω)"
            ),
            correctIndex = 0,
            explanation = "В частотной области спектр выходной величины равен произведению спектра входного воздействия на соответствующую комплексную передаточную функцию."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th6",
            kind = QuestionKind.THEORY,
            prompt = "В каких случаях целесообразно применять метод интеграла наложения (Дюамеля)?",
            options = listOf(
                "При воздействии произвольной или сложной формы, когда форма реакции в установившемся режиме заранее неизвестна или воздействие задано кусочно",
                "Только при воздействии постоянным током в простейшей цепи первого порядка",
                "Только для расчёта нелинейных цепей с переменными индуктивностями"
            ),
            correctIndex = 0,
            explanation = "Метод Дюамеля разбивает сложное входное воздействие на элементарные ступенчатые или импульсные составляющие и суммирует отклики через переходную h(t) или импульсную g(t) характеристики."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th7",
            kind = QuestionKind.THEORY,
            prompt = "Что называется переходной характеристикой цепи h(t) и какая формула соответствует первой форме интеграла Дюамеля?",
            options = listOf(
                "h(t) — реакция цепи на единичное постоянное входное воздействие (1 В или 1 А) при нулевых НУ; 1-я форма: y(t) = x(0)h(t) + ∫(0..t) x'(τ)h(t − τ) dτ",
                "h(t) — производная входного сигнала; 1-я форма: y(t) = ∫(0..t) x(τ) dτ",
                "h(t) — амплитудно-частотная характеристика на бесконечной частоте"
            ),
            correctIndex = 0,
            explanation = "Переходная характеристика h(t) определяется при подключении схемы с нулевыми независимыми НУ к единичному сигналу 1 В (или 1 А), а 1-я форма интеграла Дюамеля использует x'(τ) и h(t − τ)."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th8",
            kind = QuestionKind.THEORY,
            prompt = "Как записывается прямоугольный импульс высоты u_1 на интервале [t_1, t_2] через запаздывающие единичные функции?",
            options = listOf(
                "u(t) = u_1 • 1(t − t_1) − u_1 • 1(t − t_2)",
                "u(t) = u_1 • 1(t − t_1) + u_1 • 1(t − t_2)",
                "u(t) = u_1 • 1(t − t_1) • 1(t − t_2)"
            ),
            correctIndex = 0,
            explanation = "Прямоугольный импульс амплитуды u_1, начинающийся в момент t_1 и заканчивающийся в t_2, представляется как разность двух запаздывающих ступенчатых функций."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th9",
            kind = QuestionKind.THEORY,
            prompt = "Что выбирают в качестве переменных состояния в методе переменных состояния и каков вид нормальной формы (формы Коши)?",
            options = listOf(
                "Величины, определяющие энергетическое состояние цепи и подчиняющиеся законам коммутации (токи i_L в индуктивностях и напряжения u_C на ёмкостях); система дифференциальных уравнений 1-го порядка с единичными коэффициентами при производных",
                "Только токи во всех резисторах; система алгебраических уравнений без производных",
                "Только напряжения на источниках ЭДС; уравнение одного порядка n с нулевой правой частью"
            ),
            correctIndex = 0,
            explanation = "Переменные состояния (i_L, u_C) характеризуют запасы энергии в L и C, а метод сводит описание к системе уравнений 1-го порядка в форме Коши, удобной для численного решения на ЭВМ."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th10",
            kind = QuestionKind.THEORY,
            prompt = "Каков матричный вид уравнений состояния и уравнения выходных величин в методе переменных состояния?",
            options = listOf(
                "X' = AX + BV (или BU) и Y = CX + DV (или DU)",
                "X' = AX − BV и Y = CX / DV",
                "X = A•X' + B•V' и Y = C + D"
            ),
            correctIndex = 0,
            explanation = "Система уравнений состояния и выхода записывается в матричной форме X' = AX + BV и Y = CX + DV, где X — вектор переменных состояния, V — вектор воздействий, Y — вектор выходов."
        )
    )
}

private fun buildFifthChapterQuestions(chapterId: String): List<ChapterQuestion> {
    return listOf(
        ChapterQuestion.Choice(
            id = "${chapterId}_th1",
            kind = QuestionKind.THEORY,
            prompt = "Какие два физических явления лежат в основе работы генераторов и двигателей и что называется обратимостью электрической машины?",
            options = listOf(
                "Электромагнитная индукция (для генераторов) и электромагнитная сила (для двигателей); обратимость — свойство машины работать как генератором, так и двигателем в зависимости от того, что подаётся на вход",
                "Термоэлектрический эффект Зеебека и эффект Холла; обратимость — работа только при постоянном токе без вращения",
                "Фотоэффект и пьезоэлектрический эффект; обратимость — отсутствие потерь энергии при передаче на большие расстояния"
            ),
            correctIndex = 0,
            explanation = "В генераторе используется электромагнитная индукция, в двигателе — электромагнитная сила (сила Ампера), а свойство изменять направление преобразования энергии называется обратимостью."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th2",
            kind = QuestionKind.THEORY,
            prompt = "Чем отличается асинхронный двигатель с короткозамкнутым ротором от двигателя с фазным ротором?",
            options = listOf(
                "Короткозамкнутый ротор («беличье колесо») проще, дешевле, надёжнее и не требует контактных колец и щёток, но имеет большой пусковой ток; фазный ротор имеет трёхфазную обмотку с контактными кольцами для ввода добавочных сопротивлений",
                "Короткозамкнутый ротор требует питания постоянным током через щётки; фазный ротор не имеет обмоток",
                "Двигатель с фазным ротором всегда вращается строго синхронно с полем статора (S = 0)"
            ),
            correctIndex = 0,
            explanation = "Короткозамкнутый ротор конструктивно проще и не требует обслуживания щёточного узла, а фазный ротор позволяет вводить добавочные сопротивления для снижения пускового тока и регулирования скорости."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th3",
            kind = QuestionKind.THEORY,
            prompt = "Почему асинхронные генераторы практически не применяют в качестве автономных источников электрической энергии?",
            options = listOf(
                "Они не имеют собственного источника возбуждения магнитного поля и могут работать только параллельно с другими (синхронными) генераторами",
                "У них частота вращения ротора всегда равна нулю",
                "Они способны преобразовывать только постоянный ток в переменный"
            ),
            correctIndex = 0,
            explanation = "Асинхронный генератор не имеет собственного возбуждения и работает параллельно с другими генераторами (а маломощные машины применяют как тахогенераторы)."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th4",
            kind = QuestionKind.THEORY,
            prompt = "Какие три тормозных режима существуют у асинхронных машин и какой из них наиболее экономичен с возвратом энергии в сеть?",
            options = listOf(
                "Генераторное торможение, динамическое торможение и торможение противовключением; наиболее экономично генераторное торможение с возвратом энергии в сеть",
                "Рекуперативное, индуктивное и ёмкостное торможение; наиболее экономично торможение противовключением",
                "Динамическое, механическое и вихретоковое торможение; наиболее экономично динамическое"
            ),
            correctIndex = 0,
            explanation = "При генераторном торможении ротор вращается быстрее поля (n_2 > n_1), момент становится тормозным и энергия возвращается в сеть; динамическое требует источника постоянного тока, а противовключение вызывает большие токи и потери."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th5",
            kind = QuestionKind.THEORY,
            prompt = "Почему коэффициент мощности cos φ асинхронного двигателя мал на холостом ходу (0,1–0,2) и возрастает при приближении к номинальной нагрузке (0,85–0,9)?",
            options = listOf(
                "На холостом ходу активная мощность P_1 мала, а реактивная мощность Q_1 остаётся практически такой же, как в номинальном режиме",
                "На холостом ходу реактивная мощность равна нулю, а активная мощность максимальна",
                "При нагрузке частота сети автоматически возрастает в несколько раз"
            ),
            correctIndex = 0,
            explanation = "Поскольку cos φ = P_1 / √(P_1² + Q_1²), при малой нагрузке и сохранении реактивной мощности Q_1 коэффициент мощности невелик; для его повышения при малых нагрузках понижают подведённое напряжение."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th6",
            kind = QuestionKind.THEORY,
            prompt = "В чём главное отличие синхронной машины от асинхронной и для чего применяют неявнополюсные и явнополюсные роторы?",
            options = listOf(
                "В синхронной машине частота вращения ротора равна частоте вращения магнитного поля (n_2 = n_1); неявнополюсные роторы применяют для быстроходных машин (1500 и 3000 об/мин, турбогенераторы), а явнополюсные — для тихоходных и многополюсных (например, гидрогенераторы 50–500 об/мин)",
                "В синхронной машине ротор вращается медленнее поля на величину скольжения 1–6%; явнополюсные роторы ставят только на 3000 об/мин",
                "Синхронная машина не имеет обмотки возбуждения и работает без магнитного потока"
            ),
            correctIndex = 0,
            explanation = "У синхронной машины n_2 = n_1 = 60f/p; быстроходные турбогенераторы выполняют неявнополюсными из-за центробежных сил, а тихоходные гидрогенераторы — явнополюсными."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th7",
            kind = QuestionKind.THEORY,
            prompt = "Как ведёт себя внешняя характеристика U = f(I_я) синхронного генератора при активно-индуктивной и ёмкостной нагрузках?",
            options = listOf(
                "При активно-индуктивной нагрузке (φ > 0) напряжение падает из-за размагничивающего действия реакции якоря, а при ёмкостной (φ < 0) возрастает из-за подмагничивающего действия реакции якоря",
                "При любой нагрузке напряжение остаётся строго равным E_0 при любом токе I_я",
                "При ёмкостной нагрузке напряжение падает сильнее, чем при индуктивной"
            ),
            correctIndex = 0,
            explanation = "При индуктивной нагрузке реакция якоря размагничивает машину (напряжение снижается), при ёмкостной — подмагничивает (напряжение растёт выше E_0)."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th8",
            kind = QuestionKind.THEORY,
            prompt = "Почему пуск синхронного двигателя прямым включением в сеть без пусковой обмотки невозможен и что делают с обмоткой возбуждения при асинхронном пуске?",
            options = listOf(
                "Из-за инерции ротор не успевает сразу подхватить быстро вращающееся поле (средний момент за период равен нулю); при пуске обмотку возбуждения замыкают на активное сопротивление, чтобы в ней не возникла опасная ЭДС (в 20–30 раз выше номинальной), а при ~0,95•n_1 подают постоянный ток",
                "Ротор синхронного двигателя начинает вращаться сам только при отключённом питании статора; обмотку возбуждения оставляют разомкнутой для повышения момента",
                "Синхронный двигатель запускается только при частоте тока 0 Гц"
            ),
            correctIndex = 0,
            explanation = "При асинхронном пуске пусковая обмотка («беличье колесо») разгоняет ротор до ~0,95•n_1, обмотка возбуждения замыкается на резистор во избежание пробоя изоляции, затем подаётся постоянный ток для втягивания в синхронизм."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th9",
            kind = QuestionKind.THEORY,
            prompt = "Какую роль выполняет коллектор в генераторе постоянного тока, что такое реакция якоря и зачем нужны добавочные полюсы?",
            options = listOf(
                "Коллектор работает как механический выпрямитель, преобразуя переменный ток в витках во внешнюю цепь неизменного направления; реакция якоря — искажение и ослабление поля потоком якоря; добавочные полюсы улучшают коммутацию и уменьшают искрение под щётками",
                "Коллектор увеличивает частоту переменного тока в 10 раз; реакция якоря всегда увеличивает ЭДС в 2 раза",
                "Добавочные полюсы предназначены только для охлаждения корпуса двигателя"
            ),
            correctIndex = 0,
            explanation = "В витке якоря ЭДС переменная, а коллектор со щётками обеспечивает однонаправленный ток во внешней цепи; добавочные полюсы улучшают коммутацию, а компенсационная обмотка компенсирует реакцию якоря."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th10",
            kind = QuestionKind.THEORY,
            prompt = "Каково назначение сельсина, вентильного двигателя и умформера согласно классификации электрических машин?",
            options = listOf(
                "Сельсин — дистанционная передача угла поворота или вращения; вентильный двигатель — машина постоянного тока с полупроводниковым коммутатором вместо коллектора; умформер — преобразование рода тока, частоты, числа фаз или напряжений (обычно парой машин на одном валу)",
                "Сельсин — мощный генератор электростанции; вентильный двигатель — статический трансформатор без ротора",
                "Умформер — датчик угла рассогласования; вентильный двигатель работает только от переменного тока без коммутатора"
            ),
            correctIndex = 0,
            explanation = "Сельсин служит для синхронной передачи угла/вращения, вентильный двигатель заменяет коллектор полупроводниковым коммутатором, а умформер преобразует параметры электрической энергии."
        )
    )
}

private fun buildSixthChapterQuestions(chapterId: String): List<ChapterQuestion> {
    return listOf(
        ChapterQuestion.Choice(
            id = "${chapterId}_th1",
            kind = QuestionKind.THEORY,
            prompt = "Какими четырьмя векторными величинами характеризуется электромагнитное поле в некоторой области пространства?",
            options = listOf(
                "Напряжённость электрического поля E, электрическая индукция D, напряжённость магнитного поля H и магнитная индукция B",
                "Напряжённость электрического поля E, магнитный поток Φ, напряжённость магнитного поля H и сила F",
                "Магнитное напряжение U_M, электрическая индукция D, магнитная индукция B и потокосцепление Ψ"
            ),
            correctIndex = 0,
            explanation = "Электромагнитное поле описывается четырьмя векторными величинами: E, D, H и B."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th2",
            kind = QuestionKind.THEORY,
            prompt = "В чём принципиальное отличие магнитных силовых линий от силовых линий электростатического поля?",
            options = listOf(
                "Магнитные силовые линии всегда замкнуты, а линии электростатического поля в большинстве случаев разомкнуты",
                "Магнитные силовые линии всегда разомкнуты, а электрические силовые линии замкнуты",
                "Магнитные линии вне магнита направлены от южного полюса к северному"
            ),
            correctIndex = 0,
            explanation = "Магнитные силовые линии не имеют начала и конца — они всегда замкнуты."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th3",
            kind = QuestionKind.THEORY,
            prompt = "Какое соотношение относительной магнитной проницаемости μ характерно для ферромагнетиков и диамагнетиков?",
            options = listOf(
                "У ферромагнетиков μ ≫ 1, у диамагнетиков μ < 1",
                "У ферромагнетиков μ < 1, у диамагнетиков μ ≫ 1",
                "У обоих классов материалов μ ≈ 1"
            ),
            correctIndex = 0,
            explanation = "Ферромагнетики резко усиливают магнитное поле (μ ≫ 1), а диамагнетики немного ослабляют его (μ < 1)."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th4",
            kind = QuestionKind.THEORY,
            prompt = "Что происходит с ферромагнетиком при нагревании выше температуры точки Кюри (T_C)?",
            options = listOf(
                "Он теряет ферромагнитные свойства и переходит в состояние парамагнетика",
                "Он становится сверхпроводником с нулевым сопротивлением",
                "Его остаточная индукция B_r возрастает в несколько раз"
            ),
            correctIndex = 0,
            explanation = "Выше температуры точки Кюри тепловое движение разрушает магнитное упорядочение доменов, и ферромагнетик становится парамагнетиком."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th5",
            kind = QuestionKind.THEORY,
            prompt = "В чём состоит прямая задача расчёта неразветвлённой магнитной цепи?",
            options = listOf(
                "По заданному магнитному потоку Φ или индукции B найти МДС F или ток катушки I",
                "По заданному току катушки найти температуру Кюри материала сердечника",
                "По заданной частоте сети найти активное сопротивление обмотки"
            ),
            correctIndex = 0,
            explanation = "Прямая задача расчёта магнитной цепи состоит в определении МДС F и тока катушки I по заданному магнитному потоку Φ (или индукции B)."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th6",
            kind = QuestionKind.THEORY,
            prompt = "Чему равна циркуляция вектора напряжённости магнитного поля H вдоль замкнутого контура согласно закону полного тока?",
            options = listOf(
                "Алгебраической сумме токов, охватываемых этим замкнутым контуром",
                "Магнитному потоку Φ через поверхность, ограниченную контуром",
                "Произведению магнитной индукции B на длину контура"
            ),
            correctIndex = 0,
            explanation = "По закону полного тока циркуляция вектора H по замкнутому контуру равна алгебраической сумме токов, сцепленных с этим контуром."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th7",
            kind = QuestionKind.THEORY,
            prompt = "Как формулируется первый закон Кирхгофа для магнитной цепи?",
            options = listOf(
                "Алгебраическая сумма магнитных потоков в узле магнитной цепи равна нулю",
                "Сумма МДС в замкнутом контуре равна сумме падений магнитных напряжений",
                "Магнитный поток в ветви всегда равен произведению МДС на магнитное сопротивление"
            ),
            correctIndex = 0,
            explanation = "Первый закон Кирхгофа для магнитной цепи выражает непрерывность магнитного потока: Σ Φ_k = 0 в любом узле."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th8",
            kind = QuestionKind.THEORY,
            prompt = "При синусоидальном изменении магнитного потока Φ на какой угол сдвинута наводимая в катушке ЭДС e?",
            options = listOf(
                "ЭДС отстаёт от магнитного потока на 90° (π/2)",
                "ЭДС совпадает по фазе с магнитным потоком (0°)",
                "ЭДС опережает магнитный поток на 180° (π)"
            ),
            correctIndex = 0,
            explanation = "По закону электромагнитной индукции e = −dΨ/dt, поэтому при гармоническом потоке ЭДС отстаёт от потока на четверть периода (90°)."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th9",
            kind = QuestionKind.THEORY,
            prompt = "Из каких составляющих складываются потери мощности в стали (P_ст) при переменном магнитном поле?",
            options = listOf(
                "Из потерь на гистерезис и потерь от вихревых токов",
                "Только из потерь на вихревые токи в обмотке",
                "Из потерь на гистерезис и активных потерь в диэлектрике"
            ),
            correctIndex = 0,
            explanation = "Потери в стальном сердечнике при переменном перемагничивании складываются из потерь на гистерезис и потерь от вихревых токов."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th10",
            kind = QuestionKind.THEORY,
            prompt = "Каким будет ток в катушке с ферромагнитным сердечником при синусоидальном магнитном потоке с учётом потерь на гистерезис?",
            options = listOf(
                "Несинусоидальным и несимметричным относительно максимума потока, с выраженными нечётными гармониками",
                "Строго синусоидальным с нулевыми высшими гармониками",
                "Постоянным во времени без пульсаций"
            ),
            correctIndex = 0,
            explanation = "Из-за нелинейности кривой намагничивания и петли гистерезиса ток при синусоидальном потоке искажается и содержит нечётные гармоники."
        )
    )
}

private fun buildSeventhChapterQuestions(chapterId: String): List<ChapterQuestion> {
    return listOf(
        ChapterQuestion.Choice(
            id = "${chapterId}_th1",
            kind = QuestionKind.THEORY,
            prompt = "Какие зажимы индуктивно связанных катушек называются одноимёнными и как они обозначаются на электрических схемах?",
            options = listOf(
                "Зажимы, при одинаковых направлениях токов относительно которых магнитные потоки самоиндукции и взаимоиндукции складываются; обозначаются жирными точками или звёздочками",
                "Зажимы, при которых магнитные потоки катушек всегда направлены навстречу друг другу; обозначаются знаком плюс",
                "Зажимы с наибольшим активным сопротивлением обмоток; обозначаются пунктирной линией"
            ),
            correctIndex = 0,
            explanation = "Одноимёнными называют зажимы индуктивно связанных катушек, при одинаковых направлениях токов относительно которых магнитные потоки складываются; на схемах их отмечают жирными точками или звёздочками."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th2",
            kind = QuestionKind.THEORY,
            prompt = "Чему равны полная индуктивность и полное комплексное сопротивление двух последовательно соединённых индуктивно связанных катушек при согласном и встречном включении?",
            options = listOf(
                "При согласном: L_согл = L_1 + L_2 + 2M и Z_согл = R_1 + R_2 + jω(L_1 + L_2 + 2M); при встречном: L_встр = L_1 + L_2 − 2M и Z_встр = R_1 + R_2 + j(X_L1 + X_L2 − 2X_M)",
                "При согласном: L_согл = L_1 + L_2 − 2M; при встречном: L_встр = L_1 + L_2 + 2M",
                "В обоих случаях полная индуктивность равна L_1 + L_2 + M без учёта знака M"
            ),
            correctIndex = 0,
            explanation = "При согласном включении потоки складываются (добавляется +2M или +2X_M), а при встречном — направлены навстречу (вычитается −2M или −2X_M); по разности X_согл − X_встр = 4X_M определяют X_M."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th3",
            kind = QuestionKind.THEORY,
            prompt = "Почему метод узловых потенциалов непосредственно не применим для расчёта цепей с взаимной индуктивностью и в чём состоит правило магнитной развязки для узла из трёх ветвей?",
            options = listOf(
                "Ток в ветви зависит не только от напряжения на ней и ЭДС ветви, но и от токов других индуктивно связанных ветвей; при развязке узла с тремя ветвями (две из них связаны) в первые две добавляют сопротивление ∓X_M, а в третью — ±X_M (верхние знаки — при соединении одноимённых зажимов в узле)",
                "Метод узловых потенциалов неприменим из-за невозможности использовать законы Кирхгофа; развязка применима только для шести связанных ветвей с добавлением +4X_M в каждую ветвь",
                "Ток в ветви зависит только от активного сопротивления R; при развязке все индуктивности заменяются на резисторы"
            ),
            correctIndex = 0,
            explanation = "Из-за влияния токов связанных ветвей узловой метод напрямую не применяется; после магнитной развязки (при сходимости в узле не более трёх ветвей) эквивалентная схема без магнитных связей допускает расчёт любыми методами."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th4",
            kind = QuestionKind.THEORY,
            prompt = "Как классифицируются электроизмерительные приборы по методу измерения и по способу представления измеряемой величины?",
            options = listOf(
                "По методу измерения — приборы непосредственного измерения, приборы сравнения (мостовые и компенсационные) и дифференциальные; по способу представления — аналоговые и цифровые",
                "Только по роду тока — приборы постоянного тока и приборы высокого напряжения",
                "По методу измерения — только генераторные и параметрические; по представлению — только стрелочные"
            ),
            correctIndex = 0,
            explanation = "По методу измерения выделяют приборы непосредственного измерения, сравнения и дифференциальные, а по способу индикации — аналоговые и цифровые."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th5",
            kind = QuestionKind.THEORY,
            prompt = "В чём состоят основные особенности приборов магнитоэлектрической и электромагнитной систем?",
            options = listOf(
                "Магнитоэлектрические имеют равномерную шкалу (α = C_I•I), высокую чувствительность и малую погрешность, работают на постоянном токе; электромагнитные имеют неравномерную шкалу (α = C_I•I²), применимы на постоянном и переменном токе, но имеют класс точности не выше 1,5 из-за гистерезиса и влияния внешних полей",
                "Магнитоэлектрические имеют квадратичную шкалу и применяются до сотен киловольт; электромагнитные имеют равномерную шкалу и работают только на постоянном токе",
                "Обе системы имеют абсолютно одинаковую шкалу и не подвержены влиянию внешних магнитных полей и перегрузок"
            ),
            correctIndex = 0,
            explanation = "У магнитоэлектрических приборов угол отклонения пропорционален току (равномерная шкала), а у электромагнитных — квадрату тока (неравномерная шкала, работа на AC/DC, класс точности не выше 1,5)."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th6",
            kind = QuestionKind.THEORY,
            prompt = "Каково назначение элементов обобщённой структурной схемы цифрового измерительного прибора и каковы его преимущества перед аналоговыми приборами?",
            options = listOf(
                "Предварительный преобразователь переводит величину x в напряжение u_x или интервал времени, АЦП формирует цифровой код N_x, декадный счётчик — двоично-десятичный код K_2/10, дешифратор — десятичный код K_10 для цифрового отсчётного устройства; цифровые приборы обеспечивают высокое быстродействие (до 500 изм./с), точность (до 0,01%), помехоустойчивость и связь с ЭВМ",
                "Дешифратор преобразует аналоговый сигнал в постоянный ток, а АЦП отображает цифры на шкале; точность ниже, чем у стрелочных приборов",
                "Цифровой прибор состоит только из катушки и спиральной пружины и не требует преобразователей кода"
            ),
            correctIndex = 0,
            explanation = "Структурная схема цифрового прибора включает предварительный преобразователь, АЦП, декадный счётчик, дешифратор и цифровое отсчётное устройство, уменьшая субъективную ошибку и повышая точность и быстродействие."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th7",
            kind = QuestionKind.THEORY,
            prompt = "По каким признакам классифицируют датчики неэлектрических величин и в чём состоит принцип работы термопары?",
            options = listOf(
                "Датчики делят по физическому принципу, виду выходного сигнала (генерирующие и параметрические) и виду измеряемой величины; термопара работает за счёт термо-ЭДС e(T_1, T_0) = k_T(T_1 − T_0) на концах двух спаянных разнородных проводников при нагреве рабочего спая",
                "Датчики делят только по цвету корпуса; термопара основана на изменении сопротивления катушки индуктивности при сжатии",
                "Термопара относится к параметрическим датчикам давления и не зависит от температуры холодного спая T_0"
            ),
            correctIndex = 0,
            explanation = "Термоэлектрический датчик (термопара, например хромель-копель или хромель-алюмель) вырабатывает термо-ЭДС при разности температур горячего T_1 и холодного T_0 спаев."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th8",
            kind = QuestionKind.THEORY,
            prompt = "Как устроены контакторы и реле, что такое коэффициент возврата k_в и чем различаются плавкий предохранитель и биметаллический автомат защиты?",
            options = listOf(
                "Контакторы и реле содержат электромагнит (часто с пусковой ПО и удерживающей УдО обмотками и вспомогательным контактом ВК) и контактную систему (НО и НЗ контакты); k_в = U_отп / U_сраб = I_отп / I_сраб (обычно 0,2–0,4); предохранитель одноразовый (с инерционной и безынерционной частями, при токах > 10 А — с дугогасящим наполнителем), а биметаллический автомат — многократного действия",
                "Контакторы рассчитаны на меньшие токи, чем реле; коэффициент возврата всегда больше 1; предохранитель многоразовый и срабатывает за счёт изгиба биметаллической пластины",
                "Реле не имеет контактов и используется только для заземления корпусов электроустановок"
            ),
            correctIndex = 0,
            explanation = "Контакторы коммутируют большие токи по сравнению с реле; при перегрузках и КЗ плавкий предохранитель расплавляется однократно, тогда как биметаллический автомат срабатывает многократно за счёт изгиба биметаллической пластины."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th9",
            kind = QuestionKind.THEORY,
            prompt = "В чём различие между рабочим и защитным заземлением и как работает защитное зануление в сетях до 1000 В с заземлённой нейтралью?",
            options = listOf(
                "При рабочем заземлении с землёй соединяется нейтраль (нулевой провод), а при защитном — металлические нетоковедущие части (корпус), которые могут оказаться под напряжением при пробое изоляции (снижается напряжение прикосновения); защитное зануление соединяет корпус с дважды заземлённым нулевым проводом для снижения сопротивления цепи КЗ и напряжения прикосновения",
                "Рабочее и защитное заземление — одно и то же; защитное зануление применяется только в сетях постоянного тока без заземлённой нейтрали",
                "Защитное заземление повышает потенциал корпуса до фазного значения, а при освобождении пострадавшего от тока разрешается касаться его голой рукой"
            ),
            correctIndex = 0,
            explanation = "Защитное заземление и защитное зануление снижают опасное напряжение прикосновения при повреждении изоляции; при освобождении пострадавшего от действия тока нельзя касаться оголённых участков тела голой рукой."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th10",
            kind = QuestionKind.THEORY,
            prompt = "Какие цепи называют нелинейными, чем отличаются инерционные и безынерционные резистивные нелинейные элементы и в чём суть метода проекций?",
            options = listOf(
                "Нелинейная цепь содержит хотя бы один нелинейный элемент (в ней не выполняется принцип наложения); у инерционных элементов (например, лампа накаливания на достаточно высокой частоте) ВАХ для мгновенных значений линейна, у безынерционных (диоды, транзисторы) — нелинейна; метод проекций строит форму тока по точкам, проецируя мгновенные значения u(t_1) на ВАХ i(u) и перенося токи в координатную плоскость (t, i)",
                "Нелинейная цепь всегда содержит только идеальные резисторы с постоянным сопротивлением и подчиняется принципу суперпозиции; метод проекций применим только для расчёта магнитных цепей",
                "У безынерционных элементов при гармоническом напряжении ток всегда строго гармонический без искажений формы"
            ),
            correctIndex = 0,
            explanation = "В нелинейных цепях не работает принцип наложения; при воздействии u(t) = U_0 + U_m sin(ωt) на нелинейное сопротивление метод проекций позволяет поточечно построить форму тока и выявить негармоничность переменного тока."
        )
    )
}

private fun buildEighthChapterQuestions(chapterId: String): List<ChapterQuestion> {
    return listOf(
        ChapterQuestion.Choice(
            id = "${chapterId}_th1",
            kind = QuestionKind.THEORY,
            prompt = "Как изменяются сопротивление и электропроводность собственного полупроводника при повышении температуры (T > 0 К) и что такое генерация и рекомбинация носителей заряда?",
            options = listOf(
                "При повышении температуры усиливается генерация пар «электрон — дырка», концентрация носителей растёт, электропроводность увеличивается, а сопротивление уменьшается; генерация — образование пары «электрон — дырка», рекомбинация — восстановление ковалентной связи",
                "При повышении температуры сопротивление полупроводника возрастает, а свободные носители заряда исчезают",
                "В чистом полупроводнике при температуре выше абсолютного нуля число дырок всегда больше числа электронов в десятки раз"
            ),
            correctIndex = 0,
            explanation = "С ростом температуры увеличивается число свободных электронов и дырок (генерация), поэтому проводимость растёт, а сопротивление падает; обратный процесс восстановления ковалентной связи называется рекомбинацией."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th2",
            kind = QuestionKind.THEORY,
            prompt = "Чем отличаются полупроводники n-типа и p-типа и какие примеси называются донорными и акцепторными?",
            options = listOf(
                "Полупроводник n-типа получают при легировании элементами V группы (As, P, Sb — донорная примесь, избыток электронов, основные носители — электроны); p-типа — элементами III группы (In, B, Al — акцепторная примесь, недостаток электронов, основные носители — дырки)",
                "Полупроводник n-типа получают добавлением элементов III группы с избытком дырок, а p-типа — элементов V группы с избытком электронов",
                "В примесных полупроводниках отсутствуют неосновные носители заряда при любых температурах"
            ),
            correctIndex = 0,
            explanation = "Донорные примеси (V группа) создают избыток электронов (n-тип), а акцепторные (III группа) — дырочную проводимость (p-тип)."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th3",
            kind = QuestionKind.THEORY,
            prompt = "Что представляет собой обеднённый слой p-n-перехода и как он ведёт себя при прямом и обратном смещении?",
            options = listOf(
                "Слой на границе p- и n-областей, обеднённый свободными носителями из-за рекомбинации и действующий как потенциальный барьер; при прямом смещении (плюс на аноде/p, минус на катоде/n) толщина слоя и барьер уменьшаются и идёт большой прямой ток, при обратном — слой расширяется, барьер растёт и течёт малый обратный ток утечки",
                "При прямом смещении обеднённый слой расширяется и полностью блокирует ток, а при обратном — исчезает и пропускает большой ток",
                "Обеднённый слой имеет одинаковую толщину и высоту потенциального барьера при любой полярности напряжения"
            ),
            correctIndex = 0,
            explanation = "Прямое напряжение снижает потенциальный барьер и вызывает рост прямого тока (в мА), а обратное — расширяет обеднённый слой, оставляя лишь малый обратный ток утечки (в мкА) неосновных носителей до пробоя."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th4",
            kind = QuestionKind.THEORY,
            prompt = "В чём состоят различия между точечными и плоскостными диодами, а также между электрическим и тепловым пробоем p-n-перехода?",
            options = listOf(
                "Точечные диоды имеют малую площадь и ёмкость (< 1 пФ) и работают до СВЧ при малых токах (до 20 мА), плоскостные имеют большую ёмкость (десятки пФ), ограничены по частоте (до десятков кГц) и выдерживают токи до сотен ампер; электрический пробой обратим (на нём работают стабилитроны), а тепловой пробой необратим из-за перегрева и разрушения структуры",
                "Точечные диоды применяют для выпрямления токов до сотен ампер на 50 Гц, а плоскостные — только на СВЧ; тепловой пробой всегда обратим после снятия напряжения",
                "При электрическом пробое структура кристалла всегда разрушается безвозвратно, а при тепловом напряжение остаётся постоянным"
            ),
            correctIndex = 0,
            explanation = "Малая площадь точечного перехода обеспечивает малую ёмкость и высокое быстродействие, а обратимый электрический пробой используется в стабилитронах (в отличие от необратимого теплового пробоя)."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th5",
            kind = QuestionKind.THEORY,
            prompt = "Как соотносятся статическое (по постоянному току) и дифференциальное (по переменному току) сопротивления диода, а также чем различаются ВАХ германиевых и кремниевых диодов?",
            options = listOf(
                "Статическое сопротивление r = U_0 / I_0 всегда положительно, а дифференциальное r_диф = ΔU / ΔI может быть и отрицательным в зависимости от участка ВАХ; у германиевых диодов обратный ток больше, прямое напряжение для того же тока меньше, поэтому крутизна ВАХ выше и тепловой пробой наступает быстрее, чем у кремниевых",
                "Статическое сопротивление может быть отрицательным, а дифференциальное всегда положительно; кремниевые диоды имеют меньшее прямое падение напряжения и больший ток утечки, чем германиевые",
                "Статическое и дифференциальное сопротивления всегда равны друг другу на любом участке ВАХ"
            ),
            correctIndex = 0,
            explanation = "По ВАХ определяют статическое сопротивление (r_пр, r_обр), дифференциальное сопротивление (r_диф.пр, r_диф.обр) и крутизну (S = ΔI / ΔU); при нагреве обратный ток растёт быстрее прямого из-за усиленной генерации пар."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th6",
            kind = QuestionKind.THEORY,
            prompt = "Как работает выпрямительный мост (четырёхдиодный двухполупериодный выпрямитель) и зачем в выпрямителях используют сглаживающий конденсатор?",
            options = listOf(
                "В каждую полуволну переменного напряжения открыты попарно два диода и закрыты два других, поэтому на нагрузке формируется однополярное пульсирующее напряжение с удвоенной частотой пульсаций; сглаживающий конденсатор заряжается в пики напряжения и отдаёт энергию в паузах, уменьшая пульсации",
                "Диодный мост пропускает только одну полуволну входного сигнала с частотой 50 Гц, а конденсатор полностью срезает постоянную составляющую",
                "В диодном мосту все четыре диода открыты одновременно в течение всего периода"
            ),
            correctIndex = 0,
            explanation = "Мостовая схема на четырёх диодах (VD1–VD4) преобразует обе полуволны в однополярный сигнал удвоенной частоты, а конденсатор сглаживает пульсации выходного напряжения."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th7",
            kind = QuestionKind.THEORY,
            prompt = "Каково назначение стабилитрона, стабистора и варикапа и какая характеристика является основной для варикапа?",
            options = listOf(
                "Стабилитрон стабилизирует напряжение на заданном обратном пробивном участке, стабистор — на прямом смещении, варикап работает как электрически управляемая ёмкость за счёт зависимости барьерной ёмкости от обратного напряжения (основная характеристика — вольт-фарадная)",
                "Варикап предназначен для стабилизации постоянного тока в прямом включении, а его основная характеристика — обратная ветвь ВАХ",
                "Стабилитрон и стабистор используются исключительно в качестве излучающих приборов видимого света"
            ),
            correctIndex = 0,
            explanation = "При росте обратного напряжения обеднённый слой варикапа расширяется (ограничиваясь толщиной базы), и его ёмкость уменьшается по вольт-фарадной характеристике."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th8",
            kind = QuestionKind.THEORY,
            prompt = "В чём особенности туннельного диода, обращённого диода и диода Шоттки?",
            options = listOf(
                "У туннельного диода на прямой ветви ВАХ есть участок с отрицательным дифференциальным сопротивлением; у обращённого проводимость при обратном напряжении больше, чем при прямом; у диода Шоттки переход «металл — полупроводник» без накопления заряда неосновных носителей обеспечивает малое время переключения и меньшее прямое напряжение, чем у кремниевого p-n-диода",
                "Диод Шоттки имеет большое накопление неосновных носителей в базе и работает только на сетевой частоте 50 Гц",
                "Туннельный диод не имеет области отрицательного дифференциального сопротивления и применяется только как фотоприёмник"
            ),
            correctIndex = 0,
            explanation = "Туннельные диоды используют для усиления, генерации и переключения, диоды Шоттки — в логике ТТЛШ и высокочастотных выпрямителях благодаря отсутствию инжекции неосновных носителей и малому падению напряжения."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th9",
            kind = QuestionKind.THEORY,
            prompt = "Как работают излучающие диоды, фотодиоды и оптроны (оптопары) и какое преимущество даёт оптрон?",
            options = listOf(
                "Излучающие диоды (светодиоды, ИК-диоды, лазерные диоды) излучают кванты энергии, фотодиоды работают на внутреннем фотоэффекте под действием света, а оптрон объединяет источник и приёмник излучения в одном корпусе, обеспечивая гальваническую развязку цепей",
                "Оптрон соединяет вход и выход только сплошным металлическим проводником без оптической связи и не даёт гальванической развязки",
                "Фотодиод всегда излучает когерентный свет при подаче обратного напряжения без освещения"
            ),
            correctIndex = 0,
            explanation = "В диодном оптроне (например, светодиод из арсенида галлия и кремниевый фотодиод) сигнал передаётся оптически с обеспечением гальванической развязки и высокого быстродействия."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th10",
            kind = QuestionKind.THEORY,
            prompt = "Как расшифровывается обозначение диода по системе маркировки (например, КД208А) и какие резисторы применяют при последовательном и параллельном соединении диодов?",
            options = listOf(
                "Первый знак задаёт материал (Г/1 — Ge, К/2 — Si, А/3 — Ga, И/4 — In), второй — тип/назначение (Д — выпрямительный, В — варикап, И — туннельный/обращённый, С — стабилитрон/стабистор, Л — излучающий), далее цифры и буква группы; при последовательном включении ставят выравнивающие/шунтирующие резисторы R_ш для равномерного распределения обратного напряжения, а при параллельном — уравнительные резисторы R_у для выравнивания токов",
                "Буква К в начале означает калий, цифра 2 — число выводов, а при параллельном соединении диодов резисторы никогда не применяют",
                "При последовательном соединении диодов обратное напряжение всегда распределяется строго поровну без шунтирующих резисторов"
            ),
            correctIndex = 0,
            explanation = "Шунтирующие резисторы при последовательном соединении выравнивают обратные напряжения из-за разброса обратных сопротивлений, а уравнительные резисторы при параллельном — выравнивают прямые токи при неизбежном увеличении потерь мощности на них."
        )
    )
}

private fun buildNinthChapterQuestions(chapterId: String): List<ChapterQuestion> {
    return listOf(
        ChapterQuestion.Choice(
            id = "${chapterId}_th1",
            kind = QuestionKind.THEORY,
            prompt = "В чём состоит принципиальное отличие биполярного транзистора от полевого (униполярного) по носителям заряда и способу управления?",
            options = listOf(
                "В биполярном транзисторе участвуют носители обоих знаков (электроны и дырки), а управление осуществляется током; в полевом ток обусловлен основными носителями одного знака, а управление — напряжением (входной ток затвора близок к нулю)",
                "В биполярном транзисторе управление осуществляется напряжением, а в полевом — только током базы",
                "В полевом транзисторе в переносе заряда всегда участвуют и электроны, и дырки в равных долях"
            ),
            correctIndex = 0,
            explanation = "Биполярный транзистор управляется током и использует носители обоих знаков, а полевой — напряжением (поперечным электрическим полем) и работает за счёт основных носителей одного знака."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th2",
            kind = QuestionKind.THEORY,
            prompt = "Как устроен биполярный транзистор, почему чаще применяют n-p-n-структуры и каковы четыре режима его работы?",
            options = listOf(
                "Состоит из трёх областей (эмиттер, тонкая база, коллектор) и двух p-n-переходов; n-p-n применяют чаще из-за большей подвижности электронов; режимы: активный (Э-Б открыт, К-Б закрыт), отсечки (оба закрыты), насыщения (оба открыты) и инверсный (Э-Б закрыт, К-Б открыт)",
                "Состоит из четырёх слоёв и трёх p-n-переходов; в активном режиме оба перехода открыты, а в режиме насыщения оба закрыты",
                "В биполярном транзисторе база всегда толще эмиттера и коллектора, а инверсный режим даёт наибольшее усиление"
            ),
            correctIndex = 0,
            explanation = "В активном режиме эмиттерный переход смещён прямо, а коллекторный обратно; в насыщении открыты оба перехода (для кремния U_бэ > 0,6 В, U_кб < −0,4 В, U_кэ.нас ≈ 0,2–0,3 В); при отсечке при U_бэ < 0,6 В (или I_б = 0) токи пренебрежимо малы."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th3",
            kind = QuestionKind.THEORY,
            prompt = "Как связаны токи I_э, I_б и I_к биполярного транзистора в активном режиме и что обозначают коэффициенты α и β?",
            options = listOf(
                "I_э = I_к + I_б, I_к = α•I_э и I_к = β•I_б, где α = I_к/I_э — коэффициент передачи тока эмиттера (для интегральных транзисторов ~0,99–0,995), а β = α/(1 − α) — коэффициент усиления тока базы (~50–200)",
                "I_б = I_э + I_к, а β всегда меньше α и лежит в пределах 0,1–0,5",
                "В активном режиме ток коллектора не зависит от тока базы и определяется только сопротивлением нагрузки"
            ),
            correctIndex = 0,
            explanation = "Из-за малой толщины базы и сильного легирования эмиттера инжектированные носители в основном проходят в коллектор, обеспечивая α ≈ 0,99–0,995 и большой коэффициент усиления по току базы β = α/(1 − α)."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th4",
            kind = QuestionKind.THEORY,
            prompt = "Как соотносятся схемы включения биполярного транзистора с общим эмиттером (ОЭ), общей базой (ОБ) и общим коллектором (ОК)?",
            options = listOf(
                "Схема ОЭ даёт усиление по току, напряжению и мощности (наиболее распространена, инвертирует сигнал); ОБ — усиление по напряжению, малые R_вх и хорошие частотные/температурные свойства, но I_к < I_э; ОК (эмиттерный повторитель) — усиление по току и мощности при K_U ≈ 1, большое R_вх и малое R_вых",
                "Схема ОК имеет наибольшее усиление по напряжению, а схема ОБ — наибольшее усиление по току и наихудшие частотные свойства",
                "Все три схемы имеют одинаковые входные и выходные сопротивления и не усиливают мощность"
            ),
            correctIndex = 0,
            explanation = "В схеме ОЭ на вход подают U_бэ / I_б, на выходе снимают U_кэ / I_к с инверсией фазы; ОБ отличается лучшими высокочастотными и температурными свойствами, а ОК — согласованием сопротивлений (большое R_вх, малое R_вых)."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th5",
            kind = QuestionKind.THEORY,
            prompt = "Каков физический смысл h-параметров биполярного транзистора как четырёхполюсника в режиме малых сигналов?",
            options = listOf(
                "h_11 = ΔU_1/ΔI_1 (при U_2 = const) — входное сопротивление при КЗ на выходе; h_12 = ΔU_1/ΔU_2 (при I_1 = const) — коэффициент внутренней обратной связи при ХХ на входе; h_21 = ΔI_2/ΔI_1 (при U_2 = const) — коэффициент передачи тока при КЗ на выходе; h_22 = ΔI_2/ΔU_2 (при I_1 = const) — выходная проводимость при ХХ на входе",
                "h_11 и h_22 измеряются только на постоянном токе без приращений, а h_21 всегда равен выходному сопротивлению в Омах",
                "h_12 показывает усиление по мощности, а h_22 — сопротивление в режиме короткого замыкания на входе"
            ),
            correctIndex = 0,
            explanation = "Система уравнений ΔU_1 = h_11•ΔI_1 + h_12•ΔU_2 и ΔI_2 = h_21•ΔI_1 + h_22•ΔU_2 описывает малосигнальную эквивалентную схему транзистора (причём в схеме ОЭ h_21э ≈ β, а в схеме ОБ h_21б ≈ α)."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th6",
            kind = QuestionKind.THEORY,
            prompt = "Как устроен и работает полевой транзистор с управляющим p-n-переходом (с каналом n-типа) и что такое напряжение отсечки U_отс?",
            options = listOf(
                "Канал n-типа расположен между стоком и истоком, а затвор (p+-области) образует управляющий p-n-переход; при подаче обратного (отрицательного для n-канала) напряжения U_зи запирающий слой расширяется, сужая канал и уменьшая ток I_с; при U_зи ≤ U_отс канал перекрывается и I_с ≈ 0",
                "Канал управляется прямым током через затвор, а при увеличении отрицательного U_зи ток стока всегда возрастает",
                "У полевого транзистора с управляющим p-n-переходом напряжение отсечки n-канала всегда положительно, а входное сопротивление равно нулю"
            ),
            correctIndex = 0,
            explanation = "При U_зи = 0 ток стока достигает начального значения I_с.нач; в линейной (триодной) области транзистор ведёт себя как управляемый напряжением резистор, а в области насыщения (при горизонтальных ветвях ВАХ) — как управляемый напряжением источник тока."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th7",
            kind = QuestionKind.THEORY,
            prompt = "Чем отличаются МОП-транзисторы с индуцированным и встроенным каналами, каковы преимущества и недостатки полевых транзисторов и что такое КМОП?",
            options = listOf(
                "У МОП с индуцированным каналом при U_зи = 0 канал отсутствует и появляется при |U_зи| > |U_0| (пороговое напряжение); у МОП со встроенным каналом канал есть при U_зи = 0 (ток I_с.нач ≠ 0) и возможны режимы обеднения и обогащения; полевые транзисторы имеют высокое R_вх, малые шумы и высокую плотность в ИС, но уступают по крутизне, чувствительны к статике и разрушаются при более низкой температуре (~+150 °C против ~+200 °C у биполярных); КМОП сочетает n- и p-канальные МОП-транзисторы",
                "МОП со встроенным каналом полностью закрыт при U_зи = 0, а КМОП использует только биполярные транзисторы с общим коллектором",
                "Полевые транзисторы не имеют недостатков и выдерживают более высокие температуры, чем биполярные"
            ),
            correctIndex = 0,
            explanation = "В МОП-транзисторах затвор изолирован от канала тонким слоем диэлектрика (обычно SiO2), что даёт высокое входное сопротивление и малую потребляемую мощность в статике, но требует защиты от статики и перенапряжений."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th8",
            kind = QuestionKind.THEORY,
            prompt = "Каковы физический смысл и формулы Y-параметров полевого транзистора при включении по схеме с общим истоком (ОИ)?",
            options = listOf(
                "Y_11 = ΔI_з/ΔU_зи (при U_си = const) — входная проводимость (утечки затвора) при КЗ на выходе; Y_12 = ΔI_з/ΔU_си (при U_зи = const) — проводимость обратной передачи при КЗ на входе; Y_21 = ΔI_с/ΔU_зи = S (при U_си = const) — крутизна характеристики; Y_22 = ΔI_с/ΔU_си (при U_зи = const) — выходная проводимость",
                "Y_21 равно сопротивлению канала в Омах при обрыве стока, а Y_11 — коэффициенту усиления по напряжению",
                "Y-параметры применяются только для тиристоров и не зависят от режима короткого замыкания по переменному току"
            ),
            correctIndex = 0,
            explanation = "В малосигнальной модели схемы с ОИ Y_21 представляет крутизну S = dI_c/dU_зи, а в справочниках часто указывают крутизну S, ёмкости и сопротивление открытого канала."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th9",
            kind = QuestionKind.THEORY,
            prompt = "Как устроен тиристор (динистор, тринистор), какое условие включения четырёхслойной p-n-p-n-структуры и как его можно выключить?",
            options = listOf(
                "Тиристоры имеют четыре и более слоя (три и более p-n-перехода) и участок отрицательного дифференциального сопротивления на ВАХ; в двухтранзисторной модели включение происходит при (α_1 + α_2) ≥ 1 (ростом анодного напряжения или тока управляющего электрода УЭ у тринистора, причём рост I_у снижает U_вкл); выключают снижением тока ниже тока удержания/выключения, разрывом цепи, шунтированием или подачей обратного напряжения (у запираемых тиристоров — обратным импульсом по УЭ)",
                "Тиристор включается только при (α_1 + α_2) < 0,1 и легко выключается прямым током в управляющий электрод после перехода в открытое состояние",
                "Динистор имеет три вывода (анод, катод, УЭ), а тринистор — только два вывода"
            ),
            correctIndex = 0,
            explanation = "У обычного тринистора после отпирания управляющий электрод теряет способность выключать прибор, и для выключения нужно уменьшить ток через прибор или сменить полярность напряжения анод-катод."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th10",
            kind = QuestionKind.THEORY,
            prompt = "Что такое симистор, чем опасны превышения критических скоростей dU/dt и di/dt и в какой области тиристоры наиболее конкурентоспособны сегодня?",
            options = listOf(
                "Симистор — симметричный тиристор (обычно пятислойная структура), проводящий ток в обоих направлениях в цепях переменного тока; превышение dU_крит/dt способно вызвать ложное отпирание через паразитную ёмкость, а превышение di_пред/dt — локальный перегрев и разрушение структуры; тиристоры наиболее востребованы как мощные токовые ключи и преобразователи (до сотен ампер и киловольт, КПД до 99%)",
                "Симистор работает только на постоянном токе одного направления, а превышение di/dt не влияет на нагрев кристалла",
                "Тиристоры вытеснили МОП-транзисторы в микропроцессорах и логических элементах"
            ),
            correctIndex = 0,
            explanation = "Тиристоры и симисторы широко применяются в регуляторах мощности, преобразователях и мощных ключах благодаря высоким допустимым токам/напряжениям, малому падению напряжения в открытом состоянии и высокому КПД."
        )
    )
}

private fun buildTenthChapterQuestions(chapterId: String): List<ChapterQuestion> {
    return listOf(
        ChapterQuestion.Choice(
            id = "${chapterId}_th1",
            kind = QuestionKind.THEORY,
            prompt = "Чем отличаются полупроводниковые (монолитные) ИМС от гибридных (ГИС) и почему в полупроводниковых ИМС обычно отсутствуют катушки индуктивности и трансформаторы?",
            options = listOf(
                "В монолитных ИМС все элементы формируются в объёме/на поверхности полупроводниковой подложки в едином цикле, а в ГИС пассивные элементы наносятся в виде плёнок на диэлектрическую подложку с навеской активных элементов (с возможностью подгонки номиналов резисторов и получения больших номиналов); в полупроводниковых ИМС нет индуктивностей и трансформаторов, так как не удалось реализовать в твёрдом теле явления, эквивалентные электромагнитной индукции",
                "В монолитных ИМС всегда используют трансформаторы, а гибридные ИМС изготавливают только на германиевой подложке с одним транзистором",
                "Гибридные ИМС не допускают подгонки номиналов резисторов до помещения в корпус и не применяются для специальных задач"
            ),
            correctIndex = 0,
            explanation = "Монолитные ИМС массовы, экономичны и компактны, тогда как гибридные (ГИС) позволяют получать высокие номиналы, прецизионность за счёт подгонки резисторов и решать специальные задачи; в полупроводниковых ИМС отсутствуют катушки индуктивности и трансформаторы."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th2",
            kind = QuestionKind.THEORY,
            prompt = "Как определяется степень интеграции ИМС k и каким диапазонам числа элементов N соответствуют МИС, СИС, БИС и СБИС?",
            options = listOf(
                "Степень интеграции k = lg N (где N — число элементов/компонентов); МИС (1-я и 2-я степени) — до 10 и от 10 до 100 элементов, СИС (3-я степень) — от 100 до 1000, БИС — от 1000 до 10 000, СБИС — до 1 млн элементов в кристалле",
                "Степень интеграции k = 2^N; БИС содержат до 10 элементов, а МИС — свыше 1 миллиона",
                "Степень интеграции измеряется только в миллиметрах длины кристалла и не зависит от числа элементов"
            ),
            correctIndex = 0,
            explanation = "Степень интеграции задаётся формулой k = lg N; при чрезмерном росте числа элементов (свыше нескольких десятков тысяч) возникают технологические трудности и снижается экономическая целесообразность."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th3",
            kind = QuestionKind.THEORY,
            prompt = "Каковы основные преимущества цифровых ИМС перед аналоговыми и почему в КМОП-микросхемах важна защита от статического электричества?",
            options = listOf(
                "Цифровые ИМС имеют меньшее энергопотребление благодаря ключевому режиму транзисторов («открыт» или «закрыт»), высокую помехоустойчивость за счёт большого разнесения уровней логических «0» и «1» (и возможности помехоустойчивых кодов) и нечувствительность к разбросу параметров элементов; КМОП-микросхемы экономичны по току, но уязвимы к статическому электричеству (достаточно прикосновения рукой к выводу)",
                "Цифровые ИМС требуют постоянной ручной подстройки резисторами каждого каскада и не имеют запаса по помехам; КМОП-схемы полностью нечувствительны к статическому электричеству",
                "Аналоговые ИМС всегда потребляют меньше энергии, чем цифровые, так как транзисторы в них работают в ключевом режиме"
            ),
            correctIndex = 0,
            explanation = "В ключевом режиме на открытом транзисторе мало падение напряжения, а на закрытом мал ток; ЭСЛ-логика самая быстрая (транзисторы не входят в насыщение), но наиболее энергоёмкая."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th4",
            kind = QuestionKind.THEORY,
            prompt = "В чём состоит суть процесса усиления электрических сигналов и какие элементы входят в усилительный каскад?",
            options = listOf(
                "Усилитель увеличивает входной сигнал по напряжению и/или току и мощности с сохранением формы и частоты за счёт энергии источника питания под управлением входного сигнала; усилительный каскад — минимальная часть усилителя, сохраняющая его функции, и включает усилительный элемент, цепи связи и элементы задания рабочего режима (часто с делителями напряжения от одного источника питания)",
                "Усилитель создаёт энергию выходного сигнала без источника питания и всегда изменяет частоту входного сигнала",
                "Усилительный каскад состоит только из нагрузочного резистора и не содержит усилительного элемента"
            ),
            correctIndex = 0,
            explanation = "По закону сохранения энергии увеличение мощности сигнала возможно только за счёт преобразования энергии источника питания по закону входного сигнала."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th5",
            kind = QuestionKind.THEORY,
            prompt = "Как работает каскад с общим эмиттером (ОЭ) на биполярном транзисторе и каков недостаток схемы подачи смещения на базу через один резистор R от +E_к?",
            options = listOf(
                "В режиме покоя (u_вх = 0) задаётся смещение базы U_см (0,5–0,7 В) и начальная рабочая точка (U_кэ0, I_к0), где U_кэ0 = E_п − I_к0•R_к; при подаче переменного u_вх транзистор поочерёдно приоткрывается и призакрывается, изменяя ток i_к и напряжение u_к в противофазе с входным (при большом R_к усиливает по напряжению); при смещении через один резистор R = E_к / I_б0 режим покоя сильно зависит от разброса коэффициента передачи тока транзисторов одного типа",
                "При подаче положительной полуволны входного напряжения напряжение на коллекторе всегда возрастает и не зависит от резистора R_к",
                "Схема с одним резистором смещения полностью не зависит от коэффициента передачи тока транзистора"
            ),
            correctIndex = 0,
            explanation = "Резистор в коллекторной цепи преобразует переменный ток коллектора в выходное напряжение, а базовое смещение задаётся резистором или делителем R1–R2 (который создаёт дополнительный ток и снижает входное сопротивление)."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th6",
            kind = QuestionKind.THEORY,
            prompt = "Что называют дрейфом нуля усилителя и каковы три основные группы методов стабилизации начальной рабочей точки (НРТ)?",
            options = listOf(
                "Дрейф нуля — изменение выходного тока или напряжения без входного сигнала из-за внешних дестабилизирующих факторов (температуры, изменения U_бэ, I_к0, h_21э, напряжения питания и др.); методы стабилизации НРТ: термокомпенсация, параметрическая стабилизация (терморезисторы, согласованный транзистор VT_к) и введение цепей обратной связи",
                "Дрейф нуля — это штатное усиление полезного синусоидального сигнала на средней частоте; методы стабилизации сводятся только к увеличению сопротивления нагрузки",
                "Параметрическая стабилизация и термокомпенсация полностью устраняют влияние всех внешних возмущений без обратных связей"
            ),
            correctIndex = 0,
            explanation = "Термокомпенсация и параметрическая стабилизация обычно компенсируют отдельные факторы и применяются совместно с цепями обратной связи, способными комплексно стабилизировать параметры усилителя."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th7",
            kind = QuestionKind.THEORY,
            prompt = "Как сравниваются схемы включения биполярного транзистора (ОЭ, ОБ, ОК) по усилению и частотным свойствам, и как с ростом числа каскадов N меняется полоса пропускания многокаскадного усилителя?",
            options = listOf(
                "Схема ОЭ имеет наибольшее усиление по мощности, но наименьшую верхнюю граничную частоту; ОБ имеет самую широкую АЧХ (применяется на ВЧ), усиливает по напряжению, но не по току и имеет наименьшее R_вх; ОК усиливает по току (K_U ≈ 1), имеет высокое R_вх и применяется как буферный каскад; при увеличении числа каскадов N полоса пропускания сужается из-за паразитных ёмкостей (f_н возрастает, f_в уменьшается)",
                "С увеличением числа каскадов полоса пропускания многокаскадного усилителя всегда расширяется в обе стороны, а схема ОБ имеет самое большое входное сопротивление",
                "В многокаскадном усилителе коэффициенты усиления каскадов складываются в линейном масштабе, а в децибелах — перемножаются"
            ),
            correctIndex = 0,
            explanation = "Коэффициент усиления многокаскадного усилителя равен произведению коэффициентов каскадов (или сумме в дБ), а коэффициент частотных искажений M(f) = K_0 / K(f) перемножается для последовательных каскадов."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th8",
            kind = QuestionKind.THEORY,
            prompt = "Чем отличаются линейные и нелинейные искажения сигнала в усилителе и как определяются граничные частоты по АЧХ, полоса пропускания и коэффициент гармоник K_г?",
            options = listOf(
                "Линейные искажения обусловлены частотной зависимостью комплексного коэффициента усиления (реактивные элементы) и не меняют спектральный состав гармонического сигнала; нелинейные искажения меняют спектр из-за нелинейности характеристик и оцениваются коэффициентом гармоник K_г = √(U_2² + U_3² + … + U_n²) / U_1; граничные частоты определяются на уровне спада модуля коэффициента усиления в √2 раз (≈ 0,7•K_0) от K_0",
                "Нелинейные искажения не изменяют гармонический состав сигнала, а коэффициент гармоник равен отношению первой гармоники к сумме высших",
                "При отсутствии частотных искажений АЧХ представляет собой параболу, а граничные частоты соответствуют спаду усиления в 10 раз"
            ),
            correctIndex = 0,
            explanation = "Динамический диапазон определяется как D = U_вх.max / U_вх.min (где U_вх.min ограничивается собственными шумами), а нелинейные искажения появляются при больших амплитудах сигнала из-за нелинейности передаточной характеристики."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th9",
            kind = QuestionKind.THEORY,
            prompt = "Каковы формула коэффициента усиления с обратной связью, физический смысл глубины обратной связи и петлевого усиления, и как отличить ОС по напряжению от ОС по току и последовательную от параллельной?",
            options = listOf(
                "Для схемы с последовательной ОС по напряжению K̇_ос = K̇ / (1 − β̇•K̇) (при отрицательной ОС в знаменателе 1 + β̇•K̇, где (1 + β̇•K̇) — глубина ОС, β̇•K̇ — петлевое усиление; при глубокой ООС K̇_ос ≈ 1/β̇); ОС по напряжению исчезает при коротком замыкании нагрузки, ОС по току — при обрыве нагрузки; последовательная ОС исчезает при обрыве источника сигнала, параллельная — при коротком замыкании источника сигнала",
                "Глубина обратной связи равна отношению входного сопротивления к выходному, а ОС по напряжению исчезает только при обрыве нагрузки",
                "Положительная ОС всегда уменьшает коэффициент усиления и расширяет полосу пропускания, а отрицательная используется только для самовозбуждения"
            ),
            correctIndex = 0,
            explanation = "Глубокая отрицательная ОС стабилизирует коэффициент усиления (определяемый в основном цепью ОС), уменьшает искажения и расширяет полосу пропускания; ПОС в основном применяют для самовозбуждения."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th10",
            kind = QuestionKind.THEORY,
            prompt = "Каковы основные виды межкаскадной связи, классы работы усилителей (A, AB, B, C, D) и ключевые свойства операционного усилителя (ОУ)?",
            options = listOf(
                "Межкаскадные связи: гальваническая/непосредственная (передаёт постоянный ток, есть дрейф нуля), потенциометрическая, резистивно-ёмкостная (разделяет по постоянному току через C_с, нет дрейфа нуля, но завал на НЧ), трансформаторная (согласование и высокое K_U на узкой полосе/НЧ, но габариты и вес), оптронная; классы: A (линейность, малые искажения, КПД в УНЧ ≤ 25%), B (КПД до 70%, двухтактные схемы), AB (компромисс КПД и искажений), C (КПД ≥ 80%, резонансные усилители), D (ключевой режим, КПД близок к 100%); ОУ — многокаскадный усилитель с дифференциальным входом (прямой + и инверсный − сдвиг фаз 180°, подавление синфазных помех), несимметричным выходом, большим K_U, высоким R_вх и малым R_вых, работающий в основном с глубокой ООС",
                "Операционный усилитель имеет два выхода и не подавляет синфазные сигналы, класс D имеет КПД не более 15%, а резистивно-ёмкостная связь усиливает постоянный ток",
                "Класс C применяется для усиления звуковых сигналов произвольной формы с минимальными искажениями, а трансформаторная связь не имеет ограничений по частоте"
            ),
            correctIndex = 0,
            explanation = "ОУ сочетает дифференциальный вход (компенсирующий синфазные сигналы и дрейф) с высоким коэффициентом усиления и устойчивостью при охвате глубокой ООС (инвертирующее, неинвертирующее и дифференциальное включения)."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th11",
            kind = QuestionKind.THEORY,
            prompt = "В чём особенности неинвертирующего усилителя и повторителя на ОУ, и зачем в прямой вход включают резистор R_3 = R_1•R_2 / (R_1 + R_2)?",
            options = listOf(
                "В неинвертирующем усилителе сигнал подаётся на прямой вход (+), а через делитель R_1, R_2 на инвертирующий вход (−) подаётся последовательная ООС по напряжению; сигнал на выходе синфазен со входным, K = 1 + R_2/R_1 ≥ 1, входное сопротивление высокое, на входе есть синфазный сигнал, а полоса пропускания несколько меньше, чем у инвертирующего; повторитель — предельный случай с K = 1 (буфер от высокоомного источника к низкоомной нагрузке); резистор R_3 компенсирует напряжение смещения нуля на выходе",
                "В неинвертирующем усилителе входной и выходной сигналы сдвинуты на 180°, коэффициент усиления всегда меньше 1, а резистор R_3 увеличивает смещение нуля на выходе",
                "Повторитель на ОУ имеет очень высокое выходное сопротивление и применяется для согласования низкоомного источника с высокоомной нагрузкой"
            ),
            correctIndex = 0,
            explanation = "Неинвертирующий усилитель охвачен последовательной ООС по напряжению (K = 1 + R_2/R_1), повторитель работает как буфер с K = 1, а резистор R_3 = R_1•R_2/(R_1 + R_2) минимизирует выходное смещение нуля."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th12",
            kind = QuestionKind.THEORY,
            prompt = "Как устроен инвертирующий усилитель, инвертирующий сумматор и дифференциальный усилитель на ОУ, и что называют «мнимой землёй»?",
            options = listOf(
                "В инвертирующем усилителе входной сигнал через R_1 поступает на инвертирующий вход с параллельной ООС по напряжению через R_2 (K = −R_2/R_1, противофаза 180°, низкое R_вх, K может быть больше или меньше 1); точка соединения R_1 и R_2 с инвертирующим входом называется «мнимой землёй» (синфазный сигнал отсутствует); в сумматоре напряжения через R_1..R_n дают U_вых = −Σ(U_вxi • R_N / R_i); в дифференциальном усилителе при R_2/R_1 = R_4/R_3 усиливается разность U_вых = (U_вх2 − U_вх1)•R_2/R_1 с максимальным подавлением синфазной помехи",
                "«Мнимой землёй» называют точку подключения выходного резистора к земле, а дифференциальный усилитель усиливает сумму входных напряжений U_1 + U_2",
                "В инвертирующем усилителе выходной сигнал совпадает по фазе со входным, а коэффициент усиления не может быть меньше единицы"
            ),
            correctIndex = 0,
            explanation = "Инвертирующий усилитель сдвигает фазу на 180° и образует «мнимую землю» на инвертирующем входе; сумматор масштабирует и складывает сигналы, а дифференциальный усилитель выделяет разность напряжений и подавляет синфазные помехи при R_2/R_1 = R_4/R_3."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th13",
            kind = QuestionKind.THEORY,
            prompt = "Как работают интегратор и дифференциатор на ОУ, по какой формуле вычисляется частота среза RC-звена f_c и как сбрасывают заряд конденсатора интегратора?",
            options = listOf(
                "Инвертирующий интегратор имеет конденсатор C в цепи ООС и резистор R на входе: U_вых = −(1/(RC))∫U_вх dt + U_вых(0) (при постоянном входе даёт линейно меняющееся напряжение, при прямоугольном — треугольное, работает как активный ФНЧ, τ = RC, заряд/разряд на 99% за 5τ); инвертирующий дифференциатор меняет местами R и C (C на входе, R в ООС): U_вых = −RC•(dU_вх/dt) (работает как активный ФВЧ, при треугольном входе даёт прямоугольник, при постоянном — 0); частота среза RC-цепочки f_c = 1/(2πRC) (в пределах рабочего диапазона ОУ); заряд конденсатора интегратора сбрасывают параллельным резистором или полевым транзистором в нужные моменты времени",
                "Интегратор на ОУ вычисляет производную входного сигнала, дифференциатор — интеграл, а частота среза равна f_c = 2πRC без учёта диапазона ОУ",
                "Интегратор и дифференциатор на ОУ имеют такую же погрешность, как пассивные RC-цепи, и не требуют сброса заряда конденсатора"
            ),
            correctIndex = 0,
            explanation = "Интегратор и дифференциатор на ОУ устраняют проблему высокого выходного сопротивления пассивных RC-цепей и уменьшают погрешность примерно в K раз; f_c = 1/(2πRC) справедлива для RC-звена в рабочем диапазоне частот ОУ."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th14",
            kind = QuestionKind.THEORY,
            prompt = "Каковы основные типы электрических фильтров по диапазону частот (ФНЧ, ФВЧ, ППФ, ПЗФ), в чём преимущества активных RC-фильтров на ОУ перед пассивными и каковы их ограничения?",
            options = listOf(
                "ФНЧ пропускает частоты ниже частоты среза, ФВЧ — выше частоты среза, ППФ (полосовой) — в полосе между нижней и верхней частотами среза, ПЗФ (режекторный) — подавляет полосу между нижней и верхней частотами среза, пропуская остальные; активные RC-фильтры на ОУ не содержат катушек индуктивности, обеспечивают большую крутизну спада АЧХ, усиление/компенсацию затухания, малые габариты/массу на низких частотах (до долей Гц) и пригодны для ИМС, но потребляют энергию питания, имеют ограниченный динамический диапазон, дополнительные нелинейные искажения и затруднены на частотах свыше десятков МГц из-за малой частоты единичного усиления ОУ",
                "Режекторный фильтр (ПЗФ) пропускает только узкую полосу частот и подавляет все остальные, а активные фильтры на ОУ работают лучше всего на сотнях гигагерц",
                "Активные фильтры на ОУ всегда требуют больших катушек индуктивности и не способны усиливать сигнал"
            ),
            correctIndex = 0,
            explanation = "Активные фильтры на ОУ реализуют ФНЧ, ФВЧ, ППФ и ПЗФ с малыми R и C даже на сверхнизких частотах и высокой крутизной АЧХ, но ограничены по верхней частоте и динамическому диапазону."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th15",
            kind = QuestionKind.THEORY,
            prompt = "Как строится активный фильтр высокого порядка на нескольких ОУ, почему в одном ОУ включают не более трёх RC-звеньев и каковы преимущества ступенчатого фильтра на трёх ОУ?",
            options = listOf(
                "Порядок активного фильтра определяется числом RC-звеньев; для повышения крутизны АЧХ и обеспечения устойчивой работы в одном ОУ включают не более трёх звеньев пассивных RC-фильтров, а фильтры высоких порядков собирают из последовательных секций (например, третьего и второго порядков для пятого порядка), при этом K(f) перемножаются, а общая АЧХ не меняется от перестановки каскадов и имеет пониженную чувствительность к разбросу номиналов R и C; ступенчатый фильтр на трёх ОУ также обладает низкой чувствительностью к отклонениям компонентов и даёт сразу три выхода: ФВЧ (U_вых1), полосовой (U_вых2) и ФНЧ (U_вых3)",
                "В один ОУ можно включать любое число RC-звеньев без потери устойчивости, а перестановка каскадов активного фильтра всегда меняет результирующую АЧХ",
                "Ступенчатый фильтр на трёх ОУ имеет только один выход и высокую чувствительность к разбросу номиналов резисторов"
            ),
            correctIndex = 0,
            explanation = "Каскадное соединение секций активных фильтров повышает крутизну АЧХ, снижает чувствительность к разбросу параметров элементов и сохраняет устойчивость (не более трёх RC-звеньев на один ОУ), а ступенчатый фильтр одновременно формирует выходы ФВЧ, ППФ и ФНЧ."
        )
    )
}

private fun buildEleventhChapterQuestions(chapterId: String): List<ChapterQuestion> {
    return listOf(
        ChapterQuestion.Choice(
            id = "${chapterId}_th1",
            kind = QuestionKind.THEORY,
            prompt = "Каковы условия самовозбуждения и установления стационарного режима в автогенераторе с положительной обратной связью (ПОС)?",
            options = listOf(
                "Для самовозбуждения коэффициент передачи в замкнутой петле ПОС должен быть больше единицы: K = A • K_ос(jω) > 1; затем из-за нелинейности активного элемента усиление снижается и в стационарном режиме выполняется условие K = A • K_ос(jω) = 1",
                "Для самовозбуждения необходимо K < 1, а в стационарном режиме K всегда равно нулю",
                "Условие K = 1 выполняется только при полном отсутствии источника питания и цепи ПОС"
            ),
            correctIndex = 0,
            explanation = "Случайные флуктуации нарастают при K > 1 (самовозбуждение), а при переходе активного элемента в нелинейный режим усиление падает до K = 1, устанавливая колебания постоянной амплитуды и частоты."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th2",
            kind = QuestionKind.THEORY,
            prompt = "В чём разница между внешней и внутренней обратной связью в электронных генераторах и каков принцип работы генератора на основе отрицательного сопротивления?",
            options = listOf(
                "При внешней ОС используется усилитель и цепь обратной связи, а при внутренней ОС внешних цепей ОС нет — применяются участки ВАХ с отрицательным сопротивлением (R⁻ = −dU/di, например у туннельных диодов или динисторов), которое при превышении положительного сопротивления контура компенсирует потери и поддерживает незатухающие колебания",
                "При внутренней ОС всегда подключаются внешние LC-цепи между коллектором и базой, а отрицательное сопротивление увеличивает потери в контуре",
                "Внешняя ОС применяется только в квантовых генераторах, а внутренняя — только в генераторах прямоугольных импульсов"
            ),
            correctIndex = 0,
            explanation = "В генераторах с внутренней ОС элемент с отрицательным дифференциальным сопротивлением R⁻ = −dU/di включается в колебательную цепь и компенсирует её положительные потери."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th3",
            kind = QuestionKind.THEORY,
            prompt = "Как определяются частота автоколебаний LC-генераторов (индуктивной и ёмкостной трёхточек) и каковы их особенности по сравнению с RC-генераторами?",
            options = listOf(
                "Для LC-генераторов (схема Хартлея и схема Колпитца с C_к = C_1•C_2/(C_1 + C_2)) в первом приближении f_0 = 1 / (2π√(L_к•C_к)); они имеют малый коэффициент гармоник и высокую стабильность частоты, но на низких частотах (менее 1 кГц) громоздки из-за больших L и C, где применяют RC-генераторы",
                "Для LC-генераторов период растёт линейно с ёмкостью (T_0 = 2πRC), а на низких частотах они компактнее RC-генераторов",
                "В ёмкостной трёхточке эквивалентная ёмкость контура равна C_1 + C_2, а форма сигнала всегда прямоугольная"
            ),
            correctIndex = 0,
            explanation = "LC-контур хорошо фильтрует высшие гармоники и обеспечивает чистую синусоиду на высоких частотах, но на низких частотах (менее 1 кГц) предпочтительны RC-генераторы из-за габаритов L и C."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th4",
            kind = QuestionKind.THEORY,
            prompt = "Почему в однокаскадном цепочечном RC-генераторе требуется не менее трёх RC-звеньев и по какой формуле рассчитывается частота RC-генератора на ОУ с мостом Вина?",
            options = listOf(
                "Каждое RC-звено в идеальном случае даёт фазовый сдвиг меньше 90°, поэтому для получения сдвига фаз 180° нужно не менее трёх RC-звеньев; у RC-генератора на ОУ с цепью ПОС (полосовым фильтром) частота определяется формулой f_0 = 1 / (2πRC)",
                "Двух RC-звеньев достаточно для фазового сдвига 180°, а частота RC-генератора на ОУ равна f_0 = 2πRC",
                "В цепочечном RC-генераторе фазовый сдвиг на каждом звене равен 180°, а частота не зависит от R и C"
            ),
            correctIndex = 0,
            explanation = "Два RC-звена не могут обеспечить сдвиг фаз 180°, поэтому в цепочечном RC-генераторе ставят не менее трёх звеньев, а в схеме RC-генератора на ОУ резонансная частота равна f_0 = 1/(2πRC)."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th5",
            kind = QuestionKind.THEORY,
            prompt = "Как работает симметричный мультивибратор на ОУ, от чего зависит его частота и чем он отличается от одновибратора (ждущего мультивибратора)?",
            options = listOf(
                "В симметричном мультивибраторе (t_имп = t_паузы) выход переключается между +U_нас и −U_нас при равенстве напряжения заряда/разряда конденсатора U_c порогам ±U_п, а частота f = 1/T зависит от RC-цепи и параметров ПОС (R_1, R_2); одновибратор же имеет одно длительно устойчивое состояние и одно временно устойчивое, в которое переходит по запускающему импульсу на конечное время, затем возвращаясь обратно",
                "Мультивибратор формирует только одиночный импульс по внешнему запуску, а одновибратор генерирует непрерывные синусоидальные колебания",
                "Частота симметричного мультивибратора на ОУ не зависит от сопротивлений резисторов R_1 и R_2 и ёмкости конденсатора"
            ),
            correctIndex = 0,
            explanation = "Симметричный мультивибратор работает в автоколебательном режиме с равными длительностями импульса и паузы, а одновибратор (реле выдержки времени) формирует импульс заданной длительности после запускающего импульса."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th6",
            kind = QuestionKind.THEORY,
            prompt = "Каким образом в генераторах линейно-изменяющихся напряжений (ГЛИН / ГПН) достигается линейный рост напряжения во время рабочего хода и для чего они применяются?",
            options = listOf(
                "Линейный рост напряжения (U_c = (I_c / C)•t) достигается зарядом конденсатора постоянным током I_c = const при выполнении условия R_н ≫ R (в схеме на ОУ ток задаётся постоянным U_вх и резисторами R, а обратный ход обеспечивается быстрым разрядом через открытый транзистор); применяются в развёртках ЭЛТ и АЦП",
                "Линейный рост достигается разрядом конденсатора через большое сопротивление нагрузки при R_н ≪ R, а применяются только в генераторах синуса",
                "Напряжение на конденсаторе при постоянном токе заряда изменяется по квадратичному закону"
            ),
            correctIndex = 0,
            explanation = "При зарядке конденсатора постоянным током напряжение на нём растёт линейно во времени, а при подаче импульса разряда ключ быстро разряжает конденсатор, формируя пилообразный сигнал."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th7",
            kind = QuestionKind.THEORY,
            prompt = "Когда электрическую линию необходимо рассматривать как цепь с распределёнными параметрами, что такое первичные параметры (L, C, R, G) и каковы телеграфные уравнения?",
            options = listOf(
                "Линию считают цепью с распределёнными параметрами, когда её длина соизмерима с длиной волны (или токи/напряжения зависят и от времени t, и от координаты x из-за емкостных токов и утечек); первичные параметры на единицу длины — L, C, R, G, а телеграфные уравнения имеют вид −∂u/∂x = Ri + L(∂i/∂t) и −∂i/∂x = Gu + C(∂u/∂t)",
                "Любая линия длиной более 1 метра всегда является цепью с сосредоточенными параметрами на любой частоте, а первичные параметры не зависят от частоты",
                "Телеграфные уравнения связывают ток и напряжение только через обыкновенные производные по координате без учёта времени"
            ),
            correctIndex = 0,
            explanation = "На элементарном участке Δx токи и напряжения меняются вдоль длины из-за распределённых R, L, G и C, поэтому токи и напряжения являются функциями u(x, t) и i(x, t) и описываются телеграфными уравнениями."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th8",
            kind = QuestionKind.THEORY,
            prompt = "Что такое вторичные параметры однородной линии (γ̇ = α + jβ, Ż_в), как связаны длина волны λ и фазовая скорость v_ф с коэффициентом фазы β, и что такое прямая и обратная волны?",
            options = listOf(
                "Вторичные параметры — коэффициент распространения γ̇ = α + jβ (где α — коэффициент затухания, β — коэффициент фазы) и волновое сопротивление Ż_в = √((R + jωL)/(G + jωC)); λ = 2π/β = v_ф/f, v_ф = ω/β; прямая волна движется от начала линии к концу с затуханием e^(−αx), а обратная — от конца к началу",
                "Коэффициент затухания α измеряется в радианах на метр, фазовая скорость равна ω•β, а отражённая волна всегда движется от начала линии к концу",
                "Волновое сопротивление линии без потерь равно √(C/L), а длина волны равна 2π•β"
            ),
            correctIndex = 0,
            explanation = "Решение волновых уравнений даёт сумму падающей (прямой) и отражённой (обратной) волн, характеризуемых коэффициентом затухания α, коэффициентом фазы β и волновым сопротивлением Ż_в."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th9",
            kind = QuestionKind.THEORY,
            prompt = "При каком условии достигается передача сигнала по линии без искажений, почему на практике это условие обычно нарушается и как его приближают?",
            options = listOf(
                "Условие передачи без искажений (одинаковое затухание и фазовая скорость на всех частотах): L/R = C/G; на практике обычно L/R < C/G, и наилучшим способом приблизить его является искусственное увеличение индуктивности L (включение катушек индуктивности через равные расстояния или применение кабелей с магнитными материалами)",
                "Условие передачи без искажений — R = ∞ и G = ∞, а на практике для его выполнения уменьшают индуктивность до нуля",
                "При выполнении условия L/R = C/G фазовая скорость зависит от частоты прямо пропорционально ω"
            ),
            correctIndex = 0,
            explanation = "При L/R = C/G коэффициент затухания не зависит от частоты (α = √(RG)), а фазовая скорость постоянна (v_ф = 1/√(LC)), что устраняет амплитудные и фазовые искажения."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th10",
            kind = QuestionKind.THEORY,
            prompt = "При каком условии коэффициент отражения n_2 равен нулю, в каких случаях в линии без потерь возникают стоячие волны (|n_2| = 1) и как выглядят распределения U и I при согласованной нагрузке?",
            options = listOf(
                "Коэффициент отражения n_2 = (Z_2 − Z_в)/(Z_2 + Z_в) равен нулю при согласовании нагрузки с линией (Z_2 = Z_в), когда отражённая волна отсутствует и вдоль линии с потерями напряжения и токи плавно затухают; стоячие волны (|n_2| = 1) в линии без потерь возникают при холостом ходе (Z_2 = ∞), коротком замыкании (Z_2 = 0) или чисто реактивной нагрузке (Z_2 = jX), а при Z_2 = R_2 = Z_в в линии без потерь действующие значения U и I постоянны по всей длине",
                "Коэффициент отражения равен нулю при коротком замыкании на конце линии, а стоячие волны возникают только при Z_2 = Z_в",
                "При согласованной нагрузке в линии без потерь напряжение и ток изменяются вдоль длины по синусоиде с нулевыми узлами"
            ),
            correctIndex = 0,
            explanation = "Согласование Z_2 = Z_в устраняет отражения, потери на переотражения и эффект эха, тогда как режимы ХХ, КЗ и реактивной нагрузки приводят к полному отражению (|n_2| = 1) и стоячим волнам."
        )
    )
}

private fun buildTwelfthChapterQuestions(chapterId: String): List<ChapterQuestion> {
    return listOf(
        ChapterQuestion.Choice(
            id = "${chapterId}_th1",
            kind = QuestionKind.THEORY,
            prompt = "В чём суть модуляции и демодуляции сигналов, что называют несущим колебанием и для чего частоту информационного сигнала переносят на более высокую несущую частоту?",
            options = listOf(
                "Модуляция — изменение параметра высокочастотного несущего колебания по закону информационного (модулирующего) сигнала, а демодуляция (детектирование) — обратный процесс выделения информационного сигнала из модулированного; перенос на высокую частоту (ω_0 ≫ ω_m / Δf ≪ f_0) позволяет согласовать сигнал с каналом, увеличить дальность (энергия сигнала растёт с ростом частоты), повысить помехоустойчивость, обеспечить узкополосность и организовать частотное разделение каналов",
                "Модуляция — это полное удаление высокочастотной несущей на передатчике, а демодуляция — добавление шума на приёмнике; перенос на высокую частоту уменьшает дальность передачи и делает невозможным разделение каналов",
                "Несущим колебанием называют сам низкочастотный звуковой сигнал, а информационным параметром — постоянную температуру окружающей среды"
            ),
            correctIndex = 0,
            explanation = "Модуляция переносит спектр исходного сообщения на несущую частоту, позволяя эффективно передавать сигнал в канале связи, повышать дальность и помехоустойчивость и разделять каналы по частоте."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th2",
            kind = QuestionKind.THEORY,
            prompt = "Каковы основные достоинства и недостатки амплитудной модуляции (АМ), как выражается коэффициент модуляции M и каков КПД АМ по мощности боковых полос?",
            options = listOf(
                "При АМ амплитуда несущей изменяется по закону сообщения при неизменных частоте и начальной фазе: a_АМ(t) = A_0[1 + M•cos(Ωt + γ)]•cos(ω_0•t + ψ_0), где M = ΔA_m / A_0 = (A_max − A_min) / (A_max + A_min) (неискажённая передача при M ≤ 1); достоинства — простота реализации и узкий спектр (ω_0 − Ω и ω_0 + Ω), недостатки — низкая помехоустойчивость (помеха искажает огибающую) и неэффективное использование мощности передатчика, так как η_АМ = M² / (M² + 2) (при M = 1 на обе боковые приходится лишь половина мощности, а при реальном M ≈ 0,3 — около 5%)",
                "При АМ несущая не содержит энергии, КПД всегда равен 100% при любом коэффициенте модуляции, а помехоустойчивость выше, чем у широкополосной ЧМ",
                "Коэффициент модуляции M при АМ равен отношению несущей частоты к модулирующей (ω_0 / Ω) и для неискажённой передачи должен быть больше 10"
            ),
            correctIndex = 0,
            explanation = "В классическом АМ-сигнале большая часть мощности уходит на несущую, которая не несёт информации (η_АМ = M² / (M² + 2)), а огибающая уязвима к амплитудным помехам."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th3",
            kind = QuestionKind.THEORY,
            prompt = "Зачем применяют балансную (БМ) и однополосную (ОМ) модуляцию по сравнению с обычной АМ и какие особенности имеют эти сигналы?",
            options = listOf(
                "Балансная модуляция подавляет несущую составляющую в спектре (остаются две боковые полосы, например на балансных/кольцевых модуляторах или перемножителе), что снижает требуемую мощность передатчика (при 100% глубине модуляции мощность АМ-сигнала на 66% больше БМ-сигнала), но затрудняет выделение сигнала на приёме без восстановления несущей; однополосная модуляция оставляет только одну боковую полосу (верхнюю или нижнюю), сужая занимаемый спектр и увеличивая число каналов в линии",
                "Балансная модуляция удваивает мощность несущей и расширяет спектр вчетверо, а однополосная применяется только для передачи цифровых кодов без аналоговых сигналов",
                "В БМ- и ОМ-сигналах полностью отсутствует полезная информация, а приёмник не нуждается в фильтрации или восстановлении несущей"
            ),
            correctIndex = 0,
            explanation = "Обе боковые полосы АМ-сигнала симметрично несут одинаковую информацию, а несущая бесполезна с точки зрения передачи сообщения, поэтому подавление несущей (БМ) и одной боковой полосы (ОМ) экономит мощность и полосу частот."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th4",
            kind = QuestionKind.THEORY,
            prompt = "Как связаны мгновенная частота ω(t) и полная фаза φ(t) при угловой модуляции и в чём различие между частотной (ЧМ) и фазовой (ФМ) модуляцией?",
            options = listOf(
                "При угловой модуляции a_УМ(t) = A_0•cos φ(t) амплитуда постоянна, а мгновенная частота и полная фаза связаны соотношением ω(t) = dφ(t)/dt и φ(t) = φ(0) + ∫ω(t)dt; при ЧМ мгновенная частота изменяется пропорционально информационному сигналу (ω(t) = ω_0 + ω_д•cos Ωt, индекс m = ψ_max = ω_д/Ω), а при ФМ — начальная фаза (φ(t) = ω_0•t + ψ(t) + ψ_0), причём при гармоническом воздействии ФМ с индексом ψ_max эквивалентна ЧМ с девиацией ω_д = ψ_max•Ω",
                "При ЧМ и ФМ амплитуда колебания изменяется по экспоненциальному закону, а мгновенная частота равна производной амплитуды по времени",
                "Частотная модуляция возможна только при постоянной фазе, а фазовая — только при нулевой частоте несущей"
            ),
            correctIndex = 0,
            explanation = "Поскольку частота является производной полной фазы по времени, изменение частоты влечёт изменение фазы и наоборот; при гармоническом модулирующем сигнале по виду колебания нельзя отличить ЧМ от ФМ."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th5",
            kind = QuestionKind.THEORY,
            prompt = "Чем отличаются узкополосная и широкополосная частотная модуляция по ширине спектра, помехозащищённости и областям применения?",
            options = listOf(
                "При малом индексе модуляции (m ≪ 1, узкополосная ЧМ) спектр близок к спектру АМ и содержит несущую и боковые полосы шириной около 2Ω_max (в служебной связи полоса до 6–8 кГц); при большом индексе (широкополосная ЧМ) ширина спектра приближённо равна 2ω_д (до 200–300 кГц в УКВ-радиовещании и звуковом сопровождении ТВ) — полоса расходуется неэкономно, но помехозащищённость выше",
                "Широкополосная ЧМ имеет полосу меньше 1 кГц и худшую помехозащищённость по сравнению с узкополосной ЧМ",
                "Узкополосная ЧМ применяется исключительно для цветного телевидения SECAM, а широкополосная — только для телеграфии"
            ),
            correctIndex = 0,
            explanation = "Широкополосная ЧМ занимает широкую полосу частот (до сотен кГц), но обеспечивает высокое качество звука и повышенную помехозащищённость."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th6",
            kind = QuestionKind.THEORY,
            prompt = "Какие виды импульсной модуляции используют последовательности прямоугольных импульсов и какой параметр импульса изменяется в каждом из них?",
            options = listOf(
                "При амплитудно-импульсной модуляции (АИМ) по закону сообщения изменяется размах (амплитуда) прямоугольных импульсов; при широтно-импульсной (ШИМ) — их длительность (ширина); при частотно-импульсной (ЧИМ) — частота следования при неизменной длительности; при фазо-импульсной (ФИМ) — временное положение импульсов относительно импульсов тактовой последовательности",
                "При ШИМ изменяется частота тактовой последовательности, при ЧИМ — амплитуда импульсов, а при АИМ — только фаза несущего синусоидального тока",
                "Во всех видах импульсной модуляции амплитуда, длительность, частота и положение импульсов остаются строго постоянными"
            ),
            correctIndex = 0,
            explanation = "В импульсной модуляции информационный сигнал управляет одним из параметров последовательности прямоугольных импульсов: амплитудой (АИМ), длительностью (ШИМ), частотой повторения (ЧИМ) или сдвигом относительно тактовых импульсов (ФИМ)."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th7",
            kind = QuestionKind.THEORY,
            prompt = "На каких принципах строятся амплитудные модуляторы (диодные, транзисторные, на параметрической проводимости) и как работает частотный и фазовый модулятор на варикапе?",
            options = listOf(
                "Амплитудные модуляторы используют нелинейность ВАХ диода/транзистора (при малых сигналах квадратичный член даёт комбинационные частоты ω_0 ± Ω, выделяемые резонансным контуром на ω_0) либо изменение проводимости g(t) = g_0(1 + m•cos Ωt) (например, полевого транзистора в линейной области с блокирующим конденсатором C_б); в модуляторах на варикапе изменение обратного напряжения модулирующим сигналом меняет ёмкость варикапа на ΔC, изменяя частоту контура ω = 1/√(L_0(C_0 + ΔC)) при ЧМ или сдвиг фаз φ = arctg(b/g) при ФМ",
                "Модулятор на варикапе работает только при прямом токе через p-n-переход и не изменяет реактивное сопротивление контура",
                "В диодном амплитудном модуляторе резонансный контур настраивают на нулевую частоту, а нелинейность элементов не требуется"
            ),
            correctIndex = 0,
            explanation = "АМ формируется за счёт нелинейного преобразования или управляемой проводимости с последующей фильтрацией на несущей частоте, а варикап позволяет управлять частотой или фазой через изменение ёмкости."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th8",
            kind = QuestionKind.THEORY,
            prompt = "Как устроен и работает амплитудный демодулятор (детектор), какие составляющие появляются на выходе при квадратичной ВАХ диода и чему равен коэффициент гармоник K_г?",
            options = listOf(
                "Демодулятор содержит нелинейный элемент (например, диод VD) и фильтр нижних частот (R_ф, C_ф / нагрузку); при квадратичной ВАХ i = a_1•u + a_2•u² на выходе после подавления ω_0 и 2ω_0 остаются постоянная составляющая U_0 (убирается разделительным конденсатором C_р), полезный сигнал частоты Ω и искажения частоты 2Ω, поэтому нужен фильтр с полосой пропускания меньше 2Ω, а коэффициент гармоник K_г = m_АМ / 4 (до 25% при m_АМ = 1)",
                "При квадратичной ВАХ диода на выходе амплитудного детектора полностью отсутствуют постоянная составляющая и вторая гармоника модулирующей частоты 2Ω",
                "Разделительный конденсатор C_р в амплитудном детекторе пропускает постоянную составляющую U_0 и блокирует переменный сигнал частоты Ω"
            ),
            correctIndex = 0,
            explanation = "Нелинейный элемент с фильтром выделяет огибающую АМ-сигнала, но при квадратичной характеристике возникает составляющая удвоенной частоты 2Ω (K_г = m_АМ / 4), требующая ограничения полосы фильтра."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th9",
            kind = QuestionKind.THEORY,
            prompt = "Почему в частотном демодуляторе кроме нелинейного элемента нужен линейный преобразователь ЧМ/АМ и амплитудный ограничитель, и каков главный недостаток схемы с одиночным контуром?",
            options = listOf(
                "Нелинейность диодов и транзисторов реагирует на напряжение/ток, а не на частоту, поэтому линейное частотно-зависимое звено (например, колебательный контур) преобразует отклонение частоты Δω в изменение амплитуды (ЧМ/АМ) для последующего амплитудного детектирования и фильтрации, а амплитудный ограничитель убирает паразитную АМ; в схеме с одиночным контуром нужна расстройка ω_р относительно ω_0 (на склон резонансной кривой, иначе при ω_р = ω_0 частота огибающей удваивается) и линейный участок склона невелик",
                "В частотном демодуляторе амплитудный ограничитель специально усиливает паразитные колебания амплитуды, а резонансный контур всегда настраивают строго на ω_р = ω_0",
                "Для демодуляции ЧМ достаточно одного диода без частотно-зависимого звена и фильтра"
            ),
            correctIndex = 0,
            explanation = "Для превращения частотных изменений в амплитудные применяется преобразователь ЧМ/АМ (например, расстроенный контур на линейном участке склона), а амплитудный ограничитель защищает от паразитной модуляции по амплитуде."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th10",
            kind = QuestionKind.THEORY,
            prompt = "В чём принцип работы фазового демодулятора, чем различаются его синхронный и асинхронный режимы и где они применяются?",
            options = listOf(
                "Фазовый демодулятор сравнивает фазу принятого сигнала с фазой опорного напряжения u_оп и формирует выходное напряжение, зависящее от разности фаз (при совпадении фаз выход равно нулю, при изменении знака разности фаз меняет знак); в синхронном режиме (ω_оп = ω_0) используется для демодуляции ФМ и фазовых измерений, а в асинхронном (ω_оп ≠ ω_0) работает сначала как частотный детектор и применяется в системах ФАПЧ и следящих узкополосных фильтрах; на входе ставят амплитудный ограничитель",
                "Фазовый демодулятор не нуждается в опорном напряжении и работает одинаково только при ω_оп = 100•ω_0, а при совпадении фаз всегда выдаёт максимальное напряжение",
                "Асинхронный режим фазового детектора невозможен при отличии частот принятого и опорного сигналов"
            ),
            correctIndex = 0,
            explanation = "Фазовый детектор преобразует фазовый сдвиг относительно опорного сигнала в выходное напряжение, работая в синхронном режиме для ФМ/измерений и в асинхронном — в ФАПЧ и следящих фильтрах."
        )
    )
}

private fun buildThirteenthChapterQuestions(chapterId: String): List<ChapterQuestion> {
    return listOf(
        ChapterQuestion.Choice(
            id = "${chapterId}_th1",
            kind = QuestionKind.THEORY,
            prompt = "В чём принципиальное отличие аналоговых и цифровых сигналов, что такое потенциальные элементы и чем различаются положительная и отрицательная логика?",
            options = listOf(
                "Аналоговый сигнал изменяется непрерывно в заданном диапазоне и чувствителен к шумам, помехам, температуре и дрейфу питания; цифровой принимает только конечное число (чаще два) разрешённых значений с допустимым отклонением в пределах зоны, поэтому лучше защищён от помех, старения и допускает сложную обработку и хранение без потерь; в современных потенциальных элементах логические «0» и «1» задаются уровнями постоянного напряжения: при положительной логике «1» — высокий уровень, при отрицательной — низкий",
                "Аналоговые сигналы полностью нечувствительны к помехам и старению, а цифровые представляют собой непрерывно изменяющееся напряжение от −10 до +10 В",
                "При положительной логике за «1» всегда принимается низкий уровень напряжения, а потенциальные элементы используют только магнитные сердечники"
            ),
            correctIndex = 0,
            explanation = "Дискретность уровней и наличие допустимых зон делают цифровые сигналы и устройства более помехоустойчивыми и стабильными, чем аналоговые, а уровни «0» и «1» задаются в положительной или отрицательной логике."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th2",
            kind = QuestionKind.THEORY,
            prompt = "В чём состоит теорема Котельникова (Найквиста — Шеннона) и какие два следствия из неё вытекают для реальных сигналов?",
            options = listOf(
                "Сигнал с ограниченным частотой F_M спектром можно восстановить однозначно и без потерь по дискретным отсчётам при частоте дискретизации f_д ≥ 2F_M (интервал Δt ≤ 1/(2F_M)); для реальных сигналов (конечных во времени и имеющих разрывы, т. е. с бесконечным спектром): 1) любой аналоговый сигнал можно восстановить с заданной точностью по отсчётам при f_д ≥ 2F_M, где F_M — максимальная частота, которой ограничен спектр реального сигнала; 2) если максимальная частота в сигнале превышает f_д / 2, восстановить его без искажений невозможно",
                "Частота дискретизации должна быть в 10 раз меньше верхней частоты спектра (f_д ≤ 0,1•F_M), а реальные сигналы с разрывами всегда восстанавливаются абсолютно точно при любом шаге",
                "Теорема Котельникова задаёт только шаг квантования по напряжению и не связывает частоту дискретизации с полосой частот сигнала"
            ),
            correctIndex = 0,
            explanation = "Теорема отсчётов задаёт условие f_д ≥ 2F_M для восстановления сигнала; у реальных сигналов спектр не строго ограничен, поэтому превышение половины частоты дискретизации ведёт к неустранимым искажениям."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th3",
            kind = QuestionKind.THEORY,
            prompt = "Какие три этапа входят в аналого-цифровое преобразование (АЦП), как связаны число уровней квантования и разрядность n и чему равен шаг квантования при равномерном квантовании?",
            options = listOf(
                "АЦП включает дискретизацию по времени (равномерную с постоянным T или неравномерную/адаптивную), квантование по уровню амплитуд (с округлением отсчёта до уровня, что создаёт погрешность/шум квантования до ±h/2) и кодирование (оцифровку); число уровней и разрядность n двоичного кода связаны соотношением n ≥ log_2(N) (число уровней 2^n), а шаг равномерного квантования равен h = U_max / 2^n",
                "АЦП включает только усиление, выпрямление и фильтрацию без квантования и кодирования, а шаг квантования равен U_max • 2^n",
                "При равномерном квантовании погрешность квантования отсутствует, а двоичный код из n разрядов позволяет различить ровно n уровней"
            ),
            correctIndex = 0,
            explanation = "При квантовании диапазон разбивается на уровни (2^n для n-разрядного двоичного кода с шагом h = U_max / 2^n), а округление отсчётов порождает погрешность (шум) квантования."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th4",
            kind = QuestionKind.THEORY,
            prompt = "Каково назначение цифро-аналоговых преобразователей (ЦАП), по каким признакам их классифицируют и какие схемы применяются в микроэлектронном исполнении?",
            options = listOf(
                "ЦАП преобразует цифровой код в пропорциональный аналоговый сигнал (ток или напряжение) для сопряжения цифровой и аналоговой частей, в цепях обратной связи АЦП, генераторах функций, измерительных приборах и дисплеях; их делят по принципу действия (сложение токов, деление напряжения, сложение напряжений — в микроэлектронике используют первые два), виду и полярности выхода, виду опорного напряжения (постоянное или переменное — перемножающие ЦАП) и параметрам (общего применения, прецизионные с нелинейностью < 0,1%, быстродействующие с t_уст < 100 нс)",
                "ЦАП преобразует аналоговое напряжение в последовательный код Грея и применяется только в электродвигателях постоянного тока",
                "В микроэлектронном исполнении применяют исключительно ЦАП со сложением напряжений, а перемножающие ЦАП не имеют входа опорного сигнала"
            ),
            correctIndex = 0,
            explanation = "ЦАП формируют аналоговый выход по цифровому коду и опорному сигналу; в микросхемах распространены схемы со сложением токов (в том числе R−2R и взвешенные резисторы) и с делением напряжения."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th5",
            kind = QuestionKind.THEORY,
            prompt = "Как определяются статические и динамические параметры ЦАП: разрешающая способность, погрешность нелинейности, дифференциальная погрешность, смещение нуля и время установления?",
            options = listOf(
                "Разрешающая способность обратна максимальному числу градаций выхода (или равна шагу h при изменении кода на 1 МЗР); погрешность нелинейности — максимальное отклонение от идеальной прямой во всём диапазоне; дифференциальная погрешность — максимальное отклонение от линейности между двумя смежными кодами; напряжение смещения нуля — выход при нулевом коде; время установления t_уст — интервал от подачи кода до вхождения выхода в заданные пределы погрешности",
                "Разрешающая способность равна произведению максимального числа градаций на время установления, а дифференциальная погрешность измеряется только при нулевом коде",
                "Время установления — это максимальная частота тактового генератора, а погрешность нелинейности равна шагу квантования при любом числе разрядов"
            ),
            correctIndex = 0,
            explanation = "Статические параметры характеризуют точность, диапазон и разрешающую способность по уровню (например, 10⁻⁵ соответствует 10⁵ градаций), а динамические (t_уст, предельная частота, динамическая погрешность) — скорость и точность при смене кодов."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th6",
            kind = QuestionKind.THEORY,
            prompt = "Как работает ЦАП со сложением токов на резистивной матрице типа R−2R с ОУ, по какой формуле вычисляется выходное напряжение и при каком коде удобно применять схему с параллельными делителями?",
            options = listOf(
                "Ключи S_i под управлением разрядов кода b_i направляют токи в суммирующую шину на инвертирующий вход ОУ (b_i = 1) или на общий вывод (b_i = 0), а матрица R−2R формирует двоично-взвешенные токи от источника E_0; выходное напряжение равно U_вых = (E_0•R_ос / (R•2^n))•N = (E_0•R_ос / (R•2^n))•Σ b_i•2^(n−i) (при всех b_i = 1 достигает (E_0•R_ос/R)(1 − 2⁻ⁿ), шаг h = E_0•R_ос / (2^n•R)); схему с параллельными делителями целесообразно применять при унитарном коде и небольшой разрядности",
                "В матрице R−2R выходное напряжение не зависит от сопротивления R_ос в цепи обратной связи ОУ и равно нулю при всех b_i = 1",
                "Схема с параллельными делителями напряжения применяется только при очень большой разрядности и двоично-десятичном коде"
            ),
            correctIndex = 0,
            explanation = "Матрица R−2R позволяет без большого разброса номиналов резисторов получить двоично-взвешенные токи и выходное напряжение на ОУ, пропорциональное коду N и опорному напряжению E_0."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th7",
            kind = QuestionKind.THEORY,
            prompt = "В чём разница между АЦП мгновенных значений и интегрирующими АЦП (средних значений), и как работают АЦП последовательного счёта и последовательного приближения (РПП)?",
            options = listOf(
                "АЦП мгновенных значений преобразуют мгновенное значение u(t), а интегрирующие — среднее за интервал T (с интегрированием); в АЦП последовательного счёта счётчик наращивает код от нуля, пока выход ЦАП не сравняется с u_вх (переменное время, максимум T_пр = (2^n − 1)T); в АЦП последовательного приближения (поразрядного уравновешивания) регистр РПП по принципу дихотомии сравнивает u_вх с 1/2, 1/4, 1/8… от U_m, выполняя преобразование за n шагов вместо (2^n − 1)",
                "АЦП последовательного приближения всегда требует (2^n − 1) тактов, а АЦП последовательного счёта определяет разряды методом деления интервала пополам за n шагов",
                "Интегрирующие АЦП предназначены только для измерения мгновенных значений сверхкоротких импульсов без усреднения во времени"
            ),
            correctIndex = 0,
            explanation = "Применение регистра последовательного приближения (РПП) сокращает число шагов до n за счёт дихотомического поиска, тогда как последовательный счёт перебирает коды последовательно."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th8",
            kind = QuestionKind.THEORY,
            prompt = "В чём особенности параллельного, последовательно-параллельного (конвейерного) АЦП и АЦП с время-импульсным преобразованием мгновенного значения?",
            options = listOf(
                "Параллельный АЦП содержит набор компараторов на резистивном делителе и кодер, квантует сигнал одновременно за один такт (T_пр = T, частота дискретизации свыше 100 МГц), но требует много компараторов; последовательно-параллельный (конвейерный, с УВХ и вычитающими устройствами) преобразует сигнал по каскадам (сначала старшие разряды, затем остаток в младших), резко уменьшая число компараторов ценой большего числа тактов; в АЦП время-импульсного преобразования напряжение с помощью ГЛИН (u_1 = U_m − kt) и компараторов К1, К2 преобразуется в интервал τ_u = u_вх / k, заполняемый импульсами частоты f_0 (N = f_0•τ_u, время обычно 20–50 мкс)",
                "Параллельный АЦП работает медленнее всех (сотни миллисекунд), а конвейерный АЦП для 6 разрядов требует 64 компараторов вместо 16",
                "В АЦП с ГЛИН число импульсов N обратно пропорционально входному напряжению u_вх и не зависит от частоты тактового генератора"
            ),
            correctIndex = 0,
            explanation = "Параллельные АЦП рекордны по быстродействию, конвейерные экономят оборудование при многокаскадном преобразовании, а время-импульсные преобразуют уровень напряжения в длительность импульса τ_u."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th9",
            kind = QuestionKind.THEORY,
            prompt = "Как работает интегрирующий АЦП двухтактного интегрирования (с коррекцией нуля), каковы его преимущества и недостатки и как устроен АЦП с частотно-импульсным преобразованием (ПНЧ)?",
            options = listOf(
                "В АЦП двухтактного интегрирования за фиксированный интервал T_0 входное напряжение заряжает интегратор (u_1(T_0) = k•T_0•U_вх), затем ключ S2 или S3 подключает опорное напряжение для разряда с постоянной скоростью до срабатывания компаратора (T_x = (T_0 / U_оп)•U_вх, код N_x = T_x•f_0), а в третьем такте (S4, S5) корректируется смещение нуля; он хорошо подавляет помехи (при равенстве периода помехи T_0 её среднее равно нулю), но имеет невысокое быстродействие и при перегрузке требует нескольких циклов на восстановление; в АЦП с частотно-импульсным преобразованием ПНЧ (часто с импульсной обратной связью) формирует частоту f = k•U_вх = U_вх / (R_1•C_1•U_оп), а счётчик за интервал T_и подсчитывает N_x = k•T_и•U_вх",
                "В АЦП двухтактного интегрирования время разряда T_x не зависит от входного напряжения, а помехи с периодом, равным T_0, усиливаются в десятки раз",
                "В АЦП с ПНЧ частота импульсов пропорциональна квадрату входного напряжения, а погрешность ПНЧ не влияет на погрешность АЦП"
            ),
            correctIndex = 0,
            explanation = "Интегрирующие АЦП (двухтактного интегрирования и с ПНЧ) вычисляют среднее значение за интервал и обладают высокой помехозащищённостью, уступая по быстродействию параллельным и конвейерным АЦП."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th10",
            kind = QuestionKind.THEORY,
            prompt = "Каковы особенности сигма-дельта (Σ/Δ) АЦП и АЦП быстрого интегрирования?",
            options = listOf(
                "Сигма-дельта АЦП включает дифференциальный усилитель, интегратор, компаратор, одноразрядный ЦАП в обратной связи и цифровой фильтр, выполняя интегрирование и накопление с компенсацией заряда и выдавая цифровой код N_x; АЦП быстрого интегрирования ускоряет разряд интегратора — сначала быстро от большого напряжения до уровня E (ключ S2), а затем медленно от малого напряжения U_оп•R_5/(R_4 + R_5) (ключ S3), сокращая время разряда и повышая точность компарирования в конце",
                "Сигма-дельта АЦП не содержит ни интегратора, ни цифрового фильтра, а АЦП быстрого интегрирования разряжается только одним постоянным током без переключения скорости",
                "В АЦП быстрого интегрирования ускоренный разряд в конце цикла ухудшает точность срабатывания компаратора и удлиняет время преобразования"
            ),
            correctIndex = 0,
            explanation = "Сигма-дельта модулятор с цифровым фильтром и АЦП быстрого интегрирования с двухступенчатым разрядом («быстро, затем плавно») улучшают соотношение скорости и точности интегрирующих преобразователей."
        )
    )
}

private fun buildFourteenthChapterQuestions(chapterId: String): List<ChapterQuestion> {
    return listOf(
        ChapterQuestion.Choice(
            id = "${chapterId}_th1",
            kind = QuestionKind.THEORY,
            prompt = "Чем комбинационные цифровые устройства отличаются от последовательностных и какая система элементов называется функционально полной?",
            options = listOf(
                "Комбинационные не обладают памятью и их выход зависит только от текущих входов, а последовательностные имеют элементы памяти и зависят от текущих и предыдущих состояний; функционально полная система позволяет реализовать любую логическую функцию суперпозицией базовых функций системы",
                "Комбинационные устройства всегда работают только от тактовых импульсов, а последовательностные не содержат элементов памяти",
                "Функционально полная система элементов реализует только одну логическую функцию И и не поддерживает отрицание"
            ),
            correctIndex = 0,
            explanation = "Комбинационные схемы не имеют памяти, последовательностные учитывают внутреннее состояние, а функционально полная система элементов позволяет синтезировать любые логические функции[cite: 1062, 1063, 1064]."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th2",
            kind = QuestionKind.THEORY,
            prompt = "Чему равны число столбцов и число строк (без учёта заголовка) в таблице истинности логической функции при N_in входах и N_out выходах?",
            options = listOf(
                "Число столбцов равно N_in + N_out, а число строк равно 2^(N_in)",
                "Число столбцов равно 2^(N_in), а число строк равно N_in · N_out",
                "Число столбцов равно N_in · N_out, а число строк равно N_in + N_out"
            ),
            correctIndex = 0,
            explanation = "В таблице истинности размещаются все N_in входов и N_out выходов (столбцов N_in + N_out), а число строк входных наборов равно 2^(N_in)[cite: 1067]."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th3",
            kind = QuestionKind.THEORY,
            prompt = "Чем импульсная логика отличается от потенциальной и как соотносятся уровни потенциала в положительной и отрицательной логиках?",
            options = listOf(
                "В импульсной логике разряд кодируется импульсом внутри тактового интервала, в потенциальной — уровнем напряжения на протяжении всего такта; в положительной логике «1» — более высокий потенциал, в отрицательной — более низкий",
                "В потенциальной логике «1» всегда соответствует более низкий потенциал, а в импульсной сигнал сохраняется неизменным все такты",
                "Импульсная и потенциальная логики различаются только цветом проводников на принципиальной схеме"
            ),
            correctIndex = 0,
            explanation = "Потенциальная логика задаёт уровни на весь тактовый интервал; в положительной логике логическая единица соответствует более высокому уровню потенциала, чем логический ноль[cite: 1072, 1074]."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th4",
            kind = QuestionKind.THEORY,
            prompt = "Почему элемент ТТЛ со «сложным» инвертором быстрее элемента с «простым» инвертором и какую роль выполняет диод D?",
            options = listOf(
                "Выходной каскад со «сложным» инвертором работает как эмиттерный повторитель с малым выходным сопротивлением и быстрее перезаряжает паразитные ёмкости; диод D повышает потенциал эмиттера T3 до 0,8 В при потенциале базы около 1 В, оставляя T3 закрытым при открытом T4 и предотвращая сквозной ток",
                "В схеме со «сложным» инвертором полностью отсутствует резистор нагрузки, а диод D увеличивает сквозной ток для ускорения переключения",
                "Схема со «сложным» инвертором работает медленнее из-за наличия четырёх транзисторов вместо двух"
            ),
            correctIndex = 0,
            explanation = "Эмиттерный повторитель снижает выходное сопротивление и ускоряет заряд паразитных ёмкостей, а диод D не даёт транзистору T3 открыться одновременно с T4 и создать сквозной ток[cite: 1081, 1082, 1084, 1085]."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th5",
            kind = QuestionKind.THEORY,
            prompt = "Зачем в ТТЛШ переходы база–коллектор шунтируют диодами Шотки, для чего нужен «открытый коллектор» и что означает Z-состояние элемента с тремя состояниями?",
            options = listOf(
                "Диоды Шотки снижают глубину насыщения и время рассасывания заряда в базе, повышая быстродействие; «открытый коллектор» позволяет подключать иную нагрузку и делать «монтажное ИЛИ», а при нулевом сигнале на входе разрешения выход переходит в Z-состояние (выходные транзисторы закрыты и слабо нагружают общую линию)",
                "Диоды Шотки увеличивают время рассасывания заряда в базе, а при Z-состоянии выход жёстко закорачивается на шину +5 В",
                "Элемент с тремя состояниями имеет три выходных провода для одновременной передачи «0», «1» и «2»"
            ),
            correctIndex = 0,
            explanation = "Диоды Шотки уменьшают насыщение транзисторов, «открытый коллектор» допускает «монтажное ИЛИ», а вход разрешения переводит выход в высокоимпедансное Z-состояние[cite: 1087, 1095, 1097]."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th6",
            kind = QuestionKind.THEORY,
            prompt = "Что обозначают параметры K_об и K_раз, какие зоны выделяют на передаточной характеристике и какой смысл имеет работа переключения A = P_п · t_3?",
            options = listOf(
                "K_об — число входов элемента, K_раз — максимальное число однотипных входов на выходе; на передаточной характеристике выделяют зоны логической «1», логического «0» и неопределённости (U_п^1 − U_п^0); работа переключения A = P_п · t_3 характеризует сочетание быстродействия и экономичности",
                "K_раз — число входов элемента, область неопределённости всегда равна нулю, а работа переключения не зависит от мощности питания",
                "Передаточная характеристика строит зависимость тока питания от времени при отключённом источнике питания"
            ),
            correctIndex = 0,
            explanation = "K_об задаёт число входов, K_раз — нагрузочную способность по выходу, передаточная характеристика показывает пороги переключения и зону неопределённости, а A = P_п · t_3 связывает мощность и задержку[cite: 1097, 1100, 1101, 1105, 1106]."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th7",
            kind = QuestionKind.THEORY,
            prompt = "Почему элементы ЭСЛ обладают высоким быстродействием, а КМОП-элементы имеют малую потребляемую мощность в статических режимах?",
            options = listOf(
                "В ЭСЛ используется переключатель тока без входа транзисторов в насыщение и малый перепад уровней (0,8 В), что даёт t_3 < 1 нс; в КМОП-элементах в статике один транзистор пары открыт, а комплементарный закрыт, поэтому сквозной ток через источник питания в установившемся режиме близок к нулю",
                "В КМОП-элементах оба транзистора комплементарной пары в статике открыты одновременно, а в ЭСЛ используется глубокое насыщение всех транзисторов",
                "ЭСЛ применяют в СБИС из-за нулевой потребляемой мощности, а КМОП — только на механических реле"
            ),
            correctIndex = 0,
            explanation = "Отсутствие насыщения в переключателе тока ЭСЛ обеспечивает малое время задержки, а комплементарная пара КМОП исключает сквозной ток в статическом состоянии[cite: 1109, 1110, 1114, 1115, 1116]."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th8",
            kind = QuestionKind.THEORY,
            prompt = "Чем полный одноразрядный сумматор отличается от полусумматора и как управляющий сигнал K задаёт операцию в рассмотренном сумматоре-вычитателе?",
            options = listOf(
                "Полусумматор складывает два одноразрядных бита (S = A ⊕ B, P = A·B), а полный сумматор имеет три входа (A, B и перенос P_i из предыдущего разряда) и два выхода (S и перенос P); в рассмотренном сумматоре-вычитателе элемент «исключающее ИЛИ» при K = 0 повторяет сигнал без инверсии, а при K = 1 инвертирует его",
                "Полусумматор имеет три входа и два выхода, а полный сумматор работает только для десятичных чисел без переноса",
                "Управляющий сигнал K переключает схему только между двумя режимами деления на два и на четыре"
            ),
            correctIndex = 0,
            explanation = "Полный сумматор учитывает входной перенос P_i, а управляющий вход K в схеме сумматора-вычитателя определяет, будет ли сигнал проходить через «исключающее ИЛИ» без инверсии (K = 0) или с инверсией (K = 1)[cite: 1121, 1123, 1124, 1126, 1127, 1138, 1139]."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th9",
            kind = QuestionKind.THEORY,
            prompt = "В чём состоит отличие приоритетного шифратора от обычного и каково ключевое свойство одношагового кода Грея?",
            options = listOf(
                "Приоритетный шифратор при одновременной подаче единиц на несколько входов обрабатывает вход с более высоким приоритетом; в одношаговом коде Грея любые два соседних слова (включая первое и последнее) различаются только в одном разряде",
                "Обычный шифратор всегда выбирает старший активный вход, а в коде Грея соседние коды отличаются во всех разрядах сразу",
                "Приоритетный шифратор преобразует двоичный код в унитарный, а код Грея используется только для записи десятичных дробей"
            ),
            correctIndex = 0,
            explanation = "Приоритетный шифратор разрешает конфликт нескольких активных входов по приоритету, а в одношаговом коде Грея переход между соседними состояниями меняет только один бит[cite: 1145, 1146, 1147, 1157]."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th10",
            kind = QuestionKind.THEORY,
            prompt = "Каково назначение мультиплексора, демультиплексора, цифровой схемы сравнения и мажоритарного элемента?",
            options = listOf(
                "Мультиплексор коммутирует выбранный по адресу вход на один выход, демультиплексор направляет входной сигнал на один из выходов по адресу; схема сравнения определяет равенство или неравенство кодов (X = Y, X < Y, X > Y), а мажоритарный элемент выдаёт значение, присутствующее на большинстве входов (при чётном n большинство — от n/2 + 1)",
                "Демультиплексор объединяет несколько входов в один выход, а мажоритарный элемент всегда выдаёт логический ноль независимо от входов",
                "Схема сравнения работает только с одноразрядными сигналами, а мультиплексор не имеет адресных входов"
            ),
            correctIndex = 0,
            explanation = "Мультиплексоры и демультиплексоры маршрутизируют сигналы по адресу, компараторы сравнивают коды, а мажоритарные элементы работают по принципу большинства входов[cite: 1158, 1163, 1169, 1171]."
        )
    )
}

private fun buildFifteenthChapterQuestions(chapterId: String): List<ChapterQuestion> {
    return listOf(
        ChapterQuestion.Choice(
            id = "${chapterId}_th1",
            kind = QuestionKind.THEORY,
            prompt = "Чем последовательностные цифровые устройства отличаются от комбинационных и какую роль играет тактовый сигнал?",
            options = listOf(
                "Выходные сигналы комбинационных схем зависят только от текущих входных сигналов, а последовательностных — ещё и от последовательности прошлых входных сигналов (внутреннего состояния/элементов памяти); тактовый сигнал задаёт моменты изменения состояния и позволяет учитывать задержки распространения сигналов в комбинационной части",
                "Последовательностные устройства не содержат элементов памяти, а комбинационные всегда срабатывают только по тактовому фронту",
                "Комбинационные и последовательностные устройства различаются только тем, что первые работают с десятичными числами, а вторые — с двоичными"
            ),
            correctIndex = 0,
            explanation = "В последовательностных схемах выход зависит от текущих и прошлых входных воздействий, а смена состояния синхронизируется тактовыми импульсами с учётом задержек комбинационной логики[cite: 1078, 1080]."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th2",
            kind = QuestionKind.THEORY,
            prompt = "Из каких основных частей состоит обобщённая схема триггера и по каким признакам классифицируют триггеры?",
            options = listOf(
                "Триггер состоит из устройства управления (УУ) и триггерной ячейки (ТЯ) с цепями обратной связи; по функциям различают RS-, JK-, T- и D-триггеры, а по способу управления записью — асинхронные и тактируемые (по уровню, фронту, с внутренней задержкой, многотактные)",
                "Триггер состоит только из дешифратора адреса и конденсаторной матрицы, а делится только на статические и динамические",
                "По способу управления триггеры бывают только асинхронными и не имеют обратных связей между выходом и управлением"
            ),
            correctIndex = 0,
            explanation = "Обобщённая схема включает УУ и ТЯ, а классификация строится по выполняемым функциям (RS, JK, T, D) и способу управления записью (асинхронные и синхронные/тактируемые)[cite: 1082, 1083]."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th3",
            kind = QuestionKind.THEORY,
            prompt = "Чем работа JK-, T- и D-триггеров отличается от классического RS-триггера?",
            options = listOf(
                "У RS-триггера комбинация S=R=1 запрещена (неопределённое состояние), а у JK-триггера при J=K=1 происходит «опрокидывание» (смена состояния на противоположное); T-триггер (счётный) меняет состояние при T=1 и хранит при T=0 (делит частоту в 2 раза), а D-триггер (задержки) сохраняет входное значение до прихода синхроимпульса с задержкой на один такт",
                "У JK-триггера запрещена комбинация J=K=1, T-триггер умножает частоту на 2, а D-триггер работает без тактового сигнала",
                "T-триггер имеет два информационных входа J и K, а D-триггер не используется при построении регистров"
            ),
            correctIndex = 0,
            explanation = "JK-триггер переключается при J=K=1 без запрещённой комбинации, T-триггер делит частоту на 2 при подаче счётных импульсов, а D-триггер вносит задержку на такт и лежит в основе регистров[cite: 1084, 1087, 1088, 1090, 1091]."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th4",
            kind = QuestionKind.THEORY,
            prompt = "Что такое модуль счета (ёмкость счётчика) K_сч и как связана частота выходных импульсов с частотой входных при делении частоты?",
            options = listOf(
                "Модуль счета K_сч — число возможных устойчивых состояний счётчика (предельное число подсчитываемых импульсов); для n-разрядного двоичного счётчика K_сч = 2^n, а выходная частота равна f_вых = f_вх / K_сч",
                "Модуль счета равен числу тактовых входов счётчика, а частота на выходе равна f_вых = f_вх · 2^n",
                "Модуль счета всегда равен 10, а частота выходных импульсов не зависит от входной частоты"
            ),
            correctIndex = 0,
            explanation = "Ёмкость двоичного счётчика из n триггеров равна 2^n, а при периодическом обнулении он делит частоту входного сигнала на K_сч: f_вых = f_вх / K_сч[cite: 1092]."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th5",
            kind = QuestionKind.THEORY,
            prompt = "В чём разница между синхронными и асинхронными счётчиками и чем отличаются способы переноса (последовательный, параллельный, параллельно-последовательный)?",
            options = listOf(
                "В синхронных счётчиках все триггеры синхронизируются параллельно от общего синхросигнала, а в асинхронных — последовательно (выход предыдущего разряда подаётся на вход следующего); последовательный перенос прост, но медленнее из-за задержек, параллельный обеспечивает высокое быстродействие, а параллельно-последовательный оптимален при большой разрядности",
                "Асинхронные счётчики всегда работают быстрее синхронных, а параллельный перенос возможен только при одном триггере",
                "В синхронных счётчиках тактовые импульсы подаются только на старший разряд, а в асинхронных — на все разряды одновременно"
            ),
            correctIndex = 0,
            explanation = "Синхронные счётчики имеют параллельное тактирование и выше по скорости, а выбор организации переноса зависит от требуемого быстродействия, разрядности и аппаратных затрат[cite: 1094, 1101, 1103]."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th6",
            kind = QuestionKind.THEORY,
            prompt = "Какими способами реализуют счётчики с произвольным модулем счета и каково устройство кольцевых счётчиков и счётчиков Джонсона?",
            options = listOf(
                "Произвольный модуль получают принудительным сбросом (дешифратор заданного состояния формирует сигнал сброса) или принудительным насчётом (загрузка кода дополнения до 2^n и пересчёт до переполнения); кольцевой счётчик (K_сч = n) замыкает прямой выход на вход и требует коррекции при сбоях, а счётчик Джонсона замыкает инверсный выход на вход и имеет модуль K_сч = 2n (для чётного модуля)",
                "Счётчики с произвольным модулем строят только на базе кольцевых сдвиговых регистров без логики обратной связи",
                "В счётчике Джонсона модуль счета всегда в 2 раза меньше числа триггеров (K_сч = n / 2) и не может иметь сбоев"
            ),
            correctIndex = 0,
            explanation = "Счётчики на произвольный модуль строят со сбросом или насчётом; кольцевые счётчики имеют K_сч = n и нуждаются в коррекции состояний, а счётчики Джонсона дают K_сч = 2n и допускают реализацию нечётного модуля[cite: 1104, 1106, 1127, 1128, 1130, 1131]."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th7",
            kind = QuestionKind.THEORY,
            prompt = "Чем регистры памяти отличаются от сдвиговых регистров и какие арифметические операции выполняют сдвигом двоичного кода?",
            options = listOf(
                "Регистры памяти хранят код (обычно на синхронных D-триггерах с общей шиной синхронизации и входами управления записью/считыванием/сбросом), а регистры сдвига по тактовому импульсу перезаписывают разряды в соседние разряды (вправо, влево или реверсивно); сдвиг влево с записью «0» в младший разряд умножает число на 2, а сдвиг вправо с записью «0» в старший разряд — целочисленно делит на 2",
                "Регистры памяти сдвигают код на каждом такте, а регистры сдвига работают только как постоянная память ROM",
                "Сдвиг влево всегда делит число на 2, а сдвиг вправо умножает число на 2 с записью единиц в оба края"
            ),
            correctIndex = 0,
            explanation = "Регистры памяти хранят слово, сдвиговые регистры перемещают разряды по тактам, а сдвиг влево/вправо с записью нуля реализует умножение и целочисленное деление на 2[cite: 1111, 1114, 1117, 1126]."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th8",
            kind = QuestionKind.THEORY,
            prompt = "По каким признакам классифицируют ЗУ, как вычисляется информационная ёмкость и в чём особенности статических ОЗУ (SRAM)?",
            options = listOf(
                "По назначению ЗУ делят на ОЗУ (RAM) и ПЗУ (ROM), по способу обращения — на адресные и ассоциативные; информационная ёмкость N = 2^n · m (n — разрядность адреса, m — разрядность слова); SRAM построены на триггерных ячейках, не требуют регенерации и обладают высоким быстродействием (кэш-память), но менее плотные и дороже DRAM",
                "Информационная ёмкость ЗУ равна N = n + m, а SRAM требует периодической регенерации заряда конденсаторов каждые несколько миллисекунд",
                "Статические ОЗУ энергонезависимы при полном отключении питания и используются только как внешние накопители"
            ),
            correctIndex = 0,
            explanation = "ЗУ классифицируются по назначению и способу обращения, ёмкость равна N = 2^n · m, а SRAM на триггерах обеспечивает высокое быстродействие без регенерации[cite: 1136, 1137, 1138, 1141, 1144]."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th9",
            kind = QuestionKind.THEORY,
            prompt = "Почему динамические ОЗУ (DRAM) требуют регенерации и какие энергонезависимые технологии ЗУ рассмотрены в главе?",
            options = listOf(
                "В DRAM бит хранится в виде заряда конденсатора (например, МОП-структуры), который теряется из-за токов утечки, поэтому нужна периодическая регенерация, а при считывании заряд может разрушаться и требовать восстановления; DRAM имеет высокую плотность и низкую стоимость (основная память), а среди энергонезависимых ЗУ выделяют FRAM/PFRAM (сегнетоэлектрические) и MRAM (магниторезистивные)",
                "DRAM не требует регенерации, поскольку хранит информацию на плавающих затворах с ультрафиолетовым стиранием",
                "MRAM и FRAM полностью теряют данные при снятии питания и применяются только для временной буферизации"
            ),
            correctIndex = 0,
            explanation = "Конденсаторная ячейка DRAM разряжается из-за токов утечки и нуждается в регенерации, тогда как сегнетоэлектрические (FRAM, PFRAM) и магниторезистивные (MRAM) ЗУ сохраняют состояние при отключении питания[cite: 1138, 1150, 1151, 1152, 1154, 1155]."
        ),
        ChapterQuestion.Choice(
            id = "${chapterId}_th10",
            kind = QuestionKind.THEORY,
            prompt = "Какие существуют виды ПЗУ (ROM, PROM, EPROM, EEPROM) и каковы особенности флэш-памяти (Flash)?",
            options = listOf(
                "Масочные ПЗУ (ROM) программируются однократно при изготовлении фотошаблоном, PROM — однократно электрически (плавкими или создаваемыми перемычками), EPROM (РПЗУ-УФ) стираются ультрафиолетом, а EEPROM (РПЗУ-ЭС / ЭСППЗУ) — электрически (на МНОП-структурах или транзисторах с плавающим затвором); Flash-память использует матрицы МОП-транзисторов (ячейки И-НЕ или ИЛИ-НЕ), управляется словами-командами и бывает с Boot-блоком или файловой",
                "Все виды ПЗУ допускают произвольную запись во время обычной работы без специального программирования и работают только как оперативная память",
                "Флэш-память стирается исключительно ультрафиолетовым излучением и не имеет внутреннего командного управления"
            ),
            correctIndex = 0,
            explanation = "ПЗУ различаются способом программирования и стирания (ROM, PROM, EPROM, EEPROM), а Flash-память на МНОП/МОП-структурах стирается электрически, управляется словами-командами и делится на устройства с Boot-блоком и файловую память[cite: 1158, 1160, 1162, 1164, 1165, 1171, 1175, 1177, 1178]."
        )
    )
}

private fun buildQuestionsForChapter(chapter: Chapter): List<ChapterQuestion> {
    if (isFirstChapter(chapter)) {
        return buildFirstChapterQuestions(chapter.id)
    }
    if (isSecondChapter(chapter)) {
        return buildSecondChapterQuestions(chapter.id)
    }
    if (isThirdChapter(chapter)) {
        return buildThirdChapterQuestions(chapter.id)
    }
    if (isFourthChapter(chapter)) {
        return buildFourthChapterQuestions(chapter.id)
    }
    if (isFifthChapter(chapter)) {
        return buildFifthChapterQuestions(chapter.id)
    }
    if (isSixthChapter(chapter)) {
        return buildSixthChapterQuestions(chapter.id)
    }
    if (isSeventhChapter(chapter)) {
        return buildSeventhChapterQuestions(chapter.id)
    }
    if (isEighthChapter(chapter)) {
        return buildEighthChapterQuestions(chapter.id)
    }
    if (isNinthChapter(chapter)) {
        return buildNinthChapterQuestions(chapter.id)
    }
    if (isTenthChapter(chapter)) {
        return buildTenthChapterQuestions(chapter.id)
    }
    if (isEleventhChapter(chapter)) {
        return buildEleventhChapterQuestions(chapter.id)
    }
    if (isTwelfthChapter(chapter)) {
        return buildTwelfthChapterQuestions(chapter.id)
    }
    if (isThirteenthChapter(chapter)) {
        return buildThirteenthChapterQuestions(chapter.id)
    }
    if (isFourteenthChapter(chapter)) {
        return buildFourteenthChapterQuestions(chapter.id)
    }
    if (isFifteenthChapter(chapter)) {
        return buildFifteenthChapterQuestions(chapter.id)
    }
    return listOf(
        ChapterQuestion.Choice(
            id = "${chapter.id}_q1",
            kind = QuestionKind.THEORY,
            prompt = "Теоретический вопрос по теме «${chapter.title}»: какое утверждение верно для базовых закономерностей этого раздела?",
            options = listOf(
                "Параметры цепи связаны физическими законами сохранения и баланса",
                "Сопротивление идеального проводника всегда бесконечно велико",
                "Ток в замкнутом контуре не зависит от приложенного напряжения"
            ),
            correctIndex = 0,
            explanation = "В электрических цепях выполняются фундаментальные законы (Ома, Кирхгофа, сохранения энергии)."
        ),
        ChapterQuestion.Choice(
            id = "${chapter.id}_q2",
            kind = QuestionKind.THEORY,
            prompt = "Какое условие определяет связь между напряжением, током и сопротивлением на линейном резистивном участке цепи?",
            options = listOf(
                "Закон Ома: ток прямо пропорционален напряжению и обратно пропорционален сопротивлению",
                "Сопротивление линейного резистора всегда равно нулю при любом токе",
                "Напряжение на резисторе не зависит от проходящего через него тока"
            ),
            correctIndex = 0,
            explanation = "Для линейного резистора выполняется закон Ома: I = U / R."
        ),
        ChapterQuestion.Choice(
            id = "${chapter.id}_q3",
            kind = QuestionKind.THEORY,
            prompt = "От каких величин зависит электрическая мощность на участке цепи постоянного тока?",
            options = listOf(
                "От произведения напряжения на силу тока (а также от сопротивления и квадрата тока или напряжения)",
                "Только от времени работы цепи без учёта тока и напряжения",
                "Только от начальной фазы колебаний"
            ),
            correctIndex = 0,
            explanation = "Мощность постоянного тока определяется выражением P = U • I = I² • R = U² / R."
        )
    )
}

@Composable
fun TestsAndTasksScreen(
    parts: List<TextbookPart>,
    modifier: Modifier = Modifier
) {
    var activeChapter by remember { mutableStateOf<Chapter?>(null) }
    val snackbarHostState = remember { SnackbarHostState() }
    val scope = rememberCoroutineScope()
    val chapterEntries = remember(parts) {
        parts.flatMap { part ->
            part.chapters.map { chapter -> part.title to chapter }
        }
    }
    val readSubchapterIds = CourseProgressController.readSubchapterIds
    val passedTestChapterIds = CourseProgressController.passedTestChapterIds
    val currentChapter = activeChapter
    if (currentChapter != null) {
        ChapterTestScreen(
            chapter = currentChapter,
            onBack = { activeChapter = null },
            modifier = modifier
        )
        return
    }
    Scaffold(
        modifier = modifier.fillMaxSize(),
        snackbarHost = { SnackbarHost(hostState = snackbarHostState) }
    ) { innerPadding ->
        LazyColumn(
            modifier = Modifier
                .fillMaxSize()
                .padding(innerPadding),
            contentPadding = PaddingValues(16.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            items(chapterEntries, key = { (_, chapter) -> chapter.id }) { (partTitle, chapter) ->
                val isUnlocked = CourseProgressController.isChapterStarted(chapter)
                val isTestPassed = chapter.id in passedTestChapterIds
                val readCount = chapter.subchapters.count { it.id in readSubchapterIds }
                val totalSubs = chapter.subchapters.size
                Card(
                    modifier = Modifier
                        .fillMaxWidth()
                        .alpha(if (isUnlocked) 1f else 0.6f)
                        .clickable {
                            if (isUnlocked) {
                                activeChapter = chapter
                            } else {
                                scope.launch {
                                    snackbarHostState.currentSnackbarData?.dismiss()
                                    snackbarHostState.showSnackbar(
                                        "Сначала начните проходить главу «${chapter.title}» в разделе «Курс»"
                                    )
                                }
                            }
                        },
                    colors = CardDefaults.cardColors(
                        containerColor = if (isUnlocked) {
                            MaterialTheme.colorScheme.surfaceVariant
                        } else {
                            MaterialTheme.colorScheme.surface
                        }
                    )
                ) {
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(16.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.SpaceBetween
                    ) {
                        Column(
                            modifier = Modifier.weight(1f),
                            verticalArrangement = Arrangement.spacedBy(4.dp)
                        ) {
                            Text(
                                text = partTitle,
                                style = MaterialTheme.typography.labelSmall,
                                color = MaterialTheme.colorScheme.primary
                            )
                            Text(
                                text = chapter.title,
                                style = MaterialTheme.typography.titleMedium,
                                fontWeight = FontWeight.SemiBold
                            )
                            Text(
                                text = if (totalSubs > 0) {
                                    "Прочитано подглав: $readCount из $totalSubs"
                                } else {
                                    "Подглавы отсутствуют"
                                },
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                        }
                        Spacer(modifier = Modifier.width(12.dp))
                        if (!isUnlocked) {
                            Icon(
                                imageVector = Icons.Rounded.Lock,
                                contentDescription = "Глава закрыта",
                                tint = MaterialTheme.colorScheme.onSurfaceVariant,
                                modifier = Modifier.size(24.dp)
                            )
                        } else if (isTestPassed) {
                            Icon(
                                imageVector = Icons.Rounded.CheckCircle,
                                contentDescription = "Тест пройден",
                                tint = MaterialTheme.colorScheme.primary,
                                modifier = Modifier.size(24.dp)
                            )
                        } else {
                            Icon(
                                imageVector = Icons.Rounded.PlayArrow,
                                contentDescription = "Начать тест",
                                tint = MaterialTheme.colorScheme.primary,
                                modifier = Modifier.size(26.dp)
                            )
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun ChapterTestScreen(
    chapter: Chapter,
    onBack: () -> Unit,
    modifier: Modifier = Modifier
) {
    val questions = remember(chapter.id) { buildQuestionsForChapter(chapter) }
    var currentIndex by remember(chapter.id) { mutableIntStateOf(0) }
    val selectedChoices = remember(chapter.id) { mutableStateMapOf<String, Int>() }
    var isChecked by remember(chapter.id) { mutableStateOf(false) }
    var correctCount by remember(chapter.id) { mutableIntStateOf(0) }
    var isFinished by remember(chapter.id) { mutableStateOf(false) }
    val question = questions[currentIndex]

    fun evaluateCurrentQuestion(): Boolean {
        return when (question) {
            is ChapterQuestion.Choice -> selectedChoices[question.id] == question.correctIndex
        }
    }

    Column(
        modifier = modifier
            .fillMaxSize()
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        OutlinedButton(onClick = onBack) {
            Icon(
                imageVector = Icons.AutoMirrored.Filled.ArrowBack,
                contentDescription = null,
                modifier = Modifier.padding(end = 6.dp)
            )
            Text("К списку глав")
        }
        Text(
            text = chapter.title,
            style = MaterialTheme.typography.titleLarge,
            fontWeight = FontWeight.Bold
        )
        if (isFinished) {
            val scorePercent = ((correctCount.toFloat() / questions.size) * 100).toInt()
            val passed = scorePercent >= 60
            if (passed) {
                CourseProgressController.markTestPassed(chapter.id)
            }
            Card(
                modifier = Modifier.fillMaxWidth(),
                colors = CardDefaults.cardColors(
                    containerColor = MaterialTheme.colorScheme.primaryContainer
                )
            ) {
                Column(
                    modifier = Modifier.padding(16.dp),
                    verticalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    Text(
                        text = if (passed) "Тест пройден!" else "Попробуйте ещё раз",
                        style = MaterialTheme.typography.headlineSmall,
                        fontWeight = FontWeight.Bold
                    )
                    Text(
                        text = "Правильных ответов: $correctCount из ${questions.size} ($scorePercent%)",
                        style = MaterialTheme.typography.bodyLarge
                    )
                }
            }
            Button(
                onClick = {
                    selectedChoices.clear()
                    currentIndex = 0
                    correctCount = 0
                    isChecked = false
                    isFinished = false
                },
                modifier = Modifier.fillMaxWidth()
            ) {
                Text("Пройти заново")
            }
            return
        }
        Column(
            modifier = Modifier
                .weight(1f)
                .verticalScroll(rememberScrollState()),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            LinearProgressIndicator(
                progress = { (currentIndex + 1).toFloat() / questions.size.toFloat() },
                modifier = Modifier.fillMaxWidth()
            )
            Text(
                text = "${question.kind.label} • Вопрос ${currentIndex + 1} из ${questions.size}",
                style = MaterialTheme.typography.labelLarge,
                color = MaterialTheme.colorScheme.primary
            )
            Card(
                modifier = Modifier.fillMaxWidth(),
                colors = CardDefaults.cardColors(
                    containerColor = MaterialTheme.colorScheme.surfaceVariant
                )
            ) {
                Column(
                    modifier = Modifier.padding(16.dp),
                    verticalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    Text(
                        text = question.prompt,
                        style = MaterialTheme.typography.bodyLarge,
                        fontWeight = FontWeight.Medium
                    )
                    when (question) {
                        is ChapterQuestion.Choice -> {
                            val picked = selectedChoices[question.id]
                            question.options.forEachIndexed { idx, option ->
                                Row(
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .clickable(enabled = !isChecked) {
                                            selectedChoices[question.id] = idx
                                        }
                                        .padding(vertical = 4.dp),
                                    verticalAlignment = Alignment.Top
                                ) {
                                    RadioButton(
                                        selected = picked == idx,
                                        onClick = {
                                            if (!isChecked) selectedChoices[question.id] = idx
                                        },
                                        enabled = !isChecked
                                    )
                                    Spacer(modifier = Modifier.width(8.dp))
                                    Text(
                                        text = option,
                                        style = MaterialTheme.typography.bodyMedium,
                                        modifier = Modifier.weight(1f)
                                    )
                                }
                            }
                        }
                    }
                }
            }
            if (isChecked) {
                val rightNow = evaluateCurrentQuestion()
                val containerColor = if (rightNow) {
                    MaterialTheme.colorScheme.secondaryContainer
                } else {
                    MaterialTheme.colorScheme.errorContainer
                }
                val contentColor = if (rightNow) {
                    MaterialTheme.colorScheme.onSecondaryContainer
                } else {
                    MaterialTheme.colorScheme.onErrorContainer
                }
                Card(
                    modifier = Modifier.fillMaxWidth(),
                    colors = CardDefaults.cardColors(
                        containerColor = containerColor
                    )
                ) {
                    Column(
                        modifier = Modifier.padding(12.dp),
                        verticalArrangement = Arrangement.spacedBy(4.dp)
                    ) {
                        Text(
                            text = if (rightNow) "Верно!" else "Есть ошибка",
                            style = MaterialTheme.typography.titleSmall,
                            fontWeight = FontWeight.Bold,
                            color = contentColor
                        )
                        Text(
                            text = question.explanation,
                            style = MaterialTheme.typography.bodySmall,
                            color = contentColor
                        )
                    }
                }
            }
        }
        if (!isChecked) {
            Button(
                onClick = {
                    if (evaluateCurrentQuestion()) {
                        correctCount++
                    }
                    isChecked = true
                },
                modifier = Modifier.fillMaxWidth()
            ) {
                Text("Проверить")
            }
        } else {
            Button(
                onClick = {
                    isChecked = false
                    if (currentIndex < questions.lastIndex) {
                        currentIndex++
                    } else {
                        isFinished = true
                    }
                },
                modifier = Modifier.fillMaxWidth()
            ) {
                Text(if (currentIndex < questions.lastIndex) "Следующий вопрос" else "Завершить тест")
            }
        }
    }
}