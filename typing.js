export class TypingGame {
    constructor({ wordsBox, timerDisplay, focusHint, onFinish }) {
        this.wordsBox = wordsBox;
        this.timerDisplay = timerDisplay;
        this.focusHint = focusHint;
        this.onFinish = onFinish;

        this.lang = "en";
        this.duration = 30;

        this.charSpans = [];
        this.currentIndex = 0;
        this.totalKeystrokes = 0;
        this.correctKeystrokes = 0;

        this.timeLeft = 30;
        this.timerId = null;
        this.isStarted = false;
        this.isFinished = false;
    }

    /**
     * Сбрасывает состояние тренажера и отрисовывает новый набор слов.
     */
    init(words, lang, duration) {
        this.stopTimer();

        this.lang = lang;
        this.duration = duration;
        this.timeLeft = duration;

        this.currentIndex = 0;
        this.totalKeystrokes = 0;
        this.correctKeystrokes = 0;
        this.isStarted = false;
        this.isFinished = false;

        this.timerDisplay.textContent = this.timeLeft;
        this.focusHint.textContent = "Начни печатать, чтобы запустить таймер";

        this.renderText(words.join(" "));
    }

    /**
     * Разбивает строку на отдельные span-элементы для каждого символа.
     */
    renderText(fullText) {
        this.wordsBox.innerHTML = "";
        this.wordsBox.scrollTop = 0;
        this.charSpans = [];

        const fragment = document.createDocumentFragment();

        for (let i = 0; i < fullText.length; i++) {
            const span = document.createElement("span");
            span.className = "char";
            span.textContent = fullText[i];
            if (i === 0) {
                span.classList.add("current");
            }
            this.charSpans.push(span);
            fragment.appendChild(span);
        }

        this.wordsBox.appendChild(fragment);
    }

    /**
     * Обрабатывает нажатия клавиш во время теста.
     */
    handleKeyDown(event) {
        if (this.isFinished || this.charSpans.length === 0) return;

        // Игнорируем сочетания клавиш (Ctrl+C, Alt+Tab и т.д.)
        if (event.ctrlKey || event.altKey || event.metaKey) return;

        // Обработка стирания символа (Backspace)
        if (event.key === "Backspace") {
            event.preventDefault();
            if (this.currentIndex > 0) {
                this.charSpans[this.currentIndex].classList.remove("current");
                this.currentIndex--;
                const prevSpan = this.charSpans[this.currentIndex];
                prevSpan.classList.remove("correct", "incorrect");
                prevSpan.classList.add("current");
                this.updateScroll();
            }
            return;
        }

        // Принимаем только печатные одиночные символы (буквы, пробел и т.д.)
        if (event.key.length !== 1) return;

        event.preventDefault();

        // Запускаем таймер при первом нажатии
        if (!this.isStarted) {
            this.startTimer();
        }

        const currentSpan = this.charSpans[this.currentIndex];
        const expectedChar = currentSpan.textContent;

        this.totalKeystrokes++;

        if (event.key === expectedChar) {
            currentSpan.classList.add("correct");
            this.correctKeystrokes++;
        } else {
            currentSpan.classList.add("incorrect");
        }

        currentSpan.classList.remove("current");
        this.currentIndex++;

        // Если вдруг пользователь напечатал вообще все 120 слов раньше таймера
        if (this.currentIndex >= this.charSpans.length) {
            this.finishGame();
            return;
        }

        this.charSpans[this.currentIndex].classList.add("current");
        this.updateScroll();
    }

    /**
     * Подкручивает блок со словами так, чтобы курсор всегда оставался в видимой зоне.
     */
    updateScroll() {
        const activeSpan = this.charSpans[this.currentIndex];
        if (!activeSpan) return;

        const lineHeight = parseFloat(getComputedStyle(this.wordsBox).lineHeight) || 36;
        const offsetTop = activeSpan.offsetTop;

        // Держим активную строку на второй линии блока, если ушли ниже
        if (offsetTop > lineHeight * 1.5) {
            this.wordsBox.scrollTop = offsetTop - lineHeight;
        } else {
            this.wordsBox.scrollTop = 0;
        }
    }

    startTimer() {
        this.isStarted = true;
        this.focusHint.textContent = "Идет тест...";

        this.timerId = setInterval(() => {
            this.timeLeft--;
            this.timerDisplay.textContent = this.timeLeft;

            if (this.timeLeft <= 0) {
                this.finishGame();
            }
        }, 1000);
    }

    stopTimer() {
        if (this.timerId) {
            clearInterval(this.timerId);
            this.timerId = null;
        }
    }

    /**
     * Завершает тест, вычисляет итоговый WPM и точность.
     */
    finishGame() {
        this.stopTimer();
        this.isFinished = true;

        // Фактически затраченное время в минутах
        const elapsedSeconds = this.duration - this.timeLeft || 1;
        const minutes = elapsedSeconds / 60;

        // Считаем сколько символов сейчас набрано без ошибок на экране
        let finalCorrectChars = 0;
        for (let i = 0; i < this.currentIndex; i++) {
            if (this.charSpans[i].classList.contains("correct")) {
                finalCorrectChars++;
            }
        }

        // Стандарт WPM: 1 слово = 5 правильных символов
        const wpm = Math.round((finalCorrectChars / 5) / minutes);

        const accuracy = this.totalKeystrokes > 0
            ? Number(((this.correctKeystrokes / this.totalKeystrokes) * 100).toFixed(1))
            : 0;

        if (this.onFinish) {
            this.onFinish({
                wpm,
                accuracy,
                lang: this.lang,
                duration: this.duration,
            });
        }
    }
}
