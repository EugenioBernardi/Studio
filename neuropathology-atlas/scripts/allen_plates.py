"""Builds plates/AL-*.jpg from the Allen Human Reference Atlas (Nissl, adult human brain).
Pairs show the untouched section beside a copy carrying the atlas's own outlines.
Usage: python3 scripts/allen_plates.py CACHE_DIR [PLATE ...]   (all plates if none is named; needs Pillow; the service is often briefly unavailable, so rerun if a fetch fails)"""
import io, json, os, re, sys, time, urllib.request
from concurrent.futures import ThreadPoolExecutor
from PIL import Image, ImageDraw, ImageFont
API, CACHE = "https://api.brain-map.org/api/v2/", sys.argv[1]
os.makedirs(CACHE, exist_ok=True); Image.MAX_IMAGE_PIXELS = None

def get(path, name):
    f = os.path.join(CACHE, name)
    if not os.path.exists(f):
        for attempt in range(5):
            try:
                b = urllib.request.urlopen(API + path, timeout=60).read(); break
            except Exception as e:
                if attempt == 4: raise SystemExit(f"{name}: {e}")
                time.sleep(3)
        open(f, "wb").write(b)
    return open(f, "rb").read()

# id: section image, left, top, width, height (full-resolution pixels), downsample, {structure regex: (label, colour)}
C = ["#c2185b", "#00695c", "#e65100", "#4527a0", "#1565c0", "#558b2f", "#6d4c41", "#00838f", "#ad1457", "#33691e"]
PAIRS = {
 "AL-forebrain": (112282675, 8000, 56000, 21000, 22000, 3, {"^external segment of globus pallidus$": "External pallidum", "^internal segment of globus pallidus$": "Internal pallidum", "^basal nucleus of Meynert$": "Nucleus basalis", "putamen$": "Putamen", "^anterior commissure": "Anterior commissure"}),
 "AL-amygdala": (112282783, 14000, 64000, 25000, 20000, 3, {"division of lateral nucleus$": "Lateral", "(division|subdivision) of basolateral nucleus$": "Basolateral", "division of basomedial nucleus$": "Basomedial", "subdivision of central nucleus$": "Central", "subdivision of medial nucleus$": "Medial"}),
 "AL-hypothalamus": (112282687, 1500, 57000, 14000, 22000, 3, {"^paraventricular nucleus of hypothalamus$": "Paraventricular", "^supraoptic nucleus$": "Supraoptic", "^basal nucleus of Meynert$": "Nucleus basalis"}),
 "AL-midbrain": (112360861, 2500, 60000, 19000, 19000, 3, {"nigra, compact part$": "Nigra, compact", "nigra, reticular part$": "Nigra, reticular", "^red nucleus$": "Red nucleus"}),
 "AL-septum": (112282595, 2000, 46000, 20000, 28500, 3, {"^core of nucleus accumbens$": "Accumbens, core", "^shell of nucleus accumbens$": "Accumbens, shell", "^dorsal division of lateral septal|^intermediate division of lateral septal|^ventral division of lateral septal": "Lateral septum", "^medial septal nucleus$": "Medial septum", "^diagonal band$|subdivision of nucleus of diagonal band$": "Diagonal band", "^bed nucleus of stria terminalis$": "Bed nucleus", "^Ventral pallidus$": "Ventral pallidum", "^olfactory tubercle$": "Olfactory tubercle"}),
 "AL-mammillary": (112282791, 2500, 65500, 13000, 11500, 2, {"^medial part of medial mammillary": "Medial, medial part", "^lateral part of medial mammillary": "Medial, lateral part", "^basal division of medial mammillary": "Medial, basal part", "^lateral mammillary nucleus$": "Lateral mammillary", "^tuberomammillary nucleus$": "Tuberomammillary", "^supramammillary nucleus$": "Supramammillary"}),
 "AL-habenula": (112360861, 3000, 51500, 12000, 9000, 2, {"^medial habenular": "Medial habenula", "^lateral habenular": "Lateral habenula", "^fasciculus retroflexus": "Fasciculus retroflexus", "division of centromedian": "Centromedian"}),
 "AL-claustrum": (112282595, 21000, 43000, 20000, 25000, 3, {"putamen$": "Putamen", "^external capsule$": "External capsule", "^Dorsal claustrum$": "Dorsal claustrum", "^ventral claustrum$": "Ventral claustrum", "^extreme capsule$": "Extreme capsule"}),
 "AL-facial": (112363110, 2000, 75000, 12000, 16500, 2, {"^facial nucleus$": "Facial nucleus", "^abducens nucleus$": "Abducens", "^genu of the facial nerve$": "Facial genu", "^root of facial nerve$": "Facial root", "^superior vestibular nucleus$": "Superior vestibular", "^spinal trigeminal nucleus$": "Spinal trigeminal", "^raphe magnus nucleus$": "Raphe magnus"}),
 "AL-trigeminal": (112363146, 2000, 66500, 14500, 13500, 2, {"^motor nucleus of trigeminal": "Motor V", "^principal sensory nucleus": "Principal sensory V", "^mesencephalic trigeminal nucleus$": "Mesencephalic V", "^medial parabrachial": "Medial parabrachial", "^nucleus coeruleus$|^locus coeruleus$": "Locus coeruleus", "^lateral superior olivary": "Lateral superior olive"}),
 "AL-vestibular": (112363004, 1500, 80000, 14000, 13500, 2, {"^medial vestibular": "Medial vestibular", "^spinal .inferior. vestibular": "Inferior vestibular", "^dorsal cochlear": "Dorsal cochlear", "^granular cell layer of cochlear": "Cochlear granule layer", "^hypoglossal nucleus$": "Hypoglossal", "^solitary nucleus$": "Solitary", "^spinal trigeminal nucleus": "Spinal trigeminal", "^ambiguus": "Ambiguus"}),
 "AL-cuneate": (112364404, 3500, 80500, 12500, 12500, 2, {"^gracile nucleus$": "Gracile", "^cuneate nucleus$": "Cuneate", "^external .accessory/lateral. cuneate": "External cuneate", "^solitary nucleus$": "Solitary", "^hypoglossal nucleus$": "Hypoglossal", "vagus|vagal": "Dorsal vagal", "^spinal trigeminal nucleus": "Spinal trigeminal"}),
 "AL-fastigial": (112363004, 1500, 64500, 14000, 17000, 2, {"^fastigial": "Fastigial", "^dentate .lateral. nucleus$": "Dentate"}),
 "AL-coeruleus": (112363174, 3000, 66500, 13500, 12500, 2, {"^nucleus coeruleus$|^locus coeruleus$": "Locus coeruleus", "^motor nucleus of trigeminal": "Motor V", "^medial parabrachial": "Medial parabrachial", "^lateral parabrachial": "Lateral parabrachial"}),
}
# Labels that would cover one another are shifted by this fraction of the panel.
SHIFT = {"Nigra, compact": (-0.16, 0.02), "Nigra, reticular": (0.16, 0.06), "Cochlear granule layer": (0, 0.06), "Lateral parabrachial": (0, 0.05), "Medial, lateral part": (0.03, 0.04)}
# The atlas's outlines for the pons (112363186) sit about 4 mm from the pigmented cells, so it is shown without them.
CELLS = {
 "AL-cells-facial": (112363110, 7000, 83400, 3200, 2400, 0),
 "AL-cells-habenula": (112360861, 3300, 53900, 3400, 2600, 0),
 "AL-cells-diagonal": (112282595, 4700, 64900, 3000, 2250, 0),
 "AL-cells-abducens": (112363110, 2600, 76400, 4400, 3300, 0),
 "AL-cells-tuberomammillary": (112282791, 7700, 71200, 3400, 2550, 0),
 "AL-pons": (112363186, 3000, 63500, 9000, 7600, 2),
 "AL-cells-basalis": (112282675, 12200, 72300, 2600, 1950, 0), "AL-cells-amygdala": (112282783, 22000, 73000, 2600, 1950, 0),
 "AL-cells-supraoptic": (112282687, 6100, 73200, 2600, 1950, 0), "AL-cells-nigra": (112360861, 8900, 69300, 2600, 1950, 0),
 "AL-cells-coeruleus": (112363186, 6000, 67600, 2600, 1950, 0),
}

