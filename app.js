document.addEventListener('DOMContentLoaded', () => {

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

    // Мобильное меню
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

    // Профиль
    const profileModal = document.getElementById('profile-modal');
    function openProfile() { if (profileModal) { profileModal.classList.remove('hidden'); profileModal.classList.add('flex'); } }
    function closeProfile() { if (profileModal) { profileModal.classList.add('hidden'); profileModal.classList.remove('flex'); } }

    document.getElementById('btn-profile-mobile')?.addEventListener('click', openProfile);
    document.getElementById('btn-profile-desktop')?.addEventListener('click', openProfile);
    document.getElementById('btn-close-profile')?.addEventListener('click', closeProfile);
    document.getElementById('btn-close-profile-bottom')?.addEventListener('click', closeProfile);

    // Аккордеоны Частей курса
    document.querySelectorAll('.accordion-header').forEach(header => {
        header.addEventListener('click', () => {
            header.classList.toggle('active');
        });
    });

    // Вложенные аккордеоны Параграфов
    document.querySelectorAll('.nested-header').forEach(header => {
        header.addEventListener('click', (e) => {
            e.stopPropagation();
            header.classList.toggle('active');
        });
    });

    // Открываем первую часть по умолчанию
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

// Электротехнические расчеты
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
        resultText.textContent = `Расчитано: Сила тока I = ${resI.toFixed(3)} А`;
    } else if (!isNaN(i) && !isNaN(r)) {
        let resU = i * r;
        uInput.value = resU.toFixed(3);
        resultText.textContent = `Расчитано: Напряжение U = ${resU.toFixed(3)} В`;
    } else if (!isNaN(u) && !isNaN(i)) {
        let resR = u / i;
        rInput.value = resR.toFixed(3);
        resultText.textContent = `Расчитано: Сопротивление R = ${resR.toFixed(3)} Ом`;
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

function togglePdfViewer(elementId) {
    const viewer = document.getElementById(elementId);
    viewer.classList.toggle('hidden');
}

// --- МЕНЕДЖЕР ПОЛНОЭКРАННОГО ЧТЕНИЯ КУРСА ---
const lessons = [
    // Параграф 1
    {
        title: "§ 1. Введение в электротехнику — 1.1. Основные понятия и определения",
        file: "materials/1/1_1.pdf"
    },
    {
        title: "§ 1. Введение в электротехнику — 1.2. Расчет электрических цепей и преобразования",
        file: "materials/1/1_2.pdf"
    },
    {
        title: "§ 1. Введение в электротехнику — 1.3. Электрические цепи постоянного тока",
        file: "materials/1/1_3.pdf"
    },
    {
        title: "§ 2. Синусоидальные и несинусоидальные токи — 2.1. Цепи синусоидального тока",
        file: "materials/2/2_1.pdf"
    },
    {
        title: "§ 2. Синусоидальные и несинусоидальные токи — 2.2. Комплексный вид синусоидальных величин",
        file: "materials/2/2_2.pdf"
    },
    {
        title: "§ 2. Синусоидальные и несинусоидальные токи — 2.3. Электрические однофазные цепи",
        file: "materials/2/2_3.pdf"
    },
    {
        title: "§ 2. Синусоидальные и несинусоидальные токи — 2.4. Трансформаторы и четырехполюсники",
        file: "materials/2/2_4.pdf"
    },
    {
        title: "§ 2. Синусоидальные и несинусоидальные токи — 2.5. Периодические несинусоидальные токи",
        file: "materials/2/2_5.pdf"
    },
    {
        title: "§ 2. Синусоидальные и несинусоидальные токи — 2.6. Электрические цепи",
        file: "materials/2/2_6.pdf"
    },
    {
        title: "§ 3. Переходные процессы — 3.1. Трехфазные цепи",
        file: "materials/3/3_1.pdf"
    },
    {
        title: "§ 3. Переходные процессы — 3.2. Переходные процессы в линейных цепях",
        file: "materials/3/3_2.pdf"
    },
    {
        title: "§ 3. Переходные процессы — 3.3. Методы анализа переходных процессов",
        file: "materials/3/3_3.pdf"
    },
    {
        title: "§ 4. Подробный разбор методов расчета переходных процессов — 4.1. Классический метод",
        file: "materials/4/4_1.pdf"
    },
    {
        title: "§ 4. Подробный разбор методов расчета переходных процессов — 4.2. Операторный метод",
        file: "materials/4/4_2.pdf"
    },
    {
        title: "§ 4. Подробный разбор методов расчета переходных процессов — 4.3. Смешанный метод",
        file: "materials/4/4_3.pdf"
    },
    {
        title: "§ 4. Подробный разбор методов расчета переходных процессов — 4.4. Спектральный метод",
        file: "materials/4/4_4.pdf"
    },
    {
        title: "§ 4. Подробный разбор методов расчета переходных процессов — 4.5. Метод интеграла Дюамеля",
        file: "materials/4/4_5.pdf"
    },
    {
        title: "§ 4. Подробный разбор методов расчета переходных процессов — 4.6. Метод переменного состояния",
        file: "materials/4/4_6.pdf"
    },
    {
        title: "§ 5. Электрические машины — 5.1. Принцип действия",
        file: "materials/5/5_1.pdf"
    },
    {
        title: "§ 5. Электрические машины — 5.2. Асинхронные машины",
        file: "materials/5/5_2.pdf"
    },
    {
        title: "§ 5. Электрические машины — 5.3. Синхронные машины",
        file: "materials/5/5_3.pdf"
    },
    {
        title: "§ 5. Электрические машины — 5.4. Машины постоянного тока",
        file: "materials/5/5_4.pdf"
    },
    {
        title: "§ 5. Электрические машины — 5.5. Классификация электрических машин",
        file: "materials/5/5_5.pdf"
    },
    {
        title: "§ 6. Поля в электрических цепях — 6.1. Виды полей",
        file: "materials/6/6_1.pdf"
    },
    {
        title: "§ 6. Поля в электрических цепях — 6.2. Магнетики",
        file: "materials/6/6_2.pdf"
    },
    {
        title: "§ 6. Поля в электрических цепях — 6.3. Магнитные цепи",
        file: "materials/6/6_3.pdf"
    },
    {
        title: "§ 6. Поля в электрических цепях — 6.4. Неразветленные магнитные цепи",
        file: "materials/6/6_4.pdf"
    },
    {
        title: "§ 6. Поля в электрических цепях — 6.5. Разветленные магнитные цепи",
        file: "materials/6/6_5.pdf"
    },
    {
        title: "§ 6. Поля в электрических цепях — 6.6. Цепи с феромагнитами",
        file: "materials/6/6_6.pdf"
    },
    {
        title: "§ 7. Электрические цепи с индуктивностью и нелинейность цепей — 7.1. Индуктивно связанные электрические цепи",
        file: "materials/7/7_2.pdf"
    },
    {
        title: "§ 7. Электрические цепи с индуктивностью и нелинейность цепей — 7.2. Измерение электрических величин",
        file: "materials/7/7_3.pdf"
    },
    {
        title: "§ 7. Электрические цепи с индуктивностью и нелинейность цепей — 7.3. Элементы систем управления и защиты электрических цепей",
        file: "materials/7/7_4.pdf"
    },
    {
        title: "§ 7. Электрические цепи с индуктивностью и нелинейность цепей — 7.4. Нелинейные электрические цепи",
        file: "materials/7/7_5.pdf"
    },
    {
        title: "§ 7. Электрические цепи с индуктивностью и нелинейность цепей — 7.5. Расчет нелинейных цепей",
        file: "materials/7/7_6.pdf"
    },
    
];

let currentLessonIndex = 0;

function openReader(index) {
    currentLessonIndex = index;
    updateReaderContent();
    
    // Скрываем меню списка, показываем читалку
    document.getElementById('course-menu-container').classList.add('hidden');
    document.getElementById('course-reader-view').classList.remove('hidden');
}

function closeReader() {
    // Возвращаем меню списка, скрываем читалку
    document.getElementById('course-reader-view').classList.add('hidden');
    document.getElementById('course-menu-container').classList.remove('hidden');
}

function updateReaderContent() {
    const lesson = lessons[currentLessonIndex];
    document.getElementById('reader-title').textContent = lesson.title;
    
    // 1. Для ПК обновляем iframe
    document.getElementById('reader-iframe').src = lesson.file;

    // 2. Для мобильных устройств рендерим PDF на лету
    const mobileContainer = document.getElementById('pdf-mobile-container');
    mobileContainer.innerHTML = '<p class="text-xs text-indigo-400 py-2">Загрузка PDF-страниц...</p>';

    if (window.innerWidth < 768) {
        renderPdfAsImages(lesson.file, mobileContainer);
    }

    // --- УПРАВЛЕНИЕ КНОПКОЙ И ЕЁ ПОВЕДЕНИЕМ ---
    const nextBtn = document.getElementById('next-btn');
    if (nextBtn) {
        if (currentLessonIndex === lessons.length - 1) {
            // Если это самый последний урок: меняем текст, цвет и вешаем функцию закрытия
            nextBtn.textContent = 'Курс 📚';
            nextBtn.onclick = function() {
                closeReader();
            };
            nextBtn.className = 'px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-medium transition-colors shadow-lg shadow-emerald-600/20';
        } else {
            // Для всех остальных уроков возвращаем стандартное поведение "Вперед"
            nextBtn.textContent = 'Вперед →';
            nextBtn.onclick = function() {
                nextLesson();
            };
            nextBtn.className = 'px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-medium transition-colors shadow-lg shadow-indigo-600/20';
        }
    }
}

function nextLesson() {
    if (currentLessonIndex < lessons.length - 1) {
        currentLessonIndex++;
        updateReaderContent();
    } else {
        // Если это последний слайд — закрываем ридер и возвращаемся к курсу
        closeReader();
    }
}

// Функция построения страниц PDF по порядку для телефона
async function renderPdfAsImages(url, container) {
    try {
        const loadingTask = pdfjsLib.getDocument(url);
        const pdf = await loadingTask.promise;
        
        container.innerHTML = ''; 

     
        for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
            const page = await pdf.getPage(pageNum);
            
            // Настраиваем масштаб под ширину экрана телефона
            const viewport = page.getViewport({ scale: 1.5 }); 
            const canvas = document.createElement('canvas');
            const context = canvas.getContext('2d');
            
            canvas.height = viewport.height;
            canvas.width = viewport.width;
            canvas.style.width = '100%';
            canvas.style.height = 'auto';
            canvas.className = 'rounded-lg shadow-md bg-white mb-3';

            container.appendChild(canvas);

          
            await page.render({
                canvasContext: context,
                viewport: viewport
            }).promise;
        }
    } catch (error) {
        console.error('Ошибка при рендеринге PDF:', error);
        container.innerHTML = '<p class="text-xs text-red-400 py-4">Не удалось загрузить документ для мобильной версии.</p>';
    }
}

function nextLesson() {
    if (currentLessonIndex < lessons.length - 1) {
        currentLessonIndex++;
        updateReaderContent();
    }
}

function prevLesson() {
    if (currentLessonIndex > 0) {
        currentLessonIndex--;
        updateReaderContent();
    }
}