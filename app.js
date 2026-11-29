
const PDFJS_CDN_LIST = [
    {
        lib: 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js',
        worker: 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js'
    },
    {
        lib: 'https://unpkg.com/pdfjs-dist@3.11.174/build/pdf.min.js',
        worker: 'https://unpkg.com/pdfjs-dist@3.11.174/build/pdf.worker.min.js'
    },
    {
        lib: 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.min.js',
        worker: 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js'
    }
];

function loadExternalScript(src) {
    return new Promise((resolve, reject) => {
        const existing = document.querySelector(`script[src="${src}"]`);
        if (existing) {
            if (window.pdfjsLib) return resolve(true);
            existing.addEventListener('load', () => resolve(Boolean(window.pdfjsLib)), { once: true });
            existing.addEventListener('error', () => reject(new Error('CDN error: ' + src)), { once: true });
            return;
        }
        const script = document.createElement('script');
        script.src = src;
        script.async = true;
        script.onload = () => resolve(Boolean(window.pdfjsLib));
        script.onerror = () => reject(new Error('CDN error: ' + src));
        document.head.appendChild(script);
    });
}

async function ensurePdfJs() {
    if (window.pdfjsLib) {
        if (window.pdfjsLib.GlobalWorkerOptions && !window.pdfjsLib.GlobalWorkerOptions.workerSrc) {
            window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS_CDN_LIST[0].worker;
        }
        return window.pdfjsLib;
    }
    for (const entry of PDFJS_CDN_LIST) {
        try {
            await loadExternalScript(entry.lib);
            if (window.pdfjsLib) {
                if (window.pdfjsLib.GlobalWorkerOptions) {
                    window.pdfjsLib.GlobalWorkerOptions.workerSrc = entry.worker;
                }
                return window.pdfjsLib;
            }
        } catch (_) {}
    }
    return null;
}

function showNativePdfFallback(fileUrl) {
    const container = document.getElementById('slide-container');
    const statusEl = document.getElementById('slide-status');
    const canvas = document.getElementById('pdf-slide-canvas');
    if (canvas) canvas.classList.add('hidden');
    if (statusEl) {
        statusEl.textContent = 'PDF.js недоступен — открыт встроенный просмотрщик PDF';
        statusEl.className = 'text-xs text-amber-400 py-1 text-center';
    }
    if (!container) return;
    let frame = document.getElementById('pdf-native-frame');
    if (!frame) {
        frame = document.createElement('iframe');
        frame.id = 'pdf-native-frame';
        frame.className = 'w-full h-[65vh] rounded-xl border border-gray-800 bg-white';
        container.insertBefore(frame, document.getElementById('pdf-error-actions'));
    }
    frame.src = fileUrl;
    frame.classList.remove('hidden');
}

