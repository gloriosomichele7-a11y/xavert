"""Build the offline archive from the two pinned files documented in README.md."""
import csv
import hashlib
import io
import json
from pathlib import Path
import xml.etree.ElementTree as ET
import zipfile


def checked(name, digest):
    data = Path("work", name).read_bytes()
    if hashlib.sha256(data).hexdigest() != digest:
        raise ValueError(f"Unexpected ANPR source: {name}")
    return data


cities = checked("anpr.csv", "c86791d240f35861a662db78ba4d48978b844a47b5204a38117fe39c4341edb0")
states = checked("stati.xlsx", "70cd95503f4aa9018dded58a008c01f26304c9145313c1dadf5341002861f631")
records = []
for r in csv.DictReader(io.StringIO(cities.decode("utf8"))):
    records.append([r["DENOMINAZIONE_IT"], r["SIGLAPROVINCIA"], r["CODCATASTALE"],
                    r["DATAISTITUZIONE"], r["DATACESSAZIONE"], r["ALTRADENOMINAZIONE"]])

with zipfile.ZipFile(io.BytesIO(states)) as book:
    strings = ["".join(i.itertext()) for i in ET.fromstring(book.read("xl/sharedStrings.xml"))]
    sheet = ET.fromstring(book.read("xl/worksheets/sheet1.xml"))
    for row in sheet.findall(".//{*}row")[1:]:
        cells = {}
        for cell in row:
            value = cell.findtext("{*}v", "")
            cells[cell.get("r")[0]] = strings[int(value)] if cell.get("t") == "s" else value
        # NASCITA, CODAT. The source uses identical conventional dates for all states.
        if cells.get("M") == "S" and cells.get("J"):
            if (cells["E"], cells["F"]) != ("01/01/1900", "31/12/9999"):
                raise ValueError("Review foreign date ranges")
            records.append([cells["B"].strip(), "EE", cells["J"], "1900-01-01",
                            "9999-12-31", cells.get("C", "")])

payload = ",\n".join(json.dumps(row, ensure_ascii=False, separators=(",", ":")) for row in records)
Path("assets/js/anpr-data.js").write_bytes((
    "// ANPR, Ministero dell'Interno, CC BY 4.0 https://creativecommons.org/licenses/by/4.0/\n"
    "// Extracted and reformatted from https://github.com/italia/anpr (see README.md)\n"
    "globalThis.anprData = [\n" + payload + "\n];\n").encode("utf8"))
