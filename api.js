/**
 * Базовая функция-обертка над fetch для удобной обработки JSON и ошибок.
 */
async function request(url, options = {}) {
    const response = await fetch(url, {
        headers: {
            "Content-Type": "application/json",
        },
        ...options,
    });

    const data = await response.json();

    if (!response.ok) {
        // Пробрасываем текст ошибки от FastAPI (поле detail)
        throw new Error(data.detail || "Ошибка при обращении к серверу");
    }

    return data;
}

export async function fetchWords(lang = "en", count = 120) {
    const data = await request(`/api/words?lang=${lang}&count=${count}`);
    return data.words;
}

export async function loginUser(username, password) {
    return await request("/api/login", {
        method: "POST",
        body: JSON.stringify({ username, password }),
    });
}

export async function registerUser(username, password) {
    return await request("/api/register", {
        method: "POST",
        body: JSON.stringify({ username, password }),
    });
}

export async function sendResult({ user_id, wpm, accuracy, lang, duration }) {
    return await request("/api/results", {
        method: "POST",
        body: JSON.stringify({ user_id, wpm, accuracy, lang, duration }),
    });
}

export async function fetchLeaderboard(lang = "en") {
    const data = await request(`/api/leaderboard?lang=${lang}`);
    return data.items;
}

export async function fetchProfile(userId) {
    return await request(`/api/profile/${userId}`);
}
