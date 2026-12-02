import random

WORDS_EN = [
    "the", "be", "of", "and", "a", "to", "in", "he", "have", "it",
    "that", "for", "they", "with", "as", "not", "on", "she", "at", "by",
    "this", "we", "you", "do", "but", "from", "or", "which", "one", "would",
    "all", "will", "there", "say", "who", "make", "when", "can", "more", "if",
    "no", "man", "out", "other", "so", "what", "time", "up", "go", "about",
    "than", "into", "could", "state", "only", "new", "year", "some", "take", "come",
    "these", "know", "see", "use", "get", "like", "then", "first", "any", "work",
    "now", "may", "such", "give", "over", "think", "most", "even", "find", "day",
    "also", "after", "way", "many", "must", "look", "before", "great", "back", "through",
    "long", "where", "much", "should", "well", "people", "down", "own", "just", "because",
    "good", "each", "those", "feel", "seem", "how", "high", "too", "place", "little",
    "world", "very", "still", "nation", "hand", "old", "life", "tell", "write", "become",
    "here", "show", "house", "both", "between", "need", "mean", "call", "develop", "under",
    "last", "right", "move", "thing", "general", "school", "never", "same", "another", "begin",
    "while", "number", "part", "turn", "real", "leave", "might", "want", "point", "form"
]

WORDS_RU = [
    "и", "в", "не", "на", "я", "быть", "он", "с", "что", "а",
    "по", "это", "она", "этот", "к", "но", "они", "мы", "как", "из",
    "у", "который", "то", "за", "свой", "что", "весь", "год", "от", "так",
    "о", "для", "ты", "же", "все", "тот", "мочь", "вы", "человек", "такой",
    "его", "сказать", "только", "или", "еще", "бы", "себя", "один", "как", "уже",
    "до", "время", "если", "сам", "когда", "другой", "вот", "говорить", "наш", "мой",
    "знать", "стать", "при", "чтобы", "дело", "жизнь", "кто", "первый", "очень", "два",
    "день", "ее", "новый", "рука", "даже", "во", "со", "раз", "где", "там",
    "под", "можно", "ну", "какой", "после", "их", "работа", "без", "самый", "потом",
    "надо", "хотеть", "ли", "слово", "идти", "большой", "должен", "место", "иметь", "ничто",
    "тогда", "сейчас", "тоже", "столько", "смотреть", "каждый", "хороший", "думать", "дом", "через",
    "просто", "конечно", "делать", "вдруг", "над", "глаз", "спросить", "понять", "город", "жить",
    "сторона", "казаться", "начать", "конец", "сидеть", "всегда", "голос", "вода", "почти", "дать",
    "выходить", "стол", "ребенок", "система", "вид", "машина", "вопрос", "земля", "три", "час"
]


def get_random_words(lang: str = "en", count: int = 120) -> list[str]:
    """Возвращает список случайных слов для выбранного языка."""
    word_pool = WORDS_RU if lang == "ru" else WORDS_EN
    return random.choices(word_pool, k=count)