// --- МЕНЕДЖЕР ПОСЛАЙДОВОГО ЧТЕНИЯ КУРСА И ПРОГРЕССА ---
const lessons = [
    {
        "title": "§ 1. Введение в электротехнику — 1.1. Основные понятия и определения",
        "file": "materials/1/1_1.pdf"
    },
    {
        "title": "§ 1. Введение в электротехнику — 1.2. Расчет электрических цепей и преобразования",
        "file": "materials/1/1_2.pdf"
    },
    {
        "title": "§ 1. Введение в электротехнику — 1.3. Электрические цепи постоянного тока",
        "file": "materials/1/1_3.pdf"
    },
    {
        "title": "§ 2. Синусоидальные и несинусоидальные токи — 2.1. Цепи синусоидального тока",
        "file": "materials/2/2_1.pdf"
    },
    {
        "title": "§ 2. Синусоидальные и несинусоидальные токи — 2.2. Комплексный вид синусоидальных величин",
        "file": "materials/2/2_2.pdf"
    },
    {
        "title": "§ 2. Синусоидальные и несинусоидальные токи — 2.3. Электрические однофазные цепи",
        "file": "materials/2/2_3.pdf"
    },
    {
        "title": "§ 2. Синусоидальные и несинусоидальные токи — 2.4. Трансформаторы и четырехполюсники",
        "file": "materials/2/2_4.pdf"
    },
    {
        "title": "§ 2. Синусоидальные и несинусоидальные токи — 2.5. Периодические несинусоидальные токи",
        "file": "materials/2/2_5.pdf"
    },
    {
        "title": "§ 2. Синусоидальные и несинусоидальные токи — 2.6. Электрические цепи",
        "file": "materials/2/2_6.pdf"
    },
    {
        "title": "§ 3. Переходные процессы — 3.1. Трехфазные цепи",
        "file": "materials/3/3_1.pdf"
    },
    {
        "title": "§ 3. Переходные процессы — 3.2. Переходные процессы в линейных цепях",
        "file": "materials/3/3_2.pdf"
    },
    {
        "title": "§ 3. Переходные процессы — 3.3. Методы анализа переходных процессов",
        "file": "materials/3/3_3.pdf"
    },
    {
        "title": "§ 4. Подробный разбор методов расчета переходных процессов — 4.1. Классический метод",
        "file": "materials/4/4_1.pdf"
    },
    {
        "title": "§ 4. Подробный разбор методов расчета переходных процессов — 4.2. Операторный метод",
        "file": "materials/4/4_2.pdf"
    },
    {
        "title": "§ 4. Подробный разбор методов расчета переходных процессов — 4.3. Смешанный метод",
        "file": "materials/4/4_3.pdf"
    },
    {
        "title": "§ 4. Подробный разбор методов расчета переходных процессов — 4.4. Спектральный метод",
        "file": "materials/4/4_4.pdf"
    },
    {
        "title": "§ 4. Подробный разбор методов расчета переходных процессов — 4.5. Метод интеграла Дюамеля",
        "file": "materials/4/4_5.pdf"
    },
    {
        "title": "§ 4. Подробный разбор методов расчета переходных процессов — 4.6. Метод переменного состояния",
        "file": "materials/4/4_6.pdf"
    },
    {
        "title": "§ 5. Электрические машины — 5.1. Принцип действия",
        "file": "materials/5/5_1.pdf"
    },
    {
        "title": "§ 5. Электрические машины — 5.2. Асинхронные машины",
        "file": "materials/5/5_2.pdf"
    },
    {
        "title": "§ 5. Электрические машины — 5.3. Синхронные машины",
        "file": "materials/5/5_3.pdf"
    },
    {
        "title": "§ 5. Электрические машины — 5.4. Машины постоянного тока",
        "file": "materials/5/5_4.pdf"
    },
    {
        "title": "§ 5. Электрические машины — 5.5. Классификация электрических машин",
        "file": "materials/5/5_5.pdf"
    },
    {
        "title": "§ 6. Поля в электрических цепях — 6.1. Виды полей",
        "file": "materials/6/6_1.pdf"
    },
    {
        "title": "§ 6. Поля в электрических цепях — 6.2. Магнетики",
        "file": "materials/6/6_2.pdf"
    },
    {
        "title": "§ 6. Поля в электрических цепях — 6.3. Магнитные цепи",
        "file": "materials/6/6_3.pdf"
    },
    {
        "title": "§ 6. Поля в электрических цепях — 6.4. Неразветленные магнитные цепи",
        "file": "materials/6/6_4.pdf"
    },
    {
        "title": "§ 6. Поля в электрических цепях — 6.5. Разветленные магнитные цепи",
        "file": "materials/6/6_5.pdf"
    },
    {
        "title": "§ 6. Поля в электрических цепях — 6.6. Цепи с феромагнитами",
        "file": "materials/6/6_6.pdf"
    },
    {
        "title": "§ 7. Электрические цепи с индуктивностью и нелинейность цепей — 7.2. Индуктивно связанные электрические цепи",
        "file": "materials/7/7_2.pdf"
    },
    {
        "title": "§ 7. Электрические цепи с индуктивностью и нелинейность цепей — 7.3. Измерение электрических величин",
        "file": "materials/7/7_3.pdf"
    },
    {
        "title": "§ 7. Электрические цепи с индуктивностью и нелинейность цепей — 7.4. Элементы систем управления и защиты электрических цепей",
        "file": "materials/7/7_4.pdf"
    },
    {
        "title": "§ 7. Электрические цепи с индуктивностью и нелинейность цепей — 7.5. Нелинейные электрические цепи",
        "file": "materials/7/7_5.pdf"
    },
    {
        "title": "§ 7. Электрические цепи с индуктивностью и нелинейность цепей — 7.6. Расчет нелинейных цепей",
        "file": "materials/7/7_6.pdf"
    },
    {
        "title": "§ 1. Введение в схемотехнику — 1.1. Полупроводники и их свойства",
        "file": "materials_shem/1/1_1.pdf"
    },
    {
        "title": "§ 1. Введение в схемотехнику — 1.2. Полупроводниковые диоды",
        "file": "materials_shem/1/1_2.pdf"
    },
    {
        "title": "§ 1. Введение в схемотехнику — 1.3. Виды диодов",
        "file": "materials_shem/1/1_3.pdf"
    },
    {
        "title": "§ 1. Введение в схемотехнику — 1.4. Рабочая точка диодов и их соединения",
        "file": "materials_shem/1/1_4.pdf"
    },
    {
        "title": "§ 2. Транзисторы и их виды — 2.1. Обозначение транзисторов",
        "file": "materials_shem/2/2_1.pdf"
    },
    {
        "title": "§ 2. Транзисторы и их виды — 2.2. Биполярные транзисторы",
        "file": "materials_shem/2/2_2.pdf"
    },
    {
        "title": "§ 2. Транзисторы и их виды — 2.3. Определение рабочей точки биполярного транзистора",
        "file": "materials_shem/2/2_3.pdf"
    },
    {
        "title": "§ 2. Транзисторы и их виды — 2.4. Транзистор как четырехполюсник",
        "file": "materials_shem/2/2_4.pdf"
    },
    {
        "title": "§ 2. Транзисторы и их виды — 2.5. Полевые транзисторы",
        "file": "materials_shem/2/2_5.pdf"
    },
    {
        "title": "§ 2. Транзисторы и их виды — 2.6. Определение рабочей точки полевого транзистора",
        "file": "materials_shem/2/2_6.pdf"
    },
    {
        "title": "§ 2. Транзисторы и их виды — 2.7. Тиристоры",
        "file": "materials_shem/2/2_7.pdf"
    },
    {
        "title": "§ 3. Микросхемы — 3.1. Интегральные микросхемы",
        "file": "materials_shem/3/3_1.pdf"
    },
    {
        "title": "§ 3. Микросхемы — 3.2. Типы логики",
        "file": "materials_shem/3/3_2.pdf"
    },
    {
        "title": "§ 3. Микросхемы — 3.3. Усилительные устройства",
        "file": "materials_shem/3/3_3.pdf"
    },
    {
        "title": "§ 3. Микросхемы — 3.4. Стабилизация рабочей точки",
        "file": "materials_shem/3/3_4.pdf"
    },
    {
        "title": "§ 3. Микросхемы — 3.5. Электронные усилители",
        "file": "materials_shem/3/3_5.pdf"
    },
    {
        "title": "§ 3. Микросхемы — 3.6. Многокаскадные электронные усилители",
        "file": "materials_shem/3/3_6.pdf"
    },
    {
        "title": "§ 3. Микросхемы — 3.7. Виды многокаскадные связи",
        "file": "materials_shem/3/3_7.pdf"
    },
    {
        "title": "§ 3. Микросхемы — 3.8. Режимы работы усилителей",
        "file": "materials_shem/3/3_8.pdf"
    },
    {
        "title": "§ 3. Микросхемы — 3.9. Операционные усилители",
        "file": "materials_shem/3/3_9.pdf"
    },
    {
        "title": "§ 3. Микросхемы — 3.10. Схемы операционных усилителей",
        "file": "materials_shem/3/3_10.pdf"
    },
    {
        "title": "§ 3. Микросхемы — 3.11. Интегратор на операционном усилителе",
        "file": "materials_shem/3/3_11.pdf"
    },
    {
        "title": "§ 3. Микросхемы — 3.12. Электрические фильтры",
        "file": "materials_shem/3/3_12.pdf"
    },
    {
        "title": "§ 4. Генераторы и распределенные цепи — 4.1. Электронные генераторы",
        "file": "materials_shem/4/4_1.pdf"
    },
    {
        "title": "§ 4. Генераторы и распределенные цепи — 4.2. Цепи с распределнными параметрами",
        "file": "materials_shem/4/4_2.pdf"
    },
    {
        "title": "§ 5. Модуляция и демодуляция сигналов — 5.1. Звуковые сигналы",
        "file": "materials_shem/5/5_1.pdf"
    },
    {
        "title": "§ 5. Модуляция и демодуляция сигналов — 5.2. Модуляция сигналов",
        "file": "materials_shem/5/5_2.pdf"
    },
    {
        "title": "§ 5. Модуляция и демодуляция сигналов — 5.3. Демодуляция сигналов",
        "file": "materials_shem/5/5_3.pdf"
    },
    {
        "title": "§ 6. Виды сигналов и преобразователи — 6.1. Классификация сигналов",
        "file": "materials_shem/6/6_1.pdf"
    },
    {
        "title": "§ 6. Виды сигналов и преобразователи — 6.2. Цифро-аналоговые преобразователи",
        "file": "materials_shem/6/6_2.pdf"
    },
    {
        "title": "§ 6. Виды сигналов и преобразователи — 6.3. Аналого-цифровые преобразователи",
        "file": "materials_shem/6/6_3.pdf"
    },
    {
        "title": "§ 7. Комбинационные цифровые устройства — 7.1. Цифровые устройства",
        "file": "materials_shem/7/7_1.pdf"
    },
    {
        "title": "§ 7. Комбинационные цифровые устройства — 7.2. Типы логик на транзисторах",
        "file": "materials_shem/7/7_2.pdf"
    },
    {
        "title": "§ 7. Комбинационные цифровые устройства — 7.3. Сумматоры",
        "file": "materials_shem/7/7_3.pdf"
    },
    {
        "title": "§ 7. Комбинационные цифровые устройства — 7.4. Шифраторы и дешифраторы",
        "file": "materials_shem/7/7_4.pdf"
    },
    {
        "title": "§ 7. Комбинационные цифровые устройства — 7.5. Преобразователи",
        "file": "materials_shem/7/7_5.pdf"
    },
    {
        "title": "§ 7. Комбинационные цифровые устройства — 7.6. Мультиплексоры и демультиплексторы",
        "file": "materials_shem/7/7_6.pdf"
    },
    {
        "title": "§ 7. Комбинационные цифровые устройства — 7.7. Коммутатор",
        "file": "materials_shem/7/7_7.pdf"
    },
    {
        "title": "§ 8. Последовательностные цифровые устройства — 8.1. Триггеры",
        "file": "materials_shem/8/8_1.pdf"
    },
    {
        "title": "§ 8. Последовательностные цифровые устройства — 8.2. Счетчики",
        "file": "materials_shem/8/8_2.pdf"
    },
    {
        "title": "§ 8. Последовательностные цифровые устройства — 8.3. Регистры",
        "file": "materials_shem/8/8_3.pdf"
    },
    {
        "title": "§ 8. Последовательностные цифровые устройства — 8.4. Запоминаюшие устройства",
        "file": "materials_shem/8/8_4.pdf"
    },
    {
        "title": "§ 8. Последовательностные цифровые устройства — 8.5. Флэш-память",
        "file": "materials_shem/8/8_5.pdf"
    },
    {
        "title": "§ 8. Последовательностные цифровые устройства — 8.6. Иерархия запоминающих устройств ЭВМ",
        "file": "materials_shem/8/8_6.pdf"
    }
];
const STUDENT_NAME = 'Курдюков Никита';
const STORAGE_KEY = 'circuitmaster_progress_v5';

