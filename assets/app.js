if (!window.ECSF_DATA) {
  // data.js did not load: say so on the page instead of leaving it blank
  document.addEventListener("DOMContentLoaded", () => {
    const m = document.querySelector("main") || document.body;
    m.insertAdjacentHTML("afterbegin",
      '<div style="background:#fdecec;border:1px solid #f3b4b4;color:#7a1c1c;padding:16px 20px;border-radius:12px;margin:20px 0;font-size:15px">' +
      '<strong>Could not load assets/data.js.</strong> Make sure the <code>assets</code> folder (with data.js, ka-data.js, app.js, styles.css and the icons) sits next to index.html.</div>');
  });
  throw new Error("ECSF: assets/data.js not loaded");
}
const DATA = window.ECSF_DATA;
const ROLES = DATA.roles;
const SKILLS = DATA.skills;
const TRANSVERSAL = DATA.transversal || [];
const KA = window.ECSF_KA || { levels: [], guide: { levels: [], dimensions: [] }, areas: [], baseline: [], profiles: {} };
const isTransversal = (id) => TRANSVERSAL.includes(id);
function transTag() { return `<span class="trans-tag" title="Transversal skill area: profile levels are set directly, not derived from tasks">transversal</span>`; }
function highlight(text, q) {
  const safe = esc(text);
  if (!q) return safe;
  const re = new RegExp("(" + q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + ")", "ig");
  return safe.replace(re, "<mark>$1</mark>");
}

function saChip(id) {
  const s = SKILLS.find((x) => x.id === id);
  return `<a class="sa-chip" href="#/skill/${id.toLowerCase()}" title="${esc(s ? s.name : id)}">${esc(id)}</a>`;
}

