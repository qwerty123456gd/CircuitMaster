package com.example.circuitmaster.gacha

import android.content.Context
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.graphics.Color
import org.json.JSONObject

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

data class GachaBannerState(
    val currency: Int = 0,
    val beginnerFreePulls: Int = 0,
    val welcomeBonusClaimed: Boolean = false,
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
        val catalogById = CircuitGachaCatalog.items.associateBy { it.id }

        val ownedJson = JSONObject()
        target.ownedCounts.forEach { (id, count) ->
            ownedJson.put(id, count)
        }

        val lastPullsArray = org.json.JSONArray()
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
        // ==================== 3★ — БАЗОВЫЕ ЭЛЕМЕНТЫ (20 шт.) ====================
        GachaPartItem(
            id = "res_220",
            name = "Углеродистый резистор 220 Ом",
            shortCode = "R • 220Ω",
            rarity = ItemRarity.THREE_STAR,
            category = TechCategory.PASSIVE,
            specSummary = "0.25 Вт • ±5%",
            loreNote = "Классический токоограничивающий резистор для светодиодов и индикации."
        ),
        GachaPartItem(
            id = "res_1k",
            name = "Резистор 1 кОм",
            shortCode = "R • 1kΩ",
            rarity = ItemRarity.THREE_STAR,
            category = TechCategory.PASSIVE,
            specSummary = "0.25 Вт • ±1%",
            loreNote = "Удобный номинал для базовых делителей, цепей смещения и лабораторных стендов."
        ),
        GachaPartItem(
            id = "res_4k7",
            name = "Резистор 4.7 кОм",
            shortCode = "R • 4.7kΩ",
            rarity = ItemRarity.THREE_STAR,
            category = TechCategory.PASSIVE,
            specSummary = "0.25 Вт • ±1%",
            loreNote = "Часто применяется для подтяжки линий интерфейса и задания режима покоя."
        ),
        GachaPartItem(
            id = "res_10k",
            name = "Металлопленочный резистор 10 кОм",
            shortCode = "R • 10kΩ",
            rarity = ItemRarity.THREE_STAR,
            category = TechCategory.PASSIVE,
            specSummary = "0.25 Вт • ±1%",
            loreNote = "Стандартный номинал для pull-up / pull-down цепей и резистивных делителей."
        ),
        GachaPartItem(
            id = "res_100k",
            name = "Высокоомный резистор 100 кОм",
            shortCode = "R • 100kΩ",
            rarity = ItemRarity.THREE_STAR,
            category = TechCategory.PASSIVE,
            specSummary = "0.25 Вт • ±1%",
            loreNote = "Подходит для цепей с малыми токами, таймеров и высокоомных делителей."
        ),
        GachaPartItem(
            id = "pot_10k",
            name = "Подстроечный резистор 10 кОм",
            shortCode = "POT • 10kΩ",
            rarity = ItemRarity.THREE_STAR,
            category = TechCategory.PASSIVE,
            specSummary = "Многооборотный • Линейный",
            loreNote = "Позволяет плавно менять порог срабатывания или коэффициент деления при настройке."
        ),
        GachaPartItem(
            id = "cap_100n",
            name = "Керамический конденсатор 100 нФ",
            shortCode = "C • 100nF",
            rarity = ItemRarity.THREE_STAR,
            category = TechCategory.PASSIVE,
            specSummary = "MLCC • 50 В",
            loreNote = "Развязывающий конденсатор рядом с выводами питания для подавления ВЧ-помех."
        ),
        GachaPartItem(
            id = "cap_1u",
            name = "Керамический конденсатор 1 мкФ",
            shortCode = "C • 1µF",
            rarity = ItemRarity.THREE_STAR,
            category = TechCategory.PASSIVE,
            specSummary = "MLCC • 50 В",
            loreNote = "Используется в RC-фильтрах, цепях стабилизации и временных задержках."
        ),
        GachaPartItem(
            id = "cap_10u",
            name = "Электролитический конденсатор 10 мкФ",
            shortCode = "C • 10µF",
            rarity = ItemRarity.THREE_STAR,
            category = TechCategory.PASSIVE,
            specSummary = "Полярный • 25 В",
            loreNote = "Сглаживает пульсации напряжения и помогает в RC-цепях заряда-разряда."
        ),
        GachaPartItem(
            id = "cap_470u",
            name = "Электролитический конденсатор 470 мкФ",
            shortCode = "C • 470µF",
            rarity = ItemRarity.THREE_STAR,
            category = TechCategory.PASSIVE,
            specSummary = "Полярный • 35 В",
            loreNote = "Накопительный сглаживающий конденсатор для блоков питания и нагрузок с пиками тока."
        ),
        GachaPartItem(
            id = "led_red",
            name = "Светодиод красный 5 мм",
            shortCode = "LED • 2.0В",
            rarity = ItemRarity.THREE_STAR,
            category = TechCategory.SEMICONDUCTORS,
            specSummary = "If ≤ 20 мА • Vf ≈ 2 В",
            loreNote = "Наглядный индикатор наличия тока и правильной полярности в цепи."
        ),
        GachaPartItem(
            id = "led_green",
            name = "Светодиод зеленый 5 мм",
            shortCode = "LED • 2.2В",
            rarity = ItemRarity.THREE_STAR,
            category = TechCategory.SEMICONDUCTORS,
            specSummary = "If ≤ 20 мА • Vf ≈ 2.2 В",
            loreNote = "Индикатор рабочего состояния или активного канала в макетной схеме."
        ),
        GachaPartItem(
            id = "diode_1n4148",
            name = "Импульсный диод 1N4148",
            shortCode = "D • 1N4148",
            rarity = ItemRarity.THREE_STAR,
            category = TechCategory.SEMICONDUCTORS,
            specSummary = "Быстрое переключение • 100 В",
            loreNote = "Применяется для защиты от выбросов самоиндукции и формирования сигналов."
        ),
        GachaPartItem(
            id = "diode_1n4007",
            name = "Выпрямительный диод 1N4007",
            shortCode = "D • 1N4007",
            rarity = ItemRarity.THREE_STAR,
            category = TechCategory.SEMICONDUCTORS,
            specSummary = "1 А • До 1000 В",
            loreNote = "Базовый выпрямительный диод для сетевых и низковольтных выпрямителей."
        ),
        GachaPartItem(
            id = "ntc_10k",
            name = "Термистор NTC 10 кОм",
            shortCode = "NTC • 10kΩ",
            rarity = ItemRarity.THREE_STAR,
            category = TechCategory.PASSIVE,
            specSummary = "Отрицательный ТКС",
            loreNote = "Сопротивление уменьшается при росте температуры; применяется в датчиках и пусковых цепях."
        ),
        GachaPartItem(
            id = "ptc_reset",
            name = "Самовосстанавливающийся предохранитель PTC",
            shortCode = "PTC • Reset",
            rarity = ItemRarity.THREE_STAR,
            category = TechCategory.PROTECTION_POWER,
            specSummary = "Положительный ТКС",
            loreNote = "Резко увеличивает сопротивление при перегреве от сверхтока и остывает после снятия нагрузки."
        ),
        GachaPartItem(
            id = "sw_tact",
            name = "Тактовая кнопка / ключ",
            shortCode = "SW • SPST",
            rarity = ItemRarity.THREE_STAR,
            category = TechCategory.PROTECTION_POWER,
            specSummary = "Контактный ключ",
            loreNote = "Замыкает или размыкает цепь; требует учета дребезга контактов."
        ),
        GachaPartItem(
            id = "sw_spdt",
            name = "Переключатель на два направления (SPDT)",
            shortCode = "SW • SPDT",
            rarity = ItemRarity.THREE_STAR,
            category = TechCategory.PROTECTION_POWER,
            specSummary = "Переключение ветвей",
            loreNote = "Перенаправляет сигнал или питание между двумя линиями цепи."
        ),
        GachaPartItem(
            id = "fuse_1a",
            name = "Плавкий предохранитель 1 А",
            shortCode = "FUSE • 1A",
            rarity = ItemRarity.THREE_STAR,
            category = TechCategory.PROTECTION_POWER,
            specSummary = "250 В • Быстрый",
            loreNote = "Защищает линию при превышении номинального тока и перегрузках."
        ),
        GachaPartItem(
            id = "jumper_gnd",
            name = "Клемма общей массы / земли",
            shortCode = "GND • REF",
            rarity = ItemRarity.THREE_STAR,
            category = TechCategory.PASSIVE,
            specSummary = "Опорный потенциал 0 В",
            loreNote = "Точка отсчета потенциалов, относительно которой измеряются напряжения в схеме."
        ),

        // ==================== 4★ — РЕДКИЕ ЭЛЕМЕНТЫ (16 шт.) ====================
        GachaPartItem(
            id = "zener_5v1",
            name = "Стабилитрон 5.1 В",
            shortCode = "ZD • 5.1V",
            rarity = ItemRarity.FOUR_STAR,
            category = TechCategory.SEMICONDUCTORS,
            specSummary = "Режим обратного пробоя",
            loreNote = "Удерживает опорное напряжение при изменении тока через балластный резистор."
        ),
        GachaPartItem(
            id = "schottky_bat54",
            name = "Диод Шоттки",
            shortCode = "SBD • Low Vf",
            rarity = ItemRarity.FOUR_STAR,
            category = TechCategory.SEMICONDUCTORS,
            specSummary = "Малое прямое падение • Быстрый",
            loreNote = "Барьер металл-полупроводник обеспечивает малые потери проводимости и быстрое запирание."
        ),
        GachaPartItem(
            id = "opamp_lm358",
            name = "Операционный усилитель (ОУ)",
            shortCode = "OP-AMP",
            rarity = ItemRarity.FOUR_STAR,
            category = TechCategory.SEMICONDUCTORS,
            specSummary = "Высокое Rin • Низкое Rout",
            loreNote = "Основа усилителей, компараторов, фильтров и интеграторов в схемотехнике."
        ),
        GachaPartItem(
            id = "comparator_393",
            name = "Аналоговый компаратор",
            shortCode = "COMP • ΔU",
            rarity = ItemRarity.FOUR_STAR,
            category = TechCategory.SEMICONDUCTORS,
            specSummary = "Сравнение U+ и U-",
            loreNote = "Формирует дискретный выходной сигнал в зависимости от соотношения входных напряжений."
        ),
        GachaPartItem(
            id = "schmitt_inv",
            name = "Триггер Шмитта",
            shortCode = "SCHMITT",
            rarity = ItemRarity.FOUR_STAR,
            category = TechCategory.SEMICONDUCTORS,
            specSummary = "Гистерезис ΔU",
            loreNote = "Убирает дребезг кнопок и формирует четкие логические фронты из зашумленного сигнала."
        ),
        GachaPartItem(
            id = "bjt_npn",
            name = "Биполярный транзистор NPN",
            shortCode = "BJT • NPN",
            rarity = ItemRarity.FOUR_STAR,
            category = TechCategory.SEMICONDUCTORS,
            specSummary = "Управление током базы Ib",
            loreNote = "Усиливает ток или работает как ключ в каскадах с общим эмиттером."
        ),
        GachaPartItem(
            id = "bjt_pnp",
            name = "Биполярный транзистор PNP",
            shortCode = "BJT • PNP",
            rarity = ItemRarity.FOUR_STAR,
            category = TechCategory.SEMICONDUCTORS,
            specSummary = "Комплементарный ключ • PNP",
            loreNote = "Применяется в паре с NPN в двухтактных каскадах и коммутации верхнего плеча."
        ),
        GachaPartItem(
            id = "diff_stage",
            name = "Дифференциальный каскад",
            shortCode = "DIFF • CMRR",
            rarity = ItemRarity.FOUR_STAR,
            category = TechCategory.SEMICONDUCTORS,
            specSummary = "Подавление синфазного сигнала",
            loreNote = "Усиливает разность входных напряжений и подавляет общие помехи на входах."
        ),
        GachaPartItem(
            id = "bridge_rect",
            name = "Диодный мост выпрямителя",
            shortCode = "BRIDGE • 4D",
            rarity = ItemRarity.FOUR_STAR,
            category = TechCategory.PROTECTION_POWER,
            specSummary = "Двухполупериодное выпрямление",
            loreNote = "Преобразует переменное напряжение в пульсирующее одной полярности."
        ),
        GachaPartItem(
            id = "ldo_7805",
            name = "Линейный стабилизатор напряжения",
            shortCode = "LDO • U_const",
            rarity = ItemRarity.FOUR_STAR,
            category = TechCategory.PROTECTION_POWER,
            specSummary = "Стабилизация выхода • ΔP = ΔU·I",
            loreNote = "Поддерживает постоянное выходное напряжение за счет рассеивания лишней мощности."
        ),
        GachaPartItem(
            id = "optocoupler",
            name = "Оптопара с токовой развязкой",
            shortCode = "OPTO • ISO",
            rarity = ItemRarity.FOUR_STAR,
            category = TechCategory.PROTECTION_POWER,
            specSummary = "Гальваническая развязка",
            loreNote = "Передает сигнал через оптический канал, разделяя потенциалы цепей."
        ),
        GachaPartItem(
            id = "relay_spdt",
            name = "Электромагнитное реле",
            shortCode = "RELAY • Coil",
            rarity = ItemRarity.FOUR_STAR,
            category = TechCategory.MAGNETICS_MACHINES,
            specSummary = "Катушка + гальванически развязанные контакты",
            loreNote = "Управляет мощной или высоковольтной цепью маломощным сигналом управления."
        ),
        GachaPartItem(
            id = "choke_ferrite",
            name = "Ферритовый дроссель",
            shortCode = "L • Ferrite",
            rarity = ItemRarity.FOUR_STAR,
            category = TechCategory.MAGNETICS_MACHINES,
            specSummary = "Накопление энергии магнитного поля",
            loreNote = "Препятствует резким скачкам тока и сглаживает пульсации в импульсных цепях."
        ),
        GachaPartItem(
            id = "inductor_var",
            name = "Катушка индуктивности с сердечником",
            shortCode = "L • Core",
            rarity = ItemRarity.FOUR_STAR,
            category = TechCategory.MAGNETICS_MACHINES,
            specSummary = "e = -L · (di/dt)",
            loreNote = "Противодействует изменению тока и формирует фазовый сдвиг в цепях AC."
        ),
        GachaPartItem(
            id = "tvs_clamp",
            name = "Супрессор / ограничитель перенапряжений",
            shortCode = "TVS • Clamp",
            rarity = ItemRarity.FOUR_STAR,
            category = TechCategory.PROTECTION_POWER,
            specSummary = "Защита от импульсных выбросов",
            loreNote = "Быстро ограничивает кратковременные скачки напряжения на входе схемы."
        ),
        GachaPartItem(
            id = "rcd_prot",
            name = "Устройство защитного отключения (УЗО)",
            shortCode = "RCD • ΔI",
            rarity = ItemRarity.FOUR_STAR,
            category = TechCategory.PROTECTION_POWER,
            specSummary = "Контроль дифференциального тока",
            loreNote = "Отключает цепь при появлении тока утечки на землю."
        ),

        // ==================== 5★ — ЛЕГЕНДАРНЫЕ УЗЛЫ И МАШИНЫ (12 шт.) ====================
        GachaPartItem(
            id = "mosfet_power",
            name = "Силовой MOSFET-ключ",
            shortCode = "MOSFET 5★",
            rarity = ItemRarity.FIVE_STAR,
            category = TechCategory.SEMICONDUCTORS,
            specSummary = "Управление напряжением • Низкий Rds(on)",
            loreNote = "Быстрый ключ для ШИМ-регулирования и силовых преобразователей с минимальными потерями."
        ),
        GachaPartItem(
            id = "igbt_module",
            name = "Силовой IGBT-транзистор",
            shortCode = "IGBT • HV/HC",
            rarity = ItemRarity.FIVE_STAR,
            category = TechCategory.SEMICONDUCTORS,
            specSummary = "Затвор MOSFET + выход BJT",
            loreNote = "Сочетает простое управление напряжением с высокой нагрузочной способностью в силовых цепях."
        ),
        GachaPartItem(
            id = "buck_converter",
            name = "Импульсный понижающий DC-DC (Buck)",
            shortCode = "BUCK • PWM",
            rarity = ItemRarity.FIVE_STAR,
            category = TechCategory.PROTECTION_POWER,
            specSummary = "U_out ≈ D · U_in • Высокий КПД",
            loreNote = "Эффективно понижает постоянное напряжение за счет ШИМ-коммутации и дросселя."
        ),
        GachaPartItem(
            id = "boost_converter",
            name = "Импульсный повышающий DC-DC (Boost)",
            shortCode = "BOOST • PWM",
            rarity = ItemRarity.FIVE_STAR,
            category = TechCategory.PROTECTION_POWER,
            specSummary = "U_out ≈ U_in / (1 - D)",
            loreNote = "Повышает постоянное напряжение за счет энергии магнитного поля дросселя."
        ),
        GachaPartItem(
            id = "h_bridge_drv",
            name = "H-мост драйвер электропривода",
            shortCode = "H-BRIDGE • DIR",
            rarity = ItemRarity.FIVE_STAR,
            category = TechCategory.MAGNETICS_MACHINES,
            specSummary = "Реверс и ШИМ • Dead-time",
            loreNote = "Позволяет менять направление и скорость вращения двигателя с контролем сквозных токов."
        ),
        GachaPartItem(
            id = "lc_tank",
            name = "Высокодобротный LC-контур",
            shortCode = "LC • f₀",
            rarity = ItemRarity.FIVE_STAR,
            category = TechCategory.MAGNETICS_MACHINES,
            specSummary = "Обмен энергией E ↔ H",
            loreNote = "Основа резонансных цепей, генераторов и частотной селекции."
        ),
        GachaPartItem(
            id = "transformer_1ph",
            name = "Однофазный трансформатор",
            shortCode = "1-PH XFMR",
            rarity = ItemRarity.FIVE_STAR,
            category = TechCategory.MAGNETICS_MACHINES,
            specSummary = "Коэффициент трансформации k",
            loreNote = "Передает энергию переменного тока между обмотками через общий магнитный поток."
        ),
        GachaPartItem(
            id = "transformer_3ph",
            name = "Трехфазный силовой трансформатор",
            shortCode = "3-PH XFMR",
            rarity = ItemRarity.FIVE_STAR,
            category = TechCategory.MAGNETICS_MACHINES,
            specSummary = "Взаимная индукция • k_тр",
            loreNote = "Преобразует параметры трехфазного переменного напряжения и обеспечивает развязку."
        ),
        GachaPartItem(
            id = "dc_motor_shunt",
            name = "Двигатель постоянного тока",
            shortCode = "DC MOTOR",
            rarity = ItemRarity.FIVE_STAR,
            category = TechCategory.MAGNETICS_MACHINES,
            specSummary = "M = k_M · Φ · I_я",
            loreNote = "Классическая электрическая машина с удобным регулированием момента и частоты вращения."
        ),
        GachaPartItem(
            id = "async_motor",
            name = "Трехфазный асинхронный двигатель",
            shortCode = "AC MOTOR",
            rarity = ItemRarity.FIVE_STAR,
            category = TechCategory.MAGNETICS_MACHINES,
            specSummary = "Вращающееся поле • Скольжение s",
            loreNote = "Рабочая лошадка электропривода: вращающееся поле статора увлекает ротор."
        ),
        GachaPartItem(
            id = "sync_generator",
            name = "Синхронный генератор переменного тока",
            shortCode = "SYNC GEN",
            rarity = ItemRarity.FIVE_STAR,
            category = TechCategory.MAGNETICS_MACHINES,
            specSummary = "Частота f = p · n / 60",
            loreNote = "Преобразует механическую энергию вращения в трехфазную ЭДС заданной частоты."
        ),
        GachaPartItem(
            id = "pfc_power_stage",
            name = "Корректор коэффициента мощности (PFC)",
            shortCode = "PFC • cos(φ)→1",
            rarity = ItemRarity.FIVE_STAR,
            category = TechCategory.PROTECTION_POWER,
            specSummary = "Фазовое выравнивание I и U",
            loreNote = "Снижает реактивные потери и гармонические искажения тока в сетевых преобразователях."
        )
    )
}