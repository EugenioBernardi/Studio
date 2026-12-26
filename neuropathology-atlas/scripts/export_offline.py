#!/usr/bin/env python3
"""Makes copies of the atlas that work without Claude or a connection, in _export/.
Run after build_artifact.R. Needs Pillow, lxml, pandoc, jpegtran and cwebp.
  Neurohistopathographia.zip   for a computer: unzip, open index.html. Every image at full quality, all tools.
  Neurohistopathographia.epub  for a phone or tablet: the written pages as an e-book. Large plates are reduced."""
import re, os, shutil, subprocess, zipfile, json
from concurrent.futures import ThreadPoolExecutor
from lxml import html
from PIL import Image
Image.MAX_IMAGE_PIXELS = None
SRC, OUT, NAME = "_artifact", "_export", "Neurohistopathographia"
shutil.rmtree(OUT, ignore_errors=True)
web, book = f"{OUT}/web/{NAME}", f"{OUT}/book"
os.makedirs(f"{web}/img"); os.makedirs(f"{book}/img")
h = open(f"{SRC}/index.html", encoding="utf8").read()
used = sorted(f for f in set(re.findall(r"img/([\w.-]+\.(?:jpg|png))", h)) if os.path.exists(f"{SRC}/img/{f}"))

def shrink(f):  # lossless
    a = f"{SRC}/img/{f}"; png = open(a, "rb").read(4)[1:4] == b"PNG"; g = re.sub(r"\.\w+$", ".webp", f) if png else f; b = f"{web}/img/{g}"
    cmd = ["cwebp", "-quiet", "-lossless", "-z", "6", a, "-o", b] if png else ["jpegtran", "-optimize", "-progressive", "-copy", "icc", "-outfile", b, a]
    ok = subprocess.run(cmd, stderr=subprocess.DEVNULL).returncode == 0
    if not ok or os.path.getsize(b) >= os.path.getsize(a):
        if os.path.exists(b): os.remove(b)
        g = f; shutil.copy(a, f"{web}/img/{f}")
    return f, g

def small(f, side=1600):
    a = f"{SRC}/img/{f}"; b = f"{book}/img/" + re.sub(r"\.\w+$", ".jpg", f)
    with Image.open(a) as i:
        if i.format == "JPEG" and max(i.size) <= side: shutil.copy(a, b); return
        i = i.convert("RGBA"); i.thumbnail((side, side), Image.LANCZOS)
        j = Image.new("RGB", i.size, "white"); j.paste(i, mask=i.getchannel("A")); j.save(b, quality=88, optimize=True, progressive=True)

with ThreadPoolExecutor(4) as ex:
    new = dict(ex.map(shrink, used)); list(ex.map(small, used))

# Computer copy. A page opened from disk may not fetch(), so the catalogue comes as a script.
w = re.sub(r"img/([\w.-]+\.(?:jpg|png))", lambda m: "img/" + new.get(m[1], m[1]), h)
a, b = w.index("const r=await fetch('catalogue.json')"), w.index("data=JSON.parse(await new Blob(b).text());")
w = w[:a] + "await new Promise((y,n)=>{const s=document.createElement('script');s.src='catalogue.js';s.onload=y;s.onerror=n;document.head.append(s)});data=window.CATALOGUE;" + w[b + len("data=JSON.parse(await new Blob(b).text());"):]
open(f"{web}/index.html", "w", encoding="utf8").write(w)
open(f"{web}/catalogue.js", "w", encoding="utf8").write("window.CATALOGUE=" + json.dumps(json.load(open(f"{SRC}/catalogue.json", encoding="utf8")), ensure_ascii=False, separators=(",", ":")).replace("\u2028", " "))
with zipfile.ZipFile(f"{OUT}/{NAME}.zip", "w", zipfile.ZIP_DEFLATED) as z:
    for d, _, fs in os.walk(web):
        for f in sorted(fs):
            p = os.path.join(d, f); z.write(p, os.path.relpath(p, f"{OUT}/web"), zipfile.ZIP_DEFLATED if not f.endswith(("jpg", "webp", "png")) else zipfile.ZIP_STORED)

# E-book. Pages that are tools rather than text are left out, and links to them become plain text.
doc = html.fromstring(h); skip = {"compare-viewer", "region-structures", "selftest"}
pages = [p for p in doc.xpath("//*[@data-page]") if p.get("id") not in skip and p.xpath(".//article")]
ids = {i for p in pages for i in [p.get("id")] + p.xpath(".//@id")}
parts = []
for p in pages:
    art = p.xpath(".//article")[0]
    for n in art.xpath(".//nav[contains(@class,'toc')]|.//script|.//style|.//button"): n.drop_tree()
    seen = art.xpath("./h1")[0]; seen.set("id", p.get("id"))
    for g in art.xpath(".//img"):
        g.set("src", re.sub(r"\.\w+$", ".jpg", g.get("src")))
        for k in ("loading", "width", "height"): g.attrib.pop(k, None)
        q = g.getparent()
        if q.tag == "a" and q.get("href", "").startswith("img/"): q.drop_tag()
    for l in art.xpath(".//a[starts-with(@href,'#')]"):
        if l.get("href")[1:] not in ids: l.drop_tag()
    parts.append(html.tostring(art, encoding="unicode", with_tail=False))
open(f"{book}/book.html", "w", encoding="utf8").write('<html><head><meta charset="utf-8"></head><body>' + "\n".join(parts) + "</body></html>")
open(f"{book}/book.css", "w").write("body{line-height:1.45}h1{page-break-before:always}figure{margin:1.2em 0;page-break-inside:avoid}img{max-width:100%;height:auto}figcaption{font-size:.9em}blockquote{margin:.4em 0;padding:.4em .8em;border-left:3px solid #6b2c5e}.credit{font-size:.8em}table{border-collapse:collapse;font-size:.85em}td,th{border:1px solid #bbb;padding:.3em;vertical-align:top;text-align:left}")
subprocess.run(["pandoc", "book.html", "-f", "html", "-o", f"../{NAME}.epub", "--css", "book.css", "--toc", "--toc-depth=2", "--epub-cover-image=img/cover-pathology.jpg",
  "-M", f"title={NAME}", "-M", "subtitle=An annotated atlas of normal and diseased brain tissue", "-M", "lang=en-GB",
  "-M", "rights=For study and teaching, not diagnosis. Text not expert-reviewed. Images keep their own licences, given under each one."], cwd=book, check=True)
print(len(used), "images,", len(pages), "chapters")
for f in (f"{NAME}.zip", f"{NAME}.epub"): print(f, round(os.path.getsize(f"{OUT}/{f}") / 2**20), "MiB")