// viewedPagesByLesson: { [lessonIndex]: { totalPages: number, pages: Set<number> } }
let viewedPagesByLesson = {};
let completedLessons = new Set();
let currentLessonIndex = 0;
let pdfDoc = null;
let currentPageNum = 1;
let memoryStorage = {};

function getStorage() {
    try {
        const testKey = '__cm_storage_probe__';
        window.localStorage.setItem(testKey, '1');
        window.localStorage.removeItem(testKey);
        return window.localStorage;
    } catch (err) {
        return null;
    }
}

function readRawStorage() {
    const ls = getStorage();
    if (ls) {
        try {
            return ls.getItem(STORAGE_KEY);
        } catch (err) {
            console.warn('Ошибка чтения localStorage:', err);
        }
    }
    return memoryStorage[STORAGE_KEY] || null;
}

function writeRawStorage(value) {
    const ls = getStorage();
    if (ls) {
        try {
            ls.setItem(STORAGE_KEY, value);
            return true;
        } catch (err) {
            console.warn('Ошибка записи в localStorage:', err);
        }
    }
    memoryStorage[STORAGE_KEY] = value;
    return false;
}

function clearRawStorage() {
    const ls = getStorage();
    if (ls) {
        try {
            ls.removeItem(STORAGE_KEY);
        } catch (err) {
            console.warn('Ошибка очистки localStorage:', err);
        }
    }
    delete memoryStorage[STORAGE_KEY];
}

