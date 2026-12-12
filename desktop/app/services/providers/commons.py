import re
from urllib.parse import urlsplit

from bs4 import BeautifulSoup
from app.models.music import MusicItem, PlayInfo, SearchPage
from .base import MusicProvider
from .catalog_audio import format_seconds, original_format
from .http_client import ProviderHttpClient


HEADERS = {"User-Agent": "CoCo-Downloader/0.2 (https://github.com/markcxx/coco-downloader)"}


def plain(meta, key):
    value = (meta.get(key) or {}).get("value", "")
    return BeautifulSoup(value, "html.parser").get_text().strip() if value else ""


def original_file(value):
    url = urlsplit(value)
    ext = original_format(url.path)
    if (ext and url.scheme == "https" and url.netloc == "upload.wikimedia.org"
            and re.fullmatch(r"/wikipedia/commons/[a-f0-9]/[a-f0-9]{2}/[^/]+", url.path)):
        return PlayInfo(url.geturl(), ext, headers=HEADERS.copy())
    return None


def audio(page):
    info = next(iter(page.get("videoinfo") or []), {})
    mime = info.get("mime", "")
    if info.get("width") or info.get("height") or not (mime.startswith("audio/") or mime == "application/ogg"):
        return None
    original = original_file(info.get("url", ""))
    if original:
        return info, original
    return None


class CommonsProvider(MusicProvider):
    name = "commons"

    def __init__(self):
        self._http = ProviderHttpClient()

    def _search_files(self, **params):
        response = self._http.get_json("https://commons.wikimedia.org/w/api.php", params={
            "action": "query", "format": "json", "formatversion": 2, "prop": "videoinfo",
            "viprop": "url|size|mime|extmetadata",
            "viextmetadatafilter": "Artist|ObjectName|LicenseShortName|LicenseUrl|Collection", **params,
        }, headers=HEADERS)
        if response.get("error"):
            raise ValueError(response["error"]["info"])
        return response

    def search(self, query, limit=20, offset=0):
        return self.search_page(query, limit, offset).items

    def search_page(self, query, limit=20, offset=0, continuation=None):
        data = self._search_files(
            generator="search", gsrsearch=query + " filetype:audio", gsrnamespace=6,
            gsrlimit=limit, gsroffset=offset, **({"continue": continuation} if continuation else {}),
        )
        pages = data.get("query", {}).get("pages", [])
        items = []
        for page in sorted(pages, key=lambda row: row.get("index", 0)):
            file = audio(page)
            if not file:
                continue
            info, original = file
            meta = info.get("extmetadata") or {}
            items.append(MusicItem(original.url, plain(meta, "ObjectName") or page["title"].removeprefix("File:"),
                                   plain(meta, "Artist") or "未知作者", self.name, album=plain(meta, "Collection") or None,
                                   duration=format_seconds(info.get("duration")), extra={"selectedFormat": original.type,
                                   "sourcePage": info.get("descriptionurl"), "license": plain(meta, "LicenseShortName"),
                                   "licenseUrl": (meta.get("LicenseUrl") or {}).get("value")}))
        cursor = data.get("continue", {})
        next_offset = cursor.get("gsroffset", cursor.get("sroffset"))
        if not isinstance(next_offset, int) or next_offset <= offset:
            return SearchPage(items)
        return SearchPage(items, next_offset, cursor.get("continue"))

    def get_play_info(self, song_id, extra=None):
        file = original_file(song_id)
        if not file:
            raise ValueError("共享资源文件地址无效")
        return file
