package com.example.circuitmaster.gacha

import android.content.Context
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.graphics.Color
import org.json.JSONArray
import org.json.JSONObject
import java.util.Calendar

enum class ItemRarity(
    val stars: Int,
    val label: String,
    val baseWeight: Int,
    val accentColor: Color
) {
    THREE_STAR(
        stars = 3,
        label = "3★ Базовый",
        baseWeight = 760,
        accentColor = Color(0xFF6D8DBD)
    ),
    FOUR_STAR(
        stars = 4,
        label = "4★ Редкий",
        baseWeight = 200,
        accentColor = Color(0xFF9B5DE5)
    ),
    FIVE_STAR(
        stars = 5,
        label = "5★ Легендарный",
        baseWeight = 40,
        accentColor = Color(0xFFF4A261)
    )
}

enum class TechCategory(val title: String) {
    PASSIVE("Пассивные элементы"),
    SEMICONDUCTORS("Полупроводники и ОУ"),
    MAGNETICS_MACHINES("Магнитные цепи и машины"),
    PROTECTION_POWER("Питание и защита")
}

data class GachaPartItem(
    val id: String,
    val name: String,
    val shortCode: String,
    val rarity: ItemRarity,
    val category: TechCategory,
    val specSummary: String,
    val loreNote: String
)

data class PullReward(
    val item: GachaPartItem,
    val isNew: Boolean,
    val duplicateShards: Int,
    val pityAtPull: Int
)

data class WeeklyLoginDay(
    val day: Int,
    val pullsReward: Int,
    val isBigReward: Boolean = false
)

val WeeklyLoginSchedule: List<WeeklyLoginDay> = listOf(
    WeeklyLoginDay(day = 1, pullsReward = 1),
    WeeklyLoginDay(day = 2, pullsReward = 1),
    WeeklyLoginDay(day = 3, pullsReward = 2),
    WeeklyLoginDay(day = 4, pullsReward = 1),
    WeeklyLoginDay(day = 5, pullsReward = 1),
    WeeklyLoginDay(day = 6, pullsReward = 1),
    WeeklyLoginDay(day = 7, pullsReward = 3, isBigReward = true)
)

data class GachaBannerState(
    val currency: Int = 0,
    val beginnerFreePulls: Int = 0,
    val welcomeBonusClaimed: Boolean = false,
    val claimedWeeklyDays: Set<Int> = emptySet(),
    val lastClaimEpochDay: Long? = null,
    val singlePullCost: Int = 160,
    val tenPullCost: Int = 1600,
    val pityCounter: Int = 0,
    val hardPity: Int = 30,
    val softPityStart: Int = 24,
    val totalPulls: Int = 0,
    val shards: Int = 0,
    val ownedCounts: Map<String, Int> = emptyMap(),
    val lastPulls: List<PullReward> = emptyList()
)

object GachaController {
    private const val PREFS_NAME = "circuit_master_gacha_prefs"
    private const val KEY_STATE_JSON = "gacha_state_json"

    private var appContext: Context? = null

    var state by mutableStateOf(GachaBannerState())
        private set

    fun init(context: Context) {
        val ctx = context.applicationContext
        appContext = ctx
        state = loadState(ctx)
    }

    fun currentEpochDay(): Long {
        val cal = Calendar.getInstance().apply {
            set(Calendar.HOUR_OF_DAY, 0)
            set(Calendar.MINUTE, 0)
            set(Calendar.SECOND, 0)
            set(Calendar.MILLISECOND, 0)
        }
        return cal.timeInMillis / (24L * 60L * 60L * 1000L)
    }

    fun nextClaimableDay(): Int? {
        if (state.claimedWeeklyDays.size >= 7) return null
        val nextDay = state.claimedWeeklyDays.size + 1
        val today = currentEpochDay()
        if (state.lastClaimEpochDay == null || today > state.lastClaimEpochDay!!) {
            return nextDay
        }
        return null
    }

    fun claimWeeklyDay(day: Int) {
        val allowedDay = nextClaimableDay() ?: return
        if (day != allowedDay) return
        val rewardInfo = WeeklyLoginSchedule.find { it.day == day } ?: return

        updateState(
            state.copy(
                beginnerFreePulls = state.beginnerFreePulls + rewardInfo.pullsReward,
                claimedWeeklyDays = state.claimedWeeklyDays + day,
                lastClaimEpochDay = currentEpochDay()
            )
        )
    }

    fun claimWelcomeBonus(freePulls: Int = 10) {
        if (state.welcomeBonusClaimed) return
        updateState(
            state.copy(
                beginnerFreePulls = state.beginnerFreePulls + freePulls,
                welcomeBonusClaimed = true
            )
        )
    }

    fun pullSingle() {
        updateState(GachaEngine.pullSingle(state))
    }

    fun pullTen() {
        updateState(GachaEngine.pullTen(state))
    }