function setStatusMessage(msg, isError = false) {
    const el = document.getElementById('progress-status-message');
    if (!el) return;
    el.textContent = msg || '';
    el.className = isError
        ? 'text-xs text-red-400 min-h-[16px]'
        : 'text-xs text-emerald-400 min-h-[16px]';
}

function rebuildCompletedFromViewedPages() {
    Object.entries(viewedPagesByLesson).forEach(([key, entry]) => {
        const idx = Number(key);
        const totalPages = entry && typeof entry.totalPages === 'number' ? entry.totalPages : 0;
        const pagesSet = entry && entry.pages instanceof Set ? entry.pages : new Set();

        if (totalPages > 0 && pagesSet.size >= totalPages) {
            completedLessons.add(idx);
        } else if (totalPages > 0 && pagesSet.size < totalPages) {
            completedLessons.delete(idx);
        }
    });
}

function loadProgress() {
    viewedPagesByLesson = {};
    completedLessons = new Set();

    const raw = readRawStorage();
    if (!raw) return;

    try {
        const parsed = JSON.parse(raw);

        if (Array.isArray(parsed.completed)) {
            parsed.completed.forEach(idx => {
                if (Number.isInteger(idx) && idx >= 0 && idx < lessons.length) {
                    completedLessons.add(idx);
                }
            });
        }

        if (parsed.viewedPages && typeof parsed.viewedPages === 'object') {
            Object.entries(parsed.viewedPages).forEach(([idxStr, entry]) => {
                const idx = Number(idxStr);
                if (!Number.isInteger(idx) || idx < 0 || idx >= lessons.length || !entry) return;

                const pagesArr = Array.isArray(entry.pages)
                    ? entry.pages.filter(p => Number.isInteger(p) && p >= 1)
                    : [];
                const totalPages = Number.isInteger(entry.totalPages) && entry.totalPages >= 1
                    ? entry.totalPages
                    : 0;

                viewedPagesByLesson[idx] = {
                    totalPages,
                    pages: new Set(pagesArr)
                };
            });
        }

        rebuildCompletedFromViewedPages();
    } catch (err) {
        console.warn('Ошибка разбора сохранённого прогресса:', err);
    }
}

function saveProgress() {
    const serializedViewedPages = {};
    Object.entries(viewedPagesByLesson).forEach(([idxStr, entry]) => {
        if (!entry) return;
        serializedViewedPages[idxStr] = {
            totalPages: entry.totalPages || 0,
            pages: Array.from(entry.pages || []).sort((a, b) => a - b)
        };
    });

    const payload = JSON.stringify({
        student: STUDENT_NAME,
        completed: Array.from(completedLessons).sort((a, b) => a - b),
        viewedPages: serializedViewedPages,
        updatedAt: new Date().toISOString()
    });

    writeRawStorage(payload);
}

