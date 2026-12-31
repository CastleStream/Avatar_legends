from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from pathlib import Path
from tempfile import TemporaryDirectory

with TemporaryDirectory() as tmp:
    (Path(tmp)/'Avatar_legends').symlink_to(Path('dist').resolve(),target_is_directory=True)
    ThreadingHTTPServer(('127.0.0.1',4173),lambda *args:SimpleHTTPRequestHandler(*args,directory=tmp)).serve_forever()
