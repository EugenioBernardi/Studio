"""Build references.bib from Crossref. Usage: getrefs.py < refs.txt > references.bib"""
import sys, json, time, urllib.request, urllib.parse
def get(u, a="application/json"):
    r = urllib.request.Request(u, headers={"Accept": a, "User-Agent": "bib-builder/1.0"})
    return urllib.request.urlopen(r, timeout=25).read().decode()
esc = lambda s: s.replace("&amp;", "&").replace("&", r"\&").replace("<i>", "").replace("</i>", "")
for line in sys.stdin:
    key, doi = line.split()[:2]
    try:
        if doi == "?":
            q = urllib.parse.quote(line.split("?", 1)[1].strip())
            m = json.loads(get(f"https://api.crossref.org/works?rows=1&query.bibliographic={q}"))["message"]["items"][0]
        else:
            m = json.loads(get("https://api.crossref.org/works/" + urllib.parse.quote(doi)))["message"]
    except Exception as e:
        print(key, "FAILED", e, file=sys.stderr); continue
    au = " and ".join(f"{a.get('family', a.get('name',''))}, {a.get('given','')}" for a in m.get("author", []))
    y = (m.get("published-print") or m.get("published") or m["issued"])["date-parts"][0][0]
    f = dict(author=au, title="{" + esc(m["title"][0]) + "}", journal=esc((m.get("container-title") or [""])[0]), year=y,
             volume=m.get("volume"), number=m.get("issue"), pages=m.get("page") or m.get("article-number"), doi=m["DOI"])
    print("@article{%s,\n%s\n}\n" % (key, ",\n".join(f"  {k} = {{{v}}}" for k, v in f.items() if v)))
    print(key, y, m["title"][0][:85], "|", au.split(" and ")[0], file=sys.stderr)
    time.sleep(1.2)