function recordViewedPage(lessonIndex, pageNum, totalPages) {
    if (!Number.isInteger(lessonIndex) || lessonIndex < 0 || lessonIndex >= lessons.length) return;
    if (!Number.isInteger(pageNum) || pageNum < 1) return;

    if (!viewedPagesByLesson[lessonIndex]) {
        viewedPagesByLesson[lessonIndex] = {
            totalPages: totalPages || 0,
            pages: new Set()
        };
    }

    if (totalPages && totalPages > viewedPagesByLesson[lessonIndex].totalPages) {
        viewedPagesByLesson[lessonIndex].totalPages = totalPages;
    }

    viewedPagesByLesson[lessonIndex].pages.add(pageNum);

    const entry = viewedPagesByLesson[lessonIndex];
    if (entry.totalPages > 0 && entry.pages.size >= entry.totalPages) {
        completedLessons.add(lessonIndex);
    }

    saveProgress();
    renderProgressUI();
}

function renderProgressUI() {
    const total = lessons.length;
    const done = completedLessons.size;
    const percent = total > 0 ? Math.round((done / total) * 100) : 0;

    const sidebarSub = document.getElementById('sidebar-progress-sub');
    if (sidebarSub) {
        sidebarSub.textContent = `Пройдено: ${done} / ${total} (${percent}%)`;
    }

    const courseBadge = document.getElementById('course-progress-badge');
    if (courseBadge) {
        courseBadge.textContent = `Пройдено тем: ${done} из ${total} (${percent}%)`;
    }

    const profileText = document.getElementById('profile-progress-text');
    if (profileText) {
        profileText.textContent = `${done} / ${total} (${percent}%)`;
    }

    const profileBar = document.getElementById('profile-progress-bar');
    if (profileBar) {
        profileBar.style.width = `${percent}%`;
    }

    document.querySelectorAll('[data-lesson-badge]').forEach(badge => {
        const idx = Number(badge.getAttribute('data-lesson-badge'));
        const isDone = completedLessons.has(idx);
        const viewedEntry = viewedPagesByLesson[idx];
        const viewedCount = viewedEntry && viewedEntry.pages ? viewedEntry.pages.size : 0;
        const totalPages = viewedEntry && viewedEntry.totalPages ? viewedEntry.totalPages : 0;

        if (isDone) {
            badge.textContent = '✓ Пройдено';
            badge.className = 'text-[11px] px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-medium';
        } else if (viewedCount > 0 && totalPages > 0) {
            badge.textContent = `Страниц: ${viewedCount}/${totalPages}`;
            badge.className = 'text-[11px] px-2 py-0.5 rounded-md bg-amber-500/15 text-amber-300 border border-amber-500/30 font-medium';
        } else {
            badge.textContent = 'Не изучено';
            badge.className = 'text-[11px] px-2 py-0.5 rounded-md bg-gray-800 text-gray-400';
        }
    });

    const completionHint = document.getElementById('reader-completion-hint');
    if (completionHint) {
        const entry = viewedPagesByLesson[currentLessonIndex];
        const viewedCount = entry && entry.pages ? entry.pages.size : 0;
        const totalPages = (pdfDoc && pdfDoc.numPages) || (entry && entry.totalPages) || 0;

        if (completedLessons.has(currentLessonIndex)) {
            completionHint.textContent = totalPages > 0
                ? `✓ Пройдено (${viewedCount}/${totalPages} стр.)`
                : '✓ Пройдено';
            completionHint.className = 'px-3 py-2 bg-emerald-600/20 text-emerald-300 rounded-xl text-xs font-medium border border-emerald-500/30';
        } else if (totalPages > 0) {
            completionHint.textContent = `Просмотрено страниц: ${viewedCount} из ${totalPages}`;
            completionHint.className = 'px-3 py-2 bg-[#121420] text-amber-300 rounded-xl text-xs font-medium border border-gray-800';
        } else {
            completionHint.textContent = 'Просмотрите все страницы пункта для засчитывания';
            completionHint.className = 'px-3 py-2 bg-[#121420] text-gray-400 rounded-xl text-xs font-medium border border-gray-800';
        }
    }
}

function buildProgressExportObject() {
    const serializedViewedPages = {};
    Object.entries(viewedPagesByLesson).forEach(([idxStr, entry]) => {
        if (!entry) return;
        serializedViewedPages[idxStr] = {
            totalPages: entry.totalPages || 0,
            pages: Array.from(entry.pages || []).sort((a, b) => a - b)
        };
    });

    const sortedCompleted = Array.from(completedLessons).sort((a, b) => a - b);
    return {
        student: STUDENT_NAME,
        totalLessons: lessons.length,
        completedCount: sortedCompleted.length,
        completed: sortedCompleted,
        completedTitles: sortedCompleted.map(i => lessons[i]?.title || ''),
        viewedPages: serializedViewedPages,
        exportedAt: new Date().toISOString()
    };
}

function exportProgressJson() {
    try {
        const jsonStr = JSON.stringify(buildProgressExportObject(), null, 2);
        const blob = new Blob([jsonStr], { type: 'application/json;charset=utf-8' });
        const url = URL.createObjectURL(blob);

        const link = document.createElement('a');
        link.href = url;
        link.download = 'circuitmaster-progress.json';
        document.body.appendChild(link);
        link.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window }));
        document.body.removeChild(link);
        setTimeout(() => URL.revokeObjectURL(url), 1500);

        setStatusMessage('Файл circuitmaster-progress.json сформирован и отправлен на скачивание.');
    } catch (err) {
        console.error('Ошибка скачивания прогресса:', err);
        setStatusMessage('Не удалось скачать файл прогресса.', true);
    }
}

