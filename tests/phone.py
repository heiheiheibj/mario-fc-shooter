"""Exercise the actual QR endpoint on loopback without opening the LAN service."""
from pathlib import Path
import sys
from urllib.request import urlopen
from urllib.error import HTTPError

root = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(root/'tools'))
from phone import serve, qr_matrix

server, url = serve('127.0.0.1')
try:
    with urlopen(url, timeout=5) as result:
        assert result.headers.get_content_type() == 'text/html'
        assert result.read() == (root/'index.html').read_bytes()
    matrix = qr_matrix(url)
    assert len(matrix)>20 and all(len(r)==len(matrix) for r in matrix)
    for suffix in ('/', '/index.html', '/src/game.js'):
        try:
            urlopen(f'http://127.0.0.1:{server.server_port}{suffix}',timeout=5)
        except HTTPError as error:
            assert error.code == 404
        else:
            raise AssertionError(suffix)
    print('OK: QR matrix, bundled HTML and 404 protection')
finally:
    server.shutdown()
    server.server_close()
