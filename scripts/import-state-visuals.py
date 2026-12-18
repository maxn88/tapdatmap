"""Regenerate shoreline-clipped state art, without altering scoring geometry."""
import json
import subprocess
from pathlib import Path
from tempfile import TemporaryDirectory
from urllib.request import urlretrieve
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[1]
NAME = "cb_2025_us_state_5m"
SOURCE = f"https://www2.census.gov/geo/tiger/GENZ2025/shp/{NAME}.zip"

def points(value):
    if isinstance(value[0], (float, int)):
        yield value
    else:
        for child in value:
            yield from points(child)

with TemporaryDirectory() as tmp:
    folder = Path(tmp)
    urlretrieve(SOURCE, folder / f"{NAME}.zip")
    with ZipFile(folder / f"{NAME}.zip") as zipfile:
        for ext in ("shp", "shx", "dbf", "prj", "cpg"):
            name = f"{NAME}.{ext}"
            (folder / name).write_bytes(zipfile.read(name))
    result = folder / "states.json"
    subprocess.run(["ogr2ogr", "-f", "GeoJSON", "-t_srs", "EPSG:4326", "-simplify", "0.018",
                    "-select", "STATEFP", "-lco", "COORDINATE_PRECISION=4", str(result),
                    str(folder / f"{NAME}.shp")], check=True)
    features = json.loads(result.read_text())["features"]

state_ids = {value for key, value in json.loads((ROOT / "data/boundary-ids.json").read_text()).items()
             if key.startswith("state:")}
states = []
bounds = {}
for feature in features:
    code = feature["properties"]["STATEFP"]
    if code not in state_ids:
        continue
    geometry = feature["geometry"]
    xy = list(points(geometry["coordinates"]))
    bounds[code] = [min(x for x,y in xy), min(y for x,y in xy), max(x for x,y in xy), max(y for x,y in xy)]
    states.append({"type": "Feature", "id": code, "properties": {"fips": code}, "geometry": geometry})
assert len(states) == len(bounds) == len(state_ids) == 50
for path, body in [("public/states-outline.geojson", {"type": "FeatureCollection", "features": states}),
                   ("data/state-visual-bounds.json", bounds)]:
    (ROOT / path).write_text(json.dumps(body, separators=(",", ":")) + "\n")
