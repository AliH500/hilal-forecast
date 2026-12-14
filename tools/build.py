"""Rebuild index.html from src/head.html + src/app.template.html (with src/geo.json in place of __GEO__)."""
import os
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
r = lambda p: open(os.path.join(root, p), encoding="utf-8").read()
out = r("src/head.html") + r("src/app.template.html").replace("__GEO__", r("src/geo.json"))
open(os.path.join(root, "index.html"), "w", encoding="utf-8").write(out)
print("index.html", len(out), "bytes")