function applyImportedProgressData(data) {
    const importedCompleted = new Set();
    const list = Array.isArray(data.completed)
        ? data.completed
        : (Array.isArray(data.completedIndices) ? data.completedIndices : []);

    list.forEach(idx => {
        if (Number.isInteger(idx) && idx >= 0 && idx < lessons.length) {
            importedCompleted.add(idx);
        }
    });

    const importedViewed = {};
    if (data.viewedPages && typeof data.viewedPages === 'object') {
        Object.entries(data.viewedPages).forEach(([idxStr, entry]) => {
            const idx = Number(idxStr);
            if (!Number.isInteger(idx) || idx < 0 || idx >= lessons.length || !entry) return;
            const pagesArr = Array.isArray(entry.pages)
                ? entry.pages.filter(p => Number.isInteger(p) && p >= 1)
                : [];
            const totalPages = Number.isInteger(entry.totalPages) && entry.totalPages >= 1
                ? entry.totalPages
                : 0;
            importedViewed[idx] = {
                totalPages,
                pages: new Set(pagesArr)
            };
        });
    }

    completedLessons = importedCompleted;
    viewedPagesByLesson = importedViewed;
    rebuildCompletedFromViewedPages();
    saveProgress();
    renderProgressUI();
    setStatusMessage(`Загружен прогресс: ${completedLessons.size} из ${lessons.length} тем.`);
}

function importProgressFromFile(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
        try {
            const rawText = String(reader.result || '').replace(/^﻿/, '');
            const data = JSON.parse(rawText);
            applyImportedProgressData(data);
        } catch (err) {
            console.error('Ошибка импорта JSON:', err);
            setStatusMessage('Ошибка чтения JSON-файла. Проверьте формат.', true);
        }
    };
    reader.onerror = () => {
        setStatusMessage('Не удалось прочитать выбранный файл.', true);
    };
    reader.readAsText(file, 'utf-8');
}

function resetProgress() {
    completedLessons.clear();
    viewedPagesByLesson = {};
    clearRawStorage();
    saveProgress();
    renderProgressUI();
    setStatusMessage('Прогресс сброшен (0 / 78).');
}

document.addEventListener('DOMContentLoaded', () => {
    loadProgress();
    renderProgressUI();

    const screens = {
        welcome: document.getElementById('screen-welcome'),
        main: document.getElementById('screen-main'),
        course: document.getElementById('screen-course'),
        textbooks: document.getElementById('screen-textbooks'),
        tests: document.getElementById('screen-tests'),
        calculator: document.getElementById('screen-calculator'),
        charts: document.getElementById('screen-charts')
    };

    const screenTitles = {
        main: 'Главная',
        course: 'Курс',
        textbooks: 'Учебники',
        tests: 'Задачки и тесты',
        calculator: 'Калькулятор',
        charts: 'Графики и таблицы'
    };

    const mobileHeaderTitle = document.getElementById('mobile-header-title');

    function switchScreen(screenName) {
        Object.values(screens).forEach(s => s && s.classList.add('hidden'));
        if (screens[screenName]) {
            screens[screenName].classList.remove('hidden');
        }
        if (mobileHeaderTitle && screenTitles[screenName]) {
            mobileHeaderTitle.textContent = screenTitles[screenName];
        }
        closeDrawer();
    }

    const btnStart = document.getElementById('btn-start');
    if (btnStart) btnStart.addEventListener('click', () => switchScreen('main'));

    document.querySelectorAll('.nav-item').forEach(item => {
        item.addEventListener('click', (e) => {
            document.querySelectorAll('.nav-item').forEach(i => i.classList.remove('active'));
            e.currentTarget.classList.add('active');
            switchScreen(e.currentTarget.dataset.screen);
        });
    });

    const sidebar = document.getElementById('sidebar');
    const drawerOverlay = document.getElementById('drawer-overlay');
    const btnOpenDrawer = document.getElementById('btn-open-drawer');

    function openDrawer() {
        if (sidebar && drawerOverlay) {
            sidebar.classList.remove('-translate-x-full');
            drawerOverlay.classList.remove('hidden');
        }
    }
    function closeDrawer() {
        if (sidebar && drawerOverlay) {
            sidebar.classList.add('-translate-x-full');
            drawerOverlay.classList.add('hidden');
        }
    }

    if (btnOpenDrawer) btnOpenDrawer.addEventListener('click', openDrawer);
    if (drawerOverlay) drawerOverlay.addEventListener('click', closeDrawer);

    const profileModal = document.getElementById('profile-modal');
    const fileInput = document.getElementById('input-import-progress');

    function openProfile() {
        renderProgressUI();
        setStatusMessage('');
        if (profileModal) { profileModal.classList.remove('hidden'); profileModal.classList.add('flex'); }
    }
    function closeProfile() { if (profileModal) { profileModal.classList.add('hidden'); profileModal.classList.remove('flex'); } }

    document.getElementById('btn-profile-mobile')?.addEventListener('click', openProfile);
    document.getElementById('btn-profile-desktop')?.addEventListener('click', openProfile);
    document.getElementById('btn-close-profile')?.addEventListener('click', closeProfile);
    document.getElementById('btn-close-profile-bottom')?.addEventListener('click', closeProfile);
    document.getElementById('btn-export-progress')?.addEventListener('click', exportProgressJson);
    document.getElementById('btn-reset-progress')?.addEventListener('click', resetProgress);

    document.getElementById('btn-import-progress')?.addEventListener('click', () => {
        if (fileInput) {
            fileInput.value = '';
            fileInput.click();
        }
    });

    fileInput?.addEventListener('change', (e) => {
        const file = e.target.files && e.target.files[0];
        if (file) {
            importProgressFromFile(file);
        }
        e.target.value = '';
    });

    document.querySelectorAll('.accordion-header').forEach(header => {
        header.addEventListener('click', () => {
            header.classList.toggle('active');
        });
    });

    document.querySelectorAll('.nested-header').forEach(header => {
        header.addEventListener('click', (e) => {
            e.stopPropagation();
            header.classList.toggle('active');
        });
    });

    document.querySelector('.accordion-header')?.classList.add('active');
});

