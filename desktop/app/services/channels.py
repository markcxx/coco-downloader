"""Channel capabilities shared by desktop services and controls.

IDs and platform grouping mirror src/lib/music-channels.ts. Browser-only CORS
limitations do not apply to native downloads; source-page delivery still does.
"""

from dataclasses import dataclass
from typing import Literal


@dataclass(frozen=True)
class Channel:
    id: str
    name: str
    delivery: str = "audio"
    paged: bool = False
    availability: Literal["available", "unstable", "offline"] = "available"
    availability_note: str = ""

    @property
    def offline_reason(self) -> str:
        return self.availability_note if self.availability == "offline" else ""

    @property
    def batch_download(self) -> bool:
        return self.delivery == "audio"


@dataclass(frozen=True)
class Platform:
    id: str
    name: str
    channels: tuple[Channel, ...]


MUSIC_PLATFORMS = (
    Platform(
        "netease",
        "网易云音乐",
        (
            Channel("netease", "Meting", paged=True),
            Channel(
                "gdstudio-netease", "GD音乐台", paged=True, availability="offline",
                availability_note="搜索接口返回 401，暂时无法访问。",
            ),
            Channel("at38-netease", "51ape", paged=True),
            Channel(
                "jianbin-netease", "煎饼", availability="unstable",
                availability_note="源站偶尔限制解析请求（429），请稍后重试。",
            ),
        ),
    ),
    Platform(
        "qq",
        "QQ音乐",
        (
            Channel(
                "qq", "VKeys", paged=True, availability="unstable",
                availability_note="部分歌曲未返回可用音频地址，搜索偶尔要求登录。",
            ),
            Channel("at38-qq", "51ape", paged=True),
            Channel(
                "jianbin-qq", "煎饼", availability="unstable",
                availability_note="源站偶尔限制解析请求（429），请稍后重试。",
            ),
        ),
    ),
    Platform(
        "kugou",
        "酷狗音乐",
        (
            Channel(
                "jianbin-kugou", "煎饼", availability="unstable",
                availability_note="部分歌曲解析超时或被限流，请稍后重试。",
            ),
            Channel(
                "kugou", "90svip", paged=True, availability="offline",
                availability_note="可以搜索，但解析服务未能返回可下载的音频。",
            ),
        ),
    ),
    Platform(
        "kuwo",
        "酷我音乐",
        (
            Channel("bodian", "波点 · 天宝", paged=True),
            Channel(
                "qqmp3", "米兔（QQMP3）", availability="unstable",
                availability_note="可以播放和下载，但部分歌曲缺少歌词。",
            ),
            Channel(
                "jianbin-kuwo", "煎饼", availability="unstable",
                availability_note="部分请求被限流或返回无效音频，请稍后重试。",
            ),
            Channel(
                "gequhai", "歌曲海", availability="offline",
                availability_note="可以搜索，但音频解析请求被源站拒绝（403）。",
            ),
            Channel(
                "gequke", "歌曲客", paged=True, availability="offline",
                availability_note="搜索服务返回 502，暂时无法获取歌曲。",
            ),
            Channel(
                "livepoo", "力音 · 网盘下载", delivery="source-page", paged=True, availability="offline",
                availability_note="原站已改为软件目录，未找到音乐搜索或网盘入口。",
            ),
        ),
    ),
    Platform("migu", "咪咕音乐", ()),
)


SELECTABLE_CHANNEL_IDS = [c.id for p in MUSIC_PLATFORMS for c in p.channels if c.availability != "offline"]
DEFAULT_CHANNEL_ID = "gdstudio-netease" if "gdstudio-netease" in SELECTABLE_CHANNEL_IDS else SELECTABLE_CHANNEL_IDS[0]


def get_channel(channel_id: str) -> Channel:
    for platform in MUSIC_PLATFORMS:
        for channel in platform.channels:
            if channel.id == channel_id:
                return channel
    raise ValueError("该渠道已下架或不存在，请重新选择音乐平台与渠道")


def get_platform(channel_id: str) -> Platform:
    get_channel(channel_id)  # Reject unavailable IDs rather than silently defaulting.
    return next(
        p for p in MUSIC_PLATFORMS if any(c.id == channel_id for c in p.channels)
    )


def supports_paging(channel_id: str) -> bool:
    return get_channel(channel_id).paged
