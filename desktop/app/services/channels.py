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
    lyrics: bool = True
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
    unavailable_reason: str = ""


MUSIC_PLATFORMS = (
    Platform(
        "netease",
        "网易云音乐",
        (
            Channel("netease", "Meting", paged=True),
            Channel(
                "gdstudio-netease", "GD音乐台", paged=True, availability="offline",
                availability_note="站内搜索返回 401；公开接口的使用说明禁止下载。",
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
                availability_note="部分歌曲的解析账户受限（VKeys 110001）；搜索偶尔要求登录。",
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
                availability_note="部分解析返回 429 或 HTML 页面，无法取得音频。",
            ),
            Channel(
                "kugou", "90svip", paged=True, availability="offline",
                availability_note="酷狗搜索和歌词可用，90svip 解析端点返回 502。",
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
                availability_note="播放与下载可用，部分详情直接返回“歌词获取失败”。",
            ),
            Channel(
                "jianbin-kuwo", "煎饼", availability="unstable",
                availability_note="部分解析返回 429；源站可按曲目返回 MP3 或 AAC。",
            ),
            Channel(
                "gequhai", "歌曲海", availability="offline",
                availability_note="歌曲页可返回歌词，音频接口返回 403；搜索或详情页也会返回 502。",
            ),
            Channel(
                "gequke", "歌曲客", paged=True, availability="offline",
                availability_note="源站及搜索入口返回 502，未取得可解析的歌曲页。",
            ),
            Channel(
                "livepoo", "力音 · 网盘下载", delivery="source-page", paged=True, availability="offline",
                availability_note="原音乐搜索地址现返回 ModZoo 软件目录，已无歌曲或网盘入口。",
            ),
        ),
    ),
    Platform("open-audio", "开放音乐", (
        Channel("audius", "Audius", paged=True, lyrics=False, availability="unstable",
                availability_note="部分音频节点连接中断，可稍后重试。"),
        Channel("commons", "Wikimedia Commons", paged=True, lyrics=False, availability="unstable",
                availability_note="共享资源原件服务器会返回 429，请稍后重试。"),
    )),
    Platform("migu", "咪咕音乐", (), unavailable_reason="可匿名搜索和试听部分歌曲；官方下载功能需要登录。"),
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