def crop(i, x, y, w, h, d):
    b = get(f"section_image_download/{i}?downsample={d}&left={x}&top={y}&width={w}&height={h}&quality=95", f"{i}_{x}_{y}_{w}_{h}_{d}.jpg")
    im = Image.open(io.BytesIO(b)); im.load(); return im.convert("RGB")

def outline(d):
    """SVG path data to polylines; the atlas uses M, L, H, V, C, S and Z."""
    x = y = 0.0; ctrl = None; lines = []; cur = []
    for c, a in re.findall(r"([MLHVCSZmlhvcsz])([^MLHVCSZmlhvcsz]*)", d):
        v = [float(z) for z in re.findall(r"-?\d*\.?\d+(?:e-?\d+)?", a)]; rel = c.islower(); k = c.upper()
        if k == "Z":
            if cur: x, y = cur[0]; cur.append(cur[0])
            ctrl = None; continue
        n = {"M": 2, "L": 2, "H": 1, "V": 1, "C": 6, "S": 4}[k]
        for j in range(0, len(v) - n + 1, n):
            p = v[j:j + n]
            if k == "H": x, ctrl = (x + p[0] if rel else p[0]), None; cur.append((x, y)); continue
            if k == "V": y, ctrl = (y + p[0] if rel else p[0]), None; cur.append((x, y)); continue
            q = [(p[t] + (x if rel else 0), p[t + 1] + (y if rel else 0)) for t in range(0, n, 2)]
            if k in "ML":
                x, y = q[0]; ctrl = None
                if k == "M" and j == 0: cur = [q[0]]; lines.append(cur)
                else: cur.append(q[0])
                continue
            if k == "S": q = [ctrl and (2 * x - ctrl[0], 2 * y - ctrl[1]) or (x, y)] + q
            for t in (i / 8 for i in range(1, 9)):
                u = 1 - t; cur.append(tuple(u**3 * o + 3*u*u*t * q[0][m] + 3*u*t*t * q[1][m] + t**3 * q[2][m] for m, o in enumerate((x, y))))
            ctrl = q[1]; x, y = q[2]
    return lines

