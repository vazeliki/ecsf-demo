"""Build assets/data.js (profiles, tasks, skill areas) from the ECSF 2.0 Tasks and Skill Areas workbooks.

Usage:
  python3 tools/build_data.py ECSF2_Tasks_Dec2026.xlsx ECSF2_SkillAreas_Dec2026.xlsx assets/data.js DD/MM/YYYY

Reads:
  Tasks workbook, sheet 'Tasks and SAs'   Role Profile | TASKS | SKILL AREAS (one row per task, in order)
  Skill Areas workbook, sheet 'Skill Areas'
      'Sxx Name' | Short description | one column per profile (L1-L4 or N/A) | Level 1..4 descriptions

Profile details that are not in the workbooks (summary, mission, alternative titles, icon, colour)
are kept from the existing assets/data.js.
"""
import json, re, sys
import openpyxl

tasks_x, skills_x, out, date = sys.argv[1:5]
clean = lambda s: re.sub(r'[ \t]+', ' ', str(s)).strip() if s is not None else ""

# existing profile details to keep
old_txt = open(out, encoding='utf-8').read()
old = json.loads(old_txt[old_txt.index('{'):old_txt.rindex('}') + 1])
keep = {r["name"]: r for r in old["roles"]}
order = [r["name"] for r in old["roles"]]
SHORT = {"CISO": "Chief Information Security Officer (CISO)"}      # short headers in the Skill Areas sheet

# ---- skill areas
ws = openpyxl.load_workbook(skills_x, data_only=True)['Skill Areas']
hdr = [c.value for c in ws[1]]
prof_cols = {SHORT.get(h, h): i for i, h in enumerate(hdr) if h and SHORT.get(h, h) in keep}
lvl_cols = {f"L{m.group(1)}": (i, clean(m.group(2))) for i, h in enumerate(hdr)
            if h and (m := re.match(r'Level (\d)\s*[—–-]\s*(.+)', str(h)))}
assert len(prof_cols) == 12, prof_cols
assert sorted(lvl_cols) == ["L1", "L2", "L3", "L4"], lvl_cols
skills, targets = [], {n: {} for n in keep}
for r in ws.iter_rows(min_row=2, values_only=True):
    if not r[0]:
        continue
    m = re.match(r'(S\d\d)\s+(.+)', str(r[0]).strip())
    sid, sname = m.group(1), clean(m.group(2))
    skills.append({"id": sid, "name": sname, "description": clean(r[1]),
                   "levels": {L: {"name": nm, "description": clean(r[i]) or "N/A"} for L, (i, nm) in sorted(lvl_cols.items())}})
    for n, i in prof_cols.items():
        v = clean(r[i])
        if re.fullmatch(r'L[1-4]', v):
            targets[n][sid] = v
        elif v not in ("N/A", "", "–", "-"):
            print("WARN skill level", sid, n, v)
by_name = {s["name"]: s for s in skills}

# ---- tasks
ws = openpyxl.load_workbook(tasks_x, data_only=True)['Tasks and SAs']
tasks = {n: [] for n in keep}
for r in ws.iter_rows(min_row=2, values_only=True):
    prof, text, sa = clean(r[2]), clean(r[3]), clean(r[4])
    if not text:
        continue
    assert prof in tasks, f"unknown profile: {prof}"
    assert sa in by_name, f"unknown skill area: {sa}"
    tasks[prof].append({"id": f"{len(tasks[prof]) + 1:02d}", "text": text, "skill": by_name[sa]["id"]})

# ---- assemble roles (same order and extra details as before)
roles = []
for n in order:
    k = keep[n]
    sk = [{"id": s["id"], "name": s["name"], "level": targets[n][s["id"]]} for s in skills if s["id"] in targets[n]]
    missing = sorted({t["skill"] for t in tasks[n]} - set(targets[n]))
    if missing:
        print("WARN", n, "has tasks mapped to skill areas without a target level:", missing)
    roles.append({"name": n, "tasks": tasks[n], "skills": sk, "icon": k["icon"], "color": k["color"],
                  "summary": k["summary"], "mission": k["mission"], "alternativeTitles": k["alternativeTitles"]})

data = {"meta": {"title": "ECSF 2.0 Demo", "date": date,
                 "source": f"{tasks_x.split('/')[-1]}, {skills_x.split('/')[-1]}",
                 "roleCount": len(roles), "skillAreaCount": len(skills)},
        "roles": roles, "skills": skills, "transversal": old.get("transversal", ["S22"])}
with open(out, 'w', encoding='utf-8') as f:
    f.write("window.ECSF_DATA = " + json.dumps(data, indent=2, ensure_ascii=False) + ";\n")
print(len(roles), "profiles |", sum(len(t) for t in tasks.values()), "tasks |", len(skills), "skill areas")
