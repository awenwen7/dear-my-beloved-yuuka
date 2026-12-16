"""Owner-only, read-only V36 layout review. No Supabase or working-tree server.

Run with a local copy of the original encrypted ZIP. Only use --host 0.0.0.0
behind an authenticated preview gateway. Never serve an extracted directory.
"""
import argparse
import base64
import hashlib
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import re
from urllib.parse import urlsplit
from zipfile import ZipFile

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]


def resources(archive):
    with ZipFile(archive) as bundle:
        entry = bundle.getinfo("little-things.html")
        if entry.file_size > 12_000_000:
            raise ValueError("Wrong edition")
        source = bundle.read(entry)
    fields = re.findall(rb"decode\('([A-Za-z0-9+/=]+)'\)", source)
    encrypted = b"".join(base64.b64decode(x, validate=True) for x in fields)
    module = ROOT / "memories/little-things/private-book.js"
    edition = re.search(r'const digest = "([a-f0-9]{64})"', module.read_text())[1]
    if len(fields) != 3 or hashlib.sha256(encrypted).hexdigest() != edition:
        raise ValueError("Expected the encrypted V36 notebook")
    reader = (HERE / "reader.html").read_text().replace(
        "<!-- navigation -->", (ROOT / "navigation/navigation.html").read_text()
    )
    files = {
        "/": ("text/html", (HERE / "preview.html").read_bytes()),
        "/reader": ("text/html", reader.encode()),
        "/preview.js": ("text/javascript", (HERE / "preview.js").read_bytes()),
        "/reader.js": ("text/javascript", (HERE / "reader.js").read_bytes()),
        "/archive": ("application/octet-stream", encrypted),
        "/edition": ("text/plain", edition.encode()),
    }
    for name in ("notebook/index.html", "notebook/tools.js", "notebook/export.js", "notebook/layers.js", "notebook/notebook.js", "notebook/paper.js", "notebook/object-map.js",
                 "navigation/navigation.css", "navigation/navigation.js"):
        path = ROOT / name
        mime = {".html": "text/html", ".js": "text/javascript", ".css": "text/css"}
        files["/" + name] = (mime[path.suffix], path.read_bytes())
    return files


def serve(files, host, port):
    class Preview(BaseHTTPRequestHandler):
        def log_message(self, *args):
            pass

        def do_GET(self):
            path = urlsplit(self.path).path
            if path not in files:
                self.send_error(404)
                return
            mime, body = files[path]
            self.send_response(200)
            self.send_header("Content-Type", mime + ("; charset=utf-8" if mime.startswith("text/") else ""))
            self.send_header("Content-Length", str(len(body)))
            self.send_header("Cache-Control", "private, no-store")
            self.send_header("Referrer-Policy", "no-referrer")
            self.send_header("X-Content-Type-Options", "nosniff")
            if mime == "text/html" and path != "/notebook/index.html":
                self.send_header("Content-Security-Policy",
                                 "default-src 'none'; style-src 'self' 'unsafe-inline'; "
                                 "script-src 'self'; frame-src 'self'; connect-src 'self'; "
                                 "base-uri 'none'; form-action 'none'; img-src 'self' data:")
            self.end_headers()
            self.wfile.write(body)

    ThreadingHTTPServer((host, port), Preview).serve_forever()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("archive", type=Path)
    parser.add_argument("--host", default="127.0.0.1")
    parser.add_argument("--port", default=3000, type=int)
    args = parser.parse_args()
    serve(resources(args.archive), args.host, args.port)
