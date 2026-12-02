from pathlib import Path
from contextlib import asynccontextmanager
from fastapi import FastAPI, HTTPException
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from backend import database, words


@asynccontextmanager
async def lifespan(app: FastAPI):
    """При старте сервера автоматически создаем таблицы в БД."""
    database.init_db()
    yield


app = FastAPI(title="MonkeyType Clone API", lifespan=lifespan)


# --- Схемы входных данных (Pydantic) ---

class AuthRequest(BaseModel):
    username: str = Field(..., min_length=3, max_length=20)
    password: str = Field(..., min_length=4, max_length=50)


class ResultRequest(BaseModel):
    user_id: int
    wpm: int = Field(..., ge=0, le=400)
    accuracy: float = Field(..., ge=0.0, le=100.0)
    lang: str
    duration: int


# --- Маршруты API ---

@app.get("/api/words")
def api_get_words(lang: str = "en", count: int = 120):
    """Возвращает случайный набор слов для теста."""
    if lang not in ("en", "ru"):
        lang = "en"
    return {"words": words.get_random_words(lang=lang, count=count)}


@app.post("/api/register")
def api_register(data: AuthRequest):
    """Регистрация нового пользователя."""
    username = data.username.strip()
    if not username:
        raise HTTPException(status_code=400, detail="Логин не может быть пустым")

    user = database.create_user(username, data.password)
    if not user:
        raise HTTPException(status_code=400, detail="Пользователь с таким логином уже существует")
    return user


@app.post("/api/login")
def api_login(data: AuthRequest):
    """Вход существующего пользователя."""
    user = database.authenticate_user(data.username.strip(), data.password)
    if not user:
        raise HTTPException(status_code=401, detail="Неверный логин или пароль")
    return user


@app.post("/api/results")
def api_save_result(data: ResultRequest):
    """Сохранение результата завершенного теста."""
    lang = data.lang if data.lang in ("en", "ru") else "en"
    database.save_result(
        user_id=data.user_id,
        wpm=data.wpm,
        accuracy=data.accuracy,
        lang=lang,
        duration=data.duration
    )
    return {"status": "ok"}


@app.get("/api/leaderboard")
def api_leaderboard(lang: str = "en"):
    """Топ-10 игроков по выбранному языку."""
    if lang not in ("en", "ru"):
        lang = "en"
    return {"items": database.get_leaderboard(lang=lang, limit=10)}


@app.get("/api/profile/{user_id}")
def api_profile(user_id: int):
    """Личная статистика и последние 10 попыток пользователя."""
    stats = database.get_user_stats(user_id)
    if not stats:
        raise HTTPException(status_code=404, detail="Пользователь не найден")
    return stats


# --- Раздача статики (HTML, CSS, JS) ---
# Монтируем самой последней строчкой, чтобы статика не перехватывала запросы к /api/...
FRONTEND_DIR = Path(__file__).resolve().parent.parent / "frontend"
app.mount("/", StaticFiles(directory=FRONTEND_DIR, html=True), name="frontend")
