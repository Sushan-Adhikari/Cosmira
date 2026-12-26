"""Downloads the orbits that Cosmira draws, and positions to check it against, from NASA/JPL.

    python tools/fetch.py

Writes public/orbits/data/bodies.json (orbital elements once a year, from Horizons), public/orbits/data/swarm.json (every potentially hazardous
asteroid in the Small-Body Database, one set of elements each), public/orbits/data/passes.json (approaches closer than the Moon)
and tests/horizons.json (positions between those dates, never shown in the app). About 140 requests, one at a time.
"""
import json
import pathlib
import re
import time
import urllib.parse
import urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
FROM, TO = "2000-01-01", "2066-01-01"
PLANETS = {"Mercury": "1", "Venus": "2", "Earth": "3", "Mars": "4", "Jupiter": "5", "Saturn": "6", "Uranus": "7", "Neptune": "8"}  # each with its moons
COMETS = {"Halley": "1P", "Encke": "2P", "Churyumov-Gerasimenko": "67P", "Tempel-Tuttle": "55P", "Swift-Tuttle": "109P", "Hale-Bopp": "C/1995 O1"}
CHECK = [2451727.5, 2454101.5 + 180, 2458849.5 + 183, 2460311.5 + 180, 2461041.5 + 181, 2465424.5 + 181, 2469807.5 + 150, 2473460.5 + 182]


def get(url, query):
    with urllib.request.urlopen(urllib.request.Request(url + "?" + urllib.parse.urlencode(query), headers={"User-Agent": "cosmira/1.0"}), timeout=60) as r:
        time.sleep(0.7)
        return json.load(r)


def horizons(command, kind, when):
    query = {"format": "json", "COMMAND": f"'{command}'", "OBJ_DATA": "NO", "MAKE_EPHEM": "YES", "EPHEM_TYPE": kind, "CENTER": "'500@10'", "REF_PLANE": "ECLIPTIC", "OUT_UNITS": "AU-D", "CSV_FORMAT": "YES", **when}
    text = get("https://ssd.jpl.nasa.gov/api/horizons.api", query)["result"]
    if "$$SOE" not in text:
        raise SystemExit(f"Horizons did not answer for {command}:\n{text[-800:]}")
    return [[x.strip() for x in line.split(",")] for line in text.split("$$SOE")[1].split("$$EOE")[0].strip().splitlines()]


def elements(command, extra=()):
    rows = horizons(command, "ELEMENTS", {"START_TIME": f"'{FROM}'", "STOP_TIME": f"'{TO}'", "STEP_SIZE": "'1 year'"})
    if extra:
        rows += horizons(command, "ELEMENTS", {"TLIST": " ".join(f"'{t}'" for t in extra)})
    # JDTDB, date, EC, QR, IN, OM, W, Tp, N, MA, TA, A, AD, PR
    digits = lambda x, n: round(float(x), n)
    return sorted([float(r[0]), digits(r[2], 7), digits(r[3], 7), digits(r[4], 4), digits(r[5], 4), digits(r[6], 4), digits(r[7], 4)] for r in rows)


def places(command):
    return [[float(r[0]), *(round(float(x), 7) for x in r[2:5])] for r in horizons(command, "VECTORS", {"TLIST": " ".join(f"'{t}'" for t in CHECK), "VEC_TABLE": "'1'"})]


def small_bodies(**query):
    answer = get("https://ssd-api.jpl.nasa.gov/sbdb_query.api", query)
    return [dict(zip(answer["fields"], row)) for row in answer["data"]]


def main():
    number = lambda x, n=6: None if x is None else round(float(x), n)
    asteroids = small_bodies(**{"fields": "pdes,name,epoch,e,q,i,om,w,tp,H,diameter,moid", "sb-group": "pha", "sb-kind": "a", "full-prec": "1"})
    named = [a for a in asteroids if a["name"]]
    bodies, checks = [], {}
    todo = [("planet", n, c, {}) for n, c in PLANETS.items()]
    todo += [("asteroid", a["name"], a["pdes"] + ";", {"number": a["pdes"], "brightness": number(a["H"], 2), "diameter": number(a["diameter"], 3), "gap": number(a["moid"], 5)}) for a in named]
    todo += [("comet", n, f"DES={c};CAP;NOFRAG", {"number": c}) for n, c in COMETS.items()]
    for kind, name, command, about in todo:
        # Apophis comes so close in April 2029 that Earth bends its orbit, so it gets one more set of elements on either side
        extra = (2462228.5, 2462252.5) if name == "Apophis" else ()
        bodies.append({"name": name, "kind": kind, **about, "elements": elements(command, extra)})
        checks[name] = places(command)
        print(name, len(bodies[-1]["elements"]), flush=True)
    write = lambda path, data: (ROOT / path).write_text(json.dumps(data, separators=(",", ":"), ensure_ascii=False) + "\n")
    write("public/orbits/data/bodies.json", {"columns": ["epoch", "e", "q", "i", "node", "peri", "tp"], "bodies": bodies})
    write("public/orbits/data/swarm.json", {"columns": ["e", "q", "i", "node", "peri", "tp", "H", "moid"], "rows": [[number(a[k], 5 if k in ("e", "q", "moid") else 3) for k in ("e", "q", "i", "om", "w", "tp", "H", "moid")] for a in asteroids if not a["name"]]})
    passes = get("https://ssd-api.jpl.nasa.gov/cad.api", {"date-min": FROM, "date-max": TO, "dist-max": "1LD", "h-max": "22", "sort": "date", "fullname": "true"})
    write("public/orbits/data/passes.json", [{"name": re.sub(r"\s+", " ", p["fullname"]).strip(), "date": p["cd"], "jd": number(p["jd"], 4), "km": round(float(p["dist"]) * 149597870.7), "speed": number(p["v_rel"], 1), "H": number(p["h"], 2)} for p in (dict(zip(passes["fields"], row)) for row in passes["data"])])
    write("tests/horizons.json", checks)


if __name__ == "__main__":
    main()
