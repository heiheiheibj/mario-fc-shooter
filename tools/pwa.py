"""Serve only the published game on a stable loopback origin."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import sys
from urllib.request import urlopen
import webbrowser

SITE = Path(__file__).resolve().parents[1] / 'pwa'
ADDRESS = ('127.0.0.1', 18765)
URL = f'http://{ADDRESS[0]}:{ADDRESS[1]}/'


class GameHandler(SimpleHTTPRequestHandler):
    extensions_map = {**SimpleHTTPRequestHandler.extensions_map,
                      '.webmanifest': 'application/manifest+json',
                      '.js': 'text/javascript', '.mp3': 'audio/mpeg'}

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(SITE), **kwargs)

    def list_directory(self, path):
        self.send_error(404)

    def end_headers(self):
        self.send_header('Cache-Control', 'no-cache')
        super().end_headers()

    def log_message(self, *args):
        pass


def main():
    if not (SITE / 'index.html').exists():
        sys.exit('Run python tools/build.py first.')
    launch = '--no-browser' not in sys.argv
    try:
        server = ThreadingHTTPServer(ADDRESS, GameHandler)
    except OSError:
        try:
            with urlopen(URL + 'manifest.webmanifest', timeout=2) as response:
                if response.read(8192) == (SITE / 'manifest.webmanifest').read_bytes():
                    if launch:
                        webbrowser.open(URL)
                    return
        except OSError:
            pass
        sys.exit(f'端口 {ADDRESS[1]} 已被占用，请关闭占用端口的程序后重试。')
    with server:
        print('马里奥大战FC  ' + URL)
        print('在标题页点「安装」。首次缓存完成后即可离线玩。按 Ctrl+C 停止服务。')
        if launch:
            webbrowser.open(URL)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == '__main__':
    main()