// ---------- helpers ----------
function slugify(str) {
  return str
    .toLowerCase()
    .replace(/[()&,]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}
function esc(str) {
  const d = document.createElement("div");
  d.textContent = str == null ? "" : String(str);
  return d.innerHTML;
}
function roleSlug(role) { return slugify(role.name); }
function findRole(slug) { return ROLES.find((r) => roleSlug(r) === slug); }
function findSkill(id) { return SKILLS.find((s) => s.id.toLowerCase() === id.toLowerCase()); }
function findKA(id) { return KA.areas.find((a) => a.id.toLowerCase() === String(id).toLowerCase()); }
function levelClass(lvl) { return "l" + String(lvl).replace(/\D/g, ""); }

const ROLE_CODE = {
  "Chief Information Security Officer (CISO)": "CISO",
  "Cybersecurity Auditor": "AUD",
  "Penetration Tester": "PEN",
  "Cyber Incident Responder": "IR",
  "Cybersecurity Architect": "ARC",
  "Cyber Legal, Policy & Compliance Officer": "LEG",
  "Digital Forensics Investigator": "DFI",
  "Cyber Threat Intelligence Specialist": "CTI",
  "Cybersecurity Researcher": "RES",
  "Cybersecurity Implementer": "IMP",
  "Cybersecurity Educator": "EDU",
  "Cybersecurity Risk Manager": "RM",
};

// ---------- knowledge-area helpers ----------
const KA_LEVELS = KA.levels.length ? KA.levels : ["Basic", "Applied", "Advanced"];
const kaLevelNum = (lvl) => KA_LEVELS.indexOf(lvl) + 1;          // Basic 1, Applied 2, Advanced 3
const kaRank = (lvl) => KA_LEVELS.indexOf(lvl);               // 0 Basic, 1 Applied, 2 Advanced
const kaNum = (id) => parseInt(String(id).replace(/\D/g, ""), 10);
const KA_SORTED = KA.areas.slice().sort((x, y) => kaNum(x.id) - kaNum(y.id));
// Notes shown on a knowledge area's page and under a profile's knowledge areas (from the KA workbook)
const KA_NOTES = KA.kaNotes || {};
const KA_PROFILE_NOTES = KA.profileNotes || {};
function roleKAs(role) { return KA.profiles[role.name] || []; }
function baselineOf(id) { const b = KA.baseline.find((x) => x.id === id); return b ? b.level : null; }
// knowledge levels use the same L1-L3 badges and colours as skill-area levels
function kaLevelTag(lvl) {
  const n = kaLevelNum(lvl);
  return `<span class="level l${n}" title="Level ${n}: ${esc(lvl)}">L${n}</span>`;
}
function baselineTag(lvl) {
  return `<span class="trans-tag" title="Transversal knowledge area: every profile needs it at least at level ${kaLevelNum(lvl)} (${esc(lvl)})">transversal</span>`;
}
function wireInternalLinks(root) {
  root.querySelectorAll("a[href^='#/']").forEach((a) => {
    a.addEventListener("click", (e) => {
      e.preventDefault();
      go(a.getAttribute("href").replace(/^#\//, ""));
    });
  });
}

// ---------- static bits ----------
// Knowledge level descriptions shown in Key Features (fixed here, not taken from the workbook)
const KA_LEVEL_TEXT = [
  { name: "Basic", headline: "Knows and understands",
    text: "The learner knows the area's main concepts, terms and principles and understands them well enough to explain them in their own words, recognise them in everyday situations and relate them to their own work. They know where to find more information and when deeper expertise is needed." },
  { name: "Applied", headline: "Knows how to apply",
    text: "The learner has detailed knowledge of the area's methods, standards, tools and procedures and of how they are used in realistic, familiar situations. They know how results are interpreted, what the expected patterns are and when something deviates from them, and how the usual approach is adapted to the context." },
  { name: "Advanced", headline: "Knows how to choose, adapt and improve",
    text: "The learner has in-depth, critical and broad knowledge of the area: alternative approaches and their strengths and limitations, the underlying rationale, how the area connects to related areas and to organisational goals, and how it is evolving. The knowledge extends across multiple contexts and is sufficient to evaluate existing approaches, design new ones and advise others in complex, unfamiliar or changing situations." },
];
(function fillKnowledgeFeature() {
  const box = document.getElementById("feature-ka-levels");
  if (box) box.innerHTML = KA_LEVEL_TEXT.map((l) => `
    <div class="feature-level">${kaLevelTag(l.name)}<p><strong>${esc(l.name)}: ${esc(l.headline)}.</strong> ${esc(l.text)}</p></div>`).join("");
})();
document.getElementById("footer-meta").textContent =
  (DATA.meta.title ? DATA.meta.title + " · " : "") + (DATA.meta.date ? "Updated " + DATA.meta.date : "");

// ---------- render: role grid ----------
function renderRoleGrid(filter) {
  const grid = document.getElementById("role-grid");
  const q = (filter || "").trim().toLowerCase();
  const items = ROLES.map((r) => ({
    r,
    nameHit: !q || [r.name].concat(r.alternativeTitles || []).join(" | ").toLowerCase().includes(q),
    tasks: q ? r.tasks.filter((t) => t.text.toLowerCase().includes(q)) : [],
  })).filter((x) => x.nameHit || x.tasks.length);

  const note = document.getElementById("role-search-note");
  note.textContent = q
    ? `${items.length} of ${ROLES.length} profiles match “${filter.trim()}” in their name, alternative titles or tasks.`
    : "";

  if (items.length === 0) {
    grid.innerHTML = `<div class="empty">No ECSF profiles or tasks match “${esc(filter)}”.</div>`;
    return;
  }

  grid.innerHTML = items
    .map(({ r, tasks }) => `
      <div class="role-card role-card-ecsf" data-slug="${roleSlug(r)}">
        <div class="role-card-icon">
          <img src="assets/icons/${r.icon}.svg" alt="" width="64" height="64" />
        </div>
        <h3 style="color:${r.color};">${esc(r.name)}</h3>
        <p class="role-card-summary">
          ${esc(r.summary || "")}
        </p>
        ${tasks.length ? `<div class="task-hits"><strong>${tasks.length} matching task${tasks.length > 1 ? "s" : ""}</strong>
          ${tasks.slice(0, 2).map((t) => `<p>${highlight(t.text, q)}</p>`).join("")}
          ${tasks.length > 2 ? `<p class="more">+${tasks.length - 2} more</p>` : ""}</div>` : ""}
      </div>`)
    .join("");

  grid.querySelectorAll(".role-card").forEach((card) => {
    card.addEventListener("click", () => go("role/" + card.dataset.slug));
  });
}

// ---------- render: skill grid ----------
function renderSkillGrid(filter) {
  const grid = document.getElementById("skill-grid");
  const q = (filter || "").trim().toLowerCase();
  const items = SKILLS.filter((s) => !q || [s.name, s.description]
    .concat(LEVEL_ORDER.map((l) => (s.levels[l] ? s.levels[l].description : "")))
    .join(" ").toLowerCase().includes(q));

  if (items.length === 0) {
    grid.innerHTML = `<div class="empty">No skill areas match “${esc(filter)}”.</div>`;
    return;
  }

  grid.innerHTML = items
    .map((s) => `
      <div class="skill-card" data-id="${s.id.toLowerCase()}">
        <div class="skill-id">${s.id}${isTransversal(s.id) ? " " + transTag() : ""}</div>
        <h3>${esc(s.name)}</h3>
        <p class="muted" style="font-size:15.5px;line-height:1.6;margin:0 0 12px;">${esc(s.description || "")}</p>
        <div class="mini-levels">
          <span class="level l1">L1</span>
          <span class="level l2">L2</span>
          <span class="level l3">L3</span>
          <span class="level l4">L4</span>
        </div>
      </div>`)
    .join("");

  grid.querySelectorAll(".skill-card").forEach((card) => {
    card.addEventListener("click", () => go("skill/" + card.dataset.id));
  });
}

// ---------- render: role detail ----------
function renderRoleDetail(slug) {
  const role = findRole(slug);
  if (!role) return go("roles");

  document.getElementById("role-detail-title").textContent = role.name;
  document.getElementById("role-detail-title").style.color = role.color || "";
  document.getElementById("role-detail-more").open = false;
  document.getElementById("role-detail-statement").textContent = role.summary || "";
  document.getElementById("role-detail-summary").textContent = role.mission || "";
  const alts = role.alternativeTitles || [];
  document.getElementById("role-detail-alt-wrap").style.display = alts.length ? "" : "none";
  document.getElementById("role-detail-alt").innerHTML = alts.map((t) => `<span class="alt-title">${esc(t)}</span>`).join("");
  const iconEl = document.getElementById("role-detail-icon");
  if (role.icon) {
    iconEl.src = "assets/icons/" + role.icon + ".svg";
    iconEl.style.display = "block";
  } else {
    iconEl.style.display = "none";
  }

  document.getElementById("role-detail-tasks").innerHTML = role.tasks
    .map((t) => `
      <li class="task">
        <span class="task-num">${esc(t.id)}</span>
        <span>${esc(t.text)}</span>
      </li>`)
    .join("");

  document.getElementById("role-detail-skills").innerHTML = role.skills
    .map((s) => `
      <div class="skill-map-row">
        <a href="#/skill/${s.id.toLowerCase()}">${esc(s.name)}</a>
        <span class="level ${levelClass(s.level)}">${esc(s.level)}</span>
      </div>`)
    .join("");

  wireInternalLinks(document.getElementById("role-detail-skills"));
  renderRoleKAs(role);
}

// ---------- render: role knowledge areas ----------
function renderRoleKAs(role) {
  const panel = document.getElementById("role-detail-ka-panel");
  if (!panel) return;
  // highest target level first (Advanced, Applied, Basic); each group in KA order
  const mapped = roleKAs(role).slice().sort((x, y) => kaRank(y.level) - kaRank(x.level) || kaNum(x.id) - kaNum(y.id));
  panel.style.display = mapped.length ? "" : "none";
  const slug = roleSlug(role);
  const el = document.getElementById("role-detail-kas");
  el.innerHTML = mapped
    .map((m) => {
      const a = findKA(m.id);
      return `
      <div class="skill-map-row">
        <a href="#/ka/${m.id.toLowerCase()}/from/${slug}">${esc(a ? a.name : m.id)}</a>
        ${kaLevelTag(m.level)}
      </div>`;
    })
    .join("");
  wireInternalLinks(el);
  const note = document.getElementById("role-detail-ka-note");
  if (note) {
    note.style.display = KA_PROFILE_NOTES[role.name] ? "" : "none";
    note.textContent = KA_PROFILE_NOTES[role.name] || "";
  }
}

// ---------- render: knowledge area list ----------
function renderKAList(filter) {
  const grid = document.getElementById("ka-list");
  if (!grid) return;
  const q = (filter || "").trim().toLowerCase();
  const levelText = (a) => KA_LEVELS.map((L) => a.levels[L] ? a.levels[L].description + " " + a.levels[L].items.join(" ") : "").join(" ");
  const items = KA_SORTED.filter((a) => !q || [a.id, a.name, a.definition, levelText(a)].join(" ").toLowerCase().includes(q));

  if (items.length === 0) {
    grid.innerHTML = `<div class="empty">No knowledge areas match “${esc(filter)}”.</div>`;
    return;
  }

  grid.innerHTML = items
    .map((a) => {
      const b = baselineOf(a.id);
      return `
      <div class="skill-card ka-card" data-id="${a.id.toLowerCase()}">
        <div class="skill-id">${esc(a.id)}${b ? " " + baselineTag(b) : ""}</div>
        <h3>${esc(a.name)}</h3>
        <p class="muted" style="font-size:15.5px;line-height:1.6;margin:0 0 12px;">${esc(a.definition)}</p>
        <div class="mini-levels">${KA_LEVELS.map((L) => kaLevelTag(L)).join("")}</div>
      </div>`;
    })
    .join("");

  grid.querySelectorAll(".ka-card").forEach((card) => {
    card.addEventListener("click", () => go("ka/" + card.dataset.id));
  });
}

// ---------- render: knowledge area detail ----------
function renderKADetail(id, fromSlug) {
  const a = findKA(id);
  if (!a || !document.getElementById("view-ka-detail")) return go("kas");

  const back = document.getElementById("ka-back");
  const fromRole = fromSlug && findRole(fromSlug);
  if (fromRole) {
    back.innerHTML = `&larr; Back to ${esc(fromRole.name)}`;
    back.onclick = () => go("role/" + fromSlug);
  } else {
    back.innerHTML = "&larr; Back to knowledge areas";
    back.onclick = () => go("kas");
  }

  const b = baselineOf(a.id);
  document.getElementById("ka-detail-eyebrow").innerHTML = esc(`${a.id} · Knowledge area`) + (b ? " " + baselineTag(b) : "");
  document.getElementById("ka-detail-title").textContent = a.name;
  document.getElementById("ka-detail-desc").textContent = a.definition;
  const note = document.getElementById("ka-detail-baseline");
  note.style.display = b ? "" : "none";
  note.innerHTML = b ? `<strong>Transversal knowledge area.</strong> Every ECSF profile needs it at least at level ${kaLevelNum(b)} (${esc(b)}).` : "";

  const extra = document.getElementById("ka-detail-note");
  if (extra) { extra.style.display = KA_NOTES[a.id] ? "" : "none"; extra.textContent = KA_NOTES[a.id] || ""; }

  document.getElementById("ka-detail-levels").innerHTML = KA_LEVELS
    .map((L) => {
      const lv = a.levels[L];
      if (!lv) return "";
      return `
        <div class="level-row ka-level-row">
          ${kaLevelTag(L)}
          <div>
            <h3>${esc(L)}</h3>
            <p>${esc(lv.description)}</p>
            ${lv.items.length ? `<h4 class="ki-head">Indicative knowledge items</h4><ul class="ki-bullets">${lv.items.map((i) => `<li>${esc(i)}</li>`).join("")}</ul>` : ""}
          </div>
        </div>`;
    })
    .join("");

  const users = ROLES
    .map((r) => ({ role: r, ref: roleKAs(r).find((m) => m.id === a.id) }))
    .filter((x) => x.ref)
    .sort((x, y) => kaRank(y.ref.level) - kaRank(x.ref.level));
  const rolesEl = document.getElementById("ka-detail-roles");
  rolesEl.innerHTML = users.length
    ? users.map((x) => `<a class="tag" href="#/role/${roleSlug(x.role)}">${esc(x.role.name)} · L${kaLevelNum(x.ref.level)}</a>`).join("")
    : `<p class="muted">${KA_NOTES[a.id] ? "Not mapped to the generic ECSF profiles (see the note above)." : "No ECSF profiles require this knowledge area."}</p>`;
  wireInternalLinks(rolesEl);
}

// ---------- render: skill detail ----------
const LEVEL_ORDER = ["L1", "L2", "L3", "L4"];

function renderSkillDetail(id) {
  const skill = findSkill(id);
  if (!skill) return go("skills");

  document.getElementById("skill-detail-title").textContent = skill.name;
  document.getElementById("skill-detail-desc").textContent = skill.description || "";
  document.getElementById("skill-detail-eyebrow").innerHTML = esc(skill.id + " · Skill area") + (isTransversal(skill.id) ? " " + transTag() : "");
  const transNote = document.getElementById("skill-detail-trans");
  transNote.style.display = isTransversal(skill.id) ? "" : "none";
  const TRANS_BASIS = { S22: "how each profile uses AI in its work" };
  transNote.innerHTML = `<strong>Transversal skill area.</strong> Profile levels are set directly${TRANS_BASIS[skill.id] ? ", based on " + TRANS_BASIS[skill.id] : " for every profile"}. They are not derived from tasks.`;

  document.getElementById("skill-detail-levels").innerHTML = LEVEL_ORDER
    .map((lvl) => {
      const info = skill.levels[lvl];
      if (!info) return "";
      return `
        <div class="level-row">
          <span class="level ${levelClass(lvl)}">${lvl}</span>
          <div>
            <h3>${esc(info.name)}</h3>
            <p>${esc(info.description)}</p>
          </div>
        </div>`;
    })
    .join("");

  const rolesWithSkill = ROLES
    .map((r) => ({ role: r, ref: r.skills.find((s) => s.id === skill.id) }))
    .filter((x) => x.ref);

  const rolesEl = document.getElementById("skill-detail-roles");
  if (rolesWithSkill.length === 0) {
    rolesEl.innerHTML = `<p class="muted">No ECSF profiles reference this skill area yet.</p>`;
  } else {
    rolesEl.innerHTML = rolesWithSkill
      .map(
        (x) =>
          `<a class="tag" href="#/role/${roleSlug(x.role)}">${esc(x.role.name)} · ${esc(x.ref.level)}</a>`
      )
      .join("");
    wireInternalLinks(rolesEl);
  }
}

// ---------- render: skills matrix ----------
function renderMatrix() {
  const wrap = document.getElementById("matrix-wrap");

  let html = '<table class="matrix-table"><thead><tr><th class="matrix-corner"></th>';
  ROLES.forEach((r) => {
    html += `<th><a href="#/role/${roleSlug(r)}" title="${esc(r.name)}">${esc(ROLE_CODE[r.name] || r.name.slice(0, 3).toUpperCase())}</a></th>`;
  });
  html += "</tr></thead><tbody>";

  SKILLS.forEach((s) => {
    const tr = isTransversal(s.id);
    html += `<tr class="${tr ? "row-trans" : ""}"><td class="matrix-rowlabel"><a href="#/skill/${s.id.toLowerCase()}" title="${esc(s.name)}"><span class="matrix-sid">${s.id}</span>${esc(s.name)}</a>${tr ? " " + transTag() : ""}</td>`;
    ROLES.forEach((r) => {
      const ref = r.skills.find((x) => x.id === s.id);
      if (ref) {
        html += `<td class="matrix-cell ${levelClass(ref.level)}" title="${esc(r.name)} — ${esc(s.name)}: ${esc(ref.level)}">${esc(ref.level.replace("L", ""))}</td>`;
      } else {
        html += '<td class="matrix-cell matrix-empty"></td>';
      }
    });
    html += "</tr>";
  });
  html += "</tbody></table>";
  wrap.innerHTML = html;
  wireInternalLinks(wrap);
}

// ---------- render: profiles x knowledge areas matrix ----------
function renderKAMatrix() {
  const wrap = document.getElementById("kamatrix-wrap");
  if (!wrap) return;
  let html = '<table class="matrix-table"><thead><tr><th class="matrix-corner"></th>';
  ROLES.forEach((r) => {
    html += `<th><a href="#/role/${roleSlug(r)}" title="${esc(r.name)}">${esc(ROLE_CODE[r.name] || r.name.slice(0, 3).toUpperCase())}</a></th>`;
  });
  html += "</tr></thead><tbody>";
  KA_SORTED.forEach((a) => {
    const b = baselineOf(a.id);
    html += `<tr class="${b ? "row-trans" : ""}"><td class="matrix-rowlabel"><a href="#/ka/${a.id.toLowerCase()}" title="${esc(a.name)}"><span class="matrix-sid">${esc(a.id)}</span>${esc(a.name)}</a>${b ? " " + baselineTag(b) : ""}</td>`;
    ROLES.forEach((r) => {
      const ref = roleKAs(r).find((m) => m.id === a.id);
      html += ref
        ? `<td class="matrix-cell l${kaLevelNum(ref.level)}" title="${esc(r.name)} — ${esc(a.name)}: L${kaLevelNum(ref.level)} ${esc(ref.level)}">${kaLevelNum(ref.level)}</td>`
        : '<td class="matrix-cell matrix-empty"></td>';
    });
    html += "</tr>";
  });
  html += "</tbody></table>";
  wrap.innerHTML = html;
  wireInternalLinks(wrap);
}

// ---------- view switching ----------
const VIEW_IDS = {
  home: "view-home",
  roles: "view-roles",
  "role-detail": "view-role-detail",
  skills: "view-skills",
  "skill-detail": "view-skill-detail",
  kas: "view-kas",
  "ka-detail": "view-ka-detail",
  matrix: "view-matrix",
  kamatrix: "view-kamatrix",
  features: "view-features",
};

function showView(key, navOverride) {
  Object.values(VIEW_IDS).forEach((id) => { const v = document.getElementById(id); if (v) v.classList.remove("active"); });
  const view = document.getElementById(VIEW_IDS[key]) || document.getElementById("view-home");
  view.classList.add("active");

  const navKey = navOverride || (key === "role-detail" ? "roles" : key === "skill-detail" ? "skills" : key === "ka-detail" ? "kas" : key);
  document.querySelectorAll(".nav-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.view === navKey);
  });
}

function go(path) {
  location.hash = "/" + path;
}

function router() {
  const hash = location.hash.replace(/^#\/?/, "");
  const parts = hash.split("/").filter(Boolean);

  if (parts.length === 0) {
    showView("home");
    return;
  }
  if (parts[0] === "roles") {
    renderRoleGrid(document.getElementById("role-search").value);
    showView("roles");
    return;
  }
  if (parts[0] === "role" && parts[1]) {
    renderRoleDetail(parts[1]);
    showView("role-detail");
    return;
  }
  if (parts[0] === "skills") {
    renderSkillGrid(document.getElementById("skill-search").value);
    showView("skills");
    return;
  }
  if (parts[0] === "skill" && parts[1]) {
    renderSkillDetail(parts[1]);
    showView("skill-detail");
    return;
  }
  if (parts[0] === "kas") {
    const kaSearch = document.getElementById("ka-search");
    renderKAList(kaSearch ? kaSearch.value : "");
    showView("kas");
    return;
  }
  if (parts[0] === "ka" && parts[1]) {
    const from = parts[2] === "from" ? parts[3] : null;
    renderKADetail(parts[1], from);
    showView("ka-detail", from && findRole(from) ? "roles" : null);
    return;
  }
  if (parts[0] === "kamatrix") {
    renderKAMatrix();
    showView("kamatrix");
    return;
  }
  if (parts[0] === "matrix") {
    renderMatrix();
    showView("matrix");
    return;
  }
  if (parts[0] === "features") {
    showView("features");
    return;
  }
  showView("home");
}

// ---------- wire up static controls ----------
document.querySelectorAll(".nav-btn").forEach((btn) => {
  btn.addEventListener("click", () => go(btn.dataset.view === "home" ? "" : btn.dataset.view));
});
document.querySelectorAll("[data-nav]").forEach((btn) => {
  if (btn.id === "ka-back") return; // handled per render
  btn.addEventListener("click", () => go(btn.dataset.nav));
});
document.getElementById("role-search").addEventListener("input", (e) => renderRoleGrid(e.target.value));
document.getElementById("skill-search").addEventListener("input", (e) => renderSkillGrid(e.target.value));
const kaSearchEl = document.getElementById("ka-search");
if (kaSearchEl) kaSearchEl.addEventListener("input", (e) => renderKAList(e.target.value));

window.addEventListener("hashchange", () => {
  window.scrollTo(0, 0);
  router();
});
window.addEventListener("DOMContentLoaded", () => {
  renderRoleGrid("");
  renderSkillGrid("");
  renderKAList("");
  router();
});