def pair(name):
    i, x, y, w, h, d, want = PAIRS[name]; im = crop(i, x, y, w, h, d); f = 2 ** d
    svg = get(f"svg_download/{i}", f"{i}.svg").decode(); marked = im.copy(); dr = ImageDraw.Draw(marked)
    font = ImageFont.truetype("DejaVuSans-Bold.ttf", im.width // 48); best = {}
    for g in re.split(r"(?=<g id=)", svg)[1:]:
        s = re.search(r"scale\(([\d.]+)", g); s = float(s[1]) if s else 1
        for p in re.findall(r"<path [^>]*>", g, re.S):
            nm = NAMES.get(int(re.search(r'structure_id="(\d+)"', p)[1]), "")
            for col, (rx, lab) in zip(C, want.items()):
                if not re.search(rx, nm): continue
                for l in outline(re.search(r' d="([^"]*)"', p, re.S)[1]):
                    l = [((a * s - x) / f, (b * s - y) / f) for a, b in l]
                    if len(l) < 3: continue
                    dr.line(l, fill=col, width=max(3, im.width // 500), joint="curve")
                    ar = abs(sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(l, l[1:] + l[:1]))) / 2
                    if ar > best.get(lab, (0,))[0]: best[lab] = (ar, sum(a for a, _ in l) / len(l), sum(b for _, b in l) / len(l), col)
    for lab, (_, a, b, col) in best.items():
        tw = dr.textlength(lab, font=font); sx, sy = SHIFT.get(lab, (0, 0)); a += sx * im.width; b += sy * im.height; a = min(max(a, tw / 2 + 12), im.width - tw / 2 - 12); b = min(max(b, 40), im.height - 40)
        box = dr.textbbox((a, b), lab, font=font, anchor="mm"); dr.rectangle([box[0]-8, box[1]-6, box[2]+8, box[3]+6], fill="white", outline=col, width=2); dr.text((a, b), lab, font=font, fill=col, anchor="mm")
    print(name, im.size, "labelled:", sorted(best), "missing:", sorted(set(want.values()) - set(best)))
    out = Image.new("RGB", (im.width * 2 + 24, im.height), "white"); out.paste(im, (0, 0)); out.paste(marked, (im.width + 24, 0))
    return out

def bar(im, um, px_um):
    dr = ImageDraw.Draw(im); n = um / px_um; k = max(1, im.width / 3200); x1, y1 = im.width - 60 * k, im.height - 60 * k
    dr.rectangle([x1 - n - 20 * k, y1 - 62 * k, x1 + 20 * k, y1 + 24 * k], fill="white"); dr.rectangle([x1 - n, y1, x1, y1 + 9 * k], fill="black")
    dr.text((x1 - n / 2, y1 - 12 * k), f"{um} µm" if um < 1000 else f"{um // 1000} mm", font=ImageFont.truetype("DejaVuSans-Bold.ttf", round(34 * k)), fill="black", anchor="ms"); return im

# Cell-level panels at full resolution, 1400 x 1050 pixels each: (label, section image, left, top)
PANELS = {
 "AL-cells-limbic": [("Nucleus accumbens", 112282595, 12820, 66363), ("Lateral septum", 112282595, 5324, 57643), ("Diagonal band", 112282595, 5340, 65467), ("Medial mammillary", 112282791, 5012, 73467), ("Medial habenula", 112360861, 4364, 55067), ("Lateral habenula", 112360861, 5612, 55011)],
 "AL-cells-motor-nuclei": [("Trigeminal motor (V)", 112363146, 8996, 72459), ("Abducens (VI)", 112363110, 4532, 78187), ("Facial (VII)", 112363110, 8084, 84515), ("Ambiguus (IX, X)", 112363048, 8204, 84291), ("Dorsal vagal region (X)", 112364404, 4972, 86147), ("Hypoglossal (XII)", 112363004, 2636, 87115)],
 "AL-cells-sensory-nuclei": [("Principal sensory V", 112363146, 12132, 73827), ("Spinal trigeminal", 112364404, 10124, 87563), ("Solitary", 112364404, 4876, 84419), ("Cuneate", 112364404, 7996, 85235), ("Medial vestibular", 112363004, 5276, 83907), ("Lateral vestibular", 112363080, 9972, 75043)],
 "AL-cells-cerebellar-nuclei": [("Dentate", 112363004, 12204, 74979), ("Emboliform", 112364388, 9964, 66787), ("Globose", 112364388, 8044, 68387), ("Fastigial", 112363004, 4148, 70355)],
}
def panels(name):
    w, h, g = 1400, 1050, 16; P = PANELS[name]; cols = 3 if len(P) > 4 else 2; rows = -(-len(P) // cols)
    out = Image.new("RGB", (cols * w + (cols - 1) * g, rows * h + (rows - 1) * g), "white"); dr = ImageDraw.Draw(out); f = ImageFont.truetype("DejaVuSans-Bold.ttf", 46)
    for k, (lab, i, x, y) in enumerate(P):
        a, b = k % cols * (w + g), k // cols * (h + g); out.paste(crop(i, x, y, w, h, 0), (a, b))
        box = dr.textbbox((a + 26, b + 22), lab, font=f); dr.rectangle([box[0] - 14, box[1] - 12, box[2] + 14, box[3] + 12], fill="white"); dr.text((a + 26, b + 22), lab, font=f, fill="black")
    return out

NAMES = {r["id"]: r["name"] for r in json.loads(get("data/query.json?criteria=model::Structure,rma::criteria,[graph_id$eq16],rma::options[num_rows$eqall][only$eq'id,name']", "names.json"))["msg"]}
RES = 0.97  # micrometres per full-resolution pixel, as given by the atlas
def make(name):
    if name in PAIRS: im = bar(pair(name), 2000, RES * 2 ** PAIRS[name][5])
    elif name in PANELS: im = bar(panels(name), 200, RES)
    else: im = bar(crop(*CELLS[name]), 1000 if CELLS[name][5] else 200, RES * 2 ** CELLS[name][5])
    im.save(f"plates/{name}.jpg", quality=84, subsampling=0, optimize=True)
if __name__ == "__main__": list(ThreadPoolExecutor(4).map(make, sys.argv[2:] or [*PAIRS, *CELLS, *PANELS]))
