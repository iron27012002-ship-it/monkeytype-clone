import { fetchWords, sendResult, fetchLeaderboard, fetchProfile } from "./api.js";
import { getCurrentUser, login, register, logout } from "./auth.js";
import { TypingGame } from "./typing.js";

// Текущее состояние интерфейса
const state = {
    activeView: "typing",
    lang: "en",
    duration: 30,
    leaderboardLang: "en",
};

// Ссылки на основные DOM-элементы
const views = {
    typing: document.getElementById("view-typing"),
    leaderboard: document.getElementById("view-leaderboard"),
    profile: document.getElementById("view-profile"),
    auth: document.getElementById("view-auth"),
};

const navButtons = document.querySelectorAll(".nav-btn[data-view]");
const navProfileBtn = document.getElementById("nav-profile");
const navAuthBtn = document.getElementById("nav-auth");
const logoutBtn = document.getElementById("logout-btn");
const logoBtn = document.getElementById("logo-btn");

const typingArea = document.getElementById("typing-area");
const resultScreen = document.getElementById("result-screen");
const wordsBox = document.getElementById("words-box");
const timerDisplay = document.getElementById("timer-display");
const focusHint = document.getElementById("focus-hint");

// Инициализируем экземпляр тренажера
const game = new TypingGame({
    wordsBox,
    timerDisplay,
    focusHint,
    onFinish: handleTestFinish,
});

// --- Навигация и отображение шапки ---

function updateAuthUI() {
    const user = getCurrentUser();
    if (user) {
        navProfileBtn.textContent = `Профиль (${user.username})`;
        navProfileBtn.classList.remove("hidden");
        logoutBtn.classList.remove("hidden");
        navAuthBtn.classList.add("hidden");
    } else {
        navProfileBtn.classList.add("hidden");
        logoutBtn.classList.add("hidden");
        navAuthBtn.classList.remove("hidden");
    }
}

function switchView(viewName) {
    state.activeView = viewName;

    // Если ушли со вкладки тренажера — останавливаем таймер
    if (viewName !== "typing") {
        game.stopTimer();
    }

    Object.entries(views).forEach(([key, section]) => {
        section.classList.toggle("hidden", key !== viewName);
    });

    navButtons.forEach((btn) => {
        btn.classList.toggle("active", btn.dataset.view === viewName);
    });

    if (viewName === "typing") {
        startNewTest();
    } else if (viewName === "leaderboard") {
        loadLeaderboard();
    } else if (viewName === "profile") {
        loadProfile();
    }
}

// --- Логика тренажера и результатов ---

async function startNewTest() {
    resultScreen.classList.add("hidden");
    typingArea.classList.remove("hidden");
    wordsBox.innerHTML = "Загрузка слов...";

    try {
        const words = await fetchWords(state.lang, 120);
        game.init(words, state.lang, state.duration);
        wordsBox.focus();
    } catch (err) {
        wordsBox.innerHTML = `Ошибка загрузки слов: ${err.message}`;
    }
}

async function handleTestFinish({ wpm, accuracy, lang, duration }) {
    typingArea.classList.add("hidden");
    resultScreen.classList.remove("hidden");

    document.getElementById("res-wpm").textContent = wpm;
    document.getElementById("res-acc").textContent = `${accuracy}%`;
    document.getElementById("res-info").textContent = `${lang} ${duration}s`;

    const saveStatus = document.getElementById("save-status");
    const user = getCurrentUser();

    if (!user) {
        saveStatus.textContent = "Войдите в аккаунт, чтобы сохранять результаты и участвовать в топе.";
        return;
    }

    saveStatus.textContent = "Сохранение результата...";
    try {
        await sendResult({
            user_id: user.id,
            wpm,
            accuracy,
            lang,
            duration,
        });
        saveStatus.textContent = "Результат сохранен в вашем профиле!";
    } catch (err) {
        saveStatus.textContent = `Не удалось сохранить результат: ${err.message}`;
    }
}

// --- Таблица лидеров и Профиль ---

async function loadLeaderboard() {
    const tbody = document.getElementById("leaderboard-body");
    tbody.innerHTML = `<tr><td colspan="5">Загрузка...</td></tr>`;

    try {
        const items = await fetchLeaderboard(state.leaderboardLang);
        if (items.length === 0) {
            tbody.innerHTML = `<tr><td colspan="5">Пока нет сохраненных результатов для этого языка.</td></tr>`;
            return;
        }

        tbody.innerHTML = "";
        items.forEach((row, index) => {
            const tr = document.createElement("tr");

            const tdRank = document.createElement("td");
            tdRank.textContent = index + 1;

            const tdUser = document.createElement("td");
            tdUser.textContent = row.username;

            const tdWpm = document.createElement("td");
            tdWpm.textContent = row.best_wpm;

            const tdAcc = document.createElement("td");
            tdAcc.textContent = `${row.avg_accuracy}%`;

            const tdCount = document.createElement("td");
            tdCount.textContent = row.tests_count;

            tr.append(tdRank, tdUser, tdWpm, tdAcc, tdCount);
            tbody.appendChild(tr);
        });
    } catch (err) {
        tbody.innerHTML = `<tr><td colspan="5">Ошибка: ${err.message}</td></tr>`;
    }
}