// --- КАЛЬКУЛЯТОР ---
let calcInput = '0';
const calcDisplay = document.getElementById('calc-display');

function updateCalcDisplay() { if (calcDisplay) calcDisplay.textContent = calcInput; }

function calcAppend(val) {
    if (calcInput === '0' && val !== '.' && val !== '**') {
        calcInput = val;
    } else {
        calcInput += val;
    }
    updateCalcDisplay();
}

function calcClear() { calcInput = '0'; updateCalcDisplay(); }

function calcBackspace() {
    calcInput = calcInput.slice(0, -1) || '0';
    updateCalcDisplay();
}

function calcSolve() {
    try {
        let expr = calcInput.replace(/%/g, '/100');
        let result = eval(expr);
        calcInput = String(Math.round(result * 1000000) / 1000000);
    } catch (e) {
        calcInput = 'Ошибка';
    }
    updateCalcDisplay();
}

function calcSquare() {
    try {
        let val = eval(calcInput.replace(/%/g, '/100'));
        calcInput = String(Math.pow(val, 2));
    } catch (e) { calcInput = 'Ошибка'; }
    updateCalcDisplay();
}

function calcSqrt() {
    try {
        let val = eval(calcInput.replace(/%/g, '/100'));
        calcInput = String(Math.sqrt(val));
    } catch (e) { calcInput = 'Ошибка'; }
    updateCalcDisplay();
}

function calcFunction(func) {
    try {
        let val = eval(calcInput.replace(/%/g, '/100'));
        let res = 0;
        switch (func) {
            case 'sin': res = Math.sin(val * Math.PI / 180); break;
            case 'cos': res = Math.cos(val * Math.PI / 180); break;
            case 'tan': res = Math.tan(val * Math.PI / 180); break;
            case 'exp': res = Math.exp(val); break;
            case 'ln': res = Math.log(val); break;
            case 'abs': res = Math.abs(val); break;
        }
        calcInput = String(Math.round(res * 1000000) / 1000000);
    } catch (e) {
        calcInput = 'Ошибка';
    }
    updateCalcDisplay();
}

function calculateOhm() {
    const uInput = document.getElementById('ohm-u');
    const rInput = document.getElementById('ohm-r');
    const iInput = document.getElementById('ohm-i');
    const resultText = document.getElementById('ohm-result');

    let u = parseFloat(uInput.value);
    let r = parseFloat(rInput.value);
    let i = parseFloat(iInput.value);

    if (!isNaN(u) && !isNaN(r)) {
        let resI = u / r;
        iInput.value = resI.toFixed(3);
        resultText.textContent = `Рассчитано: Сила тока I = ${resI.toFixed(3)} А`;
    } else if (!isNaN(i) && !isNaN(r)) {
        let resU = i * r;
        uInput.value = resU.toFixed(3);
        resultText.textContent = `Рассчитано: Напряжение U = ${resU.toFixed(3)} В`;
    } else if (!isNaN(u) && !isNaN(i)) {
        let resR = u / i;
        rInput.value = resR.toFixed(3);
        resultText.textContent = `Рассчитано: Сопротивление R = ${resR.toFixed(3)} Ом`;
    } else {
        resultText.textContent = 'Заполните хотя бы 2 поля из 3!';
    }
}

function calcResistors(type) {
    const r1 = parseFloat(document.getElementById('res-r1').value);
    const r2 = parseFloat(document.getElementById('res-r2').value);
    const resResult = document.getElementById('res-result');

    if (isNaN(r1) || isNaN(r2)) {
        resResult.textContent = 'Введите значения R1 и R2';
        return;
    }

    if (type === 'series') {
        let req = r1 + r2;
        resResult.textContent = `${req.toFixed(2)} Ом (Последовательно)`;
    } else if (type === 'parallel') {
        if (r1 + r2 === 0) {
            resResult.textContent = 'Деление на ноль';
            return;
        }
        let req = (r1 * r2) / (r1 + r2);
        resResult.textContent = `${req.toFixed(2)} Ом (Параллельно)`;
    }
}

