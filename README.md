# ECSF 2.0

A demo website for the ECSF 2.0: ECSF profiles, skill areas and knowledge areas.
Each skill area evolves across four proficiency levels; each knowledge area has a
short definition and indicative knowledge items. Profiles, tasks, skill areas and
knowledge areas are cross-linked in both directions.

## File structure

```
.
├── index.html          # page shell, nav, all view containers
├── assets/
│   ├── styles.css      # styling (+ knowledge-area styles at the end)
│   ├── data.js         # profiles, tasks and skill areas, generated from the workbooks
│   ├── ka-data.js      # knowledge-area data, generated from the KA workbook
│   └── app.js          # rendering + hash routing
├── tools/
│   ├── build\_data.py   # regenerates assets/data.js from the Tasks and Skill Areas workbooks
│   └── build\_ka.py     # regenerates assets/ka-data.js from the Knowledge Areas workbook
└── README.md
```

## Pages

* **Home** (`#/`)
* **ECSF Profiles** (`#/roles`) — searchable grid of all 12 profiles
* **Profile overview** (`#/role/<slug>`) — tasks, skill areas (with target level) and
knowledge areas (listed under the skill areas), each with the profile's target level: Basic, Applied or Advanced
* **Skill Areas** (`#/skills`) and **Skill area progression** (`#/skill/<id>`)
* **Knowledge Areas** (`#/kas`) — searchable grid of all knowledge areas, in KA order
* **Knowledge area** (`#/ka/<id>`) — definition, the three levels with their indicative knowledge items,
and the profiles that need it with their target level.
Opened from a profile (`#/ka/<id>/from/<role-slug>`), the back link returns to that profile.
* **Skill Areas Matrix** (`#/matrix`)
* **Key Features** (`#/features`)

## 