async function loadProfile() {
    const user = getCurrentUser();
    if (!user) {
        switchView("auth");
        return;
    }

    const tbody = document.getElementById("profile-recent-body");
    tbody.innerHTML = `<tr><td colspan="5">Загрузка...</td></tr>`;

    try {
        const data = await fetchProfile(user.id);
        document.getElementById("profile-username").textContent = `Профиль: ${data.username}`;
        document.getElementById("prof-tests").textContent = data.summary.total_tests;
        document.getElementById("prof-best").textContent = data.summary.best_wpm;
        document.getElementById("prof-avg").textContent = data.summary.avg_wpm;
        document.getElementById("prof-acc").textContent = `${data.summary.avg_accuracy}%`;

        if (data.recent.length === 0) {
            tbody.innerHTML = `<tr><td colspan="5">Вы еще не завершили ни одного теста.</td></tr>`;
            return;
        }

        tbody.innerHTML = "";
        data.recent.forEach((item) => {
            const tr = document.createElement("tr");

            const tdWpm = document.createElement("td");
            tdWpm.textContent = item.wpm;

            const tdAcc = document.createElement("td");
            tdAcc.textContent = `${item.accuracy}%`;

            const tdLang = document.createElement("td");
            tdLang.textContent = item.lang;

            const tdDur = document.createElement("td");
            tdDur.textContent = `${item.duration}s`;

            const tdDate = document.createElement("td");
            tdDate.textContent = item.created_at;

            tr.append(tdWpm, tdAcc, tdLang, tdDur, tdDate);
            tbody.appendChild(tr);
        });
    } catch (err) {
        tbody.innerHTML = `<tr><td colspan="5">Ошибка: ${err.message}</td></tr>`;
    }
}

// --- Обработчики событий ---

// Переключение вкладок меню
navButtons.forEach((btn) => {
    btn.addEventListener("click", () => switchView(btn.dataset.view));
});

logoBtn.addEventListener("click", () => switchView("typing"));

logoutBtn.addEventListener("click", () => {
    logout();
    updateAuthUI();
    switchView("typing");
});

// Переключение языка теста
document.querySelectorAll("#lang-selector .chip").forEach((btn) => {
    btn.addEventListener("click", () => {
        document.querySelectorAll("#lang-selector .chip").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        state.lang = btn.dataset.lang;
        startNewTest();
    });
});

// Переключение времени теста
document.querySelectorAll("#time-selector .chip").forEach((btn) => {
    btn.addEventListener("click", () => {
        document.querySelectorAll("#time-selector .chip").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        state.duration = Number(btn.dataset.time);
        startNewTest();
    });
});

// Переключение языка в таблице лидеров
document.querySelectorAll("#lb-lang-selector .chip").forEach((btn) => {
    btn.addEventListener("click", () => {
        document.querySelectorAll("#lb-lang-selector .chip").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        state.leaderboardLang = btn.dataset.lang;
        loadLeaderboard();
    });
});

// Кнопки перезапуска
document.getElementById("restart-btn").addEventListener("click", startNewTest);
document.getElementById("next-test-btn").addEventListener("click", startNewTest);

// Глобальный перехват клавиш для набора текста и быстрого рестарта по Tab
window.addEventListener("keydown", (event) => {
    if (state.activeView !== "typing") return;

    // Не перехватываем нажатия, если фокус случайно в поле ввода
    if (event.target.tagName === "INPUT" || event.target.tagName === "TEXTAREA") return;

    if (event.key === "Tab") {
        event.preventDefault();
        startNewTest();
        return;
    }

    game.handleKeyDown(event);
});

// Форма входа
document.getElementById("login-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const msgEl = document.getElementById("login-msg");
    const username = document.getElementById("login-username").value.trim();
    const password = document.getElementById("login-password").value;

    msgEl.textContent = "";
    try {
        await login(username, password);
        e.target.reset();
        updateAuthUI();
        switchView("typing");
    } catch (err) {
        msgEl.textContent = err.message;
    }
});

// Форма регистрации
document.getElementById("register-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const msgEl = document.getElementById("reg-msg");
    const username = document.getElementById("reg-username").value.trim();
    const password = document.getElementById("reg-password").value;
    msgEl.textContent = "";
    try {
        await register(username, password);
        e.target.reset();
        updateAuthUI();
        switchView("typing");
    } catch (err) {
        msgEl.textContent = err.message;
    }
});
// --- Старт приложения при открытии страницы ---
updateAuthUI();
startNewTest();
