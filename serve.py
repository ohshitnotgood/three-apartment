"""Run python3 serve.py on all IPv4 interfaces using PORT (default 8000)."""
import json
import math
import os
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parent
LAYOUT = ROOT / "layout.json"
MODELS = {"lindbyn-mirror.glb", "alhult-dining.glb", "new-york-bed.glb", "alex-desk.glb", "nibe-chair.glb", "kivik-sofa.glb", "tv-60.glb", "fiskbo-frame.glb"}
WALL_IDS = {"lindbyn-mirror.glb", "tv-60.glb", "fiskbo-frame.glb", "fiskbo-frame.glb#bedroom"}
ADDRESS = ("0.0.0.0", int(os.environ.get("PORT") or 8000))
HOST = f"{ADDRESS[0]}:{ADDRESS[1]}"


def validate(layout):
    if not isinstance(layout, dict) or layout.keys() != MODELS | WALL_IDS:
        raise ValueError("Expected all model IDs")
    for model, pose in layout.items():
        fields = {"x", "z", "rotation"}
        if model in WALL_IDS:
            fields.add("y")
        if not isinstance(pose, dict) or pose.keys() != fields:
            raise ValueError("Invalid pose")
        for value in pose.values():
            if type(value) not in (int, float) or not math.isfinite(value):
                raise ValueError("Invalid number")
        if pose["rotation"] not in (0, 90, 180, 270):
            raise ValueError("Invalid rotation")


class Viewer(BaseHTTPRequestHandler):
    def do_GET(self):
        path = urlsplit(self.path).path
        if path in ("/", "/index.html", "/apartment.html"):
            # Embed a fresh snapshot so no drag can race an async initial load.
            page = (ROOT / "index.html").read_text()
            try:
                layout = json.loads(LAYOUT.read_text())
                validate(layout)
            except (OSError, ValueError, OverflowError):
                return self.send_error(500, "Check layout.json before editing the layout")
            data = page.replace('id="savedLayout">null', 'id="savedLayout">' + json.dumps(layout)).encode()
            mime = "text/html; charset=utf-8"
        elif path in ("/alhult-dining.js", "/nibe-chair.js", "/kivik-sofa.js"):
            data = (ROOT / path[1:]).read_bytes()
            mime = "text/javascript"
        elif path[1:] in MODELS or path == "/layout.json":
            data = (ROOT / path[1:]).read_bytes()
            mime = "application/json" if path == "/layout.json" else "model/gltf-binary"
        else:
            return self.send_error(404)
        self.send_response(200)
        self.send_header("Content-Type", mime)
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def do_PUT(self):
        if self.path != "/layout.json":
            return self.send_error(404)
        host = self.headers.get("Host")
        if not host or self.headers.get("Origin") not in (f"http://{host}", f"https://{host}"):
            return self.send_error(403)
        if self.headers.get_content_type() != "application/json":
            return self.send_error(415)
        try:
            size = int(self.headers.get("Content-Length", "0"))
            if not 0 < size <= 4096:
                return self.send_error(413)
            layout = json.loads(self.rfile.read(size))
            validate(layout)
        except (ValueError, OverflowError, RecursionError):
            return self.send_error(400)
        try:
            temp = LAYOUT.with_suffix(".json.tmp")
            temp.write_text(json.dumps(layout, indent=2) + "\n")
            temp.replace(LAYOUT)
        except OSError:
            return self.send_error(500, "Could not save layout.json")
        self.send_response(204)
        self.end_headers()


if __name__ == "__main__":
    with HTTPServer(ADDRESS, Viewer) as server:
        print(f"Apartment viewer at http://{HOST}/", flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
