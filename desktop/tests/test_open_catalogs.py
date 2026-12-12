import unittest
from unittest.mock import Mock, patch

from app.services.channels import get_channel
from app.services.music_service import get_item_lyric
from app.services.providers import get_provider
from app.services.providers.audius import AudiusProvider
from app.services.providers.commons import CommonsProvider


class CatalogTests(unittest.TestCase):
    def test_audius_download_permission_and_format(self):
        provider = AudiusProvider()
        provider._http = Mock()
        track = dict(id="test", title="Sample", user={"name": "Artist"}, duration=61,
                     orig_filename="sample.wav", is_downloadable=True, is_stream_gated=False,
                     is_download_gated=False, access={"stream": True, "download": True})
        provider._http.get_json.return_value = {"data": [dict(track, is_download_gated=True), track]}
        items = provider.search("sample")
        self.assertEqual(len(items), 1)
        item = items[0]
        self.assertEqual((item.id, item.duration, item.extra["selectedFormat"]), ("test", "1:01", "wav"))
        provider._http.get_json.return_value = {"data": track}
        with patch("app.services.providers.audius.validate_audio_url", side_effect=lambda _, url, **kw: url):
            self.assertEqual(provider.get_play_info(item.id).type, "wav")
        provider._http.get_json.return_value = {"data": dict(track, is_downloadable=False)}
        with self.assertRaisesRegex(ValueError, "未开放"):
            provider.get_play_info(item.id)
        self.assertFalse(get_channel(item.provider).lyrics)
        self.assertEqual(get_item_lyric(item).lrc, "")

    def test_commons_original_file_and_credit(self):
        provider = CommonsProvider()
        provider._http = Mock()
        url = "https://upload.wikimedia.org/wikipedia/commons/a/ab/Piano.ogg"
        info = dict(url=url, mime="application/ogg", width=0, height=0, duration=110,
                    extmetadata={"Artist": {"value": "<a>A &amp; B</a>"}})
        provider._http.get_json.return_value = {"query": {"pages": [
            {"pageid": 12, "title": "File:Piano.ogg", "videoinfo": [info]},
            {"pageid": 13, "title": "File:Clip.ogg", "videoinfo": [dict(info, width=300)]},
        ]}}
        items = provider.search("piano")
        self.assertEqual(len(items), 1)
        item = items[0]
        self.assertEqual((item.artist, item.duration), ("A & B", "1:50"))
        self.assertEqual(provider.get_play_info(item.id).url, url)
        with self.assertRaises(ValueError):
            provider.get_play_info("https://example.org/sample.ogg")
        self.assertFalse(get_channel(item.provider).lyrics)
        self.assertEqual(get_item_lyric(item).lines, [])
        for expected in (provider, AudiusProvider()):
            self.assertIsInstance(get_provider(expected.name), type(expected))
