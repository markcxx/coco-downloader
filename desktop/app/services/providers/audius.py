import re

from app.services.errors import ProviderNetworkError
from app.models.music import MusicItem, PlayInfo
from .base import MusicProvider
from .catalog_audio import format_seconds, original_format
from .http_client import ProviderHttpClient
from .utils import is_http_url, validate_audio_url

API = "https://api.audius.co/v1/tracks"


def can_download(track):
    access = track.get("access") or {}
    return (track.get("is_downloadable") is True and track.get("is_download_gated") is False
            and track.get("is_stream_gated") is False and access.get("stream") is True
            and access.get("download") is True)


class AudiusProvider(MusicProvider):
    name = "audius"

    def __init__(self):
        self._http = ProviderHttpClient()

    def search(self, query, limit=20, offset=0):
        response = self._http.get_json(API + "/search", params={
            "query": query, "limit": 100, "has_downloads": "true", "app_name": "CoCo",
        })
        items = []
        for track in response["data"]:
            ext = original_format(track.get("orig_filename"))
            artist = (track.get("user") or {}).get("name")
            if not (can_download(track) and ext and artist and track.get("title")
                    and re.fullmatch(r"[a-zA-Z0-9]+", track.get("id", ""))):
                continue
            art = track.get("artwork") or {}
            items.append(MusicItem(track["id"], track["title"], artist, self.name,
                                   album=(track.get("album_backlink") or {}).get("playlist_name"),
                                   cover=art.get("480x480") or art.get("150x150"),
                                   duration=format_seconds(track.get("duration")), extra={"selectedFormat": ext}))
        return items[offset:offset + limit]

    def get_play_info(self, song_id, extra=None):
        if not re.fullmatch(r"[a-zA-Z0-9]+", song_id):
            raise ValueError("Audius 曲目 ID 无效")
        track = self._http.get_json(f"{API}/{song_id}", params={"app_name": "CoCo"})["data"] or {}
        ext = original_format(track.get("orig_filename"))
        if track.get("id") != song_id or not can_download(track) or not ext:
            raise ValueError("作者未开放此音频文件的免费下载")
        media = (track.get("download") or {}).get("url")
        if is_http_url(media) and media.startswith("https://"):
            try:
                return PlayInfo(validate_audio_url(self._http, media, timeout=5), ext)
            except ProviderNetworkError as error:
                status = getattr(getattr(error.__cause__, "response", None), "status_code", None)
                if status and status < 500:
                    raise
            except ValueError:
                pass
        official = f"{API}/{song_id}/download?app_name=CoCo"
        return PlayInfo(validate_audio_url(self._http, official, timeout=8), ext)