function openReader(index) {
    currentLessonIndex = index;
    document.getElementById('course-menu-container').classList.add('hidden');
    document.getElementById('course-reader-view').classList.remove('hidden');
    updateReaderContent();
}

function closeReader() {
    document.getElementById('course-reader-view').classList.add('hidden');
    document.getElementById('course-menu-container').classList.remove('hidden');
}

async function updateReaderContent() {
    const lesson = lessons[currentLessonIndex];
    document.getElementById('reader-title').textContent = lesson.title;
    renderProgressUI();

    const nextBtn = document.getElementById('next-btn');
    if (nextBtn) {
        if (currentLessonIndex === lessons.length - 1) {
            nextBtn.textContent = 'Курс 📚';
            nextBtn.onclick = closeReader;
            nextBtn.className = 'px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-medium transition-colors shadow-lg shadow-emerald-600/20';
        } else {
            nextBtn.textContent = 'След. тема →';
            nextBtn.onclick = nextLesson;
            nextBtn.className = 'px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-medium transition-colors shadow-lg shadow-indigo-600/20';
        }
    }

    const statusEl = document.getElementById('slide-status');
    const canvas = document.getElementById('pdf-slide-canvas');
    const errorActions = document.getElementById('pdf-error-actions');
    const directLink = document.getElementById('pdf-direct-link');

    if (directLink) {
        directLink.href = lesson.file;
    }
    if (errorActions) {
        errorActions.classList.add('hidden');
        errorActions.classList.remove('flex');
    }

    statusEl.textContent = 'Загрузка слайда...';
    statusEl.classList.remove('hidden');
    canvas.classList.add('hidden');
    pdfDoc = null;

    try {
        // Сначала проверяем доступность файла по HTTP, чтобы отличать 404/путь от ошибок PDF.js
        const resp = await fetch(lesson.file, { cache: 'no-store' });
        if (!resp.ok) {
            throw new Error(`HTTP ${resp.status} (${resp.statusText || 'Файл не найден'})`);
        }
        const pdfBytes = await resp.arrayBuffer();
        if (!pdfBytes || pdfBytes.byteLength === 0) {
            throw new Error('Файл пустой (0 байт)');
        }

        const lib = await ensurePdfJs();
        if (!lib) {
            showNativePdfFallback(lesson.file);
            return;
        }
        const nativeFrame = document.getElementById('pdf-native-frame');
        if (nativeFrame) nativeFrame.classList.add('hidden');
        pdfDoc = await lib.getDocument({ data: pdfBytes }).promise;
        currentPageNum = 1;
        await renderSlide(currentPageNum);
    } catch (err) {
        console.error('Ошибка загрузки PDF:', err);
        const detail = err && err.message ? err.message : String(err);
        statusEl.textContent = `Не удалось загрузить файл: ${lesson.file} — ${detail}`;
        if (errorActions) {
            errorActions.classList.remove('hidden');
            errorActions.classList.add('flex');
        }
        document.getElementById('slide-counter').textContent = 'Слайд 0 из 0 (просмотрено 0/0)';
        document.getElementById('btn-prev-slide').disabled = true;
        document.getElementById('btn-next-slide').disabled = true;
    }
}

async function renderSlide(num) {
    if (!pdfDoc) return;
    const page = await pdfDoc.getPage(num);
    const scale = window.innerWidth < 768 ? 1.4 : 1.7;
    const viewport = page.getViewport({ scale });

    const canvas = document.getElementById('pdf-slide-canvas');
    const ctx = canvas.getContext('2d');
    canvas.height = viewport.height;
    canvas.width = viewport.width;

    await page.render({ canvasContext: ctx, viewport }).promise;

    document.getElementById('slide-status').classList.add('hidden');
    canvas.classList.remove('hidden');

    recordViewedPage(currentLessonIndex, num, pdfDoc.numPages);

    const entry = viewedPagesByLesson[currentLessonIndex];
    const viewedCount = entry && entry.pages ? entry.pages.size : 0;

    document.getElementById('slide-counter').textContent =
        `Слайд ${num} из ${pdfDoc.numPages} (просмотрено ${viewedCount}/${pdfDoc.numPages})`;
    document.getElementById('btn-prev-slide').disabled = num <= 1;
    document.getElementById('btn-next-slide').disabled = num >= pdfDoc.numPages;
}

function prevSlide() {
    if (pdfDoc && currentPageNum > 1) {
        currentPageNum--;
        renderSlide(currentPageNum);
    }
}

function nextSlide() {
    if (pdfDoc && currentPageNum < pdfDoc.numPages) {
        currentPageNum++;
        renderSlide(currentPageNum);
    }
}

function nextLesson() {
    if (currentLessonIndex < lessons.length - 1) {
        currentLessonIndex++;
        updateReaderContent();
    } else {
        closeReader();
    }
}

function prevLesson() {
    if (currentLessonIndex > 0) {
        currentLessonIndex--;
        updateReaderContent();
    }
}