    private fun updateState(newState: GachaBannerState) {
        state = newState
        appContext?.let { saveState(it, newState) }
    }

    private fun saveState(context: Context, target: GachaBannerState) {
        val ownedJson = JSONObject()
        target.ownedCounts.forEach { (id, count) ->
            ownedJson.put(id, count)
        }

        val claimedDaysArray = JSONArray()
        target.claimedWeeklyDays.sorted().forEach { d ->
            claimedDaysArray.put(d)
        }

        val lastPullsArray = JSONArray()
        target.lastPulls.forEach { reward ->
            lastPullsArray.put(
                JSONObject().apply {
                    put("itemId", reward.item.id)
                    put("isNew", reward.isNew)
                    put("duplicateShards", reward.duplicateShards)
                    put("pityAtPull", reward.pityAtPull)
                }
            )
        }

        val root = JSONObject().apply {
            put("currency", target.currency)
            put("beginnerFreePulls", target.beginnerFreePulls)
            put("welcomeBonusClaimed", target.welcomeBonusClaimed)
            put("claimedWeeklyDays", claimedDaysArray)
            put("lastClaimEpochDay", target.lastClaimEpochDay ?: JSONObject.NULL)
            put("singlePullCost", target.singlePullCost)
            put("tenPullCost", target.tenPullCost)
            put("pityCounter", target.pityCounter)
            put("hardPity", target.hardPity)
            put("softPityStart", target.softPityStart)
            put("totalPulls", target.totalPulls)
            put("shards", target.shards)
            put("ownedCounts", ownedJson)
            put("lastPulls", lastPullsArray)
        }

        context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            .edit()
            .putString(KEY_STATE_JSON, root.toString())
            .apply()
    }

    private fun loadState(context: Context): GachaBannerState {
        val raw = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            .getString(KEY_STATE_JSON, null)
            ?: return GachaBannerState()

        return try {
            val root = JSONObject(raw)
            val catalogById = CircuitGachaCatalog.items.associateBy { it.id }

            val ownedMap = mutableMapOf<String, Int>()
            root.optJSONObject("ownedCounts")?.let { ownedJson ->
                val keys = ownedJson.keys()
                while (keys.hasNext()) {
                    val key = keys.next()
                    ownedMap[key] = ownedJson.optInt(key, 0)
                }
            }

            val claimedSet = mutableSetOf<Int>()
            root.optJSONArray("claimedWeeklyDays")?.let { arr ->
                for (i in 0 until arr.length()) {
                    claimedSet.add(arr.optInt(i))
                }
            }

            val lastEpoch = if (root.isNull("lastClaimEpochDay")) null else root.optLong("lastClaimEpochDay")

            val restoredLastPulls = mutableListOf<PullReward>()
            root.optJSONArray("lastPulls")?.let { arr ->
                for (i in 0 until arr.length()) {
                    val obj = arr.optJSONObject(i) ?: continue
                    val item = catalogById[obj.optString("itemId")] ?: continue
                    restoredLastPulls.add(
                        PullReward(
                            item = item,
                            isNew = obj.optBoolean("isNew", false),
                            duplicateShards = obj.optInt("duplicateShards", 0),
                            pityAtPull = obj.optInt("pityAtPull", 0)
                        )
                    )
                }
            }

            GachaBannerState(
                currency = root.optInt("currency", 0),
                beginnerFreePulls = root.optInt("beginnerFreePulls", 0),
                welcomeBonusClaimed = root.optBoolean("welcomeBonusClaimed", false),
                claimedWeeklyDays = claimedSet,
                lastClaimEpochDay = lastEpoch,
                singlePullCost = root.optInt("singlePullCost", 160),
                tenPullCost = root.optInt("tenPullCost", 1600),
                pityCounter = root.optInt("pityCounter", 0),
                hardPity = root.optInt("hardPity", 30),
                softPityStart = root.optInt("softPityStart", 24),
                totalPulls = root.optInt("totalPulls", 0),
                shards = root.optInt("shards", 0),
                ownedCounts = ownedMap,
                lastPulls = restoredLastPulls
            )
        } catch (_: Exception) {
            GachaBannerState()
        }
    }
}

