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
