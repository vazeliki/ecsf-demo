"""Update profile details in assets/data.js from the ECSF profiles workbook ('ECSF2_Full_Final' or 'ECSF2.0 - Full Review').

Usage:
  python3 tools/build_profiles.py ECSF2_Full_Final.xlsx assets/data.js [DD/MM/YYYY]

The optional date sets the "Updated" date shown on the site (default: today).

Reads:
  'Summary Statement'  ECSF Profile | ... | Summary Statement   -> role.summary
  'Mission'            ECSF Profile | ... | Mission             -> role.mission
  'Alternate Titles'   ECSF Profile | ... | Alternate Titles    -> role.alternativeTitles
  Columns are found by their headers, so both the "Full Review" and the "Full_Final" layouts work.
  Free-text notes beside the tables (e.g. the title-variants note) are not used.
Tasks, skill areas and other details are left unchanged.
"""
import datetime, json, re, sys
import openpyxl

xlsx, out = sys.argv[1:3]
date = sys.argv[3] if len(sys.argv) > 3 else datetime.date.today().strftime("%d/%m/%Y")
clean = lambda s: re.sub(r'\s+', ' ', str(s)).strip() if s is not None else ""

txt = open(out, encoding='utf-8').read()
data = json.loads(txt[txt.index('{'):txt.rindex('}') + 1])
roles = {r["name"]: r for r in data["roles"]}
wb = openpyxl.load_workbook(xlsx, data_only=True)

def rows(sheet, header):
    """(profile, value) pairs; the columns are found from the header row ('ECSF profile' | ... | header)."""
    it = wb[sheet].iter_rows(values_only=True)
    for r in it:
        cells = [clean(v).lower() for v in r]
        if "ecsf profile" in cells and header.lower() in cells:
            pcol, vcol = cells.index("ecsf profile"), cells.index(header.lower())
            break
    else:
        raise SystemExit(f"{sheet}: header row with 'ECSF profile' and {header!r} not found")
    for r in it:
        name, val = clean(r[pcol]), clean(r[vcol])
        if name:
            assert name in roles, f"{sheet}: unknown profile {name!r}"
            yield name, val

def one_per_profile(sheet, field):
    seen = set()
    for name, new in rows(sheet, sheet):
        assert new, f"{sheet}: empty value for {name}"
        roles[name][field] = new
        seen.add(name)
    assert seen == set(roles), f"{sheet}: missing {set(roles) - seen}"

one_per_profile("Summary Statement", "summary")
one_per_profile("Mission", "mission")

alts = {n: [] for n in roles}
for name, title in rows("Alternate Titles", "Alternate Titles"):
    if title and title not in alts[name]:
        alts[name].append(title)
for n, t in alts.items():
    assert t, f"Alternate Titles: no titles for {n}"
    roles[n]["alternativeTitles"] = t
    roles[n].pop("alternativeTitlesNote", None)

data["meta"]["profileSource"] = xlsx.split('/')[-1]
data["meta"]["date"] = date
with open(out, 'w', encoding='utf-8') as f:
    f.write("window.ECSF_DATA = " + json.dumps(data, indent=2, ensure_ascii=False) + ";\n")
print(len(roles), "profiles updated |", sum(len(v) for v in alts.values()), "alternative titles")