object CircuitGachaCatalog {
    val items: List<GachaPartItem> = listOf(
        // ==================== 3★ — БАЗОВЫЕ ЭЛЕМЕНТЫ (50 шт.) ====================
        GachaPartItem("res_10", "Резистор 10 Ом", "R • 10Ω", ItemRarity.THREE_STAR, TechCategory.PASSIVE, "0.25 Вт • ±5%", "Низкоомный резистор для измерения тока по шунту и базовых цепей."),
        GachaPartItem("res_47", "Резистор 47 Ом", "R • 47Ω", ItemRarity.THREE_STAR, TechCategory.PASSIVE, "0.25 Вт • ±5%", "Применяется для демпфирования колебаний и токовых цепей."),
        GachaPartItem("res_100", "Резистор 100 Ом", "R • 100Ω", ItemRarity.THREE_STAR, TechCategory.PASSIVE, "0.25 Вт • ±1%", "Удобен для согласования линий и ограничения тока в тестовых стендах."),
        GachaPartItem("res_220", "Углеродистый резистор 220 Ом", "R • 220Ω", ItemRarity.THREE_STAR, TechCategory.PASSIVE, "0.25 Вт • ±5%", "Классический токоограничивающий резистор для светодиодов и индикации."),
        GachaPartItem("res_330", "Резистор 330 Ом", "R • 330Ω", ItemRarity.THREE_STAR, TechCategory.PASSIVE, "0.25 Вт • ±5%", "Частый выбор для индикаторных светодиодов при питании 5 В."),
        GachaPartItem("res_470", "Резистор 470 Ом", "R • 470Ω", ItemRarity.THREE_STAR, TechCategory.PASSIVE, "0.25 Вт • ±5%", "Используется в делителях напряжения, базах ключей и цепях индикации."),
        GachaPartItem("res_1k", "Резистор 1 кОм", "R • 1kΩ", ItemRarity.THREE_STAR, TechCategory.PASSIVE, "0.25 Вт • ±1%", "Базовый номинал для делителей, цепей смещения и лабораторных работ."),
        GachaPartItem("res_2k2", "Резистор 2.2 кОм", "R • 2.2kΩ", ItemRarity.THREE_STAR, TechCategory.PASSIVE, "0.25 Вт • ±1%", "Популярен в базовых цепях транзисторов и подтягивающих линиях."),
        GachaPartItem("res_4k7", "Резистор 4.7 кОм", "R • 4.7kΩ", ItemRarity.THREE_STAR, TechCategory.PASSIVE, "0.25 Вт • ±1%", "Часто применяется для подтяжки линий интерфейса и задания режима покоя."),
        GachaPartItem("res_10k", "Металлопленочный резистор 10 кОм", "R • 10kΩ", ItemRarity.THREE_STAR, TechCategory.PASSIVE, "0.25 Вт • ±1%", "Стандартный номинал для pull-up / pull-down цепей и резистивных делителей."),
        GachaPartItem("res_22k", "Резистор 22 кОм", "R • 22kΩ", ItemRarity.THREE_STAR, TechCategory.PASSIVE, "0.25 Вт • ±1%", "Применяется в RC-цепях, цепях обратной связи и задании токов смещения."),
        GachaPartItem("res_47k", "Резистор 47 кОм", "R • 47kΩ", ItemRarity.THREE_STAR, TechCategory.PASSIVE, "0.25 Вт • ±1%", "Подходит для высокоомных делителей и цепей с пониженным потреблением."),
        GachaPartItem("res_100k", "Высокоомный резистор 100 кОм", "R • 100kΩ", ItemRarity.THREE_STAR, TechCategory.PASSIVE, "0.25 Вт • ±1%", "Используется в таймерах, интеграторах и аналоговых каскадах."),
        GachaPartItem("res_1m", "Резистор 1 МОм", "R • 1MΩ", ItemRarity.THREE_STAR, TechCategory.PASSIVE, "0.25 Вт • ±5%", "Задает опорный потенциал для высокоомных входов и измерительных щупов."),
        GachaPartItem("pot_10k", "Подстроечный резистор 10 кОм", "POT • 10kΩ", ItemRarity.THREE_STAR, TechCategory.PASSIVE, "Многооборотный • Линейный", "Позволяет плавно менять порог срабатывания или коэффициент деления."),
        GachaPartItem("pot_100k", "Потенциометр 100 кОм", "POT • 100kΩ", ItemRarity.THREE_STAR, TechCategory.PASSIVE, "Одинарный • Линейный", "Ручной регулятор напряжения в делителе или уровня сигнала на входе."),
        GachaPartItem("cap_22p", "Керамический конденсатор 22 пФ", "C • 22pF", ItemRarity.THREE_STAR, TechCategory.PASSIVE, "NP0/C0G • 50 В", "Термостабильный конденсатор для высокочастотных цепей и коррекции."),
        GachaPartItem("cap_100p", "Керамический конденсатор 100 пФ", "C • 100pF", ItemRarity.THREE_STAR, TechCategory.PASSIVE, "NP0/C0G • 50 В", "Помогает подавлять высокочастотные наводки и корректировать АЧХ."),
        GachaPartItem("cap_1n", "Керамический конденсатор 1 нФ", "C • 1nF", ItemRarity.THREE_STAR, TechCategory.PASSIVE, "MLCC • 50 В", "Применяется в фильтрах помех и быстрых цепях формирования импульсов."),
        GachaPartItem("cap_10n", "Керамический конденсатор 10 нФ", "C • 10nF", ItemRarity.THREE_STAR, TechCategory.PASSIVE, "MLCC • 50 В", "Часто используется в RC-цепях, фильтрах и обвязке микросхем."),
        GachaPartItem("cap_100n", "Керамический конденсатор 100 нФ", "C • 100nF", ItemRarity.THREE_STAR, TechCategory.PASSIVE, "MLCC • 50 В", "Развязывающий конденсатор рядом с выводами питания для гашения помех."),
        GachaPartItem("cap_1u", "Керамический конденсатор 1 мкФ", "C • 1µF", ItemRarity.THREE_STAR, TechCategory.PASSIVE, "MLCC • 50 В", "Используется в RC-фильтрах, цепях стабилизации и временных задержках."),
        GachaPartItem("cap_10u", "Электролитический конденсатор 10 мкФ", "C • 10µF", ItemRarity.THREE_STAR, TechCategory.PASSIVE, "Полярный • 25 В", "Сглаживает пульсации напряжения и помогает в RC-цепях заряда-разряда."),
        GachaPartItem("cap_100u", "Электролитический конденсатор 100 мкФ", "C • 100µF", ItemRarity.THREE_STAR, TechCategory.PASSIVE, "Полярный • 25 В", "Снижает просадки питания при кратковременных импульсах нагрузки."),
        GachaPartItem("cap_470u", "Электролитический конденсатор 470 мкФ", "C • 470µF", ItemRarity.THREE_STAR, TechCategory.PASSIVE, "Полярный • 35 В", "Накопительный сглаживающий конденсатор для блоков питания и нагрузок."),
        GachaPartItem("led_red", "Светодиод красный 5 мм", "LED • 2.0В", ItemRarity.THREE_STAR, TechCategory.SEMICONDUCTORS, "If ≤ 20 мА • Vf ≈ 2 В", "Наглядный индикатор наличия тока и правильной полярности в цепи."),
        GachaPartItem("led_green", "Светодиод зеленый 5 мм", "LED • 2.2В", ItemRarity.THREE_STAR, TechCategory.SEMICONDUCTORS, "If ≤ 20 мА • Vf ≈ 2.2 В", "Индикатор рабочего состояния или активного канала в макетной схеме."),
        GachaPartItem("led_yellow", "Светодиод желтый 5 мм", "LED • 2.1В", ItemRarity.THREE_STAR, TechCategory.SEMICONDUCTORS, "If ≤ 20 мА • Vf ≈ 2.1 В", "Удобен для сигнализации предупреждений и промежуточных состояний."),
        GachaPartItem("led_blue", "Светодиод синий 5 мм", "LED • 3.2В", ItemRarity.THREE_STAR, TechCategory.SEMICONDUCTORS, "If ≤ 20 мА • Vf ≈ 3.2 В", "Имеет более высокое прямое падение напряжения из-за ширины запрещенной зоны."),
        GachaPartItem("diode_1n4148", "Импульсный диод 1N4148", "D • 1N4148", ItemRarity.THREE_STAR, TechCategory.SEMICONDUCTORS, "Быстрое переключение • 100 В", "Применяется для защиты от выбросов самоиндукции и формирования сигналов."),
        GachaPartItem("diode_1n4007", "Выпрямительный диод 1N4007", "D • 1N4007", ItemRarity.THREE_STAR, TechCategory.SEMICONDUCTORS, "1 А • До 1000 В", "Базовый выпрямительный диод для сетевых и низковольтных выпрямителей."),
        GachaPartItem("diode_1n5819", "Диод Шоттки 1N5819", "SBD • 1N5819", ItemRarity.THREE_STAR, TechCategory.SEMICONDUCTORS, "1 А • Малое Vf", "Снижает потери на прямом падении напряжения в низковольтных цепях."),
        GachaPartItem("ntc_10k", "Термистор NTC 10 кОм", "NTC • 10kΩ", ItemRarity.THREE_STAR, TechCategory.PASSIVE, "Отрицательный ТКС", "Сопротивление падает при нагреве; применяется в датчиках и пусковых цепях."),
        GachaPartItem("ptc_reset", "Самовосстанавливающийся предохранитель PTC", "PTC • Reset", ItemRarity.THREE_STAR, TechCategory.PROTECTION_POWER, "Положительный ТКС", "Резко увеличивает сопротивление при перегреве от сверхтока и остывает сам."),
        GachaPartItem("ldr_photo", "Фоторезистор LDR", "LDR • Light", ItemRarity.THREE_STAR, TechCategory.PASSIVE, "Зависимость R от освещенности", "Меняет сопротивление при изменении светового потока на чувствительном слое."),
        GachaPartItem("sw_tact", "Тактовая кнопка / ключ", "SW • SPST", ItemRarity.THREE_STAR, TechCategory.PROTECTION_POWER, "Контактный ключ", "Замыкает или размыкает цепь; требует учета дребезга контактов."),
        GachaPartItem("sw_spdt", "Переключатель на два направления (SPDT)", "SW • SPDT", ItemRarity.THREE_STAR, TechCategory.PROTECTION_POWER, "Переключение ветвей", "Перенаправляет сигнал или питание между двумя линиями цепи."),
        GachaPartItem("sw_dpdt", "Переключатель DPDT", "SW • DPDT", ItemRarity.THREE_STAR, TechCategory.PROTECTION_POWER, "Два независимых полюса", "Коммутирует одновременно две линии или меняет полярность питания."),
        GachaPartItem("fuse_05a", "Плавкий предохранитель 0.5 А", "FUSE • 0.5A", ItemRarity.THREE_STAR, TechCategory.PROTECTION_POWER, "250 В • Быстрый", "Защищает слаботочные измерительные и сигнальные цепи."),
        GachaPartItem("fuse_1a", "Плавкий предохранитель 1 А", "FUSE • 1A", ItemRarity.THREE_STAR, TechCategory.PROTECTION_POWER, "250 В • Быстрый", "Защищает линию при превышении номинального тока и перегрузках."),
        GachaPartItem("fuse_5a", "Плавкий предохранитель 5 А", "FUSE • 5A", ItemRarity.THREE_STAR, TechCategory.PROTECTION_POWER, "250 В • Инерционный", "Выдерживает короткие пусковые броски, но разрывает цепь при затяжной перегрузке."),
        GachaPartItem("shunt_01", "Измерительный шунт 0.1 Ом", "SHUNT • 0.1Ω", ItemRarity.THREE_STAR, TechCategory.PASSIVE, "Преобразование I → ΔU", "Позволяет измерять ток по падению напряжения U = I · R_ш."),
        GachaPartItem("jumper_gnd", "Клемма общей массы / земли", "GND • REF", ItemRarity.THREE_STAR, TechCategory.PASSIVE, "Опорный потенциал 0 В", "Точка отсчета потенциалов, относительно которой измеряются напряжения."),
        GachaPartItem("vcc_rail", "Шина питания VCC", "VCC • +U", ItemRarity.THREE_STAR, TechCategory.PROTECTION_POWER, "Источник потенциала", "Питающий узел схемы, от которого ток поступает в нагрузки и ветви."),
        GachaPartItem("wire_coax", "Коаксиальный сегмент линии", "COAX • Z₀", ItemRarity.THREE_STAR, TechCategory.PASSIVE, "Волновое сопротивление Z₀", "Передает высокочастотный сигнал с экранированием от внешних помех."),
        GachaPartItem("term_50", "Согласующий резистор 50 Ом", "TERM • 50Ω", ItemRarity.THREE_STAR, TechCategory.PASSIVE, "Согласование линии", "Снижает отражения сигнала в линиях связи с волновым сопротивлением 50 Ом."),
        GachaPartItem("rc_snubber", "RC-цепочка снаббера", "RC • Snubber", ItemRarity.THREE_STAR, TechCategory.PASSIVE, "Гашение ВЧ-звона", "Поглощает высокочастотные колебания при коммутации индуктивных нагрузок."),
        GachaPartItem("bipolar_led", "Двухвыводный биполярный LED", "LED • Bi-Pol", ItemRarity.THREE_STAR, TechCategory.SEMICONDUCTORS, "Два встречных кристалла", "Светится разными цветами в зависимости от направления тока."),
        GachaPartItem("varistor_mov", "Варистор защиты от выбросов", "MOV • Clamp", ItemRarity.THREE_STAR, TechCategory.PROTECTION_POWER, "Нелинейное R(U)", "Резко снижает сопротивление при превышении порогового напряжения."),
        GachaPartItem("test_point", "Контрольная точка (TP)", "TP • Probe", ItemRarity.THREE_STAR, TechCategory.PASSIVE, "Точка осциллографирования", "Удобный узел для подключения мультиметра или щупа осциллографа."),

        // ==================== 4★ — РЕДКИЕ ЭЛЕМЕНТЫ (30 шт.) ====================
        GachaPartItem("zener_3v3", "Стабилитрон 3.3 В", "ZD • 3.3V", ItemRarity.FOUR_STAR, TechCategory.SEMICONDUCTORS, "Опорный уровень 3.3 В", "Задает опорное напряжение или ограничивает входной уровень логики."),
        GachaPartItem("zener_5v1", "Стабилитрон 5.1 В", "ZD • 5.1V", ItemRarity.FOUR_STAR, TechCategory.SEMICONDUCTORS, "Режим обратного пробоя", "Удерживает опорное напряжение при изменении тока через балластный резистор."),
        GachaPartItem("zener_12v", "Стабилитрон 12 В", "ZD • 12V", ItemRarity.FOUR_STAR, TechCategory.SEMICONDUCTORS, "Стабилизация 12 В", "Применяется в цепях смещения, драйверов и защиты затворов."),
        GachaPartItem("schottky_bat54", "Диод Шоттки", "SBD • Low Vf", ItemRarity.FOUR_STAR, TechCategory.SEMICONDUCTORS, "Малое прямое падение • Быстрый", "Барьер металл-полупроводник обеспечивает малые потери и быстрое запирание."),
        GachaPartItem("opamp_lm358", "Операционный усилитель (ОУ)", "OP-AMP", ItemRarity.FOUR_STAR, TechCategory.SEMICONDUCTORS, "Высокое Rin • Низкое Rout", "Основа усилителей, компараторов, фильтров и интеграторов в схемотехнике."),
        GachaPartItem("opamp_follower", "Повторитель напряжения на ОУ", "BUF • Ku = 1", ItemRarity.FOUR_STAR, TechCategory.SEMICONDUCTORS, "Согласование сопротивлений", "Передает напряжение без усиления, развязывая высокоомный источник и нагрузку."),
        GachaPartItem("opamp_inv", "Инвертирующий усилитель на ОУ", "INV • Ku = -Rf/R1", ItemRarity.FOUR_STAR, TechCategory.SEMICONDUCTORS, "Инверсия фазы 180°", "Масштабирует сигнал с изменением знака по соотношению резисторов обратной связи."),
        GachaPartItem("opamp_noninv", "Неинвертирующий усилитель на ОУ", "NON-INV • 1+Rf/R1", ItemRarity.FOUR_STAR, TechCategory.SEMICONDUCTORS, "Высокое входное R", "Усиливает сигнал в фазе с сохранением высокого входного сопротивления."),
        GachaPartItem("opamp_integrator", "Аналоговый интегратор на ОУ", "INT • -1/(RC)∫udt", ItemRarity.FOUR_STAR, TechCategory.SEMICONDUCTORS, "Интегрирование по времени", "Формирует линейно нарастающее или спадающее напряжение по входному сигналу."),
        GachaPartItem("opamp_diff", "Дифференциальный усилитель на ОУ", "DIFF-AMP", ItemRarity.FOUR_STAR, TechCategory.SEMICONDUCTORS, "Усиление разности (U2 - U1)", "Выделяет полезную разность потенциалов на фоне общего сигнала."),
        GachaPartItem("comparator_393", "Аналоговый компаратор", "COMP • ΔU", ItemRarity.FOUR_STAR, TechCategory.SEMICONDUCTORS, "Сравнение U+ и U-", "Формирует логический выход при превышении порогового напряжения."),
        GachaPartItem("schmitt_inv", "Триггер Шмитта", "SCHMITT", ItemRarity.FOUR_STAR, TechCategory.SEMICONDUCTORS, "Гистерезис ΔU", "Убирает дребезг кнопок и формирует четкие фронты из зашумленного сигнала."),
        GachaPartItem("bjt_npn", "Биполярный транзистор NPN", "BJT • NPN", ItemRarity.FOUR_STAR, TechCategory.SEMICONDUCTORS, "Управление током базы Ib", "Усиливает ток или работает как ключ в каскадах с общим эмиттером."),
        GachaPartItem("bjt_pnp", "Биполярный транзистор PNP", "BJT • PNP", ItemRarity.FOUR_STAR, TechCategory.SEMICONDUCTORS, "Комплементарный ключ • PNP", "Применяется в паре с NPN в двухтактных каскадах и коммутации верхнего плеча."),
        GachaPartItem("emitter_follower", "Эмиттерный повторитель (ОК)", "CC • Ku ≈ 1", ItemRarity.FOUR_STAR, TechCategory.SEMICONDUCTORS, "Усиление по току", "Снижает выходное сопротивление каскада с сохранением фазы сигнала."),
        GachaPartItem("diff_stage", "Дифференциальный каскад", "DIFF • CMRR", ItemRarity.FOUR_STAR, TechCategory.SEMICONDUCTORS, "Подавление синфазного сигнала", "Усиливает разность входных напряжений и подавляет общие помехи."),
        GachaPartItem("mosfet_logic_n", "N-канальный MOSFET (Logic-Level)", "NMOS • Logic", ItemRarity.FOUR_STAR, TechCategory.SEMICONDUCTORS, "Управление напряжением Ugs", "Открывается от логических уровней контроллера и коммутирует нагрузку на массу."),
        GachaPartItem("mosfet_logic_p", "P-канальный MOSFET", "PMOS • High-Side", ItemRarity.FOUR_STAR, TechCategory.SEMICONDUCTORS, "Коммутация верхнего плеча", "Удобен для отключения питания нагрузки со стороны положительной шины."),
        GachaPartItem("bridge_rect", "Диодный мост выпрямителя", "BRIDGE • 4D", ItemRarity.FOUR_STAR, TechCategory.PROTECTION_POWER, "Двухполупериодное выпрямление", "Преобразует переменное напряжение в пульсирующее одной полярности."),
        GachaPartItem("ldo_7805", "Линейный стабилизатор напряжения", "LDO • U_const", ItemRarity.FOUR_STAR, TechCategory.PROTECTION_POWER, "Стабилизация выхода • ΔP = ΔU·I", "Поддерживает постоянное напряжение за счет рассеивания лишней мощности."),
        GachaPartItem("optocoupler", "Оптопара с токовой развязкой", "OPTO • ISO", ItemRarity.FOUR_STAR, TechCategory.PROTECTION_POWER, "Гальваническая развязка", "Передает сигнал через оптический канал, разделяя потенциалы цепей."),
        GachaPartItem("relay_spdt", "Электромагнитное реле", "RELAY • Coil", ItemRarity.FOUR_STAR, TechCategory.MAGNETICS_MACHINES, "Катушка + развязанные контакты", "Управляет силовой цепью через электромагнитный привод."),
        GachaPartItem("choke_ferrite", "Ферритовый дроссель", "L • Ferrite", ItemRarity.FOUR_STAR, TechCategory.MAGNETICS_MACHINES, "Накопление энергии поля", "Препятствует резким скачкам тока и сглаживает пульсации."),
        GachaPartItem("inductor_var", "Катушка индуктивности с сердечником", "L • Core", ItemRarity.FOUR_STAR, TechCategory.MAGNETICS_MACHINES, "e = -L · (di/dt)", "Противодействует изменению тока и формирует фазовый сдвиг в цепях AC."),
        GachaPartItem("rl_filter", "Активно-индуктивный RL-фильтр", "RL • τ = L/R", ItemRarity.FOUR_STAR, TechCategory.MAGNETICS_MACHINES, "Постоянная времени τ = L/R", "Определяет скорость переходных процессов в цепях с индуктивностью."),
        GachaPartItem("rc_filter", "Пассивный RC-фильтр НЧ", "RC • τ = R·C", ItemRarity.FOUR_STAR, TechCategory.PASSIVE, "Постоянная времени τ = R·C", "Ослабляет высокочастотные составляющие выше частоты среза."),
        GachaPartItem("tvs_clamp", "Супрессор / ограничитель перенапряжений", "TVS • Clamp", ItemRarity.FOUR_STAR, TechCategory.PROTECTION_POWER, "Защита от импульсных выбросов", "Быстро ограничивает кратковременные скачки напряжения."),
        GachaPartItem("reverse_fet", "Защита от переполюсовки на MOSFET", "REV-PROT • FET", ItemRarity.FOUR_STAR, TechCategory.PROTECTION_POWER, "Низкое падение Uds", "Защищает схему при обратной полярности питания с меньшими потерями, чем диод."),
        GachaPartItem("rcd_prot", "Устройство защитного отключения (УЗО)", "RCD • ΔI", ItemRarity.FOUR_STAR, TechCategory.PROTECTION_POWER, "Контроль дифференциального тока", "Отключает цепь при появлении тока утечки на землю."),
        GachaPartItem("hall_sensor", "Датчик эффекта Холла", "HALL • B → U", ItemRarity.FOUR_STAR, TechCategory.MAGNETICS_MACHINES, "Поперечная ЭДС Холла", "Измеряет магнитное поле или ток без разрыва силовой цепи."),

        // ==================== 5★ — ЛЕГЕНДАРНЫЕ УЗЛЫ И МАШИНЫ (20 шт.) ====================
        GachaPartItem("mosfet_power", "Силовой MOSFET-ключ", "MOSFET 5★", ItemRarity.FIVE_STAR, TechCategory.SEMICONDUCTORS, "Управление напряжением • Низкий Rds(on)", "Быстрый ключ для ШИМ-регулирования и силовых преобразователей."),
        GachaPartItem("igbt_module", "Силовой IGBT-транзистор", "IGBT • HV/HC", ItemRarity.FIVE_STAR, TechCategory.SEMICONDUCTORS, "Затвор MOSFET + выход BJT", "Сочетает простое управление напряжением с высокой мощностью коммутации."),
        GachaPartItem("thyristor_scr", "Тиристор / силовой ключ SCR", "SCR • Latch", ItemRarity.FIVE_STAR, TechCategory.SEMICONDUCTORS, "Управляемый четырехслойный прибор", "Удерживает проводящее состояние после запуска управляющим импульсом."),
        GachaPartItem("triac_ac", "Симистор управления AC", "TRIAC • AC", ItemRarity.FIVE_STAR, TechCategory.SEMICONDUCTORS, "Двунаправленная коммутация AC", "Регулирует переменный ток в обоих полупериодах сети."),
        GachaPartItem("buck_converter", "Импульсный понижающий DC-DC (Buck)", "BUCK • PWM", ItemRarity.FIVE_STAR, TechCategory.PROTECTION_POWER, "U_out ≈ D · U_in • Высокий КПД", "Эффективно понижает постоянное напряжение за счет ШИМ и дросселя."),
        GachaPartItem("boost_converter", "Импульсный повышающий DC-DC (Boost)", "BOOST • PWM", ItemRarity.FIVE_STAR, TechCategory.PROTECTION_POWER, "U_out ≈ U_in / (1 - D)", "Повышает постоянное напряжение за счет энергии магнитного поля."),
        GachaPartItem("buck_boost_inv", "Инвертирующий преобразователь Buck-Boost", "BUCK-BOOST", ItemRarity.FIVE_STAR, TechCategory.PROTECTION_POWER, "Формирование обратной полярности", "Позволяет получать напряжение ниже, выше или обратной полярности."),
        GachaPartItem("h_bridge_drv", "H-мост драйвер электропривода", "H-BRIDGE • DIR", ItemRarity.FIVE_STAR, TechCategory.MAGNETICS_MACHINES, "Реверс и ШИМ • Dead-time", "Меняет направление и скорость вращения двигателя с защитой от сквозного тока."),
        GachaPartItem("three_phase_inv", "Трехфазный мостовой инвертор", "3-PH INV", ItemRarity.FIVE_STAR, TechCategory.PROTECTION_POWER, "DC → 3-фазный AC • SVPWM", "Формирует трехфазную систему напряжений для приводов и сетей."),
        GachaPartItem("lc_tank", "Высокодобротный LC-контур", "LC • f₀", ItemRarity.FIVE_STAR, TechCategory.MAGNETICS_MACHINES, "Обмен энергией E ↔ H", "Основа резонансных цепей, генераторов и частотной селекции."),
        GachaPartItem("series_rlc", "Последовательный колебательный RLC-контур", "RLC • Series", ItemRarity.FIVE_STAR, TechCategory.MAGNETICS_MACHINES, "Резонанс напряжений • Добротность Q", "Демонстрирует резонанс при равенстве реактивных сопротивлений X_L и X_C."),
        GachaPartItem("parallel_rlc", "Параллельный колебательный RLC-контур", "RLC • Parallel", ItemRarity.FIVE_STAR, TechCategory.MAGNETICS_MACHINES, "Резонанс токов в ветвях", "При резонансе реактивные токи катушки и конденсатора компенсируют друг друга."),
        GachaPartItem("transformer_1ph", "Однофазный трансформатор", "1-PH XFMR", ItemRarity.FIVE_STAR, TechCategory.MAGNETICS_MACHINES, "Коэффициент трансформации k", "Передает энергию переменного тока между обмотками через магнитный поток."),
        GachaPartItem("transformer_3ph", "Трехфазный силовой трансформатор", "3-PH XFMR", ItemRarity.FIVE_STAR, TechCategory.MAGNETICS_MACHINES, "Взаимная индукция • k_тр", "Преобразует параметры трехфазного переменного напряжения и развязывает цепи."),
        GachaPartItem("autotransformer", "Автотрансформатор", "AUTO-XFMR", ItemRarity.FIVE_STAR, TechCategory.MAGNETICS_MACHINES, "Общая часть обмоток", "Снижает массогабаритные показатели при небольшом коэффициенте преобразования."),
        GachaPartItem("dc_motor_shunt", "Двигатель постоянного тока", "DC MOTOR", ItemRarity.FIVE_STAR, TechCategory.MAGNETICS_MACHINES, "M = k_M · Φ · I_я", "Классическая электрическая машина с удобным регулированием момента и скорости."),
        GachaPartItem("async_motor", "Трехфазный асинхронный двигатель", "AC MOTOR", ItemRarity.FIVE_STAR, TechCategory.MAGNETICS_MACHINES, "Вращающееся поле • Скольжение s", "Рабочая лошадка электропривода: поле статора увлекает ротор за счет скольжения."),
        GachaPartItem("sync_generator", "Синхронный генератор переменного тока", "SYNC GEN", ItemRarity.FIVE_STAR, TechCategory.MAGNETICS_MACHINES, "Частота f = p · n / 60", "Преобразует механическую энергию вращения в трехфазную ЭДС заданной частоты."),
        GachaPartItem("pfc_power_stage", "Корректор коэффициента мощности (PFC)", "PFC • cos(φ)→1", ItemRarity.FIVE_STAR, TechCategory.PROTECTION_POWER, "Фазовое выравнивание I и U", "Снижает реактивные потери и гармонические искажения тока в сетевых преобразователях."),
        GachaPartItem("ups_line_int", "Источник бесперебойного питания (ИБП)", "UPS • Backup", ItemRarity.FIVE_STAR, TechCategory.PROTECTION_POWER, "Резервирование и стабилизация", "Поддерживает питание нагрузки при провалах и пропадании сетевого напряжения.")
    )
}