"""Run python3 serve.py on all IPv4 interfaces using PORT (default 8000)."""
import json
import math
import os
import re
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path
from urllib.parse import unquote, urlsplit
from uuid import UUID, uuid4

ROOT = Path(__file__).resolve().parent
OBJECTS = ROOT / "assets" / "objects"
LAYOUT = ROOT / "layout.json"
CATALOG = OBJECTS / "assets.js"
SCRIPTS = {"new-york-bed.js", "assets.js", "alhult-dining.js", "nibe-chair.js", "kivik-sofa.js", "yllevad-grid.js"}
PREFIX = "const assetIds = "


def register_assets():
    # Use a plain script so opening index.html directly works offline too.
    assets = json.loads(CATALOG.read_text().removeprefix(PREFIX).rstrip(";\n"))
    files = sorted(path.name for path in OBJECTS.glob("*.glb") if path.is_file())
    missing = [name for name in files if name not in assets]
    if missing:
        assets.update({name: str(uuid4()) for name in missing})
        temp = CATALOG.with_suffix(".js.tmp")
        temp.write_text(PREFIX + json.dumps(assets, indent=2) + ";\n")
        temp.replace(CATALOG)
    return {name: assets[name] for name in files}


MODELS = register_assets()
WALL_ASSETS = {MODELS[name] for name in (
    "lack-shelf.glb", "lindbyn-mirror.glb", "nissedal-mirror.glb", "tv-60.glb", "fiskbo-frame.glb", "yllevad-grid.glb"
)}
ADDRESS = ("0.0.0.0", int(os.environ.get("PORT") or 8000))
HOST = f"{ADDRESS[0]}:{ADDRESS[1]}"


def validate(layout):
    if not isinstance(layout, dict) or not layout:
        raise ValueError("Expected a map of instances")
    for key, pose in layout.items():
        uid = UUID(key)
        if uid.version != 4 or str(uid) != key or not isinstance(pose, dict):
            raise ValueError("Invalid instance")
        asset = pose.get("asset")
        if asset not in MODELS.values():
            raise ValueError("Unknown asset")
        fields = {"x", "z", "rotation"}
        extra = {"asset"}
        if asset in WALL_ASSETS:
            fields.add("y")
            extra.add("wall")
            wall = pose.get("wall")
            if not isinstance(wall, str) or not re.fullmatch(r"[xz]:\d+:-?1:\d+:\d+", wall):
                raise ValueError("Invalid wall")
        if pose.keys() != fields | extra:
            raise ValueError("Invalid pose")
        for field in fields:
            value = pose[field]
            if type(value) not in (int, float) or not math.isfinite(value):
                raise ValueError("Invalid number")
        if pose["rotation"] not in (0, 90, 180, 270):
            raise ValueError("Invalid rotation")


class Viewer(BaseHTTPRequestHandler):
    def do_GET(self):
        path = unquote(urlsplit(self.path).path)
        # Keep old root-level asset URLs working.
        filename = path.removeprefix("/assets/objects/").removeprefix("/")
        if path in ("/", "/index.html", "/apartment.html"):
            # Discover new project files when the viewer is reloaded.
            MODELS.update(register_assets())
            # Embed a fresh snapshot so no drag can race an async initial load.
            page = (ROOT / "index.html").read_text()
            try:
                layout = json.loads(LAYOUT.read_text())
                validate(layout)
            except (OSError, ValueError, OverflowError):
                return self.send_error(500, "Check layout.json before editing the layout")
            data = page.replace('id="savedLayout">null', 'id="savedLayout">' + json.dumps(layout)).encode()
            mime = "text/html; charset=utf-8"
        elif filename in SCRIPTS:
            data = (OBJECTS / filename).read_bytes()
            mime = "text/javascript"
        elif path == "/layout.json":
            data = LAYOUT.read_bytes()
            mime = "application/json"
        elif path == "/assets/floor plan/floor-plan.pdf":
            data = (ROOT / path[1:]).read_bytes()
            mime = "application/pdf"
        elif filename in MODELS:
            data = (OBJECTS / filename).read_bytes()
            mime = "model/gltf-binary"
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
            if not 0 < size <= 1024 * 1024:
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
