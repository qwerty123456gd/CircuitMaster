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

function withTimeout(promise, ms, label = 'Операция') {
    let timerId;
    const timeoutPromise = new Promise((_, reject) => {
        timerId = setTimeout(() => {
            reject(new Error(`Таймаут (${Math.round(ms / 1000)} с): ${label}`));
        }, ms);
    });
    return Promise.race([promise, timeoutPromise]).finally(() => clearTimeout(timerId));
}

function loadExternalScript(src, timeoutMs = 6000) {
    return withTimeout(new Promise((resolve, reject) => {
        if (window.pdfjsLib) return resolve(true);
        const existing = document.querySelector(`script[src="${src}"]`);
        if (existing) {
            if (window.pdfjsLib) return resolve(true);
            const onLoad = () => resolve(Boolean(window.pdfjsLib));
            const onError = () => reject(new Error('CDN error: ' + src));
            existing.addEventListener('load', onLoad, { once: true });
            existing.addEventListener('error', onError, { once: true });
            // Если скрипт уже завершил загрузку до навешивания слушателей
            setTimeout(() => {
                if (window.pdfjsLib) resolve(true);
            }, 50);
            return;
        }
        const script = document.createElement('script');
        script.src = src;
        script.async = true;
        script.onload = () => resolve(Boolean(window.pdfjsLib));
        script.onerror = () => reject(new Error('CDN error: ' + src));
        document.head.appendChild(script);
    }), timeoutMs, 'загрузка скрипта ' + src);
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
            await loadExternalScript(entry.lib, 5000);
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
        statusEl.textContent = 'PDF.js недоступен или завис — открыт встроенный просмотрщик PDF';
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

function openReader(index) {
    currentLessonIndex = index;
    document.getElementById('course-menu-container').classList.add('hidden');
    document.getElementById('course-reader-view').classList.remove('hidden');
    updateReaderContent();
}

function closeReader() {
    readerRenderGeneration++;
    document.getElementById('course-reader-view').classList.add('hidden');
    document.getElementById('course-menu-container').classList.remove('hidden');
}

let readerRenderGeneration = 0;

async function updateReaderContent() {
    const gen = ++readerRenderGeneration;
    const lesson = lessons[currentLessonIndex];
    if (!lesson) return;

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
    statusEl.className = 'text-xs text-indigo-400 py-2 text-center';
    statusEl.classList.remove('hidden');
    canvas.classList.add('hidden');
    pdfDoc = null;

    const controller = new AbortController();
    const fetchTimer = setTimeout(() => controller.abort(), 10000);

    try {
        const resp = await fetch(lesson.file, { cache: 'no-store', signal: controller.signal });
        clearTimeout(fetchTimer);
        if (gen !== readerRenderGeneration) return;

        if (!resp.ok) {
            throw new Error(`HTTP ${resp.status} (${resp.statusText || 'Файл не найден'})`);
        }
        const pdfBytes = await withTimeout(resp.arrayBuffer(), 10000, 'чтение PDF-файла');
        if (gen !== readerRenderGeneration) return;

        if (!pdfBytes || pdfBytes.byteLength === 0) {
            throw new Error('Файл пустой (0 байт)');
        }

        const lib = await ensurePdfJs();
        if (gen !== readerRenderGeneration) return;

        if (!lib) {
            showNativePdfFallback(lesson.file);
            return;
        }

        const nativeFrame = document.getElementById('pdf-native-frame');
        if (nativeFrame) nativeFrame.classList.add('hidden');

        let loadedDoc = null;
        try {
            loadedDoc = await withTimeout(
                lib.getDocument({ data: pdfBytes }).promise,
                10000,
                'парсинг PDF через worker'
            );
        } catch (workerErr) {
            // Запасной вариант без web worker, если worker завис или заблокирован
            loadedDoc = await withTimeout(
                lib.getDocument({ data: pdfBytes, disableWorker: true }).promise,
                12000,
                'парсинг PDF без worker'
            );
        }

        if (gen !== readerRenderGeneration) return;

        pdfDoc = loadedDoc;
        currentPageNum = 1;
        await renderSlide(currentPageNum, gen);
    } catch (err) {
        clearTimeout(fetchTimer);
        if (gen !== readerRenderGeneration) return;
        console.error('Ошибка загрузки PDF:', err);
        const detail = err && err.name === 'AbortError'
            ? 'Превышено время ожидания ответа сервера (10 с)'
            : (err && err.message ? err.message : String(err));
        statusEl.textContent = `Не удалось загрузить файл: ${lesson.file} — ${detail}`;
        statusEl.className = 'text-xs text-rose-400 py-2 text-center';
        statusEl.classList.remove('hidden');
        if (errorActions) {
            errorActions.classList.remove('hidden');
            errorActions.classList.add('flex');
        }
        document.getElementById('slide-counter').textContent = 'Слайд 0 из 0 (просмотрено 0/0)';
        document.getElementById('btn-prev-slide').disabled = true;
        document.getElementById('btn-next-slide').disabled = true;
    }
}

async function renderSlide(num, expectedGen = readerRenderGeneration) {
    if (!pdfDoc || expectedGen !== readerRenderGeneration) return;
    const statusEl = document.getElementById('slide-status');
    const canvas = document.getElementById('pdf-slide-canvas');

    try {
        const page = await withTimeout(pdfDoc.getPage(num), 8000, `получение слайда №${num}`);
        if (expectedGen !== readerRenderGeneration) return;

        const scale = window.innerWidth < 768 ? 1.4 : 1.7;
        const viewport = page.getViewport({ scale });

        const ctx = canvas.getContext('2d');
        canvas.height = viewport.height;
        canvas.width = viewport.width;

        await withTimeout(page.render({ canvasContext: ctx, viewport }).promise, 10000, `отрисовка слайда №${num}`);
        if (expectedGen !== readerRenderGeneration) return;

        if (statusEl) statusEl.classList.add('hidden');
        canvas.classList.remove('hidden');

        recordViewedPage(currentLessonIndex, num, pdfDoc.numPages);

        const entry = viewedPagesByLesson[currentLessonIndex];
        const viewedCount = entry && entry.pages ? entry.pages.size : 0;

        document.getElementById('slide-counter').textContent =
            `Слайд ${num} из ${pdfDoc.numPages} (просмотрено ${viewedCount}/${pdfDoc.numPages})`;
        document.getElementById('btn-prev-slide').disabled = num <= 1;
        document.getElementById('btn-next-slide').disabled = num >= pdfDoc.numPages;
    } catch (err) {
        if (expectedGen !== readerRenderGeneration) return;
        console.error('Ошибка рендера слайда:', err);
        if (statusEl) {
            statusEl.textContent = `Ошибка отрисовки слайда №${num}: ${err && err.message ? err.message : err}`;
            statusEl.className = 'text-xs text-rose-400 py-2 text-center';
            statusEl.classList.remove('hidden');
        }
        const errorActions = document.getElementById('pdf-error-actions');
        if (errorActions) {
            errorActions.classList.remove('hidden');
            errorActions.classList.add('flex');
        }
    }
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


// ==========================================
// КАЛЬКУЛЯТОРЫ ВЕРСИИ 3 (АВТОПОДБОР ПУСТЫХ ПОЛЕЙ)
// ==========================================

function fmtNum(val, decimals = 4) {
    if (!isFinite(val)) return 'NaN';
    const rounded = Math.round(val * Math.pow(10, decimals)) / Math.pow(10, decimals);
    return String(rounded);
}

function setInputNum(el, val, decimals = 4) {
    if (!el || !isFinite(val)) return;
    el.value = fmtNum(val, decimals);
}

function readNum(id) {
    const el = document.getElementById(id);
    if (!el || el.value.trim() === '') return NaN;
    return parseFloat(el.value);
}

// 1.2 Соединение двух резисторов (поддержка автозаполнения пустого поля)
function calcResistors(type) {
    const r1El = document.getElementById('res-r1');
    const r2El = document.getElementById('res-r2');
    const reqEl = document.getElementById('res-req-input');
    const resResult = document.getElementById('res-result');

    let r1 = parseFloat(r1El.value);
    let r2 = parseFloat(r2El.value);
    let req = reqEl && reqEl.value.trim() !== '' ? parseFloat(reqEl.value) : NaN;

    const missingR1 = isNaN(r1);
    const missingR2 = isNaN(r2);
    const missingReq = isNaN(req);

    if (type === 'series') {
        if (missingReq && !missingR1 && !missingR2) {
            req = r1 + r2;
            setInputNum(reqEl, req, 3);
            resResult.textContent = `${fmtNum(req, 3)} Ом (Последовательно: R1 + R2)`;
        } else if (missingR1 && !missingReq && !missingR2) {
            r1 = req - r2;
            setInputNum(r1El, r1, 3);
            resResult.textContent = `R1 = ${fmtNum(r1, 3)} Ом (при R_экв = ${fmtNum(req, 3)} Ом, R2 = ${fmtNum(r2, 3)} Ом)`;
        } else if (missingR2 && !missingReq && !missingR1) {
            r2 = req - r1;
            setInputNum(r2El, r2, 3);
            resResult.textContent = `R2 = ${fmtNum(r2, 3)} Ом (при R_экв = ${fmtNum(req, 3)} Ом, R1 = ${fmtNum(r1, 3)} Ом)`;
        } else {
            resResult.textContent = 'Заполните любые 2 поля (R1, R2 или R_экв)';
        }
    } else if (type === 'parallel') {
        if (missingReq && !missingR1 && !missingR2) {
            if (r1 + r2 === 0) {
                resResult.textContent = 'Деление на ноль: R1 + R2 = 0';
                return;
            }
            req = (r1 * r2) / (r1 + r2);
            setInputNum(reqEl, req, 3);
            resResult.textContent = `${fmtNum(req, 3)} Ом (Параллельно: R1·R2 / (R1+R2))`;
        } else if (missingR1 && !missingReq && !missingR2) {
            const denom = r2 - req;
            if (denom === 0) {
                resResult.textContent = 'Невозможно вычислить R1 (R2 = R_экв)';
                return;
            }
            r1 = (req * r2) / denom;
            setInputNum(r1El, r1, 3);
            resResult.textContent = `R1 = ${fmtNum(r1, 3)} Ом (параллельно с R2 = ${fmtNum(r2, 3)} Ом)`;
        } else if (missingR2 && !missingReq && !missingR1) {
            const denom = r1 - req;
            if (denom === 0) {
                resResult.textContent = 'Невозможно вычислить R2 (R1 = R_экв)';
                return;
            }
            r2 = (req * r1) / denom;
            setInputNum(r2El, r2, 3);
            resResult.textContent = `R2 = ${fmtNum(r2, 3)} Ом (параллельно с R1 = ${fmtNum(r1, 3)} Ом)`;
        } else {
            resResult.textContent = 'Заполните любые 2 поля (R1, R2 или R_экв)';
        }
    }
}

// 2. Закон Джоуля — Ленца (Q = P*t, P = U*I = I^2*R = U^2/R)
function clearJouleLenz() {
    ['jl-q', 'jl-p', 'jl-t', 'jl-u', 'jl-i', 'jl-r'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.value = '';
    });
    const res = document.getElementById('jl-result');
    if (res) res.textContent = '';
}

function calculateJouleLenz() {
    const qEl = document.getElementById('jl-q');
    const pEl = document.getElementById('jl-p');
    const tEl = document.getElementById('jl-t');
    const uEl = document.getElementById('jl-u');
    const iEl = document.getElementById('jl-i');
    const rEl = document.getElementById('jl-r');
    const out = document.getElementById('jl-result');

    let q = readNum('jl-q');
    let p = readNum('jl-p');
    let t = readNum('jl-t');
    let u = readNum('jl-u');
    let i = readNum('jl-i');
    let r = readNum('jl-r');

    // Сначала доводим P из (U, I), (I, R) или (U, R)
    if (isNaN(p)) {
        if (!isNaN(u) && !isNaN(i)) p = u * i;
        else if (!isNaN(i) && !isNaN(r)) p = i * i * r;
        else if (!isNaN(u) && !isNaN(r) && r !== 0) p = (u * u) / r;
    }

    // Связка Q, P, t
    if (isNaN(q) && !isNaN(p) && !isNaN(t)) q = p * t;
    else if (isNaN(p) && !isNaN(q) && !isNaN(t) && t !== 0) p = q / t;
    else if (isNaN(t) && !isNaN(q) && !isNaN(p) && p !== 0) t = q / p;

    // Если теперь известно P, досчитываем U, I или R, если одно из них пустое
    if (!isNaN(p)) {
        if (isNaN(u) && !isNaN(i) && i !== 0) u = p / i;
        else if (isNaN(u) && !isNaN(r) && r >= 0) u = Math.sqrt(p * r);

        if (isNaN(i) && !isNaN(u) && u !== 0) i = p / u;
        else if (isNaN(i) && !isNaN(r) && r > 0) i = Math.sqrt(p / r);

        if (isNaN(r) && !isNaN(i) && i !== 0) r = p / (i * i);
        else if (isNaN(r) && !isNaN(u) && p !== 0) r = (u * u) / p;
    }

    // Если известно U и I, но R пустое
    if (isNaN(r) && !isNaN(u) && !isNaN(i) && i !== 0) r = u / i;
    if (isNaN(u) && !isNaN(i) && !isNaN(r)) u = i * r;
    if (isNaN(i) && !isNaN(u) && !isNaN(r) && r !== 0) i = u / r;

    if (!isNaN(q)) setInputNum(qEl, q, 3);
    if (!isNaN(p)) setInputNum(pEl, p, 3);
    if (!isNaN(t)) setInputNum(tEl, t, 3);
    if (!isNaN(u)) setInputNum(uEl, u, 3);
    if (!isNaN(i)) setInputNum(iEl, i, 3);
    if (!isNaN(r)) setInputNum(rEl, r, 3);

    const anyComputed = [q, p, t, u, i, r].some(v => !isNaN(v));
    if (!anyComputed) {
        out.textContent = 'Введите данные (например P и t для Q, либо U и R для P)';
        return;
    }

    const parts = [];
    if (!isNaN(q)) parts.push(`Q = ${fmtNum(q, 3)} Дж`);
    if (!isNaN(p)) parts.push(`P = ${fmtNum(p, 3)} Вт`);
    if (!isNaN(t)) parts.push(`t = ${fmtNum(t, 3)} с`);
    if (!isNaN(u)) parts.push(`U = ${fmtNum(u, 3)} В`);
    if (!isNaN(i)) parts.push(`I = ${fmtNum(i, 3)} А`);
    if (!isNaN(r)) parts.push(`R = ${fmtNum(r, 3)} Ом`);
    out.textContent = parts.join(' • ');
}

// 4. Тест из § 2.1: Синусоидальные токи и напряжения
function calculateSinusoidal() {
    const ampEl = document.getElementById('sin-amp');
    const rmsEl = document.getElementById('sin-rms');
    const psiUEl = document.getElementById('sin-psiu');
    const psiIEl = document.getElementById('sin-psii');
    const phiEl = document.getElementById('sin-phi');
    const fEl = document.getElementById('sin-f');
    const tMsEl = document.getElementById('sin-t-ms');
    const instEl = document.getElementById('sin-inst');
    const out = document.getElementById('sin-result');

    let amp = readNum('sin-amp');
    let rms = readNum('sin-rms');
    let psiU = readNum('sin-psiu');
    let psiI = readNum('sin-psii');
    let phi = readNum('sin-phi');
    const f = readNum('sin-f');
    const tMs = readNum('sin-t-ms');

    const sqrt2 = Math.SQRT2;
    if (isNaN(amp) && !isNaN(rms)) {
        amp = rms * sqrt2;
        setInputNum(ampEl, amp, 3);
    } else if (isNaN(rms) && !isNaN(amp)) {
        rms = amp / sqrt2;
        setInputNum(rmsEl, rms, 3);
    }

    // φ = ψ_u - ψ_i (в градусах)
    if (isNaN(phi) && !isNaN(psiU) && !isNaN(psiI)) {
        phi = psiU - psiI;
        setInputNum(phiEl, phi, 2);
    } else if (isNaN(psiU) && !isNaN(phi) && !isNaN(psiI)) {
        psiU = phi + psiI;
        setInputNum(psiUEl, psiU, 2);
    } else if (isNaN(psiI) && !isNaN(psiU) && !isNaN(phi)) {
        psiI = psiU - phi;
        setInputNum(psiIEl, psiI, 2);
    }

    const messages = [];
    if (!isNaN(amp) && !isNaN(rms)) {
        messages.push(`A_m = ${fmtNum(amp, 3)}, Действ. = ${fmtNum(rms, 3)}`);
    }
    if (!isNaN(phi)) {
        const mode = phi > 0 ? 'ток отстаёт от напряжения' : (phi < 0 ? 'ток опережает напряжение' : 'совпадают по фазе');
        messages.push(`φ = ${fmtNum(phi, 2)}° (${mode})`);
    }

    if (!isNaN(amp) && !isNaN(f) && !isNaN(tMs)) {
        const tSec = tMs / 1000;
        const omega = 2 * Math.PI * f;
        const psiURad = ((isNaN(psiU) ? 0 : psiU) * Math.PI) / 180;
        const uInst = amp * Math.sin(omega * tSec + psiURad);
        setInputNum(instEl, uInst, 3);
        messages.push(`ω = ${fmtNum(omega, 2)} рад/с, u(t) = ${fmtNum(uInst, 3)}`);
    }

    out.textContent = messages.length > 0
        ? messages.join(' • ')
        : 'Введите амплитуду или действующее значение, либо фазы ψ_u и ψ_i';
}

// 5.1 Реактивные величины: индуктивный элемент (f, L [мГн], X_L [Ом], B_L [мСм])
function calculateInductive() {
    const fEl = document.getElementById('xl-f');
    const lMhEl = document.getElementById('xl-l-mh');
    const xlEl = document.getElementById('xl-val');
    const blMsEl = document.getElementById('bl-val-ms');
    const out = document.getElementById('xl-result');

    let f = readNum('xl-f');
    let lMh = readNum('xl-l-mh');
    let xl = readNum('xl-val');
    let blMs = readNum('bl-val-ms');

    let l = !isNaN(lMh) ? lMh / 1000 : NaN;
    let bl = !isNaN(blMs) ? blMs / 1000 : NaN;

    if (isNaN(xl) && !isNaN(bl) && bl !== 0) xl = 1 / bl;
    if (isNaN(bl) && !isNaN(xl) && xl !== 0) bl = 1 / xl;

    if (isNaN(xl) && !isNaN(f) && !isNaN(l)) {
        xl = 2 * Math.PI * f * l;
        bl = xl !== 0 ? 1 / xl : NaN;
    } else if (isNaN(l) && !isNaN(f) && !isNaN(xl) && f !== 0) {
        l = xl / (2 * Math.PI * f);
        if (isNaN(bl) && xl !== 0) bl = 1 / xl;
    } else if (isNaN(f) && !isNaN(l) && !isNaN(xl) && l !== 0) {
        f = xl / (2 * Math.PI * l);
        if (isNaN(bl) && xl !== 0) bl = 1 / xl;
    }

    if (!isNaN(f)) setInputNum(fEl, f, 3);
    if (!isNaN(l)) setInputNum(lMhEl, l * 1000, 3);
    if (!isNaN(xl)) setInputNum(xlEl, xl, 3);
    if (!isNaN(bl)) setInputNum(blMsEl, bl * 1000, 4);

    if (isNaN(xl) && isNaN(bl)) {
        out.textContent = 'Заполните любые 2 величины из f, L, X_L, B_L';
        return;
    }
    const omegaStr = !isNaN(f) ? `ω = ${fmtNum(2 * Math.PI * f, 2)} рад/с` : '';
    out.textContent = `X_L = ${fmtNum(xl, 3)} Ом • B_L = ${fmtNum(bl * 1000, 4)} мСм (${fmtNum(bl, 5)} См) ${omegaStr ? '• ' + omegaStr : ''}`;
}

// 5.2 Реактивные величины: ёмкостный элемент (f, C [мкФ], X_C [Ом], B_C [мСм])
function calculateCapacitive() {
    const fEl = document.getElementById('xc-f');
    const cUfEl = document.getElementById('xc-c-uf');
    const xcEl = document.getElementById('xc-val');
    const bcMsEl = document.getElementById('bc-val-ms');
    const out = document.getElementById('xc-result');

    let f = readNum('xc-f');
    let cUf = readNum('xc-c-uf');
    let xc = readNum('xc-val');
    let bcMs = readNum('bc-val-ms');

    let c = !isNaN(cUf) ? cUf * 1e-6 : NaN;
    let bc = !isNaN(bcMs) ? bcMs / 1000 : NaN;

    if (isNaN(xc) && !isNaN(bc) && bc !== 0) xc = 1 / bc;
    if (isNaN(bc) && !isNaN(xc) && xc !== 0) bc = 1 / xc;

    if (isNaN(xc) && !isNaN(f) && !isNaN(c) && f !== 0 && c !== 0) {
        xc = 1 / (2 * Math.PI * f * c);
        bc = 1 / xc;
    } else if (isNaN(c) && !isNaN(f) && !isNaN(xc) && f !== 0 && xc !== 0) {
        c = 1 / (2 * Math.PI * f * xc);
        if (isNaN(bc)) bc = 1 / xc;
    } else if (isNaN(f) && !isNaN(c) && !isNaN(xc) && c !== 0 && xc !== 0) {
        f = 1 / (2 * Math.PI * c * xc);
        if (isNaN(bc)) bc = 1 / xc;
    }

    if (!isNaN(f)) setInputNum(fEl, f, 3);
    if (!isNaN(c)) setInputNum(cUfEl, c * 1e6, 4);
    if (!isNaN(xc)) setInputNum(xcEl, xc, 3);
    if (!isNaN(bc)) setInputNum(bcMsEl, bc * 1000, 4);

    if (isNaN(xc) && isNaN(bc)) {
        out.textContent = 'Заполните любые 2 величины из f, C, X_C, B_C';
        return;
    }
    const omegaStr = !isNaN(f) ? `ω = ${fmtNum(2 * Math.PI * f, 2)} рад/с` : '';
    out.textContent = `X_C = ${fmtNum(xc, 3)} Ом • B_C = ${fmtNum(bc * 1000, 4)} мСм (${fmtNum(bc, 5)} См) ${omegaStr ? '• ' + omegaStr : ''}`;
}

// 6. Пассивные элементы: комплексное сопротивление Z = R + jX и проводимость Y = G - jB
function calculatePassiveElements() {
    const rEl = document.getElementById('pe-r');
    const xEl = document.getElementById('pe-x');
    const zEl = document.getElementById('pe-z');
    const gEl = document.getElementById('pe-g');
    const bEl = document.getElementById('pe-b');
    const phiEl = document.getElementById('pe-phi');
    const out = document.getElementById('pe-result');

    let r = readNum('pe-r');
    let x = readNum('pe-x');
    let z = readNum('pe-z');
    let g = readNum('pe-g');
    let b = readNum('pe-b');
    let phiDeg = readNum('pe-phi');

    // Вариант A: заданы (|Z| и φ) при пустых R и X
    if (isNaN(r) && isNaN(x) && !isNaN(z) && !isNaN(phiDeg)) {
        const phiRad = (phiDeg * Math.PI) / 180;
        r = z * Math.cos(phiRad);
        x = z * Math.sin(phiRad);
    }

    // Вариант B: заданы (R и |Z|) при пустом X
    if (isNaN(x) && !isNaN(r) && !isNaN(z) && z * z >= r * r) {
        const magX = Math.sqrt(z * z - r * r);
        x = !isNaN(phiDeg) && phiDeg < 0 ? -magX : magX;
    }

    // Вариант C: заданы (X и |Z|) при пустом R
    if (isNaN(r) && !isNaN(x) && !isNaN(z) && z * z >= x * x) {
        r = Math.sqrt(z * z - x * x);
    }

    // Вариант D: заданы (R и φ) при пустых X и |Z|
    if (isNaN(x) && !isNaN(r) && !isNaN(phiDeg)) {
        const phiRad = (phiDeg * Math.PI) / 180;
        x = r * Math.tan(phiRad);
    }

    // Вариант E: заданы G и B (комплексная проводимость Y = G - jB = 1 / Z)
    if (isNaN(r) && isNaN(x) && !isNaN(g) && !isNaN(b)) {
        const denom = g * g + b * b;
        if (denom > 0) {
            r = g / denom;
            x = b / denom;
        }
    }

    // Если теперь есть R и X, считаем |Z|, φ, G, B
    if (!isNaN(r) && !isNaN(x)) {
        z = Math.hypot(r, x);
        phiDeg = (Math.atan2(x, r) * 180) / Math.PI;
        const denom = r * r + x * x;
        if (denom > 0) {
            g = r / denom;
            b = x / denom; // Y = G - jB, где B = X / (R^2 + X^2)
        }
    } else if (!isNaN(g) && !isNaN(b)) {
        const yMod = Math.hypot(g, b);
        z = yMod > 0 ? 1 / yMod : NaN;
        phiDeg = (-Math.atan2(b, g) * 180) / Math.PI;
    }

    if (!isNaN(r)) setInputNum(rEl, r, 4);
    if (!isNaN(x)) setInputNum(xEl, x, 4);
    if (!isNaN(z)) setInputNum(zEl, z, 4);
    if (!isNaN(g)) setInputNum(gEl, g, 5);
    if (!isNaN(b)) setInputNum(bEl, b, 5);
    if (!isNaN(phiDeg)) setInputNum(phiEl, phiDeg, 2);

    if (isNaN(z)) {
        out.innerHTML = 'Введите R и X (либо |Z| и φ, либо G и B)';
        return;
    }

    const signX = !isNaN(x) && x < 0 ? '−' : '+';
    const absXStr = !isNaN(x) ? fmtNum(Math.abs(x), 3) : '0';
    const rStr = !isNaN(r) ? fmtNum(r, 3) : '0';
    const gStr = !isNaN(g) ? fmtNum(g, 5) : '—';
    const bStr = !isNaN(b) ? fmtNum(b, 5) : '—';

    out.innerHTML = `
        <div>Z_comp = ${rStr} ${signX} j·${absXStr} Ом • |Z| = ${fmtNum(z, 3)} Ом • φ = ${fmtNum(phiDeg, 2)}°</div>
        <div class="text-gray-400">Y_comp = ${gStr} − j·${bStr} См • |Y| = ${z > 0 ? fmtNum(1 / z, 5) : '—'} См</div>
    `;
}

// 7. Полное сопротивление RLC-цепи: Z = sqrt(R^2 + (X_L - X_C)^2), U, I, падения на элементах
function calculateImpedance() {
    const rEl = document.getElementById('imp-r');
    const xlEl = document.getElementById('imp-xl');
    const xcEl = document.getElementById('imp-xc');
    const zEl = document.getElementById('imp-z');
    const uEl = document.getElementById('imp-u');
    const iEl = document.getElementById('imp-i');
    const out = document.getElementById('imp-result');

    let r = readNum('imp-r');
    let xl = readNum('imp-xl');
    let xc = readNum('imp-xc');
    let z = readNum('imp-z');
    let u = readNum('imp-u');
    let i = readNum('imp-i');

    const xlEff = isNaN(xl) ? 0 : xl;
    const xcEff = isNaN(xc) ? 0 : xc;
    const xNet = xlEff - xcEff;

    // Вычисление Z из R и реактивной части, либо обратный подбор R
    if (isNaN(z) && !isNaN(r)) {
        z = Math.hypot(r, xNet);
    } else if (isNaN(r) && !isNaN(z) && z * z >= xNet * xNet) {
        r = Math.sqrt(z * z - xNet * xNet);
    }

    // Связка U = I * Z
    if (isNaN(i) && !isNaN(u) && !isNaN(z) && z !== 0) {
        i = u / z;
    } else if (isNaN(u) && !isNaN(i) && !isNaN(z)) {
        u = i * z;
    } else if (isNaN(z) && !isNaN(u) && !isNaN(i) && i !== 0) {
        z = u / i;
    }

    if (!isNaN(r)) setInputNum(rEl, r, 3);
    if (!isNaN(xl) && xlEl.value.trim() !== '') setInputNum(xlEl, xlEff, 3);
    if (!isNaN(xc) && xcEl.value.trim() !== '') setInputNum(xcEl, xcEff, 3);
    if (!isNaN(z)) setInputNum(zEl, z, 3);
    if (!isNaN(u)) setInputNum(uEl, u, 3);
    if (!isNaN(i)) setInputNum(iEl, i, 4);

    if (isNaN(z)) {
        out.innerHTML = 'Введите R (и при необходимости X_L, X_C), либо любые 2 из U, I, Z';
        return;
    }

    const lines = [`Полное сопротивление Z = ${fmtNum(z, 3)} Ом (X_L − X_C = ${fmtNum(xNet, 3)} Ом)`];
    if (!isNaN(i)) {
        const uR = !isNaN(r) ? i * r : NaN;
        const uL = i * xlEff;
        const uC = i * xcEff;
        const dropParts = [];
        if (!isNaN(uR)) dropParts.push(`U_R = ${fmtNum(uR, 3)} В`);
        if (xlEff !== 0 || !isNaN(xl)) dropParts.push(`U_L = ${fmtNum(uL, 3)} В`);
        if (xcEff !== 0 || !isNaN(xc)) dropParts.push(`U_C = ${fmtNum(uC, 3)} В`);
        lines.push(`I = ${fmtNum(i, 4)} А${!isNaN(u) ? ' • U = ' + fmtNum(u, 3) + ' В' : ''}`);
        if (dropParts.length > 0) lines.push(dropParts.join(' • '));
    } else if (!isNaN(u)) {
        lines.push(`U = ${fmtNum(u, 3)} В`);
    }

    out.innerHTML = lines.map(l => `<div>${l}</div>`).join('');
}

// 8. КПД трансформатора: eta = P2 / P1 = (P1 - dP) / P1
function calculateTransformerEta() {
    const p1El = document.getElementById('tr-p1');
    const p2El = document.getElementById('tr-p2');
    const dpEl = document.getElementById('tr-dp');
    const etaEl = document.getElementById('tr-eta');
    const out = document.getElementById('tr-result');

    let p1 = readNum('tr-p1');
    let p2 = readNum('tr-p2');
    let dp = readNum('tr-dp');
    let etaPct = readNum('tr-eta');

    // Если заданы P1 и P2
    if (!isNaN(p1) && !isNaN(p2) && p1 !== 0) {
        if (isNaN(dp)) dp = p1 - p2;
        if (isNaN(etaPct)) etaPct = (p2 / p1) * 100;
    } else if (!isNaN(p1) && !isNaN(dp) && p1 !== 0) {
        // Заданы P1 и потери dP
        if (isNaN(p2)) p2 = p1 - dp;
        if (isNaN(etaPct)) etaPct = ((p1 - dp) / p1) * 100;
    } else if (!isNaN(p2) && !isNaN(dp)) {
        // Заданы P2 и потери dP -> P1 = P2 + dP
        if (isNaN(p1)) p1 = p2 + dp;
        if (isNaN(etaPct) && p1 !== 0) etaPct = (p2 / p1) * 100;
    } else if (!isNaN(p1) && !isNaN(etaPct)) {
        // Заданы P1 и КПД (%)
        const eta = etaPct / 100;
        if (isNaN(p2)) p2 = p1 * eta;
        if (isNaN(dp)) dp = p1 - p2;
    } else if (!isNaN(p2) && !isNaN(etaPct) && etaPct !== 0) {
        // Заданы P2 и КПД (%)
        const eta = etaPct / 100;
        if (isNaN(p1)) p1 = p2 / eta;
        if (isNaN(dp)) dp = p1 - p2;
    }

    if (!isNaN(p1)) setInputNum(p1El, p1, 3);
    if (!isNaN(p2)) setInputNum(p2El, p2, 3);
    if (!isNaN(dp)) setInputNum(dpEl, dp, 3);
    if (!isNaN(etaPct)) setInputNum(etaEl, etaPct, 2);

    if (isNaN(etaPct) && isNaN(p2) && isNaN(p1)) {
        out.textContent = 'Введите любые 2 параметра (например P1 и P2, либо P1 и ΔP, либо P1 и η%)';
        return;
    }

    const parts = [];
    if (!isNaN(etaPct)) parts.push(`η = ${fmtNum(etaPct, 2)}% (${fmtNum(etaPct / 100, 4)})`);
    if (!isNaN(p1)) parts.push(`P1 = ${fmtNum(p1, 3)} Вт`);
    if (!isNaN(p2)) parts.push(`P2 = ${fmtNum(p2, 3)} Вт`);
    if (!isNaN(dp)) parts.push(`ΔP = ${fmtNum(dp, 3)} Вт`);
    out.textContent = parts.join(' • ');
}


// ==========================================
// КАЛЬКУЛЯТОРЫ ВЕРСИИ 3.1 (ДИОДЫ, ОС, КОЭФ. УСИЛЕНИЯ)
// ==========================================

// 8.1 Статическое сопротивление диода: r_стат = U0 / I0 (I0 в мА -> A: I_A = I_mA / 1000, r_Ohm = U_V / I_A = 1000 * U_V / I_mA)
function calculateDiodeStatic() {
    const uEl = document.getElementById('diode-stat-u');
    const iEl = document.getElementById('diode-stat-i');
    const rEl = document.getElementById('diode-stat-r');
    const out = document.getElementById('diode-stat-result');

    let u = readNum('diode-stat-u');       // В
    let iMa = readNum('diode-stat-i');     // мА
    let rOhm = readNum('diode-stat-r');    // Ом

    // r_Ohm = (u / (iMa / 1000)) = 1000 * u / iMa
    if (isNaN(rOhm) && !isNaN(u) && !isNaN(iMa) && iMa !== 0) {
        rOhm = (u * 1000) / iMa;
        setInputNum(rEl, rOhm, 3);
        out.textContent = `r_стат = ${fmtNum(rOhm, 3)} Ом (${fmtNum(rOhm / 1000, 4)} кОм) по формуле r = U₀ / I₀`;
    } else if (isNaN(u) && !isNaN(rOhm) && !isNaN(iMa)) {
        u = rOhm * (iMa / 1000);
        setInputNum(uEl, u, 4);
        out.textContent = `U₀ = ${fmtNum(u, 4)} В по формуле U₀ = r_стат · I₀`;
    } else if (isNaN(iMa) && !isNaN(u) && !isNaN(rOhm) && rOhm !== 0) {
        iMa = (u / rOhm) * 1000;
        setInputNum(iEl, iMa, 4);
        out.textContent = `I₀ = ${fmtNum(iMa, 4)} мА (${fmtNum(iMa / 1000, 6)} А) по формуле I₀ = U₀ / r_стат`;
    } else {
        out.textContent = 'Введите любые 2 значения (U₀ [В], I₀ [мА] или r_стат [Ом]), оставив 3-е пустым';
    }
}

// 8.2 Дифференциальное сопротивление диода: r_диф = dU / dI (dU в В, dI в мА -> r_Ohm = 1000 * dU / dI)
function calculateDiodeDiff() {
    const duEl = document.getElementById('diode-diff-du');
    const diEl = document.getElementById('diode-diff-di');
    const rEl = document.getElementById('diode-diff-r');
    const out = document.getElementById('diode-diff-result');

    let du = readNum('diode-diff-du');     // В
    let diMa = readNum('diode-diff-di');   // мА
    let rOhm = readNum('diode-diff-r');    // Ом

    if (isNaN(rOhm) && !isNaN(du) && !isNaN(diMa) && diMa !== 0) {
        rOhm = (du * 1000) / diMa;
        setInputNum(rEl, rOhm, 3);
        const signNote = rOhm < 0 ? ' (отрицательное диф. сопротивление на падающем участке ВАХ)' : '';
        out.textContent = `r_диф = ${fmtNum(rOhm, 3)} Ом (${fmtNum(rOhm / 1000, 4)} кОм)${signNote}`;
    } else if (isNaN(du) && !isNaN(rOhm) && !isNaN(diMa)) {
        du = rOhm * (diMa / 1000);
        setInputNum(duEl, du, 4);
        out.textContent = `ΔU = ${fmtNum(du, 4)} В по формуле ΔU = r_диф · ΔI`;
    } else if (isNaN(diMa) && !isNaN(du) && !isNaN(rOhm) && rOhm !== 0) {
        diMa = (du / rOhm) * 1000;
        setInputNum(diEl, diMa, 4);
        out.textContent = `ΔI = ${fmtNum(diMa, 4)} мА по формуле ΔI = ΔU / r_диф`;
    } else {
        out.textContent = 'Введите любые 2 значения (ΔU [В], ΔI [мА] или r_диф [Ом]), оставив 3-е пустым';
    }
}

// 9. Напряжения и передача в каскаде усилителя с ОС (слайд 2): U_ос = β * U_вых, U_ус = U_вх + U_ос, U_вых = K * U_ус
function clearFeedbackStage() {
    ['amp2-uvx', 'amp2-uos', 'amp2-uus', 'amp2-uvyx', 'amp2-k', 'amp2-beta'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.value = '';
    });
    const out = document.getElementById('amp2-result');
    if (out) out.textContent = '';
}

function calculateFeedbackStage() {
    const uvxEl = document.getElementById('amp2-uvx');
    const uosEl = document.getElementById('amp2-uos');
    const uusEl = document.getElementById('amp2-uus');
    const uvyxEl = document.getElementById('amp2-uvyx');
    const kEl = document.getElementById('amp2-k');
    const betaEl = document.getElementById('amp2-beta');
    const out = document.getElementById('amp2-result');

    let uvx = readNum('amp2-uvx');
    let uos = readNum('amp2-uos');
    let uus = readNum('amp2-uus');
    let uvyx = readNum('amp2-uvyx');
    let k = readNum('amp2-k');
    let beta = readNum('amp2-beta');

    for (let pass = 0; pass < 4; pass++) {
        // Связь U_ос = beta * U_вых
        if (isNaN(uos) && !isNaN(beta) && !isNaN(uvyx)) uos = beta * uvyx;
        if (isNaN(beta) && !isNaN(uos) && !isNaN(uvyx) && uvyx !== 0) beta = uos / uvyx;
        if (isNaN(uvyx) && !isNaN(uos) && !isNaN(beta) && beta !== 0) uvyx = uos / beta;

        // Связь U_ус = U_вх + U_ос
        if (isNaN(uus) && !isNaN(uvx) && !isNaN(uos)) uus = uvx + uos;
        if (isNaN(uvx) && !isNaN(uus) && !isNaN(uos)) uvx = uus - uos;
        if (isNaN(uos) && !isNaN(uus) && !isNaN(uvx)) uos = uus - uvx;

        // Связь U_вых = K * U_ус
        if (isNaN(uvyx) && !isNaN(k) && !isNaN(uus)) uvyx = k * uus;
        if (isNaN(k) && !isNaN(uvyx) && !isNaN(uus) && uus !== 0) k = uvyx / uus;
        if (isNaN(uus) && !isNaN(uvyx) && !isNaN(k) && k !== 0) uus = uvyx / k;
    }

    if (!isNaN(uvx)) setInputNum(uvxEl, uvx, 4);
    if (!isNaN(uos)) setInputNum(uosEl, uos, 4);
    if (!isNaN(uus)) setInputNum(uusEl, uus, 4);
    if (!isNaN(uvyx)) setInputNum(uvyxEl, uvyx, 4);
    if (!isNaN(k)) setInputNum(kEl, k, 4);
    if (!isNaN(beta)) setInputNum(betaEl, beta, 5);

    const parts = [];
    if (!isNaN(uvx)) parts.push(`U_вх = ${fmtNum(uvx, 4)} В`);
    if (!isNaN(uos)) parts.push(`U_ос = ${fmtNum(uos, 4)} В`);
    if (!isNaN(uus)) parts.push(`U_ус = ${fmtNum(uus, 4)} В`);
    if (!isNaN(uvyx)) parts.push(`U_вых = ${fmtNum(uvyx, 4)} В`);
    if (!isNaN(k)) parts.push(`K = ${fmtNum(k, 4)}`);
    if (!isNaN(beta)) parts.push(`β = ${fmtNum(beta, 5)}`);

    if (parts.length === 0) {
        out.textContent = 'Введите данные (например U_вых и β для U_ос; U_вх и U_ос для U_ус; либо K и U_ус для U_вых)';
        return;
    }
    out.textContent = 'Результат: ' + parts.join(' • ');
}

// 10. Калькулятор обратной связи с флажком ООС / ПОС (меняет знак в знаменателе: 1 + beta*K при ООС, 1 - beta*K при ПОС)
function isPositiveFeedbackMode() {
    const posEl = document.getElementById('fb-mode-pos');
    return Boolean(posEl && posEl.checked);
}

function onFeedbackModeChange() {
    const isPos = isPositiveFeedbackMode();
    const badge = document.getElementById('fb-formula-badge');
    if (badge) {
        badge.textContent = isPos ? 'K_ос = K / (1 − β·K) [ПОС]' : 'K_ос = K / (1 + β·K) [ООС]';
    }
    const kVal = readNum('fb-k');
    const betaVal = readNum('fb-beta');
    const kocVal = readNum('fb-koc');
    if (!isNaN(kVal) && !isNaN(betaVal) && !isNaN(kocVal)) {
        // Если уже был посчитан K_ос и пользователь переключил флаг, пересчитываем K_ос из K и β
        document.getElementById('fb-koc').value = '';
    }
    calculateFeedbackLoop();
}

function calculateFeedbackLoop() {
    const kEl = document.getElementById('fb-k');
    const betaEl = document.getElementById('fb-beta');
    const kocEl = document.getElementById('fb-koc');
    const out = document.getElementById('fb-result');

    const isPos = isPositiveFeedbackMode();
    // Для ООС: K_oc = K / (1 + beta * K) -> sign = +1
    // Для ПОС: K_oc = K / (1 - beta * K) -> sign = -1
    const sign = isPos ? -1 : 1;
    const modeLabel = isPos ? 'ПОС (знак «−» в 1 − β·K)' : 'ООС (знак «+» в 1 + β·K)';

    let k = readNum('fb-k');
    let beta = readNum('fb-beta');
    let koc = readNum('fb-koc');

    if (isNaN(koc) && !isNaN(k) && !isNaN(beta)) {
        const denom = 1 + sign * beta * k;
        if (Math.abs(denom) < 1e-12) {
            out.textContent = `Режим ${modeLabel}: знаменатель (1 ${isPos ? '−' : '+'} β·K) ≈ 0 — порог самовозбуждения`;
            return;
        }
        koc = k / denom;
        setInputNum(kocEl, koc, 4);
        out.textContent = `[${modeLabel}] K_ос = ${fmtNum(koc, 4)} (знаменатель = ${fmtNum(denom, 4)})`;
    } else if (isNaN(k) && !isNaN(koc) && !isNaN(beta)) {
        const denom = 1 - sign * beta * koc;
        if (Math.abs(denom) < 1e-12) {
            out.textContent = `Режим ${modeLabel}: невозможно однозначно найти K при выбранных β и K_ос`;
            return;
        }
        k = koc / denom;
        setInputNum(kEl, k, 4);
        out.textContent = `[${modeLabel}] Исходный K = ${fmtNum(k, 4)}`;
    } else if (isNaN(beta) && !isNaN(k) && !isNaN(koc)) {
        if (k === 0 || koc === 0) {
            out.textContent = `Режим ${modeLabel}: K и K_ос должны быть отличны от нуля для нахождения β`;
            return;
        }
        beta = sign * ((k / koc) - 1) / k;
        setInputNum(betaEl, beta, 5);
        out.textContent = `[${modeLabel}] Коэффициент ОС β = ${fmtNum(beta, 5)}`;
    } else {
        out.textContent = `Выберите ООС или ПОС и заполните любые 2 поля (K, β, K_ос), оставив 3-е пустым`;
    }
}

// 11.1 Коэффициент усиления по мощности: K_P = P_out / P_in, K_P_dB = 10 * log10(K_P)
function calculatePowerGain() {
    const pinEl = document.getElementById('gain-p-in');
    const poutEl = document.getElementById('gain-p-out');
    const kEl = document.getElementById('gain-p-k');
    const dbEl = document.getElementById('gain-p-db');
    const out = document.getElementById('gain-p-result');

    let pin = readNum('gain-p-in');
    let pout = readNum('gain-p-out');
    let k = readNum('gain-p-k');
    let db = readNum('gain-p-db');

    if (isNaN(k) && !isNaN(db)) k = Math.pow(10, db / 10);
    if (isNaN(k) && !isNaN(pin) && !isNaN(pout) && pin !== 0) k = pout / pin;
    if (isNaN(db) && !isNaN(k) && k > 0) db = 10 * Math.log10(k);

    if (isNaN(pout) && !isNaN(pin) && !isNaN(k)) pout = pin * k;
    if (isNaN(pin) && !isNaN(pout) && !isNaN(k) && k !== 0) pin = pout / k;

    if (!isNaN(pin)) setInputNum(pinEl, pin, 4);
    if (!isNaN(pout)) setInputNum(poutEl, pout, 4);
    if (!isNaN(k)) setInputNum(kEl, k, 4);
    if (!isNaN(db)) setInputNum(dbEl, db, 2);

    if (isNaN(k) && isNaN(db)) {
        out.textContent = 'Введите P_вх и P_вых, либо K_P (в разах), либо K_P (в дБ)';
        return;
    }
    out.textContent = `K_P = ${!isNaN(k) ? fmtNum(k, 4) : '—'} раз • K_P(дБ) = ${!isNaN(db) ? fmtNum(db, 2) + ' дБ' : '—'}`;
}

// 11.2 Коэффициент усиления по напряжению: K_U = U_out / U_in, K_U_dB = 20 * log10(|K_U|)
function calculateVoltageGain() {
    const uinEl = document.getElementById('gain-u-in');
    const uoutEl = document.getElementById('gain-u-out');
    const kEl = document.getElementById('gain-u-k');
    const dbEl = document.getElementById('gain-u-db');
    const out = document.getElementById('gain-u-result');

    let uin = readNum('gain-u-in');
    let uout = readNum('gain-u-out');
    let k = readNum('gain-u-k');
    let db = readNum('gain-u-db');

    if (isNaN(k) && !isNaN(db)) k = Math.pow(10, db / 20);
    if (isNaN(k) && !isNaN(uin) && !isNaN(uout) && uin !== 0) k = uout / uin;
    if (isNaN(db) && !isNaN(k) && k !== 0) db = 20 * Math.log10(Math.abs(k));

    if (isNaN(uout) && !isNaN(uin) && !isNaN(k)) uout = uin * k;
    if (isNaN(uin) && !isNaN(uout) && !isNaN(k) && k !== 0) uin = uout / k;

    if (!isNaN(uin)) setInputNum(uinEl, uin, 4);
    if (!isNaN(uout)) setInputNum(uoutEl, uout, 4);
    if (!isNaN(k)) setInputNum(kEl, k, 4);
    if (!isNaN(db)) setInputNum(dbEl, db, 2);

    if (isNaN(k) && isNaN(db)) {
        out.textContent = 'Введите U_вх и U_вых, либо K_U (в разах), либо K_U (в дБ)';
        return;
    }
    out.textContent = `K_U = ${!isNaN(k) ? fmtNum(k, 4) : '—'} раз • K_U(дБ) = ${!isNaN(db) ? fmtNum(db, 2) + ' дБ' : '—'}`;
}

// 11.3 Коэффициент усиления по току: K_I = I_out / I_in, K_I_dB = 20 * log10(|K_I|)
function calculateCurrentGain() {
    const iinEl = document.getElementById('gain-i-in');
    const ioutEl = document.getElementById('gain-i-out');
    const kEl = document.getElementById('gain-i-k');
    const dbEl = document.getElementById('gain-i-db');
    const out = document.getElementById('gain-i-result');

    let iin = readNum('gain-i-in');
    let iout = readNum('gain-i-out');
    let k = readNum('gain-i-k');
    let db = readNum('gain-i-db');

    if (isNaN(k) && !isNaN(db)) k = Math.pow(10, db / 20);
    if (isNaN(k) && !isNaN(iin) && !isNaN(iout) && iin !== 0) k = iout / iin;
    if (isNaN(db) && !isNaN(k) && k !== 0) db = 20 * Math.log10(Math.abs(k));

    if (isNaN(iout) && !isNaN(iin) && !isNaN(k)) iout = iin * k;
    if (isNaN(iin) && !isNaN(iout) && !isNaN(k) && k !== 0) iin = iout / k;

    if (!isNaN(iin)) setInputNum(iinEl, iin, 4);
    if (!isNaN(iout)) setInputNum(ioutEl, iout, 4);
    if (!isNaN(k)) setInputNum(kEl, k, 4);
    if (!isNaN(db)) setInputNum(dbEl, db, 2);

    if (isNaN(k) && isNaN(db)) {
        out.textContent = 'Введите I_вх и I_вых, либо K_I (в разах), либо K_I (в дБ)';
        return;
    }
    out.textContent = `K_I = ${!isNaN(k) ? fmtNum(k, 4) : '—'} раз • K_I(дБ) = ${!isNaN(db) ? fmtNum(db, 2) + ' дБ' : '—'}`;
}


// ==========================================
// МОДУЛЬ ГРАФИКОВ, ВЕКТОРНЫХ ДИАГРАММ И ТАБЛИЦ
// ==========================================

const DESMOS_COLORS = ['#6366f1', '#10b981', '#f59e0b', '#ec4899', '#06b6d4', '#a855f7'];
let desmosFormulas = [
    { id: 1, expr: 'sin(x)', color: DESMOS_COLORS[0], visible: true },
    { id: 2, expr: '0.5 * x^2 - 2', color: DESMOS_COLORS[1], visible: true }
];
let desmosNextId = 3;
let desmosPanState = { dragging: false, startX: 0, startY: 0, origXMin: -10, origXMax: 10, origYMin: -6, origYMax: 6 };
let desmosEventsBound = false;
let chartsResizeObserver = null;

function scheduleChartsRedraw() {
    requestAnimationFrame(() => {
        renderDesmosPlot();
        drawPhasorDiagram();
    });
    setTimeout(() => {
        renderDesmosPlot();
        drawPhasorDiagram();
    }, 60);
    setTimeout(() => {
        renderDesmosPlot();
        drawPhasorDiagram();
    }, 200);
}

function initChartsModuleIfNeeded() {
    renderDesmosFormulaList();
    initDesmosCanvasEvents();
    attachChartsResizeObserver();

    if (!diagramVectors.length) {
        initEmptyDiagramVectors();
    } else {
        renderDiagramVectorsList();
    }

    if (!sheetState.rows.length) {
        initEmptySheet();
    }
    renderTableFunctionsMenu();
    renderSheetGrid();
    scheduleChartsRedraw();
}

function attachChartsResizeObserver() {
    if (chartsResizeObserver || typeof ResizeObserver === 'undefined') return;
    const section = document.getElementById('screen-charts');
    if (!section) return;
    chartsResizeObserver = new ResizeObserver(() => {
        if (!section.classList.contains('hidden')) {
            renderDesmosPlot();
            drawPhasorDiagram();
        }
    });
    chartsResizeObserver.observe(section);
}

function switchChartsTab(tab) {
    const panels = {
        desmos: document.getElementById('charts-panel-desmos'),
        diagrams: document.getElementById('charts-panel-diagrams'),
        table: document.getElementById('charts-panel-table')
    };
    const buttons = {
        desmos: document.getElementById('tab-btn-desmos'),
        diagrams: document.getElementById('tab-btn-diagrams'),
        table: document.getElementById('tab-btn-table')
    };

    Object.keys(panels).forEach(k => {
        if (panels[k]) panels[k].classList.toggle('hidden', k !== tab);
        if (buttons[k]) {
            buttons[k].className = k === tab
                ? 'px-4 py-2 rounded-xl text-xs font-semibold bg-indigo-600 text-white shadow transition-colors'
                : 'px-4 py-2 rounded-xl text-xs font-semibold bg-[#1a1e2c] hover:bg-[#23283b] text-gray-300 border border-gray-800 transition-colors';
        }
    });

    if (tab === 'desmos') {
        renderDesmosFormulaList();
        initDesmosCanvasEvents();
        scheduleChartsRedraw();
    } else if (tab === 'diagrams') {
        if (!diagramVectors.length) initEmptyDiagramVectors();
        renderDiagramVectorsList();
        scheduleChartsRedraw();
    } else if (tab === 'table') {
        if (!sheetState.rows.length) initEmptySheet();
        renderTableFunctionsMenu();
        renderSheetGrid();
    }
}

document.addEventListener('DOMContentLoaded', () => {
    const chartsNav = document.querySelector('.nav-item[data-screen="charts"]');
    if (chartsNav) {
        chartsNav.addEventListener('click', () => {
            setTimeout(() => initChartsModuleIfNeeded(), 30);
        });
    }
    window.addEventListener('resize', () => {
        const section = document.getElementById('screen-charts');
        if (section && !section.classList.contains('hidden')) {
            renderDesmosPlot();
            drawPhasorDiagram();
        }
    });
});

// --- ГРАФИКИ ФУНКЦИЙ ---

function renderDesmosFormulaList() {
    const listEl = document.getElementById('desmos-formulas-list');
    if (!listEl) return;
    listEl.innerHTML = '';

    desmosFormulas.forEach((item, idx) => {
        const row = document.createElement('div');
        row.className = 'flex items-center gap-2 bg-[#121420] border border-gray-800 rounded-xl px-2.5 py-2';

        const colorDot = document.createElement('input');
        colorDot.type = 'color';
        colorDot.value = item.color;
        colorDot.className = 'w-6 h-6 rounded cursor-pointer bg-transparent border-0 shrink-0';
        colorDot.oninput = (e) => {
            item.color = e.target.value;
            renderDesmosPlot();
        };

        const toggleBtn = document.createElement('button');
        toggleBtn.type = 'button';
        toggleBtn.textContent = item.visible ? '👁' : '🚫';
        toggleBtn.title = 'Показать / скрыть график';
        toggleBtn.className = 'text-xs px-1.5 py-1 rounded hover:bg-gray-800 shrink-0';
        toggleBtn.onclick = () => {
            item.visible = !item.visible;
            renderDesmosFormulaList();
            renderDesmosPlot();
        };

        const prefix = document.createElement('span');
        prefix.textContent = 'y =';
        prefix.className = 'text-xs font-mono text-gray-400 shrink-0';

        const input = document.createElement('input');
        input.type = 'text';
        input.value = item.expr;
        input.placeholder = 'например sin(x) или x^2 - 4';
        input.className = 'flex-1 min-w-0 bg-transparent text-xs font-mono text-white focus:outline-none';
        input.oninput = (e) => {
            item.expr = e.target.value;
            renderDesmosPlot();
        };
        input.onkeydown = (e) => {
            if (e.key === 'Enter') renderDesmosPlot();
        };

        const delBtn = document.createElement('button');
        delBtn.type = 'button';
        delBtn.textContent = '✕';
        delBtn.className = 'text-xs text-gray-500 hover:text-rose-400 px-1.5 shrink-0';
        delBtn.onclick = () => {
            if (desmosFormulas.length <= 1) {
                item.expr = '';
                renderDesmosFormulaList();
                renderDesmosPlot();
                return;
            }
            desmosFormulas.splice(idx, 1);
            renderDesmosFormulaList();
            renderDesmosPlot();
        };

        row.appendChild(colorDot);
        row.appendChild(toggleBtn);
        row.appendChild(prefix);
        row.appendChild(input);
        row.appendChild(delBtn);
        listEl.appendChild(row);
    });
}

function addDesmosFormula(expr = 'cos(x)') {
    const color = DESMOS_COLORS[desmosFormulas.length % DESMOS_COLORS.length];
    desmosFormulas.push({ id: desmosNextId++, expr, color, visible: true });
    renderDesmosFormulaList();
    renderDesmosPlot();
}

function applyDesmosPreset(preset) {
    if (preset === 'sin') {
        desmosFormulas = [
            { id: desmosNextId++, expr: 'sin(x)', color: '#6366f1', visible: true },
            { id: desmosNextId++, expr: 'cos(x)', color: '#10b981', visible: true }
        ];
    } else if (preset === 'rlc') {
        desmosFormulas = [
            { id: desmosNextId++, expr: '0.628 * x', color: '#f59e0b', visible: true },
            { id: desmosNextId++, expr: '31.8 / (abs(x) + 0.2)', color: '#06b6d4', visible: true }
        ];
    } else if (preset === 'diode') {
        desmosFormulas = [
            { id: desmosNextId++, expr: '0.02 * (exp(x * 0.8) - 1)', color: '#ec4899', visible: true }
        ];
    } else if (preset === 'poly') {
        desmosFormulas = [
            { id: desmosNextId++, expr: 'x^2 - 3*x + 1', color: '#6366f1', visible: true }
        ];
    }
    renderDesmosFormulaList();
    renderDesmosPlot();
}

function resetDesmosView() {
    document.getElementById('desmos-xmin').value = -10;
    document.getElementById('desmos-xmax').value = 10;
    document.getElementById('desmos-ymin').value = -6;
    document.getElementById('desmos-ymax').value = 6;
    renderDesmosPlot();
}

function evalFormulaAtX(rawExpr, xVal) {
    let s = String(rawExpr || '').trim();
    if (!s) return NaN;
    if (/^y\s*=/i.test(s)) {
        s = s.replace(/^y\s*=/i, '').trim();
    }
    if (!s) return NaN;

    s = s.replace(/,/g, '.').replace(/\s+/g, '');
    s = s.replace(/(\d)(x|\()/gi, '$1*$2');
    s = s.replace(/\)(x|\()/gi, ')*$1');

    let pos = 0;
    const len = s.length;

    function peek() { return s[pos] || ''; }
    function consume() { return s[pos++] || ''; }

    function parseExpr() {
        let val = parseTerm();
        while (peek() === '+' || peek() === '-') {
            const op = consume();
            const rhs = parseTerm();
            val = op === '+' ? val + rhs : val - rhs;
        }
        return val;
    }

    function parseTerm() {
        let val = parsePower();
        while (peek() === '*' || peek() === '/') {
            const op = consume();
            const rhs = parsePower();
            val = op === '*' ? val * rhs : (rhs === 0 ? NaN : val / rhs);
        }
        return val;
    }

    function parsePower() {
        let base = parseUnary();
        if (peek() === '^') {
            consume();
            const exp = parsePower();
            base = Math.pow(base, exp);
        }
        return base;
    }

    function parseUnary() {
        if (peek() === '+') { consume(); return parseUnary(); }
        if (peek() === '-') { consume(); return -parseUnary(); }
        return parsePrimary();
    }

    function parsePrimary() {
        if (peek() === '(') {
            consume();
            const val = parseExpr();
            if (peek() === ')') consume();
            return val;
        }

        if (/[0-9.]/.test(peek())) {
            let numStr = '';
            while (/[0-9.]/.test(peek())) numStr += consume();
            const num = Number(numStr);
            return Number.isFinite(num) ? num : NaN;
        }

        if (/[a-zA-Z_]/.test(peek())) {
            let ident = '';
            while (/[a-zA-Z0-9_]/.test(peek())) ident += consume();
            const low = ident.toLowerCase();

            if (low === 'x') return xVal;
            if (low === 'pi') return Math.PI;
            if (low === 'e') return Math.E;

            if (peek() === '(') {
                consume();
                const arg = parseExpr();
                if (peek() === ')') consume();
                if (low === 'sin') return Math.sin(arg);
                if (low === 'cos') return Math.cos(arg);
                if (low === 'tan') return Math.tan(arg);
                if (low === 'asin') return Math.asin(arg);
                if (low === 'acos') return Math.acos(arg);
                if (low === 'atan') return Math.atan(arg);
                if (low === 'sqrt') return Math.sqrt(arg);
                if (low === 'abs') return Math.abs(arg);
                if (low === 'exp') return Math.exp(arg);
                if (low === 'log10' || low === 'lg') return Math.log10(arg);
                if (low === 'log' || low === 'ln') return Math.log(arg);
                return NaN;
            }
            return NaN;
        }

        return NaN;
    }

    const res = parseExpr();
    if (pos < len) return NaN;
    return res;
}

function validateFormulaExpr(rawExpr) {
    const testPts = [0, 1, -1, 0.5, 2];
    const hasAny = testPts.some(pt => {
        const v = evalFormulaAtX(rawExpr, pt);
        return typeof v === 'number' && !Number.isNaN(v);
    });
    if (!hasAny) throw new Error('Проверьте синтаксис формулы');
}

function renderDesmosPlot() {
    const canvas = document.getElementById('desmos-canvas');
    const errEl = document.getElementById('desmos-error-msg');
    if (!canvas) return;

    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(300, Math.round(rect.width) || 640);
    const h = Math.max(240, Math.round(rect.height) || 460);

    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);

    const ctx = canvas.getContext('2d');
    ctx.save();
    ctx.scale(dpr, dpr);

    let xmin = parseFloat(document.getElementById('desmos-xmin').value);
    let xmax = parseFloat(document.getElementById('desmos-xmax').value);
    let ymin = parseFloat(document.getElementById('desmos-ymin').value);
    let ymax = parseFloat(document.getElementById('desmos-ymax').value);

    if (!isFinite(xmin) || !isFinite(xmax) || xmin >= xmax) { xmin = -10; xmax = 10; }
    if (!isFinite(ymin) || !isFinite(ymax) || ymin >= ymax) { ymin = -6; ymax = 6; }

    ctx.fillStyle = '#10131d';
    ctx.fillRect(0, 0, w, h);

    const toPxX = (x) => ((x - xmin) / (xmax - xmin)) * w;
    const toPxY = (y) => h - ((y - ymin) / (ymax - ymin)) * h;

    const stepX = Math.max(1e-6, Math.pow(10, Math.floor(Math.log10((xmax - xmin) / 8))));
    const stepY = Math.max(1e-6, Math.pow(10, Math.floor(Math.log10((ymax - ymin) / 8))));

    ctx.strokeStyle = '#1d2233';
    ctx.lineWidth = 1;
    ctx.fillStyle = '#64748b';
    ctx.font = '11px monospace';

    const startGx = Math.ceil(xmin / stepX) * stepX;
    for (let gx = startGx; gx <= xmax + stepX * 0.5; gx += stepX) {
        const px = toPxX(gx);
        ctx.beginPath();
        ctx.moveTo(px, 0);
        ctx.lineTo(px, h);
        ctx.stroke();
        if (Math.abs(gx) > stepX * 0.01) {
            ctx.fillText(Number(gx.toFixed(4)).toString(), px + 3, Math.min(h - 6, Math.max(14, toPxY(0) + 13)));
        }
    }

    const startGy = Math.ceil(ymin / stepY) * stepY;
    for (let gy = startGy; gy <= ymax + stepY * 0.5; gy += stepY) {
        const py = toPxY(gy);
        ctx.beginPath();
        ctx.moveTo(0, py);
        ctx.lineTo(w, py);
        ctx.stroke();
        if (Math.abs(gy) > stepY * 0.01) {
            ctx.fillText(Number(gy.toFixed(4)).toString(), Math.min(w - 36, Math.max(6, toPxX(0) + 6)), py - 4);
        }
    }

    const axisX = toPxY(0);
    const axisY = toPxX(0);
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1.6;
    if (axisX >= 0 && axisX <= h) {
        ctx.beginPath();
        ctx.moveTo(0, axisX);
        ctx.lineTo(w, axisX);
        ctx.stroke();
    }
    if (axisY >= 0 && axisY <= w) {
        ctx.beginPath();
        ctx.moveTo(axisY, 0);
        ctx.lineTo(axisY, h);
        ctx.stroke();
    }

    let firstError = '';
    const samples = Math.min(2000, Math.max(800, Math.round(w * 2)));
    const dx = (xmax - xmin) / samples;
    const yClamp = Math.max(Math.abs(ymin), Math.abs(ymax)) * 20 + 100;

    desmosFormulas.forEach(item => {
        if (!item.visible || !item.expr.trim()) return;
        try {
            validateFormulaExpr(item.expr);
        } catch (err) {
            if (!firstError) firstError = `y = ${item.expr}: ${err.message}`;
            return;
        }

        ctx.strokeStyle = item.color;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        let penDown = false;
        let prevPy = 0;

        for (let i = 0; i <= samples; i++) {
            const xVal = xmin + i * dx;
            const yVal = evalFormulaAtX(item.expr, xVal);
            if (typeof yVal !== 'number' || !isFinite(yVal) || Math.abs(yVal) > yClamp) {
                penDown = false;
                continue;
            }
            const px = toPxX(xVal);
            const py = toPxY(yVal);
            if (!penDown || Math.abs(py - prevPy) > h * 0.75) {
                ctx.moveTo(px, py);
                penDown = true;
            } else {
                ctx.lineTo(px, py);
            }
            prevPy = py;
        }
        ctx.stroke();
    });

    if (errEl) errEl.textContent = firstError;
    ctx.restore();
}

function initDesmosCanvasEvents() {
    const canvas = document.getElementById('desmos-canvas');
    const readout = document.getElementById('desmos-coords-readout');
    if (!canvas || desmosEventsBound) return;
    desmosEventsBound = true;

    const getBounds = () => ({
        xmin: parseFloat(document.getElementById('desmos-xmin').value) || -10,
        xmax: parseFloat(document.getElementById('desmos-xmax').value) || 10,
        ymin: parseFloat(document.getElementById('desmos-ymin').value) || -6,
        ymax: parseFloat(document.getElementById('desmos-ymax').value) || 6
    });

    canvas.addEventListener('mousemove', (e) => {
        const rect = canvas.getBoundingClientRect();
        const mx = e.clientX - rect.left;
        const my = e.clientY - rect.top;
        const b = getBounds();
        const wx = b.xmin + (mx / (rect.width || 1)) * (b.xmax - b.xmin);
        const wy = b.ymax - (my / (rect.height || 1)) * (b.ymax - b.ymin);
        if (readout) readout.textContent = `x = ${wx.toFixed(2)}, y = ${wy.toFixed(2)}`;

        if (desmosPanState.dragging) {
            const dxWorld = ((mx - desmosPanState.startX) / (rect.width || 1)) * (desmosPanState.origXMax - desmosPanState.origXMin);
            const dyWorld = ((my - desmosPanState.startY) / (rect.height || 1)) * (desmosPanState.origYMax - desmosPanState.origYMin);
            document.getElementById('desmos-xmin').value = (desmosPanState.origXMin - dxWorld).toFixed(3);
            document.getElementById('desmos-xmax').value = (desmosPanState.origXMax - dxWorld).toFixed(3);
            document.getElementById('desmos-ymin').value = (desmosPanState.origYMin + dyWorld).toFixed(3);
            document.getElementById('desmos-ymax').value = (desmosPanState.origYMax + dyWorld).toFixed(3);
            renderDesmosPlot();
        }
    });

    canvas.addEventListener('mousedown', (e) => {
        const rect = canvas.getBoundingClientRect();
        const b = getBounds();
        desmosPanState = {
            dragging: true,
            startX: e.clientX - rect.left,
            startY: e.clientY - rect.top,
            origXMin: b.xmin,
            origXMax: b.xmax,
            origYMin: b.ymin,
            origYMax: b.ymax
        };
    });

    window.addEventListener('mouseup', () => {
        desmosPanState.dragging = false;
    });

    canvas.addEventListener('wheel', (e) => {
        e.preventDefault();
        const rect = canvas.getBoundingClientRect();
        const mx = (e.clientX - rect.left) / (rect.width || 1);
        const my = 1 - (e.clientY - rect.top) / (rect.height || 1);
        const b = getBounds();
        const factor = e.deltaY < 0 ? 0.82 : 1.22;
        const cx = b.xmin + mx * (b.xmax - b.xmin);
        const cy = b.ymin + my * (b.ymax - b.ymin);
        const nw = (b.xmax - b.xmin) * factor;
        const nh = (b.ymax - b.ymin) * factor;
        document.getElementById('desmos-xmin').value = (cx - mx * nw).toFixed(3);
        document.getElementById('desmos-xmax').value = (cx + (1 - mx) * nw).toFixed(3);
        document.getElementById('desmos-ymin').value = (cy - my * nh).toFixed(3);
        document.getElementById('desmos-ymax').value = (cy + (1 - my) * nh).toFixed(3);
        renderDesmosPlot();
    }, { passive: false });
}

// --- ВЕКТОРНЫЕ ДИАГРАММЫ ---

let diagramVectors = [];
let diagramChainMode = false;

function initEmptyDiagramVectors() {
    diagramVectors = [
        { label: 'V1', mag: 4, deg: 0, color: '#38bdf8' },
        { label: 'V2', mag: 3, deg: 90, color: '#22c55e' }
    ];
    renderDiagramVectorsList();
}

function clearDiagramVectors() {
    diagramVectors = [{ label: 'V1', mag: 0, deg: 0, color: '#38bdf8' }];
    renderDiagramVectorsList();
    drawPhasorDiagram();
}

function parseNumComma(val) {
    const n = parseFloat(String(val ?? '').replace(',', '.'));
    return Number.isFinite(n) ? n : 0;
}

function renderDiagramVectorsList() {
    const listEl = document.getElementById('diag-vectors-list');
    if (!listEl) return;
    listEl.innerHTML = '';

    diagramVectors.forEach((v, idx) => {
        const div = document.createElement('div');
        div.className = 'grid grid-cols-12 gap-1.5 items-center bg-[#121420] border border-gray-800 rounded-xl p-2 text-xs';

        div.innerHTML = `
            <input type="color" value="${v.color}" class="col-span-1 w-5 h-5 bg-transparent border-0 cursor-pointer" onchange="diagramVectors[${idx}].color=this.value;drawPhasorDiagram()">
            <input type="text" value="${String(v.label).replace(/"/g, '&quot;')}" placeholder="Имя" class="col-span-4 bg-[#1a1e2c] border border-gray-800 rounded-lg px-2 py-1 text-white font-mono text-[11px]" oninput="diagramVectors[${idx}].label=this.value;drawPhasorDiagram()">
            <input type="text" inputmode="decimal" value="${v.mag}" placeholder="Модуль" title="Модуль" class="col-span-3 bg-[#1a1e2c] border border-gray-800 rounded-lg px-2 py-1 text-white font-mono text-[11px]" oninput="diagramVectors[${idx}].mag=parseNumComma(this.value);drawPhasorDiagram()">
            <input type="text" inputmode="decimal" value="${v.deg}" placeholder="Угол°" title="Угол в градусах" class="col-span-3 bg-[#1a1e2c] border border-gray-800 rounded-lg px-2 py-1 text-cyan-300 font-mono text-[11px]" oninput="diagramVectors[${idx}].deg=parseNumComma(this.value);drawPhasorDiagram()">
            <button type="button" class="col-span-1 text-gray-500 hover:text-rose-400 text-center" onclick="diagramVectors.splice(${idx},1);if(!diagramVectors.length)initEmptyDiagramVectors();renderDiagramVectorsList();drawPhasorDiagram()">✕</button>
        `;
        listEl.appendChild(div);
    });
}

function addDiagramVector() {
    const palette = ['#38bdf8', '#22c55e', '#f59e0b', '#ec4899', '#a855f7'];
    diagramVectors.push({
        label: `V${diagramVectors.length + 1}`,
        mag: 3,
        deg: 0,
        color: palette[diagramVectors.length % palette.length]
    });
    renderDiagramVectorsList();
    drawPhasorDiagram();
}

function drawArrowSegment(ctx, x1, y1, x2, y2, color, lineWidth = 2.2) {
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = lineWidth;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    const angle = Math.atan2(y2 - y1, x2 - x1);
    const headLen = 10;
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - headLen * Math.cos(angle - Math.PI / 6), y2 - headLen * Math.sin(angle - Math.PI / 6));
    ctx.lineTo(x2 - headLen * Math.cos(angle + Math.PI / 6), y2 - headLen * Math.sin(angle + Math.PI / 6));
    ctx.closePath();
    ctx.fill();
}

function drawPhasorDiagram() {
    const canvas = document.getElementById('diagram-canvas');
    const summaryEl = document.getElementById('diag-summary-readout');
    if (!canvas) return;

    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(300, Math.round(rect.width) || 640);
    const h = Math.max(240, Math.round(rect.height) || 460);

    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);

    const ctx = canvas.getContext('2d');
    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.fillStyle = '#10131d';
    ctx.fillRect(0, 0, w, h);

    const cx = diagramChainMode ? w * 0.30 : w * 0.45;
    const cy = diagramChainMode ? h * 0.60 : h * 0.52;
    const scale = 32;

    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(20, cy);
    ctx.lineTo(w - 20, cy);
    ctx.moveTo(cx, h - 20);
    ctx.lineTo(cx, 20);
    ctx.stroke();

    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 12px monospace';
    ctx.fillText('+1', w - 38, cy - 8);
    ctx.fillText('+j', cx + 8, 30);
    ctx.fillText('-j', cx + 8, h - 26);

    let curX = cx;
    let curY = cy;
    let sumRe = 0;
    let sumIm = 0;

    diagramVectors.forEach((v, idx) => {
        const mag = parseNumComma(v.mag);
        const deg = parseNumComma(v.deg);
        const rad = deg * Math.PI / 180;
        const dx = mag * scale * Math.cos(rad);
        const dy = -mag * scale * Math.sin(rad);

        sumRe += mag * Math.cos(rad);
        sumIm += mag * Math.sin(rad);

        const startX = diagramChainMode ? curX : cx;
        const startY = diagramChainMode ? curY : cy;
        const endX = startX + dx;
        const endY = startY + dy;

        drawArrowSegment(ctx, startX, startY, endX, endY, v.color, 2.3);

        ctx.fillStyle = v.color;
        ctx.font = 'bold 11px monospace';
        ctx.fillText(`${v.label} (${mag}∠${deg}°)`, endX + 6, endY - 5);

        if (diagramChainMode) {
            ctx.fillStyle = '#e2e8f0';
            ctx.font = '11px monospace';
            ctx.fillText(`(${idx + 1})`, startX - 18, startY + 4);
            curX = endX;
            curY = endY;
        }
    });

    if (diagramChainMode && diagramVectors.length > 1) {
        drawArrowSegment(ctx, cx, cy, curX, curY, '#f8fafc', 2.8);
        ctx.fillStyle = '#f8fafc';
        ctx.font = 'bold 11px monospace';
        ctx.fillText(`Σ (${diagramVectors.length + 1})`, curX + 8, curY + 14);
    }

    const resMag = Math.hypot(sumRe, sumIm);
    const resDeg = (Math.atan2(sumIm, sumRe) * 180) / Math.PI;
    if (summaryEl) {
        summaryEl.textContent = `Сумма: ${resMag.toFixed(2)} ∠ ${resDeg.toFixed(1)}°`;
    }

    ctx.restore();
}

// --- ТАБЛИЦЫ И МЕНЮ ФУНКЦИЙ ---

let sheetState = {
    cols: 5,
    rows: [],
    activeCell: { r: 0, c: 0 }
};

const TABLE_FUNCTIONS_LIST = [
    { label: 'SUM(B1:E1)', desc: 'Сумма диапазона', template: '=SUM(B1:E1)' },
    { label: 'AVG(B1:E1)', desc: 'Среднее значение', template: '=AVG(B1:E1)' },
    { label: 'MIN(B1:E1)', desc: 'Минимум в диапазоне', template: '=MIN(B1:E1)' },
    { label: 'MAX(B1:E1)', desc: 'Максимум в диапазоне', template: '=MAX(B1:E1)' },
    { label: 'SQRT(x)', desc: 'Квадратный корень', template: '=SQRT(B1)' },
    { label: 'SIN(x)', desc: 'Синус (рад)', template: '=SIN(B1)' },
    { label: 'COS(x)', desc: 'Косинус (рад)', template: '=COS(B1)' },
    { label: 'TAN(x)', desc: 'Тангенс (рад)', template: '=TAN(B1)' },
    { label: 'ABS(x)', desc: 'Модуль числа', template: '=ABS(B1)' },
    { label: 'LOG10(x)', desc: 'Десятичный логарифм', template: '=LOG10(B1)' },
    { label: 'EXP(x)', desc: 'Экспонента e^x', template: '=EXP(B1)' }
];

function colIndexToLetter(c) {
    return String.fromCharCode(65 + c);
}

function initEmptySheet() {
    sheetState.cols = 5;
    sheetState.rows = Array.from({ length: 6 }, () => new Array(5).fill(''));
    sheetState.activeCell = { r: 0, c: 0 };
}

function addSheetRow() {
    sheetState.rows.push(new Array(sheetState.cols).fill(''));
    renderSheetGrid();
}

function addSheetCol() {
    if (sheetState.cols >= 10) return;
    sheetState.cols += 1;
    sheetState.rows = sheetState.rows.map(r => [...r, '']);
    renderSheetGrid();
}

function clearSheetGrid() {
    initEmptySheet();
    renderSheetGrid();
}

function renderTableFunctionsMenu() {
    const menu = document.getElementById('table-functions-dropdown');
    if (!menu) return;
    menu.innerHTML = '';

    TABLE_FUNCTIONS_LIST.forEach(fn => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'w-full text-left px-3 py-2 rounded-xl hover:bg-[#1e2438] flex items-center justify-between gap-2 transition-colors';
        btn.innerHTML = `
            <span class="font-mono text-xs text-indigo-300 font-semibold">${fn.label}</span>
            <span class="text-[11px] text-gray-400">${fn.desc}</span>
        `;
        btn.onmousedown = (e) => {
            e.preventDefault();
            insertFunctionIntoActiveCell(fn.template);
        };
        menu.appendChild(btn);
    });
}

function toggleTableFunctionsMenu(e) {
    if (e) e.stopPropagation();
    renderTableFunctionsMenu();
    const menu = document.getElementById('table-functions-dropdown');
    if (menu) menu.classList.toggle('hidden');
}

document.addEventListener('mousedown', (e) => {
    const menu = document.getElementById('table-functions-dropdown');
    const btn = document.getElementById('btn-table-functions');
    if (!menu || menu.classList.contains('hidden')) return;
    if (!menu.contains(e.target) && (!btn || !btn.contains(e.target))) {
        menu.classList.add('hidden');
    }
});

function selectSheetCell(rIdx, cIdx) {
    sheetState.activeCell = { r: rIdx, c: cIdx };
    const container = document.getElementById('sheet-grid-container');
    if (!container) return;
    container.querySelectorAll('td[data-cell-td]').forEach(td => {
        const tr = Number(td.getAttribute('data-r'));
        const tc = Number(td.getAttribute('data-c'));
        const active = (tr === rIdx && tc === cIdx);
        td.classList.toggle('border-indigo-500', active);
        td.classList.toggle('ring-2', active);
        td.classList.toggle('ring-indigo-500/60', active);
        td.classList.toggle('bg-indigo-950/25', active);
        td.classList.toggle('border-gray-800', !active);
    });
}

function insertFunctionIntoActiveCell(template) {
    const { r, c } = sheetState.activeCell || { r: 0, c: 0 };
    const safeR = Math.max(0, Math.min(sheetState.rows.length - 1, r));
    const safeC = Math.max(0, Math.min(sheetState.cols - 1, c));
    if (!sheetState.rows[safeR]) sheetState.rows[safeR] = new Array(sheetState.cols).fill('');

    const inputEl = document.querySelector(`#sheet-grid-container input[data-r="${safeR}"][data-c="${safeC}"]`);
    const current = inputEl ? String(inputEl.value ?? '').trim() : String(sheetState.rows[safeR][safeC] ?? '').trim();

    let nextFormula = template;
    if (current.startsWith('=') && current.length > 1) {
        nextFormula = `${current} + ${template.slice(1)}`;
    }

    sheetState.rows[safeR][safeC] = nextFormula;
    const menu = document.getElementById('table-functions-dropdown');
    if (menu) menu.classList.add('hidden');

    renderSheetGrid();
    const freshInput = document.querySelector(`#sheet-grid-container input[data-r="${safeR}"][data-c="${safeC}"]`);
    if (freshInput) {
        freshInput.focus();
    }
}

function evalTableArithmetic(expr) {
    const s = String(expr || '').replace(/\s+/g, '');
    if (!s) return NaN;
    let pos = 0;

    function peek() { return s[pos] || ''; }
    function consume() { return s[pos++] || ''; }

    function parseExpr() {
        let v = parseTerm();
        while (peek() === '+' || peek() === '-') {
            const op = consume();
            const rhs = parseTerm();
            v = op === '+' ? v + rhs : v - rhs;
        }
        return v;
    }

    function parseTerm() {
        let v = parsePow();
        while (peek() === '*' || peek() === '/') {
            const op = consume();
            const rhs = parsePow();
            v = op === '*' ? v * rhs : (rhs === 0 ? NaN : v / rhs);
        }
        return v;
    }

    function parsePow() {
        let b = parseUnary();
        if (peek() === '^') {
            consume();
            b = Math.pow(b, parsePow());
        }
        return b;
    }

    function parseUnary() {
        if (peek() === '+') { consume(); return parseUnary(); }
        if (peek() === '-') { consume(); return -parseUnary(); }
        return parsePrimary();
    }

    function parsePrimary() {
        if (peek() === '(') {
            consume();
            const v = parseExpr();
            if (peek() === ')') consume();
            return v;
        }
        if (/[0-9.]/.test(peek())) {
            let numStr = '';
            while (/[0-9.]/.test(peek())) numStr += consume();
            const n = Number(numStr);
            return Number.isFinite(n) ? n : NaN;
        }
        return NaN;
    }

    const ans = parseExpr();
    return pos === s.length ? ans : NaN;
}

function expandRangeRefs(expr, visited) {
    return expr.replace(/\b(SUM|AVG|AVERAGE|MIN|MAX)\(([A-J]\d+):([A-J]\d+)\)/gi, (_, fnName, startRef, endRef) => {
        const c1 = startRef.charCodeAt(0) - 65;
        const r1 = parseInt(startRef.slice(1), 10) - 1;
        const c2 = endRef.charCodeAt(0) - 65;
        const r2 = parseInt(endRef.slice(1), 10) - 1;

        const vals = [];
        for (let r = Math.min(r1, r2); r <= Math.max(r1, r2); r++) {
            for (let c = Math.min(c1, c2); c <= Math.max(c1, c2); c++) {
                const refKey = `${colIndexToLetter(c)}${r + 1}`;
                const v = evalSheetCell(refKey, new Set(visited));
                if (typeof v === 'number' && isFinite(v)) vals.push(v);
            }
        }
        if (!vals.length) return '0';
        const upperFn = fnName.toUpperCase();
        if (upperFn === 'SUM') return String(vals.reduce((a, b) => a + b, 0));
        if (upperFn === 'AVG' || upperFn === 'AVERAGE') return String(vals.reduce((a, b) => a + b, 0) / vals.length);
        if (upperFn === 'MIN') return String(Math.min(...vals));
        if (upperFn === 'MAX') return String(Math.max(...vals));
        return '0';
    });
}

function evalMathFunctionsInTable(expr) {
    let out = expr;
    const fnNames = ['SQRT', 'SIN', 'COS', 'TAN', 'ABS', 'LOG10', 'LG', 'EXP', 'LOG', 'LN'];
    let guard = 0;
    while (guard++ < 30) {
        let changed = false;
        for (const fn of fnNames) {
            const re = new RegExp(`\\b${fn}\\(([^()]+)\\)`, 'i');
            const m = out.match(re);
            if (m) {
                const argNum = evalTableArithmetic(m[1]);
                let res = NaN;
                const low = fn.toLowerCase();
                if (low === 'sqrt') res = Math.sqrt(argNum);
                else if (low === 'sin') res = Math.sin(argNum);
                else if (low === 'cos') res = Math.cos(argNum);
                else if (low === 'tan') res = Math.tan(argNum);
                else if (low === 'abs') res = Math.abs(argNum);
                else if (low === 'log10' || low === 'lg') res = Math.log10(argNum);
                else if (low === 'log' || low === 'ln') res = Math.log(argNum);
                else if (low === 'exp') res = Math.exp(argNum);
                out = out.slice(0, m.index) + (Number.isFinite(res) ? String(res) : 'NaN') + out.slice(m.index + m[0].length);
                changed = true;
                break;
            }
        }
        if (!changed) break;
    }
    return out;
}

function evalSheetCell(refOrRaw, visited = new Set()) {
    let raw = refOrRaw;
    if (/^[A-J]\d+$/i.test(String(refOrRaw).trim())) {
        const key = String(refOrRaw).trim().toUpperCase();
        if (visited.has(key)) return 0;
        visited.add(key);
        const col = key.charCodeAt(0) - 65;
        const row = parseInt(key.slice(1), 10) - 1;
        raw = (sheetState.rows[row] && sheetState.rows[row][col] !== undefined) ? sheetState.rows[row][col] : '';
    }

    const str = String(raw ?? '').trim();
    if (!str.startsWith('=')) {
        const num = Number(str.replace(',', '.'));
        return str !== '' && !Number.isNaN(num) ? num : str;
    }

    let formula = str.slice(1).trim().replace(/,/g, '.');
    formula = expandRangeRefs(formula, visited);

    formula = formula.replace(/\b([A-J])(\d+)\b/gi, (_, colLet, rowNumStr) => {
        const key = `${colLet.toUpperCase()}${rowNumStr}`;
        if (visited.has(key)) return '0';
        const v = evalSheetCell(key, new Set(visited));
        return typeof v === 'number' && isFinite(v) ? String(v) : '0';
    });

    formula = evalMathFunctionsInTable(formula);
    const result = evalTableArithmetic(formula);
    if (typeof result === 'number' && isFinite(result)) {
        return Number(result.toFixed(4));
    }
    return '#ERR';
}

function refreshFormulaBadges() {
    const container = document.getElementById('sheet-grid-container');
    if (!container) return;
    sheetState.rows.forEach((rowArr, rIdx) => {
        for (let cIdx = 0; cIdx < sheetState.cols; cIdx++) {
            const rawVal = rowArr[cIdx] ?? '';
            const isFormula = String(rawVal).trim().startsWith('=');
            const badge = container.querySelector(`[data-formula-badge="${rIdx}-${cIdx}"]`);
            const td = container.querySelector(`td[data-r="${rIdx}"][data-c="${cIdx}"]`);
            if (isFormula) {
                const displayVal = evalSheetCell(`${colIndexToLetter(cIdx)}${rIdx + 1}`);
                if (badge) {
                    badge.textContent = `= ${displayVal}`;
                    badge.classList.remove('hidden');
                }
                if (td) td.classList.add('bg-emerald-950/20');
            } else {
                if (badge) {
                    badge.textContent = '';
                    badge.classList.add('hidden');
                }
                if (td) td.classList.remove('bg-emerald-950/20');
            }
        }
    });
}

function renderSheetGrid() {
    const container = document.getElementById('sheet-grid-container');
    if (!container) return;

    let htmlStr = '<table class="w-full border-collapse text-xs font-mono"><thead><tr class="bg-[#171b28] text-gray-400">';
    htmlStr += '<th class="border border-gray-800 px-2 py-1.5 w-10 text-center">#</th>';
    for (let c = 0; c < sheetState.cols; c++) {
        htmlStr += `<th class="border border-gray-800 px-2 py-1.5 text-center">${colIndexToLetter(c)}</th>`;
    }
    htmlStr += '</tr></thead><tbody>';

    sheetState.rows.forEach((rowArr, rIdx) => {
        htmlStr += `<tr><td class="border border-gray-800 bg-[#171b28] text-gray-500 text-center px-2 py-1">${rIdx + 1}</td>`;
        for (let cIdx = 0; cIdx < sheetState.cols; cIdx++) {
            const rawVal = rowArr[cIdx] ?? '';
            const isFormula = String(rawVal).trim().startsWith('=');
            const isSelected = sheetState.activeCell && sheetState.activeCell.r === rIdx && sheetState.activeCell.c === cIdx;
            const displayVal = isFormula ? evalSheetCell(`${colIndexToLetter(cIdx)}${rIdx + 1}`) : '';
            htmlStr += `
                <td data-cell-td="1" data-r="${rIdx}" data-c="${cIdx}"
                    onclick="selectSheetCell(${rIdx}, ${cIdx})"
                    class="border ${isSelected ? 'border-indigo-500 ring-2 ring-indigo-500/60 bg-indigo-950/25' : 'border-gray-800'} p-0 min-w-[115px] ${isFormula ? 'bg-emerald-950/20' : ''}">
                    <input type="text"
                        value="${String(rawVal).replace(/"/g, '&quot;')}"
                        title="${colIndexToLetter(cIdx)}${rIdx + 1}"
                        data-r="${rIdx}" data-c="${cIdx}"
                        class="w-full bg-transparent px-2 py-1.5 text-white focus:outline-none focus:bg-[#1e2436]"
                        onmousedown="selectSheetCell(${rIdx}, ${cIdx})"
                        onfocus="selectSheetCell(${rIdx}, ${cIdx})"
                        oninput="onSheetCellCommit(${rIdx}, ${cIdx}, this.value); refreshFormulaBadges()"
                        onblur="onSheetCellCommit(${rIdx}, ${cIdx}, this.value); refreshFormulaBadges()"
                        onkeydown="if(event.key==='Enter'){this.blur();}"
                    />
                    <div data-formula-badge="${rIdx}-${cIdx}" class="${isFormula ? '' : 'hidden'} px-2 pb-1 text-[10px] text-emerald-300 select-none">${isFormula ? '= ' + displayVal : ''}</div>
                </td>
            `;
        }
        htmlStr += '</tr>';
    });

    htmlStr += '</tbody></table>';
    container.innerHTML = htmlStr;
}

function onSheetCellCommit(rIdx, cIdx, val) {
    if (!sheetState.rows[rIdx]) return;
    sheetState.rows[rIdx][cIdx] = val;
}

function exportSheetCsv() {
    const csvLines = sheetState.rows.map((rowArr, rIdx) => {
        return Array.from({ length: sheetState.cols }, (_, cIdx) => {
            const raw = rowArr[cIdx] ?? '';
            const val = String(raw).trim().startsWith('=')
                ? evalSheetCell(`${colIndexToLetter(cIdx)}${rIdx + 1}`)
                : raw;
            const escaped = String(val ?? '').replace(/"/g, '""');
            return `"${escaped}"`;
        }).join(',');
    });
    const blob = new Blob([csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'CircuitMaster-Table.csv';
    a.click();
    URL.revokeObjectURL(url);
}

// ==========================================
// РАЗДЕЛ «УЧЕБНИКИ» (PDF ИЗ ПАПКИ add/)
// ==========================================

const TEXTBOOKS = [
    {
        title: 'Электротехника и электроника',
        author: 'М.Я. Воронин, А.П. Горбачев, И.Н. Карманов, А.В. Кошелев, И.В. Лесных, М.Ф. Носков',
        description: 'Учебное пособие для студентов вуза.',
        file: 'add/Воронин_М_Я_и_др_Электротехника_и_электроника_2010.pdf'
    },
    {
        title: 'Общая электротехника',
        author: 'Третьяк Г.М., Тихонов Ю.Б.',
        description: 'Учебное пособие для студентов вуза.',
        file: 'add/g_m_tretjak_ju_b_tikhonov_obshchaja_ehlektrotekhnika_i_ehlektronika.pdf'
    },
    {
        title: 'Основы Электроники',
        author: 'А. В. КИРИЛЛОВ, А. В. КОСТЫЛЕВ, Н. Д. ЯСЕНЕВ',
        description: 'Учебное пособие для студентов вуза.',
        file: 'add/978-5-7996-3531-2_2022.pdf'
    },
    {
        title: 'ЭЛЕКТРОТЕХНИКА И ЭЛЕКТРОНИКА',
        author: 'Н.А. Афанасьева, Л.П. Булат',
        description: 'Учебное пособие для студентов вуза.',
        file: 'add/1232.pdf'
    },
    {
        title: 'Электротехника и электроника',
        author: 'В. Г. Гуляев',
        description: 'Учебное пособие для студентов вуза.',
        file: 'add/872626.pdf'
    },
    {
        title: 'ЭЛЕКТРОТЕХНИКА С основами электроники',
        author: 'Ю . Г. Синдеев',
        description: 'Учебное пособие для студентов вуза.',
        file: 'add/text.pdf'
    }
];

let bookPdfDoc = null;
let bookCurrentPage = 1;
let bookRenderGen = 0;

function renderTextbooksList() {
    const listEl = document.getElementById('textbooks-list-view');
    if (!listEl) return;

    listEl.innerHTML = '';
    TEXTBOOKS.forEach((book, idx) => {
        const card = document.createElement('div');
        card.className = 'bg-[#1a1e2c] border border-gray-800/80 hover:border-indigo-500/50 p-6 rounded-2xl shadow-lg flex flex-col justify-between gap-4 transition-all';
        card.innerHTML = `
            <div class="space-y-2">
                <div class="flex items-center justify-between gap-2">
                    <span class="text-xs font-mono text-indigo-400 bg-indigo-500/10 px-2.5 py-1 rounded-lg border border-indigo-500/20">PDF</span>
                </div>
                <h3 class="font-bold text-gray-100 text-lg leading-snug">${book.title}</h3>
                <p class="text-sm text-indigo-400 font-medium">${book.author}</p>
                <p class="text-xs text-gray-400 leading-relaxed">${book.description}</p>
            </div>
            <button type="button" onclick="openTextbook(${idx})" class="w-full py-2.5 px-4 bg-indigo-600/25 hover:bg-indigo-600 text-indigo-200 hover:text-white rounded-xl text-xs font-semibold border border-indigo-500/30 transition-colors">
                Открыть книгу →
            </button>
        `;
        listEl.appendChild(card);
    });
}

function closeTextbookReader() {
    bookRenderGen++;
    bookPdfDoc = null;
    exitBookPageEditMode();
    document.getElementById('textbook-reader-view')?.classList.add('hidden');
    document.getElementById('textbooks-list-view')?.classList.remove('hidden');
}

function enterBookPageEditMode() {
    if (!bookPdfDoc) return;
    const editBtn = document.getElementById('btn-book-page-edit');
    const inputEl = document.getElementById('input-book-page-jump');
    if (!editBtn || !inputEl) return;

    inputEl.max = String(bookPdfDoc.numPages);
    inputEl.value = String(bookCurrentPage);
    editBtn.classList.add('hidden');
    inputEl.classList.remove('hidden');
    inputEl.focus();
    inputEl.select();
}

function exitBookPageEditMode() {
    const editBtn = document.getElementById('btn-book-page-edit');
    const inputEl = document.getElementById('input-book-page-jump');
    if (inputEl) inputEl.classList.add('hidden');
    if (editBtn) editBtn.classList.remove('hidden');
}

function jumpToBookPageFromInput() {
    const inputEl = document.getElementById('input-book-page-jump');
    if (!bookPdfDoc || !inputEl) {
        exitBookPageEditMode();
        return;
    }

    let target = parseInt(inputEl.value, 10);
    if (Number.isNaN(target)) {
        exitBookPageEditMode();
        return;
    }

    target = Math.max(1, Math.min(bookPdfDoc.numPages, target));
    exitBookPageEditMode();

    if (target !== bookCurrentPage) {
        bookCurrentPage = target;
        renderBookPage(bookCurrentPage);
    }
}

async function openTextbook(index) {
    const book = TEXTBOOKS[index];
    if (!book) return;

    const gen = ++bookRenderGen;
    bookPdfDoc = null;
    bookCurrentPage = 1;

    document.getElementById('textbooks-list-view')?.classList.add('hidden');
    document.getElementById('textbook-reader-view')?.classList.remove('hidden');

    document.getElementById('book-reader-title').textContent = book.title;
    document.getElementById('book-reader-subtitle').textContent = book.author;

    const safeUrl = encodeURI(book.file);
    const directLink = document.getElementById('book-direct-link');
    if (directLink) directLink.href = safeUrl;

    const statusEl = document.getElementById('book-slide-status');
    const canvas = document.getElementById('book-pdf-canvas');
    const prevBtn = document.getElementById('btn-book-prev-page');
    const nextBtn = document.getElementById('btn-book-next-page');
    const counterEl = document.getElementById('book-page-counter');
    const editBtn = document.getElementById('btn-book-page-edit');
    const totalEl = document.getElementById('book-total-pages');

    exitBookPageEditMode();
    if (prevBtn) prevBtn.disabled = true;
    if (nextBtn) nextBtn.disabled = true;
    if (editBtn) editBtn.textContent = '0';
    if (totalEl) totalEl.textContent = '0';
    if (counterEl && !editBtn && !totalEl) counterEl.textContent = 'Страница 0 из 0';
    if (canvas) canvas.classList.add('hidden');
    if (statusEl) {
        statusEl.textContent = 'Загрузка PDF-книги...';
        statusEl.className = 'text-xs text-indigo-400 py-2 text-center';
        statusEl.classList.remove('hidden');
    }

    try {
        const resp = await fetch(safeUrl, { cache: 'no-store' });
        if (gen !== bookRenderGen) return;
        if (!resp.ok) {
            throw new Error(`HTTP ${resp.status} — проверь имя файла в ${book.file}`);
        }

        const pdfBytes = await resp.arrayBuffer();
        if (gen !== bookRenderGen) return;

        const lib = await ensurePdfJs();
        if (gen !== bookRenderGen) return;

        if (!lib) {
            // Запасной вариант через встроенный просмотрщик браузера, если CDN PDF.js недоступен
            const container = document.getElementById('book-slide-container');
            let frame = document.getElementById('book-native-frame');
            if (!frame && container) {
                frame = document.createElement('iframe');
                frame.id = 'book-native-frame';
                frame.className = 'w-full h-[65vh] rounded-xl border border-gray-800 bg-white';
                container.appendChild(frame);
            }
            if (frame) {
                frame.src = safeUrl;
                frame.classList.remove('hidden');
            }
            if (statusEl) statusEl.classList.add('hidden');
            return;
        }

        const nativeFrame = document.getElementById('book-native-frame');
        if (nativeFrame) nativeFrame.classList.add('hidden');

        try {
            bookPdfDoc = await lib.getDocument({ data: pdfBytes }).promise;
        } catch (_) {
            bookPdfDoc = await lib.getDocument({ data: pdfBytes, disableWorker: true }).promise;
        }

        if (gen !== bookRenderGen) return;
        await renderBookPage(bookCurrentPage, gen);
    } catch (err) {
        if (gen !== bookRenderGen) return;
        console.error('Ошибка открытия книги:', err);
        if (statusEl) {
            statusEl.textContent = `Не удалось открыть ${book.file}: ${err.message || err}`;
            statusEl.className = 'text-xs text-rose-400 py-2 text-center';
            statusEl.classList.remove('hidden');
        }
    }
}

async function renderBookPage(num, expectedGen = bookRenderGen) {
    if (!bookPdfDoc || expectedGen !== bookRenderGen) return;

    const statusEl = document.getElementById('book-slide-status');
    const canvas = document.getElementById('book-pdf-canvas');
    const prevBtn = document.getElementById('btn-book-prev-page');
    const nextBtn = document.getElementById('btn-book-next-page');
    const counterEl = document.getElementById('book-page-counter');
    const editBtn = document.getElementById('btn-book-page-edit');
    const totalEl = document.getElementById('book-total-pages');

    try {
        const page = await bookPdfDoc.getPage(num);
        if (expectedGen !== bookRenderGen) return;

        const scale = window.innerWidth < 768 ? 1.25 : 1.5;
        const viewport = page.getViewport({ scale });

        const ctx = canvas.getContext('2d');
        canvas.height = viewport.height;
        canvas.width = viewport.width;

        await page.render({ canvasContext: ctx, viewport }).promise;
        if (expectedGen !== bookRenderGen) return;

        if (statusEl) statusEl.classList.add('hidden');
        canvas.classList.remove('hidden');

        if (editBtn) editBtn.textContent = String(num);
        if (totalEl) totalEl.textContent = String(bookPdfDoc.numPages);
        if (counterEl && !editBtn && !totalEl) counterEl.textContent = `Страница ${num} из ${bookPdfDoc.numPages}`;
        if (prevBtn) prevBtn.disabled = num <= 1;
        if (nextBtn) nextBtn.disabled = num >= bookPdfDoc.numPages;
    } catch (err) {
        if (expectedGen !== bookRenderGen) return;
        if (statusEl) {
            statusEl.textContent = `Ошибка отрисовки страницы №${num}: ${err.message || err}`;
            statusEl.className = 'text-xs text-rose-400 py-2 text-center';
            statusEl.classList.remove('hidden');
        }
    }
}

function prevBookPage() {
    if (bookPdfDoc && bookCurrentPage > 1) {
        bookCurrentPage--;
        renderBookPage(bookCurrentPage);
    }
}

function nextBookPage() {
    if (bookPdfDoc && bookCurrentPage < bookPdfDoc.numPages) {
        bookCurrentPage++;
        renderBookPage(bookCurrentPage);
    }
}

document.addEventListener('DOMContentLoaded', () => {
    renderTextbooksList();

    const editBtn = document.getElementById('btn-book-page-edit');
    const inputEl = document.getElementById('input-book-page-jump');

    editBtn?.addEventListener('click', enterBookPageEditMode);

    inputEl?.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            jumpToBookPageFromInput();
        } else if (e.key === 'Escape') {
            e.preventDefault();
            exitBookPageEditMode();
        }
    });

    inputEl?.addEventListener('blur', () => {
        if (inputEl && !inputEl.classList.contains('hidden')) {
            jumpToBookPageFromInput();
        }
    });
});

// --- ГЛАВНАЯ: КОНВЕРТЕР ПРИСТАВОК СИ ---
    const siPrefixes = [
        { symbol: 'Г', name: 'гига (10⁹)', factor: 1e9 },
        { symbol: 'М', name: 'мега (10⁶)', factor: 1e6 },
        { symbol: 'к', name: 'кило (10³)', factor: 1e3 },
        { symbol: '',  name: 'без приставки (10⁰)', factor: 1 },
        { symbol: 'м', name: 'милли (10⁻³)', factor: 1e-3 },
        { symbol: 'мк', name: 'микро (10⁻⁶)', factor: 1e-6 },
        { symbol: 'н', name: 'нано (10⁻⁹)', factor: 1e-9 },
        { symbol: 'п', name: 'пико (10⁻¹²)', factor: 1e-12 }
    ];

    const siFrom = document.getElementById('si-from');
    const siTo = document.getElementById('si-to');
    const siVal = document.getElementById('si-val');
    const siUnit = document.getElementById('si-unit');
    const siResult = document.getElementById('si-result');

    function updateSiConverter() {
        if (!siFrom || !siTo || !siVal || !siUnit || !siResult) return;
        const val = parseFloat(siVal.value);
        if (isNaN(val)) {
            siResult.textContent = 'Введите числовое значение';
            return;
        }
        const fromFactor = parseFloat(siFrom.value);
        const toFactor = parseFloat(siTo.value);
        const unit = siUnit.value;
        const fromSym = siFrom.options[siFrom.selectedIndex]?.dataset.sym || '';
        const toSym = siTo.options[siTo.selectedIndex]?.dataset.sym || '';

        const converted = (val * fromFactor) / toFactor;
        const formatted = Number.isFinite(converted)
            ? (Math.abs(converted) >= 1e6 || (Math.abs(converted) > 0 && Math.abs(converted) < 1e-4)
                ? converted.toExponential(4)
                : Number(converted.toPrecision(7)).toString())
            : 'Ошибка';

        siResult.textContent = `${val} ${fromSym}${unit} = ${formatted} ${toSym}${unit}`;
    }

    if (siFrom && siTo) {
        siPrefixes.forEach((p, idx) => {
            const optFrom = document.createElement('option');
            optFrom.value = p.factor;
            optFrom.textContent = p.name;
            optFrom.dataset.sym = p.symbol;
            if (idx === 3) optFrom.selected = true;
            siFrom.appendChild(optFrom);

            const optTo = document.createElement('option');
            optTo.value = p.factor;
            optTo.textContent = p.name;
            optTo.dataset.sym = p.symbol;
            if (idx === 4) optTo.selected = true;
            siTo.appendChild(optTo);
        });

        [siVal, siFrom, siTo, siUnit].forEach(el => {
            el?.addEventListener('input', updateSiConverter);
            el?.addEventListener('change', updateSiConverter);
        });
        updateSiConverter();
    };
    // ==========================================
// ГЛАВНАЯ: КОНВЕРТЕР ПРИСТАВОК СИ И СТЕПЕНЕЙ 10
// ==========================================
const MAIN_PREFIX_LIST = [
    { key: 'Т',  name: 'тера',  symbol: 'Т',  exp: 12,  factor: 1e12 },
    { key: 'Г',  name: 'гига',  symbol: 'Г',  exp: 9,   factor: 1e9 },
    { key: 'М',  name: 'мега',  symbol: 'М',  exp: 6,   factor: 1e6 },
    { key: 'к',  name: 'кило',  symbol: 'к',  exp: 3,   factor: 1e3 },
    { key: 'г',  name: 'гекто', symbol: 'г',  exp: 2,   factor: 1e2 },
    { key: 'да', name: 'дека',  symbol: 'да', exp: 1,   factor: 1e1 },
    { key: '',   name: 'баз.',  symbol: '',   exp: 0,   factor: 1 },
    { key: 'д',  name: 'деци',  symbol: 'д',  exp: -1,  factor: 1e-1 },
    { key: 'с',  name: 'санти', symbol: 'с',  exp: -2,  factor: 1e-2 },
    { key: 'м',  name: 'милли', symbol: 'м',  exp: -3,  factor: 1e-3 },
    { key: 'мк', name: 'микро', symbol: 'мк', exp: -6,  factor: 1e-6 },
    { key: 'н',  name: 'нано',  symbol: 'н',  exp: -9,  factor: 1e-9 },
    { key: 'п',  name: 'пико',  symbol: 'п',  exp: -12, factor: 1e-12 }
];

function formatMainExp10(exp) {
    return `10<sup>${exp}</sup>`;
}

function formatMainNumber(val) {
    if (!Number.isFinite(val)) return '—';
    if (val === 0) return '0';
    const abs = Math.abs(val);
    if (abs >= 1e6 || abs < 1e-4) {
        return val.toExponential(4).replace(/\.0+e/, 'e').replace(/(\.\d*?[1-9])0+e/, '$1e');
    }
    return Number(val.toPrecision(6)).toString();
}

function formatMainUnitLabel(prefixObj, baseUnit) {
    const base = baseUnit === 'баз' ? '' : baseUnit;
    if (!prefixObj.symbol) {
        return base || 'ед.';
    }
    return `${prefixObj.symbol}${base}`;
}

function populateMainPrefixSelects() {
    const baseSelect = document.getElementById('main-conv-base');
    const fromSelect = document.getElementById('main-conv-from');
    const toSelect = document.getElementById('main-conv-to');
    if (!baseSelect || !fromSelect || !toSelect) return;

    const baseUnit = baseSelect.value;
    const prevFrom = fromSelect.value || 'к';
    const prevTo = toSelect.value || 'М';

    const optionsHtml = MAIN_PREFIX_LIST.map((p) => {
        const unitStr = formatMainUnitLabel(p, baseUnit);
        const expStr = p.exp >= 0 ? `10^${p.exp}` : `10^${p.exp}`;
        return `<option value="${p.key}">${p.name} (${unitStr}) • ${expStr}</option>`;
    }).join('');

    fromSelect.innerHTML = optionsHtml;
    toSelect.innerHTML = optionsHtml;

    fromSelect.value = MAIN_PREFIX_LIST.some((p) => p.key === prevFrom) ? prevFrom : 'к';
    toSelect.value = MAIN_PREFIX_LIST.some((p) => p.key === prevTo) ? prevTo : 'М';

    updateMainPrefixConverter();
}

function swapMainPrefixUnits() {
    const fromSelect = document.getElementById('main-conv-from');
    const toSelect = document.getElementById('main-conv-to');
    if (!fromSelect || !toSelect) return;
    const tmp = fromSelect.value;
    fromSelect.value = toSelect.value;
    toSelect.value = tmp;
    updateMainPrefixConverter();
}

function updateMainPrefixConverter() {
    const valInput = document.getElementById('main-conv-val');
    const baseSelect = document.getElementById('main-conv-base');
    const fromSelect = document.getElementById('main-conv-from');
    const toSelect = document.getElementById('main-conv-to');
    const resEl = document.getElementById('main-conv-result');
    const powEl = document.getElementById('main-conv-powers');
    if (!valInput || !baseSelect || !fromSelect || !toSelect || !resEl || !powEl) return;

    const val = parseFloat(String(valInput.value).replace(',', '.'));
    const baseUnit = baseSelect.value;
    const fromObj = MAIN_PREFIX_LIST.find((p) => p.key === fromSelect.value) || MAIN_PREFIX_LIST.find(p => p.key === 'к');
    const toObj = MAIN_PREFIX_LIST.find((p) => p.key === toSelect.value) || MAIN_PREFIX_LIST.find(p => p.key === 'М');

    if (Number.isNaN(val)) {
        resEl.textContent = 'Введите числовое значение';
        powEl.innerHTML = `Степени 10: из ${formatMainExp10(fromObj.exp)} в ${formatMainExp10(toObj.exp)}`;
        return;
    }

    const baseVal = val * fromObj.factor;
    const converted = baseVal / toObj.factor;
    const relExp = fromObj.exp - toObj.exp;

    const fromLabel = formatMainUnitLabel(fromObj, baseUnit);
    const toLabel = formatMainUnitLabel(toObj, baseUnit);

    resEl.textContent = `${formatMainNumber(val)} ${fromLabel} = ${formatMainNumber(converted)} ${toLabel}`;
    powEl.innerHTML = `Степени 10: из ${formatMainExp10(fromObj.exp)} в ${formatMainExp10(toObj.exp)} (множитель: ${formatMainExp10(relExp)})`;
}

document.addEventListener('DOMContentLoaded', () => {
    populateMainPrefixSelects();
});
// ==========================================
// РАЗДЕЛ «ЗАДАЧКИ И ТЕСТЫ»
// ==========================================
const TEST_CHAPTERS = [
    {
        id: 'part1_par1',
        badge: 'Часть I • § 1 (пункты 1.1–1.3)',
        title: 'Основные понятия, преобразование схем и расчет цепей постоянного тока',
        description: '12 базовых вопросов (по 3 варианта формулировки на каждое задание • итого 36 вопросов в банке).',
        available: true,
        questions: [
            {
                id: 1,
                topic: 'Пункт 1.1 • Основные электрические величины',
                variants: [
                    {
                        q: 'Какая физическая величина характеризует способность сторонних сил и индуцированного электрического поля вынуждать перемещаться электрические заряды внутри источника?',
                        options: [
                            { text: 'Электродвижущая сила (ЭДС)', correct: true },
                            { text: 'Электрическое напряжение', correct: false },
                            { text: 'Электрический потенциал точки', correct: false },
                            { text: 'Электрическая проводимость', correct: false }
                        ]
                    },
                    {
                        q: 'Чем по своей физической природе электрическое напряжение между двумя точками проводника отличается от электродвижущей силы (ЭДС)?',
                        options: [
                            { text: 'Напряжение является разностью потенциалов двух точек цепи, а ЭДС характеризует работу сторонних сил по перемещению зарядов', correct: true },
                            { text: 'Напряжение измеряется в Вольтах, а ЭДС — в Амперах', correct: false },
                            { text: 'Напряжение существует только в цепях переменного тока, а ЭДС — только в цепях постоянного тока', correct: false },
                            { text: 'Напряжение всегда направлено противоположно току, а ЭДС — перпендикулярно ему', correct: false }
                        ]
                    },
                    {
                        q: 'Какой величине соответствует работа, совершаемая силами электрического поля по переносу единичного положительного заряда из рассматриваемой точки цепи в точку с нулевым потенциалом?',
                        options: [
                            { text: 'Потенциалу данной точки (φ)', correct: true },
                            { text: 'Силе электрического тока (I)', correct: false },
                            { text: 'Электродвижущей силе (E)', correct: false },
                            { text: 'Внутреннему сопротивлению источника (Rвн)', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 2,
                topic: 'Пункт 1.1 • Пассивные элементы цепи (R, L, C)',
                variants: [
                    {
                        q: 'В каком пассивном элементе электрической цепи происходит необратимое преобразование электрической энергии в тепловую или иные виды энергии?',
                        options: [
                            { text: 'В элементе, обладающем активным сопротивлением (резисторе)', correct: true },
                            { text: 'В идеальной катушке индуктивности', correct: false },
                            { text: 'В идеальном конденсаторе', correct: false },
                            { text: 'В идеальном источнике ЭДС', correct: false }
                        ]
                    },
                    {
                        q: 'Каким свойством обладают элементы электрической цепи, характеризуемые индуктивностью L и емкостью C?',
                        options: [
                            { text: 'Они способны запасать энергию в магнитном (L) и электрическом (C) полях без преобразования в другие виды энергии', correct: true },
                            { text: 'Они преобразуют электрическую энергию исключительно в механическую работу', correct: false },
                            { text: 'Они генерируют сторонние силы для поддержания постоянного тока', correct: false },
                            { text: 'Их вольт-амперные характеристики всегда являются нелинейными', correct: false }
                        ]
                    },
                    {
                        q: 'Какое соответствие между пассивным параметром элемента цепи, видом запасаемой энергии и единицей измерения в системе СИ является верным?',
                        options: [
                            { text: 'Ёмкость C — энергия электрического поля — Фарад (Ф)', correct: true },
                            { text: 'Индуктивность L — энергия электрического поля — Генри (Гн)', correct: false },
                            { text: 'Сопротивление R — энергия магнитного поля — Сименс (См)', correct: false },
                            { text: 'Проводимость G — энергия электрического поля — Ом', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 3,
                topic: 'Пункт 1.1 • ВАХ и идеальные источники',
                variants: [
                    {
                        q: 'Какая электрическая цепь называется линейной?',
                        options: [
                            { text: 'Цепь, состоящая только из элементов, вольт-амперные характеристики которых представляют собой прямые линии', correct: true },
                            { text: 'Цепь, в которой все элементы соединены исключительно последовательно в одну линию', correct: false },
                            { text: 'Цепь, содержащая хотя бы один элемент с параболической вольт-амперной характеристикой', correct: false },
                            { text: 'Цепь, в которой протекает только постоянный ток, не изменяющийся во времени', correct: false }
                        ]
                    },
                    {
                        q: 'Каковы значения внутреннего сопротивления Rвн для идеального источника ЭДС и идеального источника тока соответственно?',
                        options: [
                            { text: 'Для идеального источника ЭДС Rвн = 0, для идеального источника тока Rвн = ∞', correct: true },
                            { text: 'Для идеального источника ЭДС Rвн = ∞, для идеального источника тока Rвн = 0', correct: false },
                            { text: 'Для обоих идеальных источников Rвн = 0', correct: false },
                            { text: 'Для обоих идеальных источников Rвн = 1 Ом', correct: false }
                        ]
                    },
                    {
                        q: 'Что изменится в модели источника электрической энергии при переходе от идеального источника ЭДС к реальному источнику напряжения?',
                        options: [
                            { text: 'Появляется конечное внутреннее сопротивление Rвн, включенное последовательно с идеальным источником ЭДС', correct: true },
                            { text: 'Появляется бесконечная внутренняя проводимость Gвн = ∞', correct: false },
                            { text: 'Вольт-амперная характеристика источника становится нелинейной', correct: false },
                            { text: 'Напряжение на зажимах источника перестает зависеть от тока нагрузки', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 4,
                topic: 'Пункт 1.2 • Последовательное и параллельное соединение',
                variants: [
                    {
                        q: 'Какое условие обязательно выполняется для всех приёмников при их последовательном соединении?',
                        options: [
                            { text: 'Через все последовательно соединенные приемники протекает один и тот же электрический ток', correct: true },
                            { text: 'На всех последовательно соединенных приемниках поддерживается одинаковое напряжение', correct: false },
                            { text: 'Эквивалентное сопротивление участка меньше наименьшего из сопротивлений в цепи', correct: false },
                            { text: 'Начала всех элементов подключены к одному узлу, а концы — к другому', correct: false }
                        ]
                    },
                    {
                        q: 'Как определяется эквивалентная ёмкость Cэкв при последовательном и при параллельном соединении n конденсаторов?',
                        options: [
                            { text: 'При последовательном: 1/Cэкв = Σ(1/Ck); при параллельном: Cэкв = ΣCk', correct: true },
                            { text: 'При последовательном: Cэкв = ΣCk; при параллельном: 1/Cэкв = Σ(1/Ck)', correct: false },
                            { text: 'В обоих случаях эквивалентная емкость равна сумме емкостей всех конденсаторов', correct: false },
                            { text: 'При последовательном: Cэкв = ΠCk; при параллельном: Cэкв = ΣCk', correct: false }
                        ]
                    },
                    {
                        q: 'Какая величина является общей (одинаковой) для всех ветвей при параллельном соединении элементов электрической цепи?',
                        options: [
                            { text: 'Напряжение между двумя узлами, к которым подключены параллельные ветви', correct: true },
                            { text: 'Сила тока, протекающего через каждую из параллельных ветвей', correct: false },
                            { text: 'Мощность, рассеиваемая на каждом из параллельно включенных резисторов', correct: false },
                            { text: 'Алгебраическая сумма токов в каждой отдельной ветви', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 5,
                topic: 'Пункт 1.2 • Соединение и эквивалентность источников',
                variants: [
                    {
                        q: 'Почему в теории электрических цепей не допускается последовательное соединение двух идеальных источников тока с разными токами?',
                        options: [
                            { text: 'Значение тока в такой неразветвленной ветви оказывается противоречивым (неопределенным), что нарушает первый закон Кирхгофа', correct: true },
                            { text: 'Внутри источников возникает бесконечный ток короткого замыкания', correct: false },
                            { text: 'Эквивалентная проводимость такой цепи становится равной бесконечности', correct: false },
                            { text: 'Суммарное напряжение на зажимах цепи становится равным нулю', correct: false }
                        ]
                    },
                    {
                        q: 'Почему запрещено параллельное соединение идеальных источников напряжения с разными значениями ЭДС?',
                        options: [
                            { text: 'Напряжение между двумя общими узлами оказывается неопределенным (возникает режим короткого замыкания с бесконечным током)', correct: true },
                            { text: 'Суммарный ток во внешней цепи становится равным нулю', correct: false },
                            { text: 'Нарушается условие линейности вольт-амперной характеристики', correct: false },
                            { text: 'Внутренняя проводимость эквивалентного генератора обращается в нуль', correct: false }
                        ]
                    },
                    {
                        q: 'Как связаны параметры эквивалентных друг другу реального источника ЭДС (E0, R) и реального источника тока (I0, R)?',
                        options: [
                            { text: 'Ток источника тока равен I0 = E0 / R, а внутреннее сопротивление R сохраняется неизменным (включается параллельно)', correct: true },
                            { text: 'Ток источника тока равен I0 = E0 · R, а внутреннее сопротивление уменьшается вдвое', correct: false },
                            { text: 'ЭДС источника напряжения равна E0 = I0 / R, а сопротивление R исключается из схемы', correct: false },
                            { text: 'Преобразование возможно только при равенстве внутреннего сопротивления нулю', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 6,
                topic: 'Пункт 1.2 • Преобразование «звезда» ↔ «треугольник»',
                variants: [
                    {
                        q: 'В каком случае при расчете разветвленных электрических цепей прибегают к преобразованию соединения элементов «звездой» в «треугольник» или обратно?',
                        options: [
                            { text: 'Когда цепь содержит четыре или более узлов и не может быть сведена к простому смешанному соединению', correct: true },
                            { text: 'Когда цепь содержит только один контур без разветвлений', correct: false },
                            { text: 'Когда в цепи присутствуют исключительно идеальные источники тока', correct: false },
                            { text: 'Когда необходимо определить количество теплоты по закону Джоуля — Ленца', correct: false }
                        ]
                    },
                    {
                        q: 'По какой формуле рассчитывается сопротивление R12 стороны треугольника при эквивалентном преобразовании резистивной звезды (R1, R2, R3) в треугольник?',
                        options: [
                            { text: 'R12 = R1 + R2 + (R1 · R2) / R3', correct: true },
                            { text: 'R12 = (R1 · R2) / (R1 + R2 + R3)', correct: false },
                            { text: 'R12 = (R1 + R2 + R3) / R3', correct: false },
                            { text: 'R12 = R1 + R2 + R3', correct: false }
                        ]
                    },
                    {
                        q: 'Как определяется сопротивление луча R1 при обратном преобразовании треугольника резисторов (R12, R23, R31) в эквивалентную звезду?',
                        options: [
                            { text: 'Как отношение произведения двух прилегающих к узлу 1 сопротивлений треугольника к сумме всех трех сопротивлений: R1 = (R12 · R31) / (R12 + R23 + R31)', correct: true },
                            { text: 'Как сумма прилегающих к узлу 1 сопротивлений треугольника: R1 = R12 + R31', correct: false },
                            { text: 'Как отношение суммы всех сопротивлений треугольника к противолежащему сопротивлению: R1 = (R12 + R23 + R31) / R23', correct: false },
                            { text: 'Как среднее арифметическое всех сопротивлений треугольника: R1 = (R12 + R23 + R31) / 3', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 7,
                topic: 'Пункт 1.3 • Режим постоянного тока и базовые законы',
                variants: [
                    {
                        q: 'Как ведут себя идеальная катушка индуктивности и идеальный конденсатор в цепи установившегося постоянного тока?',
                        options: [
                            { text: 'Напряжение на катушке индуктивности равно нулю (закоротка), а ветвь с конденсатором равносильна разрыву цепи', correct: true },
                            { text: 'Катушка индуктивности представляет собой разрыв цепи, а конденсатор — короткое замыкание', correct: false },
                            { text: 'Оба элемента обладают бесконечным сопротивлением и полностью блокируют ток', correct: false },
                            { text: 'На катушке индуктивности выделяется максимальная тепловая мощность', correct: false }
                        ]
                    },
                    {
                        q: 'Почему в цепях установившегося постоянного тока при расчете пассивных участков учитываются только активные сопротивления?',
                        options: [
                            { text: 'Отсутствует явление самоиндукции (uL = 0), а ток заряда/разряда через емкость прекращается (iC = 0)', correct: true },
                            { text: 'Индуктивность и емкость при постоянном токе превращаются в идеальные источники ЭДС', correct: false },
                            { text: 'Закон Ома применим только к цепям, в которых физически отсутствуют катушки и конденсаторы', correct: false },
                            { text: 'При постоянном токе проводимость конденсатора становится равной бесконечности', correct: false }
                        ]
                    },
                    {
                        q: 'Какая формула выражает закон Джоуля — Ленца для определения количества теплоты Q, выделяющегося на участке цепи с сопротивлением R за время t?',
                        options: [
                            { text: 'Q = P · t = I² · R · t = U · I · t', correct: true },
                            { text: 'Q = I · R / t', correct: false },
                            { text: 'Q = U² · R · t', correct: false },
                            { text: 'Q = I · t / R', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 8,
                topic: 'Пункт 1.3 • Законы Кирхгофа',
                variants: [
                    {
                        q: 'Сколько независимых уравнений можно составить по первому и второму законам Кирхгофа для сложной цепи, содержащей m узлов и p ветвей без идеальных источников тока?',
                        options: [
                            { text: '(m − 1) уравнений по первому закону Кирхгофа и p − (m − 1) уравнений по второму закону Кирхгофа', correct: true },
                            { text: 'm уравнений по первому закону Кирхгофа и p уравнений по второму закону Кирхгофа', correct: false },
                            { text: 'p − (m − 1) уравнений по первому закону Кирхгофа и (m − 1) уравнений по второму закону Кирхгофа', correct: false },
                            { text: '(m + 1) уравнений по первому закону Кирхгофа и (p − m) уравнений по второму закону Кирхгофа', correct: false }
                        ]
                    },
                    {
                        q: 'О чем свидетельствует знак «минус» перед численным значением тока в ветви, полученным в результате решения системы уравнений по законам Кирхгофа?',
                        options: [
                            { text: 'Действительное направление тока в данной ветви противоположно условно выбранному при составлении уравнений', correct: true },
                            { text: 'При составлении системы уравнений была допущена алгебраическая ошибка в правиле знаков', correct: false },
                            { text: 'В данной ветви отсутствует источник электрической энергии', correct: false },
                            { text: 'Сопротивление данной ветви имеет отрицательное значение', correct: false }
                        ]
                    },
                    {
                        q: 'Какое правило знаков применяется при составлении уравнений по второму закону Кирхгофа для замкнутого контура?',
                        options: [
                            { text: 'Слагаемые I_k·R_k и E_k берутся со знаком «+», если направления тока и действия сторонних сил ЭДС совпадают с направлением обхода контура, и со знаком «−» — если противоположны', correct: true },
                            { text: 'Все ЭДС в контуре всегда берутся со знаком «+», а все падения напряжения I_k·R_k — со знаком «−»', correct: false },
                            { text: 'Знак ЭДС определяется исключительно по часовой стрелке независимо от выбранного направления обхода контура', correct: false },
                            { text: 'Токи, входящие в контур, берутся со знаком «+», а выходящие из контура — со знаком «−»', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 9,
                topic: 'Пункт 1.3 • Метод контурных токов (МКТ)',
                variants: [
                    {
                        q: 'Чему равно взаимное сопротивление R_ij двух независимых контуров в методе контурных токов, если оба контурных тока проходят через общую ветвь с сопротивлением R_общ в противоположных направлениях?',
                        options: [
                            { text: 'R_ij = −R_общ (берется со знаком «минус»)', correct: true },
                            { text: 'R_ij = +R_общ (берется со знаком «плюс»)', correct: false },
                            { text: 'R_ij = 0', correct: false },
                            { text: 'R_ij = 2 · R_общ', correct: false }
                        ]
                    },
                    {
                        q: 'Как определяется реальный ток в ветви, которая является общей для двух смежных независимых контуров в методе контурных токов?',
                        options: [
                            { text: 'Как алгебраическая сумма контурных токов, замыкающих эту ветвь (с учетом их направлений относительно выбранного направления тока ветви)', correct: true },
                            { text: 'Как среднее арифметическое контурных токов этих двух контуров', correct: false },
                            { text: 'Он всегда равен контурному току первого контура', correct: false },
                            { text: 'Как произведение контурных токов, деленное на сопротивление общей ветви', correct: false }
                        ]
                    },
                    {
                        q: 'Какое свойство характерно для матрицы сопротивлений R в матричной форме записи уравнений метода контурных токов (R · I^к = E^к)?',
                        options: [
                            { text: 'Симметрия относительно главной диагонали (R_ij = R_ji), при этом диагональные элементы R_ii всегда положительны', correct: true },
                            { text: 'Все внедиагональные элементы матрицы всегда равны нулю', correct: false },
                            { text: 'Диагональные элементы матрицы всегда отрицательны, а внедиагональные — положительны', correct: false },
                            { text: 'Определитель матрицы сопротивлений всегда равен нулю', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 10,
                topic: 'Пункт 1.3 • Метод узловых потенциалов (МУП)',
                variants: [
                    {
                        q: 'В каком случае применение метода узловых потенциалов (МУП) вычислительно эффективнее метода контурных токов (МКТ)?',
                        options: [
                            { text: 'Когда число независимых узлов (m − 1) в схеме меньше числа независимых контуров p − (m − 1)', correct: true },
                            { text: 'Когда в схеме имеется только один узел и множество контуров', correct: false },
                            { text: 'Когда все ветви схемы содержат только идеальные источники ЭДС без сопротивлений', correct: false },
                            { text: 'Когда схема представляет собой один неразветвленный контур', correct: false }
                        ]
                    },
                    {
                        q: 'Чему равна собственная проводимость G_kk узла k и взаимная проводимость G_kj между узлами k и j в системе уравнений метода узловых потенциалов?',
                        options: [
                            { text: 'G_kk равна сумме проводимостей всех ветвей, подключенных к узлу k (со знаком «+»); G_kj равна сумме проводимостей общих ветвей между узлами k и j, взятой со знаком «−»', correct: true },
                            { text: 'G_kk берется со знаком «−», а G_kj — со знаком «+»', correct: false },
                            { text: 'G_kk равна произведению проводимостей всех ветвей узла, а G_kj всегда равна нулю', correct: false },
                            { text: 'Обе величины рассчитываются как сумма сопротивлений соответствующих ветвей', correct: false }
                        ]
                    },
                    {
                        q: 'Как формируется правая часть уравнения (узловой ток I_k^у) для k-го узла в методе узловых потенциалов?',
                        options: [
                            { text: 'Как алгебраическая сумма токов короткого замыкания ветвей с ЭДС (±E_j / R_j) и токов источников тока (±I_j), подключенных к узлу k (направленные к узлу — со знаком «+», от узла — со знаком «−»)', correct: true },
                            { text: 'Как алгебраическая сумма всех ЭДС источников, подключенных к k-му узлу', correct: false },
                            { text: 'Как произведение собственной проводимости узла на потенциал базисного узла', correct: false },
                            { text: 'Узловой ток для всех независимых узлов всегда принимается равным нулю', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 11,
                topic: 'Пункт 1.3 • Метод эквивалентного генератора (МЭГ)',
                variants: [
                    {
                        q: 'В каких задачах анализа сложных электрических цепей наиболее целесообразно применять метод эквивалентного генератора?',
                        options: [
                            { text: 'Когда требуется определить ток только в одной выделенной ветви или исследовать его изменение при варьировании сопротивления этой ветви', correct: true },
                            { text: 'Когда необходимо одновременно найти токи и мощности во всех без исключения ветвях многоконтурной схемы', correct: false },
                            { text: 'Когда схема содержит нелинейные элементы с неизвестной вольт-амперной характеристикой', correct: false },
                            { text: 'Когда исследуемая ветвь содержит идеальный источник тока', correct: false }
                        ]
                    },
                    {
                        q: 'Как определяются параметры эквивалентного генератора — ЭДС E_эг и внутреннее сопротивление R_эг — по отношению к зажимам 1 и 2 исследуемой ветви?',
                        options: [
                            { text: 'E_эг равно напряжению холостого хода U_хх при размыкании исследуемой ветви, а R_эг равно отношению U_хх / I_кз (или входному сопротивлению пассивного двухполюсника при закороченных ЭДС)', correct: true },
                            { text: 'E_эг равно току короткого замыкания I_кз, а R_эг равно напряжению холостого хода U_хх', correct: false },
                            { text: 'E_эг равно сумме всех ЭДС схемы, а R_эг равно сумме всех сопротивлений схемы', correct: false },
                            { text: 'E_эг определяется при коротком замыкании ветви, а R_эг — при холостом ходе путем обрыва всех источников ЭДС', correct: false }
                        ]
                    },
                    {
                        q: 'По какой формуле вычисляется ток I_3 в исследуемой ветви с сопротивлением R_3 после замены остальной части схемы эквивалентным генератором с параметрами E_эг и R_эг?',
                        options: [
                            { text: 'I_3 = E_эг / (R_эг + R_3)', correct: true },
                            { text: 'I_3 = E_эг / (R_эг − R_3)', correct: false },
                            { text: 'I_3 = E_эг · (R_эг + R_3)', correct: false },
                            { text: 'I_3 = (E_эг · R_3) / R_эг', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 12,
                topic: 'Пункт 1.3 • Принцип и метод наложения',
                variants: [
                    {
                        q: 'В чем заключается сущность принципа наложения при расчете электрических цепей?',
                        options: [
                            { text: 'Ток или напряжение в любой ветви линейной цепи равны алгебраической сумме частичных токов или напряжений, вызванных действием каждого источника энергии в отдельности', correct: true },
                            { text: 'Мощность, выделяемая в резисторе от нескольких источников, равна сумме мощностей от каждого источника в отдельности', correct: false },
                            { text: 'Сопротивление всей цепи равно сумме сопротивлений, рассчитанных для каждого источника отдельно', correct: false },
                            { text: 'Принцип наложения применим к любым цепям, включая нелинейные цепи с диодами и транзисторами', correct: false }
                        ]
                    },
                    {
                        q: 'Как необходимо преобразовать остальные (неактивные в данном расчете) идеальные источники ЭДС и идеальные источники тока при расчете частичных токов методом наложения?',
                        options: [
                            { text: 'Идеальные источники ЭДС заменяются коротким замыканием (закорачиваются), а ветви с идеальными источниками тока размыкаются (обрываются)', correct: true },
                            { text: 'Идеальные источники ЭДС размыкаются, а идеальные источники тока закорачиваются', correct: false },
                            { text: 'И те, и другие идеальные источники заменяются коротким замыканием', correct: false },
                            { text: 'И те, и другие идеальные источники удаляются путем разрыва соответствующих ветвей', correct: false }
                        ]
                    },
                    {
                        q: 'Почему метод наложения нельзя напрямую использовать для вычисления мощности на резисторе как суммы мощностей от действия каждого источника по отдельности?',
                        options: [
                            { text: 'Потому что мощность является нелинейной (квадратичной) функцией тока или напряжения (P = I²R = U²/R), а принцип наложения справедлив только для линейных величин', correct: true },
                            { text: 'Потому что мощность в цепи постоянного тока всегда равна нулю', correct: false },
                            { text: 'Потому что при отключении источников меняется сопротивление резистора', correct: false },
                            { text: 'Потому что направление мощности зависит от выбора базисного узла', correct: false }
                        ]
                    }
                ]
            }
        ]
    },
    {
        id: 'part1_par2',
        badge: 'Часть I • § 2 (материалы 2_1–2_6)',
        title: 'Синусоидальные и несинусоидальные токи, резонансы, трансформаторы и фильтры',
        description: '18 теоретических вопросов по всему § 2 (по 3 варианта формулировки на каждое задание • итого 54 вопроса в банке).',
        available: true,
        questions: [
            {
                id: 1,
                topic: '2_1 • Гармонические колебания, период, частота и фаза',
                variants: [
                    {
                        q: 'Какой вид имеет гармонический закон изменения мгновенного значения силы тока и как связаны между собой угловая частота ω, период T и частота f?',
                        options: [
                            { text: '<i>i</i>(<i>t</i>) = <i>I</i><sub>m</sub> sin(ω<i>t</i> + ψ<sub>i</sub>), &nbsp; ω = 2π<i>f</i> = 2π / <i>T</i>, &nbsp; <i>f</i> = 1 / <i>T</i>', correct: true },
                            { text: '<i>i</i>(<i>t</i>) = <i>I</i><sub>m</sub> sin(ω<i>t</i> + ψ<sub>i</sub>), &nbsp; ω = π / <i>f</i>, &nbsp; <i>f</i> = 2<i>T</i>', correct: false },
                            { text: '<i>i</i>(<i>t</i>) = <i>I</i><sub>m</sub> cos(ω<i>t</i> + ψ<sub>i</sub>), &nbsp; ω = 1 / (2π<i>T</i>), &nbsp; <i>f</i> = <i>T</i> / 2', correct: false },
                            { text: '<i>i</i>(<i>t</i>) = <i>I</i><sub>m</sub> sin(<i>t</i> / ω + ψ<sub>i</sub>), &nbsp; ω = 2π<i>T</i>, &nbsp; <i>f</i> = 1 / ω', correct: false }
                        ]
                    },
                    {
                        q: 'Что называется полной фазой (фазовым углом) и начальной фазой синусоидальной величины, и по какому правилу определяют знак начальной фазы?',
                        options: [
                            { text: 'Полная фаза — аргумент α<sub>i</sub> = ω<i>t</i> + ψ<sub>i</sub>; начальная фаза ψ<sub>i</sub> — фаза при <i>t</i> = 0 (положительна, если <i>i</i>(0) &gt; 0, и откладывается влево на временной диаграмме)', correct: true },
                            { text: 'Полная фаза — всегда постоянная величина ψ<sub>i</sub>, а начальная фаза равна ω<i>t</i> при <i>t</i> = <i>T</i>', correct: false },
                            { text: 'Начальная фаза положительна всегда, когда мгновенное значение убывает при <i>t</i> = 0, и откладывается вправо', correct: false },
                            { text: 'Полная фаза измеряется в Герцах, а начальная фаза равна отношению <i>I</i><sub>m</sub> / <i>T</i>', correct: false }
                        ]
                    },
                    {
                        q: 'Как определяется угол сдвига фаз φ между синусоидальным напряжением <i>u</i>(<i>t</i>) = <i>U</i><sub>m</sub> sin(ω<i>t</i> + ψ<sub>u</sub>) и током <i>i</i>(<i>t</i>) = <i>I</i><sub>m</sub> sin(ω<i>t</i> + ψ<sub>i</sub>) и что означает знак φ?',
                        options: [
                            { text: 'φ = ψ<sub>u</sub> − ψ<sub>i</sub>: при φ &gt; 0 ток отстаёт от напряжения (на <i>L</i>), при φ &lt; 0 напряжение отстаёт от тока (на <i>C</i>), при φ = 0 они синфазны (на <i>R</i>)', correct: true },
                            { text: 'φ = ψ<sub>i</sub> − ψ<sub>u</sub>: при φ &gt; 0 ток всегда опережает напряжение на π/2 независимо от характера нагрузки', correct: false },
                            { text: 'φ = ψ<sub>u</sub> + ψ<sub>i</sub>: при φ = 0 величины находятся в противофазе (сдвиг на π)', correct: false },
                            { text: 'φ = ω(ψ<sub>u</sub> − ψ<sub>i</sub>): при φ &lt; 0 нагрузка носит строго индуктивный характер', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 2,
                topic: '2_1 • Действующее, среднее значения и коэффициент формы',
                variants: [
                    {
                        q: 'Какими формулами определяются действующее и среднее за полупериод значения синусоидального тока, а также коэффициент формы кривой <i>k</i><sub>f</sub>?',
                        options: [
                            { text: '<i>I</i> = <i>I</i><sub>m</sub> / √2, &nbsp; <i>I</i><sub>ср</sub> = (2/π)<i>I</i><sub>m</sub>, &nbsp; <i>k</i><sub>f</sub> = <i>I</i> / <i>I</i><sub>ср</sub> = π / (2√2) ≈ 1,11', correct: true },
                            { text: '<i>I</i> = <i>I</i><sub>m</sub> / 2, &nbsp; <i>I</i><sub>ср</sub> = <i>I</i><sub>m</sub> / √2, &nbsp; <i>k</i><sub>f</sub> = 2√2 / π ≈ 0,90', correct: false },
                            { text: '<i>I</i> = √2 · <i>I</i><sub>m</sub>, &nbsp; <i>I</i><sub>ср</sub> = (2/π)<i>I</i><sub>m</sub>, &nbsp; <i>k</i><sub>f</sub> = π / √2 ≈ 2,22', correct: false },
                            { text: '<i>I</i> = <i>I</i><sub>m</sub> / √2, &nbsp; <i>I</i><sub>ср</sub> = <i>I</i><sub>m</sub> / π, &nbsp; <i>k</i><sub>f</sub> = √2 ≈ 1,41', correct: false }
                        ]
                    },
                    {
                        q: 'Какой физический смысл вкладывается в понятие действующего значения переменного тока и через какой интеграл оно вычисляется в общем случае?',
                        options: [
                            { text: 'Действующее значение равно такому постоянному току, который за период <i>T</i> производит ту же работу (выделяет ту же теплоту): <i>I</i> = √( (1/<i>T</i>) ∫<sub>0</sub><sup><i>T</i></sup> <i>i</i><sup>2</sup>(<i>t</i>) d<i>t</i> )', correct: true },
                            { text: 'Действующее значение равно среднему арифметическому за полный период: <i>I</i> = (1/<i>T</i>) ∫<sub>0</sub><sup><i>T</i></sup> <i>i</i>(<i>t</i>) d<i>t</i>', correct: false },
                            { text: 'Действующее значение равно максимальному мгновенному значению за период: <i>I</i> = max |<i>i</i>(<i>t</i>)|', correct: false },
                            { text: 'Действующее значение равно удвоенному среднему значению за полупериод: <i>I</i> = (4/<i>T</i>) ∫<sub>0</sub><sup><i>T</i>/2</sup> <i>i</i>(<i>t</i>) d<i>t</i>', correct: false }
                        ]
                    },
                    {
                        q: 'Что показывает коэффициент формы кривой <i>k</i><sub>f</sub> = <i>I</i> / <i>I</i><sub>ср</sub> и чему он равен для гармонического (синусоидального) тока?',
                        options: [
                            { text: 'Показывает отношение действующего значения к среднему (степень отличия формы сигнала от постоянного тока той же средней мощности); для синусоиды <i>k</i><sub>f</sub> = π / (2√2) ≈ 1,11', correct: true },
                            { text: 'Показывает отношение амплитуды к действующему значению и для синусоиды равен √2 ≈ 1,41', correct: false },
                            { text: 'Показывает коэффициент мощности cos φ и для чисто активной нагрузки равен 1,00', correct: false },
                            { text: 'Показывает отношение реактивной мощности к полной и для синусоиды равен 0,11', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 3,
                topic: '2_1 • Реактивные сопротивления и проводимости элементов L и C',
                variants: [
                    {
                        q: 'По каким формулам вычисляются реактивное индуктивное сопротивление <i>X</i><sub>L</sub>, индуктивная проводимость <i>B</i><sub>L</sub>, реактивное ёмкостное сопротивление <i>X</i><sub>C</sub> и ёмкостная проводимость <i>B</i><sub>C</sub>?',
                        options: [
                            { text: '<i>X</i><sub>L</sub> = ω<i>L</i>, &nbsp; <i>B</i><sub>L</sub> = 1 / (ω<i>L</i>); &nbsp; <i>X</i><sub>C</sub> = 1 / (ω<i>C</i>), &nbsp; <i>B</i><sub>C</sub> = ω<i>C</i>', correct: true },
                            { text: '<i>X</i><sub>L</sub> = 1 / (ω<i>L</i>), &nbsp; <i>B</i><sub>L</sub> = ω<i>L</i>; &nbsp; <i>X</i><sub>C</sub> = ω<i>C</i>, &nbsp; <i>B</i><sub>C</sub> = 1 / (ω<i>C</i>)', correct: false },
                            { text: '<i>X</i><sub>L</sub> = ω / <i>L</i>, &nbsp; <i>B</i><sub>L</sub> = <i>L</i> / ω; &nbsp; <i>X</i><sub>C</sub> = <i>C</i> / ω, &nbsp; <i>B</i><sub>C</sub> = ω / <i>C</i>', correct: false },
                            { text: '<i>X</i><sub>L</sub> = 2π<i>L</i>, &nbsp; <i>B</i><sub>L</sub> = 1 / (2π<i>L</i>); &nbsp; <i>X</i><sub>C</sub> = 1 / (2π<i>C</i>), &nbsp; <i>B</i><sub>C</sub> = 2π<i>C</i>', correct: false }
                        ]
                    },
                    {
                        q: 'Как ведут себя реактивное индуктивное сопротивление <i>X</i><sub>L</sub> и реактивное ёмкостное сопротивление <i>X</i><sub>C</sub> при изменении частоты и в цепи постоянного тока?',
                        options: [
                            { text: '<i>X</i><sub>L</sub> растёт с частотой (при ω = 0 равно 0), а <i>X</i><sub>C</sub> падает с ростом частоты (при постоянном напряжении ∞ — конденсатор не пропускает постоянный ток)', correct: true },
                            { text: 'Оба сопротивления уменьшаются с ростом частоты и при постоянном токе равны нулю', correct: false },
                            { text: '<i>X</i><sub>L</sub> падает с ростом частоты, а <i>X</i><sub>C</sub> растёт с ростом частоты и при ω = 0 равно нулю', correct: false },
                            { text: 'Оба реактивных сопротивления не зависят от частоты и определяются только <i>L</i> и <i>C</i>', correct: false }
                        ]
                    },
                    {
                        q: 'Как связаны мгновенные значения тока и напряжения в идеальных элементах <i>R</i>, <i>L</i> и <i>C</i> и каковы углы сдвига фаз φ = ψ<sub>u</sub> − ψ<sub>i</sub> на них?',
                        options: [
                            { text: 'На <i>R</i>: <i>u</i> = <i>Ri</i>, φ = 0; на <i>L</i>: <i>u</i> = <i>L</i>(d<i>i</i>/d<i>t</i>), φ = +π/2; на <i>C</i>: <i>i</i> = <i>C</i>(d<i>u</i>/d<i>t</i>), φ = −π/2', correct: true },
                            { text: 'На <i>R</i>: <i>u</i> = <i>Ri</i>, φ = π/2; на <i>L</i>: <i>u</i> = <i>C</i>(d<i>i</i>/d<i>t</i>), φ = −π/2; на <i>C</i>: <i>i</i> = <i>L</i>(d<i>u</i>/d<i>t</i>), φ = +π/2', correct: false },
                            { text: 'На <i>L</i>: <i>u</i> = <i>L</i> ∫ <i>i</i> d<i>t</i>, φ = −π/2; на <i>C</i>: <i>u</i> = <i>C</i>(d<i>i</i>/d<i>t</i>), φ = +π/2', correct: false },
                            { text: 'На всех трёх пассивных элементах сдвиг фаз φ всегда равен нулю при синусоидальном токе', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 4,
                topic: '2_2 • Комплексное представление синусоидальных величин',
                variants: [
                    {
                        q: 'Каковы формулы комплексной амплитуды и комплексного действующего значения напряжения и как связаны дифференцирование и интегрирование с оператором <i>j</i>ω?',
                        options: [
                            { text: '<u><i>U</i></u><sub>m</sub> = <i>U</i><sub>m</sub> e<sup><i>j</i>ψ<sub>u</sub></sup>, &nbsp; <u><i>U</i></u> = (<i>U</i><sub>m</sub>/√2) e<sup><i>j</i>ψ<sub>u</sub></sup> = <i>U</i> e<sup><i>j</i>ψ<sub>u</sub></sup>; &nbsp; d/d<i>t</i> ↔ умножению на <i>j</i>ω, &nbsp; ∫d<i>t</i> ↔ делению на <i>j</i>ω', correct: true },
                            { text: '<u><i>U</i></u> = √2 · <i>U</i><sub>m</sub> e<sup><i>j</i>ψ<sub>u</sub></sup>; &nbsp; d/d<i>t</i> ↔ делению на <i>j</i>ω, &nbsp; ∫d<i>t</i> ↔ умножению на <i>j</i>ω', correct: false },
                            { text: '<u><i>U</i></u><sub>m</sub> = <i>U</i><sub>m</sub> e<sup>−<i>j</i>ψ<sub>u</sub></sup>; &nbsp; d/d<i>t</i> ↔ умножению на 1/(<i>j</i>ω), &nbsp; ∫d<i>t</i> ↔ умножению на <i>j</i>ω', correct: false },
                            { text: '<u><i>U</i></u> = <i>U</i><sub>m</sub> e<sup><i>j</i>ω<i>t</i></sup>; &nbsp; при переходе в комплексную область производные заменяются на <i>j</i>/ω', correct: false }
                        ]
                    },
                    {
                        q: 'Как перейти от алгебраической формы записи комплексного действующего напряжения <u><i>U</i></u> = <i>U</i><sub>a</sub> + <i>jU</i><sub>p</sub> к показательной форме <u><i>U</i></u> = <i>U</i> e<sup><i>j</i>ψ<sub>u</sub></sup>?',
                        options: [
                            { text: '<i>U</i> = √(<i>U</i><sub>a</sub><sup>2</sup> + <i>U</i><sub>p</sub><sup>2</sup>), &nbsp; ψ<sub>u</sub> = arctg(<i>U</i><sub>p</sub> / <i>U</i><sub>a</sub>)', correct: true },
                            { text: '<i>U</i> = <i>U</i><sub>a</sub> + <i>U</i><sub>p</sub>, &nbsp; ψ<sub>u</sub> = arctg(<i>U</i><sub>a</sub> / <i>U</i><sub>p</sub>)', correct: false },
                            { text: '<i>U</i> = √(<i>U</i><sub>a</sub><sup>2</sup> − <i>U</i><sub>p</sub><sup>2</sup>), &nbsp; ψ<sub>u</sub> = arcsin(<i>U</i><sub>p</sub> / <i>U</i>)', correct: false },
                            { text: '<i>U</i> = (<i>U</i><sub>a</sub> + <i>U</i><sub>p</sub>) / √2, &nbsp; ψ<sub>u</sub> = arccos(<i>U</i><sub>p</sub> / <i>U</i><sub>a</sub>)', correct: false }
                        ]
                    },
                    {
                        q: 'Какие формы записи комплексных чисел наиболее удобны для сложения/вычитания и для умножения/деления при расчёте цепей переменного тока?',
                        options: [
                            { text: 'Алгебраическая форма удобна для сложения и вычитания, а показательная — для умножения и деления', correct: true },
                            { text: 'Показательная форма удобна для сложения, а алгебраическая — исключительно для деления', correct: false },
                            { text: 'Тригонометрическая форма запрещает сложение комплексных величин одинаковой частоты', correct: false },
                            { text: 'Обе формы равнозначны и не меняют вычислительную сложность арифметических операций', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 5,
                topic: '2_2 • Комплексное сопротивление, проводимость и законы цепей',
                variants: [
                    {
                        q: 'Каковы формулы комплексного сопротивления <u><i>Z</i></u> и комплексной проводимости <u><i>Y</i></u> и как связаны между собой их активные и реактивные составляющие?',
                        options: [
                            { text: '<u><i>Z</i></u> = <u><i>U</i></u> / <u><i>I</i></u> = <i>R</i> + <i>jX</i> = <i>Z</i> e<sup><i>j</i>φ</sup> (<i>X</i> = <i>X</i><sub>L</sub> − <i>X</i><sub>C</sub>, <i>Z</i> = √(<i>R</i><sup>2</sup> + <i>X</i><sup>2</sup>)); &nbsp; <u><i>Y</i></u> = <u><i>I</i></u> / <u><i>U</i></u> = 1 / <u><i>Z</i></u> = <i>G</i> − <i>jB</i>', correct: true },
                            { text: '<u><i>Z</i></u> = <u><i>I</i></u> / <u><i>U</i></u> = <i>R</i> − <i>jX</i>; &nbsp; <u><i>Y</i></u> = <u><i>U</i></u> / <u><i>I</i></u> = <i>G</i> + <i>jB</i>', correct: false },
                            { text: '<u><i>Z</i></u> = <i>R</i> + <i>jX</i> (<i>X</i> = <i>X</i><sub>L</sub> + <i>X</i><sub>C</sub>); &nbsp; <u><i>Y</i></u> = <i>G</i> + <i>jB</i> (<i>B</i> = <i>B</i><sub>L</sub> + <i>B</i><sub>C</sub>)', correct: false },
                            { text: '<u><i>Z</i></u> = √(<i>R</i><sup>2</sup> − <i>X</i><sup>2</sup>) e<sup><i>j</i>φ</sup>; &nbsp; <u><i>Y</i></u> = 1 / (<i>R</i> + <i>jX</i>) = <i>G</i> + <i>jB</i>', correct: false }
                        ]
                    },
                    {
                        q: 'По каким формулам выполняются обратные переходы между параметрами комплексного сопротивления (<i>R</i>, <i>X</i>) и комплексной проводимости (<i>G</i>, <i>B</i>)?',
                        options: [
                            { text: '<i>G</i> = <i>R</i> / (<i>R</i><sup>2</sup> + <i>X</i><sup>2</sup>) = <i>R</i> / <i>Z</i><sup>2</sup>, &nbsp; <i>B</i> = <i>X</i> / (<i>R</i><sup>2</sup> + <i>X</i><sup>2</sup>) = <i>X</i> / <i>Z</i><sup>2</sup>; &nbsp; и аналогично <i>R</i> = <i>G</i> / <i>Y</i><sup>2</sup>, &nbsp; <i>X</i> = <i>B</i> / <i>Y</i><sup>2</sup>', correct: true },
                            { text: '<i>G</i> = 1 / <i>R</i>, &nbsp; <i>B</i> = 1 / <i>X</i> (независимо от наличия другого элемента в цепи)', correct: false },
                            { text: '<i>G</i> = <i>R</i> / <i>Z</i>, &nbsp; <i>B</i> = −<i>X</i> / <i>Z</i>', correct: false },
                            { text: '<i>R</i> = <i>G</i> · <i>Y</i><sup>2</sup>, &nbsp; <i>X</i> = −<i>B</i> · <i>Y</i><sup>2</sup>', correct: false }
                        ]
                    },
                    {
                        q: 'Как записываются закон Ома, первый и второй законы Кирхгофа в комплексной форме для цепей синусоидального тока?',
                        options: [
                            { text: '<u><i>U</i></u> = <u><i>Z</i></u> · <u><i>I</i></u>; &nbsp; Σ (±<u><i>I</i></u>) = 0; &nbsp; Σ (±<u><i>Z</i></u><sub>k</sub><u><i>I</i></u><sub>k</sub>) = Σ (±<u><i>U</i></u><sub>k</sub>) = Σ (±<u><i>E</i></u><sub>n</sub>)', correct: true },
                            { text: '<u><i>I</i></u> = <u><i>Z</i></u> / <u><i>U</i></u>; &nbsp; Σ |<u><i>I</i></u>| = 0; &nbsp; Σ (<u><i>Z</i></u><sub>k</sub> + <u><i>I</i></u><sub>k</sub>) = Σ <u><i>E</i></u><sub>n</sub>', correct: false },
                            { text: '<u><i>U</i></u> = <u><i>I</i></u> / <u><i>Y</i></u>; &nbsp; Σ (±<u><i>I</i></u><sub>k</sub>) = <u><i>U</i></u><sub>вх</sub>; &nbsp; Σ (±<u><i>E</i></u><sub>n</sub>) = 0 всегда', correct: false },
                            { text: 'Законы Кирхгофа в комплексной форме применяются только к модулям токов и напряжений', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 6,
                topic: '2_2 • Матричная форма МКТ и правило Крамера в цепях переменного тока',
                variants: [
                    {
                        q: 'Как записывается система уравнений метода контурных токов в комплексной матричной форме и по какой формуле находится контурный ток по правилу Крамера?',
                        options: [
                            { text: '<b>Z</b><sub>к</sub> · <b>I</b><sub>к</sub> = <b>E</b><sub>к</sub>, &nbsp; где <u><i>I</i></u><sub>K</sub><sup>к</sup> = (1/Δ) Σ<sub>L</sub> <u><i>E</i></u><sub>L</sub><sup>к</sup> Δ<sub>LK</sub>, &nbsp; Δ<sub>LK</sub> = (−1)<sup>L+K</sup> <i>M</i><sub>LK</sub>', correct: true },
                            { text: '<b>Y</b><sub>к</sub> · <b>E</b><sub>к</sub> = <b>I</b><sub>к</sub>, &nbsp; где <u><i>I</i></u><sub>K</sub><sup>к</sup> = Δ · Σ<sub>L</sub> <u><i>E</i></u><sub>L</sub><sup>к</sup> <i>M</i><sub>LK</sub>', correct: false },
                            { text: '<b>Z</b><sub>к</sub> / <b>I</b><sub>к</sub> = <b>E</b><sub>к</sub>, &nbsp; где Δ<sub>LK</sub> = (+1)<sup>L+K</sup> <i>M</i><sub>LK</sub> без учёта знака алгебраического дополнения', correct: false },
                            { text: '<b>Z</b><sub>к</sub> · <b>I</b><sub>к</sub> = <b>U</b><sub>к</sub>, &nbsp; где взаимные сопротивления всегда берутся со знаком «+»', correct: false }
                        ]
                    },
                    {
                        q: 'Как формируются диагональные (собственные) и внедиагональные (взаимные) элементы матрицы контурных сопротивлений <u><i>Z</i></u><sub>ij</sub>?',
                        options: [
                            { text: 'При <i>i</i> = <i>j</i> — сумма всех сопротивлений <i>i</i>-го контура; при <i>i</i> ≠ <i>j</i> — сумма сопротивлений общих ветвей контуров <i>i</i> и <i>j</i> («+» при совпадении направлений контурных токов, «−» при встречном)', correct: true },
                            { text: 'Все элементы матрицы равны разности сопротивлений контуров <i>i</i> и <i>j</i>', correct: false },
                            { text: 'Взаимные сопротивления всегда берутся со знаком «−», а собственные — равны модулю разности <i>X</i><sub>L</sub> − <i>X</i><sub>C</sub>', correct: false },
                            { text: 'Диагональные элементы равны проводимостям ветвей, а внедиагональные — нулю', correct: false }
                        ]
                    },
                    {
                        q: 'Как определяется ток в ветви после нахождения контурных токов и как поступают при наличии в схеме источника тока в МКТ?',
                        options: [
                            { text: 'Ток ветви равен алгебраической сумме контурных токов по ней; источник тока заменяют эквивалентным источником ЭДС либо приравнивают контурный ток току источника тока', correct: true },
                            { text: 'Ток ветви всегда равен среднему арифметическому соседних контурных токов; источник тока просто разрывают', correct: false },
                            { text: 'Ток ветви равен произведению контурных токов; источник тока закорачивают накоротко', correct: false },
                            { text: 'При наличии источника тока МКТ неприменим ни при каких условиях', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 7,
                topic: '2_2 & 2_3 • Векторные и топографические диаграммы, расчёт RLC',
                variants: [
                    {
                        q: 'Какой вектор выбирают в качестве «опорного» при построении векторной диаграммы для последовательной и для параллельной цепи <i>R, L, C</i>?',
                        options: [
                            { text: 'При последовательном соединении — вектор тока (общий для элементов), при параллельном — вектор напряжения (общий для ветвей)', correct: true },
                            { text: 'В обоих случаях всегда опорным выбирают вектор тока и откладывают его вдоль оси +<i>j</i>', correct: false },
                            { text: 'При последовательном соединении — вектор напряжения, при параллельном — вектор тока', correct: false },
                            { text: 'Опорный вектор не выбирается, а векторы строятся произвольно без масштаба', correct: false }
                        ]
                    },
                    {
                        q: 'Что представляет собой топографическая диаграмма напряжений и как её строят?',
                        options: [
                            { text: 'Диаграмма комплексных потенциалов точек цепи: потенциал одной точки принимают за 0 и откладывают потенциалы остальных точек либо модули напряжений с углами сдвига фаз', correct: true },
                            { text: 'График зависимости активной мощности от времени на всех резистивных элементах схемы', correct: false },
                            { text: 'Диаграмма токов всех параллельных ветвей, построенная без привязки к узлам цепи', correct: false },
                            { text: 'Амплитудно-частотная характеристика фильтра в логарифмическом масштабе', correct: false }
                        ]
                    },
                    {
                        q: 'Для последовательной цепи <i>R, L, C</i> с параметрами <i>R</i> = 3 Ом, <i>X</i><sub>L</sub> = 14 Ом, <i>X</i><sub>C</sub> = 18 Ом и <u><i>U</i></u> = 100 В чему равны модуль полного сопротивления <i>Z</i> и действующий ток <i>I</i>?',
                        options: [
                            { text: '<u><i>Z</i></u> = 3 − <i>j</i>4 Ом, &nbsp; <i>Z</i> = √(3<sup>2</sup> + (−4)<sup>2</sup>) = 5 Ом, &nbsp; <i>I</i> = 100 / 5 = 20 А', correct: true },
                            { text: '<i>Z</i> = 3 + 14 + 18 = 35 Ом, &nbsp; <i>I</i> = 100 / 35 ≈ 2,86 А', correct: false },
                            { text: '<i>Z</i> = √(3<sup>2</sup> + 18<sup>2</sup>) ≈ 18,25 Ом, &nbsp; <i>I</i> = 100 / 18,25 ≈ 5,48 А', correct: false },
                            { text: '<u><i>Z</i></u> = 3 + <i>j</i>4 Ом, &nbsp; <i>Z</i> = 7 Ом, &nbsp; <i>I</i> = 100 / 7 ≈ 14,29 А', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 8,
                topic: '2_3 • Активная, реактивная, полная и комплексная мощности',
                variants: [
                    {
                        q: 'Каковы формулы активной <i>P</i>, реактивной <i>Q</i>, полной <i>S</i> мощностей и коэффициента мощности cos φ в цепи синусоидального тока?',
                        options: [
                            { text: '<i>P</i> = <i>UI</i> cos φ = <i>I</i><sup>2</sup><i>R</i>, &nbsp; <i>Q</i> = <i>UI</i> sin φ = <i>I</i><sup>2</sup><i>X</i>, &nbsp; <i>S</i> = <i>UI</i> = √(<i>P</i><sup>2</sup> + <i>Q</i><sup>2</sup>), &nbsp; cos φ = <i>P</i> / <i>S</i>', correct: true },
                            { text: '<i>P</i> = <i>UI</i> sin φ, &nbsp; <i>Q</i> = <i>UI</i> cos φ, &nbsp; <i>S</i> = <i>P</i> + <i>Q</i>, &nbsp; cos φ = <i>Q</i> / <i>S</i>', correct: false },
                            { text: '<i>P</i> = <i>I</i><sup>2</sup><i>X</i>, &nbsp; <i>Q</i> = <i>I</i><sup>2</sup><i>R</i>, &nbsp; <i>S</i> = √(<i>P</i><sup>2</sup> − <i>Q</i><sup>2</sup>), &nbsp; cos φ = <i>S</i> / <i>P</i>', correct: false },
                            { text: '<i>P</i> = <i>U</i><sub>m</sub><i>I</i><sub>m</sub> cos φ, &nbsp; <i>Q</i> = <i>U</i><sub>m</sub><i>I</i><sub>m</sub> sin φ, &nbsp; <i>S</i> = <i>U</i><sub>m</sub><i>I</i><sub>m</sub> / 2', correct: false }
                        ]
                    },
                    {
                        q: 'Каков физический смысл активной и реактивной мощностей и каковы знаки реактивной мощности для индуктивного и ёмкостного характера цепи?',
                        options: [
                            { text: '<i>P</i> характеризует необратимое преобразование энергии (в Вт); <i>Q</i> — колебательный обмен энергией (в вар): при индуктивном характере <i>Q</i> &gt; 0, при ёмкостном — <i>Q</i> &lt; 0', correct: true },
                            { text: '<i>Q</i> характеризует тепловые потери в резисторе (в Вт); <i>P</i> при индуктивном характере всегда отрицательна', correct: false },
                            { text: 'При чисто индуктивной или ёмкостной нагрузке (φ = ±π/2) активная мощность максимальна и равна полной мощности', correct: false },
                            { text: 'Реактивная мощность безвозвратно рассеивается в виде тепла в магнитопроводе и диэлектрике', correct: false }
                        ]
                    },
                    {
                        q: 'Как определяется комплекс полной мощности <u><i>S</i></u> через комплекс действующего напряжения <u><i>U</i></u> и сопряжённый комплекс тока <u><i>I</i></u>*?',
                        options: [
                            { text: '<u><i>S</i></u> = <u><i>U</i></u> · <u><i>I</i></u>* = <i>UI</i> e<sup>±<i>j</i>φ</sup> = <i>P</i> ± <i>jQ</i>', correct: true },
                            { text: '<u><i>S</i></u> = <u><i>U</i></u> · <u><i>I</i></u> = <i>Q</i> ± <i>jP</i>', correct: false },
                            { text: '<u><i>S</i></u> = <u><i>U</i></u> / <u><i>I</i></u>* = <i>P</i> − <i>jQ</i> всегда', correct: false },
                            { text: '<u><i>S</i></u> = <u><i>U</i></u>* · <u><i>I</i></u>* = √(<i>P</i><sup>2</sup> + <i>Q</i><sup>2</sup>)', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 9,
                topic: '2_3 • Резонанс напряжений, резонанс токов и параметры контура',
                variants: [
                    {
                        q: 'Каково общее условие электрического резонанса на входе цепи <i>R, L, C</i> и по какой формуле вычисляется резонансная угловая частота ω<sub>0</sub>?',
                        options: [
                            { text: 'Ток и напряжение на входе совпадают по фазе (мнимая часть входного сопротивления/проводимости равна 0); &nbsp; ω<sub>0</sub> = 1 / √(<i>LC</i>)', correct: true },
                            { text: 'Ток и напряжение сдвинуты на угол π/2; &nbsp; ω<sub>0</sub> = √(<i>LC</i>)', correct: false },
                            { text: 'Активное сопротивление равно нулю; &nbsp; ω<sub>0</sub> = 1 / (<i>LC</i>)', correct: false },
                            { text: 'Напряжение источника равно нулю; &nbsp; ω<sub>0</sub> = 2π / √(<i>LC</i>)', correct: false }
                        ]
                    },
                    {
                        q: 'В чём состоит особенность резонанса напряжений (в последовательном контуре) и резонанса токов (в параллельном контуре)?',
                        options: [
                            { text: 'При резонансе напряжений ток максимален (<i>Z</i> = <i>R</i>) и <i>U</i><sub>L</sub> = <i>U</i><sub>C</sub> (могут во много раз превышать <i>U</i> сети); при резонансе токов входной ток минимален и <i>I</i><sub>L</sub> = <i>I</i><sub>C</sub> (могут во много раз превышать общий ток)', correct: true },
                            { text: 'При резонансе напряжений ток минимален и равен нулю, а при резонансе токов входное сопротивление равно нулю', correct: false },
                            { text: 'При обоих резонансах <i>U</i><sub>L</sub> и <i>U</i><sub>C</sub> синфазны и складываются арифметически', correct: false },
                            { text: 'Резонанс токов возможен только при отсутствии активной проводимости <i>G</i> = 0', correct: false }
                        ]
                    },
                    {
                        q: 'Какими формулами задаются характеристическое сопротивление ρ, добротность контура <i>Q</i> и затухание <i>d</i> колебательного контура?',
                        options: [
                            { text: 'ρ = ω<sub>0</sub><i>L</i> = 1/(ω<sub>0</sub><i>C</i>) = √(<i>L</i>/<i>C</i>); &nbsp; <i>Q</i> = ω<sub>0</sub> / Δω = ρ / <i>R</i>; &nbsp; <i>d</i> = 1 / <i>Q</i>', correct: true },
                            { text: 'ρ = √(<i>C</i>/<i>L</i>); &nbsp; <i>Q</i> = Δω / ω<sub>0</sub>; &nbsp; <i>d</i> = <i>Q</i><sup>2</sup>', correct: false },
                            { text: 'ρ = <i>R</i> + ω<sub>0</sub><i>L</i>; &nbsp; <i>Q</i> = <i>R</i> / ρ; &nbsp; <i>d</i> = 1 / ρ', correct: false },
                            { text: 'ρ = 1 / √(<i>LC</i>); &nbsp; <i>Q</i> = ω<sub>0</sub> · Δω; &nbsp; <i>d</i> = 1 − <i>Q</i>', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 10,
                topic: '2_4 • Трансформатор: принцип работы, коэффициент трансформации и КПД',
                variants: [
                    {
                        q: 'На каком физическом явлении основана работа трансформатора и как определяются коэффициент трансформации <i>n</i> и КПД η?',
                        options: [
                            { text: 'На электромагнитной индукции (взаимной индукции через переменный магнитный поток в сердечнике); &nbsp; <i>n</i> = <i>E</i><sub>1</sub>/<i>E</i><sub>2</sub> = <i>n</i><sub>1</sub>/<i>n</i><sub>2</sub>; &nbsp; η = <i>P</i><sub>2</sub> / <i>P</i><sub>1</sub> = (<i>P</i><sub>1</sub> − Δ<i>P</i>) / <i>P</i><sub>1</sub>', correct: true },
                            { text: 'На термоэлектрическом эффекте Зеебека; &nbsp; <i>n</i> = <i>n</i><sub>2</sub> / <i>n</i><sub>1</sub>; &nbsp; η = <i>P</i><sub>1</sub> / <i>P</i><sub>2</sub>', correct: false },
                            { text: 'На явлении электростатической ёмкостной связи без магнитного потока; &nbsp; <i>n</i> = <i>I</i><sub>1</sub> / <i>I</i><sub>2</sub>; &nbsp; η = 1 + Δ<i>P</i> / <i>P</i><sub>2</sub>', correct: false },
                            { text: 'На эффекте Холла; &nbsp; <i>n</i> = (<i>n</i><sub>1</sub> + <i>n</i><sub>2</sub>) / <i>n</i><sub>1</sub>; &nbsp; η = Δ<i>P</i> / <i>P</i><sub>1</sub>', correct: false }
                        ]
                    },
                    {
                        q: 'Какое соотношение связывает числа витков <i>n</i><sub>1</sub> и <i>n</i><sub>2</sub> для повышающего и понижающего трансформаторов и как выглядит уравнение идеального трансформатора?',
                        options: [
                            { text: 'Повышающий: <i>n</i><sub>2</sub> &gt; <i>n</i><sub>1</sub> (<i>n</i> &lt; 1); понижающий: <i>n</i><sub>1</sub> &gt; <i>n</i><sub>2</sub> (<i>n</i> &gt; 1); идеальный трансформатор: <i>U</i><sub>1</sub> / <i>U</i><sub>2</sub> = <i>I</i><sub>2</sub> / <i>I</i><sub>1</sub> = <i>n</i>', correct: true },
                            { text: 'Повышающий: <i>n</i><sub>1</sub> &gt; <i>n</i><sub>2</sub>; идеальный трансформатор: <i>U</i><sub>1</sub> / <i>U</i><sub>2</sub> = <i>I</i><sub>1</sub> / <i>I</i><sub>2</sub> = <i>n</i>', correct: false },
                            { text: 'Понижающий: <i>n</i><sub>2</sub> &gt; <i>n</i><sub>1</sub>; идеальный трансформатор: <i>U</i><sub>1</sub> · <i>U</i><sub>2</sub> = <i>I</i><sub>1</sub> · <i>I</i><sub>2</sub>', correct: false },
                            { text: 'В идеальном трансформаторе <i>U</i><sub>1</sub> / <i>U</i><sub>2</sub> = <i>n</i><sup>2</sup>, а <i>I</i><sub>2</sub> / <i>I</i><sub>1</sub> = 1 / <i>n</i>', correct: false }
                        ]
                    },
                    {
                        q: 'Почему трансформаторы применяют при передаче электроэнергии на большие расстояния и работают ли они на постоянном токе?',
                        options: [
                            { text: 'Позволяют повышать напряжение для снижения тока и потерь в линиях; на постоянном токе не работают, так как нет переменного магнитного потока', correct: true },
                            { text: 'Повышают частоту тока для уменьшения сечения проводов; на постоянном токе работают с КПД = 100%', correct: false },
                            { text: 'Преобразуют переменный ток в постоянный без выпрямителей; на постоянном токе работают только понижающие модели', correct: false },
                            { text: 'Применяются только для уменьшения частоты промышленной сети с 50 Гц до 1 Гц', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 11,
                topic: '2_4 • Автотрансформатор: устройство, плюсы и минусы',
                variants: [
                    {
                        q: 'Чем конструктивно и по способу передачи энергии автотрансформатор отличается от обычного двухобмоточного трансформатора?',
                        options: [
                            { text: 'Имеет одну общую обмотку с отводами; энергия передаётся не только магнитным полем, но и непосредственно электрически', correct: true },
                            { text: 'Имеет три полностью изолированные друг от друга обмотки на замкнутом ферритовом кольце; магнитный поток отсутствует', correct: false },
                            { text: 'Предназначен исключительно для работы в цепях постоянного тока с электронным прерывателем', correct: false },
                            { text: 'Не имеет сердечника и состоит только из двух последовательных конденсаторов', correct: false }
                        ]
                    },
                    {
                        q: 'Какие основные преимущества имеет автотрансформатор по сравнению с обычным трансформатором той же мощности?',
                        options: [
                            { text: 'Меньшие габариты, масса и стоимость (меньше меди и стали), более высокий КПД и лучшая устойчивость к перегрузкам', correct: true },
                            { text: 'Полная гальваническая развязка первичной и вторичной цепей и повышенная электробезопасность', correct: false },
                            { text: 'Большое индуктивное сопротивление короткого замыкания и отсутствие общих токов обмотки', correct: false },
                            { text: 'Возможность работы без магнитного потока на постоянном напряжении', correct: false }
                        ]
                    },
                    {
                        q: 'Какой главный недостаток автотрансформатора ограничивает его применение в быту и при работе с электроинструментом?',
                        options: [
                            { text: 'Отсутствие гальванической развязки (опасность попадания высокого напряжения во вторичную цепь при обрыве общей части обмотки) и низкое сопротивление КЗ', correct: true },
                            { text: 'Слишком большой вес и повышенные потери в стали по сравнению с обычным трансформатором', correct: false },
                            { text: 'Невозможность плавно или ступенчато регулировать выходное напряжение', correct: false },
                            { text: 'Обязательное наличие отдельной обмотки охлаждения', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 12,
                topic: '2_4 • Четырёхполюсники: классификация и уравнения',
                variants: [
                    {
                        q: 'Что такое четырёхполюсник и в чём различие между пассивным и активным, симметричным и обратимым четырёхполюсниками?',
                        options: [
                            { text: 'Цепь с двумя парами зажимов (вход/выход); пассивный не содержит источников энергии (на х.х. напряжение 0), симметричный не меняется при перестановке входов и выходов (<u><i>A</i></u> = <u><i>D</i></u>), обратимый подчиняется теореме взаимности', correct: true },
                            { text: 'Цепь с четырьмя независимыми источниками ЭДС; активный четырёхполюсник никогда не имеет напряжения на разомкнутых зажимах', correct: false },
                            { text: 'Любой четырёхполюсник всегда симметричен и необратим по определению', correct: false },
                            { text: 'Четырёхполюсником называют только катушку индуктивности с двумя выводами', correct: false }
                        ]
                    },
                    {
                        q: 'Как выглядят уравнения линейного четырёхполюсника в А-форме (форме передачи) и какое условие связывает его коэффициенты <u><i>A</i></u>, <u><i>B</i></u>, <u><i>C</i></u>, <u><i>D</i></u>?',
                        options: [
                            { text: '<u><i>U</i></u><sub>1</sub> = <u><i>A</i></u><u><i>U</i></u><sub>2</sub> + <u><i>B</i></u><u><i>I</i></u><sub>2</sub>, &nbsp; <u><i>I</i></u><sub>1</sub> = <u><i>C</i></u><u><i>U</i></u><sub>2</sub> + <u><i>D</i></u><u><i>I</i></u><sub>2</sub>; &nbsp; для обратимого четырёхполюсника <u><i>A</i></u><u><i>D</i></u> − <u><i>B</i></u><u><i>C</i></u> = 1', correct: true },
                            { text: '<u><i>U</i></u><sub>2</sub> = <u><i>A</i></u><u><i>U</i></u><sub>1</sub> + <u><i>B</i></u><u><i>I</i></u><sub>1</sub>, &nbsp; <u><i>I</i></u><sub>2</sub> = <u><i>C</i></u><u><i>U</i></u><sub>1</sub> + <u><i>D</i></u><u><i>I</i></u><sub>1</sub>; &nbsp; всегда <u><i>A</i></u><u><i>D</i></u> + <u><i>B</i></u><u><i>C</i></u> = 0', correct: false },
                            { text: '<u><i>U</i></u><sub>1</sub> = <u><i>Z</i></u><sub>11</sub><u><i>I</i></u><sub>1</sub> + <u><i>Z</i></u><sub>12</sub><u><i>I</i></u><sub>2</sub>; &nbsp; <u><i>A</i></u><u><i>D</i></u> − <u><i>B</i></u><u><i>C</i></u> = −1 для любой пассивной схемы', correct: false },
                            { text: '<u><i>I</i></u><sub>1</sub> = <u><i>Y</i></u><sub>11</sub><u><i>U</i></u><sub>1</sub> + <u><i>Y</i></u><sub>12</sub><u><i>U</i></u><sub>2</sub>; &nbsp; коэффициенты всегда действительные числа', correct: false }
                        ]
                    },
                    {
                        q: 'Через какие опыты холостого хода (х.х., выход разомкнут) и короткого замыкания (к.з., выход замкнут накоротко) определяются параметры <u><i>A</i></u>, <u><i>B</i></u>, <u><i>C</i></u>, <u><i>D</i></u>?',
                        options: [
                            { text: '<u><i>A</i></u> = <u><i>U</i></u><sub>10</sub> / <u><i>U</i></u><sub>20</sub> и <u><i>C</i></u> = <u><i>I</i></u><sub>10</sub> / <u><i>U</i></u><sub>20</sub> (опыт х.х.); &nbsp; <u><i>B</i></u> = <u><i>U</i></u><sub>1к</sub> / <u><i>I</i></u><sub>2к</sub> и <u><i>D</i></u> = <u><i>I</i></u><sub>1к</sub> / <u><i>I</i></u><sub>2к</sub> (опыт к.з.)', correct: true },
                            { text: '<u><i>A</i></u> = <u><i>U</i></u><sub>1к</sub> / <u><i>I</i></u><sub>2к</sub> и <u><i>B</i></u> = <u><i>U</i></u><sub>10</sub> / <u><i>U</i></u><sub>20</sub> (наоборот)', correct: false },
                            { text: 'Все четыре параметра определяются только по одному измерению входного сопротивления на постоянном токе', correct: false },
                            { text: '<u><i>C</i></u> = <u><i>U</i></u><sub>20</sub> / <u><i>I</i></u><sub>10</sub> и <u><i>D</i></u> = <u><i>I</i></u><sub>2к</sub> / <u><i>I</i></u><sub>1к</sub>', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 13,
                topic: '2_5 • Причины появления несинусоидальных токов и ряд Фурье',
                variants: [
                    {
                        q: 'Вследствие каких причин в электрических цепях возникают периодические несинусоидальные токи и напряжения?',
                        options: [
                            { text: 'Неидеальность формы ЭДС генераторов, наличие нелинейных элементов в цепи либо наличие источников с разными частотами', correct: true },
                            { text: 'Исключительно из-за наличия идеальных резисторов в цепи синусоидального тока', correct: false },
                            { text: 'Только при резонансе напряжений в последовательном колебательном контуре', correct: false },
                            { text: 'Когда в цепи действует единственный источник постоянного тока без реактивных элементов', correct: false }
                        ]
                    },
                    {
                        q: 'Каковы амплитудно-фазовая и тригонометрическая формы разложения периодической функции в ряд Фурье и как вычисляются коэффициенты <i>F</i><sub>0</sub>, <i>A</i><sub>k</sub>, <i>B</i><sub>k</sub>?',
                        options: [
                            { text: '<i>f</i>(<i>t</i>) = <i>F</i><sub>0</sub> + Σ<sub>k=1</sub><sup>∞</sup> <i>F</i><sub>mk</sub> sin(<i>k</i>ω<sub>1</sub><i>t</i> + ψ<sub>k</sub>) = <i>F</i><sub>0</sub> + Σ<sub>k=1</sub><sup>∞</sup> [<i>A</i><sub>k</sub> cos(<i>k</i>ω<sub>1</sub><i>t</i>) + <i>B</i><sub>k</sub> sin(<i>k</i>ω<sub>1</sub><i>t</i>)]; &nbsp; <i>F</i><sub>0</sub> = (1/<i>T</i>)∫<sub>0</sub><sup><i>T</i></sup> <i>f</i>(<i>t</i>)d<i>t</i>, &nbsp; <i>A</i><sub>k</sub> = (2/<i>T</i>)∫<sub>0</sub><sup><i>T</i></sup> <i>f</i>(<i>t</i>)cos(<i>k</i>ω<sub>1</sub><i>t</i>)d<i>t</i>, &nbsp; <i>B</i><sub>k</sub> = (2/<i>T</i>)∫<sub>0</sub><sup><i>T</i></sup> <i>f</i>(<i>t</i>)sin(<i>k</i>ω<sub>1</sub><i>t</i>)d<i>t</i>', correct: true },
                            { text: '<i>f</i>(<i>t</i>) = Σ<sub>k=1</sub><sup>∞</sup> <i>F</i><sub>mk</sub> sin(ω<sub>1</sub><i>t</i> / <i>k</i>); &nbsp; <i>F</i><sub>0</sub> = (2/<i>T</i>)∫<sub>0</sub><sup><i>T</i></sup> <i>f</i>(<i>t</i>)d<i>t</i>', correct: false },
                            { text: 'В ряду Фурье всегда отсутствует постоянная составляющая <i>F</i><sub>0</sub>, а гармоники имеют частоты ω<sub>1</sub> / <i>k</i>', correct: false },
                            { text: 'Коэффициенты <i>A</i><sub>k</sub> и <i>B</i><sub>k</sub> равны интегралу от произведения <i>f</i>(<i>t</i>) на <i>e</i><sup><i>t</i></sup> за четверть периода', correct: false }
                        ]
                    },
                    {
                        q: 'Как связаны между собой коэффициенты тригонометрического ряда (<i>A</i><sub>k</sub>, <i>B</i><sub>k</sub>) и амплитуда/начальная фаза <i>k</i>-й гармоники в амплитудно-фазовой форме?',
                        options: [
                            { text: '<i>F</i><sub>mk</sub> = √(<i>A</i><sub>k</sub><sup>2</sup> + <i>B</i><sub>k</sub><sup>2</sup>) (при <i>A</i><sub>k</sub> = <i>C</i><sub>k</sub>, <i>B</i><sub>k</sub> = <i>B</i><sub>k</sub>: ψ<sub>k</sub> = arctg(<i>C</i><sub>k</sub> / <i>B</i><sub>k</sub>) с учётом знаков)', correct: true },
                            { text: '<i>F</i><sub>mk</sub> = <i>A</i><sub>k</sub> + <i>B</i><sub>k</sub>, &nbsp; ψ<sub>k</sub> = <i>A</i><sub>k</sub> · <i>B</i><sub>k</sub>', correct: false },
                            { text: '<i>F</i><sub>mk</sub> = √(<i>A</i><sub>k</sub><sup>2</sup> − <i>B</i><sub>k</sub><sup>2</sup>), &nbsp; ψ<sub>k</sub> = <i>k</i> · π / 2 всегда', correct: false },
                            { text: 'Амплитуда гармоники не зависит от коэффициентов тригонометрического разложения', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 14,
                topic: '2_5 • Спектры, действующие значения и мощности при несинусоидальном токе',
                variants: [
                    {
                        q: 'Что называют амплитудным и фазовым спектрами периодического несинусоидального колебания и каково расстояние между соседними линиями спектра?',
                        options: [
                            { text: 'Дискретные зависимости <i>F</i><sub>mk</sub> и ψ<sub>k</sub> от номера гармоники <i>k</i> или частоты <i>k</i>ω<sub>1</sub>; расстояние между соседними спектральными линиями равно ω<sub>1</sub>', correct: true },
                            { text: 'Непрерывные графики зависимости мгновенного тока от времени; расстояние между линиями равно 2π / ω<sub>1</sub>', correct: false },
                            { text: 'Зависимости только активной мощности от времени; спектр несинусоидального сигнала всегда сплошной', correct: false },
                            { text: 'Расстояние между спектральными линиями равно <i>k</i><sup>2</sup>ω<sub>1</sub>', correct: false }
                        ]
                    },
                    {
                        q: 'По какой формуле вычисляется действующее значение несинусоидального тока <i>I</i> (напряжения <i>U</i>, ЭДС <i>E</i>) через постоянную составляющую и гармоники?',
                        options: [
                            { text: '<i>I</i> = √(<i>I</i><sub>0</sub><sup>2</sup> + <i>I</i><sub>1</sub><sup>2</sup> + <i>I</i><sub>2</sub><sup>2</sup> + ...) = √(<i>I</i><sub>0</sub><sup>2</sup> + Σ<sub>k=1</sub><sup>∞</sup> <i>I</i><sub>k</sub><sup>2</sup>), &nbsp; где <i>I</i><sub>k</sub> = <i>I</i><sub>mk</sub> / √2', correct: true },
                            { text: '<i>I</i> = <i>I</i><sub>0</sub> + <i>I</i><sub>1</sub> + <i>I</i><sub>2</sub> + ... (обычная алгебраическая сумма действующих значений гармоник)', correct: false },
                            { text: '<i>I</i> = √2 · √(<i>I</i><sub>0</sub><sup>2</sup> + Σ<sub>k=1</sub><sup>∞</sup> <i>I</i><sub>mk</sub><sup>2</sup>)', correct: false },
                            { text: '<i>I</i> = (<i>I</i><sub>0</sub> + <i>I</i><sub>1m</sub>) / √2', correct: false }
                        ]
                    },
                    {
                        q: 'Как вычисляются активная <i>P</i>, реактивная <i>Q</i>, полная <i>S</i> мощности и коэффициент мощности α при периодических несинусоидальных токе и напряжении?',
                        options: [
                            { text: '<i>P</i> = <i>U</i><sub>0</sub><i>I</i><sub>0</sub> + Σ<sub>k=1</sub><sup>∞</sup> <i>U</i><sub>k</sub><i>I</i><sub>k</sub> cos φ<sub>k</sub>; &nbsp; <i>Q</i> = Σ<sub>k=1</sub><sup>∞</sup> <i>U</i><sub>k</sub><i>I</i><sub>k</sub> sin φ<sub>k</sub>; &nbsp; <i>S</i> = <i>U</i>·<i>I</i> (причём <i>S</i> ≠ √(<i>P</i><sup>2</sup> + <i>Q</i><sup>2</sup>)); &nbsp; α = <i>P</i> / <i>S</i> &lt; 1', correct: true },
                            { text: '<i>P</i> = <i>U</i><sub>1</sub><i>I</i><sub>1</sub> cos φ<sub>1</sub> всегда (постоянная составляющая не создаёт мощности); &nbsp; <i>S</i> = √(<i>P</i><sup>2</sup> + <i>Q</i><sup>2</sup>) точно', correct: false },
                            { text: '<i>Q</i> = <i>U</i><sub>0</sub><i>I</i><sub>0</sub> + Σ<sub>k=1</sub><sup>∞</sup> <i>U</i><sub>k</sub><i>I</i><sub>k</sub> cos φ<sub>k</sub>; &nbsp; α = <i>S</i> / <i>P</i> &gt; 1', correct: false },
                            { text: 'При несинусоидальном режиме активная мощность равна произведению общих действующих значений <i>U</i> и <i>I</i>', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 15,
                topic: '2_5 • Расчёт линейной цепи при несинусоидальном воздействии',
                variants: [
                    {
                        q: 'На каком принципе основан расчёт линейной цепи при воздействии периодических несинусоидальных ЭДС или токов и как вычисляется сопротивление для <i>k</i>-й гармоники?',
                        options: [
                            { text: 'На принципе наложения (расчёт отдельно для постоянной составляющей и каждой <i>k</i>-й гармоники с суммированием мгновенных значений); для <i>k</i>-й гармоники <i>Z</i><sub>k</sub> = √(<i>R</i><sup>2</sup> + (<i>k</i>ω<sub>1</sub><i>L</i> − 1/(<i>k</i>ω<sub>1</sub><i>C</i>))<sup>2</sup>)', correct: true },
                            { text: 'На расчёте всей цепи сразу по эквивалентному постоянному току без учёта частоты гармоник', correct: false },
                            { text: 'Сопротивление для <i>k</i>-й гармоники вычисляется при частоте ω<sub>1</sub> / <i>k</i>, а гармоники складываются по действующим значениям', correct: false },
                            { text: 'Принцип наложения применим только к нулевой и первой гармоникам, остальные отбрасываются по закону Ома', correct: false }
                        ]
                    },
                    {
                        q: 'Если на вход линейной цепи подано синусоидальное напряжение только первой гармоники (<i>U</i> = <i>U</i><sub>1</sub>), а ток содержит высшие гармоники из-за нелинейности, чему равна активная мощность <i>P</i>?',
                        options: [
                            { text: '<i>P</i> = <i>U</i><sub>1</sub><i>I</i><sub>1</sub> cos φ<sub>1</sub>, так как гармоники напряжения с номерами <i>k</i> ≥ 2 отсутствуют, а <i>I</i> = √(<i>I</i><sub>0</sub><sup>2</sup> + <i>I</i><sub>1</sub><sup>2</sup> + <i>I</i><sub>2</sub><sup>2</sup> + ...) &gt; <i>I</i><sub>1</sub>', correct: true },
                            { text: '<i>P</i> = <i>U</i><sub>1</sub> · <i>I</i> · cos φ<sub>1</sub>, где <i>I</i> — полное действующее значение тока со всеми гармониками', correct: false },
                            { text: '<i>P</i> = Σ<sub>k=1</sub><sup>∞</sup> <i>U</i><sub>1</sub><i>I</i><sub>k</sub> cos φ<sub>k</sub>', correct: false },
                            { text: 'Активная мощность в таком режиме всегда равна нулю', correct: false }
                        ]
                    },
                    {
                        q: 'Как связаны амплитуда <i>E</i><sub>m</sub> и среднее значение за полупериод <i>E</i><sub>ср</sub> эквивалентной синусоидальной ЭДС с действующим значением несинусоидальной ЭДС <i>E</i>?',
                        options: [
                            { text: '<i>E</i><sub>m</sub> = √2 · <i>E</i> = √(2 Σ<sub>k=0</sub><sup>∞</sup> <i>E</i><sub>k</sub><sup>2</sup>), &nbsp; <i>E</i><sub>ср</sub> = (2/π) <i>E</i><sub>m</sub>', correct: true },
                            { text: '<i>E</i><sub>m</sub> = <i>E</i> / √2, &nbsp; <i>E</i><sub>ср</sub> = π · <i>E</i><sub>m</sub> / 2', correct: false },
                            { text: '<i>E</i><sub>m</sub> = 2 · <i>E</i>, &nbsp; <i>E</i><sub>ср</sub> = <i>E</i><sub>m</sub> / √2', correct: false },
                            { text: '<i>E</i><sub>m</sub> = <i>E</i><sub>0</sub> + <i>E</i><sub>1m</sub>, &nbsp; <i>E</i><sub>ср</sub> = <i>E</i> / 2', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 16,
                topic: '2_6 • Типы электрических фильтров и подавление гармоник',
                variants: [
                    {
                        q: 'Какие диапазоны частот пропускают с малым затуханием ФНЧ, ФВЧ, полосно-пропускающий фильтр (ППФ) и полосно-заграждающий (режекторный) фильтр (ПЗФ)?',
                        options: [
                            { text: 'ФНЧ — ниже частоты среза; ФВЧ — выше частоты среза; ППФ — между нижней и верхней частотами среза; ПЗФ — задерживает полосу между ними, пропуская остальные частоты', correct: true },
                            { text: 'ФНЧ пропускает только выше частоты среза, а ФВЧ — только ниже частоты среза', correct: false },
                            { text: 'ППФ задерживает заданную полосу частот, а ПЗФ пропускает только одну узкую частоту', correct: false },
                            { text: 'Все четыре типа фильтров пропускают только постоянный ток и гармоники выше 10 кГц', correct: false }
                        ]
                    },
                    {
                        q: 'Как сгладить высшие гармоники в токе цепи, если напряжение сети содержит постоянную составляющую, первую и высшие гармоники?',
                        options: [
                            { text: 'Включить последовательно катушку индуктивности (её реактивное сопротивление <i>k</i>ω<sub>1</sub><i>L</i> растёт с ростом номера гармоники <i>k</i>, подавляя высшие гармоники)', correct: true },
                            { text: 'Включить последовательно только активный резистор без реактивных элементов', correct: false },
                            { text: 'Закоротить нагрузку накоротко на частоте первой гармоники ω<sub>1</sub>', correct: false },
                            { text: 'Уменьшить индуктивность в цепи до нуля, оставив только ёмкость', correct: false }
                        ]
                    },
                    {
                        q: 'Как можно выделить постоянную составляющую (или сгладить пульсации выпрямленного напряжения) на нагрузке с помощью ёмкости?',
                        options: [
                            { text: 'Включить конденсатор параллельно нагрузке: его реактивное сопротивление 1/(<i>k</i>ω<sub>1</sub><i>C</i>) шунтирует переменные гармоники, а для постоянной составляющей (<i>k</i> = 0) он представляет разрыв', correct: true },
                            { text: 'Включить конденсатор строго последовательно с источником постоянного напряжения без нагрузки', correct: false },
                            { text: 'Конденсатор не влияет на высшие гармоники при параллельном включении', correct: false },
                            { text: 'Параллельный конденсатор полностью закорачивает постоянную составляющую на землю', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 17,
                topic: '2_6 • АЧХ, ФЧХ, коэффициент передачи и частота среза',
                variants: [
                    {
                        q: 'Что такое коэффициент передачи фильтра <i>K</i>(<i>j</i>ω) и как по нему определяются амплитудно-частотная (АЧХ) и фазо-частотная (ФЧХ) характеристики?',
                        options: [
                            { text: '<i>K</i>(<i>j</i>ω) = <u><i>U</i></u><sub>вых</sub>(<i>j</i>ω) / <u><i>U</i></u><sub>вх</sub>(<i>j</i>ω) = <i>K</i>(ω) e<sup><i>j</i>φ(ω)</sup>; &nbsp; АЧХ — зависимость модуля <i>K</i>(ω) (или в дБ: 20 lg <i>K</i>(ω)) от частоты, ФЧХ — зависимость фазы φ(ω) от частоты', correct: true },
                            { text: '<i>K</i>(<i>j</i>ω) = <u><i>U</i></u><sub>вх</sub> / <u><i>U</i></u><sub>вых</sub>; &nbsp; АЧХ — зависимость активной мощности от времени, ФЧХ — зависимость индуктивности от тока', correct: false },
                            { text: 'АЧХ — это зависимость фазового сдвига от частоты, а ФЧХ — зависимость коэффициента усиления в децибелах', correct: false },
                            { text: 'Коэффициент передачи фильтра всегда вещественен и не зависит от частоты ω', correct: false }
                        ]
                    },
                    {
                        q: 'Какому уровню коэффициента передачи соответствует частота среза ω<sub>ср</sub> (<i>f</i><sub>ср</sub>) фильтра и на сколько децибел падает АЧХ на этой частоте относительно уровня полосы пропускания <i>K</i><sub>0</sub>?',
                        options: [
                            { text: 'На частоте среза модуль коэффициента передачи уменьшается в √2 раз (<i>K</i>(ω<sub>ср</sub>) = <i>K</i><sub>0</sub> / √2 ≈ 0,707 <i>K</i><sub>0</sub>), что соответствует падению на ≈ 3 дБ', correct: true },
                            { text: 'На частоте среза коэффициент передачи равен нулю (0 дБ)', correct: false },
                            { text: 'На частоте среза коэффициент передачи возрастает в √2 раз (+3 дБ)', correct: false },
                            { text: 'На частоте среза модуль коэффициента передачи равен 0,5 <i>K</i><sub>0</sub> (−6 дБ)', correct: false }
                        ]
                    },
                    {
                        q: 'Как рассчитываются коэффициент передачи и частота среза простейшего пассивного RC-ФНЧ (<i>R</i> последовательно, <i>C</i> параллельно выходу)?',
                        options: [
                            { text: '<i>K</i>(<i>j</i>ω) = 1 / (1 + <i>j</i>ω<i>RC</i>), &nbsp; <i>K</i>(ω) = 1 / √(1 + (ω<i>RC</i>)<sup>2</sup>), &nbsp; ω<sub>ср</sub> = 1 / (<i>RC</i>)', correct: true },
                            { text: '<i>K</i>(<i>j</i>ω) = <i>j</i>ω<i>RC</i> / (1 + <i>j</i>ω<i>RC</i>), &nbsp; ω<sub>ср</sub> = <i>RC</i>', correct: false },
                            { text: '<i>K</i>(ω) = 1 / (1 + ω<sup>2</sup><i>R</i><sup>2</sup><i>C</i><sup>2</sup>), &nbsp; ω<sub>ср</sub> = √(<i>RC</i>)', correct: false },
                            { text: '<i>K</i>(<i>j</i>ω) = 1 + <i>j</i>ω<i>RC</i>, &nbsp; ω<sub>ср</sub> = 2π<i>RC</i>', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 18,
                topic: '2_6 • Параметры звеньев фильтров и частотные искажения',
                variants: [
                    {
                        q: 'Какой параметр характеризует крутизну спада АЧХ за пределами полосы пропускания и как он зависит от порядка фильтра (числа реактивных элементов)?',
                        options: [
                            { text: 'Порядок фильтра и крутизна спада (в дБ/декаду или дБ/октаву): звено 1-го порядка даёт спад ~20 дБ/декаду (~6 дБ/октаву), каскадирование из <i>n</i> звеньев увеличивает крутизну', correct: true },
                            { text: 'Крутизна спада не зависит от числа реактивных элементов и всегда равна 10 дБ/декаду', correct: false },
                            { text: 'Увеличение числа звеньев фильтра уменьшает крутизну спада АЧХ', correct: false },
                            { text: 'Добротность фильтра определяет только напряжение питания схемы и не влияет на АЧХ', correct: false }
                        ]
                    },
                    {
                        q: 'Что называют частотными и фазовыми искажениями сигнала при прохождении через линейную цепь / фильтр?',
                        options: [
                            { text: 'Частотные искажения — неравномерность АЧХ (разное ослабление разных гармоник); фазовые — нелинейность ФЧХ (нарушение фазовых соотношений между гармониками)', correct: true },
                            { text: 'Частотные искажения — появление новых гармоник в линейной цепи, а фазовые — изменение сопротивления резисторов', correct: false },
                            { text: 'Оба вида искажений возникают только в цепях постоянного тока при отсутствии реактивных элементов', correct: false },
                            { text: 'Фазовые искажения возникают только если АЧХ строго горизонтальна на всех частотах', correct: false }
                        ]
                    },
                    {
                        q: 'Каким должен быть вид ФЧХ в полосе пропускания, чтобы цепь вносила минимальные фазовые искажения (чистую задержку сигнала во времени)?',
                        options: [
                            { text: 'Линейная зависимость фазы от частоты: φ(ω) = −ωτ<sub>з</sub> (постоянное групповое время задержки τ<sub>з</sub> = −dφ/dω)', correct: true },
                            { text: 'Квадратичная зависимость φ(ω) = <i>k</i>ω<sup>2</sup> с разрывами на каждой гармонике', correct: false },
                            { text: 'Постоянное значение φ(ω) = π при любых частотах выше нуля', correct: false },
                            { text: 'Любая произвольная нелинейная кривая без ограничений на производную dφ/dω', correct: false }
                        ]
                    }
                ]
            }
        ]
    },
    {
        id: 'part1_par3',
        badge: 'Часть I • § 3 (материалы 3_1–3_3)',
        title: 'Трёхфазные цепи синусоидального тока и переходные процессы в линейных цепях',
        description: '20 теоретических вопросов по § 3 (по 3 варианта формулировки на каждое задание • итого 60 вопросов в банке).',
        available: true,
        questions: [
            {
                id: 1,
                topic: '3_1 • Многофазные системы и генератор трёхфазного тока',
                variants: [
                    {
                        q: 'Что называют фазой многофазной цепи, на какой угол сдвинуты обмотки в модели трёхфазного генератора и в чём главное преимущество трёхфазной системы перед однофазной?',
                        options: [
                            { text: 'Фаза — отдельная часть/цепь с синусоидальным током; оси катушек сдвинуты на 2π/3 (120°); система экономит проводниковый материал и снижает потери при передаче той же мощности', correct: true },
                            { text: 'Фаза — начальный угол ψ при t = 0; обмотки сдвинуты на π/2 (90°); система требует шесть отдельных проводов на генератор', correct: false },
                            { text: 'Фаза — постоянная составляющая тока; обмотки сдвинуты на π (180°); система работает только на постоянном токе', correct: false },
                            { text: 'Фаза — активное сопротивление ветви; обмотки расположены параллельно без сдвига в пространстве', correct: false }
                        ]
                    },
                    {
                        q: 'Как устроен трёхфазный синхронный генератор (ротор, статор, обмотки A–X, B–Y, C–Z) и почему амплитуды и частоты индуцированных фазных ЭДС одинаковы?',
                        options: [
                            { text: 'На роторе — обмотка возбуждения постоянного тока (вращающийся синусоидально распределённый поток), на статоре — три фазные обмотки; амплитуды и частоты равны из-за одинакового числа витков и общего потока', correct: true },
                            { text: 'На статоре — постоянный магнит, на роторе — три обмотки с разным числом витков для получения разных частот', correct: false },
                            { text: 'Ротор неподвижен, а вращается сам корпус статора со скоростью, пропорциональной амплитуде ЭДС', correct: false },
                            { text: 'Амплитуды фазных ЭДС различны, так как поток в воздушном зазоре имеет прямоугольное распределение', correct: false }
                        ]
                    },
                    {
                        q: 'От чего зависит чередование фазных ЭДС во времени, чем отличаются прямое (A–B–C) и обратное (A–C–B) чередования и какой прибор их определяет?',
                        options: [
                            { text: 'Зависит от направления вращения ротора: по часовой стрелке — прямое (A–B–C), против — обратное (A–C–B); определяется фазоуказателем', correct: true },
                            { text: 'Зависит только от сопротивления нагрузки; обратное чередование возникает при соединении звездой с нейтралью; прибор — ваттметр', correct: false },
                            { text: 'Не зависит от направления вращения и всегда одинаково при любом подключении обмоток; прибор — омметр', correct: false },
                            { text: 'Прямое чередование соответствует сдвигу 60°, а обратное — 180°; прибор — частотомер', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 2,
                topic: '3_1 • Симметричная система ЭДС и её свойства',
                variants: [
                    {
                        q: 'Какой вид имеют мгновенные и комплексные выражения фазных ЭДС симметричной трёхфазной системы прямого чередования и чему равна их сумма?',
                        options: [
                            { text: 'e_A = E_m·sin(ωt), e_B = E_m·sin(ωt − 2π/3), e_C = E_m·sin(ωt + 2π/3); комплексы: E_A = E, E_B = E·e^(−j120°), E_C = E·e^(j120°); сумма равна 0', correct: true },
                            { text: 'e_A = E_m·sin(ωt), e_B = E_m·sin(ωt + 2π/3), e_C = E_m·sin(ωt − 2π/3); сумма равна 3·E_m', correct: false },
                            { text: 'Комплексы: E_A = E, E_B = E·e^(j90°), E_C = E·e^(−j90°); сумма мгновенных значений равна √3·E', correct: false },
                            { text: 'e_A = e_B = e_C = E_m·sin(ωt); векторная сумма равна 3·E_A', correct: false }
                        ]
                    },
                    {
                        q: 'Что такое трёхфазная симметричная система ЭДС и почему для неё выполняются равенства E_a + E_b + E_c = 0 и e_a + e_b + e_c = 0?',
                        options: [
                            { text: 'Три синусоидальные ЭДС одинаковой частоты и амплитуды, сдвинутые на 120°; векторы образуют равносторонний треугольник, поэтому их сумма (и сумма мгновенных значений) в любой момент равна нулю', correct: true },
                            { text: 'Три ЭДС разных частот, сдвинутые на 60°; их сумма равна нулю только при t = 0', correct: false },
                            { text: 'Три ЭДС одинаковой амплитуды без фазового сдвига; сумма мгновенных значений равна 3·e_a', correct: false },
                            { text: 'Совокупность трёх постоянных ЭДС разной полярности, компенсирующих друг друга', correct: false }
                        ]
                    },
                    {
                        q: 'В чём отличие фазных величин от линейных и как в трёхфазной цепи выбирают положительные направления фазных и линейных напряжений и токов обмоток?',
                        options: [
                            { text: 'Фазные — на фазах/обмотках (A, B, C), линейные — между фазами (AB, BC, CA); фазное напряжение — от начала к концу фазы, ток обмотки — от конца к началу, линейное — от фазы к фазе по чередованию', correct: true },
                            { text: 'Линейные — всегда в √3 раз меньше фазных; положительное направление токов выбирают от начала к концу обмотки', correct: false },
                            { text: 'Фазные величины измеряются только в линии передачи, а линейные — внутри генератора между нейтралью и фазой', correct: false },
                            { text: 'Положительные направления всех напряжений выбирают от конца к началу фазы независимо от порядка фаз', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 3,
                topic: '3_1 • Соединение звездой: соотношения напряжений, токов и стандарты',
                variants: [
                    {
                        q: 'Как связаны линейные и фазные напряжения при соединении звездой (U_AB, U_BC, U_CA и U_A, U_B, U_C) и каковы соотношения их модулей и линейных/фазных токов?',
                        options: [
                            { text: 'U_AB = U_A − U_B, U_BC = U_B − U_C, U_CA = U_C − U_A; при симметрии U_л = √3·U_ф и I_л = I_ф', correct: true },
                            { text: 'U_AB = U_A + U_B; при симметрии U_л = U_ф / √3 и I_л = √3·I_ф', correct: false },
                            { text: 'U_AB = U_B − U_A; при симметрии U_л = 2·U_ф и I_л = I_ф / √3', correct: false },
                            { text: 'При соединении звездой U_л = U_ф, а линейный ток всегда равен нулю', correct: false }
                        ]
                    },
                    {
                        q: 'Какие стандарты фазных и линейных напряжений трёхфазных цепей (50 Гц) приняты в России и в чём преимущество наличия двух уровней напряжения?',
                        options: [
                            { text: 'Стандарты: U_ф = 220 В, U_л = 380 В и U_л = 220 В, U_ф = 127 В; можно подключать нагрузки на два уровня напряжения простым переключением', correct: true },
                            { text: 'Стандарты: U_ф = 380 В, U_л = 220 В и U_ф = 110 В, U_л = 127 В на частоте 60 Гц', correct: false },
                            { text: 'Стандарты: U_ф = 220 В, U_л = 440 В; второй уровень напряжения доступен только в четырёхпроводной сети с предохранителем в нейтрали', correct: false },
                            { text: 'При соединении звездой возможен только один уровень напряжения, равный линейному', correct: false }
                        ]
                    },
                    {
                        q: 'Какой угол сдвига фаз между линейным и фазным напряжением при симметричном соединении звездой и как обозначаются фазные и нейтральный провода в России?',
                        options: [
                            { text: 'Линейное напряжение опережает соответствующее фазное на 30° (π/6); цвета в РФ: фаза A — жёлтый, B — зелёный, C — красный, нейтральный — голубой или синий', correct: true },
                            { text: 'Линейное напряжение отстаёт от фазного на 120°; цвета: A — красный, B — синий, C — жёлтый, нейтральный — белый', correct: false },
                            { text: 'Линейное и фазное напряжения всегда синфазны (0°); цветовая маркировка не регламентируется', correct: false },
                            { text: 'Линейное напряжение опережает фазное на 90°; нейтральный провод маркируется зелёным цветом', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 4,
                topic: '3_1 • Симметричная и несимметричная нагрузка при соединении звездой',
                variants: [
                    {
                        q: 'Чем отличаются симметричный и несимметричный трёхфазные приёмники и чему равен ток в нейтральном проводе I_N при симметричной нагрузке, соединённой звездой?',
                        options: [
                            { text: 'Симметричный: Z_a = Z_b = Z_c = Z·e^(jφ); несимметричный: Z_a ≠ Z_b ≠ Z_c; при симметрии I_N = I_a + I_b + I_c = 0', correct: true },
                            { text: 'Симметричный: Z_a ≠ Z_b; при симметрии ток в нейтральном проводе равен √3·I_a', correct: false },
                            { text: 'Несимметричный: все фазные токи равны по модулю, но сдвинуты на 60°; при симметрии I_N = 3·I_a', correct: false },
                            { text: 'Симметричный приёмник может состоять только из резисторов, а несимметричный — только из конденсаторов', correct: false }
                        ]
                    },
                    {
                        q: 'Как определяются токи фаз приёмника и ток в нейтральном проводе в четырёхпроводной цепи с симметричной системой напряжений и несимметричной нагрузкой (Z_N = 0)?',
                        options: [
                            { text: 'U_a = U_A, U_b = U_B, U_c = U_C; токи фаз: I_a = U_a / Z_a, I_b = U_b / Z_b, I_c = U_c / Z_c; ток нейтрали: I_N = I_a + I_b + I_c', correct: true },
                            { text: 'U_a = U_AB; ток нейтрали равен разности I_a − I_b − I_c', correct: false },
                            { text: 'Токи фаз равны I_a = Z_a / U_A; при несимметричной нагрузке I_N всегда равен нулю', correct: false },
                            { text: 'I_N = I_a + I_b − I_c, а фазные напряжения приёмника равны нулю', correct: false }
                        ]
                    },
                    {
                        q: 'Почему при симметричной нагрузке, соединённой звездой, нейтральный провод может быть удалён без изменения режима работы цепи?',
                        options: [
                            { text: 'Поскольку I_N = 0, в нейтральном проводе нет тока, падение напряжения на нём отсутствует и нейтрали N и n имеют одинаковый потенциал', correct: true },
                            { text: 'Потому что при симметричной нагрузке фазные напряжения равны линейным', correct: false },
                            { text: 'Потому что в симметричной цепи сопротивление каждой фазы приёмника равно нулю', correct: false },
                            { text: 'Удалить нейтральный провод можно только при обрыве одной из фаз нагрузки', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 5,
                topic: '3_1 • Значение нейтрального провода, смещение нейтрали и меры безопасности',
                variants: [
                    {
                        q: 'По какой формуле определяется напряжение смещения нейтрали U_nN между нейтралями приёмника и источника и что происходит с ним при Y_N = 0 (без нейтрального провода)?',
                        options: [
                            { text: 'U_nN = (U_A·Y_a + U_B·Y_b + U_C·Y_c) / (Y_a + Y_b + Y_c + Y_N); без нейтрального провода (Y_N = 0) оно максимально и равно (U_A·Y_a + U_B·Y_b + U_C·Y_c) / (Y_a + Y_b + Y_c)', correct: true },
                            { text: 'U_nN = (U_A + U_B + U_C) / Z_N; при Y_N = 0 напряжение смещения нейтрали равно нулю', correct: false },
                            { text: 'U_nN = Y_N·(U_A + U_B + U_C); оно не зависит от проводимостей фаз приёмника', correct: false },
                            { text: 'U_nN = (Y_a + Y_b + Y_c) / (U_A·Y_a + U_B·Y_b + U_C·Y_c)', correct: false }
                        ]
                    },
                    {
                        q: 'Как связаны фазные напряжения приёмника U_a, U_b, U_c, фазные напряжения источника и напряжение смещения нейтрали U_nN по второму закону Кирхгофа?',
                        options: [
                            { text: 'U_a = U_A − U_nN,   U_b = U_B − U_nN,   U_c = U_C − U_nN', correct: true },
                            { text: 'U_a = U_A + U_nN,   U_b = U_B + U_nN,   U_c = U_C + U_nN', correct: false },
                            { text: 'U_a = U_AB − U_nN, а U_b и U_c равны нулю', correct: false },
                            { text: 'U_a = U_A · U_nN', correct: false }
                        ]
                    },
                    {
                        q: 'Зачем нужен нейтральный провод в трёхфазной цепи и почему запрещается ставить предохранитель в цепь нейтрального провода?',
                        options: [
                            { text: 'Выравнивает фазные напряжения при несимметричной нагрузке и позволяет питать однофазные приёмники на U_л / √3; предохранитель ставить нельзя, так как его перегорание ведёт к обрыву нейтрали и опасным перенапряжениям', correct: true },
                            { text: 'Повышает линейное напряжение в √3 раз; предохранитель ставят для защиты от перегрузки по току нулевой последовательности', correct: false },
                            { text: 'Нужен только в симметричных цепях для снижения активного сопротивления фаз; предохранитель обязателен по правилам безопасности', correct: false },
                            { text: 'Заменяет одну из фаз при обрыве линейного провода; предохранитель запрещён из-за падения частоты до 0 Гц', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 6,
                topic: '3_1 • Соединение треугольником: токи, напряжения и мощность',
                variants: [
                    {
                        q: 'Каковы соотношения линейных и фазных напряжений и токов при соединении треугольником и как выражаются линейные токи через фазные при несимметричной нагрузке?',
                        options: [
                            { text: 'U_л = U_ф; при симметрии I_л = √3·I_ф (линейный ток отстаёт от фазного на 30°); при несимметрии: I_A = I_ab − I_ca, I_B = I_bc − I_ab, I_C = I_ca − I_bc', correct: true },
                            { text: 'U_л = √3·U_ф и I_л = I_ф; при несимметрии I_A = I_ab + I_ca', correct: false },
                            { text: 'U_л = U_ф / √3 и I_л = I_ф / √3; линейный ток опережает фазный на 120°', correct: false },
                            { text: 'U_л = 2·U_ф и I_л = √2·I_ф; при несимметрии фазные токи равны нулю', correct: false }
                        ]
                    },
                    {
                        q: 'Почему схему соединения треугольником широко применяют для включения несимметричной нагрузки и однофазных приёмников?',
                        options: [
                            { text: 'На каждую фазу приёмника действует неизменное линейное напряжение, поэтому изменение сопротивления одной фазы не меняет режим других фаз (меняются только токи данной фазы и примыкающих линейных проводов)', correct: true },
                            { text: 'Потому что при соединении треугольником полностью исчезают линейные токи и остаётся только фазный ток', correct: false },
                            { text: 'Потому что в треугольнике всегда есть нейтральный провод, стабилизирующий напряжение всех фаз', correct: false },
                            { text: 'Потому что при несимметричной нагрузке в треугольнике фазные токи всегда равны нулю', correct: false }
                        ]
                    },
                    {
                        q: 'По каким формулам вычисляется активная мощность трёхфазной цепи в общем случае и для симметричной системы при любом соединении (звездой или треугольником)?',
                        options: [
                            { text: 'В общем случае: P = P_A + P_B + P_C = U_A·I_A·cos(φ_A) + U_B·I_B·cos(φ_B) + U_C·I_C·cos(φ_C); для симметричной цепи: P = 3·P_ф = 3·U_ф·I_ф·cos(φ) = √3·U_л·I_л·cos(φ)', correct: true },
                            { text: 'В общем случае: P = √3·(P_A + P_B + P_C); для симметричной цепи: P = U_л·I_л·cos(φ)', correct: false },
                            { text: 'Для симметричной цепи: P = 3·U_л·I_л·cos(φ) при звезде и P = √3·U_ф·I_ф·cos(φ) при треугольнике', correct: false },
                            { text: 'Активная мощность трёхфазной цепи равна модулю суммы реактивных мощностей фаз', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 7,
                topic: '3_2 • Переходные процессы и законы коммутации',
                variants: [
                    {
                        q: 'Что такое переходный процесс в электрической цепи, чем он обусловлен и какова его типичная длительность в реальных цепях?',
                        options: [
                            { text: 'Процесс перехода из одного установившегося режима в другой при коммутации; обусловлен несоответствием запасённой энергии магнитного/электрического поля новому состоянию; длится обычно от микросекунд до десятых долей секунды', correct: true },
                            { text: 'Постоянный установившийся режим при неизменном источнике; обусловлен только активным сопротивлением R; длится бесконечно без затухания', correct: false },
                            { text: 'Процесс возникает только в цепях без катушек и конденсаторов при изменении сопротивления резистора', correct: false },
                            { text: 'Процесс всегда длится ровно один период промышленной частоты (20 мс)', correct: false }
                        ]
                    },
                    {
                        q: 'Как формулируются первый и второй законы коммутации и почему ток в индуктивности и напряжение на ёмкости не могут изменяться мгновенно?',
                        options: [
                            { text: 'i_L(0₋) = i_L(0₊) и u_C(0₋) = u_C(0₊): мгновенное изменение i_L или u_C означало бы мгновенное изменение энергии W_м = (1/2)·L·i_L² или W_э = (1/2)·C·u_C², что потребовало бы бесконечно большой мощности', correct: true },
                            { text: 'i_L(0₊) = 0 и u_C(0₊) = 0 при любой коммутации независимо от режима до неё', correct: false },
                            { text: 'Напряжение на индуктивности и ток через ёмкость не могут изменяться мгновенно, а i_L и u_C скачком меняются до максимума', correct: false },
                            { text: 'Законы коммутации справедливы только для идеальных источников с бесконечной мощностью', correct: false }
                        ]
                    },
                    {
                        q: 'Какую практическую роль играют переходные процессы в электротехнике и электронике?',
                        options: [
                            { text: 'Могут вызывать опасные перенапряжения, сверхтоки и искажения импульсов, но также используются в генераторах и импульсных формирователях; расчёт помогает выбрать параметры цепи', correct: true },
                            { text: 'Имеют значение только в сверхпроводящих цепях постоянного тока и никогда не влияют на работу приборов', correct: false },
                            { text: 'Всегда уменьшают ток и напряжение ниже установившихся значений и не представляют опасности', correct: false },
                            { text: 'Возникают только при полном отключении питания и не проявляются при включении или изменении нагрузки', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 8,
                topic: '3_3 • Методы анализа переходных процессов',
                variants: [
                    {
                        q: 'Какие основные методы анализа переходных процессов в линейных цепях выделяются (классический, операторный, частотный, метод интеграла Дюамеля, метод переменных состояния)?',
                        options: [
                            { text: 'Классический (интегрирование дифференциальных уравнений), операторный (преобразование Лапласа), частотный (преобразование Фурье), интеграл наложения (Дюамеля) и метод переменных состояния (форма Коши)', correct: true },
                            { text: 'Только метод контурных токов и метод узловых потенциалов без дифференциальных и интегральных преобразований', correct: false },
                            { text: 'Исключительно графический метод и метод эквивалентного генератора на постоянном токе', correct: false },
                            { text: 'Метод гармонического баланса и метод фазовых траекторий только для нелинейных цепей', correct: false }
                        ]
                    },
                    {
                        q: 'В чём сущность классического и операторного методов расчёта переходных процессов и в чём главное преимущество операторного метода для цепей высоких порядков?',
                        options: [
                            { text: 'Классический решает дифференциальные уравнения во временной области; операторный переводит уравнения в алгебраические по Лапласу и избавляет от трудоёмкого нахождения постоянных интегрирования (нужны лишь независимые НУ)', correct: true },
                            { text: 'Операторный метод основан на преобразовании Фурье и требует находить все зависимые производные до n-го порядка', correct: false },
                            { text: 'Классический метод применим только к цепям с одним конденсатором, а операторный — только к цепям без источников', correct: false },
                            { text: 'Операторный метод не позволяет возвращаться от изображений к функциям времени', correct: false }
                        ]
                    },
                    {
                        q: 'В чём состоят метод интеграла наложения (Дюамеля) и метод переменных состояния?',
                        options: [
                            { text: 'Интеграл Дюамеля применяется при сложной форме возмущающего воздействия; метод переменных состояния сводит уравнение n-го порядка к системе из n уравнений первого порядка в нормальной форме (форме Коши)', correct: true },
                            { text: 'Метод Дюамеля заменяет все реактивные элементы на резисторы; метод переменных состояния используется только для расчёта мощности', correct: false },
                            { text: 'Оба метода предназначены исключительно для расчёта цепей в установившемся синусоидальном режиме', correct: false },
                            { text: 'Метод переменных состояния требует составления одного дифференциального уравнения порядка 2n', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 9,
                topic: '3_3 • Начальные условия (независимые и зависимые)',
                variants: [
                    {
                        q: 'Что называют начальными условиями (НУ), какие величины относятся к независимым НУ и как их находят?',
                        options: [
                            { text: 'Значения токов и напряжений при t = 0₊; независимые НУ — i_L(0₊) и u_C(0₊), определяются по законам коммутации (i_L(0₊) = i_L(0₋), u_C(0₊) = u_C(0₋)) из расчёта цепи до коммутации', correct: true },
                            { text: 'Значения токов и напряжений при t → ∞; независимые НУ — токи во всех резисторах при t = 0₋', correct: false },
                            { text: 'Независимые НУ — производные токов и напряжений при t = 0₊, определяемые из схемы после коммутации', correct: false },
                            { text: 'Независимые НУ всегда равны нулю при любом состоянии цепи до коммутации', correct: false }
                        ]
                    },
                    {
                        q: 'Что такое зависимые начальные условия и как их находят в момент времени t = 0₊?',
                        options: [
                            { text: 'Значения остальных токов, напряжений и производных искомых функций при t = 0₊; определяются по независимым НУ с помощью законов Кирхгофа для схемы после коммутации при t = 0₊', correct: true },
                            { text: 'Значения тока в катушке и напряжения на конденсаторе при t = 0₋; определяются по закону Ома для синусоидального тока', correct: false },
                            { text: 'Значения постоянной составляющей после окончания переходного процесса', correct: false },
                            { text: 'Зависимые НУ не зависят от i_L(0₊) и u_C(0₊) и задаются произвольно', correct: false }
                        ]
                    },
                    {
                        q: 'Как в схеме при t = 0₊ с точки зрения законов Кирхгофа заменяются катушка индуктивности и конденсатор с известными независимыми НУ?',
                        options: [
                            { text: 'Катушка с током i_L(0₊) — источником тока i_L(0₊) (или при i_L(0₊) = 0 — обрывом), конденсатор с напряжением u_C(0₊) — источником напряжения u_C(0₊) (при u_C(0₊) = 0 — закороткой)', correct: true },
                            { text: 'Катушка заменяется идеальным источником напряжения L·i_L(0₊), а конденсатор — обрывом при любом u_C(0₊)', correct: false },
                            { text: 'Оба элемента при t = 0₊ заменяются на резисторы с сопротивлением 1 Ом', correct: false },
                            { text: 'Конденсатор заменяется идеальным источником тока C·u_C(0₊), а катушка — закороткой при любом токе', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 10,
                topic: '3_3 • Классический метод: свободная и принужденная составляющие',
                variants: [
                    {
                        q: 'В каком виде ищется общее решение линейного дифференциального уравнения в классическом методе и какова природа принужденной и свободной составляющих?',
                        options: [
                            { text: 'x(t) = x_пр(t) + x_св(t): принужденная — установившийся режим при t → ∞ (определяется источниками), свободная — решение однородного уравнения (определяется самой цепью и затухает)', correct: true },
                            { text: 'x(t) = x_пр(t) − x_св(t): свободная составляющая не затухает при t → ∞ и равна установившемуся значению', correct: false },
                            { text: 'x(t) = x_пр(t) · x_св(t): принужденная составляющая зависит только от начальных условий', correct: false },
                            { text: 'Общее решение равно только свободной составляющей, так как принужденная равна нулю при любом воздействии', correct: false }
                        ]
                    },
                    {
                        q: 'Как составляется характеристическое уравнение по однородному дифференциальному уравнению и на какой класс цепей распространяется разложение на принужденную и свободную составляющие?',
                        options: [
                            { text: 'Заменой производной d^k(x_св)/dt^k на p^k в однородном уравнении; разложение справедливо только для линейных цепей (по принципу наложения)', correct: true },
                            { text: 'Заменой всех производных на jω; разложение применимо к любым нелинейным цепям с диодами', correct: false },
                            { text: 'Приравниванием правой части к E_0 / R; справедливо только для цепей без индуктивности и ёмкости', correct: false },
                            { text: 'Заменой переменной t на 1/p в неоднородном уравнении с источником', correct: false }
                        ]
                    },
                    {
                        q: 'Как изменяется ток i(t) при замыкании ключа в последовательной R–L-цепи к источнику постоянной ЭДС E_0 при нулевом начальном токе i(0) = 0?',
                        options: [
                            { text: 'i(t) = (E_0 / R)·(1 − e^(−(R/L)·t)): ток плавно нарастает от 0 при t = 0 до установившегося значения i_пр = E_0 / R при t → ∞', correct: true },
                            { text: 'i(t) = (E_0 / R)·e^(−(R/L)·t): ток скачком достигает E_0 / R в момент t = 0 и затем спадает до нуля', correct: false },
                            { text: 'i(t) = E_0·R·(1 − e^(−(L/R)·t)): ток возрастает пропорционально произведению E_0·R', correct: false },
                            { text: 'i(t) = (E_0 / R)·sin(ωt): ток совершает незатухающие синусоидальные колебания', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 11,
                topic: '3_3 • Виды корней характеристического уравнения и постоянные интегрирования',
                variants: [
                    {
                        q: 'Какой вид имеет свободная составляющая x_св(t) для цепи первого порядка и для цепи второго порядка с различными вещественными корнями p_1 ≠ p_2?',
                        options: [
                            { text: '1-й порядок: x_св(t) = A·e^(pt) (одна постоянная A = x_св(0₊)); 2-й порядок (p_1 ≠ p_2): x_св(t) = A_1·e^(p_1·t) + A_2·e^(p_2·t)', correct: true },
                            { text: '1-й порядок: x_св(t) = A·t·e^(pt); 2-й порядок (p_1 ≠ p_2): x_св(t) = (A_1 + A_2·t)·e^(p_1·t)', correct: false },
                            { text: '1-й порядок: x_св(t) = A·sin(pt); 2-й порядок (p_1 ≠ p_2): x_св(t) = A·e^(−δt)·sin(ω_0·t + ψ)', correct: false },
                            { text: 'Для любых цепей 1-го и 2-го порядка свободная составляющая всегда равна A_1 + A_2·e^(pt)', correct: false }
                        ]
                    },
                    {
                        q: 'Какой вид имеет свободная составляющая при кратных вещественных корнях p_1 = p_2 = p и при комплексно-сопряжённых корнях p_(1,2) = −δ ± jω_0?',
                        options: [
                            { text: 'При p_1 = p_2 = p: x_св(t) = (A_1 + A_2·t)·e^(pt); при p_(1,2) = −δ ± jω_0: x_св(t) = A·e^(−δt)·sin(ω_0·t + ψ), где δ — коэффициент затухания, ω_0 — угловая частота', correct: true },
                            { text: 'При p_1 = p_2 = p: x_св(t) = A_1·e^(pt) + A_2·e^(−pt); при комплексно-сопряжённых корнях экспонента отсутствует', correct: false },
                            { text: 'При p_(1,2) = −δ ± jω_0: x_св(t) = (A_1 + A_2·t)·e^(−δt), колебаний нет', correct: false },
                            { text: 'Кратные и комплексно-сопряжённые корни в линейных электрических цепях невозможны', correct: false }
                        ]
                    },
                    {
                        q: 'Как находят две неизвестные постоянные интегрирования в цепи второго порядка (A_1, A_2 или A, ψ)?',
                        options: [
                            { text: 'Составляют систему из двух уравнений: подставляют t = 0₊ в выражение для x_св(t) и в его первую производную dx_св/dt', correct: true },
                            { text: 'Берут только значение x_св(0₊) и приравнивают вторую постоянную нулю', correct: false },
                            { text: 'Интегрируют выражение x_св(t) по времени от 0 до ∞ и приравнивают к E_0', correct: false },
                            { text: 'Постоянные интегрирования всегда равны значениям тока и напряжения при t → ∞', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 12,
                topic: '3_3 • Постоянная времени τ и длительность переходного процесса',
                variants: [
                    {
                        q: 'Как определяется постоянная времени τ для цепи с одним накопительным элементом и какой физический смысл она имеет?',
                        options: [
                            { text: 'τ = |1 / p|; это интервал времени, за который свободная составляющая уменьшается в e ≈ 2,72 раза по сравнению со своим начальным значением', correct: true },
                            { text: 'τ = |p|; это время, за которое свободная составляющая увеличивается в e раз', correct: false },
                            { text: 'τ = 1 / p²; это полный период колебаний в контуре с потерями', correct: false },
                            { text: 'τ = R + L; это время, за которое переходный процесс заканчивается точно на 100%', correct: false }
                        ]
                    },
                    {
                        q: 'Сколько времени на практике считается достаточным для завершения переходного процесса, хотя теоретически он длится бесконечно долго?',
                        options: [
                            { text: 'Примерно (3 ÷ 5)·τ', correct: true },
                            { text: 'Ровно 0,5·τ', correct: false },
                            { text: 'Не менее (50 ÷ 100)·τ', correct: false },
                            { text: 'Ровно 1 секунда для любой цепи', correct: false }
                        ]
                    },
                    {
                        q: 'Чему равна постоянная времени τ в последовательной цепи из резистора R и катушки индуктивности L?',
                        options: [
                            { text: 'τ = L / R (так как корень характеристического уравнения p = −R / L)', correct: true },
                            { text: 'τ = R / L', correct: false },
                            { text: 'τ = R · L', correct: false },
                            { text: 'τ = 1 / (R · L)', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 13,
                topic: '3_3 • Переходный процесс в последовательной r–L–C-цепи',
                variants: [
                    {
                        q: 'Какое дифференциальное уравнение второго порядка описывает напряжение на конденсаторе u_C(t) в последовательной r–L–C-цепи и каковы корни его характеристического уравнения?',
                        options: [
                            { text: 'L·C·(d²u_C/dt²) + r·C·(du_C/dt) + u_C = e(t); характеристическое уравнение L·C·p² + r·C·p + 1 = 0 имеет корни p_(1,2) = −r/(2L) ± √((r/(2L))² − 1/(L·C))', correct: true },
                            { text: 'r·C·(d²u_C/dt²) + L·C·(du_C/dt) + u_C = e(t); корни равны p_(1,2) = ±r/(2L)', correct: false },
                            { text: 'L·C·(d²u_C/dt²) + u_C = e(t) (слагаемое с r отсутствует всегда); корни p_(1,2) = ±1/√(L·C)', correct: false },
                            { text: '(d²u_C/dt²) + (r/C)·(du_C/dt) + L·C·u_C = e(t); корни p_(1,2) = −r/C ± √(L·C)', correct: false }
                        ]
                    },
                    {
                        q: 'Как связаны ток i(t) и напряжение на катушке u_L(t) с напряжением на конденсаторе u_C(t) при расчёте r–L–C-цепи классическим методом?',
                        options: [
                            { text: 'i(t) = C·(du_C(t)/dt) и u_L(t) = L·(di(t)/dt) = L·C·(d²u_C(t)/dt²)', correct: true },
                            { text: 'i(t) = L·(du_C(t)/dt) и u_L(t) = C·(di(t)/dt)', correct: false },
                            { text: 'i(t) = (1/C)·(du_C(t)/dt) и u_L(t) = u_C(t)', correct: false },
                            { text: 'i(t) = r·(du_C(t)/dt) и u_L(t) = −u_C(t)', correct: false }
                        ]
                    },
                    {
                        q: 'Каков принужденный ток i_пр(t) и принужденное напряжение на конденсаторе u_Cпр(t) при подключении последовательной r–L–C-цепи к источнику синусоидальной ЭДС e(t) = E_m·sin(ωt + ψ)?',
                        options: [
                            { text: 'i_пр(t) = I_m·sin(ωt + ψ − φ) и u_Cпр(t) = U_Cm·sin(ωt + ψ − φ − π/2) (в методичке приведена запись u_Cпр(t) = U_Cm·sin(ωt + ψ − φ + π/2) при Z = √(r² + (ωL − 1/(ωC))²))', correct: true },
                            { text: 'i_пр(t) = (E_m / r)·sin(ωt) и u_Cпр(t) = E_m (постоянная величина)', correct: false },
                            { text: 'i_пр(t) = I_m·cos(ωt + ψ) и u_Cпр(t) = 0', correct: false },
                            { text: 'i_пр(t) = I_m·sin(ωt + ψ + φ) и u_Cпр(t) = U_Cm·sin(ωt)', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 14,
                topic: '3_3 • Операторный метод: преобразование Лапласа, оригинал и изображение',
                variants: [
                    {
                        q: 'Какой формулой задаётся прямое преобразование Лапласа, как обозначается соответствие оригинала f(t) и изображения F(p), и что представляет собой переменная p?',
                        options: [
                            { text: 'F(p) = ∫[0..∞] f(t)·e^(−pt) dt (обозначается F(p) ≑ f(t) или L[f(t)] = F(p)); p = s + jω — комплексная переменная', correct: true },
                            { text: 'F(p) = ∫[−∞..∞] f(t)·e^(pt) dt; p — всегда действительное положительное число, не зависящее от частоты', correct: false },
                            { text: 'F(p) = ∫[0..T] f(t)·e^(−jpt) dt; p — период синусоидального колебания', correct: false },
                            { text: 'F(p) = (1/p)·∫[0..∞] f(t) dt; p — активное сопротивление ветви', correct: false }
                        ]
                    },
                    {
                        q: 'Каким условиям должна удовлетворять функция f(t) для существования преобразования Лапласа и какой формулой выражается обратное преобразование Лапласа?',
                        options: [
                            { text: 'f(t) ≡ 0 при t < 0, |f(t)| < M·e^(s_0·t) при t > 0 (M > 0, s_0 ≥ 0) и условия Дирихле на конечных отрезках; обратное преобразование: f(t) = (1 / (2πj))·∫[c−j∞..c+j∞] F(p)·e^(pt) dp', correct: true },
                            { text: 'f(t) должна быть периодической с периодом T = 2π и не иметь разрывов; обратное преобразование: f(t) = ∫[0..∞] F(p)·e^(−pt) dp', correct: false },
                            { text: '|f(t)| должна убывать быстрее e^(−10t) при t → ∞; обратное преобразование сводится к умножению на p', correct: false },
                            { text: 'Функция f(t) должна быть отлична от нуля при t < 0; обратное преобразование: f(t) = 2πj·∫[0..∞] F(p) dp', correct: false }
                        ]
                    },
                    {
                        q: 'Как при прямом преобразовании Лапласа преобразуются операции дифференцирования и интегрирования оригинала f(t)?',
                        options: [
                            { text: 'Дифференцирование заменяется умножением на p (с учётом начального значения: L[f′(t)] = p·F(p) − f(0)), а интегрирование ∫[0..t] f(τ) dτ — делением на p: F(p) / p', correct: true },
                            { text: 'Дифференцирование заменяется делением на p, а интегрирование — умножением на p', correct: false },
                            { text: 'И дифференцирование, и интегрирование заменяются умножением на p²', correct: false },
                            { text: 'При преобразовании Лапласа производные и интегралы остаются без изменений', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 15,
                topic: '3_3 • Таблица базовых оригиналов и изображений по Лапласу',
                variants: [
                    {
                        q: 'Каковы операторные изображения функций 1 (единичной функции Хевисайда η(t)), t, t^n (n ∈ N) и e^(−αt)?',
                        options: [
                            { text: '1 ≑ 1/p,   t ≑ 1/p²,   t^n ≑ n! / p^(n+1),   e^(−αt) ≑ 1 / (p + α)', correct: true },
                            { text: '1 ≑ p,   t ≑ p²,   t^n ≑ p^(n+1) / n!,   e^(−αt) ≑ 1 / (p − α) (для затухающей экспоненты с α > 0)', correct: false },
                            { text: '1 ≑ 1/p²,   t ≑ 1/p,   e^(−αt) ≑ α / (p + α)', correct: false },
                            { text: '1 ≑ 1/(p + 1),   t^n ≑ n / p^n,   e^(−αt) ≑ p / (p + α)', correct: false }
                        ]
                    },
                    {
                        q: 'Каковы изображения функций sin(ωt), cos(ωt), sin(ωt + ψ) и cos(ωt + ψ)?',
                        options: [
                            { text: 'sin(ωt) ≑ ω / (p² + ω²),   cos(ωt) ≑ p / (p² + ω²),   sin(ωt + ψ) ≑ (p·sin(ψ) + ω·cos(ψ)) / (p² + ω²),   cos(ωt + ψ) ≑ (p·cos(ψ) − ω·sin(ψ)) / (p² + ω²)', correct: true },
                            { text: 'sin(ωt) ≑ p / (p² + ω²),   cos(ωt) ≑ ω / (p² + ω²)', correct: false },
                            { text: 'sin(ωt) ≑ ω / (p² − ω²),   cos(ωt) ≑ p / (p² − ω²)', correct: false },
                            { text: 'sin(ωt + ψ) ≑ (ω·sin(ψ)) / (p² + ω²),   cos(ωt + ψ) ≑ (p·sin(ψ)) / (p² + ω²)', correct: false }
                        ]
                    },
                    {
                        q: 'Каковы изображения функций (1/α)·(1 − e^(−αt)), t·e^(−αt) и e^(−αt)·sin(ωt)?',
                        options: [
                            { text: '(1/α)·(1 − e^(−αt)) ≑ 1 / (p·(p + α)),   t·e^(−αt) ≑ 1 / (p + α)²,   e^(−αt)·sin(ωt) ≑ ω / ((p + α)² + ω²)', correct: true },
                            { text: 't·e^(−αt) ≑ 1 / (p·(p + α)),   e^(−αt)·sin(ωt) ≑ (p + α) / (p² + ω²)', correct: false },
                            { text: '(1/α)·(1 − e^(−αt)) ≑ α / (p + α),   t·e^(−αt) ≑ 1 / (p + α)', correct: false },
                            { text: 'e^(−αt)·sin(ωt) ≑ ω / (p² − (p + α)²)', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 16,
                topic: '3_3 • Свойства преобразования Лапласа',
                variants: [
                    {
                        q: 'Как формулируются свойства линейности, подобия, запаздывания и смещения (затухания) преобразования Лапласа?',
                        options: [
                            { text: 'Линейность: α·f(t) + β·g(t) ≑ α·F(p) + β·G(p); подобие (α > 0): f(αt) ≑ (1/α)·F(p/α); запаздывание (t > τ > 0): f(t − τ) ≑ e^(−pτ)·F(p); смещение: e^(−λt)·f(t) ≑ F(p + λ)', correct: true },
                            { text: 'Линейность: f(t)·g(t) ≑ F(p)·G(p); запаздывание: f(t − τ) ≑ e^(pτ)·F(p); смещение: e^(−λt)·f(t) ≑ F(p − λ)', correct: false },
                            { text: 'Подобие: f(αt) ≑ α·F(αp); запаздывание: f(t − τ) ≑ F(p) / (pτ)', correct: false },
                            { text: 'Линейность выполняется только для сумм синусоид без постоянных коэффициентов α, β', correct: false }
                        ]
                    },
                    {
                        q: 'Каково изображение свёрнутого интеграла (теорема об умножении изображений) и как выглядит формула изображения периодической функции с периодом T?',
                        options: [
                            { text: 'Свёртка ∫[0..t] f(τ)·g(t − τ) dτ ≑ F(p)·G(p); периодический оригинал f(t) = f(t + T) ≑ (1 / (1 − e^(−pT)))·∫[0..T] f(t)·e^(−pt) dt', correct: true },
                            { text: 'Свёртка ∫[0..t] f(τ)·g(t − τ) dτ ≑ F(p) / G(p); периодический оригинал ≑ (1 − e^(−pT))·∫[0..T] f(t) dt', correct: false },
                            { text: 'Умножение изображений соответствует произведению оригиналов f(t)·g(t) в любой линейной цепи', correct: false },
                            { text: 'Периодическая функция не имеет изображения по Лапласу из-за бесконечного числа периодов', correct: false }
                        ]
                    },
                    {
                        q: 'Каковы операторные формулы для n-й производной оригинала f^(n)(t), интегрирования оригинала и умножения на (−1)^n·t^n?',
                        options: [
                            { text: 'f^(n)(t) ≑ p^n·(F(p) − f(0)/p − … − f^(n−1)(0)/p^n);   ∫[0..t] f(τ) dτ ≑ F(p)/p;   (−1)^n·t^n·f(t) ≑ F^(n)(p)', correct: true },
                            { text: 'f^(n)(t) ≑ F(p) / p^n;   ∫[0..t] f(τ) dτ ≑ p·F(p);   t·f(t) ≑ F′(p)', correct: false },
                            { text: 'f^(n)(t) ≑ p^n·F(p) без учёта начальных значений при любом порядке n', correct: false },
                            { text: '∫[0..t] f(τ) dτ ≑ ∫[p..∞] F(p) dp;   (−1)^n·t^n·f(t) ≑ p^n·F(p)', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 17,
                topic: '3_3 • Операторные схемы замещения элементов R, L, C и источников',
                variants: [
                    {
                        q: 'Каковы операторные сопротивления и проводимости резистора, катушки индуктивности и конденсатора в операторной схеме замещения?',
                        options: [
                            { text: 'Резистор: Z_R = r (Y_R = 1/r); индуктивность: Z_L = p·L (Y_L = 1 / (p·L)); ёмкость: Z_C = 1 / (p·C) (Y_C = p·C)', correct: true },
                            { text: 'Индуктивность: Z_L = 1 / (p·L); ёмкость: Z_C = p·C (аналогично реактивным сопротивлениям в комплексной форме)', correct: false },
                            { text: 'Резистор: Z_R = p·r; индуктивность: Z_L = L / p; ёмкость: Z_C = p / C', correct: false },
                            { text: 'Индуктивность: Z_L = jωL; ёмкость: Z_C = 1 / (jωC) с заменой jω на 1/p', correct: false }
                        ]
                    },
                    {
                        q: 'Как в операторной схеме замещения учитывается начальный ток катушки i_L(0₋) и начальное напряжение конденсатора u_C(0₋)?',
                        options: [
                            { text: 'Индуктивность представляется ветвью с сопротивлением p·L и последовательным источником ЭДС L·i_L(0₋) (или параллельным источником тока i_L(0₋)/p); ёмкость — ветвью с сопротивлением 1/(p·C) и последовательным источником ЭДС −u_C(0₋)/p (или параллельным источником тока C·u_C(0₋))', correct: true },
                            { text: 'Начальные условия учитываются только при t = 0₋, а в операторной схеме источники замещаются закоротками', correct: false },
                            { text: 'Индуктивность заменяется источником тока p·L·i_L(0₋), а ёмкость — источником напряжения p·C·u_C(0₋)', correct: false },
                            { text: 'В операторной схеме начальные условия вообще не вводятся, так как они заданы в оригинале', correct: false }
                        ]
                    },
                    {
                        q: 'Как изображаются в операторной форме источник ЭДС e(t) и источник тока j(t) и какие методы расчёта можно применять к операторной схеме?',
                        options: [
                            { text: 'Изображаются как E(p) = L[e(t)] и J(p) = L[j(t)]; к операторной схеме применимы все методы расчёта цепей (законы Кирхгофа, контурные токи, узловые потенциалы, эквивалентный генератор и др.)', correct: true },
                            { text: 'Любой источник постоянной ЭДС E_0 изображается как p·E_0; допускается только метод контурных токов', correct: false },
                            { text: 'Источники в операторной схеме заменяются резисторами; допускается только метод наложения', correct: false },
                            { text: 'Источники ЭДС преобразуются в E(0)/p независимо от вида e(t)', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 18,
                topic: '3_3 • Теорема разложения и этапы операторного метода',
                variants: [
                    {
                        q: 'Какова последовательность основных этапов расчёта переходного процесса операторным методом?',
                        options: [
                            { text: '1) Расчёт цепи до коммутации и нахождение независимых НУ; 2) составление операторной схемы замещения после коммутации; 3) расчёт операторной схемы для нахождения изображений; 4) переход от изображений к оригиналам', correct: true },
                            { text: '1) Составление дифференциального уравнения; 2) нахождение корней характеристического уравнения; 3) определение постоянных интегрирования по производным; 4) построение векторной диаграммы', correct: false },
                            { text: '1) Переход к комплексной форме; 2) расчёт активной и реактивной мощностей; 3) применение теоремы об умножении изображений; 4) вычисление коэффициента мощности', correct: false },
                            { text: '1) Определение t → ∞; 2) удаление всех реактивных элементов; 3) обратное преобразование Лапласа до расчёта схемы', correct: false }
                        ]
                    },
                    {
                        q: 'По какой формуле теоремы разложения находят оригинал f(t), если операторное изображение представлено в виде дроби F(p) = F_1(p) / F_2(p) с простыми корнями p_1, p_2, …, p_n уравнения F_2(p) = 0?',
                        options: [
                            { text: 'f(t) = ∑[k=1..n] (F_1(p_k) / F_2′(p_k)) · e^(p_k·t)', correct: true },
                            { text: 'f(t) = ∑[k=1..n] (F_2′(p_k) / F_1(p_k)) · e^(p_k·t)', correct: false },
                            { text: 'f(t) = ∑[k=1..n] F_1(p_k) · F_2(p_k) · e^(−p_k·t)', correct: false },
                            { text: 'f(t) = F_1(0) / F_2(0) + ∑[k=1..n] F_2′(p_k) · e^(p_k·t) (без деления на F_2′(p_k))', correct: false }
                        ]
                    },
                    {
                        q: 'Как находится оригинал тока i(t) при подключении цепи R–L с i(0) = 0 к источнику постоянной ЭДС E_0 операторным методом (I(p) = E_0 / (p·(pL + R)))?',
                        options: [
                            { text: 'Корни знаменателя p_1 = 0 и p_2 = −R / L; по теореме разложения: i(t) = (E_0 / R)·e^0 + (E_0 / (−2·(R/L)·L + R))·e^(−(R/L)·t) = (E_0 / R)·(1 − e^(−(R/L)·t))', correct: true },
                            { text: 'Корни p_1 = 0 и p_2 = R / L; оригинал равен i(t) = (E_0 / R)·(1 + e^((R/L)·t))', correct: false },
                            { text: 'Знаменатель не имеет корней, поэтому оригинал равен i(t) = (E_0 / (pL + R))·e^(−Rt)', correct: false },
                            { text: 'По теореме разложения ток равен i(t) = E_0·L·(1 − e^(−(R/L)·t))', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 19,
                topic: '3_3 • Определение начальных и послекоммутационных величин в цепях',
                variants: [
                    {
                        q: 'В цепи из примера с ключом (E = 180 В, L = 0,1 Гн, C = 10 мкФ, R_1 = 20 Ом, R_2 = 40 Ом, ключ замкнут до t = 0 и размыкается при t = 0) каковы значения до коммутации (t = 0₋)?',
                        options: [
                            { text: 'i_L(0₋) = i_R1(0₋) = 180 / 20 = 9 А,   i_C(0₋) = i_R2(0₋) = 0 А,   u_C(0₋) = u_R1(0₋) = 180 В,   u_L(0₋) = u_R2(0₋) = 0 В', correct: true },
                            { text: 'i_L(0₋) = 3 А,   i_C(0₋) = 9 А,   u_C(0₋) = 60 В,   u_L(0₋) = 180 В', correct: false },
                            { text: 'i_L(0₋) = 0 А,   u_C(0₋) = 0 В,   u_R1(0₋) = 0 В (так как ключ был замкнут)', correct: false },
                            { text: 'i_R2(0₋) = 4,5 А,   u_R2(0₋) = 180 В,   u_C(0₋) = 120 В', correct: false }
                        ]
                    },
                    {
                        q: 'В той же цепи (E = 180 В, R_1 = 20 Ом, R_2 = 40 Ом) сразу после размыкания ключа (t = 0₊), когда i_L(0₊) = 9 А и u_C(0₊) = 180 В, чему равны токи i_R1(0₊), i_R2(0₊) и i_C(0₊)?',
                        options: [
                            { text: 'i_R1(0₊) = i_R2(0₊) = 180 / (20 + 40) = 3 А, а ток конденсатора i_C(0₊) = i_L(0₊) − i_R2(0₊) = 9 − 3 = 6 А', correct: true },
                            { text: 'i_R1(0₊) = 9 А,   i_R2(0₊) = 0 А,   i_C(0₊) = 9 А', correct: false },
                            { text: 'i_R1(0₊) = 3 А,   i_R2(0₊) = 6 А,   i_C(0₊) = 3 А', correct: false },
                            { text: 'i_C(0₊) = 0 А, а i_R1(0₊) = 180 / 20 = 9 А', correct: false }
                        ]
                    },
                    {
                        q: 'В той же цепи при t = 0₊ чему равны напряжения u_R1(0₊), u_R2(0₊) и u_L(0₊)?',
                        options: [
                            { text: 'u_R1(0₊) = 3 · 20 = 60 В,   u_R2(0₊) = 3 · 40 = 120 В,   u_L(0₊) = 0 В (так как источник E и напряжение на конденсаторе u_C(0₊) = 180 В уравновешивают друг друга в левом контуре)', correct: true },
                            { text: 'u_R1(0₊) = 180 В,   u_R2(0₊) = 0 В,   u_L(0₊) = 180 В', correct: false },
                            { text: 'u_R1(0₊) = 120 В,   u_R2(0₊) = 60 В,   u_L(0₊) = 60 В', correct: false },
                            { text: 'u_L(0₊) = 180 В, а u_R1(0₊) = u_R2(0₊) = 90 В', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 20,
                topic: '3_3 • Зависимые производные в начальный момент времени t = 0₊',
                variants: [
                    {
                        q: 'Как определяется зависимая начальная производная (du_C / dt) при t = 0₊ напряжения на конденсаторе ёмкостью C в момент коммутации t = 0₊?',
                        options: [
                            { text: '(du_C / dt)|_(0₊) = i_C(0₊) / C (из соотношения i_C(t) = C · (du_C(t) / dt) для момента t = 0₊)', correct: true },
                            { text: '(du_C / dt)|_(0₊) = C · i_C(0₊)', correct: false },
                            { text: '(du_C / dt)|_(0₊) = u_C(0₊) / C', correct: false },
                            { text: 'Производная (du_C / dt)|_(0₊) всегда равна нулю при любых начальных условиях', correct: false }
                        ]
                    },
                    {
                        q: 'Как определяется зависимая начальная производная (di_L / dt) при t = 0₊ тока в катушке индуктивности L в момент коммутации t = 0₊?',
                        options: [
                            { text: '(di_L / dt)|_(0₊) = u_L(0₊) / L (из уравнения для напряжения на катушке u_L(t) = L · (di_L(t) / dt) при t = 0₊)', correct: true },
                            { text: '(di_L / dt)|_(0₊) = L · u_L(0₊)', correct: false },
                            { text: '(di_L / dt)|_(0₊) = i_L(0₊) / L', correct: false },
                            { text: 'Производная (di_L / dt)|_(0₊) определяется только по току в резисторе до коммутации', correct: false }
                        ]
                    },
                    {
                        q: 'В схеме с резисторами r_1, r_2, r_3, катушкой L и незаряженным конденсатором C (u_C(0₊) = 0, i_2(0₊) = U / (r_1 + r_2)), как из уравнения контура r_1·i_1(0₊) + r_2·i_2(0₊) + L·(di_2/dt)|_(0₊) = U выражается (di_2/dt)|_(0₊)?',
                        options: [
                            { text: '(di_2/dt)|_(0₊) = (U − r_1·i_1(0₊) − r_2·i_2(0₊)) / L', correct: true },
                            { text: '(di_2/dt)|_(0₊) = (U + r_1·i_1(0₊) + r_2·i_2(0₊)) / L', correct: false },
                            { text: '(di_2/dt)|_(0₊) = L · (U − r_1·i_1(0₊) − r_2·i_2(0₊))', correct: false },
                            { text: '(di_2/dt)|_(0₊) = (r_1·i_1(0₊) + r_2·i_2(0₊)) / (r_1 + r_2)', correct: false }
                        ]
                    }
                ]
            }
        ]
    },
    {
        id: 'part1_par4',
        badge: 'Часть I • § 4 (материалы 4_1–4_6)',
        title: 'Методы расчёта переходных процессов в линейных цепях',
        description: '20 теоретических вопросов по § 4 (классический, операторный, смешанный, частотный/спектральный методы, метод интеграла Дюамеля и метод переменных состояния • по 3 варианта формулировки • 60 вопросов в банке).',
        available: true,
        questions: [
            {
                id: 1,
                topic: '4_1 • Обзор методов анализа переходных процессов',
                variants: [
                    {
                        q: 'Какие пять основных методов анализа переходных процессов в линейных электрических цепях выделены в материалах параграфа?',
                        options: [
                            { text: 'Классический, операторный (преобразование Лапласа), частотный/спектральный (преобразование Фурье), метод интеграла наложения (Дюамеля) и метод переменных состояния (форма Коши)', correct: true },
                            { text: 'Метод контурных токов, метод узловых потенциалов, метод эквивалентного генератора, метод симметричных составляющих и графический метод', correct: false },
                            { text: 'Метод гармонического баланса, метод фазовых плоскостей, метод усреднения Крылова — Боголюбова, метод Рунге — Кутты и метод конечных элементов', correct: false },
                            { text: 'Метод комплексных амплитуд, метод векторных диаграмм, метод двух ваттметров, метод наложения и метод контурных ЭДС', correct: false }
                        ]
                    },
                    {
                        q: 'В чём суть классического, операторного и частотного (спектрального) методов анализа переходных процессов?',
                        options: [
                            { text: 'Классический — прямое интегрирование дифференциальных уравнений; операторный — решение алгебраических уравнений по Лапласу с переходом к оригиналам; частотный — на основе преобразования Фурье (важен при синтезе и анализе частот)', correct: true },
                            { text: 'Классический работает только с изображениями по Лапласу; операторный интегрирует дифференциальные уравнения во времени; частотный применим только для постоянного тока', correct: false },
                            { text: 'Частотный метод основан на преобразовании Лапласа; операторный — на рядах Фурье; классический заменяет все элементы на активные сопротивления', correct: false },
                            { text: 'Все три метода сводят цепь к эквивалентному генератору на постоянном токе без решения уравнений', correct: false }
                        ]
                    },
                    {
                        q: 'В чём состоит сущность метода интеграла наложения (Дюамеля) и метода переменных состояния?',
                        options: [
                            { text: 'Интеграл Дюамеля применяется при сложной форме возмущающего воздействия (разложение на элементарные скачки/импульсы); метод переменных состояния сводит уравнение n-го порядка к системе из n уравнений первого порядка в форме Коши', correct: true },
                            { text: 'Интеграл Дюамеля используется только для периодических синусоидальных сигналов; метод переменных состояния — только для цепей без катушек и конденсаторов', correct: false },
                            { text: 'Метод переменных состояния заменяет систему дифференциальных уравнений одним алгебраическим уравнением; интеграл Дюамеля не использует переходную характеристику', correct: false },
                            { text: 'Оба метода предназначены исключительно для нелинейных цепей с переменными во времени параметрами', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 2,
                topic: '4_1 • Законы коммутации и классический расчёт цепи с ключом',
                variants: [
                    {
                        q: 'Как формулируются первый и второй законы коммутации и почему ток в индуктивности i_L(t) и напряжение на ёмкости u_C(t) изменяются плавно?',
                        options: [
                            { text: 'Первый закон: i_L(0₋) = i_L(0₊); второй закон: u_C(0₋) = u_C(0₊) — энергия магнитного и электрического полей не может измениться мгновенно без бесконечной мощности, поэтому величины начинают изменяться плавно', correct: true },
                            { text: 'Первый закон: u_C(0₋) = u_C(0₊); второй закон: i_L(0₋) = 0 при любой коммутации, а ток меняется скачком', correct: false },
                            { text: 'По законам коммутации при t = 0₊ токи в индуктивностях и напряжения на ёмкостях всегда обнуляются', correct: false },
                            { text: 'Законы коммутации утверждают, что ток в резисторе не может меняться скачком, а ток в катушке меняется мгновенно', correct: false }
                        ]
                    },
                    {
                        q: 'Каковы основные этапы расчёта переходного процесса классическим методом (по схеме замещения и дифференциальному уравнению n-го порядка)?',
                        options: [
                            { text: '1) Расчёт до коммутации и нахождение НУ (i_L, u_C); 2) составление уравнений по законам Кирхгофа и вольт-амперным соотношениям элементов после коммутации; 3) приведение к дифференциальному уравнению n-го порядка; 4) нахождение i(t) = i_св(t) + i_пр(t) и постоянных A_k', correct: true },
                            { text: '1) Составление операторной схемы с pL и 1/(pC); 2) применение теоремы разложения; 3) расчёт спектральной плотности по Фурье', correct: false },
                            { text: '1) Нахождение принужденной составляющей при t = 0; 2) обнуление свободной составляющей; 3) построение амплитудного спектра', correct: false },
                            { text: '1) Замена всех источников на резисторы; 2) запись матриц C и D; 3) численное интегрирование в Matlab', correct: false }
                        ]
                    },
                    {
                        q: 'В примере 5.7 (R_1 = R_2 = R_3 = 10 Ом, L = 0,1 Гн, E_1 = 30 В, ключ замыкается при t = 0) чему равны начальный ток i_L(0₊), принужденный ток i_Lпр и итоговый закон i_L(t)?',
                        options: [
                            { text: 'i_L(0₋) = i_L(0₊) = 1 А, i_Lпр = E_1 / R_1 = 30 / 10 = 3 А, корень p = −50 с⁻¹, итоговая формула: i_L(t) = 3 − 2·e^(−50t) [А]', correct: true },
                            { text: 'i_L(0₊) = 3 А, i_Lпр = 1 А, p = +50 с⁻¹, итоговая формула: i_L(t) = 1 + 2·e^(50t) [А]', correct: false },
                            { text: 'i_L(0₊) = 0 А, i_Lпр = 1,5 А, p = −10 с⁻¹, итоговая формула: i_L(t) = 1,5·(1 − e^(−10t)) [А]', correct: false },
                            { text: 'i_L(0₊) = 1 А, i_Lпр = 6 А, p = −500 с⁻¹, итоговая формула: i_L(t) = 6 − 5·e^(−500t) [А]', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 3,
                topic: '4_1 • Характеристическое уравнение и вид свободной составляющей',
                variants: [
                    {
                        q: 'Какой вид имеет свободная составляющая при вещественных различных корнях p_1, p_2, …, p_n характеристического уравнения?',
                        options: [
                            { text: 'i_св(t) = ∑[k=1..n] A_k · e^(p_k·t)', correct: true },
                            { text: 'i_св(t) = ∑[k=1..n] A_k · t^(k−1) · e^(p_k·t)', correct: false },
                            { text: 'i_св(t) = ∑ A_k · e^(−δ_k·t) · sin(ω_k·t + ψ_k)', correct: false },
                            { text: 'i_св(t) = ∑[k=1..n] A_k · cos(p_k·t)', correct: false }
                        ]
                    },
                    {
                        q: 'Какой вид имеет свободная составляющая при кратных вещественных корнях (p_1 = p_2 = … = p_m = p, m < n) и при парах комплексно-сопряжённых корней p_(k,k+1) = −δ_k ± jω_k?',
                        options: [
                            { text: 'При кратных корнях: ∑[k=1..m] A_k · t^(k−1) · e^(pt) + ∑[k=m+1..n] A_k · e^(p_k·t); при комплексно-сопряжённых: ∑ A_k · e^(−δ_k·t) · sin(ω_k·t + ψ_k)', correct: true },
                            { text: 'При кратных корнях: ∑ A_k · sin(p_k·t); при комплексно-сопряжённых: ∑ A_k · t^k · e^(p_k·t)', correct: false },
                            { text: 'При кратных корнях свободная составляющая равна нулю; при комплексно-сопряжённых — константе', correct: false },
                            { text: 'В обоих случаях используется формула ∑ A_k · e^(jω_k·t) без затухания', correct: false }
                        ]
                    },
                    {
                        q: 'В примере 5.7 (дифференциальное уравнение di_L/dt + (R_1·R_2 / (L·(R_1 + R_2)))·i_L = (E_1·R_2) / (L·(R_1 + R_2)) при R_1 = R_2 = 10 Ом, L = 0,1 Гн, E_1 = 30 В) к какому числовому виду приводится уравнение?',
                        options: [
                            { text: 'di_L/dt + 50·i_L = 150 (характеристическое уравнение p + 50 = 0 даёт корень p = −50)', correct: true },
                            { text: 'di_L/dt + 150·i_L = 50 (характеристическое уравнение p + 150 = 0 даёт корень p = −150)', correct: false },
                            { text: 'di_L/dt + 5·i_L = 30 (характеристическое уравнение p + 5 = 0 даёт корень p = −5)', correct: false },
                            { text: 'di_L/dt + 100·i_L = 300 (характеристическое уравнение p + 100 = 0 даёт корень p = −100)', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 4,
                topic: '4_2 • Операторные схемы замещения элементов R, L, C и источников',
                variants: [
                    {
                        q: 'Как изображаются в операторной схеме замещения резистор R, катушка индуктивности L с начальным током i(0) и конденсатор C с начальным напряжением u(0)?',
                        options: [
                            { text: 'Резистор — сопротивление R; катушка — последовательное соединение сопротивления pL и ЭДС L·i(0); конденсатор — последовательное соединение сопротивления 1/(pC) и ЭДС −u(0)/p (при выбранных направлениях)', correct: true },
                            { text: 'Резистор — pR; катушка — 1/(pL) и ЭДС i(0)/p; конденсатор — pC и ЭДС C·u(0)', correct: false },
                            { text: 'Катушка — только сопротивление pL без источника ЭДС; конденсатор — только 1/(pC) без источника ЭДС', correct: false },
                            { text: 'Резистор — 1/R; катушка — L/p и ЭДС p·i(0); конденсатор — p/C и ЭДС u(0)·p', correct: false }
                        ]
                    },
                    {
                        q: 'Какими интегралами задаются операторные изображения I_0(p) и E_l(p) для токов и ЭДС источников в операторном методе?',
                        options: [
                            { text: 'I_0(p) = ∫[0..∞] i_0(t) · e^(−pt) dt   и   E_l(p) = ∫[0..∞] e_0(t) · e^(−pt) dt', correct: true },
                            { text: 'I_0(p) = ∫[−∞..∞] i_0(t) · e^(pt) dt   и   E_l(p) = ∫[−∞..∞] e_0(t) · e^(pt) dt', correct: false },
                            { text: 'I_0(p) = ∫[0..T] i_0(t) · e^(−jωt) dt   и   E_l(p) = ∫[0..T] e_0(t) · e^(−jωt) dt', correct: false },
                            { text: 'I_0(p) = (1/p) · ∫[0..∞] i_0(t) dt   и   E_l(p) = p · ∫[0..∞] e_0(t) dt', correct: false }
                        ]
                    },
                    {
                        q: 'Какой формулой выражается обратное преобразование Лапласа и по какой формуле теоремы разложения находят оригинал f(t) для дроби F(p) = F_1(p) / F_2(p) с простыми корнями p_1, …, p_n?',
                        options: [
                            { text: 'Обратное преобразование: f(t) = (1 / (2πj)) · ∫[c−jω..c+jω] F(p) · e^(pt) dp; теорема разложения: f(t) = ∑[k=1..n] (F_1(p_k) / F_2′(p_k)) · e^(p_k·t)', correct: true },
                            { text: 'Теорема разложения: f(t) = ∑[k=1..n] (F_2′(p_k) / F_1(p_k)) · e^(p_k·t)', correct: false },
                            { text: 'Теорема разложения: f(t) = ∑[k=1..n] F_1(p_k) · F_2(p_k) · e^(−p_k·t)', correct: false },
                            { text: 'Обратное преобразование: f(t) = 2πj · ∫[0..∞] F(p) · e^(−pt) dp', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 5,
                topic: '4_2 • Операторный расчёт цепи (пример 5.7)',
                variants: [
                    {
                        q: 'В примере 5.7 (R_1 = R_2 = R_3 = 10 Ом, L = 0,1 Гн, E_1 = 30 В, i_L(0₋) = i_L(0₊) = 1 А) к какому операторному изображению I_L(p) приводится ток в ветви с индуктивностью?',
                        options: [
                            { text: 'I_L(p) = (15 + 0,1·p) / (p · (5 + 0,1·p))', correct: true },
                            { text: 'I_L(p) = (30 + 0,1·p) / (p · (10 + 0,1·p))', correct: false },
                            { text: 'I_L(p) = 15 / (5 + 0,1·p)²', correct: false },
                            { text: 'I_L(p) = (15 − 0,1·p) / (p · (5 − 0,1·p))', correct: false }
                        ]
                    },
                    {
                        q: 'Какие корни знаменателя и чему равна производная знаменателя (0,1·p² + 5·p)′ при применении теоремы разложения к I_L(p) = (15 + 0,1·p) / (p·(5 + 0,1·p)) в примере 5.7?',
                        options: [
                            { text: 'Корни: p_1 = 0 и p_2 = −50; производная знаменателя: (0,1·p² + 5·p)′ = 0,2·p + 5', correct: true },
                            { text: 'Корни: p_1 = 0 и p_2 = +50; производная знаменателя: 0,1·p + 5', correct: false },
                            { text: 'Корни: p_1 = −5 и p_2 = −50; производная знаменателя: 0,2·p − 5', correct: false },
                            { text: 'Корень один кратный p = −50; производная знаменателя: 5·p', correct: false }
                        ]
                    },
                    {
                        q: 'Какой результат даёт подстановка корней p_1 = 0 и p_2 = −50 в формулу теоремы разложения i_L(t) = ∑[k=1..2] ((15 + 0,1·p_k) / (0,2·p_k + 5)) · e^(p_k·t) в примере 5.7?',
                        options: [
                            { text: 'i_L(t) = (15 + 0)/(0 + 5) + ((15 + 0,1·(−50))/(0,2·(−50) + 5)) · e^(−50t) = 3 − 2·e^(−50t) [А]', correct: true },
                            { text: 'i_L(t) = 3 + 2·e^(−50t) [А]', correct: false },
                            { text: 'i_L(t) = 1 + 2·e^(−50t) [А]', correct: false },
                            { text: 'i_L(t) = 3 − 2·e^(50t) [А]', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 6,
                topic: '4_3 • Смешанный метод расчёта переходных процессов',
                variants: [
                    {
                        q: 'В чём суть смешанного метода расчёта переходных процессов и как находятся начальные условия для свободной составляющей?',
                        options: [
                            { text: 'Решение ищется как i_L = i_Lсв + i_Lпр или u_C = u_Cсв + u_Cпр: принужденная составляющая находится как в классическом методе, а свободная — операторным методом без внешних источников с НУ: i_Lсв(0) = i_L(0) − i_Lпр(0), u_Cсв(0) = u_C(0) − u_Cпр(0)', correct: true },
                            { text: 'Обе составляющие находятся только преобразованием Фурье, а начальные условия свободной составляющей равны i_L(0) + i_Lпр(0)', correct: false },
                            { text: 'Свободная составляющая находится классическим интегрированием, а принужденная — по теореме разложения в операторной схеме с источниками', correct: false },
                            { text: 'Смешанный метод применяется только когда принужденная составляющая равна нулю', correct: false }
                        ]
                    },
                    {
                        q: 'Какое преимущество даёт смешанный метод по сравнению с классическим и чисто операторным?',
                        options: [
                            { text: 'Позволяет избежать нахождения постоянных интегрирования и выделения принужденной составляющей в операторной схеме (так как внешние источники в схеме для свободной составляющей отсутствуют)', correct: true },
                            { text: 'Позволяет полностью отказаться от определения начальных условий и не составлять уравнений Кирхгофа', correct: false },
                            { text: 'Автоматически решает нелинейные цепи без использования численных методов', correct: false },
                            { text: 'Исключает необходимость вычислять производную знаменателя при обратном преобразовании', correct: false }
                        ]
                    },
                    {
                        q: 'При расчёте цепи с ключом при t = 0, L и R при E_0 = const (i(0) = 0) смешанным методом чему равны i_пр(t), i_св(0), I_св(p) и итоговый ток i(t)?',
                        options: [
                            { text: 'i_пр(t) = E_0 / R, i_св(0) = −E_0 / R, I_св(p) = (−E_0·L) / (R·(pL + R)), i(t) = (E_0 / R) · (1 − e^(−(R/L)·t))', correct: true },
                            { text: 'i_пр(t) = 0, i_св(0) = E_0 / R, I_св(p) = E_0 / (pL + R), i(t) = (E_0 / R) · e^(−(R/L)·t)', correct: false },
                            { text: 'i_пр(t) = E_0·R, i_св(0) = 0, I_св(p) = E_0 / (p²L), i(t) = E_0·R · (1 − e^(−(L/R)·t))', correct: false },
                            { text: 'i_пр(t) = E_0 / R, i_св(0) = E_0 / R, I_св(p) = (E_0·L) / (R·pL), i(t) = (E_0 / R) · (1 + e^(−(R/L)·t))', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 7,
                topic: '4_3 • Смешанный метод на примере цепи 5.7',
                variants: [
                    {
                        q: 'В примере 5.7 (R_1 = R_2 = R_3 = 10 Ом, L = 0,1 Гн, E_1 = 30 В) при расчёте смешанным методом чему равны i_L(0), i_Lпр и начальное значение свободной составляющей i_Lсв(0)?',
                        options: [
                            { text: 'i_L(0) = 1 А, i_Lпр = 3 А, i_Lсв(0) = i_L(0) − i_Lпр(0) = 1 − 3 = −2 А', correct: true },
                            { text: 'i_L(0) = 3 А, i_Lпр = 1 А, i_Lсв(0) = 3 − 1 = +2 А', correct: false },
                            { text: 'i_L(0) = 1 А, i_Lпр = 3 А, i_Lсв(0) = 1 + 3 = +4 А', correct: false },
                            { text: 'i_L(0) = 0 А, i_Lпр = 3 А, i_Lсв(0) = −3 А', correct: false }
                        ]
                    },
                    {
                        q: 'В той же задаче 5.7 при расчёте смешанным методом чему равно эквивалентное сопротивление R_12, изображение I_Lсв(p) и корень характеристического уравнения?',
                        options: [
                            { text: 'R_12 = 5 Ом, I_Lсв(p) = L·i_Lсв(0₋) / (R_12 + pL) = −0,2 / (5 + 0,1·p), корень p = −50', correct: true },
                            { text: 'R_12 = 20 Ом, I_Lсв(p) = 0,2 / (20 + 0,1·p), корень p = −200', correct: false },
                            { text: 'R_12 = 10 Ом, I_Lсв(p) = −0,2 / (10 + 0,1·p), корень p = −100', correct: false },
                            { text: 'R_12 = 5 Ом, I_Lсв(p) = 0,2 / (5 + 0,1·p), корень p = +50', correct: false }
                        ]
                    },
                    {
                        q: 'Какое выражение для свободной составляющей i_Lсв(t) получается в примере 5.7 при (5 + 0,1·p)′ = 0,1 и p = −50?',
                        options: [
                            { text: 'i_Lсв(t) = (−0,2 / 0,1) · e^(−50t) = −2·e^(−50t) [А], откуда i_L(t) = 3 − 2·e^(−50t) [А]', correct: true },
                            { text: 'i_Lсв(t) = (−0,2 / 5) · e^(−50t) = −0,04·e^(−50t) [А]', correct: false },
                            { text: 'i_Lсв(t) = +2·e^(−50t) [А], откуда i_L(t) = 3 + 2·e^(−50t) [А]', correct: false },
                            { text: 'i_Lсв(t) = −2·e^(50t) [А], откуда i_L(t) = 3 − 2·e^(50t) [А]', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 8,
                topic: '4_4 • Прямое и обратное преобразование Фурье и спектральная плотность',
                variants: [
                    {
                        q: 'Какими формулами задаются прямое и обратное преобразования Фурье и как называется функция F(jω)?',
                        options: [
                            { text: 'Прямое: Ḟ(jω) = ∫[0..∞] f(t) · e^(−jωt) dt (или по (−∞..+∞)); обратное: f(t) = (1 / (2π)) · ∫[−∞..+∞] Ḟ(jω) · e^(jωt) dω; F(jω) — спектральная характеристика или спектральная плотность функции f(t)', correct: true },
                            { text: 'Прямое: F(jω) = ∫[0..∞] f(t) · e^(−pt) dt; обратное: f(t) = (1 / (2πj)) · ∫ F(p) · e^(pt) dp; F(jω) — переходная проводимость', correct: false },
                            { text: 'Прямое: F(jω) = (1 / (2π)) · ∫ f(t) · e^(jωt) dt; обратное: f(t) = ∫ F(jω) · e^(−jωt) dω; F(jω) — импульсная характеристика', correct: false },
                            { text: 'Прямое преобразование Фурье не использует комплексные экспоненты и сводится к умножению на ω', correct: false }
                        ]
                    },
                    {
                        q: 'Как записывается спектральная характеристика Ḟ(jω) в показательной форме и что представляют собой |F(ω)| и ψ(ω)?',
                        options: [
                            { text: 'Ḟ(jω) = |Ḟ(jω)| · e^(−jψ(ω)) = F(ω) · e^(−jψ(ω)), где |F(ω)| — амплитудный спектр (плотность амплитуд в А/Гц или В/Гц), ψ(ω) — фазовый спектр', correct: true },
                            { text: 'Ḟ(jω) = F(ω) · e^(jωt), где |F(ω)| — активная мощность, а ψ(ω) — постоянная времени', correct: false },
                            { text: 'Ḟ(jω) = |F(ω)| + jψ(ω), где ψ(ω) измеряется в Ом и является реактивным сопротивлением', correct: false },
                            { text: 'Амплитудный спектр равен фазовому спектру для любой непериодической функции', correct: false }
                        ]
                    },
                    {
                        q: 'В чём состоит основная идея частотного (спектрального) метода анализа переходных процессов?',
                        options: [
                            { text: 'Непериодический сигнал представляется непрерывной суммой (интегралом) гармонических колебаний; исследуется поведение цепи на каждой частоте, а затем отклики «суммируются» (интегрируются) для получения реакции во времени', correct: true },
                            { text: 'Сигнал заменяется постоянным током с амплитудой, равной среднему значению за период', correct: false },
                            { text: 'Переходный процесс рассчитывается только для одной фиксированной частоты ω = 2π·50 рад/с', correct: false },
                            { text: 'Спектральный метод заменяет дифференциальное уравнение на матрицу состояний X′ = AX + BV', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 9,
                topic: '4_4 • Передаточные функции и выходной сигнал в спектральном методе',
                variants: [
                    {
                        q: 'Как определяются спектральные характеристики выходного тока İ_вых(jω) и выходного напряжения U̇_вых(jω) через входные характеристики и комплексные передаточные функции K̇_I(jω) и K̇_U(jω)?',
                        options: [
                            { text: 'İ_вых(jω) = İ_вх(jω) · K̇_I(jω)   и   U̇_вых(jω) = U̇_вх(jω) · K̇_U(jω)', correct: true },
                            { text: 'İ_вых(jω) = İ_вх(jω) / K̇_I(jω)   и   U̇_вых(jω) = U̇_вх(jω) / K̇_U(jω)', correct: false },
                            { text: 'İ_вых(jω) = İ_вх(jω) + K̇_I(jω)   и   U̇_вых(jω) = U̇_вх(jω) − K̇_U(jω)', correct: false },
                            { text: 'İ_вых(jω) = ∫ İ_вх(jω) · K̇_I(jω) dω', correct: false }
                        ]
                    },
                    {
                        q: 'Как по спектральным характеристикам İ_вых(jω) и U̇_вых(jω) определяются временные зависимости i_вых(t) и u_вых(t) в материалах 4_4?',
                        options: [
                            { text: 'С помощью обратного преобразования Фурье: i_вых(t) = (1 / (2π)) · ∫[0..∞] İ_вых(jω) · e^(jωt) dω и аналогично для u_вых(t) (в общем виде по (−∞..+∞))', correct: true },
                            { text: 'Простым умножением спектральной характеристики на t при ω = 0', correct: false },
                            { text: 'Дифференцированием İ_вых(jω) по частоте ω без интегрирования', correct: false },
                            { text: 'Временные зависимости в спектральном методе не восстанавливаются', correct: false }
                        ]
                    },
                    {
                        q: 'Как соотносятся огибающая сплошного спектра непериодической функции и огибающая спектра периодической функции согласно материалам 4_4?',
                        options: [
                            { text: 'Совпадают по форме, но различаются масштабом: F(ω) = (π / ω_1) · F_mk, где F(ω) — плотность амплитуд (в А/Гц или В/Гц)', correct: true },
                            { text: 'Не имеют ничего общего по форме ни при каких условиях', correct: false },
                            { text: 'Огибающая периодического спектра всегда шире сплошного спектра в T_n раз без изменения высоты', correct: false },
                            { text: 'Плотность амплитуд F(ω) измеряется в Ом·с или Гн/Ф', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 10,
                topic: '4_4 • Ограничения и области применения спектрального метода',
                variants: [
                    {
                        q: 'Какому условию интегрируемости должен удовлетворять сигнал для применимости преобразования Фурье и какие сигналы к нему НЕ подходят?',
                        options: [
                            { text: 'Условию абсолютной интегрируемости ∫[−∞..+∞] |f(t)| dt < ∞ (сигнал затухает при t → ±∞); не подходят периодические сигналы (sin, cos, меандр), растущие сигналы (например, f(t) = t) и постоянный сигнал «включено»', correct: true },
                            { text: 'Сигнал должен быть строго постоянным на всей оси времени от −∞ до +∞; подходят любые периодические колебания', correct: false },
                            { text: 'Условие интегрируемости не требуется; преобразование Фурье применимо к любым растущим функциям', correct: false },
                            { text: 'Подходят только постоянные сигналы и сигналы, растущие линейно со временем', correct: false }
                        ]
                    },
                    {
                        q: 'Почему спектральный метод не применим к нелинейным цепям и цепям с изменяющимися во времени параметрами (R, L, C)?',
                        options: [
                            { text: 'Спектральный метод опирается на принцип суперпозиции (для линейных цепей), а частотная характеристика определена только для стационарных (неизменных во времени) систем', correct: true },
                            { text: 'Потому что в нелинейных цепях интеграл Фурье всегда равен единице', correct: false },
                            { text: 'Потому что в стационарных цепях отсутствует фазовый спектр ψ(ω)', correct: false },
                            { text: 'На самом деле он применим к любым цепям с переменными R, L, C без ограничений', correct: false }
                        ]
                    },
                    {
                        q: 'Почему при инженерном расчёте переходных процессов с ненулевыми начальными условиями часто предпочитают метод Лапласа, а где особенно силён спектральный метод?',
                        options: [
                            { text: 'Преобразование Фурье неудобно для учёта ненулевых НУ по сравнению с Лапласом; спектральный метод незаменим при анализе фильтрации, устойчивости, прохождения сложных сигналов, в теории сигналов, связи и обработке данных', correct: true },
                            { text: 'Метод Лапласа не позволяет учитывать НУ, а спектральный метод лучше всего считает любые цепи с ненулевыми НУ', correct: false },
                            { text: 'Спектральный метод используется только для расчёта цепей постоянного тока с резисторами', correct: false },
                            { text: 'Метод Лапласа неприменим к линейным электрическим цепям', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 11,
                topic: '4_5 • Единичная функция, запаздывающий скачок и прямоугольный импульс',
                variants: [
                    {
                        q: 'Как определяется единичная функция 1(t) (единичный скачок) и запаздывающая единичная функция 1(t − t_1)?',
                        options: [
                            { text: '1(t) = 1 при t ≥ 0 и 0 при t < 0; запаздывающая единичная функция: 1(t − t_1) = 1 при t ≥ t_1 и 0 при t < t_1', correct: true },
                            { text: '1(t) = t при t ≥ 0 и 0 при t < 0; 1(t − t_1) = 1 при t ≤ t_1 и 0 при t > t_1', correct: false },
                            { text: '1(t) = 1 при всех t от −∞ до +∞; 1(t − t_1) = t − t_1', correct: false },
                            { text: '1(t) = 0 при t ≥ 0 и 1 при t < 0; запаздывающая функция равна 1 при t = 0', correct: false }
                        ]
                    },
                    {
                        q: 'Как представляется прямоугольный импульс высотой u_1 на интервале [t_1, t_2] через запаздывающие единичные функции?',
                        options: [
                            { text: 'u(t) = u_1 · 1(t − t_1) − u_1 · 1(t − t_2) (при t_1 ≤ t ≤ t_2 равен u_1, вне интервала равен 0)', correct: true },
                            { text: 'u(t) = u_1 · 1(t − t_1) + u_1 · 1(t − t_2)', correct: false },
                            { text: 'u(t) = u_1 · 1(t) · 1(t − t_1)', correct: false },
                            { text: 'u(t) = u_1 / (1(t − t_1) − 1(t − t_2))', correct: false }
                        ]
                    },
                    {
                        q: 'Как произвольный сигнал u(t) с начальным значением u(0) заменяется ступенчатой функцией из элементарных скачков Δu_k?',
                        options: [
                            { text: 'u(t) ≈ u(0) + ∑ Δu_k · 1(t − t_k), где элементарные скачки приходятся на моменты t_k', correct: true },
                            { text: 'u(t) ≈ u(0) · ∏ (1 + Δu_k · 1(t − t_k))', correct: false },
                            { text: 'u(t) ≈ ∑ Δu_k / 1(t − t_k) без учёта начального значения u(0)', correct: false },
                            { text: 'u(t) ≈ u(0) − ∑ Δu_k · (t − t_k)', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 12,
                topic: '4_5 • Переходная характеристика и формы интеграла Дюамеля',
                variants: [
                    {
                        q: 'Что называется переходной характеристикой цепи h(t)?',
                        options: [
                            { text: 'Уравнение (реакция), описывающее переходный процесс в цепи или на её участке при подключении к источнику с постоянным входным сигналом, равным 1 (1 А или 1 В), при нулевых независимых НУ', correct: true },
                            { text: 'Амплитудно-частотная характеристика при синусоидальном входном сигнале амплитудой 100 В', correct: false },
                            { text: 'Спектральная плотность входного сигнала в герцах', correct: false },
                            { text: 'Отношение тока в резисторе к напряжению на катушке в установившемся режиме', correct: false }
                        ]
                    },
                    {
                        q: 'Каковы первые две формы интеграла Дюамеля через переходную характеристику h(t) для входного воздействия x(t) и выходной реакции y(t)?',
                        options: [
                            { text: '1-я форма: y(t) = x(0)·h(t) + ∫[0..t] x′(τ) · h(t − τ) dτ; 2-я форма: y(t) = x(0)·h(t) + ∫[0..t] x′(t − τ) · h(τ) dτ', correct: true },
                            { text: '1-я форма: y(t) = ∫[0..t] x(τ) · h(τ) dτ; 2-я форма: y(t) = x(0) + ∫[0..t] h′(τ) · x(τ) dτ', correct: false },
                            { text: 'Обе формы не содержат слагаемого x(0)·h(t) и интегрируют саму функцию x(τ) без производной', correct: false },
                            { text: '1-я форма: y(t) = x′(0)·h(t) + ∫[0..∞] x(τ) · h(t + τ) dτ', correct: false }
                        ]
                    },
                    {
                        q: 'Каковы 3-я и 4-я формы интеграла Дюамеля через импульсную переходную характеристику g(t) (где g(t) = h′(t))?',
                        options: [
                            { text: '3-я форма: y(t) = x(0)·g(0) + ∫[0..t] x(τ) · g(t − τ) dτ; 4-я форма: y(t) = x(0)·g(0) + ∫[0..t] x(t − τ) · g(τ) dτ', correct: true },
                            { text: '3-я форма: y(t) = ∫[0..t] x′(τ) · g(t − τ) dτ; 4-я форма: y(t) = g(0) + ∫[0..t] x′(t − τ) · g(τ) dτ', correct: false },
                            { text: '3-я форма: y(t) = x(0) / g(0) + ∫[0..t] (x(τ) / g(t − τ)) dτ', correct: false },
                            { text: 'Импульсная характеристика g(t) всегда равна интегралу от переходной характеристики h(t)', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 13,
                topic: '4_5 • Порядок расчёта методом Дюамеля и пример R–C-цепи',
                variants: [
                    {
                        q: 'Каков порядок расчёта переходных процессов методом интеграла наложения (Дюамеля) и как поступают при кусочно-разрывном воздействии?',
                        options: [
                            { text: '1) Находят переходную характеристику (обычно классическим методом); 2) находят производную входного воздействия и заменяют t на τ; 3) вычисляют интеграл Дюамеля; при разрывах считают по интервалам непрерывности с учётом скачков Δu', correct: true },
                            { text: '1) Сразу берут интеграл без нахождения переходной характеристики; 2) игнорируют разрывы входного сигнала на границах интервалов', correct: false },
                            { text: '1) Переходят в операторную область по Лапласу; 2) заменяют τ на p; 3) находят амплитудный спектр', correct: false },
                            { text: 'Метод Дюамеля применим только к непрерывно дифференцируемым сигналам на всей оси без разрывов', correct: false }
                        ]
                    },
                    {
                        q: 'В примере R–C-цепи (R = 10 Ом, C = 100 мкФ, U = 10 В, t_1 = 0,001 с, линейно нарастающее напряжение u(t) = k·t с k = 1000 на [0, t_1)) какова переходная характеристика по току h_i(t)?',
                        options: [
                            { text: 'При подаче 1 В на цепь с нулевым НУ: u_C(t) = 1 − e^(−1000t), ток i(t) = C·(du_C/dt) = 0,1·e^(−1000t), поэтому h_i(t) = 0,1·e^(−1000t)', correct: true },
                            { text: 'h_i(t) = 1 − e^(−1000t)', correct: false },
                            { text: 'h_i(t) = 10·e^(−100t)', correct: false },
                            { text: 'h_i(t) = 0,1·(1 − e^(−1000t))', correct: false }
                        ]
                    },
                    {
                        q: 'Какое выражение для тока i(t) получается на интервале 0 ≤ t < t_1 при u(t) = k·t (k = 1000) и h_i(t) = 0,1·e^(−1000t) в примере R–C-цепи?',
                        options: [
                            { text: 'i(t) = ∫[0..t] k · 0,1 · e^(−1000(t − τ)) dτ = 1 − e^(−1000t) (при t = t_1 = 0,001 с значение составляет 1 − e^(−1) ≈ 0,63)', correct: true },
                            { text: 'i(t) = 0,63 · e^(1000t)', correct: false },
                            { text: 'i(t) = 10 · (1 − e^(−1000t))', correct: false },
                            { text: 'i(t) = −0,37 · e^(−1000t) на всём интервале от 0 до t_1', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 14,
                topic: '4_6 • Суть метода переменных состояния и форма Коши',
                variants: [
                    {
                        q: 'В чём состоит суть метода переменных состояния и какая форма записи уравнений называется формой Коши?',
                        options: [
                            { text: 'Дифференциальное уравнение n-го порядка сводится к системе из n дифференциальных уравнений первого порядка, где коэффициенты при производных равны единице — это и есть нормальная форма (форма Коши)', correct: true },
                            { text: 'Система из n уравнений первого порядка сводится к одному алгебраическому уравнению степени n с коэффициентами при производных, равными нулю', correct: false },
                            { text: 'Суть метода состоит в переходе от переменных состояния к комплексным частотам jω без дифференцирования', correct: false },
                            { text: 'Форма Коши требует, чтобы коэффициенты при производных были равны R·C', correct: false }
                        ]
                    },
                    {
                        q: 'Почему метод переменных состояния ориентирован прежде всего на применение ЭВМ и когда его целесообразно использовать?',
                        options: [
                            { text: 'Системы уравнений первого порядка в форме Коши удобно решать на ЭВМ численными методами; метод универсален (для линейных и нелинейных цепей) и особенно полезен для цепей высокого порядка, где другие методы громоздки или нецелесообразны', correct: true },
                            { text: 'Метод применим только для ручного аналитического счёта цепей первого порядка без компьютеров', correct: false },
                            { text: 'Метод используется только для установившегося режима на постоянном токе', correct: false },
                            { text: 'Метод переменных состояния не позволяет работать с уравнениями выше второго порядка', correct: false }
                        ]
                    },
                    {
                        q: 'Какие величины определяют энергетическое состояние цепи и принимаются в качестве независимых переменных состояния?',
                        options: [
                            { text: 'Токи в индуктивностях i_L (энергия магнитного поля) и напряжения на ёмкостях u_C (энергия электрического поля), подчиняющиеся законам коммутации', correct: true },
                            { text: 'Сопротивления резисторов R и проводимости ветвей G', correct: false },
                            { text: 'Только токи в резисторах и напряжения на источниках ЭДС', correct: false },
                            { text: 'Частоты входных сигналов и фазовые сдвиги', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 15,
                topic: '4_6 • Матричные уравнения состояния и выхода (X′ = AX + BV, Y = CX + DV)',
                variants: [
                    {
                        q: 'Какой вид имеют матричные уравнения состояния и выходных величин и что обозначают векторы и матрицы X, V, Y, A, B, C, D?',
                        options: [
                            { text: 'X′ = AX + BV и Y = CX + DV: X — вектор переменных состояния, V — вектор внешних воздействий (источников), Y — вектор выходных величин, A — основная матрица, B — матрица связи входов с состоянием, C — переменных состояния с выходами, D — непосредственной связи входов и выходов', correct: true },
                            { text: 'X = AX′ + BV′ и Y = CX′ + DV′: A — матрица выходов, а D — вектор начальных условий', correct: false },
                            { text: 'X′ = AV + BX и Y = DX + CV: матрицы C и D не зависят от параметров RLC-цепи', correct: false },
                            { text: 'Уравнения имеют вид X″ = AX + BV, где V — вектор выходных токов', correct: false }
                        ]
                    },
                    {
                        q: 'Каковы размерности векторов и матриц в уравнениях X′ = AX + BV и Y = CX + DV при n переменных состояния, m входах и k выходах (в методичке для 1 выхода указано 1×1, 1×n, 1×m)?',
                        options: [
                            { text: 'X — (n×1), V — (m×1), A — (n×n), B — (n×m); для выхода размерности соответствуют числу выходов (в методичке при 1 выходе: Y — (1×1), C — (1×n), D — (1×m))', correct: true },
                            { text: 'A всегда имеет размер (m×m), B — (1×n), а X — (1×n)', correct: false },
                            { text: 'Все матрицы в методе переменных состояния обязательно квадратные размера (n×n)', correct: false },
                            { text: 'V имеет размер (n×m), а A — вектор-столбец размера (1×n)', correct: false }
                        ]
                    },
                    {
                        q: 'Что происходит с матрицами C и D в частном случае, когда выходными переменными являются сами переменные состояния?',
                        options: [
                            { text: 'Матрица C принимает вид диагональной (в частности, единичной при прямом совпадении выходов и состояний), а элементы матрицы D равны нулю', correct: true },
                            { text: 'Матрица C становится нулевой, а матрица D — единичной', correct: false },
                            { text: 'Обе матрицы C и D становятся равными матрице A', correct: false },
                            { text: 'Уравнение выхода Y = CX + DV перестаёт существовать и заменяется на Y = A·X′', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 16,
                topic: '4_6 • Порядок расчёта методом переменных состояния',
                variants: [
                    {
                        q: 'Каков порядок расчёта переходных процессов методом переменных состояния согласно материалам 4_6?',
                        options: [
                            { text: '1) Определяют независимые НУ в цепи до коммутации; 2) для схемы после коммутации по законам Кирхгофа составляют уравнения состояния и выхода; 3) решают численно (например, в Mathcad, Matlab и т.п.); 4) записывают решение и строят график', correct: true },
                            { text: '1) Строят график переходного процесса; 2) находят корень p = −1/(RC); 3) вычисляют интеграл Фурье', correct: false },
                            { text: '1) Составляют операторную схему с 1/(pC); 2) находят постоянные интегрирования аналитически; 3) применяют теорему разложения', correct: false },
                            { text: '1) Исключают все реактивные элементы; 2) находят спектральную плотность; 3) определяют H(jω)', correct: false }
                        ]
                    },
                    {
                        q: 'При сведении дифференциального уравнения a_n·(d^n X / dt^n) + … + a_0·X = F(t) к форме Коши какие вводятся переменные состояния X_1, X_2, …, X_n?',
                        options: [
                            { text: 'X_1 = X,   X_2 = dX/dt,   …,   X_n = d^(n−1)X / dt^(n−1), причём dX_n/dt = −(a_0/a_n)·X_1 − … − (a_(n−1)/a_n)·X_n + F(t)/a_n', correct: true },
                            { text: 'X_1 = d^n X / dt^n,   X_2 = d^(n−1) X / dt^(n−1),   …,   X_n = X', correct: false },
                            { text: 'X_1 = ∫ X dt,   X_2 = X,   …,   X_n = dX/dt', correct: false },
                            { text: 'X_1 = a_0·X,   X_2 = a_1·X,   …,   X_n = a_n·X', correct: false }
                        ]
                    },
                    {
                        q: 'Какие элементы входят в структурную схему системы X′ = AX + BV и Y = CX + DV в материалах 4_6?',
                        options: [
                            { text: 'Входы V, векторы/сигналы X, X′, Y и блоки матриц/операций A, B, C, D и интегрирования/передачи F (с обратной связью через матрицу A)', correct: true },
                            { text: 'Только блоки резисторов R_1, R_2, R_3 и источник синусоидального тока', correct: false },
                            { text: 'Только блок прямого преобразования Фурье и блок амплитудного спектра', correct: false },
                            { text: 'Структурная схема состоит из одного блока с передаточной функцией 1/p', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 17,
                topic: '4_6 • Пример составления уравнений состояния для цепи с e, r_1, r_2, r_3, L, C',
                variants: [
                    {
                        q: 'В примере с источником e и ветвями (r_1), (r_2, L), (r_3, C) при выборе переменных состояния i_2 и u_C какие уравнения следуют из законов Кирхгофа?',
                        options: [
                            { text: 'i_1 = i_2 + i_3,   r_1·i_1 + L·(di_2/dt) + r_2·i_2 = e,   r_1·i_1 + r_3·i_3 + u_C = e (где i_3 = C·(du_C/dt) = i_1 − i_2)', correct: true },
                            { text: 'i_1 = i_2 − i_3,   L·(di_2/dt) = e,   u_C = 0 при любых токах', correct: false },
                            { text: 'r_1·i_1 + r_2·i_2 + r_3·i_3 = 0,   di_2/dt = i_3', correct: false },
                            { text: 'i_2 = i_3, а напряжения на всех ветвях равны e', correct: false }
                        ]
                    },
                    {
                        q: 'Какой вид принимают уравнения состояния относительно di_2/dt и du_C/dt в этом примере после исключения i_1 и i_3?',
                        options: [
                            { text: 'di_2/dt = −((r_1·r_2 + r_2·r_3 + r_1·r_3) / (L·(r_1 + r_3)))·i_2 + (r_1 / (L·(r_1 + r_3)))·u_C + (r_3 / (L·(r_1 + r_3)))·e;   du_C/dt = −(r_1 / (C·(r_1 + r_3)))·i_2 − (1 / (C·(r_1 + r_3)))·u_C + (1 / (C·(r_1 + r_3)))·e', correct: true },
                            { text: 'di_2/dt = (1/L)·e и du_C/dt = (1/C)·e без зависимости от i_2 и u_C', correct: false },
                            { text: 'di_2/dt = −(r_2/L)·i_2 − (1/C)·u_C и du_C/dt = L·i_2', correct: false },
                            { text: 'di_2/dt = (r_1 + r_2 + r_3)·i_2 + u_C + e', correct: false }
                        ]
                    },
                    {
                        q: 'Если выходными величинами в этом примере являются токи i_1 и i_3 при векторе состояния x = [i_2; u_C] и входе V = [e], как записывается уравнение выхода Y = CX + DV?',
                        options: [
                            { text: 'i_1 = (r_3/(r_1 + r_3))·i_2 − (1/(r_1 + r_3))·u_C + (1/(r_1 + r_3))·e, а ток i_3 выражается через i_2, u_C и e в виде линейной комбинации строк матрицы C и столбца D', correct: true },
                            { text: 'Матрицы C и D всегда нулевые, а Y = [0; 0]', correct: false },
                            { text: 'i_1 не зависит от u_C и e, а i_3 равен просто i_2', correct: false },
                            { text: 'Уравнение выхода не зависит от сопротивлений r_1, r_2, r_3', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 18,
                topic: '4_6 • Задача 1 (первый порядок: E = 100 В, r = 10 Ом, R_1 = 40 Ом, R_2 = 50 Ом, C = 1 мФ)',
                variants: [
                    {
                        q: 'В задаче 1 (E = 100 В, r = 10 Ом, R_1 = 40 Ом, R_2 = 50 Ом, C = 1 мФ) чему равно начальное напряжение на конденсаторе u_C(0₋) = u_C(0₊) до замыкания ключа?',
                        options: [
                            { text: 'u_C(0₋) = u_C(0₊) = E · (R_1 + R_2) / (r + R_1 + R_2) = 100 · (40 + 50) / (10 + 40 + 50) = 90 В', correct: true },
                            { text: 'u_C(0₋) = u_C(0₊) = 100 В', correct: false },
                            { text: 'u_C(0₋) = u_C(0₊) = 10 В', correct: false },
                            { text: 'u_C(0₋) = u_C(0₊) = 40 В', correct: false }
                        ]
                    },
                    {
                        q: 'В задаче 1 при выборе переменной состояния X = [u_C] чему равен коэффициент A_11 основной матрицы A и матрица B при r = 10 Ом, R_1 = 40 Ом, C = 1 мФ (10⁻³ Ф)?',
                        options: [
                            { text: 'A_11 = −(R_1 + r) / (C · R_1 · r) = −50 / (10⁻³ · 40 · 10) = −125;   B = [1 / (r · C)]', correct: true },
                            { text: 'A_11 = +125;   B = [r · C]', correct: false },
                            { text: 'A_11 = −10;   B = [1 / R_1]', correct: false },
                            { text: 'A_11 = −50;   B = [E / C]', correct: false }
                        ]
                    },
                    {
                        q: 'Какие уравнения для выходных напряжений u_1, u_2 и токов i_1, i_2, i_3 получены в задаче 1 через u_C и E?',
                        options: [
                            { text: 'u_1 = i_1·r = E − u_C;   u_2 = i_2·R_1 = u_C;   i_1 = (E − u_C)/r;   i_2 = u_C/R_1;   i_3 = (E − u_C)/r − u_C/R_1', correct: true },
                            { text: 'u_1 = u_C;   u_2 = E − u_C;   i_1 = u_C / r;   i_2 = (E − u_C) / R_1', correct: false },
                            { text: 'u_1 = E + u_C;   u_2 = 0;   i_1 = i_2 = i_3 = E / (r + R_1)', correct: false },
                            { text: 'Все пять выходных величин в задаче 1 равны нулю после коммутации', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 19,
                topic: '4_6 • Задача 2 (второй порядок: L = 5 мГн, R_1 = 20 Ом, R_2 = 10 Ом, R_3 = 20 Ом, C = 4 мкФ, I_0 = 3 А)',
                variants: [
                    {
                        q: 'В задаче 2 (L = 5 мГн, R_1 = 20 Ом, R_2 = 10 Ом, R_3 = 20 Ом, C = 4 мкФ, I_0 = 3 А) каковы независимые начальные условия u_C(0₊) и i_L(0₊)?',
                        options: [
                            { text: 'u_C(0₋) = u_C(0₊) = I_0 · (R_2 + R_3) = 3 · (10 + 20) = 90 В   и   i_L(0₋) = i_L(0₊) = I_0 = 3 А', correct: true },
                            { text: 'u_C(0₊) = 30 В   и   i_L(0₊) = 90 А', correct: false },
                            { text: 'u_C(0₊) = 0 В   и   i_L(0₊) = 0 А', correct: false },
                            { text: 'u_C(0₊) = 60 В   и   i_L(0₊) = 1,5 А', correct: false }
                        ]
                    },
                    {
                        q: 'В задаче 2 при векторе состояния X = [u_C; i_L] чему равны элементы матриц A и B?',
                        options: [
                            { text: 'A_11 = −1/(C·R_1) = −12500, A_12 = −1/C = −250000, A_21 = 1/L = 200, A_22 = −(R_2 + R_3)/L = −6000;   B = [−1/C; 0] при U = [I_0]', correct: true },
                            { text: 'A_11 = +12500, A_12 = +250000, A_21 = −200, A_22 = +6000;   B = [1/C; 1/L]', correct: false },
                            { text: 'A_11 = −6000, A_12 = 200, A_21 = −250000, A_22 = −12500;   B = [0; −1/C]', correct: false },
                            { text: 'Матрица A диагональная с элементами −12500 и −6000, а B — нулевая', correct: false }
                        ]
                    },
                    {
                        q: 'В задаче 2 для выходных величин u_1 = −u_C и u_2 = i_L·R_2 (Y = [u_1; u_2]) каков вид матриц C и D?',
                        options: [
                            { text: 'C = [−1, 0; 0, R_2] (то есть [−1, 0; 0, 10]), а матрица D (размером 2×1) — нулевая, так как источник тока I_0 не входит в уравнения выходов', correct: true },
                            { text: 'C = [1, 0; 0, −R_2], а D = [I_0; 0]', correct: false },
                            { text: 'C — нулевая матрица, а D = [−1, 0; 0, R_2]', correct: false },
                            { text: 'Матрица C равна матрице A, а D — единичная матрица', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 20,
                topic: '4_6 • Сопоставление методов расчёта переходных процессов из § 4',
                variants: [
                    {
                        q: 'Какой метод из § 4 лучше всего подходит для цепи с произвольным непериодическим сигналом (например, линейно нарастающим или импульсным), если известна переходная характеристика?',
                        options: [
                            { text: 'Метод интеграла Дюамеля (наложения), использующий реакцию на единичное воздействие (переходную или импульсную характеристику)', correct: true },
                            { text: 'Метод переменных состояния только с нулевой матрицей A', correct: false },
                            { text: 'Частотный метод с постоянным сигналом «включено»', correct: false },
                            { text: 'Классический метод без определения корней характеристического уравнения', correct: false }
                        ]
                    },
                    {
                        q: 'В чём отличие расчёта свободной составляющей в смешанном методе от расчёта полного изображения в операторном методе?',
                        options: [
                            { text: 'В смешанном методе в операторной схеме для свободной составляющей отсутствуют внешние источники (нет внешних корней от источников), а начальное значение равно x(0) − x_пр(0)', correct: true },
                            { text: 'В смешанном методе внешние источники удваиваются, а в операторном — полностью удаляются', correct: false },
                            { text: 'Различий нет: оба метода строят абсолютно одинаковую схему с теми же источниками', correct: false },
                            { text: 'В смешанном методе свободная составляющая всегда не затухает при t → ∞', correct: false }
                        ]
                    },
                    {
                        q: 'Как связаны между собой ток конденсатора i_C(t) и напряжение на катушке u_L(t) с производными во временной области при составлении уравнений цепи?',
                        options: [
                            { text: 'i_C(t) = C · (du_C(t)/dt)   и   u_L(t) = L · (di_L(t)/dt) (а также обратные интегральные зависимости i_L(t) = (1/L)∫ u_L(t)dt и u_C(t) = (1/C)∫ i_C(t)dt)', correct: true },
                            { text: 'i_C(t) = L · (du_C(t)/dt)   и   u_L(t) = C · (di_L(t)/dt)', correct: false },
                            { text: 'i_C(t) = (1/C) · (du_C(t)/dt)   и   u_L(t) = (1/L) · (di_L(t)/dt)', correct: false },
                            { text: 'i_C(t) = R · (du_C(t)/dt)   и   u_L(t) = R · (di_L(t)/dt)', correct: false }
                        ]
                    }
                ]
            }
        ]
    },
    {
        id: 'part1_par5',
        badge: 'Часть I • § 5 (материалы 5_1–5_5)',
        title: 'Электрические машины (асинхронные, синхронные, постоянного тока и специальные)',
        description: '24 теоретических вопроса по § 5 (5_1–5_5: общие принципы, асинхронные машины, синхронные машины, машины постоянного тока, классификация и назначение • по 3 варианта формулировки • 72 вопроса в банке).',
        available: true,
        questions: [
            {
                id: 1,
                topic: '5_1 • Преобразование энергии, обратимость и два физических явления',
                variants: [
                    {
                        q: 'Какие два физических явления лежат в основе работы электрических машин и какое из них определяет режим генератора, а какое — режим двигателя?',
                        options: [
                            { text: '1) Электромагнитная индукция (для генераторов: при движении проводника в магнитном поле или изменении поля наводится ЭДС); 2) электромагнитная сила — сила Ампера (для двигателей: на проводник с током в магнитном поле действует сила)', correct: true },
                            { text: '1) Эффект Зеебека (для генераторов); 2) эффект Пельтье (для двигателей)', correct: false },
                            { text: '1) Электростатическая индукция (для генераторов); 2) пьезоэлектрический эффект (для двигателей)', correct: false },
                            { text: '1) Явление самоиндукции (для генераторов); 2) термоэлектронная эмиссия (для двигателей)', correct: false }
                        ]
                    },
                    {
                        q: 'Что называется обратимостью электрической машины и от чего зависит направление преобразования энергии?',
                        options: [
                            { text: 'Способность изменять направление преобразуемой энергии (работать как генератором, так и двигателем); зависит от того, что подаётся на вход: механическое движение (генератор) или электрический ток (двигатель)', correct: true },
                            { text: 'Способность вращать ротор в обратную сторону только при переключении фаз сети без изменения момента', correct: false },
                            { text: 'Способность машины работать только от сети постоянного тока после отключения от сети переменного тока', correct: false },
                            { text: 'Обратимость означает равенство активной и реактивной мощности в любом режиме', correct: false }
                        ]
                    },
                    {
                        q: 'По какой формуле определяется ЭДС, индуцируемая в проводнике длиной l, движущемся со скоростью v перпендикулярно магнитным линиям поля с индукцией B, и каким правилом определяется её направление?',
                        options: [
                            { text: 'Формула: E = B·l·v; направление ЭДС (и тока при замкнутом контуре) определяется правилом правой руки', correct: true },
                            { text: 'Формула: E = (B·v) / l; направление ЭДС определяется правилом левой руки', correct: false },
                            { text: 'Формула: E = B²·l·v; направление определяется правилом буравчика по скорости v', correct: false },
                            { text: 'Формула: E = (l·v) / B; направление определяется исключительно полярностью источника питания', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 2,
                topic: '5_1 • Правило правой и левой руки, моменты Mэм, Mдв, Mc',
                variants: [
                    {
                        q: 'Как формулируются правило правой руки (для ЭДС/тока) и правило левой руки (для силы Ампера Fэм)?',
                        options: [
                            { text: 'Правой руки: вектор B входит в ладонь, большой палец — по скорости v, четыре пальца — по ЭДС/току. Левой руки: вектор B входит в ладонь, четыре пальца — по току, отогнутый большой палец — по силе Ампера Fэм', correct: true },
                            { text: 'Левой руки: большой палец — по полю B, ладонь — по скорости v, пальцы — по силе Fэм; правой руки — только для определения силы Ампера', correct: false },
                            { text: 'Оба правила совпадают: четыре пальца всегда направлены против тока, а большой палец — по потоку Φ', correct: false },
                            { text: 'Правило правой руки задаёт силу торможения, а правило левой руки — частоту вращения ротора', correct: false }
                        ]
                    },
                    {
                        q: 'Как направлен электромагнитный момент Mэм в режиме генератора и в режиме двигателя и какими моментами он уравновешивается при равномерном вращении?',
                        options: [
                            { text: 'В режиме генератора Mэм противодействует вращению (уравновешивается моментом первичного двигателя Mдв); в режиме двигателя Mэм действует по направлению вращения (уравновешивается моментом сопротивления Mc)', correct: true },
                            { text: 'В обоих режимах Mэм всегда направлен по ходу вращения и уравновешивается моментом Mc', correct: false },
                            { text: 'В режиме двигателя Mэм направлен против вращения, а в режиме генератора — по вращению', correct: false },
                            { text: 'Электромагнитный момент Mэм в установившемся режиме всегда равен нулю', correct: false }
                        ]
                    },
                    {
                        q: 'Почему в генераторном режиме при перемещении проводника силой F сила Ампера Fэм направлена навстречу F, и при каком условии проводник движется с постоянной скоростью?',
                        options: [
                            { text: 'По закону сохранения энергии и правилу левой руки Fэм препятствует движению; при равенстве сил F = Fэм проводник движется с постоянной скоростью', correct: true },
                            { text: 'Сила Fэм сонаправлена с F, поэтому скорость проводника неограниченно растёт', correct: false },
                            { text: 'Равномерное движение возможно только при F = 0 и Fэм > 0', correct: false },
                            { text: 'Сила Fэм возникает только при разомкнутой цепи проводника', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 3,
                topic: '5_2 • Устройство асинхронного двигателя (статор, короткозамкнутый и фазный ротор)',
                variants: [
                    {
                        q: 'Из каких основных частей состоит статор асинхронного двигателя, из чего выполнен сердечник и какому условию должно быть кратно число катушек обмотки?',
                        options: [
                            { text: 'Статор состоит из магнитопровода (сердечника из изолированных листов электротехнической стали с внутренними пазами для обмотки) и корпуса; число катушек обмотки кратно трём (3, 6, 9, 12 и т.д.)', correct: true },
                            { text: 'Статор состоит из массивного чугунного сердечника без пазов; число катушек должно быть чётным, но не кратно трём', correct: false },
                            { text: 'Сердечник статора собирается из неизолированных медных пластин; число катушек всегда равно двум', correct: false },
                            { text: 'Статор имеет только один паз и не содержит обмотки', correct: false }
                        ]
                    },
                    {
                        q: 'В чём конструктивное отличие короткозамкнутого ротора («беличье колесо») от фазного ротора асинхронного двигателя?',
                        options: [
                            { text: 'Короткозамкнутый ротор выполнен из алюминиевых или медных стержней, замкнутых с двух сторон кольцами; фазный ротор имеет трёхфазную обмотку, выводы которой подключены к контактным кольцам', correct: true },
                            { text: 'Короткозамкнутый ротор имеет контактные кольца и щётки, а фазный ротор — только литые алюминиевые стержни', correct: false },
                            { text: 'Оба типа роторов имеют постоянные магниты и не содержат обмоток или стержней', correct: false },
                            { text: 'Фазный ротор используется только в двигателях постоянного тока без контактных колец', correct: false }
                        ]
                    },
                    {
                        q: 'Каковы основные достоинства и недостатки асинхронного двигателя согласно материалам 5_2?',
                        options: [
                            { text: 'Достоинства: простота конструкции, низкая стоимость, высокая надёжность, нет источника питания для ротора и щёточного аппарата. Недостатки: ограничена регулировка скорости (без ПЧ), низкий cos φ при неполной нагрузке, большой пусковой ток (в 5–7 раз выше номинального), момент пропорционален U²', correct: true },
                            { text: 'Достоинства: линейная зависимость момента от напряжения и неограниченная регулировка скорости без преобразователей. Недостатки: обязательный щёточный узел и сложность конструкции', correct: false },
                            { text: 'Пусковой ток асинхронного двигателя меньше номинального в 5–7 раз, а момент растёт при падении напряжения сети', correct: false },
                            { text: 'Коэффициент мощности cos φ на холостом ходу максимален и достигает 0,95', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 4,
                topic: '5_2 • Принцип действия и скольжение S асинхронного двигателя',
                variants: [
                    {
                        q: 'Как образуется вращающееся магнитное поле статора и как возникает электромагнитный момент M, приводящий ротор во вращение?',
                        options: [
                            { text: 'Трёхфазные токи, сдвинутые во времени на 120°, в обмотках, смещённых в пространстве на 120°, создают вращающееся поле (n₁); оно пересекает проводники ротора, наводит ЭДС (закон Фарадея), в замкнутом роторе течёт ток и силы Ампера создают вращающий момент M', correct: true },
                            { text: 'Постоянный ток в статоре создаёт неподвижное поле, а ротор вращается за счёт центробежной силы', correct: false },
                            { text: 'Вращающееся поле создаётся только в роторе, а статор неподвижен и не имеет магнитного потока', correct: false },
                            { text: 'Ток в роторе возникает без пересечения магнитного поля за счёт механического трения о воздух', correct: false }
                        ]
                    },
                    {
                        q: 'По какой формуле вычисляется скольжение S асинхронного двигателя и каковы его значения при пуске (n₂ = 0), холостом ходе (n₂ ≈ n₁) и номинальной нагрузке?',
                        options: [
                            { text: 'Формула: S = ((n₁ − n₂) / n₁) · 100%; при пуске (n₂ = 0) S = 1 (100%), при холостом ходе S ≈ 0, при нагрузке обычно 1–6% (чем больше мощность, тем меньше S)', correct: true },
                            { text: 'Формула: S = ((n₂ − n₁) / n₂) · 100%; при пуске S = 0, а при холостом ходе S = 100%', correct: false },
                            { text: 'Формула: S = (n₁ + n₂) / n₁; в двигательном режиме скольжение всегда отрицательно', correct: false },
                            { text: 'При номинальной нагрузке скольжение асинхронного двигателя составляет 40–60%', correct: false }
                        ]
                    },
                    {
                        q: 'Почему частота вращения ротора n₂ асинхронного двигателя в двигательном режиме меньше синхронной скорости поля n₁?',
                        options: [
                            { text: 'Если бы n₂ = n₁ (S = 0), магнитное поле не пересекало бы проводники ротора, ЭДС и ток ротора исчезли бы и электромагнитный момент стал бы равным нулю', correct: true },
                            { text: 'Из-за того, что частота питающего тока в роторе всегда в два раза ниже частоты сети', correct: false },
                            { text: 'Потому что в асинхронном двигателе ротор вращается в сторону, противоположную полю статора', correct: false },
                            { text: 'Только из-за проскальзывания клинового ремня на валу двигателя', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 5,
                topic: '5_2 • Зависимость момента от скольжения M = f(S) и устойчивость',
                variants: [
                    {
                        q: 'Какой вид имеет выражение для электромагнитного момента асинхронного двигателя (формула 1) и как изменяется момент при снижении напряжения U₁ на 10%?',
                        options: [
                            { text: 'Формула: M = C_M · (U₁² · R₂ · S) / (R₂² + (S · X₂)²); при снижении U₁ на 10% момент снизится на 19% (так как 0,9² = 0,81, то есть уменьшение на 19%)', correct: true },
                            { text: 'Формула: M = C_M · (U₁ · R₂) / S; при снижении U₁ на 10% момент снизится ровно на 10%', correct: false },
                            { text: 'Формула: M = C_M · (U₁² · S · X₂) / (R₂² + S²); при снижении U₁ на 10% момент возрастает на 19%', correct: false },
                            { text: 'Момент не зависит от напряжения U₁ и определяется только активным сопротивлением R₂', correct: false }
                        ]
                    },
                    {
                        q: 'Какому диапазону скольжений соответствует устойчивая работа асинхронного двигателя и какие режимы показаны на характеристике M = f(S)?',
                        options: [
                            { text: 'Устойчивой работе двигателя соответствует участок от 0 до критического скольжения Sкр; на характеристике выделены режимы генератора (S < 0), двигателя (0 < S < 1) и электромагнитного тормоза (S > 1)', correct: true },
                            { text: 'Устойчивой работе соответствует участок S > Sкр; режим двигателя соответствует S < 0', correct: false },
                            { text: 'Двигатель устойчив на всём интервале от −∞ до +∞ при любом моменте нагрузки', correct: false },
                            { text: 'Режим электромагнитного тормоза соответствует 0 < S < Sн', correct: false }
                        ]
                    },
                    {
                        q: 'Что обозначают точки и параметры Mн, Sн, Mкр, Sкр и Mпуск на характеристике M = f(S)?',
                        options: [
                            { text: 'Mн и Sн — номинальные момент и скольжение; Mкр и Sкр — максимальный (критический) момент и соответствующее скольжение; Mпуск — пусковой момент при S = 1', correct: true },
                            { text: 'Mпуск — момент при S = 0, а Mкр — момент холостого хода при S = 1', correct: false },
                            { text: 'Sкр всегда равно 1, а Mн больше Mкр в режиме двигателя', correct: false },
                            { text: 'Mкр — момент короткого замыкания статора при нулевом напряжении', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 6,
                topic: '5_2 • Механическая характеристика n₂ = f(M) асинхронного двигателя',
                variants: [
                    {
                        q: 'Что показывает механическая характеристика n₂ = f(M) асинхронного двигателя и какие участки на ней являются устойчивыми и неустойчивыми?',
                        options: [
                            { text: 'Зависимость частоты вращения ротора n₂ от момента на валу M; участок 1–3 — устойчивый, участок 3–4 — неустойчивый (используется при пуске или вынужденной остановке)', correct: true },
                            { text: 'Зависимость тока статора от напряжения; участок 3–4 — устойчивый, а 1–3 — неустойчивый', correct: false },
                            { text: 'Вся характеристика n₂ = f(M) абсолютно горизонтальна и устойчива вплоть до M = ∞', correct: false },
                            { text: 'Участок 1–3 соответствует режиму торможения, а 1 — пуску при n₂ = 0', correct: false }
                        ]
                    },
                    {
                        q: 'Что соответствуют характерным точкам 1, 2, 3 и 4 на механической характеристике n₂ = f(M) из материалов 5_2?',
                        options: [
                            { text: 'Точка 1 — идеальный холостой ход (n₁ = n₂); точка 2 — номинальный режим (Mн, nн); точка 3 — критический момент Mкр и критическая частота nкр; точка 4 — пусковой момент Mпуск (при n₂ = 0)', correct: true },
                            { text: 'Точка 1 — пусковой момент; точка 4 — идеальный холостой ход; точка 2 — режим торможения', correct: false },
                            { text: 'Точка 3 — идеальный холостой ход, а точка 2 — короткое замыкание ротора', correct: false },
                            { text: 'В точке 2 частота вращения строго равна синхронной скорости n₁', correct: false }
                        ]
                    },
                    {
                        q: 'Почему работа двигателя на падающем участке механической характеристики (участок 3–4) при статической нагрузке неустойчива?',
                        options: [
                            { text: 'При небольшом увеличении момента сопротивления скорость падает, но электромагнитный момент на этом участке тоже уменьшается, поэтому равновесие нарушается и двигатель затормаживается', correct: true },
                            { text: 'Потому что на участке 3–4 частота вращения ротора превышает синхронную скорость поля', correct: false },
                            { text: 'Потому что на этом участке полностью отключается питание обмотки статора', correct: false },
                            { text: 'На самом деле участок 3–4 является основным рабочим участком в номинальном режиме', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 7,
                topic: '5_2 • Тормозные режимы асинхронных машин (генераторное, динамическое, противовключение)',
                variants: [
                    {
                        q: 'Какие три тормозных режима асинхронных машин выделены в материалах 5_2 и при каком условии возникает генераторное торможение?',
                        options: [
                            { text: '1) Генераторное торможение; 2) динамическое торможение; 3) торможение противовключением. Генераторное торможение возникает, когда ротор начинает вращаться быстрее магнитного поля (например, при опускании груза или изменении числа пар полюсов/частоты)', correct: true },
                            { text: '1) Рекуперативное; 2) вихретоковое; 3) механическое. Генераторное торможение возникает только при остановке ротора', correct: false },
                            { text: 'Генераторное торможение возникает только при уменьшении скорости ротора ниже нуля', correct: false },
                            { text: 'Асинхронная машина не способна работать в тормозных режимах без механического тормоза', correct: false }
                        ]
                    },
                    {
                        q: 'В чём преимущества генераторного торможения асинхронной машины и почему она не может пойти в разнос?',
                        options: [
                            { text: 'Режим экономичен (возврат энергии в сеть) и возникает самопроизвольно без контролирующей аппаратуры; в разнос машина не идёт, так как при превышении синхронной скорости появляется тормозной момент и скорость ограничивается частотой поля', correct: true },
                            { text: 'Требует отдельного источника постоянного тока большой мощности и отключает сеть при перегрузке', correct: false },
                            { text: 'Машина идёт в разнос при любой нагрузке, поэтому требует обязательного тормоза противовключением', correct: false },
                            { text: 'При генераторном торможении энергия рассеивается только в пусковом реостате ротора', correct: false }
                        ]
                    },
                    {
                        q: 'Как реализуются динамическое торможение и торможение противовключением и каковы их главные особенности, достоинства и недостатки?',
                        options: [
                            { text: 'Динамическое: статор отключают от сети переменного тока и подают постоянный ток (неподвижное поле) — даёт точную остановку мощных двигателей, но нужен источник постоянного тока и режим неэкономичен. Противовключение: меняют чередование двух фаз — быстрое торможение, но большие токи/потери и нужна аппаратура отключения при остановке', correct: true },
                            { text: 'Динамическое торможение выполняется переключением двух фаз, а противовключение — подачей постоянного тока в статор', correct: false },
                            { text: 'Торможение противовключением не вызывает повышенных токов и потерь в обмотках', correct: false },
                            { text: 'Динамическое торможение невозможно без предварительного разгона ротора до 2·n₁', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 8,
                topic: '5_2 • Регулирование частоты вращения, синхронные скорости и cos φ',
                variants: [
                    {
                        q: 'По какой формуле определяется частота вращения ротора n₂ асинхронного двигателя и какие три параметра позволяют её регулировать?',
                        options: [
                            { text: 'Формула: n₂ = n₁·(1 − S) = (60 · f₁ · (1 − S)) / p (в материалах 5_2 также записано n₂ = n₁·(S − 1) / ((60 · f₁ · (1 − S)) / p)); регулируют изменением частоты сети f₁, числа пар полюсов p или скольжения S', correct: true },
                            { text: 'Формула: n₂ = (p · f₁) / (60 · S); регулируют только изменением напряжения сети U₁', correct: false },
                            { text: 'Формула: n₂ = 60 · p · f₁; частота вращения не зависит от числа полюсов и частоты сети', correct: false },
                            { text: 'Регулировать частоту вращения асинхронного двигателя можно только изменением числа фаз сети', correct: false }
                        ]
                    },
                    {
                        q: 'Каковы особенности трёх способов регулирования частоты вращения асинхронного двигателя (изменением f₁, изменением p, изменением S реостатом в цепи фазного ротора)?',
                        options: [
                            { text: 'Изменение f₁ (на базе полупроводниковой техники) — плавное регулирование; изменение p (переключение/несколько обмоток статора) — экономичное, но ступенчатое и усложняет машину; реостат в фазном роторе — доп. потери в реостате и малый диапазон', correct: true },
                            { text: 'Изменение числа пар полюсов p обеспечивает полностью плавное бесступенчатое регулирование', correct: false },
                            { text: 'Регулирование реостатом в роторе не имеет потерь энергии и применяется в короткозамкнутых роторах', correct: false },
                            { text: 'Изменение частоты f₁ возможно только при ступенчатом изменении числа витков статора', correct: false }
                        ]
                    },
                    {
                        q: 'Каковы значения cos φ в номинальном режиме и на холостом ходу, почему он падает при малой нагрузке и как его повышают при неполной нагрузке?',
                        options: [
                            { text: 'В номинальном режиме cos φ ≈ 0,85–0,9, на холостом ходу cos φх ≈ 0,1–0,2 (активная мощность мала, а реактивная Q₁ почти та же); при малой нагрузке рекомендуют понижать напряжение, уменьшая реактивную мощность и повышая cos φ', correct: true },
                            { text: 'На холостом ходу cos φ ≈ 0,95, а в номинальном режиме падает до 0,1–0,2', correct: false },
                            { text: 'Для повышения cos φ при малой нагрузке нужно повысить напряжение на 50% и увеличить Q₁', correct: false },
                            { text: 'Коэффициент мощности определяется по формуле cos φ = S₁ / P₁ и всегда больше единицы', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 9,
                topic: '5_2 • Мощности, потери ΔP и асинхронный генератор',
                variants: [
                    {
                        q: 'Как связаны активная мощность P₁, полезная мощность на валу P₂ и суммарные потери ΔP, и из каких составляющих складываются потери ΔP?',
                        options: [
                            { text: 'P₁ = P₂ + ΔP; потери складываются из электрических потерь в обмотках ΔPэл (растут с нагрузкой), потерь в стали ΔPст (зависят от напряжения) и механических потерь ΔPмех (постоянные): ΔP = ΔPэл + ΔPст + ΔPмех', correct: true },
                            { text: 'P₁ = P₂ − ΔP, причём потери в стали пропорциональны квадрату тока нагрузки, а электрические не зависят от тока', correct: false },
                            { text: 'ΔP = P₁ + P₂, а механические потери равны нулю при любой частоте вращения', correct: false },
                            { text: 'В асинхронном двигателе потери в стали зависят только от тока ротора и не зависят от напряжения сети', correct: false }
                        ]
                    },
                    {
                        q: 'Почему асинхронные генераторы обычно не применяют как самостоятельные источники электроэнергии и где используют асинхронные машины малой мощности?',
                        options: [
                            { text: 'Асинхронный генератор не имеет собственного источника возбуждения магнитного поля и может работать только параллельно с другими (синхронными) генераторами; машины малой мощности применяют как тахогенераторы для измерения частоты вращения валов', correct: true },
                            { text: 'Асинхронный генератор имеет собственную обмотку возбуждения постоянного тока и работает только автономно', correct: false },
                            { text: 'Асинхронные машины не могут работать в генераторном режиме ни при каких условиях', correct: false },
                            { text: 'Тахогенераторы на базе асинхронных машин используют для передачи больших мощностей на сотни километров', correct: false }
                        ]
                    },
                    {
                        q: 'Какие синхронные частоты вращения стандартизированы для асинхронных двигателей при частоте сети 50 Гц и почему номинальная рабочая частота чуть ниже?',
                        options: [
                            { text: 'Стандартизированные синхронные частоты при 50 Гц: 3000; 1500; 1000; 750; 375; 300; 250; 187,5; 166,6; 150; 125; 100 об/мин; номинальные рабочие частоты немного меньше из-за скольжения', correct: true },
                            { text: 'Стандартизированные значения при 50 Гц: 1000; 2000; 4000; 6000 об/мин; рабочая частота всегда выше синхронной', correct: false },
                            { text: 'Единственная возможная частота при 50 Гц — 3000 об/мин для любого числа полюсов', correct: false },
                            { text: 'Синхронная скорость при 50 Гц не зависит от числа пар полюсов p', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 10,
                topic: '5_3 • Принцип действия, устройство и обращённая конструкция синхронных машин',
                variants: [
                    {
                        q: 'По какой формуле определяется частота вращения ротора синхронной машины (и частота ЭДС генератора) и чему равна скорость ротора относительно поля статора?',
                        options: [
                            { text: 'Частота вращения: n = (60 · f) / p (и частота ЭДС: f₁ = (p · n₂) / 60); ротор вращается с синхронной частотой, равной частоте вращения магнитного поля статора (n₂ = n₁)', correct: true },
                            { text: 'Частота вращения: n = (60 · p) / f; ротор всегда отстаёт от поля статора на 1–6%', correct: false },
                            { text: 'Частота вращения: n = f / (60 · p); ротор вращается быстрее поля статора в генераторном режиме', correct: false },
                            { text: 'В синхронной машине частота вращения ротора равна нулю в установившемся режиме', correct: false }
                        ]
                    },
                    {
                        q: 'Что такое обмотка возбуждения, якорь и индуктор в синхронной машине и какая машина называется обращённой?',
                        options: [
                            { text: 'Обмотка возбуждения питается постоянным током и создаёт поток возбуждения; якорь — обмотка, где индуцируется ЭДС/идёт ток нагрузки; индуктор — часть с обмоткой возбуждения. В обращённой машине якорь — на роторе, а обмотка возбуждения — на статоре (малой мощности)', correct: true },
                            { text: 'Якорь всегда питается постоянным током, а индуктор — трёхфазным переменным; обращённая машина имеет самую большую мощность на ТЭС', correct: false },
                            { text: 'В синхронной машине нет обмотки возбуждения, а постоянный ток подаётся на статор во всех машинах', correct: false },
                            { text: 'Индуктором называется неподвижный корпус статора, а якорем — контактные кольца', correct: false }
                        ]
                    },
                    {
                        q: 'Каковы три особенности установившихся режимов работы синхронной машины согласно материалам 5_3?',
                        options: [
                            { text: '1) Ротор в режимах двигателя и генератора вращается с постоянной частотой n₁ = n₂; 2) частота ЭДС якоря пропорциональна частоте вращения ротора; 3) в установившемся режиме ЭДС в обмотке возбуждения не индуцируется, а её МДС определяется только током возбуждения', correct: true },
                            { text: '1) Скорость ротора падает при росте нагрузки; 2) частота ЭДС не зависит от скорости; 3) ЭДС в обмотке возбуждения в установившемся режиме максимальна', correct: false },
                            { text: '1) n₂ всегда меньше n₁; 2) машина работает только как генератор; 3) МДС возбуждения зависит от нагрузки якоря', correct: false },
                            { text: 'Синхронная машина не имеет установившегося режима работы', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 11,
                topic: '5_3 • Явнополюсный и неявнополюсный ротор, турбо-, гидро- и дизель-генераторы',
                variants: [
                    {
                        q: 'В чём конструктивное отличие явнополюсного ротора от неявнополюсного и для каких скоростей/машин они применяются?',
                        options: [
                            { text: 'Явнополюсный ротор имеет выступающие полюса с катушками возбуждения (до 1500 об/мин, ГЭС — 50–500 об/мин, дизель-генераторы — 100–1500 об/мин); неявнополюсный — массивный стальной сердечник с распределённой обмоткой в пазах, клиньями и бандажами (2- и 4-полюсные машины большой мощности на 1500 и 3000 об/мин)', correct: true },
                            { text: 'Явнополюсный ротор применяют только для турбогенераторов на 3000 об/мин, а неявнополюсный — только на ГЭС при 50 об/мин', correct: false },
                            { text: 'Неявнополюсный ротор не имеет обмотки возбуждения и собирается из тонких изолированных листов, как трансформатор', correct: false },
                            { text: 'Явнополюсный ротор используется только в двигателях постоянного тока без контактных колец', correct: false }
                        ]
                    },
                    {
                        q: 'Каковы особенности турбогенераторов, гидрогенераторов и дизель-генераторов по приводу, типу ротора, мощности и габаритам согласно материалам 5_3?',
                        options: [
                            { text: 'Турбогенераторы: привод от паровых/газовых турбин, неявнополюсные, горизонтальный вал, мощность 800–1200 МВт, диаметр ротора 1–1,5 м, длина до 7,5–8,5 м. Гидрогенераторы: гидротурбины (50–500 об/мин), многополюсные явнополюсные (при > 500 МВт диаметр > 15 м, длина ≈ 2 м). Дизель-генераторы: ДВС (100–1500 об/мин), явнополюсные, от нескольких кВА до нескольких МВА', correct: true },
                            { text: 'Турбогенераторы имеют вертикальный вал и диаметр ротора более 15 м, а гидрогенераторы — длину 8 м и скорость 3000 об/мин', correct: false },
                            { text: 'Все три типа генераторов выполняются исключительно неявнополюсными с мощностью до 1 МВт', correct: false },
                            { text: 'Дизель-генераторы приводятся во вращение паровыми турбинами и работают только на частоте 500 Гц', correct: false }
                        ]
                    },
                    {
                        q: 'Для каких целей помимо генерации электроэнергии применяют синхронные машины (компенсаторы, двигатели, малые машины)?',
                        options: [
                            { text: 'Как электродвигатели (обычно от 100 кВт и выше для насосов, компрессоров, вентиляторов с постоянной скоростью); как синхронные компенсаторы для генерации/потребления реактивной мощности и регулирования напряжения; в электробытовых приборах и системах управления (с постоянными магнитами, индукторные, реактивные, гистерезисные, шаговые)', correct: true },
                            { text: 'Исключительно как источники постоянного тока для зарядки аккумуляторов', correct: false },
                            { text: 'Только для плавного регулирования частоты вращения привода в диапазоне от 0 до 10000 об/мин без ПЧ', correct: false },
                            { text: 'Синхронные машины не используются в качестве двигателей ни при каких мощностях', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 12,
                topic: '5_3 • Внешние и регулировочные характеристики генератора и синхронизация',
                variants: [
                    {
                        q: 'Что показывают внешние характеристики U = f(Iя) синхронного генератора и чем объясняется изменение напряжения при разных нагрузках?',
                        options: [
                            { text: 'Изменение напряжения U на зажимах при изменении тока якоря Iя; при активно-индуктивной нагрузке (φ > 0) напряжение падает из-за размагничивающего действия реакции якоря и внутреннего индуктивного сопротивления, а при ёмкостной (φ < 0) — растёт из-за подмагничивающего действия реакции якоря', correct: true },
                            { text: 'При ёмкостной нагрузке напряжение всегда резко падает, а при индуктивной — возрастает выше E₀', correct: false },
                            { text: 'Внешняя характеристика всегда строго горизонтальна (U = E₀) при любом токе и любом cos φ', correct: false },
                            { text: 'На холостом ходе (Iя = 0) напряжение на зажимах равно нулю', correct: false }
                        ]
                    },
                    {
                        q: 'Что такое регулировочные характеристики синхронного генератора и как нужно изменять ток возбуждения Iв при росте тока нагрузки Iн для поддержания неизменного напряжения?',
                        options: [
                            { text: 'Зависимости Iв = f(Iн) при постоянных U, φ и f₁: при индуктивной нагрузке (φ > 0) ток Iв нужно увеличивать, а при ёмкостной (φ < 0) — уменьшать (тем сильнее, чем больше |φ|)', correct: true },
                            { text: 'При индуктивной нагрузке (φ > 0) ток возбуждения Iв необходимо уменьшать, а при ёмкостной — увеличивать', correct: false },
                            { text: 'Ток возбуждения Iв при любой нагрузке нужно поддерживать строго постоянным (Iв = I₀)', correct: false },
                            { text: 'Регулировочные характеристики показывают зависимость частоты сети от тока возбуждения', correct: false }
                        ]
                    },
                    {
                        q: 'Что называется синхронизацией при параллельном включении синхронного генератора в сеть, какие условия должны совпадать и чем контролируют момент совпадения фаз?',
                        options: [
                            { text: 'Синхронизация — достижение совпадения чередования фаз, частот, начальных фаз и значений напряжений сети и генератора; совпадение фаз контролируют синхроноскопами (также применяют автоматическую синхронизацию)', correct: true },
                            { text: 'Достаточно равенства только частот вращения валов, а значения напряжений и чередование фаз могут отличаться в 2 раза', correct: false },
                            { text: 'Синхронизация не требуется, если генератор имеет явнополюсный ротор', correct: false },
                            { text: 'Момент совпадения фаз контролируют исключительно амперметром в цепи возбуждения', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 13,
                topic: '5_3 • Расчёт ЭДС и линейных/фазных напряжений синхронного генератора',
                variants: [
                    {
                        q: 'По какой формуле вычисляется действующее значение ЭДС фазы Eф синхронного генератора и чему равен вращающийся магнитный поток Φ через амплитудный поток фазы Φm (в примере из 5_3)?',
                        options: [
                            { text: 'В примере 5_3: Φ = 1,5·Φm, а фазная ЭДС определяется по формуле Eф = 4,44 · kоб · w₁ · f · Φ (при f = 50 Гц, w = 180 ⇒ w₁ = 60, kоб = 0,9, Φm = 0,01 Вб получаем Φ = 0,015 Вб и Eф ≈ 180 В)', correct: true },
                            { text: 'В примере 5_3: Φ = 3·Φm, а фазная ЭДС равна Eф = 2,22 · w₁ · f · Φm', correct: false },
                            { text: 'Число витков фазы w₁ при трёхфазной обмотке равно 3·w, а Eф = 6,28 · f · w₁ · Φ', correct: false },
                            { text: 'Фазная ЭДС не зависит от частоты f и обмоточного коэффициента kоб', correct: false }
                        ]
                    },
                    {
                        q: 'Чему равно напряжение на зажимах синхронного генератора в режиме холостого хода при соединении обмоток «треугольником» (UΔ) и «звездой» (UY), если Eф = 180 В?',
                        options: [
                            { text: 'При соединении «треугольником»: UΔ = Eф = 180 В; при соединении «звездой»: U = √3 · Eф = √3 · 180 = 311,4 В', correct: true },
                            { text: 'При соединении «треугольником»: UΔ = √3 · Eф = 311,4 В; при соединении «звездой»: U = Eф = 180 В', correct: false },
                            { text: 'В обоих соединениях линейное напряжение на холостом ходе равно Eф / √3', correct: false },
                            { text: 'При соединении «звездой» напряжение равно 3·Eф = 540 В', correct: false }
                        ]
                    },
                    {
                        q: 'Как вычисляются активная мощность P₁, полная мощность S₁, реактивная мощность Q и номинальный ток статора Iн в расчётном примере синхронного двигателя из 5_3?',
                        options: [
                            { text: 'P₁ = Pн / ηн; S₁ = P₁ / cos φн; Q = √(S₁² − P₁²); Iн = S₁ / (√3 · Uн) (а реактивная составляющая Iр = Iн · sin φ)', correct: true },
                            { text: 'P₁ = Pн · ηн; S₁ = P₁ · cos φн; Iн = P₁ / (3 · Uн)', correct: false },
                            { text: 'Q = S₁ + P₁; Iн = Q / Uн', correct: false },
                            { text: 'P₁ = ηн / Pн; S₁ = √(P₁ − Q²)', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 14,
                topic: '5_3 • Синхронный двигатель: преимущества, недостатки, пуск и КПД',
                variants: [
                    {
                        q: 'Каковы основные преимущества и недостатки синхронного двигателя по сравнению с асинхронным согласно материалам 5_3?',
                        options: [
                            { text: 'Преимущества: работа при cos φ = 1 (и с опережающим током как генератор реактивной мощности), меньшая чувствительность момента к колебаниям напряжения (максимальный момент пропорционален U в 1-й степени), строгая постоянность частоты вращения. Недостатки: сложность конструкции, сложность пуска, трудность регулирования скорости (только изменением частоты сети)', correct: true },
                            { text: 'Преимущества: лёгкий самозапуск при любом моменте и плавное регулирование скорости реостатом в роторе. Недостатки: всегда потребляет реактивную мощность и сильно теряет момент при падении напряжения', correct: false },
                            { text: 'У синхронного двигателя максимальный момент пропорционален U³, а скорость зависит от нагрузки сильнее, чем у асинхронного', correct: false },
                            { text: 'Синхронные двигатели выгоднее асинхронных при любых мощностях, начиная с 0,1 кВт', correct: false }
                        ]
                    },
                    {
                        q: 'Почему прямой пуск синхронного двигателя без разгона невозможен, как выполняется асинхронный пуск и что делают с обмоткой возбуждения при пуске?',
                        options: [
                            { text: 'Из-за инерции ротора на него действует знакопеременный момент со средним значением за период, равным нулю; применяют пусковую обмотку («беличье колесо») в полюсных наконечниках для разгона до ≈ 0,95·n₁ с последующей подачей постоянного тока. Отключаемую обмотку возбуждения замыкают на активное сопротивление, иначе в ней наведётся ЭДС в 20–30 раз выше номинальной и пробьёт изоляцию', correct: true },
                            { text: 'Обмотку возбуждения оставляют разомкнутой для повышения пускового момента, а ротор разгоняют до 2·n₁ перед подачей тока', correct: false },
                            { text: 'Прямой пуск невозможен из-за отсутствия вращающегося поля в статоре при пуске', correct: false },
                            { text: 'Пусковую обмотку укладывают в пазы статора и питают постоянным током', correct: false }
                        ]
                    },
                    {
                        q: 'По каким формулам определяются КПД η синхронного генератора и синхронного двигателя, из чего складывается сумма потерь ΣP и каковы их значения?',
                        options: [
                            { text: 'Генератор: η = P₂ / P₁ = P₂ / (P₂ + ΣP); двигатель: η = P₂ / P₁ = (P₁ − ΣP) / P₁ (в тексте 5_3 записано (P₂ − ΣP) / P₁ для η = P₂/P₁, где P₂ — на валу, ΣP = Pм + Pст + Pмех + Pв + Pд, Pм = 3·I²·R). КПД мощных генераторов до 0,98, двигателей — 0,91–0,96', correct: true },
                            { text: 'КПД синхронного генератора всегда меньше 0,50, а потери на возбуждение Pв не входят в ΣP', correct: false },
                            { text: 'ΣP = Pм − Pст, а потери в меди статора равны I²·R', correct: false },
                            { text: 'КПД двигателей падает с ростом их мощности и составляет 0,40–0,60', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 15,
                topic: '5_4 • Сельсин и общие свойства машин постоянного тока',
                variants: [
                    {
                        q: 'Что такое сельсин, какова его мощность и как называются два сельсина при синхронной передаче угла поворота/вращения и угол между ними?',
                        options: [
                            { text: 'Машина переменного тока малой мощности (несколько ватт) для синхронной передачи угла поворота или вращения либо формирования напряжения, пропорционального углу рассогласования; различают сельсин-датчик и сельсин-приёмник, а разность углов их роторов — угол рассогласования', correct: true },
                            { text: 'Мощный синхронный генератор на сотни мегаватт для передачи энергии на дальние расстояния; угол между роторами называется углом нагрузки θ', correct: false },
                            { text: 'Машина постоянного тока с коллектором для работы только в режиме торможения', correct: false },
                            { text: 'Сельсин-приёмник задаёт угол поворота произвольно, а сельсин-датчик повторяет его без механической или электрической связи', correct: false }
                        ]
                    },
                    {
                        q: 'Каковы основные достоинства, особенности и области применения двигателей и генераторов постоянного тока согласно материалам 5_4?',
                        options: [
                            { text: 'Двигателям присущи хорошие регулировочные свойства, перегрузочная способность, жёсткие и мягкие механические характеристики, высокий пусковой момент, обратимость; применяются в кранах, тяговом приводе, станках с ЧПУ, автоприводах и т.д. Генераторы применяют в электролизе, гальванике, прокатных станах, кранах, сварке', correct: true },
                            { text: 'Машины постоянного тока необратимы, имеют плохие регулировочные свойства и не применяются в электроприводе с тиристорными преобразователями', correct: false },
                            { text: 'Конструкция двигателя постоянного тока проще и дешевле асинхронного, а пусковой момент меньше номинального', correct: false },
                            { text: 'Генераторы постоянного тока полностью вытеснили альтернаторы с выпрямителями во всех автомобилях', correct: false }
                        ]
                    },
                    {
                        q: 'Почему сейчас для получения постоянного тока чаще используют связку «альтернатор + полупроводниковый выпрямитель», а не генератор постоянного тока?',
                        options: [
                            { text: 'В связке альтернатора и выпрямителя отсутствует скользящий коллекторно-щёточный контакт, подверженный искрению и износу, поэтому она надёжнее, дешевле в производстве и обслуживании', correct: true },
                            { text: 'Генератор постоянного тока не способен вырабатывать постоянный ток без внешнего выпрямителя', correct: false },
                            { text: 'Полупроводниковый выпрямитель позволяет полностью отказаться от трансформаторов и генераторов', correct: false },
                            { text: 'Альтернатор работает только на постоянном токе и не требует выпрямления', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 16,
                topic: '5_4 • Принцип действия коллектора и устройство машины постоянного тока',
                variants: [
                    {
                        q: 'Какую роль выполняет коллектор в генераторе постоянного тока и в какой момент щетки переходят с одной коллекторной пластины на другую?',
                        options: [
                            { text: 'Коллектор играет роль механического выпрямителя переменного тока, индуцируемого в витке: щётки установлены так, чтобы переходить с одной пластины на другую в момент, когда ЭДС в витке равна нулю (напряжение/ток во внешней цепи сохраняют знак, но пульсируют)', correct: true },
                            { text: 'Коллектор преобразует постоянный ток в витке в синусоидальный переменный ток; щётки переходят при максимальной ЭДС', correct: false },
                            { text: 'Коллектор служит для охлаждения якоря и не связан с обмоткой якоря', correct: false },
                            { text: 'На щётках генератора постоянного тока при двух пластинах получается абсолютно ровная ЭДС без пульсаций', correct: false }
                        ]
                    },
                    {
                        q: 'Из каких основных узлов состоит коллекторная машина постоянного тока (станина, главные полюсы, якорь, коллектор, щётки, подшипниковые щиты)?',
                        options: [
                            { text: 'Станина (стальной корпус/часть магнитопровода), главные полюсы с обмотками возбуждения, якорь (цилиндрический сердечник с замкнутой обмоткой в пазах), коллектор (медные изолированные пластины), щётки в щеткодержателях на подшипниковом щите, вентилятор и подшипники', correct: true },
                            { text: 'Только короткозамкнутый ротор «беличье колесо» и трёхфазная обмотка статора без щёток и коллектора', correct: false },
                            { text: 'Статор из неизолированных медных колец и ротор из постоянных магнитов без обмоток', correct: false },
                            { text: 'Коллектор вращается отдельно от вала и не соединяется с проводниками обмотки якоря', correct: false }
                        ]
                    },
                    {
                        q: 'Как устроены и крепятся главные полюсы машины постоянного тока и как соединяют их катушки возбуждения?',
                        options: [
                            { text: 'Главный полюс состоит из сердечника с полюсным наконечником и катушек возбуждения (набирается из листов электротехнической стали без изоляции между ними, стянутых шпильками; крепится болтами или стержнями); катушки соединяют так, чтобы полярность полюсов чередовалась', correct: true },
                            { text: 'Листы сердечника главного полюса обязательно изолируют лаком, а катушки соединяют так, чтобы все полюсы были одноименными (N, N, N, N)', correct: false },
                            { text: 'Главные полюсы располагаются на вращающемся якоре и питаются через коллектор', correct: false },
                            { text: 'Катушки возбуждения главных полюсов включают последовательно с нагрузкой во внешней цепи', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 17,
                topic: '5_4 • Реакция якоря, добавочные полюсы и компенсационная обмотка',
                variants: [
                    {
                        q: 'Что такое реакция якоря в машине постоянного тока и к каким последствиям она приводит?',
                        options: [
                            { text: 'Искажение и даже уменьшение основного магнитного потока машины собственным магнитным потоком тока якоря; приводит к снижению ЭДС машины и ухудшению работы коллектора (усиливается искрение под щётками)', correct: true },
                            { text: 'Увеличение основного магнитного потока за счёт отключения обмотки возбуждения; приводит к полному исчезновению искрения', correct: false },
                            { text: 'Реакция якоря возникает только при вращении ротора с нулевой скоростью', correct: false },
                            { text: 'Реакция якоря повышает ЭДС генератора в 10 раз и устраняет нагрев обмоток', correct: false }
                        ]
                    },
                    {
                        q: 'Зачем устанавливают добавочные полюсы, как они выполнены и куда включается их обмотка?',
                        options: [
                            { text: 'Устанавливаются между основными полюсами в машинах средней и большой мощности для улучшения коммутации; сердечники массивные, обмотка включается последовательно с обмоткой якоря и создаёт в зоне коммутации поток, противоположный потоку якоря', correct: true },
                            { text: 'Устанавливаются для охлаждения подшипников, обмотка включается параллельно сети постоянного тока', correct: false },
                            { text: 'Сердечники добавочных полюсов шихтуются из изолированных листов, а обмотка питается от отдельного генератора переменного тока', correct: false },
                            { text: 'Добавочные полюсы заменяют главные полюсы в маломощных двигателях', correct: false }
                        ]
                    },
                    {
                        q: 'Для чего служит компенсационная обмотка, где она укладывается и как направлен её магнитный поток?',
                        options: [
                            { text: 'Для полной компенсации реакции якоря; укладывается в пазах основных полюсов и создаёт магнитный поток, направленный противоположно потоку обмотки якоря', correct: true },
                            { text: 'Для увеличения частоты вращения якоря сверх синхронной; укладывается на коллекторе', correct: false },
                            { text: 'Для выпрямления переменного тока на выходе генератора; укладывается на валу машины', correct: false },
                            { text: 'Компенсационная обмотка создаёт поток, совпадающий по направлению с потоком якоря', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 18,
                topic: '5_4 • Формулы ЭДС, момента и уравнение электрического состояния генератора',
                variants: [
                    {
                        q: 'Каковы формулы суммарной ЭДС E машины постоянного тока и скорости перемещения проводника v через число полюсов 2p, полюсное деление τ и частоту вращения n?',
                        options: [
                            { text: 'ЭДС: E = (N / (2·a)) · B · l · v; скорость проводника: v = (2 · p · τ · n) / 60 (где N — число активных проводников, 2·a — число параллельных ветвей обмотки)', correct: true },
                            { text: 'ЭДС: E = (2·a / N) · (B · l / v); скорость проводника: v = (60 · n) / (2 · p · τ)', correct: false },
                            { text: 'ЭДС: E = N · 2·a · B · l · v; скорость проводника: v = 2 · p · τ · n', correct: false },
                            { text: 'ЭДС машины постоянного тока не зависит от числа активных проводников N и магнитной индукции B', correct: false }
                        ]
                    },
                    {
                        q: 'Каково уравнение электрического состояния генератора постоянного тока с внутренним сопротивлением цепи якоря Rя и нагрузкой Rн, и как выражается напряжение U?',
                        options: [
                            { text: 'E = Iя · Rн + Iя · Rя = Iя · Rя + U, откуда U = E − Iя · Rя (уравнение баланса мощностей: U · Iя = E · Iя − Iя² · Rя, то есть P₂ = Pэ − Pоб)', correct: true },
                            { text: 'U = E + Iя · Rя, а полезная мощность равна P₂ = Pэ + Pоб', correct: false },
                            { text: 'E = U − Iя · Rя, а электромагнитная мощность равна Pэ = U / Iя', correct: false },
                            { text: 'При нагрузке Rн напряжение генератора всегда равно E независимо от тока Iя', correct: false }
                        ]
                    },
                    {
                        q: 'Из каких потерь складывается мощность холостого хода P₀ генератора и какими формулами выражается электромагнитный момент Mэ?',
                        options: [
                            { text: 'P₀ = Pмех + Pст (плюс при самовозбуждении — мощность на создание магнитного потока). Момент: Mэ = Pэ / Ω = ((N · p) / (2·π·a)) · Φ · Iя = Cэ · Φ · Iя, где Ω = (2·π·n) / 60', correct: true },
                            { text: 'P₀ = Iя² · Rя; момент: Mэ = Cэ · (Φ / Iя)', correct: false },
                            { text: 'P₀ = Pоб + Pэ; момент: Mэ = Ω / Pэ', correct: false },
                            { text: 'Момент Mэ не зависит от магнитного потока Φ и тока якоря Iя', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 19,
                topic: '5_4 • Регулирование скорости вращения двигателя постоянного тока',
                variants: [
                    {
                        q: 'Каким выражением определяется частота вращения якоря n двигателя постоянного тока и какие три способа её регулирования приведены в материалах 5_4?',
                        options: [
                            { text: 'Формула: n = (Uс − Iя · (Rя + Rс)) / (C_E · Φ) (для параллельного возбуждения Rс = 0); три способа: 1) реостат в цепи якоря; 2) изменение питающего напряжения Uс; 3) изменение магнитного потока Φ', correct: true },
                            { text: 'Формула: n = C_E · Φ · (Uс + Iя · Rя); регулируют изменением частоты сети f₁ и числа полюсов', correct: false },
                            { text: 'Формула: n = (C_E · Φ) / (Uс − Iя · Rя); регулируют только изменением щёточного контакта', correct: false },
                            { text: 'Частота вращения двигателя постоянного тока не зависит от магнитного потока Φ', correct: false }
                        ]
                    },
                    {
                        q: 'В чём достоинства и недостатки регулирования скорости включением реостата в цепь обмотки якоря?',
                        options: [
                            { text: 'Простота и плавное регулирование в широком диапазоне, но большие потери энергии в реостате (поэтому применяют в основном при кратковременных режимах/пуске) и возможность только уменьшать частоту вращения', correct: true },
                            { text: 'Полное отсутствие потерь энергии и возможность плавно повышать скорость выше номинальной без ограничений', correct: false },
                            { text: 'Применяется только для увеличения частоты вращения от нуля до бесконечности на ТЭС', correct: false },
                            { text: 'Не требует установки дополнительного сопротивления и работает без нагрева', correct: false }
                        ]
                    },
                    {
                        q: 'Каковы особенности регулирования скорости изменением питающего напряжения Uс и изменением магнитного потока Φ (током возбуждения)?',
                        options: [
                            { text: 'Изменение Uс (генератор на тепловозах, трансформатор + выпрямитель на электровозах/электропоездах) — плавно, экономично и в широких пределах, но требует сложного оборудования. Изменение Φ (реостатом в цепи возбуждения) — экономично, но в сравнительно небольшом диапазоне', correct: true },
                            { text: 'Изменение Φ даёт самый широкий диапазон регулирования, а изменение Uс — только ступенчатое', correct: false },
                            { text: 'При изменении питающего напряжения скорость изменяется обратно пропорционально U', correct: false },
                            { text: 'Оба способа неэкономичны из-за больших потерь в цепи возбуждения', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 20,
                topic: '5_4 • Пуск, реверс и тормозные режимы двигателя постоянного тока',
                variants: [
                    {
                        q: 'Какие три способа пуска двигателей постоянного тока указаны в материалах 5_4 и почему прямой пуск применяют только для двигателей очень малой мощности (до нескольких сотен ватт)?',
                        options: [
                            { text: 'Способы: прямой пуск, реостатный пуск, пуск изменением питающего напряжения (безреостатный). При прямом пуске из-за малого Rя ток Iя = (10–20)·Iном (недопустимо для обычных машин; в маломощных при прямом пуске Iпуск = (4–6)·Iном)', correct: true },
                            { text: 'При прямом пуске ток якоря равен (0,1–0,2)·Iном, поэтому прямой пуск используют для самых мощных тяговых двигателей', correct: false },
                            { text: 'Существует только один способ пуска — через пусковой трансформатор переменного тока', correct: false },
                            { text: 'При пуске обмотку возбуждения отключают, чтобы уменьшить пусковой момент', correct: false }
                        ]
                    },
                    {
                        q: 'Как работает реостатный и безреостатный пуск, каковы пусковые свойства двигателя постоянного тока и как выполняется реверс?',
                        options: [
                            { text: 'Реостатный пуск: ступени R₁, R₂, R₃ пускового реостата постепенно закорачиваются контакторами (на электровозах — контроллером машиниста, на электропоездах — часто автоматически реле ускорения). Безреостатный: плавное повышение напряжения. Пусковой ток (2–2,5)·Iн даёт момент (2,5–4)·Mн. Реверс — изменением полярности напряжения/направления тока на якоре', correct: true },
                            { text: 'При реостатном пуске сопротивление реостата в процессе разгона постепенно увеличивают от нуля до максимума; реверс выполняют изменением частоты сети', correct: false },
                            { text: 'Двигатель постоянного тока при пуске развивает момент не более 0,5·Mн даже при токе 5·Iн', correct: false },
                            { text: 'Безреостатный пуск возможен только при включении резистора в цепь возбуждения', correct: false }
                        ]
                    },
                    {
                        q: 'Как осуществляются рекуперативное, динамическое торможение и торможение противовключением двигателя постоянного тока?',
                        options: [
                            { text: 'Рекуперативное: при n > n₀ ЭДС якоря Eя > Uс, ток меняет знак, момент тормозной, энергия возвращается в сеть. Динамическое: якорь замыкают на резистор при запитанном возбуждении, кинетическая энергия рассеивается в тепло на резисторе. Противовключение: обмотки включены на одно направление, а якорь вращается в противоположном (ЭДС согласна с напряжением, в цепь якоря вводят резистор для ограничения тока)', correct: true },
                            { text: 'При динамическом торможении обмотку возбуждения отключают от питания, а энергия возвращается в сеть', correct: false },
                            { text: 'Рекуперативное торможение возникает только при скорости n < 0,5·n₀, когда Eя = 0', correct: false },
                            { text: 'При торможении противовключением ЭДС якоря направлена встречно питающему напряжению, поэтому добавочный резистор не нужен', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 21,
                topic: '5_5 • Машина двойного питания, универсальный и вентильный двигатель',
                variants: [
                    {
                        q: 'Что такое машина двойного питания и с какой частотой вращается её ротор?',
                        options: [
                            { text: 'Электрическая машина переменного тока, у которой ротор и статор в общем случае имеют разные частоты питающего тока; ротор вращается с частотой, равной сумме или разности питающих частот', correct: true },
                            { text: 'Машина постоянного тока с двумя коллекторами, вращающаяся строго с частотой 50 об/мин', correct: false },
                            { text: 'Синхронный генератор с двумя обмотками возбуждения, питаемыми от одной фазы сети', correct: false },
                            { text: 'Машина переменного тока, в которой ротор и статор питаются только постоянным током', correct: false }
                        ]
                    },
                    {
                        q: 'Чем характеризуется универсальный коллекторный двигатель и как устроен вентильный двигатель?',
                        options: [
                            { text: 'Универсальный коллекторный двигатель имеет коллектор и может питаться как постоянным, так и переменным током. Вентильный двигатель — машина постоянного тока, где механический коллектор заменён полупроводниковым коммутатором (ПК), возбуждение от постоянных магнитов на роторе, а статор — как у синхронной машины', correct: true },
                            { text: 'Универсальный двигатель работает только от трёхфазной сети переменного тока без коллектора; вентильный двигатель имеет механический коллектор и не имеет полупроводников', correct: false },
                            { text: 'Вентильный двигатель работает только от сети переменного тока и не имеет постоянных магнитов на роторе', correct: false },
                            { text: 'Универсальный двигатель является статическим аппаратом и не имеет вращающихся частей', correct: false }
                        ]
                    },
                    {
                        q: 'Как работает полупроводниковый коммутатор (ПК) в вентильном двигателе согласно материалам 5_5?',
                        options: [
                            { text: 'По сигналам логического устройства ПК поочерёдно в определённой последовательности попарно подключает фазы двигателя к источнику постоянного тока, создавая вращающееся поле статора, которое взаимодействует с полем постоянного магнита ротора и создаёт момент', correct: true },
                            { text: 'ПК непрерывно закорачивает все фазы статора на корпус при каждом обороте ротора', correct: false },
                            { text: 'ПК преобразует постоянный ток в механическое вращение без создания магнитного поля в статоре', correct: false },
                            { text: 'Вентильный двигатель не требует логического устройства управления коммутацией фаз', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 22,
                topic: '5_5 • Умформер, трансформатор, основное и неосновное назначение',
                variants: [
                    {
                        q: 'Что такое умформер и что такое трансформатор (включая их разновидности из материалов 5_5)?',
                        options: [
                            { text: 'Умформер (на базе электрической машины, см. также инвертор) — как правило, пара электрических машин, соединённых валами, преобразующих род тока (постоянный в переменный или наоборот), частоту, число фаз, напряжения. Трансформатор — электрический аппарат переменного тока, преобразующий ток одного номинала напряжения в ток другого номинала (бывают статические и поворотные)', correct: true },
                            { text: 'Трансформатор — это вращающаяся машина постоянного тока с коллектором; умформер — статический катушечный аппарат без подвижных частей', correct: false },
                            { text: 'Умформер применяется только для уменьшения сопротивления заземления и не меняет род тока или частоту', correct: false },
                            { text: 'Трансформаторы работают только на постоянном токе и не имеют обмоток', correct: false }
                        ]
                    },
                    {
                        q: 'Каково основное назначение электрических машин и трансформаторов согласно материалам 5_5?',
                        options: [
                            { text: 'Основное назначение электрических машин — преобразование энергии (в качестве двигателей или генераторов), а трансформаторов — преобразование величины напряжения', correct: true },
                            { text: 'Основное назначение электрических машин — передача информации по радиоканалу, а трансформаторов — накопление энергии в магнитном поле на годы', correct: false },
                            { text: 'Основное назначение и машин, и трансформаторов — только усиление слабых сигналов датчиков', correct: false },
                            { text: 'Трансформаторы предназначены исключительно для преобразования механической энергии в тепловую', correct: false }
                        ]
                    },
                    {
                        q: 'Какие неосновные назначения электрических машин выделены в материалах 5_5 и как называются машины в соответствующих случаях?',
                        options: [
                            { text: '1) Усиление мощности электрических сигналов — электромашинный усилитель; 2) преобразование постоянного тока в переменный или постоянный другой величины — умформер; 3) повышение коэффициента мощности установок — синхронный компенсатор; 4) дистанционная передача информации — сельсин', correct: true },
                            { text: '1) Охлаждение трансформаторного масла; 2) фильтрация гармоник без вращения; 3) измерение температуры обмоток', correct: false },
                            { text: 'Неосновных назначений у электрических машин не существует — они работают только как двигатели', correct: false },
                            { text: 'Дистанционная передача информации выполняется синхронным компенсатором, а повышение cos φ — сельсином', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 23,
                topic: '5_1–5_5 • Сравнение типов электрических машин по скорости и возбуждению',
                variants: [
                    {
                        q: 'Чем отличаются асинхронная машина и синхронная машина по соотношению частот вращения ротора и магнитного поля в установившемся режиме?',
                        options: [
                            { text: 'В асинхронной машине частота вращения ротора отличается от частоты вращения магнитного поля на частоту скольжения; в синхронной машине частоты вращения ротора и магнитного поля равны (n₂ = n₁)', correct: true },
                            { text: 'В синхронной машине ротор всегда вращается медленнее поля на 10–20%, а в асинхронной — строго с той же скоростью', correct: false },
                            { text: 'В обеих машинах частота вращения ротора в два раза больше частоты вращения магнитного поля', correct: false },
                            { text: 'В асинхронной машине магнитное поле вообще не вращается', correct: false }
                        ]
                    },
                    {
                        q: 'Откуда берётся магнитный поток возбуждения в синхронной машине и в машине постоянного тока?',
                        options: [
                            { text: 'В синхронной машине обмотка возбуждения на роторе питается постоянным током (через контактные кольца и щётки) либо в малых машинах применяют постоянные магниты; в машине постоянного тока катушки возбуждения на главных полюсах статора питаются постоянным током', correct: true },
                            { text: 'В синхронной машине ротор питается только от сети переменного тока частотой 50 Гц через коллектор', correct: false },
                            { text: 'В машине постоянного тока обмотка возбуждения питается исключительно трёхфазным током', correct: false },
                            { text: 'Ни в синхронной машине, ни в машине постоянного тока магнитное поле не создаётся током или магнитами', correct: false }
                        ]
                    },
                    {
                        q: 'Почему именно трёхфазные синхронные и асинхронные машины получили наибольшее распространение среди машин переменного тока?',
                        options: [
                            { text: 'Трёхфазные системы обеспечивают равномерное вращающееся магнитное поле, высокую эффективность и экономичность генерации, передачи и преобразования энергии', correct: true },
                            { text: 'Потому что трёхфазные машины не имеют магнитопровода и не требуют обмоток', correct: false },
                            { text: 'Потому что трёхфазный ток позволяет обойтись без законов электромагнитной индукции и Ампера', correct: false },
                            { text: 'Однофазные машины полностью запрещены к применению в промышленности и быту', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 24,
                topic: '5_1–5_5 • Физические законы, энергетика и ключевые формулы параграфа',
                variants: [
                    {
                        q: 'Какие физические законы (помимо электромагнитной индукции и электромагнитных сил) указаны в материалах 5_1 как основа для получения соотношений в электрических машинах?',
                        options: [
                            { text: 'Законы Ома и Джоуля — Ленца (наряду с законами электромагнитной индукции и электромагнитных сил)', correct: true },
                            { text: 'Законы Ньютона и Гука без законов электромагнетизма', correct: false },
                            { text: 'Законы Бойля — Мариотта и Гей — Люссака', correct: false },
                            { text: 'Законы отражения и преломления света', correct: false }
                        ]
                    },
                    {
                        q: 'Почему первичную энергию (химическую, ядерную, солнечную, энергию ветра и рек) чаще всего предварительно преобразуют в механическую энергию перед получением электрической?',
                        options: [
                            { text: 'Непосредственное преобразование тепловой, химической или атомной энергии в электрическую используется ограниченно из-за больших капитальных затрат, поэтому сначала используют тепловые или гидравлические машины, а затем электрические генераторы', correct: true },
                            { text: 'Потому что электрическую энергию невозможно получить из механической с помощью генератора', correct: false },
                            { text: 'Потому что механическая энергия передаётся по проводам на большие расстояния дешевле электрической', correct: false },
                            { text: 'Прямое преобразование тепловой энергии в электрическую невозможен по законам физики', correct: false }
                        ]
                    },
                    {
                        q: 'Какой формулой связываются электромагнитная мощность Pэ, электромагнитный момент Mэ и угловая скорость Ω (или частота вращения n)?',
                        options: [
                            { text: 'Pэ = Mэ · Ω (откуда Mэ = Pэ / Ω, где Ω = (2·π·n) / 60 в рад/с)', correct: true },
                            { text: 'Pэ = Ω / Mэ (где Ω измеряется в Вб)', correct: false },
                            { text: 'Mэ = Pэ · Ω без деления на угловую скорость', correct: false },
                            { text: 'Pэ = Mэ² / Ω', correct: false }
                        ]
                    }
                ]
            }
        ]
    },
    {
        id: 'part1_par6',
        badge: 'Часть I • § 6 (материалы 6_1–6_6)',
        title: 'Электромагнитное поле, магнетики, магнитные цепи и ферромагнитные элементы',
        description: '24 теоретических вопроса по § 6 (6_1–6_6: ЭМП, электрическое и магнитное поля, классификация магнетиков, законы и расчёт неразветвлённых и разветвлённых магнитных цепей, цепи переменного тока с ферромагнетиками • по 3 варианта формулировки • 72 вопроса в банке).',
        available: true,
        questions: [
            {
                id: 1,
                topic: '6_1 • Электромагнитное поле, четыре вектора и относительность составляющих',
                variants: [
                    {
                        q: 'Какими четырьмя векторными величинами характеризуется электромагнитное поле (ЭМП) и в чём состоит относительность деления ЭМП на электрическую и магнитную составляющие?',
                        options: [
                            { text: 'Характеризуется векторами E (напряжённость электрического поля), D (электрическая индукция), H (напряжённость магнитного поля) и B (магнитная индукция); деление на составляющие относительно, зависит от условий наблюдения и возможно только при макроскопическом рассмотрении', correct: true },
                            { text: 'Характеризуется только скалярными величинами φ, U, I и R; деление на электрическое и магнитное поля абсолютно и не зависит от системы отсчёта', correct: false },
                            { text: 'Характеризуется векторами скорости v, силы F, потока Φ и момента M; при микроскопическом рассмотрении магнитное поле заряда вообще отсутствует', correct: false },
                            { text: 'Электрическое и магнитное поля не связаны друг с другом и никогда не существуют одновременно в пространстве', correct: false }
                        ]
                    },
                    {
                        q: 'Какими соотношениями связываются векторы D с E и B с H в среде и что наблюдает неподвижный наблюдатель рядом с движущимся зарядом по сравнению с наблюдателем, движущимся вместе с ним?',
                        options: [
                            { text: 'Соотношения: D = ε·ε₀·E и B = μ·μ₀·H; неподвижный наблюдатель обнаруживает и электрическое, и магнитное поле, а движущийся вместе с зарядом отмечает только воздействие на пробный заряд (магнитное поле относительно него отсутствует)', correct: true },
                            { text: 'Соотношения: D = E / (ε·ε₀) и B = H / (μ·μ₀); наблюдатель, движущийся вместе с зарядом, видит только магнитное поле без электрического', correct: false },
                            { text: 'Векторы D и E не зависят от диэлектрической проницаемости ε, а магнитное поле возникает только вокруг неподвижных зарядов', correct: false },
                            { text: 'Неподвижный наблюдатель рядом с движущимся зарядом не фиксирует ни электрического, ни магнитного воздействия', correct: false }
                        ]
                    },
                    {
                        q: 'В чём состоит различие силового воздействия электрического поля и магнитного поля на заряженную частицу и какому правилу условно подчиняется положительное направление магнитного поля?',
                        options: [
                            { text: 'Электрическое поле действует на заряженную частицу с силой, пропорциональной заряду и не зависящей от её скорости; магнитное поле действует только на движущуюся частицу с силой, пропорциональной заряду и скорости. Положительное направление магнитного поля — от южного полюса магнитной стрелки к северному', correct: true },
                            { text: 'Магнитное поле действует на неподвижный заряд сильнее, чем на движущийся, а положительное направление магнитного поля — от северного полюса стрелки к южному', correct: false },
                            { text: 'Электрическое поле действует только на частицы, движущиеся перпендикулярно силовым линиям со скоростью света', correct: false },
                            { text: 'Магнитное поле оказывает силовое воздействие только на нейтральные атомы без заряда и магнитного момента', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 2,
                topic: '6_1 • Заряд тела, закон Кулона, напряжённость, потенциал и среды',
                variants: [
                    {
                        q: 'По какой формуле определяется заряд тела через числа протонов nₚ и электронов nₑ, как записывается закон Кулона и каковы значения qₑ и ε₀?',
                        options: [
                            { text: 'Заряд: q = qₑ·(nₚ − nₑ), где qₑ = 1,67·10⁻¹⁹ Кл; закон Кулона: F = (1 / (4·π·ε₀·ε)) · (|q₁·q₂| / r²), где ε₀ = 8,85·10⁻¹² Ф/м', correct: true },
                            { text: 'Заряд: q = qₑ·(nₚ + nₑ); закон Кулона: F = 4·π·ε₀·ε · (|q₁·q₂| / r), где ε₀ = 4·π·10⁻⁷ Ф/м', correct: false },
                            { text: 'Заряд: q = (nₚ − nₑ) / qₑ; сила Кулона прямо пропорциональна квадрату расстояния r²', correct: false },
                            { text: 'Заряд незаряженного тела равен удвоенному числу электронов, а ε₀ зависит от диэлектрической проницаемости ε', correct: false }
                        ]
                    },
                    {
                        q: 'Каковы определения и формулы напряжённости электрического поля E и потенциала φ точки поля, а также свойства силовых линий и эквипотенциальных поверхностей?',
                        options: [
                            { text: 'Напряжённость: E = F / q [В/м] (направлена от «+» к «−»); потенциал: φ = A / q [В] (работа при переносе заряда q из точки в бесконечность, где φ = 0). Густота силовых линий пропорциональна E, все точки эквипотенциальной поверхности имеют одинаковый φ', correct: true },
                            { text: 'Потенциал: φ = q / A [В], а силовые линии электрического поля всегда замкнуты и направлены от «−» к «+»', correct: false },
                            { text: 'Напряжённость в неоднородном поле во всех точках одинакова, а потенциал точки тем меньше, чем ближе она к положительному заряду', correct: false },
                            { text: 'Эквипотенциальная поверхность — это поверхность, на которой напряжённость поля в каждой точке различна по модулю', correct: false }
                        ]
                    },
                    {
                        q: 'Какие вещества относятся к проводникам, диэлектрикам и полупроводникам согласно материалам 6_1 и чем характеризуется однородное электрическое поле?',
                        options: [
                            { text: 'Проводники — металлы, растворы солей/кислот/щелочей, живые организмы, влажные предметы; диэлектрики — воздух/газы, стекло, фарфор, резина, пластмассы, смолы/масла, сухие дерево/бумага/ткань; полупроводники — углерод, германий, кремний и др. В однородном поле E во всех точках одинакова', correct: true },
                            { text: 'Диэлектрики — металлы и растворы кислот, а полупроводники — фарфор, стекло и сухая резина', correct: false },
                            { text: 'В однородном электрическом поле напряжённость E возрастает пропорционально квадрату расстояния от источника', correct: false },
                            { text: 'Кремний и германий относятся к идеальным диэлектрикам без носителей заряда', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 3,
                topic: '6_1 • Магнитное поле, правило винта, силовые линии, силы Ампера и Лоренца',
                variants: [
                    {
                        q: 'Как формулируется правило винта (правоходового винта) для прямого проводника с током и для витка/катушки с током и каково главное отличие магнитных силовых линий от электрических?',
                        options: [
                            { text: 'Для прямого провода: при ввинчивании винта по току (или совмещении оси винта с проводом и вращении по магнитным линиям — поступательное движение даёт направление тока) вращение показывает магнитные линии. Для витка/катушки: при вращении винта по току вдоль оси поступательное движение указывает направление магнитного поля. Линии магнитной индукции всегда замкнуты (в отличие от обычно разомкнутых электрических)', correct: true },
                            { text: 'Магнитные силовые линии начинаются на северном полюсе и обрываются в пустоте, не проходя внутри магнита или катушки', correct: false },
                            { text: 'При изменении направления тока в катушке её магнитные полюса N и S не меняются', correct: false },
                            { text: 'Для прямого проводника магнитные силовые линии представляют собой прямые лучи, расходящиеся радиально от оси провода', correct: false }
                        ]
                    },
                    {
                        q: 'По каким формулам вычисляются магнитный поток Φ, сила Ампера F_A и сила Лоренца F_Л и какой формулой связывается индукция B в веществе с индукцией B₀ в вакууме?',
                        options: [
                            { text: 'Магнитный поток: Φ = B · S · cos α [Вб]; сила Ампера: F_A = B · l · sin α; сила Лоренца: F_Л = B · v · |q| · sin α; индукция в веществе: B = μ · B₀ (где для вакуума и в технических расчётах для воздуха μ = 1)', correct: true },
                            { text: 'Сила Ампера: F_A = B · l · cos α; магнитный поток: Φ = (B · sin α) / S; индукция в веществе: B = B₀ / μ', correct: false },
                            { text: 'Сила Лоренца: F_Л = B · v / (|q| · sin α), и она не зависит от угла α между скоростью v и индукцией B', correct: false },
                            { text: 'Магнитный поток — векторная величина, измеряемая в теслах [Тл], а индукция — скалярная в веберах [Вб]', correct: false }
                        ]
                    },
                    {
                        q: 'В чём заключаются электромеханическое и индукционное действия магнитного поля, чему равен закон Фарадея и когда магнитное поле появляется в макромире?',
                        options: [
                            { text: 'Электромеханическое действие — сила на проводник с током или ферромагнетик; индукционное — ЭДС индукции E = −(dΦ / dt) при изменении сцепленного с контуром магнитного потока. В макромире поле возникает при упорядоченном движении зарядов (при хаотическом движении элементарные поля взаимно компенсируются)', correct: true },
                            { text: 'По закону Фарадея ЭДС индукции равна E = +(dΦ / dt) и возникает только при неподвижном контуре в постоянном однородном поле', correct: false },
                            { text: 'При хаотическом движении заряженных частиц их магнитные поля складываются и дают сильное макроскопическое поле', correct: false },
                            { text: 'Электромеханическое действие магнитного поля проявляется только в вакууме и отсутствует в сердечниках', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 4,
                topic: '6_2 • Классификация магнетиков (диа-, пара- и ферромагнетики)',
                variants: [
                    {
                        q: 'На какие три группы делятся вещества по способности к намагничиванию (по знаку и величине магнитной проницаемости μ) и каковы характерные примеры каждой группы?',
                        options: [
                            { text: '1) Диамагнетики (μ < 1: вода, стекло, золото, медь и др.); 2) парамагнетики (μ > 1: воздух, эбонит, алюминий и др.); 3) ферромагнетики (μ ≫ 1: железо, никель, кобальт и др.)', correct: true },
                            { text: '1) Диамагнетики (μ ≫ 1: железо, медь); 2) парамагнетики (μ < 1: воздух, золото); 3) ферромагнетики (μ = 1: стекло, эбонит)', correct: false },
                            { text: '1) Диамагнетики (μ > 1000); 2) парамагнетики (μ < 0); 3) ферромагнетики (μ = 0)', correct: false },
                            { text: 'Вещества делятся только на два класса: проводники и диэлектрики, без разделения по магнитной проницаемости', correct: false }
                        ]
                    },
                    {
                        q: 'Как изменяется внешнее магнитное поле в диамагнетиках и парамагнетиках и каков порядок отличия их магнитной проницаемости μ от единицы?',
                        options: [
                            { text: 'У диамагнетиков (μ < 1) собственное поле направлено против внешнего и слегка ослабляет его; у парамагнетиков (μ > 1) — вдоль внешнего и слегка усиливает его. У обоих классов отклонение μ от 1 очень мало (~0,0001), а намагниченность исчезает при удалении из поля', correct: true },
                            { text: 'У диамагнетиков μ превышает 1000, а у парамагнетиков магнитная проницаемость строго равна нулю', correct: false },
                            { text: 'У парамагнетиков собственное поле направлено против внешнего и ослабляет его, а намагниченность сохраняется вечно после снятия поля', correct: false },
                            { text: 'У диамагнетиков остаточная намагниченность после выключения поля достигает нескольких тесла', correct: false }
                        ]
                    },
                    {
                        q: 'Какие вещества относятся к сильномагнитным и слабомагнитным и каковы особенности парамагнетиков с постоянным магнитным моментом p_m?',
                        options: [
                            { text: 'Сильномагнитные — ферромагнетики; слабомагнитные — диамагнетики и парамагнетики. У парамагнетиков с постоянным магнитным моментом p_m энергия минимальна при совпадении B и p_m, во внешнем поле моменты преимущественно ориентируются вдоль поля (угол между векторами остаётся неизменным), а восприимчивость зависит от температуры (второй тип парамагнетиков связи с температурой не обнаруживает)', correct: true },
                            { text: 'К сильномагнитным относятся диамагнетики и вода, а ферромагнетики являются слабомагнитными веществами', correct: false },
                            { text: 'Магнитная восприимчивость всех парамагнетиков строго отрицательна и не зависит от температуры', correct: false },
                            { text: 'Парамагнетики обладают самопроизвольной доменной намагниченностью при отсутствии внешнего поля', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 5,
                topic: '6_2 • Домены, точка Кюри, гистерезис и магнитно-мягкие / твёрдые материалы',
                variants: [
                    {
                        q: 'Что такое домены в ферромагнетике, почему суммарный магнитный момент в отсутствие внешнего поля равен нулю и что такое точка Кюри T_C?',
                        options: [
                            { text: 'Домены — области с одинаково ориентированными магнитными моментами атомов; в отсутствие поля они направлены хаотически, поэтому суммарный момент равен нулю. Точка Кюри T_C — критическая температура, выше которой ферромагнетик теряет ферромагнитные свойства и становится парамагнетиком', correct: true },
                            { text: 'Домены — немагнитные прослойки между витками обмотки; выше точки Кюри вещество становится сверхпроводником с нулевым сопротивлением', correct: false },
                            { text: 'В отсутствие внешнего поля все домены ферромагнетика всегда строго параллельны друг другу', correct: false },
                            { text: 'Точка Кюри — температура, при которой ферромагнетик превращается в идеальный диамагнетик с μ = 0', correct: false }
                        ]
                    },
                    {
                        q: 'Что такое магнитный гистерезис, в чём различие между магнитно-мягкими и магнитно-жёсткими ферромагнетиками и где они применяются?',
                        options: [
                            { text: 'Гистерезис — зависимость состояния системы (намагниченности/момента) от предыстории изменения поля. Магнитно-мягкие имеют высокую проницаемость, легко намагничиваются/размагничиваются (применяются в трансформаторах и переменных полях); магнитно-жёсткие имеют меньшую проницаемость, намагничиваются труднее и применяются для постоянных магнитов', correct: true },
                            { text: 'Магнитно-жёсткие материалы применяют в трансформаторах из-за минимальных потерь на перемагничивание, а магнитно-мягкие — для постоянных магнитов', correct: false },
                            { text: 'Гистерезис означает полное отсутствие зависимости намагниченности от направления изменения магнитного поля', correct: false },
                            { text: 'Постоянные магниты изготавливают исключительно из диамагнетиков с μ < 1', correct: false }
                        ]
                    },
                    {
                        q: 'Какие химические элементы указаны в 6_2 как обладающие ферромагнитными свойствами и что обозначают параметры T_C и J_s0 в таблицах?',
                        options: [
                            { text: 'Переходные 3d-металлы Fe (T_C = 1043 К, J_s0 = 1735,2 Гс), Co (1403 К, 1445 Гс), Ni (631 К, 508,8 Гс) и редкоземельные металлы Gd (289 К, 1980 Гс), Tb (223 К, 2713 Гс), Dy (87 К, 1991,8 Гс), Ho (20 К, 3054,6 Гс), Er (19,6 К, 1872,6 Гс). T_C — точка Кюри, J_s0 — спонтанная намагниченность единицы объёма при 0 К', correct: true },
                            { text: 'К ферромагнетикам в таблицах 6_2 отнесены медь Cu, алюминий Al, золото Au и серебро Ag', correct: false },
                            { text: 'Параметр J_s0 обозначает удельное электрическое сопротивление металла при комнатной температуре', correct: false },
                            { text: 'Точка Кюри для железа Fe в таблице 6_2 равна 20 К, а для эрбия Er — 1403 К', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 6,
                topic: '6_3 • Понятие магнитной цепи, однородность, разветвлённость и нелинейность',
                variants: [
                    {
                        q: 'Что называется магнитной цепью, какими источниками создаётся магнитное поле и почему магнитные цепи в большинстве случаев нелинейны?',
                        options: [
                            { text: 'Магнитная цепь — совокупность ферромагнитных и неферромагнитных частей/устройств для создания магнитных полей нужных конфигурации и интенсивности (сосредоточения потока); поле создаётся постоянным магнитом или катушкой с током на ферромагнитном сердечнике. Цепи нелинейны из-за непостоянства магнитной проницаемости μ ферромагнетиков (зависимости от B)', correct: true },
                            { text: 'Магнитная цепь — электрический контур из медных проводов без ферромагнитных материалов; она всегда строго линейна при любых токах', correct: false },
                            { text: 'Магнитное поле в магнитной цепи может создаваться только постоянными магнитами, а катушки с током не используются', correct: false },
                            { text: 'Нелинейность магнитной цепи связана только с изменением длины медного провода при нагреве', correct: false }
                        ]
                    },
                    {
                        q: 'Какие виды магнитных цепей различают по однородности материалов и по разветвлённости магнитного потока?',
                        options: [
                            { text: 'Однородная — из одного ферромагнитного материала; неоднородная — с участками из разных магнитных материалов. Неразветвлённая — поток Φ во всех сечениях одинаков; разветвлённая — потоки на различных участках неодинаковы (складываются или вычитаются)', correct: true },
                            { text: 'Однородная магнитная цепь обязательно имеет несколько параллельных ветвей с разными потоками', correct: false },
                            { text: 'В разветвлённой магнитной цепи магнитный поток во всех ветвях строго одинаков по величине и направлению', correct: false },
                            { text: 'Неоднородной называют цепь, состоящую исключительно из одного сплошного тороида без зазоров и стыков', correct: false }
                        ]
                    },
                    {
                        q: 'Как определяется магнитная индукция 1 Тл и магнитный поток 1 Вб согласно определениям из материалов 6_3?',
                        options: [
                            { text: '1 Тл — индукция равномерного поля, действующего на плоский контур площадью S = 1 м² с током I = 1 А (линии поля лежат в плоскости контура) с моментом 1 Н·м. 1 Вб — поток сквозь плоскую поверхность площадью 1 м² в равномерном поле 1 Тл, расположенную перпендикулярно силовым линиям', correct: true },
                            { text: '1 Тл — поток через поверхность 1 м² при индукции 1 Вб; 1 Вб — сила, действующая на проводник длиной 1 м с током 1 А', correct: false },
                            { text: '1 Тл определяется при расположении плоского контура 1 м² строго перпендикулярно силовым линиям поля с моментом 0 Н·м', correct: false },
                            { text: 'Элементарный магнитный поток равен dΦ = B · sin α · dS, где α — угол между B и плоскостью площадки', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 7,
                topic: '6_3 • Закон полного тока, МДС, магнитное напряжение и закон Ома магнитной цепи',
                variants: [
                    {
                        q: 'Как формулируется и записывается закон полного тока, что такое МДС (НС) F и магнитное напряжение U_M участка?',
                        options: [
                            { text: 'Циркуляция вектора H по замкнутому контуру длиной l равна алгебраической сумме охватываемых токов: ∮_l H̄ · dl̄ = ∑ I_k (для катушки с w витками и током I на участке l_cp: H·l_cp = I·w = F — МДС в А или А·вит). Произведение H·l = U_M [А] — магнитное напряжение участка', correct: true },
                            { text: 'Циркуляция вектора B по замкнутому контуру всегда равна нулю независимо от охватываемых токов, а МДС измеряется в веберах', correct: false },
                            { text: 'Знак тока в законе полного тока определяется по правилу левой руки, а магнитное напряжение U_M измеряется в омах [Ом]', correct: false },
                            { text: 'МДС равна отношению числа витков w к току I (F = w / I)', correct: false }
                        ]
                    },
                    {
                        q: 'Как записывается закон Ома для магнитной цепи, чему равно магнитное сопротивление r_M [1/Гн] и магнитная проводимость Λ_M, и чему равна H в воздушном зазоре?',
                        options: [
                            { text: 'Закон Ома: Φ = F / ∑ r_Mk = F / r_M; магнитное сопротивление: r_M = l_cp / (μ_a · S) [1/Гн]; магнитная проводимость: Λ_M = 1 / r_M. В воздушном зазоре (μ_a = μ₀ = 4·π·10⁻⁷ Гн/м): H = B / μ₀ ≈ 0,8·10⁶ · B', correct: true },
                            { text: 'Закон Ома: Φ = r_M / F; магнитное сопротивление: r_M = (μ_a · S) / l_cp, измеряется в омах [Ом]', correct: false },
                            { text: 'Магнитная проводимость равна Λ_M = r_M², а напряжённость в воздушном зазоре равна H = μ₀ · B', correct: false },
                            { text: 'В воздушном зазоре магнитная проницаемость равна бесконечности, поэтому H = 0 при любом B', correct: false }
                        ]
                    },
                    {
                        q: 'Что следует из непрерывности и замкнутости линий магнитной индукции (Φ = ∮ B̄ · dS̄ = 0) и в чём отличие реальной физики магнитной цепи от электрической аналогии?',
                        options: [
                            { text: 'Поток сквозь замкнутую поверхность равен нулю: в неразветвлённой цепи поток одинаков во всех сечениях, а в разветвлённой входящий в узел поток равен сумме выходящих (аналогия с 1-м законом Кирхгофа). При этом прохождение тока в электрической цепи и появление магнитного потока физически принципиально различны', correct: true },
                            { text: 'Поток сквозь замкнутую поверхность равен полному току I, а магнитный поток — это движение электрических зарядов по стали', correct: false },
                            { text: 'В разветвлённой магнитной цепи сумма потоков, входящих в узел, всегда равна удвоенному потоку выходящей ветви', correct: false },
                            { text: 'Магнитный поток в стали подчиняется законам Кирхгофа, потому что является током электронов проводимости', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 8,
                topic: '6_3 • Петля гистерезиса, коэрцитивная сила H_c, кривые намагничивания',
                variants: [
                    {
                        q: 'Что такое петля гистерезиса, остаточная индукция B_r и коэрцитивная сила H_c, и чему равна ширина статической петли гистерезиса?',
                        options: [
                            { text: 'Петля гистерезиса — двузначная зависимость B = f(H) при перемагничивании (при росте H индукция идёт по нижней ветви, при убывании — по верхней). B_r — остаточная индукция при H = 0; H_c — коэрцитивная сила (величина для размагничивания). Ширина статической петли равна 2·H_c', correct: true },
                            { text: 'Остаточная индукция B_r возникает при максимальном токе H_max, а коэрцитивная сила равна нулю для всех материалов', correct: false },
                            { text: 'При убывании H индукция B идёт по нижней ветви петли, а ширина статической петли равна H_c / 2', correct: false },
                            { text: 'Петля гистерезиса является однозначной функцией B(H), не зависящей от направления изменения H', correct: false }
                        ]
                    },
                    {
                        q: 'Какими значениями коэрцитивной силы H_c условно разделяют магнитно-твёрдые и магнитно-мягкие ферромагнетики в материалах 6_3?',
                        options: [
                            { text: 'Магнитно-твёрдые имеют широкую петлю (H_c > 4000 А/м, для постоянных магнитов); магнитно-мягкие имеют узкую петлю (H_c < 4000 А/м, для переменных полей и регулирования B изменением H). Деление условно', correct: true },
                            { text: 'Магнитно-мягкие имеют H_c > 4000 А/м, а магнитно-твёрдые — H_c < 4000 А/м', correct: false },
                            { text: 'Любой материал с H_c > 0 является магнитно-мягким и не может использоваться для постоянных магнитов', correct: false },
                            { text: 'Коэрцитивная сила магнитно-твёрдых материалов всегда меньше 10 А/м', correct: false }
                        ]
                    },
                    {
                        q: 'Что называется основной кривой намагничивания и кривой первоначального намагничивания и как они соотносятся друг с другом?',
                        options: [
                            { text: 'Основная кривая намагничивания соединяет вершины семейства статических петель гистерезиса при возрастающих H_макс; кривая первоначального намагничивания снимается при плавном увеличении поля от нуля у предварительно размагниченного образца и обычно лежит несколько выше основной кривой', correct: true },
                            { text: 'Кривая первоначального намагничивания всегда лежит значительно ниже основной кривой и строится только при H < 0', correct: false },
                            { text: 'Основная кривая намагничивания — это зависимость сопротивления R от температуры', correct: false },
                            { text: 'Обе кривые совпадают только при значении магнитной индукции B = 0 во всём диапазоне H', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 9,
                topic: '6_4 • Прямая и обратная задачи расчёта неразветвлённой магнитной цепи',
                variants: [
                    {
                        q: 'В чём состоит прямая задача и в чём — обратная задача расчёта магнитной цепи (на примере электромагнита с катушкой и сердечником)?',
                        options: [
                            { text: 'Прямая задача: по заданному магнитному потоку Φ или индукции B определить МДС F или ток I катушки (по причине определяют следствие — находят электрические параметры по магнитным). Обратная задача: по заданной МДС F или току I определить Φ или B (по следствию определяют причину — магнитные параметры по электрическим)', correct: true },
                            { text: 'Прямая задача — определение тока I по заданному току I, а обратная — расчёт сопротивления медного провода по его длине', correct: false },
                            { text: 'В обратной задаче нелинейность стали не влияет на расчёт, поэтому она всегда решается одной формулой без подбора или характеристик', correct: false },
                            { text: 'Прямая задача решается только для разветвлённых цепей, а обратная — только для тороида без обмотки', correct: false }
                        ]
                    },
                    {
                        q: 'Как записывается второй закон Кирхгофа (уравнение магнитных напряжений) для неразветвлённой магнитной цепи и почему в ней при разных сечениях S_k различаются индукции B_k?',
                        options: [
                            { text: 'Второй закон Кирхгофа: F = ∑ U_Mk = ∑ H_k · l_k (например, F = U_Mab + U_Mbc + U_Mcd + U_Mde + U_Mef + U_Mfa). Так как поток Φ во всей неразветвлённой цепи одинаков, при разных сечениях индукция на k-м участке равна B_k = Φ / S_k', correct: true },
                            { text: 'При одинаковом потоке Φ магнитная индукция B_k во всех участках с разными сечениями S_k строго одинакова', correct: false },
                            { text: 'Сумма магнитных напряжений по замкнутому контуру в неразветвлённой цепи всегда равна нулю даже при наличии катушки с током', correct: false },
                            { text: 'Второй закон Кирхгофа связывает активную мощность P с напряжением сети U', correct: false }
                        ]
                    },
                    {
                        q: 'Какое первое приближённое значение потока Φ′ удобно выбрать при обратной задаче с воздушным зазором l_δ и сечением S_δ и почему Φ′ больше действительного потока?',
                        options: [
                            { text: 'Первое приближение: Φ′ = F / R_Mδ = (F · μ_a · S_δ) / l_δ ≈ (F · S_δ) / (0,8·10⁶ · l_δ); оно заведомо больше действительного потока, так как учитывает только сопротивление зазора и не учитывает магнитное сопротивление стали', correct: true },
                            { text: 'Первое приближение Φ′ всегда меньше действительного потока, так как пренебрегает воздушным зазором', correct: false },
                            { text: 'При обратной задаче поток Φ всегда берут равным бесконечности, а затем делят на число витков w', correct: false },
                            { text: 'Формула Φ′ применима только при отсутствии воздушного зазора (l_δ = 0)', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 10,
                topic: '6_4 • Методика расчёта по примерам и задачам 1–2 (индуктивность, насыщение, вебер-амперные характеристики)',
                variants: [
                    {
                        q: 'По какой формуле определяется индуктивность L катушки с w витками при токе I и потоке Φ в расчёте прямой задачи (задача 1 из 6_4) и как определяется рабочий поток в обратной задаче (задача 2)?',
                        options: [
                            { text: 'Индуктивность: L = Ψ / I = (w · Φ) / I (в задаче 1: Φ = 2,614·10⁻³ Вб, F = 2679,3 А, I = 2,68 А, L = 0,975 Гн = 975 мГн). В задаче 2 (обратной) строят вебер-амперные характеристики Φ(U_M) и результирующую Φ(F), по которой при F = 4000 А находят Φ = 2,9·10⁻³ Вб и B_δ = 0,66 Тл', correct: true },
                            { text: 'Индуктивность катушки равна L = I / (w · Φ), а в задаче 2 при F = 4000 А поток Φ равен нулю', correct: false },
                            { text: 'Вебер-амперная характеристика в воздушном зазоре нелинейна, а в стали — строго линейна', correct: false },
                            { text: 'Максимальный поток в пределах технического насыщения сердечника определяется по участку с наибольшим сечением', correct: false }
                        ]
                    },
                    {
                        q: 'Как вычисляется максимальный поток Φ_max в пределах технического насыщения сердечника (задача 2) и как строится характеристика Φ(F) для решения обратной задачи?',
                        options: [
                            { text: 'Φ_max = B_max · S_min (где B_max — максимальная индукция по кривой намагничивания, S_min — наименьшее сечение стального участка; в задаче 2: 2,2 · 1,584·10⁻³ = 3,48·10⁻³ Вб). Задаются значениями Φ в диапазоне от 0 до Φ_max, находят U_M участков и F = ∑ U_Mk, строят Φ(F) и по заданному F считывают Φ', correct: true },
                            { text: 'Φ_max вычисляется как произведение B_max на площадь воздушного зазора, а характеристика Φ(F) строится без учёта кривой B(H)', correct: false },
                            { text: 'Для решения обратной задачи достаточно вычислить только одно значение F для одного потока', correct: false },
                            { text: 'В обратной задаче магнитное напряжение воздушного зазора равно U_Mδ = Φ / (365369,5)', correct: false }
                        ]
                    },
                    {
                        q: 'Как выделяются однородные участки при расчёте магнитной цепи и почему напряжённость H в стали находят по кривой B(H), а в воздушном зазоре — аналитически?',
                        options: [
                            { text: 'Участки выделяют так, чтобы в пределах каждого были неизменными площадь сечения S и среда (сталь или воздух), а длина l_k берётся по средней силовой линии. Сталь нелинейна, поэтому H_k находят по кривой B(H); воздух — линейная среда с μ₀ = 4·π·10⁻⁷ Гн/м, поэтому H_δ = B_δ / μ₀', correct: true },
                            { text: 'Среднюю линию проводят по внешнему контуру сердечника, а напряжённость в стали вычисляют по формуле H = B · μ₀', correct: false },
                            { text: 'Воздушный зазор имеет нелинейную кривую B(H), поэтому его напряжённость определяют только по кривой 1', correct: false },
                            { text: 'При разбиении магнитной цепи на участки не учитывается изменение площади поперечного сечения S_k', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 11,
                topic: '6_5 • Разветвлённые магнитные цепи, узлы, ветви и законы Кирхгофа',
                variants: [
                    {
                        q: 'Что такое узел разветвлённой магнитной цепи, какие величины аналогичны ЭДС и напряжению электрической цепи и как формулируется первый закон Кирхгофа?',
                        options: [
                            { text: 'Узел — точка, в которой сходятся три или более средних линий магнитной индукции. МДС аналогична ЭДС, а разность скалярных магнитных потенциалов (магнитное напряжение) — напряжению. Первый закон Кирхгофа: алгебраическая сумма потоков в узле равна нулю (∑ Φ_k = 0)', correct: true },
                            { text: 'Узел — место соединения двух проводов катушки; первый закон Кирхгофа утверждает, что сумма МДС в контуре равна нулю', correct: false },
                            { text: 'В разветвлённой магнитной цепи узлы отсутствуют, а магнитные потоки в ветвях не могут вычитаться', correct: false },
                            { text: 'Разности скалярных магнитных потенциалов соответствует сопротивление R, а МДС — ток I', correct: false }
                        ]
                    },
                    {
                        q: 'Как формулируется второй закон Кирхгофа для разветвлённой магнитной цепи и почему расчёт таких цепей обычно ведётся с помощью магнитных характеристик?',
                        options: [
                            { text: 'В любом замкнутом контуре алгебраическая сумма МДС равна алгебраической сумме произведений потоков на соответствующие магнитные сопротивления контура (при выбранном положительном направлении обхода). Расчёт ведут с магнитными характеристиками из-за нелинейности ферромагнетиков', correct: true },
                            { text: 'Сумма МДС в контуре равна произведению тока на активное сопротивление обмотки, а нелинейность стали в расчётах не учитывается', correct: false },
                            { text: 'Второй закон Кирхгофа применим только к цепям без катушек с током', correct: false },
                            { text: 'В разветвлённых магнитных цепях магнитные сопротивления ветвей всегда постоянны и не зависят от потока', correct: false }
                        ]
                    },
                    {
                        q: 'Как графически определяются магнитные потоки в разветвлённой трёхстержневой магнитной цепи с двумя узлами (рис. а, б, в из 6_5)?',
                        options: [
                            { text: 'Строят характеристики ветвей Φ₁(V_Mаб), Φ₂(V_Mаб), Φ₃(V_Mаб) с учётом заданных МДС (смещение влево при совпадении направлений), суммируют ординаты для построения (Φ₁ + Φ₂ + Φ₃)(V_Mаб); пересечение с осью абсцисс даёт решение (∑ Φ_k = 0), а ординаты кривых в этой точке — искомые потоки', correct: true },
                            { text: 'Пересечение кривых с осью ординат даёт сопротивление катушек, а сумма потоков всегда равна максимальному потоку первого стержня', correct: false },
                            { text: 'Для трёхстержневой цепи с двумя узлами графическое решение невозможно без измерения токов вольтметром', correct: false },
                            { text: 'Характеристики ветвей смещают вправо от начала координат при любом направлении МДС', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 12,
                topic: '6_6 • Допущения закона Ома, основной поток и поток рассеяния, формальная аналогия',
                variants: [
                    {
                        q: 'Чем отличается основной магнитный поток Φ от магнитного потока рассеяния Φ_S и какие два допущения делают при выводе закона Ома магнитной цепи?',
                        options: [
                            { text: 'Основной поток Φ замыкается по сердечнику, а поток рассеяния Φ_S — частично по сердечнику и частично по окружающей среде. Допущения: 1) Φ ≫ Φ_S; 2) материал сердечника однороден, поле однородно и перпендикулярно сечению', correct: true },
                            { text: 'Поток рассеяния Φ_S всегда больше основного потока Φ, а сердечник предполагается неоднородным с переменным сечением в каждой точке', correct: false },
                            { text: 'Основной поток проходит только по воздуху вокруг катушки, а поток рассеяния — внутри стального сердечника', correct: false },
                            { text: 'При выводе закона Ома магнитной цепи предполагают отсутствие катушки с током', correct: false }
                        ]
                    },
                    {
                        q: 'Как определяется направление МДС F = w·I по правилу правой руки и какие условия задают при разбиении магнитной цепи на расчётные участки?',
                        options: [
                            { text: 'Если обхватить обмотку правой рукой так, чтобы четыре пальца показывали направление тока I в витках, большой палец укажет направление F. Участки выбирают так, чтобы в пределах каждого S = const и μ_a = const, а длина берётся по средней силовой линии', correct: true },
                            { text: 'Большой палец правой руки показывает ток I, а четыре пальца — сечение сердечника S', correct: false },
                            { text: 'Участки магнитной цепи разбивают произвольно без учёта постоянства сечения S и проницаемости μ_a', correct: false },
                            { text: 'Направление МДС F не зависит от направления тока I в витках катушки', correct: false }
                        ]
                    },
                    {
                        q: 'В чём состоит формальность аналогии между электрическим и магнитным полями (на примерах затрат энергии, замкнутости цепи и МДС)?',
                        options: [
                            { text: 'Для поддержания тока нужна непрерывная затрата энергии, а поле постоянного магнита существует без затрат энергии; ЭДС вызывает ток только в замкнутой цепи, а МДС порождает магнитный поток в любом случае (при этом аналогичны F ↔ E, Φ ↔ I, R_M ↔ R, U_M ↔ U)', correct: true },
                            { text: 'Аналогия абсолютна и тождественна: магнитный поток — это реальный электрический ток, требующий постоянного источника энергии', correct: false },
                            { text: 'В магнитной цепи аналогом тока является магнитное сопротивление R_M, а аналогом напряжения — поток Φ', correct: false },
                            { text: 'МДС не создаёт магнитного потока, если сердечник разомкнут или имеет воздушный зазор', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 13,
                topic: '6_6 • Цепи переменного тока с ферромагнитными элементами и формула трансформаторной ЭДС',
                variants: [
                    {
                        q: 'Почему при расчёте цепей переменного тока с ферромагнитным сердечником нельзя принимать индуктивность L₀ постоянной и как выводят формулу трансформаторной ЭДС?',
                        options: [
                            { text: 'Величина L₀ зависит от тока (нелинейность), поэтому используют связь с потоком. Для Φ(t) = Φ_m·sin(ωt): e = −w·(dΦ/dt) = −w·Φ_m·ω·cos(ωt) = −w·Φ_m·ω·sin(ωt + π/2), E_m = 2·π·f·w·Φ_m, действующее значение E = E_m / √2 ≈ 4,44·f·w·Φ_m', correct: true },
                            { text: 'Индуктивность катушки со стальным сердечником постоянна и не зависит от тока, а действующее значение ЭДС равно E = 2,22·f·w·Φ_m', correct: false },
                            { text: 'При синусоидальном магнитном потоке ЭДС опережает создавший её поток на 90° (π/2)', correct: false },
                            { text: 'Формула трансформаторной ЭДС имеет вид E = 4,44 · (w / (f · Φ_m))', correct: false }
                        ]
                    },
                    {
                        q: 'На какой угол по фазе ЭДС отстаёт от создавшего её синусоидального магнитного потока и как определяют сдвиг фаз φ между эквивалентными синусоидами несинусоидальных U и i?',
                        options: [
                            { text: 'ЭДС отстаёт от создавшего её синусоидального магнитного потока на 90° (π/2). Сдвиг фаз φ между эквивалентными синусоидами напряжения и тока определяется как φ = arccos(P / (U·I)), а амплитуда эквивалентной синусоиды равна действующему значению, умноженному на √2', correct: true },
                            { text: 'ЭДС отстаёт от потока на 45° (π/4), а сдвиг фаз равен φ = arcsin(P / (U·I))', correct: false },
                            { text: 'Амплитуда эквивалентной синусоиды равна действующему значению, делённому на √2, а φ = arccos(U·I / P)', correct: false },
                            { text: 'В цепях со сталью эквивалентные синусоиды не применяются ни при каких условиях', correct: false }
                        ]
                    },
                    {
                        q: 'Каковы две главные трудности исследования цепей переменного тока с ферромагнитными элементами и какие допущения вводят для упрощения расчётов?',
                        options: [
                            { text: 'Токи в обмотках и магнитные потоки в сердечниках взаимосвязаны в обе стороны (поток зависит от токов, а токи — от характера изменения потока). Для упрощения допускают линейность B(H) с учётом потерь в стали или пренебрегают потерями в стали при нелинейной B(H)', correct: true },
                            { text: 'Токи в обмотках и потоки в сердечниках полностью независимы друг от друга при любых режимах', correct: false },
                            { text: 'Упрощения всегда позволяют получить абсолютно точный результат без каких-либо погрешностей', correct: false },
                            { text: 'В цепях переменного тока со сталью нельзя использовать ни векторные диаграммы, ни методы расчёта линейных цепей', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 14,
                topic: '6_6 • Потери в стали, гистерезис, вихревые токи и оптимальная толщина пластин',
                variants: [
                    {
                        q: 'Из каких составляющих складываются активная мощность катушки P и потери в стали P_ст, и по каким формулам вычисляются потери на гистерезис P_г и от вихревых токов P_вт?',
                        options: [
                            { text: 'P = P_м + P_ст; P_ст = P_г + P_вт. Потери на гистерезис: P_г = σ_г · f · B_m^n · G (где n = 1,6 при B_m < 1 Тл и n = 2 при B_m > 1 Тл, G — вес сердечника); потери от вихревых токов: P_вт = σ_в · f² · B_m² · G, где σ_в = (π² / (6·ρ)) · a²', correct: true },
                            { text: 'P_ст = P_г − P_вт; потери от вихревых токов пропорциональны первой степени частоты f и толщине листа a', correct: false },
                            { text: 'Показатель степени n в формуле потерь на гистерезис всегда равен 2 при B_m < 1 Тл и 1,6 при B_m > 1 Тл', correct: false },
                            { text: 'Потери в стали P_ст не зависят от амплитуды магнитной индукции B_m и частоты f', correct: false }
                        ]
                    },
                    {
                        q: 'Почему сердечники изготавливают из тонких изолированных пластин, почему их нельзя делать чрезмерно тонкими и каковы оптимальные толщины пластин для 50 Гц и 400 Гц?',
                        options: [
                            { text: 'Тонкие изолированные пластины уменьшают вихревые токи (P_вт ~ a²); чрезмерно тонкие листы невыгодны, так как растут удельные потери на гистерезис. Оптимальная толщина: при f = 50 Гц — (0,35–0,5) мм, при f = 400 Гц — (0,1–0,35) мм', correct: true },
                            { text: 'Сплошной нешихтованный сердечник лучше на высоких частотах, а оптимальная толщина при 50 Гц составляет 5–10 мм', correct: false },
                            { text: 'При уменьшении толщины пластин потери на гистерезис падают до нуля, а вихревые токи возрастают', correct: false },
                            { text: 'При f = 400 Гц применяют пластины толщиной (2–5) мм, а при f = 50 Гц — (0,01–0,05) мм', correct: false }
                        ]
                    },
                    {
                        q: 'Как направлено магнитное поле вихревых токов, как они сдвинуты по фазе относительно гармонического потока и какие сердечники применяют на высоких частотах (тысячи Гц и выше)?',
                        options: [
                            { text: 'Вихревые токи создают поток, направленный против основного потока, и при гармоническом потоке отстают от него на четверть периода (составляющая тока обмотки, компенсирующая их МДС, опережает поток на четверть периода). На высоких частотах из-за поверхностного эффекта и роста потерь применяют ферриты с высоким удельным сопротивлением', correct: true },
                            { text: 'Вихревые токи усиливают основной поток и опережают магнитный поток на четверть периода; на высоких частотах применяют толстые стальные листы', correct: false },
                            { text: 'Поверхностный эффект приводит к тому, что индукция на высоких частотах максимальна строго в центре сечения и равна нулю на периферии', correct: false },
                            { text: 'Ферриты применяют только на частотах ниже 10 Гц из-за их низкой магнитной проницаемости', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 15,
                topic: '6_6 • Ток катушки со сталью (без гистерезиса и с гистерезисом), гармоники и динамические кривые',
                variants: [
                    {
                        q: 'Каковы свойства кривой тока i(t) при синусоидальном потоке, если пренебречь потерями на гистерезис (P_г = 0), и какие гармоники преобладают в разложении Фурье?',
                        options: [
                            { text: 'При P_г = 0 и синусоидальном потоке ток несинусоидален, симметричен относительно оси через максимум, при Φ = 0 ток i = 0, при Φ = Φ_m ток i = I_max; в ряду Фурье ярко выражены нечётные гармоники: i = i₁ + i₃ + i₅ + …', correct: true },
                            { text: 'При синусоидальном потоке и P_г = 0 ток всегда строго синусоидален и содержит только чётные гармоники i₂, i₄, i₆', correct: false },
                            { text: 'Когда магнитный поток Φ = 0, ток при P_г = 0 всегда равен своему максимальному значению I_max', correct: false },
                            { text: 'Кривая тока при P_г = 0 несимметрична и смещена относительно оси времени на 180°', correct: false }
                        ]
                    },
                    {
                        q: 'Что изменяется в кривой тока i(t) при учёте потерь на гистерезис (P_г ≠ 0) по сравнению со случаем P_г = 0?',
                        options: [
                            { text: 'Кривая тока резко несинусоидальна и несимметрична относительно прямой через максимум; при Φ = 0 ток i ≠ 0 и при i = 0 поток Φ ≠ 0 (ток опережает магнитный поток на угол магнитных потерь δ); при Φ = Φ_m ток i = I_max; в спектре выражены нечётные гармоники', correct: true },
                            { text: 'При P_г ≠ 0 ток совпадает по фазе с магнитным потоком (δ = 0) и становится строго синусоидальным', correct: false },
                            { text: 'При Φ = 0 ток i всегда строго равен нулю даже при наличии гистерезиса и вихревых токов', correct: false },
                            { text: 'Ток отстаёт от магнитного потока на угол δ, а чётные гармоники становятся преобладающими', correct: false }
                        ]
                    },
                    {
                        q: 'Что такое динамическая кривая намагничивания и динамическая петля гистерезиса и как меняется динамическая кривая с ростом частоты?',
                        options: [
                            { text: 'Динамическая кривая намагничивания — зависимость амплитуд B_m от H_m при заданной частоте для синусоидальных величин; с ростом частоты она располагается ниже и становится более пологой. Динамическая петля гистерезиса отображает неоднозначность и расширяется с ростом частоты из-за динамических потерь (вихревых токов)', correct: true },
                            { text: 'С увеличением частоты динамическая кривая намагничивания поднимается выше и становится круче, а петля гистерезиса сужается до нуля', correct: false },
                            { text: 'Динамическая кривая намагничивания полностью учитывает гистерезис и вихревые токи без каких-либо приближений', correct: false },
                            { text: 'Динамическая петля гистерезиса не зависит от частоты магнитного поля', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 16,
                topic: '6_6 • Анизотропия, влияние механических напряжений, схема замещения и расчёт параметров',
                variants: [
                    {
                        q: 'Что такое магнитная анизотропия листовых ферромагнетиков, как её учитывают при конструировании сердечников и как влияют механические напряжения?',
                        options: [
                            { text: 'Магнитная анизотропия — зависимость магнитной проницаемости от направления поля; сердечники конструируют так, чтобы поле шло вдоль направлений наибольшей проницаемости (расчёт ведут как для изотропных). Механические напряжения могут ухудшать свойства, поэтому чувствительные сердечники помещают в диэлектрические кожухи', correct: true },
                            { text: 'Магнитная анизотропия означает независимость магнитных свойств от направления поля; механические напряжения никогда не меняют проницаемость ни у одного материала', correct: false },
                            { text: 'Сердечники с магнитной анизотропией конструируют так, чтобы поток шёл перпендикулярно направлению наилучшей проницаемости', correct: false },
                            { text: 'Влияние механических напряжений на ферромагнетики полностью отсутствует во всех устройствах', correct: false }
                        ]
                    },
                    {
                        q: 'Как записываются комплексная проводимость Y₀, сопротивление Z₀, составляющие тока обмотки и уравнение напряжений катушки с потоком рассеяния X_S?',
                        options: [
                            { text: 'Y₀ = İ / U̇_Φ = y₀·sin δ − j·y₀·cos δ = g₀ − j·b₀; Z₀ = 1 / Y₀ = R₀ + j·X₀. Ток: İ = I_Φ + j·I_п (или İ = İ_c + İ_μ, где I_c = P_ст / U₀, I_μ = Q_ст / U₀). Напряжение: U̇ = −Ė + (R + j·X_S)·İ (или U̇ + Ė = (R + j·X_S)·İ)', correct: true },
                            { text: 'Y₀ = g₀ + j·b₀, где g₀ — проводимость ветви намагничивания, а b₀ — проводимость ветви потерь в стали', correct: false },
                            { text: 'Сопротивление рассеяния X_S учитывает основной поток Φ, а напряжение равно U̇ = Ė − (R − j·X_S)·İ', correct: false },
                            { text: 'Активная мощность катушки равна P = R·I² − U_Φ·I_п', correct: false }
                        ]
                    },
                    {
                        q: 'По каким формулам вычисляются удельные потери, мощности P_ст и Q_ст и проводимости G₀ и B₀ по кривым удельных потерь (пример из 6_6)?',
                        options: [
                            { text: 'Удельные потери: P_ст.уд = P_ст / G, Q_ст.уд = Q_ст / G (или p_ст = P_ст / (γ_ст · l_cp · S_ст)). При U₀ ≈ U и X_S = 0: B_m ≈ U / (4,44·f·w·S), P_ст = P_ст.уд·G, Q_ст = Q_ст.уд·G, G₀ = P_ст / U₀², B₀ = Q_ст / U₀² (с возможным уточнением итерацией по U̇ = R·(I_c − j·I_μ) + U₀)', correct: true },
                            { text: 'Проводимости определяются по формулам G₀ = U₀² / P_ст и B₀ = U₀² / Q_ст, а B_m ≈ 4,44·f·w·S / U', correct: false },
                            { text: 'Реактивная мощность сердечника равна Q_ст = P_ст.уд / G, а активная мощность равна P_ст = U₀² / G₀', correct: false },
                            { text: 'При расчёте по кривым удельных потерь вес сердечника G и число витков w не используются', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 17,
                topic: '6_6 • Кусочно-линейная аппроксимация катушки с прямоугольной характеристикой',
                variants: [
                    {
                        q: 'В каких случаях применяют метод кусочно-линейной аппроксимации и как записывается общее уравнение электрического состояния катушки с сердечником при u(t) = U_m·sin(ωt)?',
                        options: [
                            { text: 'Применяют для материалов с почти прямоугольной кривой намагничивания (некоторые высококачественные магнитомягкие материалы). Общее уравнение: R·i + (dψ / dt) = U_m·sin(ωt), где u_R = R·i и u_L = dψ / dt', correct: true },
                            { text: 'Применяют только для постоянных магнитов при постоянном токе без изменения потокосцепления ψ', correct: false },
                            { text: 'Общее уравнение имеет вид R·i − (dψ / dt) = U_m·cos(ωt), где u_L = ψ / R', correct: false },
                            { text: 'Метод кусочно-линейной аппроксимации не применим к сердечникам с прямоугольной характеристикой', correct: false }
                        ]
                    },
                    {
                        q: 'Какой закон изменения потокосцепления ψ(t) и какое значение угла перемагничивания ωt₁ получаются на интервале от 0 до ωt₁ при начальном условии ψ(0) = −ψ_н и i = 0?',
                        options: [
                            { text: 'На интервале [0; ωt₁] при i = 0 и u_R = 0: dψ / dt = U_m·sin(ωt) ⇒ ψ = −(U_m / ω)·cos(ωt) + A; из ψ(0) = −ψ_н следует A = (U_m / ω) − ψ_н, поэтому ψ = (U_m / ω)·(1 − cos(ωt)) − ψ_н. При ψ = ψ_н получаем cos(ωt₁) = 1 − (2·ψ_н·ω) / U_m и ωt₁ = arccos(1 − (2·ψ_н·ω) / U_m)', correct: true },
                            { text: 'При ψ(0) = −ψ_н потокосцепление меняется по закону ψ = (U_m / ω)·cos(ωt) + ψ_н, а ωt₁ = arcsin(ψ_н·ω / U_m)', correct: false },
                            { text: 'На интервале [0; ωt₁] потокосцепление остаётся постоянным и равным −ψ_н, а напряжение u_L = U_m', correct: false },
                            { text: 'Постоянная интегрирования A всегда равна нулю независимо от начального потокосцепления ψ_н', correct: false }
                        ]
                    },
                    {
                        q: 'Чему равны u_L и u_R на интервале от ωt₁ до π, если сердечник полностью перемагнитился при ωt₁ < π (ψ = ψ_н = const), и что происходит при отрицательной полуволне напряжения?',
                        options: [
                            { text: 'При ωt ∈ [ωt₁; π] и ψ = ψ_н = const имеем u_L = dψ / dt = 0 и u_R = R·i = U_m·sin(ωt) (рабочая точка на участке 2–3). При отрицательной полуволне напряжения сердечник вновь перемагничивается от ψ_н до −ψ_н, а затем до 2π остаётся ψ = −ψ_н = const; далее процессы повторяются', correct: true },
                            { text: 'При ωt ∈ [ωt₁; π] напряжение u_R = 0, а u_L = U_m·sin(ωt); при отрицательной полуволне перемагничивание не происходит', correct: false },
                            { text: 'Если ωt₁ < π, то на интервале от ωt₁ до π потокосцепление продолжает расти выше ψ_н пропорционально ωt', correct: false },
                            { text: 'При отрицательной полуволне входного напряжения потокосцепление меняется от −ψ_н к +ψ_н', correct: false }
                        ]
                    }
                ]
            }
        ]
    },

    {
        id: 'part1_par7_extended',
        badge: 'Часть I • § 7 (7_2_6, 7_3_6, 7_4_6, 7_5_6, 7_6_6)',
        title: 'Индуктивно связанные цепи, электроизмерительные приборы, аппараты защиты и электробезопасность, нелинейные цепи (расширенный блок)',
        description: 'Расширенный набор теоретических вопросов по § 7 (7_2_6, 7_3_6, 7_4_6, 7_5_6, 7_6_6) с 3 вариантами формулировки в каждом вопросе, аккуратным оформлением формул и без знаков доллара.',
        available: true,
        questions: [
            {
                id: 1,
                topic: '7_2_6 • Понятие индуктивно связанных цепей и коэффициент связи',
                variants: [
                    {
                        q: 'Какие цепи называют индуктивно связанными, от чего зависит коэффициент связи k и какие крайние значения он принимает?',
                        options: [
                            { text: 'Индуктивно связанные цепи — цепи, в которых магнитные потоки, создаваемые токами одной катушки, сцепляются с витками другой; коэффициент связи k зависит от расстояния между катушками, их взаимной ориентации и магнитных свойств среды, принимая значения от 0 (нет магнитной связи) до 1 (полный потокосцепляющий охват)', correct: true },
                            { text: 'Индуктивно связанные цепи — цепи с общим активным сопротивлением; k равен 1 при отсутствии связи и 0 при полной связи', correct: false },
                            { text: 'Коэффициент связи k зависит только от частоты переменного тока и не зависит от взаимного расположения обмоток', correct: false },
                            { text: 'Индуктивная связь возможна только между цепями постоянного тока без изменения магнитного потока', correct: false }
                        ]
                    },
                    {
                        q: 'Как связаны между собой коэффициенты самоиндукции L₁, L₂, взаимная индуктивность M, реактивности X_{L1}, X_{L2}, X_M и коэффициент связи k?',
                        options: [
                            { text: 'Взаимная индуктивность для линейных цепей равна M₁₂ = M₂₁ = M, сопротивление взаимной индукции X_M = Mω, а коэффициент связи определяется выражением: k = M / √(L₁·L₂) = X_M / √(X_{L1}·X_{L2})', correct: true },
                            { text: 'Коэффициент связи определяется как k = √(L₁·L₂) / M, а сопротивление взаимной индукции равно X_M = M / ω', correct: false },
                            { text: 'Для линейных цепей всегда выполняется M₁₂ = −M₂₁, а коэффициент связи k всегда больше единицы', correct: false },
                            { text: 'Сопротивление взаимной индукции X_M не зависит от круговой частоты ω и равно M / L₁', correct: false }
                        ]
                    },
                    {
                        q: 'Какими уравнениями описываются ЭДС самоиндукции и ЭДС взаимоиндукции при изменении потокосцеплений и токов в связанных контурах?',
                        options: [
                            { text: 'ЭДС самоиндукции: e_{L1} = −dψ_{11}/dt = −W₁·(dΦ_{11}/dt) = −L₁·(di₁/dt); ЭДС взаимоиндукции во второй катушке: e_{M2} = −dψ_{12}/dt = −W₂·(dΦ_{12}/dt) = −M₁₂·(di₁/dt), где ψ_{11} = W₁Φ_{11} и ψ_{12} = W₂Φ_{12}', correct: true },
                            { text: 'ЭДС самоиндукции равна e_{L1} = +L₁·(di₁/dt), а взаимная индуктивность определяется отношением M₁₂ = di₁ / dψ_{12}', correct: false },
                            { text: 'ЭДС взаимоиндукции наводится только при постоянном во времени токе ди₁/dt = 0', correct: false },
                            { text: 'Потокосцепление взаимоиндукции ψ_{12} не зависит от числа витков W₂ второй катушки', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 2,
                topic: '7_2_6 • Одноименные зажимы, правило правой руки/буравчика и знаки напряжений',
                variants: [
                    {
                        q: 'Какие зажимы индуктивно связанных катушек называют одноименными, как их обозначают на схемах и по какому правилу находят направление магнитного потока?',
                        options: [
                            { text: 'Одноименными называют зажимы, одинаковое направление токов относительно которых вызывает одинаковое направление магнитных потоков (потоки самоиндукции и взаимоиндукции складываются); их обозначают жирными точками или звёздочками, а направление потока определяют по правилу буравчика или правой руки (пальцы по току — большой палец вдоль магнитного потока)', correct: true },
                            { text: 'Одноименными называют зажимы, подключённые к разным полюсам источника; их обозначают только знаком «+», а поток определяют по правилу левой руки', correct: false },
                            { text: 'При одинаковом направлении токов относительно одноименных зажимов магнитные потоки всегда направлены навстречу друг другу', correct: false },
                            { text: 'Одноименные зажимы отмечают только в цепях постоянного тока и не используют при переменном токе', correct: false }
                        ]
                    },
                    {
                        q: 'Как определяется направление напряжения взаимной индуктивности U̇_M в общем случае при составлении уравнений по второму закону Кирхгофа?',
                        options: [
                            { text: 'В общем случае ток İ_k и напряжение jMωİ_k одинаково направлены относительно одноименных зажимов индуктивных элементов, что позволяет записать уравнение по второму закону Кирхгофа даже при неочевидном характере включения', correct: true },
                            { text: 'Напряжение jMωİ_k всегда направлено противоположно току İ_k относительно одноименных зажимов независимо от разметки', correct: false },
                            { text: 'Напряжение взаимной индуктивности всегда имеет активный характер и не содержит множителя j', correct: false },
                            { text: 'Определить направление напряжения взаимной индуктивности можно только при условии I₂ = 0', correct: false }
                        ]
                    },
                    {
                        q: 'Как расположены на векторной диаграмме векторы напряжений, обусловленных взаимной индуктивностью, относительно векторов вызвавших их токов?',
                        options: [
                            { text: 'На векторной диаграмме напряжения взаимной индуктивности опережают на 90° векторы вызвавших их токов при согласном включении и отстают на 90° при встречном включении', correct: true },
                            { text: 'Напряжения взаимной индуктивности всегда совпадают по фазе (0°) с векторами вызвавших их токов', correct: false },
                            { text: 'При согласном включении напряжение взаимной индуктивности отстаёт от тока на 90°, а при встречном — опережает на 90°', correct: false },
                            { text: 'Сдвиг фаз между напряжением взаимной индуктивности и током всегда равен 180°', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 3,
                topic: '7_2_6 • Согласное и встречное включение катушек и емкостный эффект',
                variants: [
                    {
                        q: 'Каковы формулы полного комплексного сопротивления Z_{согл} и полной индуктивности L_{согл} при последовательном согласном включении двух катушек?',
                        options: [
                            { text: 'При согласном включении: Z_{согл} = R₁ + R₂ + jω(L₁ + L₂ + 2M) = R_{согл} + jX_{согл}, где R_{согл} = R₁ + R₂, X_{согл} = X_{L1} + X_{L2} + 2X_M, а полная индуктивность L_{согл} = L₁ + L₂ + 2M, причём Z_{согл} > Z', correct: true },
                            { text: 'При согласном включении: Z_{согл} = R₁ + R₂ + jω(L₁ + L₂ − 2M) и L_{согл} = L₁ + L₂ − 2M', correct: false },
                            { text: 'Полная индуктивность при согласном включении равна L₁ + L₂ + M, а активное сопротивление увеличивается на 2X_M', correct: false },
                            { text: 'При согласном включении выполняется неравенство Z_{согл} < Z, где Z — сопротивление без магнитной связи', correct: false }
                        ]
                    },
                    {
                        q: 'Каковы формулы полного сопротивления Z_{встр}, полной индуктивности L_{встр} при встречном включении и как найти X_M из разности реактивностей?',
                        options: [
                            { text: 'При встречном включении: Z_{встр} = R₁ + R₂ + j(X_{L1} + X_{L2} − 2X_M), L_{встр} = L₁ + L₂ − 2M (Z_{встр} < Z). Вычитая из X_{согл} значение X_{встр}, получают X_{согл} − X_{встр} = 4X_M, откуда X_M = (X_{согл} − X_{встр}) / 4', correct: true },
                            { text: 'При встречном включении L_{встр} = L₁ + L₂ + 2M, а разность реактивностей X_{согл} − X_{встр} = 2X_M', correct: false },
                            { text: 'Активное сопротивление при встречном включении равно R_{встр} = R₁ − R₂, а X_M = X_{согл} − X_{встр}', correct: false },
                            { text: 'При встречном включении всегда выполняется Z_{встр} > Z', correct: false }
                        ]
                    },
                    {
                        q: 'Когда на участке цепи при встречном включении может наблюдаться емкостный эффект и почему реактивное сопротивление всей цепи в целом остаётся индуктивным?',
                        options: [
                            { text: 'На участке цепи может наблюдаться емкостный эффект, если M > L (например, M > L₁ при M < L₂), но реактивное сопротивление всей цепи в целом индуктивно, так как M не может быть одновременно больше L₁ и L₂ и выполняется L₁ + L₂ ≥ 2M', correct: true },
                            { text: 'Емкостный эффект при встречном включении невозможен ни на каком участке цепи, а вся цепь в целом может стать чисто емкостной', correct: false },
                            { text: 'Емкостный эффект на участке возникает при M < L₁ и M < L₂, а условие L₁ + L₂ ≤ 2M нарушает физику связи', correct: false },
                            { text: 'Реактивное сопротивление всей цепи при встречном включении всегда равно нулю при любом M', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 4,
                topic: '7_2_6 • Методы расчёта цепей с взаимной индуктивностью и магнитная развязка',
                variants: [
                    {
                        q: 'Почему метод узловых потенциалов непосредственно не применим к цепям с взаимной индуктивностью и при каком условии применим метод эквивалентного генератора?',
                        options: [
                            { text: 'Метод узловых потенциалов непосредственно не применим, так как ток ветви зависит не только от разности потенциалов и ЭДС в ветви, но и от токов других магнитно связанных ветвей; метод эквивалентного генератора применим лишь тогда, когда искомая ветвь индуктивно не связана с другими ветвями', correct: true },
                            { text: 'Метод узловых потенциалов неприменим только из-за нелинейности элементов, а метод эквивалентного генератора всегда требует разрыва магнитно связанной ветви', correct: false },
                            { text: 'К цепям с взаимной индуктивностью неприменимы уравнения по законам Кирхгофа и метод контурных токов', correct: false },
                            { text: 'Метод эквивалентного генератора применим к любой ветви без ограничений даже при наличии сильной магнитной связи с ней', correct: false }
                        ]
                    },
                    {
                        q: 'В чём состоит правило магнитной развязки для узла из трёх ветвей (из которых две индуктивно связаны) и какие методы расчёта доступны после развязки?',
                        options: [
                            { text: 'Если в узле сходятся три ветви и две из них индуктивно связаны, в первые две ветви добавляют индуктивный элемент с сопротивлением ∓X_M, а в третью ветвь — элемент с сопротивлением ±X_M (верхние знаки — когда в узле соединены одноименные зажимы); после развязки применимы любые методы расчёта, включая метод узловых потенциалов и метод эквивалентного генератора', correct: true },
                            { text: 'Магнитная развязка применяется для узлов с четырьмя ветвями: в первые две добавляют ±X_M, а в третью — ∓X_M', correct: false },
                            { text: 'Верхние знаки в правиле магнитной развязки соответствуют соединению в узле разноименных зажимов', correct: false },
                            { text: 'После магнитной развязки нельзя использовать метод узловых потенциалов', correct: false }
                        ]
                    },
                    {
                        q: 'Как записывается условие резонанса для эквивалентной схемы с развязанной магнитной связью через мнимую часть эквивалентного сопротивления?',
                        options: [
                            { text: 'Условием резонанса является равенство нулю мнимой части эквивалентного комплексного сопротивления цепи: Im{Z_{экв}} = 0 (например, jX_{L3} + j(X_{L2} − X_M) + [jX_M·j(X_{L1} − X_M − X_C)] / [jX_M + j(X_{L1} − X_M − X_C)] = 0)', correct: true },
                            { text: 'Условием резонанса является равенство нулю действительной части сопротивления Re{Z_{экв}} = 0 при ненулевой мнимой части', correct: false },
                            { text: 'При наличии взаимной индуктивности резонанс наступает только при X_M = 0 и X_C = 0', correct: false },
                            { text: 'Емкостное сопротивление X_C при магнитной развязке складывается с индуктивным с тем же знаком (+jX_C)', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 5,
                topic: '7_3_6 • Основные понятия метрологии, классификация приборов и включение в цепь',
                variants: [
                    {
                        q: 'Что такое измерение, эталон единицы физической величины и измерительный преобразователь?',
                        options: [
                            { text: 'Измерение — опытное нахождение значения физической величины сравнением с эталоном с помощью технических средств; эталон — утверждённое средство измерений для воспроизведения, хранения и передачи размера единицы нижестоящим средствам; измерительный преобразователь — средство формирования измерительного сигнала в удобной для передачи/обработки форме, не воспринимаемого непосредственно оператором', correct: true },
                            { text: 'Эталон — прибор для приближённого отсчёта по шкале без передачи размера единицы; измерительный преобразователь — всегда стрелочный индикатор', correct: false },
                            { text: 'Измерение — расчёт величины по формуле без эксперимента; преобразователь — устройство только для визуального считывания оператором', correct: false },
                            { text: 'Эталон стоит ниже по поверочной схеме, чем рабочие измерительные приборы', correct: false }
                        ]
                    },
                    {
                        q: 'По каким признакам классифицируют электроизмерительные приборы и какие виды выделяют по методу измерения и способу индикации?',
                        options: [
                            { text: 'По виду информации (электрические и неэлектрические величины), методу измерения (непосредственного измерения — отсчёт по шкале, сравнения — мостовые и компенсационные схемы, дифференциальные — по разности с известной величиной) и способу индикации (аналоговые со стрелочной шкалой и цифровые с дискретным табло)', correct: true },
                            { text: 'Только по классу точности и цвету корпуса; мостовые схемы относятся к приборам непосредственного измерения', correct: false },
                            { text: 'Дифференциальные приборы определяют величину по сумме измеряемого и известного значений', correct: false },
                            { text: 'Аналоговые приборы вырабатывают дискретные кодовые сигналы на индикаторном табло', correct: false }
                        ]
                    },
                    {
                        q: 'Как включаются в цепь амперметр, вольтметр, ваттметр, фазометр и счётчик электрической энергии, и чем расширяют пределы измерения в цепях постоянного и переменного тока?',
                        options: [
                            { text: 'Амперметр включают последовательно, вольтметр — параллельно; у ваттметра, фазометра и счётчика энергии (в кВт·ч) токовую обмотку включают последовательно, а обмотку напряжения — параллельно. В цепях постоянного тока используют шунты и добавочные сопротивления, в переменного — трансформаторы тока и трансформаторы напряжения', correct: true },
                            { text: 'Амперметр включают параллельно, вольтметр — последовательно; шунт включают последовательно с вольтметром', correct: false },
                            { text: 'Обе обмотки ваттметра и счётчика энергии включают только параллельно участку цепи', correct: false },
                            { text: 'Трансформаторы тока применяют для включения вольтметров, а трансформаторы напряжения — для амперметров', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 6,
                topic: '7_3_6 • Магнитоэлектрическая, электромагнитная и электродинамическая системы',
                variants: [
                    {
                        q: 'Какова формула угла поворота α, конструкция и основные достоинства и недостатки приборов магнитоэлектрической системы?',
                        options: [
                            { text: 'Угол поворота α = C_I·I (чувствительность по току C_I измеряется в A⁻¹); ИМ включает внешний магнитотвердый магнит, магнитопровод, магнитомягкий цилиндрический сердечник, рамку на растяжках со спиральными пружинами и противовесами. Достоинства: высокая чувствительность, малая погрешность, равномерная шкала, слабая чувствительность к температуре, малая потребляемая мощность; недостатки: чувствительность к перегрузкам и работа только на постоянном токе (на переменном — с доп. устройствами)', correct: true },
                            { text: 'Угол поворота α = C_I·I²; чувствительность измеряется в A⁻², шкала неравномерная, прибор без доп. устройств работает на переменном токе', correct: false },
                            { text: 'В магнитоэлектрическом ИМ сердечник изготавливают из магнитотвердого материала, а внешнюю систему — из ферромагнитных лепестков', correct: false },
                            { text: 'К недостаткам магнитоэлектрических приборов относится сильная температурная погрешность и нелинейная шкала по току', correct: false }
                        ]
                    },
                    {
                        q: 'Какова формула угла поворота α, принцип действия и свойства приборов электромагнитной системы?',
                        options: [
                            { text: 'Угол поворота α = C_I·I² (чувствительность C_I в A⁻²); магнитное поле неподвижной катушки втягивает подвижный пермаллоевый (Fe–Ni) лепесток на оси против момента спиральной пружины. Шкала неравномерная, направление отклонения не зависит от знака тока (работает на постоянном и переменном токе); достоинство — простота конструкции, недостатки — класс не выше 1,5 из-за гистерезиса, влияние внешних магнитных полей и неравномерная шкала', correct: true },
                            { text: 'Угол поворота α = C_I·I; шкала равномерная, направление отклонения меняется при смене полярности постоянного тока', correct: false },
                            { text: 'Электромагнитные приборы имеют классы точности 0,1 и нечувствительны к внешним магнитным полям', correct: false },
                            { text: 'Вращающий момент создаётся взаимодействием двух катушек с током без ферромагнитного лепестка', correct: false }
                        ]
                    },
                    {
                        q: 'Какова формула угла поворота α, устройство и преимущества/недостатки приборов электродинамической системы?',
                        options: [
                            { text: 'Угол поворота α = C_{пр}·I₁·I₂ (чувствительность C_{пр} в A⁻²); механизм содержит две последовательно соединённые неподвижные катушки и подвижную катушку на оси со спиральными пружинами. Применяются на постоянном и переменном токе (главным образом как ваттметры); достоинство — высокая точность (классы 0,1; 0,2; 0,5), недостатки — неравномерность шкалы, чувствительность к электрическим перегрузкам и внешним магнитным полям', correct: true },
                            { text: 'Угол поворота α = C_{пр}·I₁·I₂·cos(I₁ ∧ I₂); неподвижная катушка обязательно имеет стальной магнитопровод, класс не выше 1,0', correct: false },
                            { text: 'Электродинамические приборы имеют равномерную шкалу и нечувствительны к внешним магнитным полям', correct: false },
                            { text: 'Подвижная катушка в электродинамическом механизме не имеет токоподводов и работает за счёт вихревых токов в диске', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 7,
                topic: '7_3_6 • Ферродинамическая, электростатическая, индукционная и термоэлектрическая системы',
                variants: [
                    {
                        q: 'Какова формула угла поворота α для ферродинамической системы и чем она отличается от электродинамической по конструкции, точности и области применения?',
                        options: [
                            { text: 'Угол поворота α = C_{пр}·I₁·I₂·cos(I₁ ∧ I₂) (C_{пр} в A⁻²); неподвижная катушка размещена на магнитомягком магнитопроводе, что усиливает поток и момент, снижает мощность и влияние внешних полей, но из-за гистерезиса и вихревых токов в стали точность ниже (класс не выше 1,0) и частотный диапазон уже; применяются как щитовые, переносные приборы переменного тока и самописцы', correct: true },
                            { text: 'Формула угла поворота α = C_{пр}·I₁·I₂ без косинуса угла; ферродинамические приборы имеют класс 0,1 и более широкий частотный диапазон, чем электродинамические', correct: false },
                            { text: 'В ферродинамической системе подвижная катушка имеет массивный стальной сердечник, а сам прибор работает только на постоянном токе', correct: false },
                            { text: 'Применение стального магнитопровода полностью устраняет гистерезис и вихревые токи', correct: false }
                        ]
                    },
                    {
                        q: 'Какими формулами описываются энергия Q и угол поворота α электростатического прибора и для каких измерений он применяется?',
                        options: [
                            { text: 'Энергия электростатического поля Q = C·U², угол поворота α = (0,5 / W)·U²·(∂C/∂α), где C — ёмкость между электродами, W — удельный противодействующий момент пружины (ёмкость меняется за счёт площади в поверхностном ИМ или расстояния в линейном ИМ). Вольтметры применяются в широком диапазоне частот (от 20 Гц до 50 МГц) и для высоких напряжений (до сотен кВ) в цепях малой мощности', correct: true },
                            { text: 'Энергия Q = L·I², угол поворота α = C_I·U; прибор применяется только для измерения больших токов в силовых цепях 50 Гц', correct: false },
                            { text: 'В электростатических приборах противодействующий момент создаётся магнитным полем постоянного магнита, а рабочее напряжение не превышает 100 В', correct: false },
                            { text: 'Электростатические приборы не работают на переменном токе выше 1 кГц', correct: false }
                        ]
                    },
                    {
                        q: 'На чём основаны индукционные и термоэлектрические приборы, где они применяются и каковы их ключевые достоинства и недостатки?',
                        options: [
                            { text: 'Индукционные ИМ основаны на взаимодействии двух и более переменных потоков (сдвинутых по фазе и смещённых в пространстве) с токами в алюминиевом диске (счётчики энергии по числу оборотов); слабо чувствительны к внешнему полю и температуре, но сильно — к частоте сети. Термоэлектрические приборы измеряют ток, напряжение и температуру (термопара + магнитоэлектрический вольтметр)', correct: true },
                            { text: 'Индукционные приборы основаны на электростатическом притяжении пластин и не зависят от частоты сети', correct: false },
                            { text: 'Термоэлектрические приборы содержат только термопару без индикатора и работают только на постоянном токе', correct: false },
                            { text: 'Индукционные счётчики энергии сильно зависят от температуры окружающей среды и не чувствительны к частоте', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 8,
                topic: '7_3_6 • Шкалы аналоговых приборов, цена деления и цифровые измерительные приборы',
                variants: [
                    {
                        q: 'Как определяются нижний и верхний пределы измерения, диапазон измерения, равномерная/неравномерная шкала, зеркальная шкала и цена деления c?',
                        options: [
                            { text: 'Нижний и верхний пределы — наименьшее и наибольшее значения на шкале; диапазон измерения — разность верхнего и нижнего пределов; шкала бывает равномерной или неравномерной, а у точных приборов бывает зеркальной для уменьшения ошибки отсчёта. Цена деления: c = (A₂ − A₁) / N, где A₂ и A₁ — значения на двух отметках, N — число делений между ними (у многопредельных — с учётом выбранного предела)', correct: true },
                            { text: 'Цена деления равна c = N / (A₂ − A₁); диапазон измерения — сумма верхнего и нижнего пределов', correct: false },
                            { text: 'Нижний предел измерения всегда равен строго нулю и не может быть положительным или отрицательным числом', correct: false },
                            { text: 'Зеркальная шкала увеличивает параллактическую ошибку при неперпендикулярном взгляде на стрелку', correct: false }
                        ]
                    },
                    {
                        q: 'Из каких элементов состоит универсальный цифровой измерительный прибор и какова функция каждого звена структурной схемы?',
                        options: [
                            { text: 'В состав входят: предварительный преобразователь (преобразует величину x в напряжение u_x или временной интервал), АЦП (преобразует u_x или интервал в цифровой сигнал N_x), декадный счётчик (переводит код N_x в двоично-десятичный K_{2/10}), дешифратор (переводит K_{2/10} в десятичный код K_{10}) и цифровое отсчётное устройство (выводит десятичное число оператору)', correct: true },
                            { text: 'Дешифратор преобразует десятичный код в аналоговое напряжение u_x, а АЦП — в стрелочное отклонение', correct: false },
                            { text: 'Декадный счётчик выводит результат на экран напрямую без дешифратора и отсчётного устройства', correct: false },
                            { text: 'Предварительный преобразователь работает только после АЦП и формирует десятичный код K_{10}', correct: false }
                        ]
                    },
                    {
                        q: 'В чём преимущества цифровых измерительных приборов перед аналоговыми и какие количественные характеристики для них приведены?',
                        options: [
                            { text: 'Цифровые приборы ускоряют считывание, уменьшают субъективную ошибку, легко сопрягаются с цифровыми ЭВМ, имеют высокую помехоустойчивость, быстродействие до 500 измерений/с и точность до 0,01%', correct: true },
                            { text: 'Цифровые приборы имеют более низкую помехоустойчивость и точность хуже 1,5% по сравнению с аналоговыми', correct: false },
                            { text: 'Быстродействие цифровых приборов ограничено 1 измерением в секунду, а сопряжение с ЭВМ невозможно', correct: false },
                            { text: 'Дискретные сигналы в отличие от непрерывных принимают бесконечное число значений в интервале', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 9,
                topic: '7_3_6 • Приборы неэлектрических величин, датчики, термопары и измерительные трансформаторы',
                variants: [
                    {
                        q: 'По каким признакам классифицируют датчики-преобразователи неэлектрических величин и чем отличаются генерирующие датчики от параметрических?',
                        options: [
                            { text: 'Датчики классифицируют по физическому принципу (резистивные, пьезоэлектрические, электростатические, гальваномагнитные — эффект Холла, электрохимические, тепловые, оптико-электронные), виду выходного сигнала и виду измеряемых величин. Генерирующие датчики вырабатывают электрическую энергию (например, ЭДС), а параметрические изменяют электрический параметр (R, C, L)', correct: true },
                            { text: 'Генерирующие датчики изменяют только сопротивление R, а параметрические вырабатывают ЭДС без внешнего питания', correct: false },
                            { text: 'Пьезоэлектрические датчики работают за счёт эффекта Холла, а гальваномагнитные — за счёт механического сжатия', correct: false },
                            { text: 'В качестве индикаторов в приборах неэлектрических величин применяют только индукционные счётчики', correct: false }
                        ]
                    },
                    {
                        q: 'По какой формуле вычисляется термо-ЭДС термопары, какие сплавы используют и как проводят градуировку и выбор проводов?',
                        options: [
                            { text: 'Термо-ЭДС определяется по формуле: e(T₁, T₀) = k_T·(T₁ − T₀), где T₁ и T₀ — температуры горячего и холодного спаев, k_T — коэффициент термо-ЭДС (в общем случае нелинейный; характерные значения — от десятых долей до сотен мВ на 100 единиц температуры). Применяют пары хромель-копель, хромель-алюмель, медь-констант; градуируют совместно с милливольтметром, стабилизируют T₀ (в идеале T₀ = 0) и выбирают провода возможно большей длины (тем длиннее, чем выше температура) для снижения теплоотвода', correct: true },
                            { text: 'Термо-ЭДС равна e(T₁, T₀) = k_T / (T₁ − T₀); провода берут максимально короткими без совместной градуировки с милливольтметром', correct: false },
                            { text: 'Для термопар используют два одинаковых проводника из чистого алюминия, а статическая характеристика не имеет линейного рабочего участка', correct: false },
                            { text: 'Увеличение температуры горячего спая требует уменьшения длины проводов термопары', correct: false }
                        ]
                    },
                    {
                        q: 'Каково назначение измерительных трансформаторов и как по показаниям вторичного прибора определить первичное высокое напряжение?',
                        options: [
                            { text: 'Измерительные трансформаторы изолируют измерительные приборы и автоматы защиты от цепи высокого напряжения: трансформаторы напряжения питают вольтметры, частотометры и обмотки напряжения ваттметров/счётчиков/реле, трансформаторы тока — амперметры и токовые цепи. Первичное высокое напряжение находят умножением измеренного низкого вторичного напряжения на коэффициент трансформации', correct: true },
                            { text: 'Измерительные трансформаторы служат только для повышения напряжения в нагрузке и не обеспечивают гальванической изоляции от высокого напряжения', correct: false },
                            { text: 'Первичное высокое напряжение всегда равно показанию вторичного вольтметра без умножения на коэффициент трансформации', correct: false },
                            { text: 'Трансформаторы тока подключают параллельно измеряемому напряжению, а трансформаторы напряжения — последовательно в разрыв линии', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 10,
                topic: '7_4_6 • Аппараты управления и защиты, контакторы, реле и коэффициент возврата',
                variants: [
                    {
                        q: 'Какие группы аппаратов управления и защиты выделяют и в чём различие между контакторами и реле по коммутируемым токам?',
                        options: [
                            { text: 'К ним относятся: аппараты ручного управления / неавтоматические выключатели (выключатели, переключатели, кнопки, рубильники, пакетные выключатели), аппараты дистанционного управления (контакторы и реле), концевые выключатели, автоматические выключатели, автоматы защиты от перенапряжений и предохранители. Контакторы рассчитаны на большие коммутируемые токи по сравнению с реле, рассчитанными на малые токи', correct: true },
                            { text: 'Реле рассчитаны на большие коммутируемые токи, чем контакторы; рубильники и пакетные выключатели относятся к одноразовым предохранителям', correct: false },
                            { text: 'Концевые выключатели предназначены только для защиты от перенапряжений и являются одноразовыми', correct: false },
                            { text: 'Автоматические выключатели срабатывают только при понижении тока ниже номинального', correct: false }
                        ]
                    },
                    {
                        q: 'Из каких элементов состоят контакторы и реле, каково назначение обмоток ПО, УдО и контакта ВК, и по какому правилу называют контакты?',
                        options: [
                            { text: 'Основные элементы — электромагнит и контактная система. Обмотка электромагнита обычно состоит из пусковой (ПО) и удерживающей (УдО) обмоток, а вспомогательный контакт ВК обеспечивает плавное отключение. Нормально разомкнутые и нормально замкнутые контакты называют по их состоянию при обесточенной обмотке электромагнита; применяют серебро и металлокерамику (серебро с окисью кадмия)', correct: true },
                            { text: 'Названия нормально разомкнутых и замкнутых контактов соответствуют включённому состоянию обмотки; контакт ВК служит для короткого замыкания', correct: false },
                            { text: 'Удерживающая обмотка (УдО) работает только в момент включения, а пусковая (ПО) — непрерывно после срабатывания', correct: false },
                            { text: 'Для контактов применяют только обычный чугун, так как серебро быстро сваривается', correct: false }
                        ]
                    },
                    {
                        q: 'Каково условие надёжного замыкания контактов ОК, по какой формуле вычисляется коэффициент возврата k_в и каково его типовое значение?',
                        options: [
                            { text: 'Сила, действующая на якорь электромагнита, должна превышать силу сжатия возвратной пружины для надёжного контакта и малого переходного сопротивления. Коэффициент возврата: k_в = U_{отп} / U_{сраб} = I_{отп} / I_{сраб}; типовое значение k_в = 0,2–0,4, и на практике его стремятся повышать', correct: true },
                            { text: 'Коэффициент возврата определяется как k_в = U_{сраб} / U_{отп} и обычно составляет 2,5–4,0', correct: false },
                            { text: 'Сила возвратной пружины должна всегда быть больше силы притяжения якоря при срабатывании', correct: false },
                            { text: 'Коэффициент возврата не зависит от токов и напряжений отпускания и срабатывания', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 11,
                topic: '7_4_6 • Плавкие предохранители, биметаллические автоматы и время срабатывания',
                variants: [
                    {
                        q: 'Из каких частей состоит плавкий предохранитель, чем заполняют корпус при токах более 10 А и каковы его достоинства и недостатки?',
                        options: [
                            { text: 'Плавкий предохранитель — одноразовый аппарат защиты с безынерционной частью (легкоплавкий припой) и инерционной частью (калиброванная медная, цинковая или серебряная нить/пластина); при токах более 10 А корпус заполняют дугогасящим веществом (кварцевый песок, фибра). Достоинства: простота, малые габариты, надёжность разрыва при перегрузке; недостатки: одноразовость, зависимость от температуры среды, трудность контроля срабатывания, непостоянство характеристик при длительной эксплуатации', correct: true },
                            { text: 'Плавкий предохранитель — многоразовый аппарат; при токах более 10 А его заполняют трансформаторным маслом для увеличения дуги', correct: false },
                            { text: 'К достоинствам плавких предохранителей относится многоразовость без замены вставки и полная независимость от температуры окружающей среды', correct: false },
                            { text: 'Плавкая вставка изготавливается только из свинца без припоя и дугогасящего наполнителя', correct: false }
                        ]
                    },
                    {
                        q: 'На чём основано действие биметаллических автоматов защиты и какие металлы используют для биметаллической пластины?',
                        options: [
                            { text: 'Биметаллические автоматы обеспечивают многократную защиту от больших токов и коротких замыканий за счёт деформации биметаллической пластины при нагревании током; пластину делают из двух разнородных металлов/сплавов — с большим температурным коэффициентом (никель, латунь, констант) и с малым (инвар и платинит — сплавы Fe–Ni)', correct: true },
                            { text: 'Биметаллическая пластина состоит из двух одинаковых листов чистой меди и срабатывает однократно', correct: false },
                            { text: 'Инвар и платинит относятся к материалам с наибольшим температурным расширением среди сплавов Fe–Ni', correct: false },
                            { text: 'Биметаллические автоматы срабатывают мгновенно при любых малых токах без теплового нагрева', correct: false }
                        ]
                    },
                    {
                        q: 'По какой формуле вычисляется время срабатывания t_{ср} и что обозначают величины в выражении теплового срабатывания?',
                        options: [
                            { text: 'Время срабатывания: t_{ср} = T·ln[(I²R − βA(Θ_{нач} − Θ_{окр})) / (I²R − βA(Θ_{ср} − Θ_{окр}))] = (t_н + t_{пл})·k, где Θ_{нач} — начальная температура вставки, Θ_{окр} — температура окружающей среды, Θ_{ср} — температура срабатывания, R — сопротивление, I — текущий ток, β — коэффициент теплопередачи, A — нагреваемая поверхность, T = t_н + t_{пл} (t_н — время нагревания, t_{пл} — время плавления припоя)', correct: true },
                            { text: 'Время срабатывания прямо пропорционально логарифму тока без учёта теплопередачи βA и температуры окружающей среды Θ_{окр}', correct: false },
                            { text: 'В формуле времени срабатывания величина T равна разности t_н − t_{пл}, а ток I возводится в первую степень', correct: false },
                            { text: 'Температура срабатывания Θ_{ср} всегда меньше начальной температуры Θ_{нач}', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 12,
                topic: '7_4_6 • Электробезопасность: причины поражения, заземление, зануление и первая помощь',
                variants: [
                    {
                        q: 'Каковы основные случаи поражения электрическим током, что такое напряжение прикосновения и шаговое напряжение, и что повышает опасность?',
                        options: [
                            { text: 'Поражение возможно при одновременном касании фазы и земли, двух фаз или фазы и нулевого провода, приближении на опасное расстояние к частям > 1000 В, касании не заземлённого корпуса под напряжением при повреждении изоляции, разряде статики и при шаговом напряжении (растекание тока в земле от оборванного провода или заземлителя). Напряжение прикосновения — напряжение на токопроводящей части в момент касания человеком; опасность повышают заземлённые конструкции, токопроводящие полы/стены, пыль, влага и химически активные пары', correct: true },
                            { text: 'Шаговое напряжение возникает только при касании двух фаз руками; влага и токопроводящие полы снижают опасность', correct: false },
                            { text: 'Напряжение прикосновения всегда равно нулю при пробое изоляции на корпус установки', correct: false },
                            { text: 'Приближение к частям выше 1000 В безопасно до физического контакта с ними', correct: false }
                        ]
                    },
                    {
                        q: 'В чём разница между рабочим и защитным заземлением, каковы нормы сопротивления заземления, сечений и расчётного сопротивления тела человека выше 50 В?',
                        options: [
                            { text: 'Рабочее заземление соединяет с землёй нейтраль (нулевой провод), защитное — корпус и токонепроводящие части с заземлителем (на глубине около 1 м и более; соединения выполняют сваркой, а передвижные установки — через заземляющую жилу кабеля). Нормы сопротивления: ≤ 2 Ом в помещениях с повышенной/особой опасностью, ≤ 4 Ом в прочих случаях, ≤ 10 Ом на металлических опорах ЛЭП; сечения: стальной провод ≥ 24 мм², стальная шинка в земле 50–120 мм², медный провод ≥ 25 мм². Выше 50 В расчётное сопротивление тела человека принимают равным 1 кОм', correct: true },
                            { text: 'Выше 50 В расчётное сопротивление тела человека принимают равным 10 Ом, а сопротивление заземления должно быть не менее 50 Ом', correct: false },
                            { text: 'Защитное заземление соединяет с землёй только нулевой провод, а сопротивление в особо опасных помещениях допускается до 10 Ом', correct: false },
                            { text: 'Сварка при соединении заземлителя с заземляющим проводом и корпусом запрещена', correct: false }
                        ]
                    },
                    {
                        q: 'Что такое защитное зануление, где оно применяется, каковы пороги переменного тока (50 Гц) и каковы действия при поражении током?',
                        options: [
                            { text: 'Защитное зануление — соединение корпуса с дважды заземлённым (в начале и конце линии) нулевым проводом; применяется в трёхфазных четырёхпроводных сетях до 1000 В с заземлённой нейтралью, однофазных и сетях постоянного тока с заземлённой средней точкой (нулевой защитный провод вдвое меньше сечением нулевого рабочего; повторное заземление снижает напряжение прикосновения для удалённых приёмников). Токи 50 Гц: ощутимый ~1 мА и более, неотпускающий до 30 мА, фибрилляционный до 100 мА, смертельный 100 мА при > 3 с и выше. Сначала освобождают от тока (отключают или отталкивают токонепроводящим предметом, не касаясь голой рукой открытых участков тела) и вызывают скорую помощь', correct: true },
                            { text: 'Защитное зануление применяется только в сетях выше 1000 В без повторного заземления; смертельный ток 50 Гц равен 1 мА', correct: false },
                            { text: 'При освобождении пострадавшего следует взяться голой рукой за открытый участок тела и оттянуть его от провода', correct: false },
                            { text: 'Нулевой защитный провод должен иметь сечение в два раза больше нулевого рабочего провода', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 13,
                topic: '7_5_6–7_6_6 • Понятие нелинейной цепи, элементы, ВАХ и инерционность',
                variants: [
                    {
                        q: 'Какую цепь называют нелинейной, когда нелинейностью можно пренебречь, а когда её учёт обязателен?',
                        options: [
                            { text: 'Нелинейная цепь содержит хотя бы один нелинейный элемент, параметры R, L или C которого зависят от значений и/или направлений тока или напряжения. Нелинейностью можно пренебречь, если она даёт лишь второстепенные эффекты в рамках задачи, и обязательно учитывать в устройствах, где она необходима для работы (генераторы, выпрямители, модуляторы/демодуляторы, параметрические стабилизаторы и ограничители, умножители/преобразователи частоты, перемножители напряжений)', correct: true },
                            { text: 'Нелинейная цепь содержит только линейные резисторы; нелинейностью можно пренебречь во всех выпрямителях и генераторах', correct: false },
                            { text: 'Параметры нелинейных элементов R, L и C всегда постоянны и не зависят от тока и напряжения', correct: false },
                            { text: 'Варикап является примером нелинейной индуктивности, а катушка со стальным сердечником — нелинейной ёмкости', correct: false }
                        ]
                    },
                    {
                        q: 'Чем отличаются неуправляемые и управляемые нелинейные резисторы и как задают их вольт-амперные характеристики (ВАХ)?',
                        options: [
                            { text: 'ВАХ — зависимость тока от напряжения (задаётся аналитически или графически). У неуправляемых нелинейных резисторов ВАХ изображается одной кривой, а у управляемых вспомогательная/управляющая цепь деформирует ВАХ основной цепи и даёт семейство кривых', correct: true },
                            { text: 'У управляемых нелинейных резисторов ВАХ всегда одна кривая, а у неуправляемых — семейство кривых', correct: false },
                            { text: 'Вольт-амперная характеристика задаётся исключительно графическим способом и не может быть описана формулой', correct: false },
                            { text: 'Управляющие цепи не могут изменять форму ВАХ основной цепи', correct: false }
                        ]
                    },
                    {
                        q: 'В чём отличие инерционных и безынерционных резистивных нелинейных элементов и почему это деление относительно?',
                        options: [
                            { text: 'У инерционных элементов (например, лампа накаливания из-за нагрева нити) на достаточно высокой частоте ВАХ для мгновенных значений линейна, а для действующих — нелинейна; у безынерционных (например, диоды и транзисторы при определённых условиях) ВАХ нелинейна для мгновенных значений, и при гармоническом напряжении ток негармоничен. Деление относительно и зависит от частоты: на низкой частоте температура нити лампы успевает меняться за период (проявляется безынерционность), а на высоких частотах проявляется инерционность диодов и транзисторов', correct: true },
                            { text: 'У инерционных элементов на высокой частоте нелинейна ВАХ для мгновенных значений, а диоды всегда абсолютно безынерционны при любых частотах', correct: false },
                            { text: 'При подаче гармонического напряжения на безынерционный нелинейный резистор ток всегда остаётся строго гармоническим', correct: false },
                            { text: 'Деление на инерционные и безынерционные элементы абсолютно и не зависит от частоты периодического воздействия', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 14,
                topic: '7_6_6 • Резистивные и динамические цепи, принцип наложения и эквивалентные ВАХ',
                variants: [
                    {
                        q: 'Чем отличаются резистивные и динамические нелинейные цепи и какие методы расчёта неприменимы к нелинейным цепям из-за невыполнения принципа наложения?',
                        options: [
                            { text: 'Резистивные нелинейные цепи содержат хотя бы один резистивный нелинейный элемент и не содержат реактивных элементов (описываются нелинейными алгебраическими уравнениями); динамические содержат хотя бы один реактивный нелинейный элемент или сочетание резистивного нелинейного и реактивного элементов (описываются нелинейными дифференциальными уравнениями). В них не выполняется принцип наложения, поэтому неприменимы метод интеграла наложения, спектральный и операторный методы', correct: true },
                            { text: 'Динамические нелинейные цепи не содержат реактивных элементов и описываются линейными алгебраическими уравнениями', correct: false },
                            { text: 'В нелинейных цепях выполняется принцип наложения, поэтому полностью применим операторный метод', correct: false },
                            { text: 'Резистивная цепь с одним линейным реактивным элементом и нелинейным резистором относится к резистивным цепям', correct: false }
                        ]
                    },
                    {
                        q: 'Как строят результирующую ВАХ при последовательном и параллельном соединении нелинейных резисторов?',
                        options: [
                            { text: 'При последовательном соединении (по 2-му закону Кирхгофа при одинаковом токе i₁ = i₂ = i) складывают напряжения: u(i) = u₁(i) + u₂(i); при параллельном соединении (по 1-му закону Кирхгофа при одинаковом напряжении u₁ = u₂ = u) складывают токи: i(u) = i₁(u) + i₂(u); смешанные соединения также сводят к одному эквивалентному нелинейному элементу', correct: true },
                            { text: 'При последовательном соединении при одинаковом токе складывают токи i₁ + i₂, а при параллельном — напряжения u₁ + u₂', correct: false },
                            { text: 'При параллельном соединении нелинейных элементов напряжения на ветвях различны и складываются по 2-му закону Кирхгофа', correct: false },
                            { text: 'Смешанные соединения линейных и нелинейных сопротивлений не сводятся к одному эквивалентному нелинейному элементу', correct: false }
                        ]
                    },
                    {
                        q: 'Каков порядок графического определения токов и напряжений в последовательной цепи с двумя нелинейными сопротивлениями R₁ и R₂ и источником ЭДС E через суммарную ВАХ i(u)?',
                        options: [
                            { text: 'Строят суммарную ВАХ i(u) последовательного соединения, по заданному напряжению/ЭДС E находят на ней установившийся ток I, а затем по току I на индивидуальных ВАХ находят напряжения U₁ и U₂ (причём U₁ + U₂ = E)', correct: true },
                            { text: 'Сначала по заданному току I находят напряжение E, а затем делят ЭДС E поровну между элементами независимо от их ВАХ', correct: false },
                            { text: 'При последовательном соединении ток I находят сложением токов на кривых i₁(u) и i₂(u) при напряжении E', correct: false },
                            { text: 'Сумма напряжений U₁ + U₂ при последовательном соединении не связана с напряжением источника E', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 15,
                topic: '7_6_6 • Нагрузочная прямая, рабочая точка и метод проекций при произвольном воздействии',
                variants: [
                    {
                        q: 'Как строится нагрузочная прямая постоянного тока для цепи с ЭДС E, линейным сопротивлением R₁ и нелинейным R₂ и что определяет рабочая точка?',
                        options: [
                            { text: 'По 2-му закону Кирхгофа U₂ = E − U₁ = E − I·R₁: отрезки на осях — при I = 0 напряжение U₂ = E, при U₂ = 0 ток I = E / R₁. Пересечение нагрузочной прямой с ВАХ i₂(u) задаёт рабочую точку (I, U₂); при двух нелинейных элементах пересечение ВАХ i₂(u) с нагрузочной кривой u₂ = E − u₁(i) также даёт рабочую точку, а любую внешнюю линейную часть с источниками можно заменить эквивалентным источником напряжения', correct: true },
                            { text: 'Нагрузочная прямая при U₂ = E − I·R₁ отсекает на оси токов значение E·R₁, а на оси напряжений — R₁ / E', correct: false },
                            { text: 'Рабочая точка лежит только на оси абсцисс при токе I = 0 и не зависит от сопротивления нагрузки R₁', correct: false },
                            { text: 'При двух нелинейных элементах нагрузочная кривая строится по уравнению u₂ = E + u₁(i)', correct: false }
                        ]
                    },
                    {
                        q: 'Что такое напряжение смещения U₀ при воздействии u(t) = U₀ + U_m·sin(ωt) на нелинейный резистор и в чём суть метода проекций?',
                        options: [
                            { text: 'Напряжение смещения U₀ — постоянная составляющая напряжения, задающая рабочую точку на ВАХ. По методу проекций для момента t₁ берут мгновенное напряжение u₁ = u(t₁) с диаграммы u(t), проецируют его на ВАХ i(u) и переносят полученный ток i₁ = i(t₁) в координаты (t, i); при увеличении числа точек точность построения растёт', correct: true },
                            { text: 'Напряжение смещения U₀ — амплитуда гармонической составляющей U_m, а метод проекций строит график u(t) по известному графику i(t) без ВАХ', correct: false },
                            { text: 'По методу проекций ток в момент t₁ находят умножением u(t₁) на постоянное сопротивление R₀', correct: false },
                            { text: 'Напряжение смещения U₀ не влияет на положение рабочей точки на ВАХ нелинейного элемента', correct: false }
                        ]
                    },
                    {
                        q: 'Какой характер имеет ток в нелинейном резистивном элементе при воздействии u(t) = U₀ + U_m·sin(ωt)?',
                        options: [
                            { text: 'Ток является периодической функцией той же частоты, но иной формы: если переменная составляющая напряжения была гармонической, то переменная составляющая тока будет негармонической из-за нелинейности ВАХ', correct: true },
                            { text: 'Ток всегда остаётся строго гармоническим с той же формой кривой, что и напряжение u(t)', correct: false },
                            { text: 'Ток становится непериодическим даже при чисто гармоническом воздействии без постоянной составляющей', correct: false },
                            { text: 'Частота тока при воздействии гармонического напряжения всегда вдвое меньше частоты напряжения', correct: false }
                        ]
                    }
                ]
            }
        ]
    },
    {
        id: 'part2_par1_circuitry_diodes',
        badge: 'Часть II • § 1 (1_1_2, 1_2_2, 1_3_2, 1_4)',
        title: 'Схемотехника, полупроводники, p-n-переход и полупроводниковые диоды',
        description: 'Максимально подробный набор теоретических вопросов по первому параграфу второй части схемотехники (1_1_2, 1_2_2, 1_3_2, 1_4) с 3 вариантами в каждом вопросе, аккуратным оформлением формул и без знаков доллара.',
        available: true,
        questions: [
            {
                id: 1,
                topic: '1_1_2 • Предмет электротехники, электроники и схемотехники',
                variants: [
                    {
                        q: 'Чем различаются дисциплины электротехники, электроники и схемотехники и какие задачи решаются с помощью электронных устройств?',
                        options: [
                            { text: 'Электротехника изучает элементы, законы и расчёт линейных, трёхфазных и нелинейных цепей, а также изменяющиеся и переходные процессы; электроника базируется на физических явлениях в полупроводниках, диэлектриках, вакууме, газе и плазме; схемотехника — научно-техническое направление проектирования и исследования схем электронных устройств. Электронные устройства позволяют преобразовывать энергию, задавать характеристики электродвигателям, улучшать переходные процессы и решать задачи, недоступные или слишком затратные иными способами', correct: true },
                            { text: 'Схемотехника изучает только свойства вакуума и плазмы, а электротехника занимается исключительно проектированием микропроцессоров', correct: false },
                            { text: 'Электроника ограничивается расчётом линейных цепей переменного тока и не рассматривает полупроводники', correct: false },
                            { text: 'Электронные устройства применяются только в бытовых нагревательных приборах и не используются в автоматике и связи', correct: false }
                        ]
                    },
                    {
                        q: 'Как связаны колебания атомов в кристаллической решётке твёрдого тела и появление свободных носителей электрического заряда?',
                        options: [
                            { text: 'В кристаллической решётке атомы совершают колебательные движения около положений равновесия под действием тепла; при поглощении энергии электрон может перейти на более высокий свободный уровень или покинуть атом, став свободным носителем заряда, а нейтральный атом при этом превращается в положительно заряженный ион', correct: true },
                            { text: 'При поглощении энергии атом покидает узел решётки и становится свободным носителем заряда, а электрон превращается в нейтральный ион', correct: false },
                            { text: 'Способность твёрдого тела проводить ток под действием электрического поля не зависит от наличия свободных носителей заряда', correct: false },
                            { text: 'В кристаллической решётке атомы свободно перемещаются на большие расстояния даже при отсутствии нагрева', correct: false }
                        ]
                    },
                    {
                        q: 'В чём состоит различие между курсами электротехники и электроники согласно введению к первому параграфу второй части?',
                        options: [
                            { text: 'В курсе электротехники изучаются свойства элементов, законы и методы расчёта электрических цепей, а в курсе электроники даются сведения по устройству и применению полупроводниковых элементов в различных приборах', correct: true },
                            { text: 'Курс электротехники посвящён только устройству полупроводниковых приборов, а курс электроники — только трёхфазным цепям', correct: false },
                            { text: 'Оба курса рассматривают исключительно переходные процессы в цепях постоянного тока без учёта полупроводников', correct: false },
                            { text: 'Курс электроники не связан с применением полупроводниковых элементов в практических приборах', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 2,
                topic: '1_1_2 • Собственная проводимость полупроводников, генерация и рекомбинация',
                variants: [
                    {
                        q: 'Почему идеальный кристалл полупроводника IV группы (Ge, Si) при температуре абсолютного нуля ведёт себя как диэлектрик и что происходит при T > 0 K?',
                        options: [
                            { text: 'У элементов IV группы на внешней оболочке по 4 валентных электрона, образующих устойчивые ковалентные связи; при абсолютном нуле (−273 °C) все электроны связаны, свободных носителей нет и кристалл ведёт себя как диэлектрик. При T > 0 K тепловых колебаний достаточно для разрыва ковалентных связей, перехода электронов в зону проводимости и образования дырок (единичных положительных зарядов) — возникает генерация пар «электрон — дырка» и собственная проводимость', correct: true },
                            { text: 'При абсолютном нуле в кристалле кремния максимальное число свободных электронов, а при нагревании ковалентные связи становятся прочнее и ток исчезает', correct: false },
                            { text: 'Дырка в полупроводнике представляет собой лишний отрицательно заряженный электрон, неподвижно закреплённый в узле решётки', correct: false },
                            { text: 'При T > 0 K в чистом полупроводнике образуются только свободные электроны без возникновения дырок', correct: false }
                        ]
                    },
                    {
                        q: 'Что такое время жизни носителей заряда, рекомбинация и как изменяется сопротивление полупроводников с ростом температуры?',
                        options: [
                            { text: 'Время жизни — интервал существования пары «электрон — дырка» до рекомбинации (восстановления электроном ковалентной связи). С ростом температуры концентрация свободных электронов и дырок увеличивается, поэтому сопротивление полупроводников уменьшается, а электропроводность возрастает', correct: true },
                            { text: 'Рекомбинация — это рождение новой пары «электрон — дырка» под действием тепла; с ростом температуры сопротивление полупроводников растёт', correct: false },
                            { text: 'В чистом полупроводнике при комнатной температуре концентрация носителей огромна, поэтому его собственная проводимость максимальна', correct: false },
                            { text: 'В чистом полупроводнике число свободных электронов всегда меньше числа образующихся дырок в каждый момент времени', correct: false }
                        ]
                    },
                    {
                        q: 'Как соотносятся концентрации электронов и дырок в чистом (собственном) полупроводнике и какова величина его собственной проводимости при комнатной температуре?',
                        options: [
                            { text: 'В чистом полупроводнике число высвободившихся электронов равно числу образующихся дырок, а общее их число при комнатной температуре невелико, поэтому собственная электропроводность полупроводников мала', correct: true },
                            { text: 'В чистом полупроводнике число дырок всегда вдвое больше числа свободных электронов, а собственная проводимость сопоставима с проводимостью металлов', correct: false },
                            { text: 'При комнатной температуре в чистом полупроводнике полностью отсутствует тепловая генерация пар «электрон — дырка»', correct: false },
                            { text: 'Собственная электропроводность полупроводника не изменяется при изменении температуры от −273 °C до комнатной', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 3,
                topic: '1_1_2 • Легирование, примеси n- и p-типа и образование p-n-перехода',
                variants: [
                    {
                        q: 'Какими примесями легируют полупроводники для получения n- и p-типа проводимости и какие примеси называют донорными и акцепторными?',
                        options: [
                            { text: 'Примеси V группы (мышьяк As, фосфор P, сурьма Sb) имеют 5 валентных электронов, дают избыток электронов и создают электронную проводимость n-типа (основные носители — электроны; примесь донорная). Примеси III группы (индий In, бор B, алюминий Al) имеют 3 валентных электрона, дают недостаток электронов (дырки) и создают дырочную проводимость p-типа (основные носители — дырки; примесь акцепторная)', correct: true },
                            { text: 'Элементы III группы (бор, индий, алюминий) являются донорными и создают проводимость n-типа, а элементы V группы — акцепторными и создают p-тип', correct: false },
                            { text: 'В полупроводнике p-типа основными носителями заряда являются электроны, а в n-типа — дырки', correct: false },
                            { text: 'Легирование полупроводников элементами III и V групп снижает их электропроводность до уровня изолятора', correct: false }
                        ]
                    },
                    {
                        q: 'Как образуется p-n-переход в монокристалле полупроводника, почему возникает обеднённый слой и что такое потенциальный барьер?',
                        options: [
                            { text: 'При легировании одной стороны монокристалла примесью p-типа, а другой — n-типа дырки диффундируют в n-область, а электроны из n-области — в p-область; область p приобретает небольшой отрицательный заряд, область n — положительный. В тонком слое носители рекомбинируют, образуя обеднённый слой с малым числом свободных носителей — потенциальный барьер, препятствующий диффузии в состоянии динамического равновесия', correct: true },
                            { text: 'Обеднённый слой заполнен высокой концентрацией свободных электронов и дырок и ускоряет их взаимную диффузию без барьера', correct: false },
                            { text: 'При образовании p-n-перехода область p заряжается положительно, а область n — отрицательно из-за ухода дырок в n-область', correct: false },
                            { text: 'Динамическое равновесие в p-n-переходе невозможно при отсутствии внешнего источника питания', correct: false }
                        ]
                    },
                    {
                        q: 'Что происходит с обеднённым слоем и потенциальным барьером при прямом и обратном смещении p-n-перехода и откуда берётся ток утечки?',
                        options: [
                            { text: 'При прямом смещении (плюс на p / анод, минус на n / катод) толщина обеднённого слоя и потенциальный барьер уменьшаются, и ток экспоненциально растёт до компенсации барьера, ограничиваясь сопротивлением полупроводника. При обратном смещении барьер растёт, основные носители блокируются, но через переход проходит малый обратный ток (ток утечки) за счёт неосновных носителей, генерации пар при нагреве/радиации/дефектах и поверхностных токов утечки (особенно в кремнии при загрязнении поверхности)', correct: true },
                            { text: 'При обратном смещении потенциальный барьер исчезает, основные носители свободно проходят через переход, а прямой ток равен нулю', correct: false },
                            { text: 'Ток утечки не зависит от температуры и вызван только движением основных носителей заряда', correct: false },
                            { text: 'Поверхностные токи утечки не играют роли в кремниевых приборах, а при прямом смещении барьер всегда увеличивается', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 4,
                topic: '1_2_2 • Устройство диода, анод/катод, эмиттер/база и условное обозначение',
                variants: [
                    {
                        q: 'Что представляет собой полупроводниковый диод, как называются его электроды и области несимметричного p-n-перехода?',
                        options: [
                            { text: 'Полупроводниковый диод — двухполюсный прибор с одним p-n-переходом: электрод к p-области называют анодом, к n-области — катодом. В несимметричных p-n-переходах область с высокой концентрацией примеси называют эмиттером (им может быть катод или анод), а область с низкой концентрацией — базой, имеющей значительно большее объёмное сопротивление, чем эмиттер', correct: true },
                            { text: 'Полупроводниковый диод — трёхполюсный прибор с двумя p-n-переходами; анод подключают к n-области, а база всегда имеет меньшее объёмное сопротивление, чем эмиттер', correct: false },
                            { text: 'В несимметричном p-n-переходе концентрация примеси в обеих областях одинакова, а эмиттером может быть только анод', correct: false },
                            { text: 'Катодом называют электрод, подключённый к p-области, а анодом — к n-области', correct: false }
                        ]
                    },
                    {
                        q: 'Как устроено условное графическое обозначение полупроводникового диода, при какой полярности течёт прямой ток и как движутся дырки и электроны?',
                        options: [
                            { text: 'В УГО треугольник является анодом, чёрточка — катодом; прямой ток течёт, когда потенциал анода выше потенциала катода, поэтому треугольник указывает условное направление прямого тока. В этом направлении движутся дырки, а электроны движутся в противоположном направлении', correct: true },
                            { text: 'В УГО чёрточка является анодом, треугольник — катодом; при прямом токе электроны движутся от анода к катоду, а дырки — наоборот', correct: false },
                            { text: 'Прямой ток через диод течёт только тогда, когда потенциал катода выше потенциала анода', correct: false },
                            { text: 'Треугольник в УГО диода показывает направление движения электронов при обратном смещении', correct: false }
                        ]
                    },
                    {
                        q: 'Каковы особенности масштаба по оси тока на ВАХ диода и в чём проявляется выпрямляющее свойство p-n-перехода?',
                        options: [
                            { text: 'На ВАХ диода при переходе через начало координат масштаб по оси тока резко меняется: прямой ток обычно измеряют в миллиамперах, а обратный — в микроамперах. При прямом включении течёт большой ток, а при обратном при |U| < |U_{обр}| ток крайне мал, поэтому диод действует как выпрямитель', correct: true },
                            { text: 'На ВАХ диода прямой ток измеряют в микроамперах, а обратный — в амперах, причём при малом обратном напряжении ток больше прямого', correct: false },
                            { text: 'Масштаб по оси тока на ВАХ диода всегда строго одинаков в положительной и отрицательной полуплоскостях', correct: false },
                            { text: 'Диод пропускает большой ток в обратном направлении при |U| < |U_{обр}| и запирается при прямом напряжении', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 5,
                topic: '1_2_2 • Технологии изготовления и типы диодов (точечные, плоскостные, диффузные)',
                variants: [
                    {
                        q: 'Какие технологические способы создания p-n-перехода указаны в материале и каково общее свойство всех типов переходов?',
                        options: [
                            { text: 'Переходы создают сплавлением (сплавные диоды), диффузией примеси в полупроводник (диффузионные диоды), эпитаксией — ориентированным ростом одного кристалла на поверхности другого (эпитаксиальные диоды) и др.; переходы бывают симметричными/несимметричными, резкими/плавными, плоскостными/точечными. Общее свойство всех типов — несимметричная электропроводность (пропускание тока в одном направлении и непропускание в другом)', correct: true },
                            { text: 'Эпитаксия — это метод механического шлифования контакта без изменения кристаллической структуры; симметричные переходы проводят ток одинаково в обе стороны', correct: false },
                            { text: 'Сплавление и диффузия применяются только для создания вакуумных приборов и не дают выпрямляющего эффекта', correct: false },
                            { text: 'Несимметричная электропроводность свойственна только точечным диодам и отсутствует у плоскостных', correct: false }
                        ]
                    },
                    {
                        q: 'Как устроены точечные диоды, какова их ёмкость, время переключения, предельный ток и базовый материал?',
                        options: [
                            { text: 'Точечный диод образуется в контакте небольшой полупроводниковой пластины и острия металлической проволоки (линейные размеры перехода меньше его ширины). Имеет малую ёмкость перехода (менее 1 пФ), время переключения — десятки наносекунд, работает вплоть до СВЧ, допустимый ток — до 20 мА, обычно выполняется на основе германия', correct: true },
                            { text: 'Точечный диод имеет ёмкость десятки пикофарад, работает не выше десятков килогерц и выдерживает токи до сотен ампер', correct: false },
                            { text: 'У точечного диода линейные размеры перехода во много раз больше его ширины, а ёмкость превышает 100 пФ', correct: false },
                            { text: 'Точечные диоды не применяются выше звуковых частот из-за большой ёмкости контакта острия', correct: false }
                        ]
                    },
                    {
                        q: 'Чем отличаются плоскостные сплавные и диффузные диоды по конструкции, ёмкости, быстродействию, токам и частотным свойствам?',
                        options: [
                            { text: 'Плоскостные сплавные диоды имеют плоский переход с площадью намного больше ширины перехода, большую ёмкость (десятки пФ), ограничение по частоте (не выше десятков кГц) и допустимые токи от десятков мА до сотен А. Диффузные диоды получают диффузией примеси из газообразной, жидкой или твёрдой фазы; они имеют малую собственную ёмкость и малую постоянную времени (до наносекунд)', correct: true },
                            { text: 'Плоскостные сплавные диоды имеют ёмкость менее 1 пФ и работают до СВЧ, а диффузные — только на постоянном токе', correct: false },
                            { text: 'Допустимый ток плоскостных сплавных диодов не превышает 20 мА, а время переключения диффузных — десятки секунд', correct: false },
                            { text: 'Диффузные диоды изготавливают только с использованием примесей в твёрдой фазе и без участия газовой или жидкой фаз', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 6,
                topic: '1_2_2 • Выпрямительные схемы: однополупериодный и мостовой выпрямители с конденсатором',
                variants: [
                    {
                        q: 'Как работает однополупериодный выпрямитель без конденсатора и со сглаживающим конденсатором на нагрузке?',
                        options: [
                            { text: 'В однополупериодном выпрямителе диод пропускает одну полуволну переменного напряжения и задерживает другую (на выходе однополярные импульсы). При добавлении сглаживающего конденсатора параллельно нагрузке во время положительного импульса напряжение питает нагрузку и заряжает конденсатор, а при спаде/окончании импульса конденсатор отдаёт энергию, сглаживая скачки; чем больше ёмкость, тем ближе напряжение к постоянному', correct: true },
                            { text: 'В однополупериодном выпрямителе диод пропускает обе полуволны с одинаковой полярностью, а конденсатор увеличивает пульсации до двойной амплитуды', correct: false },
                            { text: 'Сглаживающий конденсатор заряжается только во время закрытого состояния диода от источника нагрузки', correct: false },
                            { text: 'Увеличение ёмкости сглаживающего конденсатора делает выходное напряжение более импульсным и прерывистым', correct: false }
                        ]
                    },
                    {
                        q: 'Как работает классический диодный мост (VD1–VD4) при смене полярности входного переменного напряжения и как изменяется частота пульсаций?',
                        options: [
                            { text: 'В диодном мосту при одной полярности входного напряжения одна пара диодов открыта (в прямом включении), а другая закрыта; при смене полярности пары меняются местами — открывается вторая пара, а первая закрывается. Обе полуволны поступают на выход в одной полярности, а частота пульсаций увеличивается вдвое (сглаживающий конденсатор C1 уменьшает пульсации, которые дополнительно убираются фильтрами)', correct: true },
                            { text: 'В диодном мосту при смене полярности все четыре диода открываются одновременно, вызывая короткое замыкание вторичной обмотки', correct: false },
                            { text: 'Диодный мост срезает отрицательную полуволну так же, как однополупериодный выпрямитель, и не меняет частоту пульсаций', correct: false },
                            { text: 'Частота пульсаций на выходе двухполупериодного мостового выпрямителя в два раза меньше частоты входного напряжения', correct: false }
                        ]
                    },
                    {
                        q: 'Почему одного сглаживающего конденсатора при сетевой частоте 50 Гц бывает недостаточно для получения идеального постоянного напряжения и зачем применяют мостовую схему?',
                        options: [
                            { text: 'Частота переменного тока в сети низкая (50 Гц) и строго фиксирована, а установка только сглаживающих конденсаторов имеет ограничения; мостовая схема из четырёх диодов позволяет использовать обе полуволны и удвоить частоту импульсного однополярного напряжения перед сглаживанием и фильтрацией', correct: true },
                            { text: 'Частота в бытовой розетке легко регулируется внешними факторами, а конденсатор полностью заменяет трансформатор', correct: false },
                            { text: 'Мостовой выпрямитель снижает частоту выходных пульсаций до 25 Гц, что облегчает фильтрацию', correct: false },
                            { text: 'В двухполупериодном выпрямителе сглаживающий конденсатор не требуется даже при высоких требованиях к пульсациям', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 7,
                topic: '1_2_2 • Сопротивления, проводимость и крутизна ВАХ диода (формулы)',
                variants: [
                    {
                        q: 'Какими формулами задаются прямое и обратное статические сопротивления диода постоянному току и как они соотносятся с дифференциальными?',
                        options: [
                            { text: 'Статические сопротивления постоянному току в рабочей точке: r_{пр} = U_{пр 0} / I_{пр 0} и r_{обр} = U_{обр 0} / I_{обр 0}. В зависимости от положения рабочей точки на ВАХ статическое сопротивление может быть меньше, равно или больше дифференциального; статическое сопротивление всегда положительно, а дифференциальное может быть и отрицательным', correct: true },
                            { text: 'Статические сопротивления определяются как r_{пр} = I_{пр 0} / U_{пр 0} и всегда меньше дифференциального сопротивления', correct: false },
                            { text: 'Дифференциальное сопротивление диода никогда не бывает отрицательным ни на каком участке ВАХ', correct: false },
                            { text: 'Статическое сопротивление может быть отрицательным в области прямого смещения при малых токах', correct: false }
                        ]
                    },
                    {
                        q: 'Какими формулами определяются прямое и обратное дифференциальные сопротивления диода по переменному току?',
                        options: [
                            { text: 'Прямое и обратное дифференциальные сопротивления (сопротивления по переменному току, в Ом) выражаются отношениями приращений: r_{диф.пр} = ΔU_{пр} / ΔI_{пр} и r_{диф.обр} = ΔU_{обр} / ΔI_{обр}', correct: true },
                            { text: 'Дифференциальные сопротивления равны r_{диф.пр} = ΔI_{пр} / ΔU_{пр} и r_{диф.обр} = ΔI_{обр} / ΔU_{обр}', correct: false },
                            { text: 'Дифференциальное сопротивление по переменному току равно произведению ΔU_{пр} · ΔI_{пр}', correct: false },
                            { text: 'Обратное дифференциальное сопротивление определяется как r_{диф.обр} = U_{обр 0} / ΔI_{пр}', correct: false }
                        ]
                    },
                    {
                        q: 'Какими формулами задаются прямая и обратная проводимости G_{пр}, G_{обр} и крутизна ВАХ S_{пр}, S_{обр} диода?',
                        options: [
                            { text: 'Прямая и обратная проводимости в рабочей точке: G_{пр} = I_{пр 0} / U_{пр 0} и G_{обр} = I_{обр 0} / U_{обр 0} (в материале указаны единицы [См]). Крутизна ВАХ при прямом и обратном подключении: S_{пр} = ΔI_{пр} / ΔU_{пр} и S_{обр} = ΔI_{обр} / ΔU_{обр}', correct: true },
                            { text: 'Проводимость равна G_{пр} = U_{пр 0} / I_{пр 0}, а крутизна ВАХ равна S_{пр} = ΔU_{пр} / ΔI_{пр}', correct: false },
                            { text: 'Крутизна прямой ветви ВАХ определяется выражением S_{пр} = I_{пр 0} · ΔU_{пр}', correct: false },
                            { text: 'Обратная проводимость G_{обр} не зависит от обратного тока и обратного напряжения в рабочей точке', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 8,
                topic: '1_2_2 • Сравнение Ge и Si диодов, влияние температуры и виды пробоя',
                variants: [
                    {
                        q: 'Чем различаются ВАХ и свойства германиевых (Ge) и кремниевых (Si) выпрямительных диодов одинаковой конструкции?',
                        options: [
                            { text: 'У германиевых диодов большой обратный ток, поэтому почти сразу наступает тепловой пробой, разрушающий кристалл; у кремниевых обратный ток мал и сначала возникает электрический пробой. Прямой ток одинаковой величины у кремниевого диода достигается при большем прямом напряжении, поэтому при равных токах мощность в германиевом диоде меньше и крутизна его ВАХ больше, чем у кремниевого', correct: true },
                            { text: 'У кремниевых диодов при том же прямом токе падение напряжения меньше, чем у германиевых, а тепловой пробой наступает раньше электрического', correct: false },
                            { text: 'Крутизна ВАХ у кремниевых диодов всегда больше, чем у германиевых, из-за меньшего прямого напряжения', correct: false },
                            { text: 'Германиевые и кремниевые диоды одинаковой конструкции имеют полностью совпадающие ВАХ во всём диапазоне токов и напряжений', correct: false }
                        ]
                    },
                    {
                        q: 'Как температура влияет на ВАХ полупроводникового диода и почему обратный ток при нагреве растёт быстрее прямого?',
                        options: [
                            { text: 'При повышении температуры усиливается генерация пар носителей заряда, концентрация носителей растёт и проводимость увеличивается (например, при переходе от 20 °C к 50 °C). Обратный ток при нагреве растёт быстрее прямого, поскольку прямой ток обусловлен примесной проводимостью, а концентрация примесей от температуры не зависит', correct: true },
                            { text: 'При нагревании диода обратный ток уменьшается, а прямой ток растёт значительно быстрее обратного из-за роста концентрации примесей', correct: false },
                            { text: 'Температура не влияет на обратный ток диода и изменяет только порог электрического пробоя', correct: false },
                            { text: 'При повышении температуры проводимость полупроводника падает из-за уменьшения числа пар «электрон — дырка»', correct: false }
                        ]
                    },
                    {
                        q: 'В чём отличие электрического пробоя (участок а-б-в) от теплового пробоя (участок в-г) на ВАХ диода и каков механизм теплового пробоя?',
                        options: [
                            { text: 'Электрический пробой (участок а-б-в) обратим: ток резко растёт при практически неизменном напряжении и без разрушения структуры, а при снижении напряжения работоспособность восстанавливается (используется в стабилитронах). Тепловой пробой (участок в-г) необратим и разрушает структуру p-n-перехода: тепловыделение от обратного тока превышает теплоотвод, температура растёт, сопротивление падает, ток растёт и вызывает перегрев и разрушение', correct: true },
                            { text: 'Тепловой пробой обратим при уменьшении обратного напряжения, а электрический пробой всегда необратимо разрушает кристалл', correct: false },
                            { text: 'При тепловом пробое теплоотвод от p-n-перехода превышает выделение тепла, а обратное напряжение при этом резко возрастает', correct: false },
                            { text: 'Электрический пробой безопасен для обычных выпрямительных диодов даже без ограничения тока в цепи', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 9,
                topic: '1_3_2 • Стабилитроны, стабисторы, варикапы и туннельные диоды',
                variants: [
                    {
                        q: 'Что такое стабилитрон и стабистор, на каком участке ВАХ они работают и для чего применяется симметричный стабилитрон?',
                        options: [
                            { text: 'Стабилитрон — диод с точно заданным обратным пробивным напряжением, слабо зависящим от тока, работающий в режиме электрического пробоя (с ограничением тока в цепи). Стабистор — диод, напряжение на котором в области прямого смещения слабо зависит от тока в заданном диапазоне и используется для стабилизации напряжения. Симметричный стабилитрон применяют в схемах двуполярной стабилизации напряжения', correct: true },
                            { text: 'Стабилитрон стабилизирует напряжение на прямой ветви ВАХ, а стабистор работает в режиме необратимого теплового пробоя', correct: false },
                            { text: 'Симметричный стабилитрон предназначен только для однополярного выпрямления переменного тока без стабилизации', correct: false },
                            { text: 'Стабилитрон не требует ограничения тока в режиме пробоя и работает на начальном участке обратной ветви без пробоя', correct: false }
                        ]
                    },
                    {
                        q: 'На чём основана работа варикапа, как изменяется его ёмкость при росте обратного напряжения и что является его основной характеристикой?',
                        options: [
                            { text: 'Варикап работает за счёт зависимости барьерной ёмкости p-n-перехода от обратного напряжения: при росте обратного напряжения электроны отталкиваются в глубь n-области, обеднённый слой (аналог плоского конденсатора) расширяется, и ёмкость уменьшается до достижения предела, ограниченного толщиной базы (дальше не меняется). Основная характеристика — вольт-фарадная характеристика (зависимость ёмкости от обратного напряжения)', correct: true },
                            { text: 'При росте обратного напряжения обеднённый слой варикапа сжимается, а его ёмкость неограниченно возрастает даже после перекрытия всей базы', correct: false },
                            { text: 'Основная характеристика варикапа — вольт-амперная характеристика в режиме теплового пробоя', correct: false },
                            { text: 'Варикапы применяют для стабилизации постоянного напряжения в режиме электрического пробоя', correct: false }
                        ]
                    },
                    {
                        q: 'Что характерно для ВАХ туннельного диода (области 1, 2 и 3) и для каких целей применяют туннельные диоды?',
                        options: [
                            { text: 'У туннельного диода за счёт туннельного эффекта на прямой ветви ВАХ в области 1 ток растёт, в области 2 появляется участок с отрицательным дифференциальным сопротивлением, а в области 3 прибор полностью выходит из пробоя и ведёт себя как обычный диод. По назначению туннельные диоды делят на усилительные, генераторные и переключающие', correct: true },
                            { text: 'Отрицательное дифференциальное сопротивление у туннельного диода находится в области 3 на обратной ветви ВАХ', correct: false },
                            { text: 'В области 2 туннельный диод ведёт себя как линейный резистор с постоянным положительным сопротивлением', correct: false },
                            { text: 'Туннельные диоды используют исключительно как источники видимого света в индикаторах', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 10,
                topic: '1_3_2 • Диоды Шоттки, обращённые, излучающие, фотодиоды и оптроны',
                variants: [
                    {
                        q: 'В чём особенности диода Шоттки (переход металл — полупроводник) по сравнению с обычным кремниевым p-n-диодом и где он применяется?',
                        options: [
                            { text: 'Диод Шоттки имеет переход металл — полупроводник (проводит от металлического анода к полупроводниковому катоду); в нём отсутствует инжекция неосновных носителей и накопление зарядов в базе, так как ток создают электроны из кремния в металл. Поэтому у него намного меньше время переключения и меньше прямое напряжение, чем у обычного кремниевого p-n-перехода; применяется в логике ТТЛШ, высокочастотных выпрямителях и др.', correct: true },
                            { text: 'У диода Шоттки сильное накопление неосновных носителей в базе и большее прямое падение напряжения, чем у кремниевого p-n-диода', correct: false },
                            { text: 'Диод Шоттки не проводит ток от металлического анода к полупроводниковому катоду и применяется только в сетях 50 Гц', correct: false },
                            { text: 'Время переключения диода Шоттки значительно больше, чем у обычного низкочастотного кремниевого диода', correct: false }
                        ]
                    },
                    {
                        q: 'Чем отличается обращённый диод и каков принцип действия и применение излучающих диодов (светодиодов, ИК-диодов, лазерных) и фотодиодов?',
                        options: [
                            { text: 'У обращённого диода за счёт туннельного эффекта проводимость при обратном напряжении намного больше, чем при прямом. Излучающие диоды испускают кванты энергии из p-n-перехода (светодиоды — видимый свет, цвет зависит от материалов перехода, экономнее ламп накаливания и служат более 10 лет; лазерные — когерентный узкополосный свет; ИК-диоды — инфракрасное излучение для ПДУ, оптоволокна, камер, датчиков, терапии). Фотодиоды используют внутренний фотоэффект — генерацию свободных носителей под действием света', correct: true },
                            { text: 'Обращённый диод имеет гораздо большую проводимость при прямом напряжении, а фотодиод работает за счёт внешнего термоэмиссионного эффекта', correct: false },
                            { text: 'Цвет свечения светодиода не зависит от полупроводниковых материалов перехода, а срок его службы меньше, чем у ламп накаливания', correct: false },
                            { text: 'ИК-диоды излучают видимый синий свет и не применяются в системах связи и датчиках', correct: false }
                        ]
                    },
                    {
                        q: 'Что такое оптрон (оптопара), какую функцию он выполняет, из каких элементов состоит в диодном варианте и в каких режимах работает фотоприёмник?',
                        options: [
                            { text: 'Оптрон — прибор с источником и приёмником излучения в одном корпусе (оптическая, электрическая или обе связи), обеспечивающий гальваническую развязку (например, в медоборудовании для снижения риска поражения током). В диодном оптроне источник — светодиод из арсенида галлия, приёмник — кремниевый фотодиод; излучающий диод смещён прямо, а фотодиод работает в прямом (фотогенератор) или обратном (фотопреобразователь) включении, часто в ИК-области для лучшего КПД; используется для цифровых/аналоговых сигналов и как электронный ключ', correct: true },
                            { text: 'Оптрон объединяет два резистора без оптической связи и не обеспечивает гальванической развязки между цепями', correct: false },
                            { text: 'В диодном оптроне излучающий диод включают только в обратном направлении пробоя, а КПД максимален только в ультрафиолете', correct: false },
                            { text: 'Оптроны непригодны для передачи аналоговых сигналов и не могут работать в качестве электронных ключей', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 11,
                topic: '1_4 • Система обозначения диодов (ОСТ 11336.919-81) и расчёт рабочего режима',
                variants: [
                    {
                        q: 'Как расшифровываются элементы буквенно-цифровой маркировки диодов (на примере КД208А по ОСТ 11336.919-81)?',
                        options: [
                            { text: '1-й элемент (буква/цифра) — материал: Г(1) германий, К(2) кремний, А(3) галлий и соединения, И(4) индий и соединения; 2-й элемент (буква) — назначение/подкласс: Д — выпрямительный, В — варикап, И — туннельный/обращённый, С — стабилитрон/стабистор, Л — излучающий; 3-й элемент (цифра) — эксплуатационные признаки (для Д: 1 — до 300 мА, 2 — до 10 А, 3 — свыше 10 А, 4–9 — импульсные); 4-й элемент (2–3 цифры) — порядковый номер разработки (для стабилитрона — напряжение стабилизации в десятых долях В); 5-й элемент (буква) — группа по параметрам', correct: true },
                            { text: '1-й элемент обозначает ток в амперах, 2-й — материал корпуса, 3-й — год выпуска, а 4-й — цвет выводов', correct: false },
                            { text: 'Буква К в начале обозначения всегда означает германий, а цифра 2 в группе Д — ток свыше 100 А', correct: false },
                            { text: 'Четвёртый элемент у стабилитрона задаёт напряжение стабилизации в целых вольтах, а пятый — тип корпуса', correct: false }
                        ]
                    },
                    {
                        q: 'Почему расчёт рабочего режима диода с нагрузкой (источник E, диод VD1, резистор R_н) выполняют графически и как строится нагрузочная прямая?',
                        options: [
                            { text: 'Из-за нелинейности сопротивления диода, изменяющегося с изменением тока, расчёт выполняют графически: по уравнению цепи находят точки пересечения нагрузочной прямой с осями координат (при токе i = 0 напряжение на диоде u₁ = E, при u₁ = 0 ток i = E / R_н) и находят рабочую точку (i₁, u₁) на пересечении нагрузочной прямой с ВАХ диода (при этом u_R = E − u₁)', correct: true },
                            { text: 'Сопротивление диода постоянно, поэтому расчёт ведут только аналитически по закону Ома i = E / R_н, а точка пересечения с осью токов равна E · R_н', correct: false },
                            { text: 'Нагрузочная прямая пересекает ось напряжений в точке E / R_н, а ось токов — в точке E', correct: false },
                            { text: 'При графическом расчёте рабочая точка лежит на пересечении оси абсцисс с ВАХ при u₁ = 0', correct: false }
                        ]
                    },
                    {
                        q: 'Как правильно соединять диоды последовательно и параллельно при превышении предельных значений напряжения или тока одного диода?',
                        options: [
                            { text: 'При последовательном соединении для выравнивания обратных напряжений диоды шунтируют одинаковыми резисторами R_ш меньше наименьшего обратного сопротивления диодов, но не слишком малыми (чтобы не ухудшить выпрямление). При параллельном соединении (обычно не более 3 диодов) ставят уравнительные резисторы R_у (в десятые доли или единицы Ом подбирают по току; при большом R_у падает КПД из-за потерь напряжения) либо подбирают диоды с близкими характеристиками', correct: true },
                            { text: 'При параллельном соединении диодов резисторы R_у не нужны даже при большом разбросе ВАХ, а последовательно соединяют без шунтирующих резисторов', correct: false },
                            { text: 'Шунтирующие резисторы R_ш при последовательном соединении берут в тысячи раз больше обратного сопротивления диодов', correct: false },
                            { text: 'Увеличение уравнительного сопротивления R_у при параллельном включении повышает КПД и не создаёт падения напряжения', correct: false }
                        ]
                    }
                ]
            }
        ]
    },

    {
        id: 'part2_par2_transistors_thyristors',
        badge: 'Часть II • § 2 (2_1_2–2_7)',
        title: 'Транзисторы (биполярные и полевые) и тиристоры',
        description: 'Теоретические вопросы по второму параграфу второй части схемотехники (2_1_2–2_7) с 3 вариантами в каждом вопросе, аккуратным оформлением формул и без знаков доллара.',
        available: true,
        questions: [
            {
                id: 1,
                topic: '2_1_2 • Общие понятия, биполярные и полевые транзисторы, технологии',
                variants: [
                    {
                        q: 'Чем различаются биполярный и полевой транзисторы по носителям заряда и способу управления в выходной цепи?',
                        options: [
                            { text: 'В биполярном участвуют носители обоих знаков и управление идёт током, а в полевом — носители одного знака и управление полем/напряжением', correct: true },
                            { text: 'В биполярном участвуют только дырки и управление идёт напряжением, а в полевом — носители обоих знаков и управление током', correct: false },
                            { text: 'Биполярный управляется напряжением коллектора, а полевой — током через диэлектрик затвора', correct: false },
                            { text: 'Полевой всегда имеет два p-n-перехода и управляется током истока, а биполярный — напряжением базы', correct: false }
                        ]
                    },
                    {
                        q: 'В чём состоит ключевая конструктивная особенность планарных транзисторов среди других технологий их изготовления?',
                        options: [
                            { text: 'Переходы формируются диффузией через окно в защитном слое, а выводы всех областей лежат в одной плоскости', correct: true },
                            { text: 'Переходы формируются гальваническим осаждением без защитного слоя, а выводы разнесены по торцам кристалла', correct: false },
                            { text: 'Применяется только механическая шлифовка кристалла без диффузии примесей в приповерхностный слой', correct: false },
                            { text: 'Выводы располагаются в разных взаимно перпендикулярных плоскостях на эпитаксиальной подложке', correct: false }
                        ]
                    },
                    {
                        q: 'Где преобладают биполярные транзисторы и где — полевые в современной электронной технике?',
                        options: [
                            { text: 'Биполярные преобладают в аналоговой технике, а полевые — в цифровой технике и составе микросхем', correct: true },
                            { text: 'Полевые преобладают в мощной аналоговой технике, а биполярные — в процессорах и памяти СБИС', correct: false },
                            { text: 'Биполярные используют исключительно в цифровых счётчиках, а полевые — только в сетевых выпрямителях', correct: false },
                            { text: 'Оба типа применяются строго поровну во всех цифровых и аналоговых устройствах без исключений', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 2,
                topic: '2_1_2 • Система обозначения транзисторов',
                variants: [
                    {
                        q: 'Что обозначают первый и второй элементы в буквенно-цифровом обозначении транзисторов?',
                        options: [
                            { text: 'Первый — исходный материал (как у диодов), второй — тип транзистора (Т — биполярный, П — полевой)', correct: true },
                            { text: 'Первый — тип корпуса, второй — частотный диапазон работы полупроводникового кристалла', correct: false },
                            { text: 'Первый — порядковый номер разработки, второй — группа по электрическим параметрам', correct: false },
                            { text: 'Первый — всегда цифра 2 для кремния, второй — буква мощности и частоты', correct: false }
                        ]
                    },
                    {
                        q: 'Каким цифрам третьего элемента соответствует транзистор средней мощности и большой частоты?',
                        options: [
                            { text: 'Цифре 6', correct: true },
                            { text: 'Цифре 3', correct: false },
                            { text: 'Цифре 9', correct: false },
                            { text: 'Цифре 1', correct: false }
                        ]
                    },
                    {
                        q: 'Что означает буква С в конце обозначения транзистора, например 2Т9147АС?',
                        options: [
                            { text: 'Транзисторную сборку (набор транзисторов в общем корпусе)', correct: true },
                            { text: 'Силовой корпус с встроенным радиатором воздушного охлаждения', correct: false },
                            { text: 'Сверхвысокочастотный прибор с изолированным затвором', correct: false },
                            { text: 'Седьмую модернизацию базовой электрической схемы', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 3,
                topic: '2_2_2 • Устройство, структура, частотная классификация и 4 режима биполярного транзистора',
                variants: [
                    {
                        q: 'Почему на практике чаще применяют биполярные транзисторы структуры n-p-n, чем p-n-p?',
                        options: [
                            { text: 'В кремнии электроны обладают большей подвижностью, чем дырки', correct: true },
                            { text: 'В кремнии дырки обладают большей подвижностью, чем электроны', correct: false },
                            { text: 'У транзисторов p-n-p отсутствует коллекторный переход при работе на постоянном токе', correct: false },
                            { text: 'Транзисторы p-n-p нельзя включать по схеме с общим эмиттером', correct: false }
                        ]
                    },
                    {
                        q: 'Какому частотному диапазону соответствуют высокочастотные транзисторы по классификации в материале?',
                        options: [
                            { text: 'От 30 МГц до 300 МГц', correct: true },
                            { text: 'Менее 3 МГц', correct: false },
                            { text: 'От 3 МГц до 30 МГц', correct: false },
                            { text: 'Свыше 300 МГц', correct: false }
                        ]
                    },
                    {
                        q: 'Как смещены эмиттерный и коллекторный p-n-переходы биполярного транзистора в активном режиме?',
                        options: [
                            { text: 'Эмиттерный переход смещён в прямом направлении, а коллекторный — в обратном', correct: true },
                            { text: 'Оба p-n-перехода смещены в прямом направлении', correct: false },
                            { text: 'Оба p-n-перехода смещены в обратном направлении', correct: false },
                            { text: 'Эмиттерный переход смещён в обратном направлении, а коллекторный — в прямом', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 4,
                topic: '2_2_2 • Инжекция, экстракция, соотношения токов, отсечка, насыщение и инверсный режим',
                variants: [
                    {
                        q: 'Что называется экстракцией зарядов в биполярном транзисторе?',
                        options: [
                            { text: 'Переход носителей заряда из области, где они были неосновными, в область, где становятся основными', correct: true },
                            { text: 'Переход носителей заряда из области, где они были основными, в область, где становятся неосновными', correct: false },
                            { text: 'Восстановление ковалентных связей при рекомбинации электронов и дырок в базе', correct: false },
                            { text: 'Тепловая генерация пар носителей в обеднённом слое закрытого перехода', correct: false }
                        ]
                    },
                    {
                        q: 'Какой формулой связан ток коллектора I_к с током базы I_б в активном режиме?',
                        options: [
                            { text: 'I_к = [α / (1 − α)]·I_б = β·I_б', correct: true },
                            { text: 'I_к = [(1 − α) / α]·I_б = β·I_б', correct: false },
                            { text: 'I_к = (1 + α)·I_б = β·I_б', correct: false },
                            { text: 'I_к = (1 − β)·I_б', correct: false }
                        ]
                    },
                    {
                        q: 'Каким условиям соответствует режим отсечки биполярного транзистора?',
                        options: [
                            { text: 'U_бэ < 0,6 В (для кремниевых транзисторов) или I_б = 0', correct: true },
                            { text: 'U_бэ > 0,6 В и оба перехода открыты в прямом направлении', correct: false },
                            { text: 'U_кб < −0,4 В при большом токе базы в режиме насыщения', correct: false },
                            { text: 'Эмиттерный переход закрыт обратно, а коллекторный открыт прямо', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 5,
                topic: '2_2_2 • Схемы включения (ОЭ, ОБ, ОК) и характеристики биполярного транзистора',
                variants: [
                    {
                        q: 'Какая схема включения биполярного транзистора часто называется эмиттерным повторителем?',
                        options: [
                            { text: 'Схема с общим коллектором (ОК)', correct: true },
                            { text: 'Схема с общей базой (ОБ)', correct: false },
                            { text: 'Схема с общим эмиттером (ОЭ)', correct: false },
                            { text: 'Схема с инверсным включением переходов', correct: false }
                        ]
                    },
                    {
                        q: 'Какое усиление обеспечивает схема с общим эмиттером согласно описанию и сравнительной таблице?',
                        options: [
                            { text: 'Усиление по напряжению, по току и по мощности', correct: true },
                            { text: 'Только усиление по току при коэффициенте по напряжению меньше 1', correct: false },
                            { text: 'Только усиление по напряжению при коэффициенте по току меньше 1', correct: false },
                            { text: 'Ни по току, ни по напряжению, ни по мощности усиления нет', correct: false }
                        ]
                    },
                    {
                        q: 'Как ведут себя ветви выходной характеристики биполярного транзистора в режиме насыщения?',
                        options: [
                            { text: 'Ток коллектора не зависит от тока базы, и все ветви сливаются в одну', correct: true },
                            { text: 'Ветви идут строго горизонтально и расходятся пропорционально I_б', correct: false },
                            { text: 'Ток коллектора равен нулю при любом напряжении U_кэ', correct: false },
                            { text: 'Ветви лежат ниже кривой I_б = 0 и не зависят от U_кэ', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 6,
                topic: '2_3_2 • Графическое определение рабочей точки и инвертирующий усилитель',
                variants: [
                    {
                        q: 'Чем определяется рабочая точка на входе транзистора в схеме с общим эмиттером при графическом расчёте?',
                        options: [
                            { text: 'Пересечением нагрузочной прямой цепи (R_1, E_1) и входной характеристики I_б = f(U_бэ)', correct: true },
                            { text: 'Пересечением оси тока базы с выходной характеристикой при U_кэ = 0', correct: false },
                            { text: 'Пересечением нагрузочной прямой (R_2, E_2) с осью напряжения U_бэ', correct: false },
                            { text: 'Точкой максимума передаточной характеристики при E_1 = 0', correct: false }
                        ]
                    },
                    {
                        q: 'Каковы координаты рабочей точки при E_1 < 0,6 В (режим отсечки) в рассмотренной схеме с ОЭ?',
                        options: [
                            { text: 'I_к = 0 и U_кэ ≈ E_2', correct: true },
                            { text: 'I_к = E_2 / R_2 и U_кэ = 0', correct: false },
                            { text: 'I_к = I_кн и U_кэ = U_кэ.нас', correct: false },
                            { text: 'I_к = E_1 / R_1 и U_кэ = E_1', correct: false }
                        ]
                    },
                    {
                        q: 'Почему схему усилителя с общим эмиттером при сигнале E_1 = E_0 + E_m·sin(ωt) называют инвертирующим усилителем?',
                        options: [
                            { text: 'Увеличение входного напряжения вызывает уменьшение выходного напряжения', correct: true },
                            { text: 'Увеличение входного напряжения вызывает рост выходного в той же фазе', correct: false },
                            { text: 'На выходе полностью пропадает постоянная составляющая напряжения', correct: false },
                            { text: 'Частота выходного сигнала в два раза ниже частоты входного сигнала', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 7,
                topic: '2_4_2 • Транзистор как четырёхполюсник, h-параметры, схемы замещения и применения',
                variants: [
                    {
                        q: 'Какая система уравнений связывает токи и напряжения транзистора как четырёхполюсника в h-параметрах?',
                        options: [
                            { text: 'U_1 = h_11·I_1 + h_12·U_2; I_2 = h_21·I_1 + h_22·U_2', correct: true },
                            { text: 'I_1 = h_11·U_1 + h_12·I_2; U_2 = h_21·U_1 + h_22·I_2', correct: false },
                            { text: 'U_1 = h_11·U_2 + h_12·I_2; I_2 = h_21·U_2 + h_22·I_1', correct: false },
                            { text: 'U_1 = h_11·I_2 + h_12·U_1; I_2 = h_21·I_2 + h_22·U_1', correct: false }
                        ]
                    },
                    {
                        q: 'Что определяет параметр h_12 и при каком режиме на входе он рассчитывается?',
                        options: [
                            { text: 'Коэффициент внутренней обратной связи; рассчитывается при ΔI_1 = 0 (режим ХХ на входе)', correct: true },
                            { text: 'Входное сопротивление по переменной составляющей; рассчитывается при ΔU_2 = 0 (КЗ на выходе)', correct: false },
                            { text: 'Коэффициент передачи тока; рассчитывается при ΔI_1 = 0 (ХХ на входе)', correct: false },
                            { text: 'Выходную проводимость; рассчитывается при ΔU_2 = 0 (КЗ на выходе)', correct: false }
                        ]
                    },
                    {
                        q: 'Какая формула связывает параметр h_21к схемы ОК с параметром h_21э схемы ОЭ?',
                        options: [
                            { text: 'h_21к = −(1 + h_21э)', correct: true },
                            { text: 'h_21к = 1 − h_21э', correct: false },
                            { text: 'h_21к = h_21э / (1 + h_21э)', correct: false },
                            { text: 'h_21к = 1 / h_21э', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 8,
                topic: '2_5_2 • Классификация полевых транзисторов, МОП-структуры и преимущества перед БТ',
                variants: [
                    {
                        q: 'Какой диэлектрик используется в большинстве случаев в МДП-транзисторах, обусловивший название МОП-транзистор?',
                        options: [
                            { text: 'Двуокись кремния SiO₂', correct: true },
                            { text: 'Нитрид алюминия AlN', correct: false },
                            { text: 'Арсенид галлия GaAs', correct: false },
                            { text: 'Оксид германия GeO₂', correct: false }
                        ]
                    },
                    {
                        q: 'Почему у полевых транзисторов малый уровень собственных шумов по сравнению с биполярными?',
                        options: [
                            { text: 'В переносе тока участвуют заряды только одного знака, что исключает рекомбинационный шум', correct: true },
                            { text: 'Через затвор течёт большой постоянный ток, стабилизирующий тепловые флуктуации', correct: false },
                            { text: 'В канале одновременно рекомбинируют электроны и дырки с высокой частотой', correct: false },
                            { text: 'Входное сопротивление полевого транзистора близко к нулю', correct: false }
                        ]
                    },
                    {
                        q: 'Какая критическая температура разрушения структуры указана для полевых транзисторов в материале?',
                        options: [
                            { text: 'Начиная от +150 °C', correct: true },
                            { text: 'Начиная от +200 °C', correct: false },
                            { text: 'Начиная от +85 °C', correct: false },
                            { text: 'Начиная от +300 °C', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 9,
                topic: '2_5_2 • ПТ с управляющим p-n-переходом: принцип действия, режимы и формулы',
                variants: [
                    {
                        q: 'Как называют напряжение на затворе, при котором запирающий слой полностью перекрывает канал ПТ с управляющим p-n-переходом?',
                        options: [
                            { text: 'Напряжением отсечки (U_отс)', correct: true },
                            { text: 'Пороговым напряжением (U_0)', correct: false },
                            { text: 'Напряжением насыщения (U_нас)', correct: false },
                            { text: 'Номинальным напряжением (U_ном)', correct: false }
                        ]
                    },
                    {
                        q: 'Какой формулой аппроксимируется ток стока I_с в режиме насыщения ПТ с управляющим p-n-переходом?',
                        options: [
                            { text: 'I_с = I_снач·(1 − U_зи / U_отс)²', correct: true },
                            { text: 'I_с = I_снач·(1 + U_зи / U_отс)²', correct: false },
                            { text: 'I_с = 0,5·I_снач·(U_зи − U_отс)', correct: false },
                            { text: 'I_с = I_снач·(U_отс / U_зи)²', correct: false }
                        ]
                    },
                    {
                        q: 'При каком значении напряжения U_зи крутизна характеристики S полевого транзистора максимальна?',
                        options: [
                            { text: 'При U_зи = 0', correct: true },
                            { text: 'При U_зи = U_отс', correct: false },
                            { text: 'При U_зи = 2·U_отс', correct: false },
                            { text: 'При U_зи = U_си', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 10,
                topic: '2_5_2 • МОП-транзисторы с индуцированным каналом, КМОП и динамика размеров',
                variants: [
                    {
                        q: 'Какое напряжение на затворе называют пороговым (U_0) для МОП-транзистора с индуцированным каналом?',
                        options: [
                            { text: 'Напряжение затвора, при котором появляется заметный ток стока', correct: true },
                            { text: 'Напряжение исток-сток, при котором пробивается слой оксида кремния', correct: false },
                            { text: 'Минимальное напряжение питания, при котором ток стока равен начальному', correct: false },
                            { text: 'Напряжение между подложкой и стоком при закороченном затворе', correct: false }
                        ]
                    },
                    {
                        q: 'Какая формула задаёт ток стока I_с МОП-транзистора с индуцированным каналом в области насыщения?',
                        options: [
                            { text: 'I_с = 0,5·b·(U_зи − U_0)²', correct: true },
                            { text: 'I_с = b·(U_зи − U_0)·U_си', correct: false },
                            { text: 'I_с = b·(U_зи + U_0)²', correct: false },
                            { text: 'I_с = 0,5·b·U_си²', correct: false }
                        ]
                    },
                    {
                        q: 'Какие знаки имеют пороговое и рабочие напряжения у p-канального МОП-транзистора по сравнению с n-канальным?',
                        options: [
                            { text: 'Обратную полярность (U_0 < 0, U_зи < 0, U_си < 0)', correct: true },
                            { text: 'Ту же полярность, но удвоенную величину', correct: false },
                            { text: 'Положительное U_0 и отрицательное U_зи', correct: false },
                            { text: 'Отрицательное U_0 и положительное U_си', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 11,
                topic: '2_5_2 • МОП-транзисторы со встроенным каналом',
                variants: [
                    {
                        q: 'Как называют режим МОП-транзистора со встроенным каналом, когда концентрация носителей в канале меньше равновесной?',
                        options: [
                            { text: 'Режимом обеднения', correct: true },
                            { text: 'Режимом обогащения', correct: false },
                            { text: 'Режимом инверсии', correct: false },
                            { text: 'Режимом лавинного пробоя', correct: false }
                        ]
                    },
                    {
                        q: 'Каким выражением определяется начальный ток стока I_снач МОП-транзистора со встроенным каналом?',
                        options: [
                            { text: 'I_снач = μ·C_0·(W / L)·U_0²', correct: true },
                            { text: 'I_снач = 0,5·μ·C_0·(L / W)·U_0', correct: false },
                            { text: 'I_снач = (μ / C_0)·(W·L)·U_0²', correct: false },
                            { text: 'I_снач = μ·C_0·(W / L) / U_0²', correct: false }
                        ]
                    },
                    {
                        q: 'Что обозначает величина W в формуле начального тока МОП-транзистора со встроенным каналом?',
                        options: [
                            { text: 'Ширину канала (протяжённость областей стока и истока)', correct: true },
                            { text: 'Длину канала (расстояние между стоком и истоком)', correct: false },
                            { text: 'Толщину диэлектрического слоя двуокиси кремния', correct: false },
                            { text: 'Удельную ёмкость между затвором и подложкой', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 12,
                topic: '2_6_2 • Рабочая точка ПТ, Y-параметры, схемы замещения и справочные параметры',
                variants: [
                    {
                        q: 'В каких точках нагрузочная прямая выходной цепи усилителя на ПТ (с резистором R_с и источником V_с) пересекает оси координат?',
                        options: [
                            { text: 'На оси тока в точке V_с / R_с и на оси напряжения в точке V_с', correct: true },
                            { text: 'На оси тока в точке V_с и на оси напряжения в точке V_с / R_с', correct: false },
                            { text: 'На оси тока в точке V_с·R_с и на оси напряжения в точке U_зи0', correct: false },
                            { text: 'На оси тока в точке I_снач и на оси напряжения в точке U_отс', correct: false }
                        ]
                    },
                    {
                        q: 'Чему равен параметр Y_21 полевого транзистора в схеме с общим истоком (ОИ)?',
                        options: [
                            { text: 'Y_21 = ΔI_с / ΔU_зи = S при U_си = const (крутизне ПТ)', correct: true },
                            { text: 'Y_21 = ΔI_з / ΔU_зи при U_си = const (входной проводимости)', correct: false },
                            { text: 'Y_21 = ΔI_з / ΔU_си при U_зи = const (проводимости обратной передачи)', correct: false },
                            { text: 'Y_21 = ΔI_с / ΔU_си при U_зи = const (выходной проводимости)', correct: false }
                        ]
                    },
                    {
                        q: 'Какой параметр всегда указывается в справочниках по полевым транзисторам?',
                        options: [
                            { text: 'Крутизна S', correct: true },
                            { text: 'Сопротивление подложки в омах', correct: false },
                            { text: 'Коэффициент усиления по току β', correct: false },
                            { text: 'Напряжение отсечки биполярного перехода', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 13,
                topic: '2_7 • Тиристоры: классификация, устройство динистора и условие включения',
                variants: [
                    {
                        q: 'Сколько слоёв и чередующихся p-n-переходов имеют тиристоры по определению в материале?',
                        options: [
                            { text: 'Четыре и более слоя и три и более чередующихся p-n-перехода', correct: true },
                            { text: 'Три слоя и два чередующихся p-n-перехода', correct: false },
                            { text: 'Два слоя и один p-n-переход', correct: false },
                            { text: 'Ровно три слоя и три p-n-перехода без исключений', correct: false }
                        ]
                    },
                    {
                        q: 'Какое условие необходимо для включения динистора по двухтранзисторной схеме замещения?',
                        options: [
                            { text: '(α_1 + α_2) ≥ 1', correct: true },
                            { text: '(α_1 + α_2) < 1', correct: false },
                            { text: '(α_1 − α_2) = 0', correct: false },
                            { text: '(α_1 · α_2) ≤ 0,5', correct: false }
                        ]
                    },
                    {
                        q: 'Как можно выключить включённый динистор?',
                        options: [
                            { text: 'Понизив ток до значения I_выкл или поменяв полярность напряжения на аноде', correct: true },
                            { text: 'Увеличив прямое напряжение на аноде выше U_вкл', correct: false },
                            { text: 'Подав положительный импульс на управляющий электрод', correct: false },
                            { text: 'Нагрев полупроводниковую структуру выше +200 °C', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 14,
                topic: '2_7 • ВАХ, выключение, эффекты dU/dt и di/dt, симисторы и области применения тиристоров',
                variants: [
                    {
                        q: 'Как изменяется напряжение включения U_вкл тиристора при увеличении тока в цепи управляющего электрода?',
                        options: [
                            { text: 'Снижается', correct: true },
                            { text: 'Увеличивается', correct: false },
                            { text: 'Остаётся строго постоянным', correct: false },
                            { text: 'Становится отрицательным при любом токе', correct: false }
                        ]
                    },
                    {
                        q: 'Чем обусловлен эффект самопроизвольного открытия тиристора при превышении критической скорости dU/dt > dU_крит/dt?',
                        options: [
                            { text: 'Наличием паразитной ёмкости между анодом и управляющим электродом', correct: true },
                            { text: 'Пробоем диэлектрического слоя двуокиси кремния под затвором', correct: false },
                            { text: 'Снижением тока анода ниже тока удержания I_уд', correct: false },
                            { text: 'Рекомбинацией носителей в базовой области при нулевом напряжении', correct: false }
                        ]
                    },
                    {
                        q: 'В какой области тиристоры демонстрируют наибольшую конкурентоспособность в настоящее время?',
                        options: [
                            { text: 'В качестве мощных токовых ключей различного назначения', correct: true },
                            { text: 'В качестве маломощных высокочастотных триггеров и счётчиков', correct: false },
                            { text: 'В качестве элементов оперативной памяти процессоров', correct: false },
                            { text: 'В качестве линейных малошумящих усилителей слабых сигналов', correct: false }
                        ]
                    }
                ]
            }
        ]
    },

    {
        id: 'part2_par3_amplifiers_ics',
        badge: 'Часть II • § 3 (3_5–3_4)',
        title: 'Электронные усилители, обратная связь и интегральные микросхемы',
        description: 'Теоретические вопросы по третьему параграфу второй части схемотехники с 3 вариантами в каждом вопросе, аккуратным оформлением формул и без знаков доллара.',
        available: true,
        questions: [
            {
                id: 1,
                topic: '3_5 • Общие сведения об усилителях и их классификация',
                variants: [
                    {
                        q: 'Какой параметр должен быть больше единицы у любого усилителя по определению?',
                        options: [
                            { text: 'Коэффициент передачи по мощности', correct: true },
                            { text: 'Коэффициент передачи по току', correct: false },
                            { text: 'Коэффициент передачи по напряжению', correct: false },
                            { text: 'Входное сопротивление каскада', correct: false }
                        ]
                    },
                    {
                        q: 'Почему повышающий трансформатор не относится к электронным усилителям?',
                        options: [
                            { text: 'Он не усиливает мощность сигнала (не имеет внутреннего источника энергии)', correct: true },
                            { text: 'Он работает только на постоянном токе без фазового сдвига', correct: false },
                            { text: 'Он имеет слишком большое выходное сопротивление в цепи нагрузки', correct: false },
                            { text: 'Он применяет только нелинейные режимы работы магнитопровода', correct: false }
                        ]
                    },
                    {
                        q: 'Зачем в усилителях на биполярных транзисторах применяют многоэмиттерные и многоколлекторные транзисторы?',
                        options: [
                            { text: 'Для повышения степени миниатюризации', correct: true },
                            { text: 'Для устранения температурного дрейфа нуля', correct: false },
                            { text: 'Для увеличения индуктивности нагрузки', correct: false },
                            { text: 'Для исключения разделительных конденсаторов', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 2,
                topic: '3_5 • Диапазоны частот, режимы и параметры усилителей',
                variants: [
                    {
                        q: 'Каковы граничные частоты f_Н и f_В для звукового усилителя низкой частоты (УНЧ)?',
                        options: [
                            { text: 'f_Н = 16 Гц и f_В = 20 кГц', correct: true },
                            { text: 'f_Н = 100 Гц и f_В = 10 МГц', correct: false },
                            { text: 'f_Н = 500 Гц и f_В = 50 МГц', correct: false },
                            { text: 'f_Н = 1 кГц и f_В = 400 МГц', correct: false }
                        ]
                    },
                    {
                        q: 'При каком условии полупроводниковый усилитель работает в линейном режиме по уровню сигнала?',
                        options: [
                            { text: 'При амплитуде сигнала U_m < 0,1 В', correct: true },
                            { text: 'При амплитуде сигнала U_m > 0,1 В', correct: false },
                            { text: 'При амплитуде сигнала U_m = 1,0 В', correct: false },
                            { text: 'При отсутствии источника питания', correct: false }
                        ]
                    },
                    {
                        q: 'Какой формулой выражается коэффициент усиления по мощности K_p?',
                        options: [
                            { text: 'K_p = P_вых / P_вх', correct: true },
                            { text: 'K_p = U_вых / U_вх', correct: false },
                            { text: 'K_p = I_вых / I_вх', correct: false },
                            { text: 'K_p = P_вх / P_вых', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 3,
                topic: '3_5 • АЧХ, ФЧХ, амплитудная характеристика, динамический диапазон и искажения',
                variants: [
                    {
                        q: 'Что является основной причиной частотных и фазовых искажений в усилителе?',
                        options: [
                            { text: 'Наличие реактивных элементов в схеме', correct: true },
                            { text: 'Использование стабилизированного питания', correct: false },
                            { text: 'Симметричность дифференциального входа', correct: false },
                            { text: 'Малая амплитуда входного сигнала', correct: false }
                        ]
                    },
                    {
                        q: 'Какой формулой определяется динамический диапазон D усилителя?',
                        options: [
                            { text: 'D = U_вх.max / U_вх.min', correct: true },
                            { text: 'D = U_вх.max − U_вх.min', correct: false },
                            { text: 'D = U_вых.max / E_пит', correct: false },
                            { text: 'D = U_вх.min / U_вх.max', correct: false }
                        ]
                    },
                    {
                        q: 'Какой формулой задаётся коэффициент гармоник K_г при оценке нелинейных искажений?',
                        options: [
                            { text: 'K_г = √(U_2² + U_3² + ... + U_n²) / U_1', correct: true },
                            { text: 'K_г = U_1 / √(U_2² + U_3² + ... + U_n²)', correct: false },
                            { text: 'K_г = (U_2 + U_3 + ... + U_n) · U_1', correct: false },
                            { text: 'K_г = U_1² / (U_2 + U_3)', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 4,
                topic: '3_5 • Обратная связь в усилителях: виды, формулы и свойства',
                variants: [
                    {
                        q: 'Какими параметрами четырёхполюсников описывается паразитная внутренняя обратная связь?',
                        options: [
                            { text: 'Параметрами Y_12, Z_12, H_12', correct: true },
                            { text: 'Параметрами Y_21, Z_21, H_21', correct: false },
                            { text: 'Параметрами Y_11, Z_11, H_11', correct: false },
                            { text: 'Параметрами Y_22, Z_22, H_22', correct: false }
                        ]
                    },
                    {
                        q: 'Какова формула комплексного коэффициента усиления усилителя с отрицательной обратной связью (ООС)?',
                        options: [
                            { text: 'K_ос = K / (1 + β·K)', correct: true },
                            { text: 'K_ос = K / (1 − β·K)', correct: false },
                            { text: 'K_ос = K · (1 + β·K)', correct: false },
                            { text: 'K_ос = β / (1 + K)', correct: false }
                        ]
                    },
                    {
                        q: 'Какое выражение называют глубиной обратной связи (коэффициентом грубости схемы)?',
                        options: [
                            { text: 'Величину 1 + β·K', correct: true },
                            { text: 'Величину β·K', correct: false },
                            { text: 'Величину 1 / β', correct: false },
                            { text: 'Величину K / β', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 5,
                topic: '3_5 • Определение типа обратной связи и её влияние на характеристики',
                variants: [
                    {
                        q: 'Как определить по нагрузке, является ли внешняя обратная связь связью по напряжению?',
                        options: [
                            { text: 'При коротком замыкании нагрузки сигнал ОС обращается в нуль', correct: true },
                            { text: 'При коротком замыкании нагрузки сигнал ОС возрастает вдвое', correct: false },
                            { text: 'При обрыве нагрузки сигнал ОС всегда равен нулю', correct: false },
                            { text: 'При обрыве нагрузки фаза сигнала ОС меняется на 180°', correct: false }
                        ]
                    },
                    {
                        q: 'Какое действие на входе усилителя исчезает при определении последовательной обратной связи?',
                        options: [
                            { text: 'Обрыв источника сигнала', correct: true },
                            { text: 'Короткое замыкание нагрузки', correct: false },
                            { text: 'Обрыв цепи нагрузки', correct: false },
                            { text: 'Отключение источника питания', correct: false }
                        ]
                    },
                    {
                        q: 'К чему приближается коэффициент усиления K_ос при глубокой отрицательной обратной связи (|β·K| >> 1)?',
                        options: [
                            { text: 'К величине 1 / β', correct: true },
                            { text: 'К величине β / K', correct: false },
                            { text: 'К величине K²', correct: false },
                            { text: 'К величине 1 + K', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 6,
                topic: '3_6 • Многокаскадные электронные усилители',
                variants: [
                    {
                        q: 'Чему равен результирующий коэффициент усиления трёхкаскадного усилителя в децибелах?',
                        options: [
                            { text: 'K(дБ) = K_1(дБ) + K_2(дБ) + K_3(дБ)', correct: true },
                            { text: 'K(дБ) = K_1(дБ) · K_2(дБ) · K_3(дБ)', correct: false },
                            { text: 'K(дБ) = (K_1 + K_2 + K_3) / 3', correct: false },
                            { text: 'K(дБ) = 10·lg(K_1 + K_2 + K_3)', correct: false }
                        ]
                    },
                    {
                        q: 'Какой формулой выражается коэффициент частотных искажений M(f)?',
                        options: [
                            { text: 'M(f) = K_0 / K(f)', correct: true },
                            { text: 'M(f) = K(f) / K_0', correct: false },
                            { text: 'M(f) = K_0 · K(f)', correct: false },
                            { text: 'M(f) = 20·lg(K_0 · K(f))', correct: false }
                        ]
                    },
                    {
                        q: 'Как изменяются граничные частоты полосы пропускания при увеличении числа каскадов (N > 1)?',
                        options: [
                            { text: 'Нижняя частота возрастает, а верхняя уменьшается', correct: true },
                            { text: 'Нижняя частота уменьшается, а верхняя возрастает', correct: false },
                            { text: 'Обе граничные частоты возрастают', correct: false },
                            { text: 'Обе граничные частоты остаются неизменными', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 7,
                topic: '3_7 • Виды межкаскадной связи',
                variants: [
                    {
                        q: 'Какой вид межкаскадной связи позволяет передавать постоянные напряжения и применяется в УПТ?',
                        options: [
                            { text: 'Непосредственная (гальваническая)', correct: true },
                            { text: 'Резистивно-ёмкостная', correct: false },
                            { text: 'Трансформаторная', correct: false },
                            { text: 'Оптронная', correct: false }
                        ]
                    },
                    {
                        q: 'Какой тип межкаскадной связи наиболее распространён в усилителях переменного напряжения?',
                        options: [
                            { text: 'Резистивно-ёмкостная', correct: true },
                            { text: 'Потенциометрическая', correct: false },
                            { text: 'Гальваническая', correct: false },
                            { text: 'Оптронная', correct: false }
                        ]
                    },
                    {
                        q: 'На базе какой пары элементов строится оптронная межкаскадная связь?',
                        options: [
                            { text: 'Светодиод — фотодиод', correct: true },
                            { text: 'Стабилитрон — варикап', correct: false },
                            { text: 'Тиристор — симистор', correct: false },
                            { text: 'Резистор — дроссель', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 8,
                topic: '3_8 • Классы (режимы работы) усилителей',
                variants: [
                    {
                        q: 'Каков предельный КПД усилителя низкой частоты в режиме класса А?',
                        options: [
                            { text: 'Не более 25%', correct: true },
                            { text: 'До 70%', correct: false },
                            { text: '80% и более', correct: false },
                            { text: 'Близок к 100%', correct: false }
                        ]
                    },
                    {
                        q: 'В каком режиме работы усилителя выходной ток течёт меньше половины периода входного сигнала?',
                        options: [
                            { text: 'В режиме класса С', correct: true },
                            { text: 'В режиме класса А', correct: false },
                            { text: 'В режиме класса АВ', correct: false },
                            { text: 'В режиме класса D', correct: false }
                        ]
                    },
                    {
                        q: 'Какой режим работы усилителя является ключевым и имеет КПД, близкий к 100%?',
                        options: [
                            { text: 'Режим класса D', correct: true },
                            { text: 'Режим класса А', correct: false },
                            { text: 'Режим класса В', correct: false },
                            { text: 'Режим класса С', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 9,
                topic: '3_9 • Операционный усилитель: общие сведения и обозначения',
                variants: [
                    {
                        q: 'На какой вход операционного усилителя подаётся сигнал при работе в устройствах с глубокой ООС?',
                        options: [
                            { text: 'На инверсный вход', correct: true },
                            { text: 'На прямой вход', correct: false },
                            { text: 'На вывод питания +V_cc', correct: false },
                            { text: 'На вывод балансировки', correct: false }
                        ]
                    },
                    {
                        q: 'Каков фазовый сдвиг выходного сигнала относительно сигнала на инверсном входе ОУ?',
                        options: [
                            { text: '180°', correct: true },
                            { text: '0°', correct: false },
                            { text: '45°', correct: false },
                            { text: '90°', correct: false }
                        ]
                    },
                    {
                        q: 'Какие свойства приписывают идеальному операционному усилителю?',
                        options: [
                            { text: 'Бесконечные усиление, полосу и входное сопротивление; нулевое выходное', correct: true },
                            { text: 'Нулевое усиление, узкую полосу и высокое выходное сопротивление', correct: false },
                            { text: 'Конечное усиление, нулевое входное и бесконечное выходное сопротивление', correct: false },
                            { text: 'Усиление только на постоянном токе и большое выходное сопротивление', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 10,
                topic: '3_10 • Основные схемы включения операционного усилителя',
                variants: [
                    {
                        q: 'Какой формулой задаётся коэффициент усиления по напряжению неинвертирующего усилителя на ОУ?',
                        options: [
                            { text: 'K = 1 + R_2 / R_1', correct: true },
                            { text: 'K = −R_2 / R_1', correct: false },
                            { text: 'K = R_2 / R_1 − 1', correct: false },
                            { text: 'K = R_1 / (R_1 + R_2)', correct: false }
                        ]
                    },
                    {
                        q: 'Какой формулой определяется резистор R_3 в прямом входе для компенсации напряжения смещения?',
                        options: [
                            { text: 'R_3 = (R_1 · R_2) / (R_1 + R_2)', correct: true },
                            { text: 'R_3 = R_1 + R_2', correct: false },
                            { text: 'R_3 = (R_1 + R_2) / (R_1 · R_2)', correct: false },
                            { text: 'R_3 = R_2 − R_1', correct: false }
                        ]
                    },
                    {
                        q: 'Каким выражением описывается выходное напряжение дифференциального усилителя при R_2 / R_1 = R_4 / R_3?',
                        options: [
                            { text: 'U_вых = (U_вх2 − U_вх1) · R_2 / R_1', correct: true },
                            { text: 'U_вых = (U_вх2 + U_вх1) · R_2 / R_1', correct: false },
                            { text: 'U_вых = (U_вх1 − U_вх2) · R_1 / R_2', correct: false },
                            { text: 'U_вых = U_вх2 · U_вх1 · (1 + R_2 / R_1)', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 11,
                topic: '3_1_2 • Интегральные микросхемы: виды, степени интеграции и состав',
                variants: [
                    {
                        q: 'Как называют интегральную схему, у которой пассивные элементы нанесены на диэлектрик, а активные навешены?',
                        options: [
                            { text: 'Гибридной ИМС (ГИС)', correct: true },
                            { text: 'Монолитной ИМС', correct: false },
                            { text: 'Базовым матричным кристаллом', correct: false },
                            { text: 'Цифровым компаратором', correct: false }
                        ]
                    },
                    {
                        q: 'Какие элементы обычно отсутствуют в полупроводниковой интегральной микросхеме?',
                        options: [
                            { text: 'Катушки индуктивности и трансформаторы', correct: true },
                            { text: 'Резисторы и конденсаторы', correct: false },
                            { text: 'Биполярные и полевые транзисторы', correct: false },
                            { text: 'Диоды и металлические межсоединения', correct: false }
                        ]
                    },
                    {
                        q: 'Какой формулой выражается степень интеграции k интегральной микросхемы?',
                        options: [
                            { text: 'k = lg N', correct: true },
                            { text: 'k = log_2 N', correct: false },
                            { text: 'k = 10 · lg N', correct: false },
                            { text: 'k = N / 1000', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 12,
                topic: '3_2_2 • Типы логики ИМС и преимущества цифровых микросхем',
                variants: [
                    {
                        q: 'Какая логика на биполярных транзисторах исключает их заход в режим насыщения для повышения быстродействия?',
                        options: [
                            { text: 'ЭСЛ-логика (эмиттерно-связанная)', correct: true },
                            { text: 'РТЛ-логика (резисторно-транзисторная)', correct: false },
                            { text: 'ДТЛ-логика (диодно-транзисторная)', correct: false },
                            { text: 'ТТЛ-логика (транзисторно-транзисторная)', correct: false }
                        ]
                    },
                    {
                        q: 'Какое слабое место характерно для КМОП-микросхем по сравнению с другими технологиями?',
                        options: [
                            { text: 'Уязвимость к статическому электричеству', correct: true },
                            { text: 'Невозможность работы от источников постоянного тока', correct: false },
                            { text: 'Отсутствие комплементарных пар транзисторов', correct: false },
                            { text: 'Низкая помехоустойчивость при импульсных сигналах', correct: false }
                        ]
                    },
                    {
                        q: 'В каком режиме работают транзисторы в цифровых ИМС, обеспечивая малое энергопотребление?',
                        options: [
                            { text: 'В ключевом режиме (открыт или закрыт)', correct: true },
                            { text: 'В активном линейном режиме с большим током покоя', correct: false },
                            { text: 'В режиме лавинного пробоя коллектора', correct: false },
                            { text: 'В режиме плавного регулирования сопротивления', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 13,
                topic: '3_3_2 • Принцип работы и схемы питания усилительного каскада на транзисторе',
                variants: [
                    {
                        q: 'Какой формулой выражается мгновенное напряжение u_к в простейшем каскаде при u_вх = U_m.вх · sin(ωt)?',
                        options: [
                            { text: 'u_к = E_п − R_к · i_к = U_к0 − U_мк · sin(ωt)', correct: true },
                            { text: 'u_к = E_п + R_к · i_к = U_к0 + U_мк · sin(ωt)', correct: false },
                            { text: 'u_к = R_к / i_к − E_п', correct: false },
                            { text: 'u_к = U_см + U_мк · sin(ωt)', correct: false }
                        ]
                    },
                    {
                        q: 'Какое постоянное напряжение смещения базы необходимо для нормального режима работы транзистора?',
                        options: [
                            { text: '0,5–0,7 В', correct: true },
                            { text: '2,5–5,0 В', correct: false },
                            { text: '12–15 В', correct: false },
                            { text: '0,01–0,05 В', correct: false }
                        ]
                    },
                    {
                        q: 'Что называют дрейфом нуля усилителя?',
                        options: [
                            { text: 'Изменение выходного сигнала без входного сигнала из-за внешних факторов', correct: true },
                            { text: 'Сдвиг фазы выходного сигнала на 180° на высоких частотах', correct: false },
                            { text: 'Уменьшение усиления при росте амплитуды входного сигнала', correct: false },
                            { text: 'Шунтирование входа ёмкостью разделительного конденсатора', correct: false }
                        ]
                    }
                ]
            },
            {
                id: 14,
                topic: '3_4 • Методы стабилизации рабочей точки и схемы включения транзистора',
                variants: [
                    {
                        q: 'Какой метод стабилизации рабочей точки является универсальным и способен компенсировать все внешние возмущения?',
                        options: [
                            { text: 'Метод введения цепей обратной связи', correct: true },
                            { text: 'Метод термокомпенсации отдельного узла', correct: false },
                            { text: 'Метод параметрической стабилизации делителем', correct: false },
                            { text: 'Метод исключения нагрузочного резистора', correct: false }
                        ]
                    },
                    {
                        q: 'Какая схема включения транзистора имеет самую широкополосную АЧХ и применяется на высоких частотах?',
                        options: [
                            { text: 'Схема с общей базой (ОБ)', correct: true },
                            { text: 'Схема с общим эмиттером (ОЭ)', correct: false },
                            { text: 'Схема с общим коллектором (ОК)', correct: false },
                            { text: 'Схема с инверсным включением переходов', correct: false }
                        ]
                    },
                    {
                        q: 'Для какой роли чаще всего применяется схема с общим коллектором (ОК)?',
                        options: [
                            { text: 'В качестве буферного усилителя с высоким входным сопротивлением', correct: true },
                            { text: 'В качестве усилителя напряжения с большим усилением', correct: false },
                            { text: 'В качестве резонансного контура на сверхвысоких частотах', correct: false },
                            { text: 'В качестве стабилизатора тока с нулевым входным сопротивлением', correct: false }
                        ]
                    }
                ]
            },
            {
    id: 15,
    topic: '3_11 • Интеграторы и дифференциаторы на ОУ',
    variants: [
        {
            q: 'Какой формулой выражается выходное напряжение инвертирующего интегратора на ОУ?',
            options: [
                { text: 'U_вых = −(1 / (R·C)) · ∫ U_вх dt + U_вых(0)', correct: true },
                { text: 'U_вых = −R·C · (dU_вх / dt)', correct: false },
                { text: 'U_вых = (1 / (R·C)) · ∫ U_вх dt − U_вых(0)', correct: false },
                { text: 'U_вых = R·C · ∫ U_вх dt + U_вых(0)', correct: false }
            ]
        },
        {
            q: 'Какое выходное напряжение формируется на выходе идеального дифференциатора при подаче постоянного сигнала?',
            options: [
                { text: 'Равное нулю', correct: true },
                { text: 'Линейно растущее', correct: false },
                { text: 'Прямоугольное', correct: false },
                { text: 'Треугольное', correct: false }
            ]
        },
        {
            q: 'Во сколько раз меньше погрешность интегрирования и дифференцирования на ОУ по сравнению с пассивной RC-цепью?',
            options: [
                { text: 'Приблизительно в K раз', correct: true },
                { text: 'Приблизительно в 2π раз', correct: false },
                { text: 'Приблизительно в 5 раз', correct: false },
                { text: 'Приблизительно в K² раз', correct: false }
            ]
        }
    ]
},
{
    id: 16,
    topic: '3_11 • Особенности схем интеграторов и дифференциаторов на ОУ',
    variants: [
        {
            q: 'Как можно устранить накопление заряда на конденсаторе инвертирующего интегратора на ОУ?',
            options: [
                { text: 'Параллельным резистором или сбросом полевым транзистором', correct: true },
                { text: 'Последовательным дросселем или стабилитроном', correct: false },
                { text: 'Заземлением неинвертирующего входа через диод', correct: false },
                { text: 'Увеличением напряжения питания вдвое', correct: false }
            ]
        },
        {
            q: 'Что получается на выходе дифференциатора при подаче на его вход сигнала треугольной формы?',
            options: [
                { text: 'Прямоугольное колебание', correct: true },
                { text: 'Пилообразное колебание', correct: false },
                { text: 'Треугольное колебание', correct: false },
                { text: 'Постоянное напряжение', correct: false }
            ]
        },
        {
            q: 'За какое время считается, что конденсатор заряжается и разряжается на 99% при постоянной времени τ = RC?',
            options: [
                { text: 'За пять постоянных времени (5τ)', correct: true },
                { text: 'За одну постоянную времени (τ)', correct: false },
                { text: 'За две постоянные времени (2τ)', correct: false },
                { text: 'За десять постоянных времени (10τ)', correct: false }
            ]
        }
    ]
},
{
    id: 17,
    topic: '3_12 • Электрические фильтры: понятия, классификация и характеристики',
    variants: [
        {
            q: 'Какой тип фильтра пропускает сигналы ниже частоты среза и подавляет выше неё?',
            options: [
                { text: 'Фильтр нижних частот (ФНЧ)', correct: true },
                { text: 'Фильтр верхних частот (ФВЧ)', correct: false },
                { text: 'Полосо-пропускающий фильтр (ППФ)', correct: false },
                { text: 'Полосо-заграждающий фильтр (ПЗФ)', correct: false }
            ]
        },
        {
            q: 'До какого значения от входного спадает амплитуда выходного сигнала на частоте среза фильтра?',
            options: [
                { text: 'До 0,7 от входного', correct: true },
                { text: 'До 0,5 от входного', correct: false },
                { text: 'До 0,1 от входного', correct: false },
                { text: 'До 0,9 от входного', correct: false }
            ]
        },
        {
            q: 'Как изменяется емкостное сопротивление X_Ck = 1 / (k·ω·C) с ростом номера гармоники k?',
            options: [
                { text: 'Уменьшается', correct: true },
                { text: 'Увеличивается', correct: false },
                { text: 'Не изменяется', correct: false },
                { text: 'Становится равным X_Lk', correct: false }
            ]
        }
    ]
},
{
    id: 18,
    topic: '3_12 • Активные фильтры на ОУ, порядки и сложные фильтры',
    variants: [
        {
            q: 'Чем определяется порядок активного RC-фильтра на операционном усилителе?',
            options: [
                { text: 'Числом RC-звеньев', correct: true },
                { text: 'Числом выводов корпуса ОУ', correct: false },
                { text: 'Величиной напряжения питания', correct: false },
                { text: 'Частотой входного сигнала', correct: false }
            ]
        },
        {
            q: 'Сколько звеньев пассивных RC-фильтров включают в один ОУ для устойчивой работы фильтра?',
            options: [
                { text: 'Не более трёх звеньев', correct: true },
                { text: 'Не более одного звена', correct: false },
                { text: 'Не более пяти звеньев', correct: false },
                { text: 'Строго восемь звеньев', correct: false }
            ]
        },
        {
            q: 'Какие три выхода имеет ступенчатый фильтр на трёх ОУ из материала?',
            options: [
                { text: 'ФВЧ (U_вых1), полосовой (U_вых2) и ФНЧ (U_вых3)', correct: true },
                { text: 'Только три одинаковых выхода ФНЧ', correct: false },
                { text: 'Инверсный, прямой и дифференциальный выходы', correct: false },
                { text: 'Выход тока, выход мощности и выход фазы', correct: false }
            ]
        }
    ]
}
        ]
    },
    {
    id: 'part2_par4_generators_distributed_lines',
    badge: 'Часть II • § 4 (4_1_2–4_2_2)',
    title: 'Электронные генераторы и цепи с распределёнными параметрами',
    description: 'Теоретические вопросы по четвёртому параграфу второй части схемотехники с 3 вариантами в каждом вопросе, аккуратным оформлением формул без знаков доллара и сбалансированной длиной вариантов ответа.',
    available: true,
    questions: [
        {
            id: 1,
            topic: '4_1_2 • Классификация и принцип действия электронных генераторов',
            variants: [
                {
                    q: 'Какой вид обратной связи используется в схемах электронных автогенераторов для формирования колебаний?',
                    options: [
                        { text: 'Положительная обратная связь (ПОС)', correct: true },
                        { text: 'Глубокая отрицательная обратная связь', correct: false },
                        { text: 'Паразитная внутренняя связь по току', correct: false },
                        { text: 'Нелинейная компенсационная связь', correct: false }
                    ]
                },
                {
                    q: 'В каком диапазоне частот работают высокочастотные генераторы согласно классификации из материала?',
                    options: [
                        { text: 'От 100 кГц до 100 МГц', correct: true },
                        { text: 'Менее 10 Гц', correct: false },
                        { text: 'От 10 Гц до 100 кГц', correct: false },
                        { text: 'Свыше 100 МГц', correct: false }
                    ]
                },
                {
                    q: 'Какой диапазон выходной мощности соответствует генераторам средней мощности?',
                    options: [
                        { text: 'От 1 до 100 Вт', correct: true },
                        { text: 'Менее 1 Вт', correct: false },
                        { text: 'Более 100 Вт', correct: false },
                        { text: 'От 0,1 до 1 Вт', correct: false }
                    ]
                }
            ]
        },
        {
            id: 2,
            topic: '4_1_2 • Самовозбуждение, стационарный режим и способы автогенерации',
            variants: [
                {
                    q: 'Какое условие в замкнутой петле обратной связи соответствует процессу самовозбуждения генератора?',
                    options: [
                        { text: 'K = A · K_ос(jω) > 1', correct: true },
                        { text: 'K = A · K_ос(jω) < 0', correct: false },
                        { text: 'K = A / K_ос(jω) = 0', correct: false },
                        { text: 'K = A + K_ос(jω) = 1', correct: false }
                    ]
                },
                {
                    q: 'При каком условии в автогенераторе устанавливается стационарный режим с постоянной амплитудой?',
                    options: [
                        { text: 'K = A · K_ос(jω) = 1', correct: true },
                        { text: 'K = A · K_ос(jω) > 2', correct: false },
                        { text: 'K = A · K_ос(jω) = 0', correct: false },
                        { text: 'K = 1 / (A · K_ос(jω)) < 1', correct: false }
                    ]
                },
                {
                    q: 'Какой формулой задаётся дифференциальное отрицательное сопротивление при способе внутренней ОС?',
                    options: [
                        { text: 'R⁻ = −dU / di', correct: true },
                        { text: 'R⁻ = dI / du', correct: false },
                        { text: 'R⁻ = −U · i', correct: false },
                        { text: 'R⁻ = du / (R · di)', correct: false }
                    ]
                }
            ]
        },
        {
            id: 3,
            topic: '4_1_2 • RC-генераторы синусоидальных сигналов и мультивибраторы',
            variants: [
                {
                    q: 'Какой формулой определяется резонансная частота f_0 RC-генератора синусоидальных сигналов на ОУ?',
                    options: [
                        { text: 'f_0 = 1 / (2π·R·C)', correct: true },
                        { text: 'f_0 = 1 / (2π·√(R·C))', correct: false },
                        { text: 'f_0 = 2π·R·C', correct: false },
                        { text: 'f_0 = 1 / (R·C)', correct: false }
                    ]
                },
                {
                    q: 'Сколько звеньев RC-цепи требуется минимум для фазового сдвига 180° в однокаскадном цепочечном RC-генераторе?',
                    options: [
                        { text: 'Не менее трёх RC-цепей', correct: true },
                        { text: 'Ровно одно RC-звено', correct: false },
                        { text: 'Ровно два RC-звена', correct: false },
                        { text: 'Не менее шести RC-цепей', correct: false }
                    ]
                },
                {
                    q: 'Какой формулой выражается частота колебаний симметричного мультивибратора через параметры ПОС?',
                    options: [
                        { text: 'f = 1 / [2·R·C · ln(1 + 2·R_1 / R_2)]', correct: true },
                        { text: 'f = 2·R·C · ln(1 + 2·R_1 / R_2)', correct: false },
                        { text: 'f = 1 / (2π · ln(1 + R_1 / R_2))', correct: false },
                        { text: 'f = (R_1 + R_2) / (R·C)', correct: false }
                    ]
                }
            ]
        },
        {
            id: 4,
            topic: '4_1_2 • Одновибраторы и генераторы линейно-изменяющихся напряжений (ГЛИН)',
            variants: [
                {
                    q: 'Какой особенностью устойчивых состояний обладает одновибратор (ждущий мультивибратор)?',
                    options: [
                        { text: 'Одно состояние длительно устойчиво, второе временно устойчиво', correct: true },
                        { text: 'Оба состояния длительно устойчивы без запуска', correct: false },
                        { text: 'Оба состояния неустойчивы и переключаются сами', correct: false },
                        { text: 'Имеет три одинаково устойчивых состояния', correct: false }
                    ]
                },
                {
                    q: 'Какой формулой описывается линейный рост напряжения на конденсаторе при заряде постоянным током I_C?',
                    options: [
                        { text: 'U_C = (I_C / C) · t', correct: true },
                        { text: 'U_C = I_C · C · t', correct: false },
                        { text: 'U_C = (C / I_C) · t', correct: false },
                        { text: 'U_C = I_C / (C · t)', correct: false }
                    ]
                },
                {
                    q: 'Какое условие по сопротивлению нагрузки должно выполняться для предотвращения влияния на ток заряда в схеме ГПН на ОУ?',
                    options: [
                        { text: 'R_н >> R', correct: true },
                        { text: 'R_н << R', correct: false },
                        { text: 'R_н = 0', correct: false },
                        { text: 'R_н = R / C', correct: false }
                    ]
                }
            ]
        },
        {
            id: 5,
            topic: '4_1_2 • LC-генераторы: схемы Хартлея и Колпитца',
            variants: [
                {
                    q: 'Как иначе называют генератор по схеме индуктивной трёхточки?',
                    options: [
                        { text: 'Схемой Хартлея', correct: true },
                        { text: 'Схемой Колпитца', correct: false },
                        { text: 'Схемой Вина — Робинсона', correct: false },
                        { text: 'Схемой Миллера', correct: false }
                    ]
                },
                {
                    q: 'Какой формулой определяется эквивалентная ёмкость C_к в генераторе по схеме ёмкостной трёхточки (Колпитца)?',
                    options: [
                        { text: 'C_к = (C_1 · C_2) / (C_1 + C_2)', correct: true },
                        { text: 'C_к = C_1 + C_2', correct: false },
                        { text: 'C_к = (C_1 + C_2) / (C_1 · C_2)', correct: false },
                        { text: 'C_к = √(C_1 · C_2)', correct: false }
                    ]
                },
                {
                    q: 'Какой формулой в первом приближении задаётся частота автоколебаний LC-генератора?',
                    options: [
                        { text: 'f_0 = 1 / (2π · √(L_к · C_к))', correct: true },
                        { text: 'f_0 = 1 / (2π · L_к · C_к)', correct: false },
                        { text: 'f_0 = 2π · √(L_к · C_к)', correct: false },
                        { text: 'f_0 = √(L_к · C_к) / (2π)', correct: false }
                    ]
                }
            ]
        },
        {
            id: 6,
            topic: '4_2_2 • Цепи с распределёнными параметрами и первичные параметры линии',
            variants: [
                {
                    q: 'Какими символами обозначаются первичные параметры однородной линии, отнесённые к единице длины?',
                    options: [
                        { text: 'L, C, R и G', correct: true },
                        { text: 'α, β, Z_в и γ', correct: false },
                        { text: 'U_1, U_2, I_1 и I_2', correct: false },
                        { text: 'X_L, X_C, B_C и W_f', correct: false }
                    ]
                },
                {
                    q: 'Какой физический фактор определяет поперечную активную проводимость G однородной линии?',
                    options: [
                        { text: 'Проводимость изоляции и диэлектрические потери', correct: true },
                        { text: 'Магнитный поток, сцепленный с контуром тока', correct: false },
                        { text: 'Тепловые потери в проводах с учётом скин-эффекта', correct: false },
                        { text: 'Сопротивление нагрузки на приёмном конце линии', correct: false }
                    ]
                },
                {
                    q: 'Когда линию при малой длине и низких частотах можно рассматривать как цепь с сосредоточенными параметрами?',
                    options: [
                        { text: 'Когда ёмкостная и активная проводимости малы и токи равны', correct: true },
                        { text: 'Когда длина линии намного превышает длину волны', correct: false },
                        { text: 'Когда частота превышает сотни мегагерц', correct: false },
                        { text: 'Когда коэффициент отражения строго равен единице', correct: false }
                    ]
                }
            ]
        },
        {
            id: 7,
            topic: '4_2_2 • Телеграфные уравнения и синусоидальный режим однородной линии',
            variants: [
                {
                    q: 'Какой вид имеют телеграфные уравнения в частных производных при отсчёте координаты x от начала линии?',
                    options: [
                        { text: '−∂u/∂x = R·i + L·∂i/∂t;  −∂i/∂x = G·u + C·∂u/∂t', correct: true },
                        { text: '∂u/∂x = R·i − L·∂i/∂t;  ∂i/∂x = G·u − C·∂u/∂t', correct: false },
                        { text: '−∂u/∂t = R·i + L·∂i/∂x;  −∂i/∂t = G·u + C·∂u/∂x', correct: false },
                        { text: '∂²u/∂x² = R·C · ∂u/∂t;  ∂²i/∂x² = L·G · ∂i/∂t', correct: false }
                    ]
                },
                {
                    q: 'Какой формулой выражается комплексный коэффициент распространения γ̇ однородной линии?',
                    options: [
                        { text: 'γ̇ = √((R + jωL)(G + jωC)) = α + jβ', correct: true },
                        { text: 'γ̇ = √((R + jωL) / (G + jωC)) = α − jβ', correct: false },
                        { text: 'γ̇ = (R + jωL) + (G + jωC) = α · β', correct: false },
                        { text: 'γ̇ = 1 / √((R + jωL)(G + jωC))', correct: false }
                    ]
                },
                {
                    q: 'Какой формулой задаётся комплексное волновое сопротивление Z_в̇ однородной линии?',
                    options: [
                        { text: 'Z_в̇ = √((R + jωL) / (G + jωC))', correct: true },
                        { text: 'Z_в̇ = √((R + jωL)(G + jωC))', correct: false },
                        { text: 'Z_в̇ = (R + jωL) / (G + jωC)', correct: false },
                        { text: 'Z_в̇ = √((G + jωC) / (R + jωL))', correct: false }
                    ]
                }
            ]
        },
        {
            id: 8,
            topic: '4_2_2 • Длина волны, фазовая скорость, отражение и согласование линии',
            variants: [
                {
                    q: 'Какими формулами связаны длина волны λ, коэффициент фазы β и фазовая скорость v_ф?',
                    options: [
                        { text: 'λ = 2π / β = v_ф / f, где v_ф = ω / β', correct: true },
                        { text: 'λ = β / (2π) = f / v_ф, где v_ф = β / ω', correct: false },
                        { text: 'λ = 2π · β = v_ф · f, где v_ф = ω · β', correct: false },
                        { text: 'λ = v_ф / (2π·f), где v_ф = √(L / C)', correct: false }
                    ]
                },
                {
                    q: 'Какой формулой определяется коэффициент отражения n_2 на конце линии через сопротивление нагрузки Z_2?',
                    options: [
                        { text: 'n_2 = (Z_2 − Z_в) / (Z_2 + Z_в)', correct: true },
                        { text: 'n_2 = (Z_2 + Z_в) / (Z_2 − Z_в)', correct: false },
                        { text: 'n_2 = (Z_в − Z_2) / (Z_2 · Z_в)', correct: false },
                        { text: 'n_2 = Z_2 / (Z_2 + Z_в)', correct: false }
                    ]
                },
                {
                    q: 'Что происходит в линии при согласованной нагрузке (Z_2 = Z_в)?',
                    options: [
                        { text: 'n_2 = 0, обратная волна отсутствует, есть только прямая волна', correct: true },
                        { text: 'n_2 = 1, образуется чистая стоячая волна с нулями тока', correct: false },
                        { text: 'n_2 = −1, вся энергия возвращается к источнику сигнала', correct: false },
                        { text: 'Фазовая скорость становится равной нулю вдоль всей линии', correct: false }
                    ]
                }
            ]
        },
        {
            id: 9,
            topic: '4_2_2 • Линия без искажений, линия без потерь и стоячие волны',
            variants: [
                {
                    q: 'При выполнении какого условия достигается неискажённая передача сигнала по однородной линии?',
                    options: [
                        { text: 'L / R = C / G', correct: true },
                        { text: 'L · R = C · G', correct: false },
                        { text: 'R / L = C / G', correct: false },
                        { text: 'ω·L = 1 / (ω·C)', correct: false }
                    ]
                },
                {
                    q: 'Каковы вторичные параметры идеальной линии без потерь (R ≈ 0, G ≈ 0)?',
                    options: [
                        { text: 'α = 0, β = ω·√(L·C), Z_в = √(L / C), v_ф = 1 / √(L·C)', correct: true },
                        { text: 'α = √(R·G), β = 0, Z_в = √(R / G), v_ф = √(L·C)', correct: false },
                        { text: 'α = R·C, β = 1 / (ω·√(L·C)), Z_в = L·C, v_ф = ω·√(L·C)', correct: false },
                        { text: 'α = 1, β = ω / √(L·C), Z_в = √(C / L), v_ф = L / C', correct: false }
                    ]
                },
                {
                    q: 'Какой формулой выражается модуль коэффициента отражения |n_2| через коэффициент бегущей волны K_б?',
                    options: [
                        { text: '|n_2| = (1 − K_б) / (1 + K_б) = (U_max − U_min) / (U_max + U_min)', correct: true },
                        { text: '|n_2| = (1 + K_б) / (1 − K_б) = (U_max + U_min) / (U_max − U_min)', correct: false },
                        { text: '|n_2| = (U_max · U_min) / (U_max + U_min)', correct: false },
                        { text: '|n_2| = K_б / (1 + K_б)', correct: false }
                    ]
                }
            ]
        }
    ]
},
{
    id: 'part2_par5_modulation_demodulation',
    badge: 'Часть II • § 5 (5_1_2–5_3_2)',
    title: 'Модуляция и демодуляция сигналов',
    description: 'Теоретические вопросы по пятому параграфу второй части схемотехники с 3 вариантами в каждом вопросе, аккуратным оформлением формул без знаков доллара и сбалансированной длиной вариантов ответа.',
    available: true,
    questions: [
        {
            id: 1,
            topic: '5_1_2 • Назначение модуляции и передача сигналов',
            variants: [
                {
                    q: 'Какой диапазон частот звуковых колебаний воспринимает человеческое ухо в идеальных условиях согласно материалу?',
                    options: [
                        { text: 'От 16 Гц до 20 кГц', correct: true },
                        { text: 'От 100 Гц до 1500 Гц', correct: false },
                        { text: 'От 80 Гц до 500 Гц', correct: false },
                        { text: 'От 44 МГц до 890 МГц', correct: false }
                    ]
                },
                {
                    q: 'Как называется модуляция, при которой модулируемый параметр принимает фиксированное число m дискретных значений?',
                    options: [
                        { text: 'Манипуляцией', correct: true },
                        { text: 'Детектированием', correct: false },
                        { text: 'Ограничением', correct: false },
                        { text: 'Разделением', correct: false }
                    ]
                },
                {
                    q: 'Какое условие означает, что передаваемый сигнал является узкополосным?',
                    options: [
                        { text: 'Δf << f_0', correct: true },
                        { text: 'Δf >> f_0', correct: false },
                        { text: 'Δf = 2·f_0', correct: false },
                        { text: 'Δf = f_0 / 2', correct: false }
                    ]
                }
            ]
        },
        {
            id: 2,
            topic: '5_2_2 • Общее представление колебаний и амплитудная модуляция (АМ)',
            variants: [
                {
                    q: 'Каким условием связываются несущая частота ω_0 и наивысшая частота спектра сообщения ω_m при модуляции?',
                    options: [
                        { text: 'ω_0 >> ω_m', correct: true },
                        { text: 'ω_0 << ω_m', correct: false },
                        { text: 'ω_0 = 2·ω_m', correct: false },
                        { text: 'ω_0 = ω_m / 2', correct: false }
                    ]
                },
                {
                    q: 'Какой формулой задаётся коэффициент модуляции M через максимальную A_max и минимальную A_min амплитуды?',
                    options: [
                        { text: 'M = (A_max − A_min) / (A_max + A_min)', correct: true },
                        { text: 'M = (A_max + A_min) / (A_max − A_min)', correct: false },
                        { text: 'M = (A_max · A_min) / (A_max + A_min)', correct: false },
                        { text: 'M = (A_max − A_min) / (2·A_min)', correct: false }
                    ]
                },
                {
                    q: 'В каких пределах изменяется амплитуда A(t) при АМ с коэффициентом модуляции M и несущей амплитудой A_0?',
                    options: [
                        { text: 'От A_0·(1 − M) до A_0·(1 + M)', correct: true },
                        { text: 'От A_0·(1 − 2M) до A_0·(1 + 2M)', correct: false },
                        { text: 'От A_0 / (1 + M) до A_0 · (1 + M)', correct: false },
                        { text: 'От 0 до A_0·(1 + M²)', correct: false }
                    ]
                }
            ]
        },
        {
            id: 3,
            topic: '5_2_2 • Спектр, КПД, балансная и однополосная амплитудная модуляция',
            variants: [
                {
                    q: 'Чему равны нижняя и верхняя боковые частоты спектра при АМ гармоническим сигналом частоты Ω?',
                    options: [
                        { text: 'ω_0 − Ω и ω_0 + Ω', correct: true },
                        { text: 'ω_0 − 2Ω и ω_0 + 2Ω', correct: false },
                        { text: 'Ω − ω_0 и Ω + ω_0', correct: false },
                        { text: 'ω_0 / 2 и 2·ω_0', correct: false }
                    ]
                },
                {
                    q: 'Какой формулой выражается КПД амплитудной модуляции η_АМ через коэффициент модуляции M?',
                    options: [
                        { text: 'η_АМ = M² / (M² + 2)', correct: true },
                        { text: 'η_АМ = 2·M² / (M² + 1)', correct: false },
                        { text: 'η_АМ = (M + 2) / M²', correct: false },
                        { text: 'η_АМ = M / (2·M² + 1)', correct: false }
                    ]
                },
                {
                    q: 'Какая особенность характерна для балансномодулированного (БМ) сигнала по сравнению с обычным АМ?',
                    options: [
                        { text: 'Отсутствие составляющей несущего сигнала', correct: true },
                        { text: 'Отсутствие обеих боковых полос частот', correct: false },
                        { text: 'Удвоенная амплитуда несущего колебания', correct: false },
                        { text: 'Постоянная ширина спектра 2·ω_д', correct: false }
                    ]
                }
            ]
        },
        {
            id: 4,
            topic: '5_2_2 • Угловая (частотная и фазовая) модуляция и её спектр',
            variants: [
                {
                    q: 'Каким соотношением связаны мгновенная частота ω(t) и полная фаза φ(t) несущего колебания?',
                    options: [
                        { text: 'ω(t) = dφ(t) / dt', correct: true },
                        { text: 'ω(t) = ∫ φ(t) dt', correct: false },
                        { text: 'ω(t) = d²φ(t) / dt²', correct: false },
                        { text: 'ω(t) = φ(t) / t', correct: false }
                    ]
                },
                {
                    q: 'Какой формулой определяется индекс угловой модуляции m (максимальное изменение фазы ψ_max) при ЧМ?',
                    options: [
                        { text: 'ψ_max = ω_д / Ω = m', correct: true },
                        { text: 'ψ_max = Ω / ω_д = m', correct: false },
                        { text: 'ψ_max = ω_д · Ω = m', correct: false },
                        { text: 'ψ_max = ω_0 / ω_д = m', correct: false }
                    ]
                },
                {
                    q: 'Чему приближённо равна ширина спектра при большом индексе частотной модуляции?',
                    options: [
                        { text: 'Приблизительно 2·ω_д', correct: true },
                        { text: 'Приблизительно ω_д / 2', correct: false },
                        { text: 'Приблизительно Ω_max / 2', correct: false },
                        { text: 'Приблизительно ω_0 + Ω_max', correct: false }
                    ]
                }
            ]
        },
        {
            id: 5,
            topic: '5_2_2 • Импульсная модуляция и её разновидности',
            variants: [
                {
                    q: 'Какой параметр прямоугольных импульсов изменяется по закону сообщения при широтно-импульсной модуляции (ШИМ)?',
                    options: [
                        { text: 'Длительность (ширина) импульсов', correct: true },
                        { text: 'Размах (амплитуда) импульсов', correct: false },
                        { text: 'Частота следования импульсов', correct: false },
                        { text: 'Сдвиг относительно тактов', correct: false }
                    ]
                },
                {
                    q: 'Что изменяется по закону информационного сигнала при частотно-импульсной модуляции (ЧИМ)?',
                    options: [
                        { text: 'Частота повторения при постоянной длительности', correct: true },
                        { text: 'Длительность при постоянной частоте', correct: false },
                        { text: 'Размах при постоянной скважности', correct: false },
                        { text: 'Задержка относительно опорного такта', correct: false }
                    ]
                },
                {
                    q: 'Что изменяется при фазо-импульсной модуляции (ФИМ) согласно описанию в материале?',
                    options: [
                        { text: 'Положение импульсов относительно тактов', correct: true },
                        { text: 'Амплитуда импульсов на каждом такте', correct: false },
                        { text: 'Ширина импульсов пропорционально току', correct: false },
                        { text: 'Несущая частота гармонического тока', correct: false }
                    ]
                }
            ]
        },
        {
            id: 6,
            topic: '5_2_2 • Схемы модуляторов: АМ, балансный, ЧМ и ФМ на варикапе',
            variants: [
                {
                    q: 'Какой формулой выражается индекс амплитудной модуляции m при квадратичной ВАХ вида i = a_0 + a_1·u + a_2·u²?',
                    options: [
                        { text: 'm = 2·a_2·U_mΩ / a_1', correct: true },
                        { text: 'm = a_1·U_mΩ / (2·a_2)', correct: false },
                        { text: 'm = a_2·U_mΩ² / (2·a_0)', correct: false },
                        { text: 'm = (a_1 + a_2) / U_mΩ', correct: false }
                    ]
                },
                {
                    q: 'Для чего в модуляторе на полевом транзисторе шунтируется конденсатором C_б вторичная обмотка трансформатора Тр2?',
                    options: [
                        { text: 'Чтобы несущая не создавала падения на обмотке', correct: true },
                        { text: 'Чтобы удвоить напряжение питания E_с', correct: false },
                        { text: 'Чтобы превратить транзистор в динистор', correct: false },
                        { text: 'Чтобы подавить сигнал сообщения a(t)', correct: false }
                    ]
                },
                {
                    q: 'Какой формулой выражается частота ω в схеме частотного модулятора на варикапе при изменении ёмкости на ΔC?',
                    options: [
                        { text: 'ω = ω_0 / √(1 + ΔC / C_0)', correct: true },
                        { text: 'ω = ω_0 · √(1 + ΔC / C_0)', correct: false },
                        { text: 'ω = ω_0 / (1 − ΔC / C_0)', correct: false },
                        { text: 'ω = ω_0 · (1 + ΔC · C_0)', correct: false }
                    ]
                }
            ]
        },
        {
            id: 7,
            topic: '5_3_2 • Амплитудные демодуляторы: спектр, искажения и схемы',
            variants: [
                {
                    q: 'Какой формулой выражается коэффициент гармоник K_г диодного демодулятора с квадратичной ВАХ?',
                    options: [
                        { text: 'K_г = U_m2Ω / U_mΩ = m_АМ / 4', correct: true },
                        { text: 'K_г = U_mΩ / U_m2Ω = 4 / m_АМ', correct: false },
                        { text: 'K_г = m_АМ / 2', correct: false },
                        { text: 'K_г = m_АМ² / 4', correct: false }
                    ]
                },
                {
                    q: 'Чему равно максимальное значение коэффициента гармоник K_г при квадратичной ВАХ и глубине модуляции m_АМ = 1?',
                    options: [
                        { text: '25%', correct: true },
                        { text: '10%', correct: false },
                        { text: '50%', correct: false },
                        { text: '5%', correct: false }
                    ]
                },
                {
                    q: 'Для какой цели в диодном амплитудном демодуляторе используется разделительный конденсатор C_р?',
                    options: [
                        { text: 'Для устранения постоянной составляющей U_0', correct: true },
                        { text: 'Для усиления сигнала с частотой 2Ω', correct: false },
                        { text: 'Для преобразования частоты ω_0 в Δφ', correct: false },
                        { text: 'Для формирования опорного колебания', correct: false }
                    ]
                }
            ]
        },
        {
            id: 8,
            topic: '5_3_2 • Частотные и фазовые демодуляторы сигналов',
            variants: [
                {
                    q: 'Какой блок устанавливают на входе частотного детектора для исключения паразитной амплитудной модуляции?',
                    options: [
                        { text: 'Амплитудный ограничитель', correct: true },
                        { text: 'Разделительный конденсатор', correct: false },
                        { text: 'Синхронный умножитель', correct: false },
                        { text: 'Инвертирующий интегратор', correct: false }
                    ]
                },
                {
                    q: 'Какое условие необходимо для работы частотного демодулятора с одиночным колебательным контуром?',
                    options: [
                        { text: 'Расстройка резонансной частоты ω_р от ω_0', correct: true },
                        { text: 'Строгое равенство ω_р = ω_0 на пике АЧХ', correct: false },
                        { text: 'Отсутствие диода и фильтрующей ёмкости', correct: false },
                        { text: 'Равенство нуля активного сопротивления', correct: false }
                    ]
                },
                {
                    q: 'Какой режим работы фазового демодулятора соответствует совпадению частот принятого и опорного сигналов (ω_оп = ω_0)?',
                    options: [
                        { text: 'Синхронный режим', correct: true },
                        { text: 'Асинхронный режим', correct: false },
                        { text: 'Режим холостого хода', correct: false },
                        { text: 'Режим перемодуляции', correct: false }
                    ]
                }
            ]
        }
    ]
},
{
    id: 'part2_par6_adc_dac_signals',
    badge: 'Часть II • § 6 (6_1_2–6_3_2)',
    title: 'Сигналы, ЦАП и АЦП',
    description: 'Теоретические вопросы по шестому параграфу второй части схемотехники: классификация и преобразование сигналов, цифро-аналоговые и аналого-цифровые преобразователи.',
    available: true,
    questions: [
        {
            id: 1,
            topic: '6_1_2 • Аналоговые и цифровые сигналы, логические уровни',
            variants: [
                {
                    q: 'Чем обусловлена более высокая помехоустойчивость цифровых сигналов по сравнению с аналоговыми?',
                    options: [
                        { text: 'Малые отклонения не выводят сигнал за зону', correct: true },
                        { text: 'Отсутствием зависимостей от параметров элементов', correct: false },
                        { text: 'Использованием только синусоидальных несущих', correct: false },
                        { text: 'Полным отказом от дискретизации по времени', correct: false }
                    ]
                },
                {
                    q: 'Как называется элемент, в котором логические состояния «0» и «1» задаются уровнями постоянного напряжения?',
                    options: [
                        { text: 'Потенциальным элементом', correct: true },
                        { text: 'Интегрирующим звеном', correct: false },
                        { text: 'Компаратором окна', correct: false },
                        { text: 'Ограничителем амплитуды', correct: false }
                    ]
                },
                {
                    q: 'В чём состоит различие между соглашениями положительной и отрицательной потенциальной логики?',
                    options: [
                        { text: 'Выбором высокого или низкого уровня под «1»', correct: true },
                        { text: 'Числом тактовых импульсов на один разряд', correct: false },
                        { text: 'Полярностью источника питания всего узла', correct: false },
                        { text: 'Наличием или отсутствием схемы квантования', correct: false }
                    ]
                }
            ]
        },
        {
            id: 2,
            topic: '6_1_2 • Теорема Котельникова и дискретизация по времени',
            variants: [
                {
                    q: 'Каким условием связана частота дискретизации f_д и верхняя частота спектра F_М по теореме Котельникова?',
                    options: [
                        { text: 'f_д ≥ 2·F_М', correct: true },
                        { text: 'f_д ≤ F_М / 2', correct: false },
                        { text: 'f_д = F_М', correct: false },
                        { text: 'f_д ≥ 10·F_М', correct: false }
                    ]
                },
                {
                    q: 'Какой формулой задаётся наибольший интервал дискретизации Δt по теореме Котельникова для спектра F_М?',
                    options: [
                        { text: 'Δt ≤ 1 / (2·F_М)', correct: true },
                        { text: 'Δt ≥ 2 / F_М', correct: false },
                        { text: 'Δt = 2·F_М', correct: false },
                        { text: 'Δt ≤ F_М / 2', correct: false }
                    ]
                },
                {
                    q: 'Какой вывод следует из теоремы Котельникова, если максимальная частота сигнала больше f_д / 2?',
                    options: [
                        { text: 'Восстановить сигнал без искажений нельзя', correct: true },
                        { text: 'Погрешность квантования обращается в нуль', correct: false },
                        { text: 'Достаточно увеличить разрядность кода на 1', correct: false },
                        { text: 'Сигнал переходит в равномерный двоичный код', correct: false }
                    ]
                }
            ]
        },
        {
            id: 3,
            topic: '6_1_2 • Квантование по уровню и двоичное кодирование',
            variants: [
                {
                    q: 'Каким соотношением связаны число уровней квантования N и число двоичных разрядов n?',
                    options: [
                        { text: 'n ≥ log₂(N)', correct: true },
                        { text: 'n ≤ log₂(N)', correct: false },
                        { text: 'N = 2·n', correct: false },
                        { text: 'n = 2^N', correct: false }
                    ]
                },
                {
                    q: 'Какой формулой определяется шаг квантования при равномерном квантовании в диапазоне от 0 до U_max?',
                    options: [
                        { text: 'U_max / 2^n', correct: true },
                        { text: 'U_max · 2^n', correct: false },
                        { text: '2^n / U_max', correct: false },
                        { text: 'U_max / (2·n)', correct: false }
                    ]
                },
                {
                    q: 'Из-за какой операции при квантовании отсчётов возникают систематические погрешности восстановления?',
                    options: [
                        { text: 'Округления отсчёта до ближайшего уровня', correct: true },
                        { text: 'Сдвига начала отсчёта по оси времени t', correct: false },
                        { text: 'Применения отрицательной логики на выходе', correct: false },
                        { text: 'Инвертирования старшего бита в каждом такте', correct: false }
                    ]
                }
            ]
        },
        {
            id: 4,
            topic: '6_2_2 • Назначение, классификация и параметры ЦАП',
            variants: [
                {
                    q: 'Какие два основных принципа построения ЦАП применяются в микроэлектронном исполнении?',
                    options: [
                        { text: 'Сложение токов и деление напряжения', correct: true },
                        { text: 'Частотный синтез и фазовая автоподстройка', correct: false },
                        { text: 'Двухтактное интегрирование и дихотомия', correct: false },
                        { text: 'Импульсная модуляция и стробирование', correct: false }
                    ]
                },
                {
                    q: 'Какой параметр относится к динамическим характеристикам цифро-аналогового преобразователя?',
                    options: [
                        { text: 'Время установления выходного сигнала t_уст', correct: true },
                        { text: 'Полярность выходного напряжения сигнала', correct: false },
                        { text: 'Входное сопротивление по шине кода', correct: false },
                        { text: 'Максимально допустимое число разрядов', correct: false }
                    ]
                },
                {
                    q: 'Что называется погрешностью нелинейности для цифро-аналогового преобразователя?',
                    options: [
                        { text: 'Макс. отклонение от идеальной прямой', correct: true },
                        { text: 'Отклонение для двух соседних кодов', correct: false },
                        { text: 'Выходное напряжение при нулевом коде', correct: false },
                        { text: 'Интервал времени до входа в допуск', correct: false }
                    ]
                }
            ]
        },
        {
            id: 5,
            topic: '6_2_2 • Группы ЦАП и дифференциальная погрешность',
            variants: [
                {
                    q: 'Как определяется дифференциальная погрешность преобразования ЦАП?',
                    options: [
                        { text: 'Отклонение от линейности для соседних кодов', correct: true },
                        { text: 'Отклонение во всём диапазоне от прямой', correct: false },
                        { text: 'Смещение выхода при нулевом входном коде', correct: false },
                        { text: 'Отношение шага квантования к опорному току', correct: false }
                    ]
                },
                {
                    q: 'Какое время установления характерно для быстродействующих ЦАП согласно классификации?',
                    options: [
                        { text: 'Меньше 100 нс', correct: true },
                        { text: 'Больше 10 мкс', correct: false },
                        { text: 'Около 1 мс', correct: false },
                        { text: 'Не менее 500 нс', correct: false }
                    ]
                },
                {
                    q: 'Каким требованием по погрешности нелинейности характеризуются прецизионные ЦАП?',
                    options: [
                        { text: 'Менее 0,1%', correct: true },
                        { text: 'Около 5%', correct: false },
                        { text: 'Не менее 1%', correct: false },
                        { text: 'Свыше 2,5%', correct: false }
                    ]
                }
            ]
        },
        {
            id: 6,
            topic: '6_2_2 • Схемы и формулы ЦАП (R-2R, взвешенные резисторы, делители)',
            variants: [
                {
                    q: 'Какой формулой задаётся шаг квантования h в ЦАП на матрице R-2R с выходным ОУ?',
                    options: [
                        { text: 'h = (E_0 · R_ос) / (2^n · R)', correct: true },
                        { text: 'h = (E_0 · R) / (2^n · R_ос)', correct: false },
                        { text: 'h = 2^n · (E_0 · R_ос) / R', correct: false },
                        { text: 'h = (E_0 · R_ос) / (n · R)', correct: false }
                    ]
                },
                {
                    q: 'Какое выходное напряжение U_вых.max имеет ЦАП на матрице R-2R при всех единичных разрядах (b_i = 1)?',
                    options: [
                        { text: '(E_0 · R_ос / R) − h', correct: true },
                        { text: '(E_0 · R_ос / R) + h', correct: false },
                        { text: 'E_0 · R_ос / (2^n · R)', correct: false },
                        { text: 'E_0 · R / (R_ос · 2^n)', correct: false }
                    ]
                },
                {
                    q: 'Какой формулой определяется коэффициент передачи μ_i звена в ЦАП с параллельными делителями?',
                    options: [
                        { text: 'μ_i = R_i / (R_i′ + R_i)', correct: true },
                        { text: 'μ_i = (R_i′ + R_i) / R_i', correct: false },
                        { text: 'μ_i = R_i′ · R_i / (R_i′ + R_i)', correct: false },
                        { text: 'μ_i = (R_i′ − R_i) / R_i′', correct: false }
                    ]
                }
            ]
        },
        {
            id: 7,
            topic: '6_2_2 • Перемножающие ЦАП и особенности схем',
            variants: [
                {
                    q: 'Какой ЦАП называют перемножающим согласно материалу параграфа?',
                    options: [
                        { text: 'Выход пропорционален коду и E_0', correct: true },
                        { text: 'Выход формируется без ОУ и ключей', correct: false },
                        { text: 'Код преобразуется в частоту импульсов', correct: false },
                        { text: 'Уровни делятся только на два значения', correct: false }
                    ]
                },
                {
                    q: 'В каких случаях целесообразно применять ЦАП с параллельными делителями напряжения?',
                    options: [
                        { text: 'При унитарном коде и малой разрядности', correct: true },
                        { text: 'При частоте дискретизации свыше 100 МГц', correct: false },
                        { text: 'Для исключения всех источников опорного тока', correct: false },
                        { text: 'При работе исключительно в коде Грея', correct: false }
                    ]
                },
                {
                    q: 'Какой элемент обычно применяется для преобразования выходного тока ЦАП в напряжение?',
                    options: [
                        { text: 'Операционный усилитель', correct: true },
                        { text: 'Счётчик тактовых импульсов', correct: false },
                        { text: 'Генератор пилы ГЛИН', correct: false },
                        { text: 'Устройство выборки-хранения', correct: false }
                    ]
                }
            ]
        },
        {
            id: 8,
            topic: '6_3_2 • Общие сведения об АЦП, коды и параметры',
            variants: [
                {
                    q: 'На какие две основные группы делятся АЦП по признаку измеряемого напряжения?',
                    options: [
                        { text: 'Мгновенных и средних значений', correct: true },
                        { text: 'Однополярные и двухполярные', correct: false },
                        { text: 'Параллельные и унитарные', correct: false },
                        { text: 'Стробируемые и нестробируемые', correct: false }
                    ]
                },
                {
                    q: 'Какой формулой выражается среднее напряжение U_ср за интервал времени T?',
                    options: [
                        { text: 'U_ср = (1 / T) · ∫₀^T u(t) dt', correct: true },
                        { text: 'U_ср = T · ∫₀^T u(t) dt', correct: false },
                        { text: 'U_ср = (1 / T²) · ∫₀^T u(t) dt', correct: false },
                        { text: 'U_ср = du(t) / dt', correct: false }
                    ]
                },
                {
                    q: 'Чему равно максимальное число N_max для прямого натурального двоичного кода разрядности n?',
                    options: [
                        { text: '2^n − 1', correct: true },
                        { text: '2^n + 1', correct: false },
                        { text: '2^(n−1)', correct: false },
                        { text: 'n² − 1', correct: false }
                    ]
                }
            ]
        },
        {
            id: 9,
            topic: '6_3_2 • АЦП последовательного счёта и последовательного приближения (РПП)',
            variants: [
                {
                    q: 'Какой формулой задаётся максимальное время преобразования T_пр в АЦП последовательного счёта?',
                    options: [
                        { text: 'T_пр = (2^n − 1) · T', correct: true },
                        { text: 'T_пр = n · T', correct: false },
                        { text: 'T_пр = T / (2^n − 1)', correct: false },
                        { text: 'T_пр = (2^n + 1) · T', correct: false }
                    ]
                },
                {
                    q: 'Какой принцип положен в основу работы АЦП с регистром последовательных приближений (РПП)?',
                    options: [
                        { text: 'Дихотомия (деление диапазона пополам)', correct: true },
                        { text: 'Интегрирование по двум тактам T_0 и T_x', correct: false },
                        { text: 'Преобразование напряжения в частоту ПНЧ', correct: false },
                        { text: 'Одновременное сравнение на 2^n компараторах', correct: false }
                    ]
                },
                {
                    q: 'За сколько шагов приближения n-разрядный АЦП с РПП выполняет преобразование?',
                    options: [
                        { text: 'За n шагов', correct: true },
                        { text: 'За 2^n шагов', correct: false },
                        { text: 'За 1 такт', correct: false },
                        { text: 'За n² шагов', correct: false }
                    ]
                }
            ]
        },
        {
            id: 10,
            topic: '6_3_2 • Параллельные и последовательно-параллельные АЦП',
            variants: [
                {
                    q: 'Какое время преобразования T_пр характерно для параллельного АЦП?',
                    options: [
                        { text: 'T_пр = T (один такт)', correct: true },
                        { text: 'T_пр = (2^n − 1) · T', correct: false },
                        { text: 'T_пр = n · T', correct: false },
                        { text: 'T_пр = 2^n · T', correct: false }
                    ]
                },
                {
                    q: 'Какой код формируется на выходах компараторов параллельного АЦП до кодирующего преобразователя?',
                    options: [
                        { text: 'Унитарный код', correct: true },
                        { text: 'Код Грея', correct: false },
                        { text: 'Двоично-десятичный код', correct: false },
                        { text: 'Дополнительный код', correct: false }
                    ]
                },
                {
                    q: 'Как формируется выходной код N в последовательно-параллельном (многокаскадном) АЦП?',
                    options: [
                        { text: 'Суммой кодов N = N₁ + N₂ + N₃ + ...', correct: true },
                        { text: 'Произведением кодов всех каскадов', correct: false },
                        { text: 'Разностью кодов первого и последнего каскада', correct: false },
                        { text: 'Делением кода старших разрядов на младшие', correct: false }
                    ]
                }
            ]
        },
        {
            id: 11,
            topic: '6_3_2 • АЦП с время-импульсным преобразованием (ГЛИН)',
            variants: [
                {
                    q: 'Каким уравнением описывается пилообразное напряжение u₁ на выходе ГЛИН с крутизной k?',
                    options: [
                        { text: 'u₁ = U_m − k·t', correct: true },
                        { text: 'u₁ = U_m + k·t', correct: false },
                        { text: 'u₁ = k / t', correct: false },
                        { text: 'u₁ = U_m · sin(k·t)', correct: false }
                    ]
                },
                {
                    q: 'Какой формулой определяется длительность импульса τ_и при сравнении с u₁ = U_m − k·t?',
                    options: [
                        { text: 'τ_и = u_вх / k', correct: true },
                        { text: 'τ_и = U_m / k', correct: false },
                        { text: 'τ_и = k · u_вх', correct: false },
                        { text: 'τ_и = (U_m − u_вх) / k', correct: false }
                    ]
                },
                {
                    q: 'Каким выражением определяется число импульсов N, подсчитанных счётчиком при частоте f₀?',
                    options: [
                        { text: 'N = f₀ · τ_и', correct: true },
                        { text: 'N = τ_и / f₀', correct: false },
                        { text: 'N = f₀ / τ_и', correct: false },
                        { text: 'N = (f₀ + τ_и) / 2', correct: false }
                    ]
                }
            ]
        },
        {
            id: 12,
            topic: '6_3_2 • Интегрирующие АЦП двухтактного интегрирования',
            variants: [
                {
                    q: 'Какой формулой задаётся напряжение на выходе интегратора к концу такта заряда T₀?',
                    options: [
                        { text: 'u₁(T₀) = k · T₀ · U_вх_ср', correct: true },
                        { text: 'u₁(T₀) = k · U_оп · T₀', correct: false },
                        { text: 'u₁(T₀) = U_вх_ср / (k · T₀)', correct: false },
                        { text: 'u₁(T₀) = k · (T₀ + U_вх_ср)', correct: false }
                    ]
                },
                {
                    q: 'Каким соотношением связана длительность разряда T_x и среднее входное напряжение U_вх_ср?',
                    options: [
                        { text: 'T_x = (T₀ / U_оп) · U_вх_ср', correct: true },
                        { text: 'T_x = (U_оп / T₀) · U_вх_ср', correct: false },
                        { text: 'T_x = T₀ · U_оп / U_вх_ср', correct: false },
                        { text: 'T_x = (T₀ · U_вх_ср)² / U_оп', correct: false }
                    ]
                },
                {
                    q: 'Какое важное достоинство характерно для интегрирующих АЦП?',
                    options: [
                        { text: 'Высокая помехозащищённость', correct: true },
                        { text: 'Самое малое время преобразования', correct: false },
                        { text: 'Отсутствие конденсаторов в схеме', correct: false },
                        { text: 'Независимость от помехи любой частоты', correct: false }
                    ]
                }
            ]
        },
        {
            id: 13,
            topic: '6_3_2 • Частотно-импульсные АЦП, ПНЧ, Σ/Δ, быстрого интегрирования и конвейерные',
            variants: [
                {
                    q: 'Какой формулой задаётся число импульсов N_x за интервал T_и при частоте ПНЧ f = k · u_вх?',
                    options: [
                        { text: 'N_x = k · T_и · U_вх_ср', correct: true },
                        { text: 'N_x = k · U_вх_ср / T_и', correct: false },
                        { text: 'N_x = T_и / (k · U_вх_ср)', correct: false },
                        { text: 'N_x = k² · T_и · U_вх_ср', correct: false }
                    ]
                },
                {
                    q: 'В чём особенность разряда интегратора в АЦП быстрого интегрирования?',
                    options: [
                        { text: 'Быстрый разряд до E, затем медленный', correct: true },
                        { text: 'Разряд только на нулевом такте T₀', correct: false },
                        { text: 'Отсутствие ключей S2 и S3 в цепи разряда', correct: false },
                        { text: 'Постоянная скорость без переключения', correct: false }
                    ]
                },
                {
                    q: 'Какие узлы используются в каждом каскаде конвейерного АЦП для хранения мгновенных значений?',
                    options: [
                        { text: 'Устройства выборки и хранения (УВХ)', correct: true },
                        { text: 'Генераторы пилообразного тока (ГЛИН)', correct: false },
                        { text: 'Регистры сдвига последовательного счёта', correct: false },
                        { text: 'Умножители опорной частоты на 2^n', correct: false }
                    ]
                }
            ]
        }
    ]
},
{
    id: 'part2_par7_digital_devices_comb_circuits',
    badge: 'Часть II • § 7 (7_1–7_7)',
    title: 'Цифровые устройства и комбинационные схемы',
    description: 'Теоретические вопросы по седьмому параграфу второй части схемотехники: элементы и логические вентили, ТТЛ/ТТЛШ/ЭСЛ/КМОП, сумматоры и вычитатели, дешифраторы, шифраторы, кодопреобразователи, мультиплексоры, демультиплексоры, коммутаторы, схемы сравнения и мажоритарные элементы.',
    available: true,
    questions: [
        {
            id: 1,
            topic: '7_1 • Комбинационные и последовательностные устройства, система элементов',
            variants: [
                {
                    q: 'Чем отличаются комбинационные цифровые устройства от последовательностных устройств?',
                    options: [
                        { text: 'Выход зависит только от текущих входов', correct: true },
                        { text: 'Выход хранит состояние прошлых тактов', correct: false },
                        { text: 'В схеме всегда есть тактовые элементы памяти', correct: false },
                        { text: 'Входы работают только с аналоговым током', correct: false }
                    ]
                },
                {
                    q: 'Каким свойством должна обладать система элементов цифровой схемы?',
                    options: [
                        { text: 'Быть функционально полной для логики', correct: true },
                        { text: 'Содержать только аналоговые усилители', correct: false },
                        { text: 'Использовать исключительно релейные ключи', correct: false },
                        { text: 'Иметь ровно два входа на каждый вентиль', correct: false }
                    ]
                },
                {
                    q: 'На какие группы по функциональному назначению делят элементы цифровых устройств?',
                    options: [
                        { text: 'Логические, запоминающие и специальные', correct: true },
                        { text: 'Линейные, импульсные и резонансные', correct: false },
                        { text: 'Диодные, резистивные и индуктивные', correct: false },
                        { text: 'Синхронные, асинхронные и фазовые', correct: false }
                    ]
                }
            ]
        },
        {
            id: 2,
            topic: '7_1 • Таблицы истинности и базовые логические операции',
            variants: [
                {
                    q: 'Сколько строк (без учёта заголовка) содержит таблица истинности функции при N_in входных сигналах?',
                    options: [
                        { text: '2^(N_in) строк', correct: true },
                        { text: '2 · N_in строк', correct: false },
                        { text: '(N_in)² + 1 строк', correct: false },
                        { text: 'N_in + N_out строк', correct: false }
                    ]
                },
                {
                    q: 'Чему равно число столбцов в таблице истинности при N_in входах и N_out выходах?',
                    options: [
                        { text: 'N_in + N_out столбцов', correct: true },
                        { text: 'N_in · N_out столбцов', correct: false },
                        { text: '2^(N_in + N_out) столбцов', correct: false },
                        { text: '|N_in − N_out| столбцов', correct: false }
                    ]
                },
                {
                    q: 'Какой набор операций считается основным для описания любой логической функции?',
                    options: [
                        { text: 'Логическое И, ИЛИ и НЕ', correct: true },
                        { text: 'Только исключающее ИЛИ и запрет', correct: false },
                        { text: 'Импликация, повторитель и константа 1', correct: false },
                        { text: 'Сложение по модулю два и сдвиг', correct: false }
                    ]
                }
            ]
        },
        {
            id: 3,
            topic: '7_2_7 • Импульсная и потенциальная логика, уровни сигналов',
            variants: [
                {
                    q: 'В чём состоит различие между импульсной и потенциальной логикой представления разрядов?',
                    options: [
                        { text: 'Короткий импульс в такте или уровень в такте', correct: true },
                        { text: 'Число разрядов в слове и частота питания', correct: false },
                        { text: 'Наличие инвертора на выходе или его отсутствие', correct: false },
                        { text: 'Применение только биполярных транзисторов', correct: false }
                    ]
                },
                {
                    q: 'Какое соглашение принято в положительной потенциальной логике?',
                    options: [
                        { text: 'Единице соответствует более высокий потенциал', correct: true },
                        { text: 'Единице соответствует более низкий потенциал', correct: false },
                        { text: 'Нулю соответствует максимальное напряжение', correct: false },
                        { text: 'Оба логических уровня имеют знак минус', correct: false }
                    ]
                },
                {
                    q: 'Зачем в цифровых системах применяются тактирующие импульсы?',
                    options: [
                        { text: 'Для синхронизации процессов в устройстве', correct: true },
                        { text: 'Для полного устранения паразитных ёмкостей', correct: false },
                        { text: 'Для преобразования аналогового тока в свет', correct: false },
                        { text: 'Для замены источников питания микросхем', correct: false }
                    ]
                }
            ]
        },
        {
            id: 4,
            topic: '7_2_7 • Схемы ТТЛ: простой и сложный инвертор, ТТЛШ',
            variants: [
                {
                    q: 'Какой основной логический элемент лежит в основе схемной реализации ТТЛ?',
                    options: [
                        { text: 'Логический элемент И-НЕ', correct: true },
                        { text: 'Логический элемент исключающее ИЛИ', correct: false },
                        { text: 'Аналоговый компаратор напряжений', correct: false },
                        { text: 'Двухвходовой элемент запрета', correct: false }
                    ]
                },
                {
                    q: 'За счёт чего повышается быстродействие схемы ТТЛ со «сложным» инвертором по сравнению с «простым»?',
                    options: [
                        { text: 'Выходной эмиттерный повторитель быстрее заряжает ёмкость', correct: true },
                        { text: 'Полностью отключается источник питания при нуле', correct: false },
                        { text: 'Убираются все резисторы в базовых цепях', correct: false },
                        { text: 'Сигнал передаётся без изменения уровня напряжения', correct: false }
                    ]
                },
                {
                    q: 'Для чего в элементах ТТЛШ переходы база-коллектор транзисторов шунтируются диодами Шотки?',
                    options: [
                        { text: 'Уменьшить глубину насыщения и время рассасывания заряда', correct: true },
                        { text: 'Увеличить напряжение питания схемы до 24 В', correct: false },
                        { text: 'Превратить элемент И-НЕ в элемент ИЛИ-НЕ', correct: false },
                        { text: 'Исключить влияние температуры на сопротивление', correct: false }
                    ]
                }
            ]
        },
        {
            id: 5,
            topic: '7_2_7 • Открытый коллектор, монтажное ИЛИ и три состояния (Z)',
            variants: [
                {
                    q: 'Какую логическую функцию образуют объединённые выходы элементов с открытым коллектором при y = 1 на высоком уровне?',
                    options: [
                        { text: '«Монтажное ИЛИ» конъюнкций входов элементов', correct: true },
                        { text: '«Монтажное И» инверсий всех выходов', correct: false },
                        { text: 'Сложение по модулю два всех сигналов', correct: false },
                        { text: 'Последовательный сдвиг входного кода', correct: false }
                    ]
                },
                {
                    q: 'Почему выходы обычных элементов ТТЛ со сложным инвертором нельзя соединять напрямую друг с другом?',
                    options: [
                        { text: 'Возможен большой сквозной ток через открытые транзисторы', correct: true },
                        { text: 'Схема автоматически переходит в аналоговый режим', correct: false },
                        { text: 'Пропадает напряжение питания на всей плате', correct: false },
                        { text: 'Инвертируется опорное напряжение на входе', correct: false }
                    ]
                },
                {
                    q: 'В каком состоянии находится элемент с тремя состояниями при нулевом уровне на входе разрешения?',
                    options: [
                        { text: 'В Z-состоянии (выходные транзисторы закрыты)', correct: true },
                        { text: 'В режиме максимального сквозного тока', correct: false },
                        { text: 'В режиме генерации тактовых импульсов', correct: false },
                        { text: 'В режиме линейного усиления сигнала', correct: false }
                    ]
                }
            ]
        },
        {
            id: 6,
            topic: '7_2_7 • Параметры и характеристики логических элементов (формулы)',
            variants: [
                {
                    q: 'Какой формулой определяется потребляемая мощность P_n логического элемента при токах i_n^0 и i_n^1?',
                    options: [
                        { text: 'P_n = 0,5 · (P_n^0 + P_n^1) = i_n · E', correct: true },
                        { text: 'P_n = (P_n^1 − P_n^0) / E', correct: false },
                        { text: 'P_n = 2 · (i_n^0 + i_n^1) · E²', correct: false },
                        { text: 'P_n = i_n / E', correct: false }
                    ]
                },
                {
                    q: 'Каким выражением задаётся среднее время задержки распространения сигнала t_з?',
                    options: [
                        { text: 't_з = 0,5 · (t_з^(1,0) + t_з^(0,1))', correct: true },
                        { text: 't_з = t_з^(1,0) · t_з^(0,1)', correct: false },
                        { text: 't_з = |t_з^(1,0) − t_з^(0,1)|', correct: false },
                        { text: 't_з = 2 · (t_з^(1,0) + t_з^(0,1))', correct: false }
                    ]
                },
                {
                    q: 'Какой формулой определяется работа переключения A логического элемента и что она характеризует?',
                    options: [
                        { text: 'A = P_n · t_з; быстродействие и экономичность', correct: true },
                        { text: 'A = P_n / t_з; только входное сопротивление', correct: false },
                        { text: 'A = E · K_раз; число входов элемента', correct: false },
                        { text: 'A = U¹ − U⁰; только уровень питания', correct: false }
                    ]
                }
            ]
        },
        {
            id: 7,
            topic: '7_2_7 • Передаточная характеристика, помехоустойчивость и разветвление',
            variants: [
                {
                    q: 'Что обозначают границы U_п^0 и U_п^1 на передаточной характеристике логического элемента?',
                    options: [
                        { text: 'Пороги переключения в нуль и в единицу', correct: true },
                        { text: 'Максимальный и минимальный токи нагрузки', correct: false },
                        { text: 'Длительность фронта и спада импульса', correct: false },
                        { text: 'Сопротивления резисторов в цепи базы', correct: false }
                    ]
                },
                {
                    q: 'Что такое коэффициент разветвления по выходу K_раз логического элемента?',
                    options: [
                        { text: 'Макс. число однотипных схем на выходе', correct: true },
                        { text: 'Число логических входов у элемента', correct: false },
                        { text: 'Отношение напряжения питания к шуму', correct: false },
                        { text: 'Число состояний на выходе элемента', correct: false }
                    ]
                },
                {
                    q: 'При какой длительности помехи проявляется статическая помехоустойчивость логического элемента?',
                    options: [
                        { text: 'Значительно превосходящей время установления', correct: true },
                        { text: 'Значительно меньшей времени установления', correct: false },
                        { text: 'Равной ровно половине периода такта', correct: false },
                        { text: 'Только при нулевом напряжении питания', correct: false }
                    ]
                }
            ]
        },
        {
            id: 8,
            topic: '7_2_7 • ЭСЛ и КМОП логические элементы',
            variants: [
                {
                    q: 'В каких режимах работают транзисторы в элементах эмиттерно-связанной логики (ЭСЛ)?',
                    options: [
                        { text: 'В активном режиме или режиме отсечки', correct: true },
                        { text: 'В режиме глубокого насыщения и пробоя', correct: false },
                        { text: 'Только в ключевом режиме с диодами Шотки', correct: false },
                        { text: 'В режиме лавинного умножения тока', correct: false }
                    ]
                },
                {
                    q: 'Какие выходные логические функции формируются на выходах y и y₁ трёхвходового элемента ЭСЛ?',
                    options: [
                        { text: 'y реализует ИЛИ, а y₁ — ИЛИ-НЕ', correct: true },
                        { text: 'y реализует И, а y₁ — И-НЕ', correct: false },
                        { text: 'Оба выхода реализуют функцию ИСКЛЮЧАЮЩЕЕ ИЛИ', correct: false },
                        { text: 'y реализует повторитель, а y₁ — константу 0', correct: false }
                    ]
                },
                {
                    q: 'Каково главное преимущество КМОП логических элементов в статических состояниях?',
                    options: [
                        { text: 'Отсутствие сквозного тока и нулевая стат. мощность', correct: true },
                        { text: 'Большой ток в цепи затвора в покое', correct: false },
                        { text: 'Использование только одного типа канала', correct: false },
                        { text: 'Необходимость постоянного нагрева кристалла', correct: false }
                    ]
                }
            ]
        },
        {
            id: 9,
            topic: '7_3_7 • Полусумматор и полный одноразрядный сумматор',
            variants: [
                {
                    q: 'Какими логическими выражениями описываются сумма S и перенос P одноразрядного полусумматора для входов A и B?',
                    options: [
                        { text: 'S = A ⊕ B,  P = A · B', correct: true },
                        { text: 'S = A · B,  P = A ⊕ B', correct: false },
                        { text: 'S = A + B,  P = Ā · B', correct: false },
                        { text: 'S = A ⊙ B,  P = A + B', correct: false }
                    ]
                },
                {
                    q: 'Почему для арифметического сложения двоичных цифр нельзя использовать обычный логический элемент ИЛИ?',
                    options: [
                        { text: 'При 1 + 1 логическое ИЛИ даёт 1 вместо 10₂', correct: true },
                        { text: 'Элемент ИЛИ не имеет двух входных линий', correct: false },
                        { text: 'Логическое ИЛИ работает только с отрицательными числами', correct: false },
                        { text: 'Элемент ИЛИ инвертирует входные сигналы', correct: false }
                    ]
                },
                {
                    q: 'Какими формулами задаются сумма S и перенос P полного одноразрядного сумматора по входам A, B и P_i?',
                    options: [
                        { text: 'S = (A ⊕ B) ⊕ P_i,  P = P_i(A ⊕ B) + A·B', correct: true },
                        { text: 'S = A · B · P_i,  P = A ⊕ B ⊕ P_i', correct: false },
                        { text: 'S = A + B + P_i,  P = Ā · B · P_i', correct: false },
                        { text: 'S = (A ⊕ B) · P_i,  P = A · B · P_i', correct: false }
                    ]
                }
            ]
        },
        {
            id: 10,
            topic: '7_3_7 • Многоразрядные сумматоры, переносы и каскадирование',
            variants: [
                {
                    q: 'Каково главное достоинство последовательного многоразрядного сумматора и его основной недостаток?',
                    options: [
                        { text: 'Простота реализации, но большое время сложения', correct: true },
                        { text: 'Наивысшее быстродействие, но сложная схема', correct: false },
                        { text: 'Отсутствие тактирования и нулевая задержка', correct: false },
                        { text: 'Сложение сразу всех разрядов за один шаг', correct: false }
                    ]
                },
                {
                    q: 'Какой случай даёт максимальное время распространения переноса в параллельном сумматоре с последовательным переносом?',
                    options: [
                        { text: 'Перенос из младшего разряда идёт через все разряды', correct: true },
                        { text: 'Оба слагаемых равны нулю во всех разрядах', correct: false },
                        { text: 'Старший разряд имеет нулевой вход переноса', correct: false },
                        { text: 'Входные коды подаются не одновременно', correct: false }
                    ]
                },
                {
                    q: 'Как соединяются сигналы переноса при каскадировании многоразрядных сумматоров для увеличения разрядности?',
                    options: [
                        { text: 'Выход P младшего каскада — на вход P_i старшего', correct: true },
                        { text: 'Все выходы P объединяются в один общий выход', correct: false },
                        { text: 'Вход P_i старшего каскада подключается к земле', correct: false },
                        { text: 'Выход P старшего каскада подаётся на вход A младшего', correct: false }
                    ]
                }
            ]
        },
        {
            id: 11,
            topic: '7_3_7 • Полувычитатель, полный вычитатель и сумматор-вычитатель',
            variants: [
                {
                    q: 'Какими логическими выражениями задаются разность R и заём Z одноразрядного полувычитателя для A и B?',
                    options: [
                        { text: 'R = A ⊕ B,  Z = Ā · B', correct: true },
                        { text: 'R = A · B,  Z = A ⊕ B', correct: false },
                        { text: 'R = Ā · B,  Z = A ⊕ B', correct: false },
                        { text: 'R = A + B,  Z = A · B', correct: false }
                    ]
                },
                {
                    q: 'Какими формулами описываются разность R и сигнал займа Z полного одноразрядного вычитателя?',
                    options: [
                        { text: 'R = A ⊕ B ⊕ Z_i,  Z = Ā·(B ⊕ Z_i) + B·Z_i', correct: true },
                        { text: 'R = A · B · Z_i,  Z = A ⊕ B ⊕ Z_i', correct: false },
                        { text: 'R = Ā · (B ⊕ Z_i),  Z = A ⊕ B ⊕ Z_i', correct: false },
                        { text: 'R = A + B − Z_i,  Z = A · B · Z_i', correct: false }
                    ]
                },
                {
                    q: 'Как работает управляющий элемент DD2 (исключающее ИЛИ) в схеме сумматора-вычитателя при K = 0 и K = 1?',
                    options: [
                        { text: 'При K = 0 повторяет A (сложение), при K = 1 инвертирует A (вычитание)', correct: true },
                        { text: 'При K = 0 всегда выдаёт 1, а при K = 1 всегда 0', correct: false },
                        { text: 'При K = 0 выполняет вычитание, а при K = 1 — сложение', correct: false },
                        { text: 'При K = 1 отключает вход B от всей схемы', correct: false }
                    ]
                }
            ]
        },
        {
            id: 12,
            topic: '7_4_7 • Дешифраторы и шифраторы (в том числе приоритетные)',
            variants: [
                {
                    q: 'Какое условие выполняется для полного дешифратора с n входами и N выходами?',
                    options: [
                        { text: 'N = 2^n', correct: true },
                        { text: 'N = 2 · n', correct: false },
                        { text: 'N < 2^n', correct: false },
                        { text: 'N = log₂(n)', correct: false }
                    ]
                },
                {
                    q: 'Какое преобразование выполняет обычный шифратор?',
                    options: [
                        { text: 'Унитарный код из N линий — в двоичный из n линий', correct: true },
                        { text: 'Двоичный код из n линий — в унитарный из 2^n линий', correct: false },
                        { text: 'Аналоговый сигнал — в последовательность импульсов', correct: false },
                        { text: 'Код Грея — в семисегментный код индикатора', correct: false }
                    ]
                },
                {
                    q: 'Для чего применяется приоритетный шифратор и какой логарифм он помогает приближённо вычислять?',
                    options: [
                        { text: 'При нескольких активных входах; приближённо log₂(X) ≈ p', correct: true },
                        { text: 'Только при одном активном входе; точно log₁₀(X)', correct: false },
                        { text: 'Для умножения двоичных чисел; вычисляет 2^X', correct: false },
                        { text: 'Для устранения дребезга контактов; вычисляет √X', correct: false }
                    ]
                }
            ]
        },
        {
            id: 13,
            topic: '7_5_7 • Преобразователи кодов, BCD, семисегментный индикатор и код Грея',
            variants: [
                {
                    q: 'Сколько комбинаций являются запрещёнными в обычном четырёхбитном двоично-десятичном (BCD) коде?',
                    options: [
                        { text: '6 комбинаций из 16 возможных', correct: true },
                        { text: '10 комбинаций из 16 возможных', correct: false },
                        { text: '0 комбинаций, используются все 16', correct: false },
                        { text: '2 комбинации из 8 возможных', correct: false }
                    ]
                },
                {
                    q: 'По какой формуле выполняется перевод числа из прямого двоичного кода x в код Грея y?',
                    options: [
                        { text: 'y_i = x_i XOR x_(i+1), при i = N−1 считать x_(i+1) = 0', correct: true },
                        { text: 'y_i = x_i AND x_(i+1), при i = 0 считать x_0 = 1', correct: false },
                        { text: 'y_i = x_i OR x_(i+1), при i = N−1 считать x_(i+1) = 1', correct: false },
                        { text: 'y_i = NOT(x_i) XOR x_(i−1)', correct: false }
                    ]
                },
                {
                    q: 'Чем удобен одношаговый код Грея при случайном переходе между соседними состояниями?',
                    options: [
                        { text: 'Ошибка возникает только в одном разряде', correct: true },
                        { text: 'Одновременно изменяются все разряды кода', correct: false },
                        { text: 'Полностью исчезают любые помехи в канале', correct: false },
                        { text: 'Не требуется декодирование на приёмной стороне', correct: false }
                    ]
                }
            ]
        },
        {
            id: 14,
            topic: '7_6_7 • Мультиплексоры, демультиплексоры и коммутаторы',
            variants: [
                {
                    q: 'Какую функцию выполняет мультиплексор (MS) с n адресными входами и выходом Y?',
                    options: [
                        { text: 'Коммутирует один из 2^n информационных входов на выход Y', correct: true },
                        { text: 'Распределяет один входной сигнал по 2^n выходам', correct: false },
                        { text: 'Сравнивает два n-разрядных двоичных числа', correct: false },
                        { text: 'Вычисляет арифметическую сумму двух кодов', correct: false }
                    ]
                },
                {
                    q: 'Для чего служат входы E и OE в мультиплексоре и демультиплексоре?',
                    options: [
                        { text: 'E — стробирование, OE — перевод выхода в третье состояние', correct: true },
                        { text: 'Оба входа задают номер активного информационного входа', correct: false },
                        { text: 'E — питание схемы, OE — сброс всех счётчиков', correct: false },
                        { text: 'E — тактирование, OE — инверсия адресного кода', correct: false }
                    ]
                },
                {
                    q: 'Какую задачу решает последовательное соединение DMX и MX при N_in = N_out?',
                    options: [
                        { text: 'Разуплотнение высокоскоростного канала и обратное объединение', correct: true },
                        { text: 'Преобразование двоичного кода в семисегментный', correct: false },
                        { text: 'Арифметическое вычитание многоразрядных чисел', correct: false },
                        { text: 'Определение большинства единиц на входах', correct: false }
                    ]
                }
            ]
        },
        {
            id: 15,
            topic: '7_7 • Схемы сравнения (компараторы) и мажоритарные элементы',
            variants: [
                {
                    q: 'Какие выходные сигналы формирует универсальная схема сравнения (цифровой компаратор) для кодов X и Y?',
                    options: [
                        { text: 'Сигналы для условий X = Y, X < Y и X > Y', correct: true },
                        { text: 'Только один сигнал переноса в старший разряд', correct: false },
                        { text: 'Унитарный код номера наибольшего входа', correct: false },
                        { text: 'Разность X − Y в виде семисегментного кода', correct: false }
                    ]
                },
                {
                    q: 'Как работает мажоритарный элемент и что считается большинством при чётном числе входов n?',
                    options: [
                        { text: 'По большинству сигналов; при чётном n большинство — n/2 + 1', correct: true },
                        { text: 'По меньшинству сигналов; при чётном n большинство — n/2', correct: false },
                        { text: 'Выдаёт 1 только при всех единицах на входах', correct: false },
                        { text: 'Работает только при n = 3 и без элементов И/ИЛИ', correct: false }
                    ]
                },
                {
                    q: 'В каких системах находят применение мажоритарные элементы?',
                    options: [
                        { text: 'В высоконадёжных системах резервирования и помехоустойчивой связи', correct: true },
                        { text: 'Только в аналоговых усилителях низкой частоты', correct: false },
                        { text: 'Исключительно в светодиодных семисегментных индикаторах', correct: false },
                        { text: 'Только в схемах деления напряжения на резисторах', correct: false }
                    ]
                }
            ]
        }
    ]
},
{
    id: 'part2_par8_sequential_memory_devices',
    badge: 'Часть II • § 8 (8_1–8_6)',
    title: 'Последовательностные устройства, счётчики, регистры и ЗУ',
    description: 'Теоретические вопросы по восьмому параграфу второй части схемотехники: последовательностные схемы и триггеры (RS, JK, T, D), счётчики (синхронные, асинхронные, реверсивные, с произвольным модулем счёта, кольцевые, Джонсона, декадные), регистры памяти и сдвига, ОЗУ (SRAM, DRAM, FRAM, MRAM), ПЗУ (ROM, PROM, EPROM, EEPROM), флэш-память и иерархия ЗУ.',
    available: true,
    questions: [
        {
            id: 1,
            topic: '8_1 • Последовательностные схемы и триггеры: общие свойства',
            variants: [
                {
                    q: 'От чего зависят выходные сигналы последовательностной схемы в данный момент времени?',
                    options: [
                        { text: 'От текущих входов и истории прошлых состояний', correct: true },
                        { text: 'Только от мгновенных значений входных сигналов', correct: false },
                        { text: 'Исключительно от напряжения питания микросхемы', correct: false },
                        { text: 'Только от сопротивления выходных цепей нагрузки', correct: false }
                    ]
                },
                {
                    q: 'Из каких основных функциональных блоков состоит обобщённая схема триггера?',
                    options: [
                        { text: 'Устройства управления (УУ) и триггерной ячейки (ТЯ)', correct: true },
                        { text: 'Дешифратора адреса и матрицы плавких перемычек', correct: false },
                        { text: 'Сумматора по модулю два и схемы задержки такта', correct: false },
                        { text: 'Усилителя считывания и конденсатора регенерации', correct: false }
                    ]
                },
                {
                    q: 'Какое основное свойство характеризует триггер как элементарную ячейку памяти?',
                    options: [
                        { text: 'Сохранение устойчивого состояния после снятия входа', correct: true },
                        { text: 'Непрерывное усиление аналоговых сигналов без искажений', correct: false },
                        { text: 'Автоматический сброс в ноль при каждом такте', correct: false },
                        { text: 'Преобразование параллельного кода в последовательный', correct: false }
                    ]
                }
            ]
        },
        {
            id: 2,
            topic: '8_1 • Синхронизация триггеров и их основные виды',
            variants: [
                {
                    q: 'Какие способы срабатывания различают у тактируемых (синхронных) триггеров?',
                    options: [
                        { text: 'По уровню, по фронту, с задержкой или многотактные', correct: true },
                        { text: 'Только по отрицательному напряжению на входе S', correct: false },
                        { text: 'Исключительно при полном отключении питания', correct: false },
                        { text: 'Только при подаче ультрафиолетового излучения', correct: false }
                    ]
                },
                {
                    q: 'В чём состоит главное отличие асинхронных триггеров от синхронных (тактируемых)?',
                    options: [
                        { text: 'Запись идёт сразу при поступлении входного сигнала', correct: true },
                        { text: 'Переключение возможно только по заднему фронту C', correct: false },
                        { text: 'В схеме полностью отсутствует обратная связь', correct: false },
                        { text: 'Выходной сигнал всегда равен логической единице', correct: false }
                    ]
                },
                {
                    q: 'Какие основные функциональные виды триггеров выделяют по поведению выходов?',
                    options: [
                        { text: 'RS-, JK-, T- и D-триггеры', correct: true },
                        { text: 'SRAM-, DRAM-, PROM- и FLASH-триггеры', correct: false },
                        { text: 'ТТЛ-, ЭСЛ-, КМОП- и МНОП-триггеры', correct: false },
                        { text: 'СОЗУ-, ОЗУ-, БЗУ- и ВЗУ-триггеры', correct: false }
                    ]
                }
            ]
        },
        {
            id: 3,
            topic: '8_1 • RS-триггер и его разновидности (E-, S-, R-триггеры)',
            variants: [
                {
                    q: 'Какое состояние принимает классический RS-триггер при S = 0, R = 0 и при запрещённой комбинации S = R = 1?',
                    options: [
                        { text: 'Хранит Qⁿ при 00; даёт неопределённость X при 11', correct: true },
                        { text: 'Сбрасывается в 0 при 00; хранит Qⁿ при 11', correct: false },
                        { text: 'Устанавливается в 1 при 00; сбрасывается при 11', correct: false },
                        { text: 'Инвертирует Qⁿ при 00; даёт 1 при 11', correct: false }
                    ]
                },
                {
                    q: 'Как ведут себя E-, S- и R-триггеры при сочетании управляющих сигналов S = R = 1?',
                    options: [
                        { text: 'E хранит, S ставит 1, R ставит 0', correct: true },
                        { text: 'E ставит 1, S хранит, R инвертирует', correct: false },
                        { text: 'Все три переходят в запрещённое состояние X', correct: false },
                        { text: 'E сбрасывает в 0, S и R ставят 1', correct: false }
                    ]
                },
                {
                    q: 'Какие состояния выходов RS-триггера соответствуют установке (S = 1, R = 0) и сбросу (S = 0, R = 1)?',
                    options: [
                        { text: 'Установка даёт Q = 1, сброс даёт Q = 0', correct: true },
                        { text: 'Установка даёт Q = 0, сброс даёт Q = 1', correct: false },
                        { text: 'Оба сочетания дают Q = 1 и Q̄ = 1', correct: false },
                        { text: 'Оба сочетания сохраняют старое значение Qⁿ', correct: false }
                    ]
                }
            ]
        },
        {
            id: 4,
            topic: '8_1 • JK-, T- и D-триггеры: таблицы состояний и функции',
            variants: [
                {
                    q: 'Что происходит с состоянием JK-триггера при активном такте и комбинации входов J = 1, K = 1?',
                    options: [
                        { text: 'Триггер «опрокидывается» в Qⁿ⁺¹ = Q̄ⁿ', correct: true },
                        { text: 'Состояние остаётся неизменным Qⁿ⁺¹ = Qⁿ', correct: false },
                        { text: 'Выход жёстко фиксируется в логическом нуле', correct: false },
                        { text: 'Возникает запрещённое неопределённое состояние', correct: false }
                    ]
                },
                {
                    q: 'Во сколько раз счётный T-триггер делит частоту входных импульсов и чему равно Qⁿ⁺¹ при T = 1?',
                    options: [
                        { text: 'Делит в 2 раза; при T = 1 имеем Qⁿ⁺¹ = Q̄ⁿ', correct: true },
                        { text: 'Умножает в 2 раза; при T = 1 имеем Qⁿ⁺¹ = 1', correct: false },
                        { text: 'Делит в 4 раза; при T = 1 имеем Qⁿ⁺¹ = Qⁿ', correct: false },
                        { text: 'Не меняет частоту; при T = 1 имеем Qⁿ⁺¹ = 0', correct: false }
                    ]
                },
                {
                    q: 'Какова отличительная особенность D-триггера (триггера задержки)?',
                    options: [
                        { text: 'Фиксирует входной сигнал к моменту такта с задержкой на такт', correct: true },
                        { text: 'Имеет два раздельных входа J и K без входа данных', correct: false },
                        { text: 'Работает только при отсутствии синхроимпульсов', correct: false },
                        { text: 'Автоматически суммирует два числа по модулю два', correct: false }
                    ]
                }
            ]
        },
        {
            id: 5,
            topic: '8_2 • Модуль счёта, деление частоты и быстродействие счётчика',
            variants: [
                {
                    q: 'Чему равен модуль счёта K_сч двоичного счётчика из n разрядов и выходная частота при входной f_вх?',
                    options: [
                        { text: 'K_сч = 2ⁿ,  f_вых = f_вх / K_сч', correct: true },
                        { text: 'K_сч = 2·n,  f_вых = f_вх · K_сч', correct: false },
                        { text: 'K_сч = n²,  f_вых = f_вх − K_сч', correct: false },
                        { text: 'K_сч = 2ⁿ⁻¹ ,  f_вых = f_вх + K_сч', correct: false }
                    ]
                },
                {
                    q: 'Что такое время установления счётчика t_уст и чем ещё характеризуется его быстродействие?',
                    options: [
                        { text: 'Время до установления кода после импульса; также f_сч', correct: true },
                        { text: 'Длительность питания кристалла; также число входов R', correct: false },
                        { text: 'Число разрядов по шине D; также ёмкость конденсатора', correct: false },
                        { text: 'Период регенерации ячеек; также напряжение U_PR', correct: false }
                    ]
                },
                {
                    q: 'Что происходит с трёхразрядным двоичным суммирующим счётчиком (K_сч = 8) при приходе восьмого импульса?',
                    options: [
                        { text: 'Возвращается в нулевое состояние (000)', correct: true },
                        { text: 'Переходит в состояние 111 и останавливается', correct: false },
                        { text: 'Увеличивает число триггеров до четырёх', correct: false },
                        { text: 'Начинает считать в обратном коде Грея', correct: false }
                    ]
                }
            ]
        },
        {
            id: 6,
            topic: '8_2 • Классификация счётчиков и обобщённая схема счётчика',
            variants: [
                {
                    q: 'По какому признаку различают кольцевые счётчики и счётчики Джонсона?',
                    options: [
                        { text: 'Кольцевой — по позиции 1/0; Джонсона — по числу 1/0', correct: true },
                        { text: 'Кольцевой — только асинхронный; Джонсона — только вычитающий', correct: false },
                        { text: 'Кольцевой — на конденсаторах; Джонсона — на диодах', correct: false },
                        { text: 'Кольцевой — без триггеров; Джонсона — без тактов', correct: false }
                    ]
                },
                {
                    q: 'Каково назначение входной и выходной логики в обобщённой схеме счётчика?',
                    options: [
                        { text: 'Входная управляет счётом; выходная даёт P(Z) и конец счёта', correct: true },
                        { text: 'Входная питает матрицу; выходная стирает данные', correct: false },
                        { text: 'Входная делит частоту; выходная формирует адрес RAM', correct: false },
                        { text: 'Обе служат только для регенерации зарядов', correct: false }
                    ]
                },
                {
                    q: 'Какое назначение имеют входы U/D, R и D₀…D_n₋₁ / W в обобщённой схеме счётчика?',
                    options: [
                        { text: 'U/D — направление, R — сброс, D и W — предустановка', correct: true },
                        { text: 'U/D — питание, R — чтение, D и W — стирание', correct: false },
                        { text: 'U/D — такт, R — выход переноса, D и W — сдвиг', correct: false },
                        { text: 'U/D — адрес строки, R — адрес столбца, D — выход', correct: false }
                    ]
                }
            ]
        },
        {
            id: 7,
            topic: '8_2 • Асинхронные и синхронные двоичные счётчики, переносы',
            variants: [
                {
                    q: 'Как соединяются разряды в простейшем асинхронном суммирующем счётчике и чем он ограничен при росте n?',
                    options: [
                        { text: 'Выход Q̄_k — на C_(k+1); растёт суммарная задержка переноса', correct: true },
                        { text: 'Все C соединены вместе; отсутствует задержка вовсе', correct: false },
                        { text: 'Выход Q_k — на R_(k+1); счётчик не сбрасывается', correct: false },
                        { text: 'Триггеры работают без тактовых переходов', correct: false }
                    ]
                },
                {
                    q: 'Что нужно изменить в асинхронном суммирующем счётчике, чтобы получить вычитающий счётчик?',
                    options: [
                        { text: 'Использовать прямые выходы Q вместо инверсных Q̄', correct: true },
                        { text: 'Удалить вход сброса R со всех триггеров', correct: false },
                        { text: 'Заменить D-триггеры на резистивные делители', correct: false },
                        { text: 'Подавать сигнал U/D на все информационные входы', correct: false }
                    ]
                },
                {
                    q: 'Во сколько раз максимальная частота счёта синхронного счётчика с параллельным переносом выше при последовательном переносе?',
                    options: [
                        { text: 'Может быть увеличена в (n − 1) раз', correct: true },
                        { text: 'Всегда меньше в 2ⁿ раз при любом n', correct: false },
                        { text: 'Остаётся строго равной 1 Гц независимо от n', correct: false },
                        { text: 'Увеличивается ровно на 2 единицы без деления', correct: false }
                    ]
                }
            ]
        },
        {
            id: 8,
            topic: '8_2 • Произвольный модуль счёта, ЦИС счётчиков и наращивание разрядности',
            variants: [
                {
                    q: 'Какие два основных способа построения счётчиков с произвольным модулем счёта рассматриваются в курсе?',
                    options: [
                        { text: 'С принудительным сбросом и с принудительным насчётом', correct: true },
                        { text: 'С аналоговым суммированием и с фотошаблоном', correct: false },
                        { text: 'С ультрафиолетовым сбросом и с магнитным кольцом', correct: false },
                        { text: 'С ассоциативным поиском и с плавающим затвором', correct: false }
                    ]
                },
                {
                    q: 'Какой код загружается по входам предустановки в счётчике с принудительным насчётом до модуля K?',
                    options: [
                        { text: 'Дополнение K до 2ⁿ (код 2ⁿ − K)', correct: true },
                        { text: 'Всегда нулевой код 00…0 независимо от K', correct: false },
                        { text: 'Только единичный код 11…1 на всех разрядах', correct: false },
                        { text: 'Обратный код числа K в системе счисления 10', correct: false }
                    ]
                },
                {
                    q: 'Каков коэффициент деления K_дел у программируемого делителя на базе счётчика с K_сч = 10 и предустановкой K?',
                    options: [
                        { text: 'K_дел = 10 − K,  f_вых = f_вх / K_дел', correct: true },
                        { text: 'K_дел = 10 + K,  f_вых = f_вх · K_дел', correct: false },
                        { text: 'K_дел = 10 · K,  f_вых = f_вх − K_дел', correct: false },
                        { text: 'K_дел = K / 10,  f_вых = f_вх + K_дел', correct: false }
                    ]
                }
            ]
        },
        {
            id: 9,
            topic: '8_3 • Регистры: классификация, регистры памяти и сдвига',
            variants: [
                {
                    q: 'Какой признак является основным при классификации регистров по способу работы с данными?',
                    options: [
                        { text: 'Приём и выдача: параллельный, последовательный, комб.', correct: true },
                        { text: 'Наличие ультрафиолетового окна в корпусе', correct: false },
                        { text: 'Использование только ферритовых сердечников', correct: false },
                        { text: 'Напряжение питания строго 24 В постоянного тока', correct: false }
                    ]
                },
                {
                    q: 'Чем характеризуются регистры памяти по своей структуре и назначению?',
                    options: [
                        { text: 'Набор триггеров с общей шиной C для хранения кода', correct: true },
                        { text: 'Передача бита по цепочке от разряда к разряду', correct: false },
                        { text: 'Долговременное хранение терабайтов файлов', correct: false },
                        { text: 'Выполнение только деления частоты в 100 раз', correct: false }
                    ]
                },
                {
                    q: 'Что происходит в регистре сдвига с приходом каждого тактового импульса?',
                    options: [
                        { text: 'Содержимое каждого триггера переписывается в соседний', correct: true },
                        { text: 'Все разряды автоматически обнуляются без записи', correct: false },
                        { text: 'Порядок цифр инвертируется в обратный код', correct: false },
                        { text: 'Отключается питание всех последующих разрядов', correct: false }
                    ]
                }
            ]
        },
        {
            id: 10,
            topic: '8_3 • Сдвиговые регистры, арифметика сдвигом и универсальные регистры',
            variants: [
                {
                    q: 'Каким операциям сдвига соответствуют умножение и целочисленное деление двоичного числа на 2?',
                    options: [
                        { text: 'Умножение — сдвиг влево; деление — сдвиг вправо', correct: true },
                        { text: 'Умножение — сдвиг вправо; деление — сдвиг влево', correct: false },
                        { text: 'Обе операции требуют только сброса всех триггеров', correct: false },
                        { text: 'Деление выполняется сдвигом влево с записью 1', correct: false }
                    ]
                },
                {
                    q: 'Какие режимы работы универсального регистра задают комбинации сигналов SR и SL при активном разрешении?',
                    options: [
                        { text: '00 — хранение, 10 — вправо, 01 — влево, 11 — парал. запись', correct: true },
                        { text: '00 — сброс, 10 — чтение, 01 — стирание, 11 — пауза', correct: false },
                        { text: '11 — хранение, 00 — парал. запись, 10 — влево, 01 — вправо', correct: false },
                        { text: 'Любая комбинация SR и SL всегда сбрасывает регистр', correct: false }
                    ]
                },
                {
                    q: 'Сколько тактовых импульсов нужно для параллельного ввода четырёхразрядного слова в последовательный сдвиговый регистр вправо?',
                    options: [
                        { text: 'Четыре тактовых импульса (по одному на разряд)', correct: true },
                        { text: 'Один тактовый импульс для всех четырёх разрядов', correct: false },
                        { text: 'Шестнадцать импульсов независимо от разрядности', correct: false },
                        { text: 'Ни одного, запись идёт без синхронизации', correct: false }
                    ]
                }
            ]
        },
        {
            id: 11,
            topic: '8_3 • Кольцевые счётчики, счётчики Джонсона и декадные счётчики',
            variants: [
                {
                    q: 'Чему равен модуль счёта K_сч простого кольцевого счётчика и счётчика Джонсона из n разрядов?',
                    options: [
                        { text: 'Кольцевого K_сч = n; счётчика Джонсона K_сч = 2·n', correct: true },
                        { text: 'Кольцевого K_сч = 2·n; счётчика Джонсона K_сч = n', correct: false },
                        { text: 'Оба имеют модуль счёта строго 2ⁿ при любом n', correct: false },
                        { text: 'Кольцевого K_сч = 1; счётчика Джонсона K_сч = n²', correct: false }
                    ]
                },
                {
                    q: 'В чём главный недостаток простого кольцевого счётчика и зачем нужна коррекция состояния?',
                    options: [
                        { text: 'Низкая помехозащищённость; коррекция возвращает в цикл', correct: true },
                        { text: 'Слишком большой модуль 2ⁿ; коррекция уменьшает его', correct: false },
                        { text: 'Невозможность работать с тактами; коррекция даёт C', correct: false },
                        { text: 'Потеря данных при чтении; коррекция нужна для RAM', correct: false }
                    ]
                },
                {
                    q: 'Как можно получить нечётный модуль счёта у четырёхразрядного счётчика Джонсона?',
                    options: [
                        { text: 'Подать на вход 1-го разряда сигнал Q̄₄·Q̄₃ вместо Q̄₄', correct: true },
                        { text: 'Отключить тактовый сигнал C от всех триггеров', correct: false },
                        { text: 'Соединить выход Q₁ напрямую со входом сброса R', correct: false },
                        { text: 'Увеличить число триггеров в цепи вдвое без обратных связей', correct: false }
                    ]
                }
            ]
        },
        {
            id: 12,
            topic: '8_4 • Запоминающие устройства: классификация и информационная ёмкость',
            variants: [
                {
                    q: 'Какой формулой определяется информационная ёмкость N ЗУ при разрядности адреса n и длине слова m?',
                    options: [
                        { text: 'N = 2ⁿ × m', correct: true },
                        { text: 'N = 2 · n + m', correct: false },
                        { text: 'N = n^m + 2', correct: false },
                        { text: 'N = (2ⁿ) / m', correct: false }
                    ]
                },
                {
                    q: 'Чем отличаются адресные запоминающие устройства от ассоциативных ЗУ?',
                    options: [
                        { text: 'Адресные — по коду адреса; ассоциативные — по содержанию', correct: true },
                        { text: 'Адресные — энергонезависимые; ассоциативные — только ROM', correct: false },
                        { text: 'Адресные — одноразрядные; ассоциативные — только магнитные', correct: false },
                        { text: 'Различий нет, оба термина обозначают кэш процессора', correct: false }
                    ]
                },
                {
                    q: 'Какие основные узлы входят в состав типового цифрового запоминающего устройства?',
                    options: [
                        { text: 'Дешифратор адреса, матрица, выходная часть, схема упр.', correct: true },
                        { text: 'АЛУ, регистр флагов, шифратор клавиатуры, тактовый генератор', correct: false },
                        { text: 'Полусумматор, компаратор кодов, мажоритарный элемент', correct: false },
                        { text: 'Только конденсатор регенерации и фотошаблон', correct: false }
                    ]
                }
            ]
        },
        {
            id: 13,
            topic: '8_4 • Статические (SRAM) и динамические (DRAM) ОЗУ, энергонезависимые RAM',
            variants: [
                {
                    q: 'В чём состоит ключевое конструктивное и эксплуатационное различие между SRAM и DRAM?',
                    options: [
                        { text: 'SRAM — на триггерах, быстрее; DRAM — на конденсаторах, ёмче', correct: true },
                        { text: 'SRAM требует регенерации каждые мс; DRAM не имеет утечек', correct: false },
                        { text: 'SRAM хранит данные без питания; DRAM — только на магнитах', correct: false },
                        { text: 'DRAM быстрее и дороже SRAM, поэтому стоит в кэше', correct: false }
                    ]
                },
                {
                    q: 'Почему динамические ОЗУ требуют периодической регенерации записанной информации?',
                    options: [
                        { text: 'Заряд конденсатора ячейки теряется из-за токов утечки', correct: true },
                        { text: 'Триггерная ячейка самопроизвольно меняет полярность питания', correct: false },
                        { text: 'При чтении стираются все остальные строки матрицы', correct: false },
                        { text: 'Адресный дешифратор сбрасывает разрядные шины в 1', correct: false }
                    ]
                },
                {
                    q: 'Какой принцип хранения данных лежит в основе энергонезависимых ОЗУ типов FRAM и MRAM?',
                    options: [
                        { text: 'FRAM — поляризация сегнетоэлектрика; MRAM — намагниченность', correct: true },
                        { text: 'FRAM — плавкие перемычки; MRAM — УФ-рассасывание заряда', correct: false },
                        { text: 'Оба используют встроенную литиевую батарейку в корпусе', correct: false },
                        { text: 'Оба хранят бит только пока подан тактовый сигнал C', correct: false }
                    ]
                }
            ]
        },
        {
            id: 14,
            topic: '8_4 • Постоянные запоминающие устройства: ROM, PROM, EPROM, EEPROM',
            variants: [
                {
                    q: 'В каких режимах работают все виды ПЗУ (включая предварительно запрограммированные ППЗУ и РПЗУ)?',
                    options: [
                        { text: 'Только в режимах хранения и считывания', correct: true },
                        { text: 'В режимах свободной записи, регенерации и сброса', correct: false },
                        { text: 'Только в режиме циклического сдвига разрядов', correct: false },
                        { text: 'В режиме непрерывного аналогового усиления', correct: false }
                    ]
                },
                {
                    q: 'Каким способом выполняется стирание информации в микросхемах EPROM (РПЗУ-УФ) и EEPROM (РПЗУ-ЭС)?',
                    options: [
                        { text: 'EPROM — ультрафиолетом; EEPROM — электрическим сигналом', correct: true },
                        { text: 'EPROM — электричеством; EEPROM — ультрафиолетом', correct: false },
                        { text: 'Оба стираются только плавлением металлических перемычек', correct: false },
                        { text: 'Оба не стираются после изготовления на заводе', correct: false }
                    ]
                },
                {
                    q: 'Как меняются пороговое напряжение и состояние ячейки МНОП / ЛИЗМОП при накоплении заряда?',
                    options: [
                        { text: 'Порог смещается; заряд под затвором меняет состояние', correct: true },
                        { text: 'Порог становится равен нулю во всех режимах работы', correct: false },
                        { text: 'Ячейка превращается в резистор постоянного номинала', correct: false },
                        { text: 'Состояние зависит только от частоты входного сигнала', correct: false }
                    ]
                }
            ]
        },
        {
            id: 15,
            topic: '8_5 и 8_6 • Флэш-память и иерархия запоминающих устройств ЭВМ',
            variants: [
                {
                    q: 'Какие механизмы используются во флэш-памяти для заряда и стирания плавающего затвора?',
                    options: [
                        { text: 'Заряд — лавинная инжекция; стирание — туннелирование', correct: true },
                        { text: 'Заряд — нагрев лазером; стирание — магнитное поле', correct: false },
                        { text: 'Заряд — разряд батарейки; стирание — фотошаблон', correct: false },
                        { text: 'Обе операции идут только через плавкие перемычки', correct: false }
                    ]
                },
                {
                    q: 'Для чего в микросхемах флэш-памяти первого направления предусмотрен загрузочный блок (Boot-блок)?',
                    options: [
                        { text: 'Аппаратно защищённое хранение программ инициализации', correct: true },
                        { text: 'Временная буферизация данных между ВЗУ и диском', correct: false },
                        { text: 'Формирование тактовых импульсов для процессора', correct: false },
                        { text: 'Преобразование двоичного кода в семисегментный', correct: false }
                    ]
                },
                {
                    q: 'Как соотносятся быстродействие и объём по уровням иерархии ЗУ: СОЗУ/кэш, ОЗУ, БЗУ и ВЗУ?',
                    options: [
                        { text: 'Кэш/СОЗУ — быстрейшие и малые; ВЗУ — ёмкие и медленнее', correct: true },
                        { text: 'ВЗУ быстрее кэша и имеет меньший период обращения', correct: false },
                        { text: 'БЗУ служит для долговременного хранения всей ОС', correct: false },
                        { text: 'Все уровни имеют одинаковое время доступа и объём', correct: false }
                    ]
                }
            ]
        }
    ]
}

];
// --- СОСТОЯНИЕ И ЛОГИКА ТЕСТОВ ---
let testState = {
    chapterId: null,
    variantByQuestionId: {}, // { [qId]: variantIndex }
    selectedAnswers: {},     // { [qId]: optionIndex }
    submitted: false
};

function getTestChapterById(chapterId) {
    return TEST_CHAPTERS.find(ch => ch.id === chapterId) || null;
}

function findFirstExistingEl(ids) {
    for (const id of ids) {
        const el = document.getElementById(id);
        if (el) return el;
    }
    return null;
}

function ensureTestsWorkspace() {
    const screen = document.getElementById('screen-tests');
    if (!screen) return null;

    let chaptersEl = findFirstExistingEl([
        'tests-chapters-list',
        'test-chapters-container',
        'chapters-list'
    ]);
    let runnerEl = findFirstExistingEl([
        'tests-runner-container',
        'test-runner',
        'tests-active-area'
    ]);
    let questionsEl = findFirstExistingEl([
        'tests-questions-container',
        'test-questions-list',
        'questions-container'
    ]);
    let submitBtn = findFirstExistingEl([
        'btn-submit-test',
        'submit-test-btn',
        'btn-check-test'
    ]);
    let resultEl = findFirstExistingEl([
        'tests-result-box',
        'test-result',
        'tests-result'
    ]);

    if (!chaptersEl) {
        chaptersEl = document.createElement('div');
        chaptersEl.id = 'tests-chapters-list';
        chaptersEl.className = 'grid grid-cols-1 md:grid-cols-2 gap-4';
        screen.appendChild(chaptersEl);
    }

    if (!runnerEl) {
        runnerEl = document.createElement('div');
        runnerEl.id = 'tests-runner-container';
        runnerEl.className = 'hidden space-y-5 mt-4';
        screen.appendChild(runnerEl);
    }

    if (!questionsEl) {
        questionsEl = document.createElement('div');
        questionsEl.id = 'tests-questions-container';
        questionsEl.className = 'space-y-4';
        runnerEl.appendChild(questionsEl);
    }

    let actionsBar = runnerEl.querySelector('[data-tests-actions-bar]');
    if (!actionsBar) {
        actionsBar = document.createElement('div');
        actionsBar.setAttribute('data-tests-actions-bar', '1');
        actionsBar.className = 'flex flex-wrap items-center justify-between gap-3 pt-2';

        const backBtn = document.createElement('button');
        backBtn.type = 'button';
        backBtn.id = 'btn-back-to-chapters';
        backBtn.textContent = '← К списку разделов';
        backBtn.className = 'px-4 py-2.5 bg-[#1a1e2c] hover:bg-[#23283b] text-gray-200 rounded-xl text-xs font-semibold border border-gray-800 transition-colors';
        backBtn.addEventListener('click', backToTestChapters);
        actionsBar.appendChild(backBtn);

        if (!submitBtn) {
            submitBtn = document.createElement('button');
            submitBtn.type = 'button';
            submitBtn.id = 'btn-submit-test';
            submitBtn.textContent = 'Проверить тест';
            submitBtn.className = 'px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-semibold shadow-lg shadow-indigo-600/20 transition-colors';
        }
        actionsBar.appendChild(submitBtn);
        runnerEl.appendChild(actionsBar);
    }

    if (submitBtn && !submitBtn.dataset.boundSubmitTest) {
        submitBtn.dataset.boundSubmitTest = '1';
        submitBtn.addEventListener('click', submitCurrentTest);
    }

    if (!resultEl) {
        resultEl = document.createElement('div');
        resultEl.id = 'tests-result-box';
        resultEl.className = 'hidden bg-[#1a1e2c] border border-gray-800 rounded-2xl p-5 space-y-3';
        runnerEl.appendChild(resultEl);
    }

    return { screen, chaptersEl, runnerEl, questionsEl, submitBtn, resultEl };
}

function renderTestChapters() {
    const ui = ensureTestsWorkspace();
    if (!ui) return;

    ui.chaptersEl.classList.remove('hidden');
    ui.runnerEl.classList.add('hidden');
    ui.chaptersEl.innerHTML = '';

    TEST_CHAPTERS.forEach(chapter => {
        const qCount = Array.isArray(chapter.questions) ? chapter.questions.length : 0;
        const card = document.createElement('div');
        card.className = 'bg-[#1a1e2c] border border-gray-800/80 hover:border-indigo-500/50 p-5 rounded-2xl shadow-lg flex flex-col justify-between gap-4 transition-all';

        card.innerHTML = `
            <div class="space-y-2">
                <div class="flex items-center justify-between gap-2">
                    <span class="text-xs font-mono text-indigo-400 bg-indigo-500/10 px-2.5 py-1 rounded-lg border border-indigo-500/20">${chapter.badge || 'Тест'}</span>
                    <span class="text-xs text-gray-400 font-mono">${qCount} вопр.</span>
                </div>
                <h3 class="font-bold text-gray-100 text-base leading-snug">${chapter.title}</h3>
                <p class="text-xs text-gray-400 leading-relaxed">${chapter.description || ''}</p>
            </div>
            <button type="button" data-start-chapter="${chapter.id}" ${chapter.available === false ? 'disabled' : ''}
                class="w-full py-2.5 px-4 ${chapter.available === false ? 'bg-gray-800 text-gray-500 cursor-not-allowed' : 'bg-indigo-600/25 hover:bg-indigo-600 text-indigo-200 hover:text-white border border-indigo-500/30'} rounded-xl text-xs font-semibold transition-colors">
                ${chapter.available === false ? 'Скоро появится' : 'Начать тест →'}
            </button>
        `;

        const startBtn = card.querySelector('[data-start-chapter]');
        if (startBtn && chapter.available !== false) {
            startBtn.addEventListener('click', () => startTestChapter(chapter.id));
        }

        ui.chaptersEl.appendChild(card);
    });
}

function startTestChapter(chapterId, keepVariants = false) {
    const chapter = getTestChapterById(chapterId);
    if (!chapter || !Array.isArray(chapter.questions)) return;

    const nextVariants = {};
    chapter.questions.forEach(q => {
        const vLen = Array.isArray(q.variants) ? q.variants.length : 0;
        if (vLen === 0) return;
        if (keepVariants && Number.isInteger(testState.variantByQuestionId[q.id]) && testState.variantByQuestionId[q.id] < vLen) {
            nextVariants[q.id] = testState.variantByQuestionId[q.id];
        } else {
            nextVariants[q.id] = Math.floor(Math.random() * vLen);
        }
    });

    testState = {
        chapterId: chapter.id,
        variantByQuestionId: nextVariants,
        selectedAnswers: {},
        submitted: false
    };

    const ui = ensureTestsWorkspace();
    if (!ui) return;

    ui.chaptersEl.classList.add('hidden');
    ui.runnerEl.classList.remove('hidden');
    ui.resultEl.classList.add('hidden');
    ui.resultEl.innerHTML = '';
    if (ui.submitBtn) {
        ui.submitBtn.disabled = false;
        ui.submitBtn.classList.remove('hidden');
    }

    renderTestQuestions();
}

function backToTestChapters() {
    testState.chapterId = null;
    testState.selectedAnswers = {};
    testState.submitted = false;
    renderTestChapters();
}

function selectTestAnswer(questionId, optionIndex) {
    if (testState.submitted) return;
    testState.selectedAnswers[questionId] = optionIndex;
    renderTestQuestions();
}

function renderTestQuestions() {
    const ui = ensureTestsWorkspace();
    const chapter = getTestChapterById(testState.chapterId);
    if (!ui || !chapter) return;

    ui.questionsEl.innerHTML = '';

    const headerCard = document.createElement('div');
    headerCard.className = 'bg-[#121420] border border-gray-800 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-2';
    headerCard.innerHTML = `
        <div>
            <div class="text-xs font-mono text-indigo-400">${chapter.badge || ''}</div>
            <h3 class="text-base font-bold text-white">${chapter.title}</h3>
        </div>
        <div class="text-xs font-mono text-gray-400">
            Отвечено: ${Object.keys(testState.selectedAnswers).length} / ${chapter.questions.length}
        </div>
    `;
    ui.questionsEl.appendChild(headerCard);

    chapter.questions.forEach((q, qIdx) => {
        const variants = Array.isArray(q.variants) ? q.variants : [];
        const vIdx = testState.variantByQuestionId[q.id] ?? 0;
        const variant = variants[vIdx] || variants[0];
        if (!variant) return;

        const chosenOptIdx = testState.selectedAnswers[q.id];

        const qCard = document.createElement('div');
        qCard.className = 'bg-[#1a1e2c] border border-gray-800/90 rounded-2xl p-5 space-y-3';

        const metaHtml = `
            <div class="flex items-center justify-between gap-2 text-xs text-gray-400">
                <span class="font-mono text-indigo-300">Вопрос ${qIdx + 1} из ${chapter.questions.length}</span>
                <span>${q.topic || ''}</span>
            </div>
            <div class="text-sm font-semibold text-gray-100 leading-relaxed">${variant.q}</div>
        `;

        const optionsWrap = document.createElement('div');
        optionsWrap.className = 'space-y-2 pt-1';

        (variant.options || []).forEach((opt, optIdx) => {
            const isSelected = chosenOptIdx === optIdx;
            let btnClass = 'bg-[#121420] border-gray-800 text-gray-200 hover:border-indigo-500/50';

            if (testState.submitted) {
                if (opt.correct) {
                    btnClass = 'bg-emerald-500/15 border-emerald-500 text-emerald-200';
                } else if (isSelected && !opt.correct) {
                    btnClass = 'bg-rose-500/15 border-rose-500 text-rose-200';
                } else {
                    btnClass = 'bg-[#121420]/70 border-gray-800/70 text-gray-400';
                }
            } else if (isSelected) {
                btnClass = 'bg-indigo-600/25 border-indigo-500 text-white';
            }

            const optBtn = document.createElement('button');
            optBtn.type = 'button';
            optBtn.disabled = testState.submitted;
            optBtn.className = `w-full text-left px-3.5 py-2.5 rounded-xl border text-xs leading-relaxed transition-colors ${btnClass}`;
            optBtn.innerHTML = opt.text;

            optBtn.addEventListener('click', () => selectTestAnswer(q.id, optIdx));
            optionsWrap.appendChild(optBtn);
        });

        qCard.innerHTML = metaHtml;
        qCard.appendChild(optionsWrap);
        ui.questionsEl.appendChild(qCard);
    });
}

function submitCurrentTest() {
    const ui = ensureTestsWorkspace();
    const chapter = getTestChapterById(testState.chapterId);
    if (!ui || !chapter) return;

    const total = chapter.questions.length;
    let correctCount = 0;
    let answeredCount = 0;

    chapter.questions.forEach(q => {
        const variants = Array.isArray(q.variants) ? q.variants : [];
        const vIdx = testState.variantByQuestionId[q.id] ?? 0;
        const variant = variants[vIdx] || variants[0];
        if (!variant || !Array.isArray(variant.options)) return;

        const chosenIdx = testState.selectedAnswers[q.id];
        if (chosenIdx !== undefined) {
            answeredCount++;
            if (variant.options[chosenIdx] && variant.options[chosenIdx].correct) {
                correctCount++;
            }
        }
    });

    testState.submitted = true;
    renderTestQuestions();

    const percent = total > 0 ? Math.round((correctCount / total) * 100) : 0;
    ui.resultEl.classList.remove('hidden');
    ui.resultEl.innerHTML = `
        <div class="flex flex-wrap items-center justify-between gap-3">
            <div>
                <div class="text-xs font-mono text-emerald-400">Результат проверки</div>
                <div class="text-lg font-bold text-white">Верно: ${correctCount} из ${total} (${percent}%)</div>
                <div class="text-xs text-gray-400">Отвечено на вопросов: ${answeredCount} из ${total}</div>
            </div>
            <div class="flex flex-wrap gap-2">
                <button type="button" id="btn-retry-same-test" class="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-semibold transition-colors">
                    Пройти заново
                </button>
                <button type="button" id="btn-result-chapters" class="px-4 py-2 bg-[#121420] hover:bg-[#1e2235] text-gray-200 border border-gray-700 rounded-xl text-xs font-semibold transition-colors">
                    Другой раздел
                </button>
            </div>
        </div>
    `;

    document.getElementById('btn-retry-same-test')?.addEventListener('click', () => {
        startTestChapter(chapter.id, false);
    });
    document.getElementById('btn-result-chapters')?.addEventListener('click', backToTestChapters);
    ui.resultEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

document.addEventListener('DOMContentLoaded', () => {
    renderTestChapters();
    document.querySelectorAll('.nav-item[data-screen="tests"]').forEach(navEl => {
        navEl.addEventListener('click', () => {
            if (!testState.chapterId) {
                renderTestChapters();
            }
        });
    });
});
let activeTestChapter = null;
let activeQuizItems = [];
let activeQuizSubmitted = false;

function shuffleArrayCopy(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
}

function renderTestChaptersList() {
    const listEl = document.getElementById('tests-chapters-list');
    if (!listEl) return;

    listEl.innerHTML = TEST_CHAPTERS.map((ch) => {
        if (ch.available) {
            return `
                <div onclick="startTestChapter('${ch.id}')" class="bg-[#1a1e2c] hover:bg-[#202538] border border-gray-800/80 hover:border-indigo-500/50 p-5 sm:p-6 rounded-2xl shadow-lg cursor-pointer transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div class="space-y-1.5">
                        <div class="flex flex-wrap items-center gap-2">
                            <span class="text-xs font-semibold text-indigo-300 bg-indigo-500/15 px-2.5 py-0.5 rounded-lg border border-indigo-500/25">${ch.badge}</span>
                            <span class="text-xs font-medium text-emerald-300 bg-emerald-500/15 px-2.5 py-0.5 rounded-lg border border-emerald-500/25">${ch.questions.length} вопросов в билете</span>
                        </div>
                        <h3 class="text-base sm:text-lg font-bold text-white">${ch.title}</h3>
                        <p class="text-xs sm:text-sm text-gray-400">${ch.description}</p>
                    </div>
                    <div class="shrink-0">
                        <span class="inline-flex items-center px-4 py-2.5 bg-indigo-600 text-white text-xs font-semibold rounded-xl shadow-lg shadow-indigo-600/20">
                            Начать тест →
                        </span>
                    </div>
                </div>
            `;
        }
        return `
            <div class="bg-[#161926] border border-gray-800/60 p-5 rounded-2xl opacity-70 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div class="space-y-1">
                    <div class="flex items-center gap-2">
                        <span class="text-xs font-semibold text-gray-400 bg-gray-800 px-2.5 py-0.5 rounded-lg">${ch.badge}</span>
                        <span class="text-[11px] text-amber-300/90 bg-amber-500/10 px-2 py-0.5 rounded-md border border-amber-500/20">В разработке</span>
                    </div>
                    <h3 class="text-base font-bold text-gray-300">${ch.title}</h3>
                    <p class="text-xs text-gray-500">${ch.description}</p>
                </div>
            </div>
        `;
    }).join('');
}

function startTestChapter(chapterId) {
    const chapter = TEST_CHAPTERS.find((c) => c.id === chapterId && c.available);
    if (!chapter) return;

    activeTestChapter = chapter;
    activeQuizSubmitted = false;

    // 1. Для каждого базового задания выбираем случайный вариант (1 из 3) и перемешиваем его ответы
    const selectedQuestions = chapter.questions.map((baseQ) => {
        const variantIdx = Math.floor(Math.random() * baseQ.variants.length);
        const chosenVariant = baseQ.variants[variantIdx];
        const shuffledOptions = shuffleArrayCopy(chosenVariant.options);
        return {
            baseId: baseQ.id,
            variantNumber: variantIdx + 1,
            topic: baseQ.topic,
            questionText: chosenVariant.q,
            options: shuffledOptions,
            selectedOptionIndex: null
        };
    });

    // 2. Перемешиваем порядок самих вопросов
    activeQuizItems = shuffleArrayCopy(selectedQuestions);

    const chaptersView = document.getElementById('tests-chapters-view');
    const quizView = document.getElementById('tests-quiz-view');
    const titleEl = document.getElementById('quiz-chapter-title');
    const subEl = document.getElementById('quiz-chapter-subtitle');
    const resultBanner = document.getElementById('quiz-result-banner');
    const submitBtn = document.getElementById('btn-submit-quiz');

    if (titleEl) titleEl.textContent = `${chapter.badge}: ${chapter.title}`;
    if (subEl) subEl.textContent = `Случайная выборка из ${chapter.questions.length * 3} заданий • Вопросы и ответы перемешаны`;
    if (resultBanner) resultBanner.classList.add('hidden');
    if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.classList.remove('opacity-50', 'pointer-events-none');
    }

    if (chaptersView) chaptersView.classList.add('hidden');
    if (quizView) quizView.classList.remove('hidden');

    renderQuizQuestions();
    updateQuizAnsweredCounter();
}

function closeTestQuiz() {
    const chaptersView = document.getElementById('tests-chapters-view');
    const quizView = document.getElementById('tests-quiz-view');
    if (quizView) quizView.classList.add('hidden');
    if (chaptersView) chaptersView.classList.remove('hidden');
}

function restartCurrentTest() {
    if (activeTestChapter) {
        startTestChapter(activeTestChapter.id);
    }
}

function selectQuizOption(qIndex, optIndex) {
    if (activeQuizSubmitted) return;
    if (!activeQuizItems[qIndex]) return;
    activeQuizItems[qIndex].selectedOptionIndex = optIndex;
    renderQuizQuestions();
    updateQuizAnsweredCounter();
}

function updateQuizAnsweredCounter() {
    const counterEl = document.getElementById('quiz-answered-counter');
    if (!counterEl) return;
    const answered = activeQuizItems.filter((item) => item.selectedOptionIndex !== null).length;
    counterEl.textContent = `Отвечено: ${answered} из ${activeQuizItems.length}`;
}

function renderQuizQuestions() {
    const container = document.getElementById('quiz-questions-container');
    if (!container) return;

    const letters = ['А', 'Б', 'В', 'Г'];

    container.innerHTML = activeQuizItems.map((item, qIdx) => {
        const optionsHtml = item.options.map((opt, oIdx) => {
            const isSelected = item.selectedOptionIndex === oIdx;
            let rowClasses = 'bg-[#121420] border-gray-800 hover:border-indigo-500/50 text-gray-200';
            let badgeClasses = 'bg-[#1a1e2c] text-gray-400 border-gray-700';
            let statusIcon = '';

            if (!activeQuizSubmitted) {
                if (isSelected) {
                    rowClasses = 'bg-indigo-600/20 border-indigo-500 text-white';
                    badgeClasses = 'bg-indigo-600 text-white border-indigo-500';
                }
            } else {
                if (opt.correct) {
                    rowClasses = 'bg-emerald-500/15 border-emerald-500 text-emerald-200';
                    badgeClasses = 'bg-emerald-600 text-white border-emerald-500';
                    statusIcon = '<span class="text-xs font-semibold text-emerald-400 shrink-0">✓ Верно</span>';
                } else if (isSelected && !opt.correct) {
                    rowClasses = 'bg-rose-500/15 border-rose-500 text-rose-200';
                    badgeClasses = 'bg-rose-600 text-white border-rose-500';
                    statusIcon = '<span class="text-xs font-semibold text-rose-400 shrink-0">✕ Ваш ответ</span>';
                } else {
                    rowClasses = 'bg-[#121420]/60 border-gray-800/70 text-gray-400 opacity-75';
                }
            }

            return `
                <button type="button" onclick="selectQuizOption(${qIdx}, ${oIdx})" ${activeQuizSubmitted ? 'disabled' : ''} class="w-full text-left p-3.5 rounded-xl border transition-all flex items-start justify-between gap-3 ${rowClasses}">
                    <div class="flex items-start gap-3">
                        <span class="w-6 h-6 rounded-lg border text-xs font-bold flex items-center justify-center shrink-0 mt-0.5 ${badgeClasses}">
                            ${letters[oIdx] || oIdx + 1}
                        </span>
                        <span class="text-xs sm:text-sm leading-relaxed">${opt.text}</span>
                    </div>
                    ${statusIcon}
                </button>
            `;
        }).join('');

        let cardBorder = 'border-gray-800/80';
        if (activeQuizSubmitted) {
            const chosen = item.selectedOptionIndex !== null ? item.options[item.selectedOptionIndex] : null;
            cardBorder = chosen && chosen.correct ? 'border-emerald-500/40' : 'border-rose-500/40';
        }

        return `
            <div class="bg-[#1a1e2c] border ${cardBorder} p-5 rounded-2xl shadow-lg space-y-3.5">
                <div class="flex flex-wrap items-center justify-between gap-2">
                    <span class="text-xs font-semibold text-indigo-300">Вопрос ${qIdx + 1} из ${activeQuizItems.length}</span>
                    <span class="text-[11px] text-gray-400 font-mono">${item.topic} • Вар. ${item.variantNumber}</span>
                </div>
                <p class="text-sm sm:text-base font-medium text-white leading-relaxed">${item.questionText}</p>
                <div class="space-y-2 pt-1">
                    ${optionsHtml}
                </div>
            </div>
        `;
    }).join('');
}

function submitCurrentTest() {
    if (!activeQuizItems.length || activeQuizSubmitted) return;

    const unanswered = activeQuizItems.filter((item) => item.selectedOptionIndex === null).length;
    if (unanswered > 0) {
        const proceed = confirm(`Вы не ответили на ${unanswered} из ${activeQuizItems.length} вопросов. Завершить тест и проверить ответы?`);
        if (!proceed) return;
    }

    activeQuizSubmitted = true;

    let correctCount = 0;
    activeQuizItems.forEach((item) => {
        if (item.selectedOptionIndex !== null && item.options[item.selectedOptionIndex]?.correct) {
            correctCount++;
        }
    });

    const total = activeQuizItems.length;
    const percent = Math.round((correctCount / total) * 100);
    let gradeText = 'Нужно повторить материал';
    let gradeColor = 'text-rose-400';

    if (percent >= 90) {
        gradeText = 'Отличный результат!';
        gradeColor = 'text-emerald-400';
    } else if (percent >= 70) {
        gradeText = 'Хороший результат!';
        gradeColor = 'text-indigo-300';
    } else if (percent >= 50) {
        gradeText = 'Удовлетворительно';
        gradeColor = 'text-amber-300';
    }

    const resultBanner = document.getElementById('quiz-result-banner');
    const submitBtn = document.getElementById('btn-submit-quiz');

    if (resultBanner) {
        resultBanner.innerHTML = `
            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                    <p class="text-xs uppercase tracking-wider text-gray-400 font-semibold">Результат тестирования</p>
                    <h4 class="text-xl font-bold text-white mt-0.5">Правильных ответов: <span class="${gradeColor}">${correctCount} из ${total} (${percent}%)</span></h4>
                    <p class="text-xs ${gradeColor} font-medium mt-1">${gradeText}</p>
                </div>
                <button type="button" onclick="restartCurrentTest()" class="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold rounded-xl transition-colors shadow-lg shadow-indigo-600/20 self-start sm:self-center">
                    Пройти новый вариант билета →
                </button>
            </div>
        `;
        resultBanner.classList.remove('hidden');
        resultBanner.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }

    if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.classList.add('opacity-50', 'pointer-events-none');
    }

    renderQuizQuestions();
}

document.addEventListener('DOMContentLoaded', () => {
    renderTestChaptersList();
});