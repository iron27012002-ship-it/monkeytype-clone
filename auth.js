import { loginUser, registerUser } from "./api.js";

const STORAGE_KEY = "monkeyclone_user";

/**
 * Возвращает текущего пользователя из localStorage или null, если никто не вошел.
 */
export function getCurrentUser() {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;

    try {
        return JSON.parse(raw);
    } catch {
        localStorage.removeItem(STORAGE_KEY);
        return null;
    }
}

/**
 * Авторизует пользователя через API и сохраняет сессию.
 */
export async function login(username, password) {
    const user = await loginUser(username, password);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
    return user;
}

/**
 * Регистрирует нового пользователя и сразу выполняет вход.
 */
export async function register(username, password) {
    const user = await registerUser(username, password);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
    return user;
}

/**
 * Выход из аккаунта (очистка сессии).
 */
export function logout() {
    localStorage.removeItem(STORAGE_KEY);
}
