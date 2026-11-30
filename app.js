/* 大埔主恩浸信會 — 主日頌讚統計 */
"use strict";

const $ = (sel, el) => (el || document).querySelector(sel);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
}[c]));

const ICONS = {
  music: '<svg width="18" height="18" viewBox="0 0 24 24"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>',
  folder: '<svg width="18" height="18" viewBox="0 0 24 24"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>',
  file: '<svg width="18" height="18" viewBox="0 0 24 24"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>',
  note: '<svg width="20" height="20" viewBox="0 0 24 24"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>',
  calendar: '<svg width="20" height="20" viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>',
};

const TABS = [
  { id: "stats", label: "頌讚統計", icon: "music" },
  { id: "drive", label: "歌譜庫", icon: "folder" },
];

let DATA = null;
let state = { tab: "stats", preset: "all", from: null, to: null, q: "", dq: "" };

/* ---------- tabs ---------- */
function renderTabs() {
  $("#tabbar").innerHTML = TABS.map((t) =>
    `<button data-tab="${t.id}" class="${state.tab === t.id ? "active" : ""} title-3">${ICONS[t.icon]}${t.label}</button>`
  ).join("");
  $("#tabbar").querySelectorAll("button").forEach((b) =>
    b.addEventListener("click", () => {
      state.tab = b.dataset.tab;
      renderTabs();
      render();
    })
  );
}

/* ---------- period ---------- */
function allDates() { return DATA.sundays.map((s) => s.date); }

function periodRange() {
  const ds = allDates();
  if (state.preset === "all") return [ds[0], ds[ds.length - 1]];
  const n = parseInt(state.preset, 10);
  return [ds[Math.max(0, ds.length - n)], ds[ds.length - 1]];
}

function filteredSundays() {
  let [from, to] = state.from && state.to ? [state.from, state.to] : periodRange();
  if (from > to) [from, to] = [to, from];
  return DATA.sundays.filter((s) => s.date >= from && s.date <= to);
}

/* ---------- stats view ---------- */
function computeStats(sundays) {
  const counts = new Map();
  for (const s of sundays) {
    for (const song of s.songs) {
      if (!counts.has(song.key)) counts.set(song.key, { dates: [] });
      counts.get(song.key).dates.push(s.date);
    }
  }
  const rows = [...counts.entries()].map(([key, v]) => ({
    key,
    count: v.dates.length,
    dates: v.dates,
    info: DATA.song_info[key] || { display: key, variants: [], pdfs: [], match: "none" },
  }));
  rows.sort((a, b) => b.count - a.count || a.info.display.localeCompare(b.info.display, "zh-Hant"));
  return rows;
}

function bulletinUrl(date) {
  const s = DATA.sundays.find((x) => x.date === date);
  return s ? s.bulletin : "#";
}

function renderStats() {
  const el = $("#view-stats");
  const sundays = filteredSundays();
  const rows = computeStats(sundays);
  const totalSung = rows.reduce((a, r) => a + r.count, 0);
  const [from, to] = state.from && state.to ? [state.from, state.to] : periodRange();

  const chips = [
    ["all", "全部"],
    ["4", "最近4個主日"],
    ["8", "最近8個主日"],
    ["12", "最近12個主日"],
  ].map(([v, label]) =>
    `<button class="chip caption-4 ${state.preset === v && !(state.from && state.to) ? "active" : ""}" data-preset="${v}">${label}</button>`
  ).join("");

  el.innerHTML = `
    <div class="hero-lite">
      <h2 class="heading-6">頌讚歌曲統計</h2>
      <p class="body-6">統計每個主日崇拜「頌讚」環節的歌曲，按你選擇的期間計算次數，並連結歌譜 PDF。</p>
      <div class="stat-strip">
        <div class="stat-chip">${ICONS.calendar}<b>${sundays.length}</b><span class="caption-4">個主日</span></div>
        <div class="stat-chip">${ICONS.note}<b>${totalSung}</b><span class="caption-4">首次獻唱</span></div>
        <div class="stat-chip">${ICONS.music}<b>${rows.length}</b><span class="caption-4">首不同歌曲</span></div>
      </div>
    </div>

    <div class="card">
      <div class="period-bar" role="group" aria-label="快速期間">${chips}</div>
      <div class="controls">
        <label class="caption-4 muted" for="from">由</label>
        <input type="date" id="from" value="${from}" min="${allDates()[0]}" max="${allDates()[allDates().length - 1]}">
        <label class="caption-4 muted" for="to">至</label>
        <input type="date" id="to" value="${to}" min="${allDates()[0]}" max="${allDates()[allDates().length - 1]}">
        <input type="search" id="q" placeholder="搜尋歌曲…" value="${esc(state.q)}" aria-label="搜尋歌曲">
      </div>
    </div>

    <div id="song-list"></div>
    <div class="gen-at caption-5">資料更新時間：${esc(DATA.generated_at.replace("T", " "))}</div>
  `;

  el.querySelectorAll("[data-preset]").forEach((b) =>
    b.addEventListener("click", () => {
      state.preset = b.dataset.preset;
      state.from = state.to = null;
      renderStats();
    })
  );
  $("#from").addEventListener("change", (e) => { state.from = e.target.value; state.to = $("#to").value; state.preset = "custom"; renderStats(); });
  $("#to").addEventListener("change", (e) => { state.from = $("#from").value; state.to = e.target.value; state.preset = "custom"; renderStats(); });
  $("#q").addEventListener("input", (e) => { state.q = e.target.value; renderSongList(); });

  renderSongList(rows);
}

