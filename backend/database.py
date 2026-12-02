import sqlite3
import hashlib
from pathlib import Path

# База данных будет лежать в корне проекта (monkeytype_clone/database.db)
BASE_DIR = Path(__file__).resolve().parent.parent
DB_PATH = BASE_DIR / "database.db"


def get_connection():
    """Создает подключение к БД с возвратом строк в виде словарей."""
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def hash_password(password: str) -> str:
    """Хеширует пароль с помощью SHA-256."""
    return hashlib.sha256(password.encode("utf-8")).hexdigest()


def init_db():
    """Создает таблицы пользователей и результатов, если их еще нет."""
    with get_connection() as conn:
        conn.execute("""
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                username TEXT UNIQUE NOT NULL,
                password_hash TEXT NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        """)
        conn.execute("""
            CREATE TABLE IF NOT EXISTS results (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL,
                wpm INTEGER NOT NULL,
                accuracy REAL NOT NULL,
                lang TEXT NOT NULL,
                duration INTEGER NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users (id)
            )
        """)
        conn.commit()


def create_user(username: str, password: str) -> dict | None:
    """Регистрирует нового пользователя. Возвращает None, если логин занят."""
    pwd_hash = hash_password(password)
    try:
        with get_connection() as conn:
            cursor = conn.execute(
                "INSERT INTO users (username, password_hash) VALUES (?, ?)",
                (username, pwd_hash)
            )
            conn.commit()
            return {"id": cursor.lastrowid, "username": username}
    except sqlite3.IntegrityError:
        return None


def authenticate_user(username: str, password: str) -> dict | None:
    """Проверяет логин и пароль пользователя."""
    pwd_hash = hash_password(password)
    with get_connection() as conn:
        row = conn.execute(
            "SELECT id, username FROM users WHERE username = ? AND password_hash = ?",
            (username, pwd_hash)
        ).fetchone()
        return dict(row) if row else None


def save_result(user_id: int, wpm: int, accuracy: float, lang: str, duration: int):
    """Сохраняет результат завершенного теста в базу."""
    with get_connection() as conn:
        conn.execute(
            """
            INSERT INTO results (user_id, wpm, accuracy, lang, duration)
            VALUES (?, ?, ?, ?, ?)
            """,
            (user_id, wpm, accuracy, lang, duration)
        )
        conn.commit()


def get_leaderboard(lang: str = "en", limit: int = 10) -> list[dict]:
    """Возвращает топ игроков по лучшему WPM для выбранного языка."""
    with get_connection() as conn:
        rows = conn.execute(
            """
            SELECT u.username,
                   MAX(r.wpm) as best_wpm,
                   ROUND(AVG(r.accuracy), 1) as avg_accuracy,
                   COUNT(r.id) as tests_count
            FROM results r
            JOIN users u ON u.id = r.user_id
            WHERE r.lang = ?
            GROUP BY r.user_id
            ORDER BY best_wpm DESC
            LIMIT ?
            """,
            (lang, limit)
        ).fetchall()
        return [dict(row) for row in rows]


def get_user_stats(user_id: int) -> dict | None:
    """Возвращает общую статистику пользователя и последние 10 попыток."""
    with get_connection() as conn:
        user = conn.execute(
            "SELECT id, username, created_at FROM users WHERE id = ?",
            (user_id,)
        ).fetchone()

        if not user:
            return None

        summary = conn.execute(
            """
            SELECT COUNT(id) as total_tests,
                   COALESCE(MAX(wpm), 0) as best_wpm,
                   COALESCE(ROUND(AVG(wpm), 1), 0) as avg_wpm,
                   COALESCE(ROUND(AVG(accuracy), 1), 0) as avg_accuracy
            FROM results
            WHERE user_id = ?
            """,
            (user_id,)
        ).fetchone()

        recent = conn.execute(
            """
            SELECT wpm, accuracy, lang, duration, created_at
            FROM results
            WHERE user_id = ?
            ORDER BY id DESC
            LIMIT 10
            """,
            (user_id,)
        ).fetchall()

        return {
            "username": user["username"],
            "summary": dict(summary),
            "recent": [dict(row) for row in recent]
        }
