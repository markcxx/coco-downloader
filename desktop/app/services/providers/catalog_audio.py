import math
import re


def original_format(filename):
    match = re.search(r"\.(mp3|flac|wav|ogg|oga|opus|m4a)$", filename or "", re.I)
    if match:
        ext = match[1].lower()
        return "ogg" if ext == "oga" else ext
    return None


def format_seconds(value):
    if isinstance(value, (int, float)) and math.isfinite(value) and value > 0:
        minutes, seconds = divmod(int(value), 60)
        return f"{minutes}:{seconds:02d}"
    return None