function renderSongList(rows) {
  rows = rows || computeStats(filteredSundays());
  const q = state.q.trim().toLowerCase();
  const list = rows.filter((r) => {
    if (!q) return true;
    const names = [r.info.display, ...r.info.variants, ...r.info.pdfs.map((p) => p.name)].join(" ").toLowerCase();
    return names.includes(q);
  });
  $("#song-list").innerHTML = list.length ? list.map((r) => {
    const variants = r.info.variants.length ? `<div class="variants">亦寫作：${esc(r.info.variants.join("、"))}</div>` : "";
    const dchips = r.dates.map((d) =>
      `<a class="dchip" href="${esc(bulletinUrl(d))}" target="_blank" rel="noopener" title="打開 ${d} 主日程序表">${d.slice(5).replace("-", "/")}</a>`
    ).join("");
    let pdfHtml;
    if (!r.info.pdfs.length) {
      pdfHtml = `<span class="none">未找到歌譜</span>`;
    } else {
      const tag = r.info.match === "fuzzy" ? `<span class="tag fuzzy-tag">近似：</span>` : `<span class="tag">歌譜：</span>`;
      pdfHtml = tag + r.info.pdfs.map((p) =>
        `<a href="https://drive.google.com/file/d/${esc(p.id)}/view" target="_blank" rel="noopener">${esc(p.name)}</a>`
      ).join("");
    }
    return `
      <div class="song-block">
        <div class="top">
          <div class="title title-3">${esc(r.info.display)}${variants}</div>
          <div class="count-badge">${r.count}<span class="u"> 次</span></div>
        </div>
        <div class="dchips">${dchips}</div>
        <div class="pdf-links body-6">${pdfHtml}</div>
      </div>`;
  }).join("") : `<div class="empty">${ICONS.note}<div class="empty-title">沒有符合的歌曲</div><div class="caption-5">試下改變期間或搜尋字</div></div>`;
}

/* ---------- drive view ---------- */
function renderDrive() {
  const el = $("#view-drive");
  el.innerHTML = `
    <div class="hero-lite">
      <h2 class="heading-6">歌譜庫</h2>
      <p class="body-6">Google Drive「music score」資料夾內全部 ${DATA.drive.length} 個歌譜檔案。</p>
    </div>
    <div class="card">
      <div class="controls">
        <input type="search" id="dq" placeholder="搜尋歌譜…" value="${esc(state.dq)}" aria-label="搜尋歌譜">
      </div>
    </div>
    <div id="drive-list"></div>
    <div class="gen-at caption-5">資料更新時間：${esc(DATA.generated_at.replace("T", " "))}</div>
  `;
  $("#dq").addEventListener("input", (e) => { state.dq = e.target.value; renderDriveList(); });
  renderDriveList();
}

function renderDriveList() {
  const q = state.dq.trim().toLowerCase();
  const files = DATA.drive.filter((d) => !q || d.name.toLowerCase().includes(q));
  $("#drive-list").innerHTML = files.length ? files.map((d) =>
    `<a class="drive-row" href="https://drive.google.com/file/d/${esc(d.id)}/view" target="_blank" rel="noopener">${ICONS.file}<span class="nm body-6">${esc(d.name)}</span></a>`
  ).join("") : `<div class="empty">${ICONS.folder}<div class="empty-title">沒有符合的歌譜</div></div>`;
}

/* ---------- main ---------- */
function render() {
  $("#view-stats").classList.toggle("hidden", state.tab !== "stats");
  $("#view-drive").classList.toggle("hidden", state.tab !== "drive");
  if (state.tab === "stats") renderStats();
  else renderDrive();
}

async function boot() {
  renderTabs();
  try {
    const r = await fetch("data.json", { cache: "no-store" });
    if (!r.ok) throw new Error("HTTP " + r.status);
    DATA = await r.json();
  } catch (e) {
    $("#view-stats").innerHTML = `<div class="empty">${ICONS.note}<div class="empty-title">未能載入資料</div><div class="caption-5">請先執行 refresh.py 產生 static/data.json（${esc(e.message)}）</div></div>`;
    return;
  }
  $("#drive-folder-link").href = DATA.drive_folder;
  render();
}

boot();
