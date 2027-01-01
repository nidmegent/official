import { db, auth } from "./firebase-config.js";
import {
  onAuthStateChanged, signInWithEmailAndPassword, signOut
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";
import {
  collection, getDocs, addDoc, updateDoc, deleteDoc, doc, setDoc, getDoc, where,
  serverTimestamp, Timestamp, query, orderBy
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

const $ = (id) => document.getElementById(id);
const COLLECTIONS = {
  events: "events",
  hostedEvents: "hostedEvents",
  birthdays: "birthdays",
  achievements: "achievements",
  news: "news",
  blogs: "blogs",
  playerResults: "playerResults",
  players: "players"
};
const LABELS = {
  events: "参加・出場イベント一覧",
  hostedEvents: "Nidmegent主催イベント一覧",
  birthdays: "誕生日一覧",
  achievements: "活動実績一覧",
  news: "ニュース記事一覧",
  blogs: "BLOG記事一覧",
  playerResults: "メンバーResult一覧",
  players: "PLAYERS一覧"
};
let activeTab = "hostedEvents";
let records = [];
let activeAchievementCategory = "all";
let activeAchievementYear = "all";
let currentUser = null;
let activeNewsCategory = "all";
let activeResultPlayer = "all";
let newsCategoryOptions = [
  { value: "announcement", label: "ANNOUNCEMENT" },
  { value: "event", label: "EVENTS" },
  { value: "valorant", label: "VALORANT" }
];
const PLAYER_LABELS = { m1yun:"M1yuN", hati:"hati", yuiri:"Minato Yuiri", kanzaki:"Kanzaki Ayaka", nade:"Nade", denden:"Denden", hakuanoru:"HakuaNoru", keto:"keto", hanannnnt:"Hanannnnt", yamakazenagi:"Yamakaze Nagi", muraneko:"muraneko", liesan:"Liesan", rainaq:"Rainaq", ruru:"ru²", yuugetu:"YorunoYuugetu" };

function setMessage(id, message, type = "") {
  const element = $(id);
  element.textContent = message;
  element.className = `message ${type}`;
}

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
}

function dateToInput(value) {
  const date = value?.toDate ? value.toDate() : value instanceof Date ? value : null;
  if (!date) return "";
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 16);
}

function showTab(tab) {
  activeTab = tab;
  document.querySelectorAll(".tab").forEach((button) =>
    button.classList.toggle("active", button.dataset.tab === tab)
  );
  const fieldGroups = {
    events: $("event-fields"),
    hostedEvents: $("hostedEvent-fields"),
    birthdays: $("birthday-fields"),
    achievements: $("achievement-fields"),
    news: $("news-fields"),
    blogs: $("blogs-fields"),
    playerResults: $("playerResults-fields"),
    players: $("players-fields")
  };
  Object.entries(fieldGroups).forEach(([key, group]) => {
    const isActive = key === tab;
    group.hidden = !isActive;
    // 非表示タブの必須項目がフォーム送信を妨げないよう無効化する
    group.querySelectorAll("input, select, textarea, button").forEach((control) => {
      control.disabled = !isActive;
    });
  });
  $("form-eyebrow").textContent = `${tab.toUpperCase()} MANAGEMENT`;
  const formNames = { events: "参加・出場イベント", hostedEvents: "主催イベント", birthdays: "誕生日", achievements: "活動実績", news: "ニュース記事", blogs: "BLOG記事", playerResults: "メンバーResult", players: "PLAYERS" };
  $("form-title").textContent = `${formNames[tab]}を登録`;
  $("records-title").textContent = LABELS[tab];
  $("achievement-category-filters").hidden = tab !== "achievements";
  $("news-record-filters").hidden = tab !== "news";
  $("player-record-filters").hidden = tab !== "playerResults";
  if (tab === "achievements") {
    activeAchievementCategory = "all";
    activeAchievementYear = "all";
    updateAchievementFilters();
  }
  resetForm();
  if (tab === "playerResults") refreshPlayerSelect();
  loadRecords();
}

function resetForm() {
  $("content-form").reset();
  $("record-id").value = "";
  $("record-status").value = "published";
  $("birthday-active").checked = true;
  $("birthday-order").value = "1";
  if ($("news-publish-at")) $("news-publish-at").value = "";
  if ($("news-image-x")) $("news-image-x").value = "center";
  if ($("news-image-y")) $("news-image-y").value = "center";
  if ($("news-text-position")) $("news-text-position").value = "left";
  if ($("news-body-position")) $("news-body-position").value = "left";
  if ($("news-new-category")) $("news-new-category").value = "";
  if ($("news-leads-list")) {
    $("news-leads-list").replaceChildren();
    $("news-sections-list").replaceChildren();
    $("news-images-list").replaceChildren();
    addLeadEditor("");
    addSectionEditor("", "");
    updateNewsPreview();
  }
  $("achievement-order").value = "1";
  if ($("player-order")) $("player-order").value = "1";
  $("cancel-edit").hidden = true;
  $("save-label").textContent = "登録する";
  setMessage("form-message", "");
}

function formatRecord(record) {
  if (activeTab === "events" || activeTab === "hostedEvents") {
    const date = record.date?.toDate ? record.date.toDate() : null;
    return {
      title: record.title || "名称未設定",
      meta: [date ? date.toLocaleString("ja-JP") : "日時未設定", record.division, record.category].filter(Boolean)
    };
  }
  if (activeTab === "birthdays") {
    return {
      title: record.name || "名前未設定",
      meta: [record.birthday, record.division, record.role].filter(Boolean)
    };
  }
  if (activeTab === "news") {
    return { title: record.title || "ARTICLE", meta: [record.date, record.categoryLabel || record.category, record.status === "scheduled" && record.publishAt?.toDate ? `予約公開：${record.publishAt.toDate().toLocaleString("ja-JP")}` : record.status === "scheduled" ? "予約公開" : ""].filter(Boolean) };
  }
  if (activeTab === "blogs") {
    return { title: record.title || "タイトル未設定", meta: [record.date, record.categoryLabel || record.category, record.summary].filter(Boolean) };
  }
  if (activeTab === "players") {
    return { title: record.name || record.id, meta: [record.role, record.category?.toUpperCase(), record.joined ? `加入 ${record.joined}` : "", record.birthday ? `誕生日 ${record.birthday}` : ""].filter(Boolean) };
  }
  if (activeTab === "playerResults") {
    const playerLabels = { m1yun:"M1yuN", hati:"hati", yuiri:"Minato Yuiri", kanzaki:"Kanzaki Ayaka", nade:"Nade", denden:"Denden", hakuanoru:"HakuaNoru", keto:"keto", hanannnnt:"Hanannnnt", yamakazenagi:"Yamakaze Nagi", muraneko:"muraneko", liesan:"Liesan", rainaq:"Rainaq", ruru:"ru²", yuugetu:"YorunoYuugetu" };
    return { title: record.title || "Result未設定", meta: [playerLabels[record.playerId] || record.playerId, record.type, record.rank, `表示順 ${record.displayOrder ?? 0}`].filter(Boolean) };
  }
  return {
    title: record.title || (record.isPlaceholder ? "Coming Soon" : "名称未設定"),
    meta: [`${record.year || "年度未設定"}年`, record.category, `表示順 ${record.displayOrder ?? 0}`].filter(Boolean)
  };
}

function setAchievementCategory(category) {
  activeAchievementCategory = category;
  document.querySelectorAll("[data-category-filter]").forEach((button) => {
    button.classList.toggle("active", button.dataset.categoryFilter === category);
  });
  renderRecords();
}

function updateAchievementFilters() {
  const select = $("achievement-year-filter");
  if (!select) return;
  const years = [...new Set(records.map((record) => Number(record.year)).filter((year) => Number.isInteger(year) && year > 0))]
    .sort((a, b) => b - a);
  select.innerHTML = '<option value="all">すべての年度</option>' +
    years.map((year) => `<option value="${year}">${year}年度</option>`).join("");
  if (activeAchievementYear !== "all" && years.includes(Number(activeAchievementYear))) {
    select.value = String(activeAchievementYear);
  } else {
    activeAchievementYear = "all";
    select.value = "all";
  }
}


function slugifyCategory(label) {
  const slug = label.trim().toLowerCase()
    .replace(/[^a-z0-9\u3040-\u30ff\u4e00-\u9faf]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return slug || `category-${Date.now()}`;
}
function ensureNewsCategory(value, label) {
  if (!newsCategoryOptions.some((item) => item.value === value)) {
    newsCategoryOptions.push({ value, label });
  }
  const select = $("news-category");
  if (select && ![...select.options].some((option) => option.value === value)) {
    select.add(new Option(label, value));
  }
}
function updateNewsCategoryFilters() {
  records.forEach((record) => ensureNewsCategory(record.category || "announcement", record.categoryLabel || record.category || "ANNOUNCEMENT"));
  const editorSelect = $("news-category");
  const current = editorSelect.value;
  editorSelect.innerHTML = newsCategoryOptions.map((item) => `<option value="${escapeHTML(item.value)}">${escapeHTML(item.label)}</option>`).join("");
  if (newsCategoryOptions.some((item) => item.value === current)) editorSelect.value = current;
  const filter = $("news-record-category");
  const selected = activeNewsCategory;
  filter.innerHTML = '<option value="all">すべてのカテゴリー</option>' +
    newsCategoryOptions.map((item) => `<option value="${escapeHTML(item.value)}">${escapeHTML(item.label)}</option>`).join("");
  filter.value = newsCategoryOptions.some((item) => item.value === selected) ? selected : "all";
  activeNewsCategory = filter.value;
}
async function refreshPlayerSelect() {
  const select = $("result-player"); if (!select) return;
  try {
    const snap = await getDocs(query(collection(db, "players"), where("status", "==", "published")));
    const current = select.value;
    const entries = snap.docs.map(d => ({ id:d.id, name:d.data().name || d.id })).sort((a,b)=>a.name.localeCompare(b.name,"ja"));
    const known = new Map(entries.map(x=>[x.id,x.name]));
    Object.entries(PLAYER_LABELS).forEach(([id,name])=>{if(!known.has(id))known.set(id,name);});
    select.innerHTML = '<option value="">メンバーを選択</option>' + [...known].map(([id,name])=>`<option value="${escapeHTML(id)}">${escapeHTML(name)}</option>`).join("");
    if (known.has(current)) select.value=current;
  } catch(e) { console.error("Player selector load failed:",e); }
}

function updatePlayerFilters() {
  const select = $("player-record-member");
  const selected = activeResultPlayer;
  const ids = [...new Set(records.map((record) => record.playerId).filter(Boolean))];
  select.innerHTML = '<option value="all">すべてのメンバー</option>' +
    ids.map((id) => `<option value="${escapeHTML(id)}">${escapeHTML(PLAYER_LABELS[id] || id)}</option>`).join("");
  select.value = ids.includes(selected) ? selected : "all";
  activeResultPlayer = select.value;
}
function addNewsCategory() {
  const label = $("news-new-category").value.trim();
  if (!label) return setMessage("form-message", "カテゴリー名を入力してください。", "error");
  const value = slugifyCategory(label);
  ensureNewsCategory(value, label);
  $("news-category").value = value;
  $("news-new-category").value = "";
  setMessage("form-message", `カテゴリー「${label}」を追加しました。記事を保存すると利用できます。`, "success");
}


const defaultPlayerCategories = [
  { value: "creator", label: "CREATOR" },
  { value: "streamer", label: "STREAMER" },
  { value: "valorant", label: "VALORANT" },
  { value: "apex", label: "APEX" }
];
let playerCategoryOptions = [...defaultPlayerCategories];

function playerCategorySlug(label) {
  const value = label.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return value || `division-${Date.now()}`;
}

function renderPlayerCategoryOptions(selected = $("player-category")?.value) {
  const select = $("player-category");
  if (!select) return;
  select.innerHTML = playerCategoryOptions.map(item => `<option value="${escapeHTML(item.value)}">${escapeHTML(item.label)}</option>`).join("");
  if (playerCategoryOptions.some(item => item.value === selected)) select.value = selected;
}

async function loadPlayerCategories() {
  const snapshot = await getDocs(collection(db, "playerCategories"));
  playerCategoryOptions = [...defaultPlayerCategories];
  snapshot.forEach(item => {
    const data = item.data();
    const value = data.value || item.id;
    const label = data.label || value.toUpperCase();
    if (!playerCategoryOptions.some(option => option.value === value)) playerCategoryOptions.push({ value, label });
  });
  renderPlayerCategoryOptions();
}

async function addPlayerCategory() {
  const label = $("player-new-category").value.trim();
  if (!label) return setMessage("form-message", "部門名を入力してください。", "error");
  const value = playerCategorySlug(label);
  if (playerCategoryOptions.some(item => item.value === value || item.label.toLowerCase() === label.toLowerCase())) {
    return setMessage("form-message", "同じ部門は登録済みです。", "error");
  }
  try {
    await setDoc(doc(db, "playerCategories", value), { value, label: label.toUpperCase(), createdAt: serverTimestamp() });
    playerCategoryOptions.push({ value, label: label.toUpperCase() });
    renderPlayerCategoryOptions(value);
    $("player-new-category").value = "";
    setMessage("form-message", `部門「${label.toUpperCase()}」を登録しました。`, "success");
  } catch (error) {
    console.error(error);
    setMessage("form-message", "部門の登録に失敗しました。Firestore Rulesを確認してください。", "error");
  }
}

function addLeadEditor(value = "") {
  const wrap = document.createElement("div");
  wrap.className = "repeatable-card";
  wrap.innerHTML = `<div class="repeatable-card-head"><strong>リード文</strong><button type="button" class="remove-repeatable" aria-label="削除"><i class="ri-close-line"></i></button></div><textarea rows="3" class="news-lead-item" maxlength="500" placeholder="リード文を入力してください"></textarea>`;
  wrap.querySelector("textarea").value = value;
  wrap.querySelector("textarea").addEventListener("input", updateNewsPreview);
  wrap.querySelector("button").addEventListener("click", () => { wrap.remove(); updateNewsPreview(); });
  $("news-leads-list").append(wrap);
  updateNewsPreview();
}
function addSectionEditor(heading = "", body = "") {
  const wrap = document.createElement("div");
  wrap.className = "repeatable-card article-section-editor";
  wrap.innerHTML = `<div class="repeatable-card-head"><strong>記事セクション</strong><button type="button" class="remove-repeatable" aria-label="削除"><i class="ri-close-line"></i></button></div><label>見出し<input class="news-section-heading" maxlength="180" placeholder="例：V26 Act4 Result"></label><label>本文<textarea class="news-section-body" rows="6" placeholder="このセクションの本文を入力"></textarea></label>`;
  wrap.querySelector(".news-section-heading").value = heading;
  wrap.querySelector(".news-section-body").value = body;
  wrap.querySelectorAll("input,textarea").forEach(el => el.addEventListener("input", updateNewsPreview));
  wrap.querySelector("button").addEventListener("click", () => { wrap.remove(); updateNewsPreview(); });
  $("news-sections-list").append(wrap);
  updateNewsPreview();
}
function addImageEditor(image = "", caption = "", x = "center", y = "center") {
  const wrap = document.createElement("div");
  wrap.className = "repeatable-card image-editor-card";
  wrap.innerHTML = `<div class="repeatable-card-head"><strong>記事画像</strong><button type="button" class="remove-repeatable" aria-label="削除"><i class="ri-close-line"></i></button></div><label>画像URL<input class="news-image-url" placeholder="images/news01.png または https://..."></label><label>キャプション（任意）<input class="news-image-caption" maxlength="200" placeholder="画像の説明"></label><div class="field-grid"><label>横位置<select class="news-image-x"><option value="left">左</option><option value="center">中央</option><option value="right">右</option></select></label><label>縦位置<select class="news-image-y"><option value="top">上</option><option value="center">中央</option><option value="bottom">下</option></select></label></div><div class="image-mini-preview"></div>`;
  wrap.querySelector(".news-image-url").value = image;
  wrap.querySelector(".news-image-caption").value = caption;
  wrap.querySelector(".news-image-x").value = x;
  wrap.querySelector(".news-image-y").value = y;
  wrap.querySelectorAll("input,select").forEach(el => el.addEventListener("input", updateNewsPreview));
  wrap.querySelector("button").addEventListener("click", () => { wrap.remove(); updateNewsPreview(); });
  $("news-images-list").append(wrap);
  updateNewsPreview();
}
function collectLeadItems() {
  return [...document.querySelectorAll(".news-lead-item")].map(el => el.value.trim()).filter(Boolean);
}
function collectSectionItems() {
  return [...document.querySelectorAll(".article-section-editor")].map(card => ({
    heading: card.querySelector(".news-section-heading").value.trim(),
    body: card.querySelector(".news-section-body").value.trim()
  })).filter(item => item.heading || item.body);
}
function collectImageItems() {
  return [...document.querySelectorAll(".image-editor-card")].map(card => ({
    url: card.querySelector(".news-image-url").value.trim(),
    caption: card.querySelector(".news-image-caption").value.trim(),
    positionX: card.querySelector(".news-image-x").value,
    positionY: card.querySelector(".news-image-y").value
  })).filter(item => item.url);
}
function previewLinkify(text) {
  const safe = escapeHTML(text);
  return safe.replace(/(https?:\/\/[^\s<]+|www\.[^\s<]+)/gi, raw => {
    let url = raw, tail = "";
    while (/[),.!?、。）」』】]$/.test(url)) { tail = url.slice(-1) + tail; url = url.slice(0, -1); }
    const href = url.startsWith("www.") ? `https://${url}` : url;
    return `<a href="${href}" target="_blank" rel="noopener noreferrer">${url}</a>${tail}`;
  });
}

function updateNewsPreview() {
  // HTML/JSの更新タイミングがずれていても管理画面全体が停止しないよう、
  // プレビュー要素は個別に存在確認してから更新する。
  const previewTitle = $("news-preview-title");
  const previewCategory = $("news-preview-category");
  const previewCopy = $("news-preview-copy");
  const previewLeads = $("news-preview-leads");
  const previewArticle = $("news-preview-article");

  const titleInput = $("news-title");
  const categoryInput = $("news-category");
  const textPositionInput = $("news-text-position");
  if (!titleInput || !categoryInput) return;

  const title = titleInput.value.trim() || "記事タイトル";
  const category = newsCategoryOptions.find((item) => item.value === categoryInput.value)?.label || categoryInput.value;
  if (previewTitle) previewTitle.textContent = title;
  if (previewCategory) previewCategory.textContent = category;
  if (previewCopy && textPositionInput) previewCopy.style.textAlign = textPositionInput.value;

  const leads = collectLeadItems();
  if (previewLeads) {
    previewLeads.innerHTML = leads.map(text => `<p>${escapeHTML(text).replaceAll("\\n","<br>")}</p>`).join("");
  }

  const sections = collectSectionItems();
  const images = collectImageItems();
  let html = "";
  const max = Math.max(sections.length, images.length);
  for (let i = 0; i < max; i++) {
    if (images[i]) html += `<figure class="preview-figure"><img src="${escapeHTML(images[i].url)}" style="object-position:${escapeHTML(images[i].positionX)} ${escapeHTML(images[i].positionY)}"><figcaption>${escapeHTML(images[i].caption)}</figcaption></figure>`;
    if (sections[i]) html += `${sections[i].heading ? `<h4>${escapeHTML(sections[i].heading)}</h4>` : ""}${sections[i].body ? `<p>${escapeHTML(sections[i].body).replaceAll("\\n","<br>")}</p>` : ""}`;
  }
  if (previewArticle) {
    previewArticle.innerHTML = html;
  }

  document.querySelectorAll(".image-editor-card").forEach(card => {
    const urlInput = card.querySelector(".news-image-url");
    const mini = card.querySelector(".image-mini-preview");
    if (!urlInput || !mini) return;
    const url = urlInput.value.trim();
    mini.style.backgroundImage = url ? `url("${url.replace(/["\\\\]/g, "")}")` : "none";
    mini.textContent = url ? "" : "IMAGE PREVIEW";
  });
}
function renderRecords() {
  const list = $("records-list");
  let visibleRecords = records;
  if (activeTab === "news" && activeNewsCategory !== "all") {
    visibleRecords = visibleRecords.filter((record) => record.category === activeNewsCategory);
  }
  if (activeTab === "playerResults" && activeResultPlayer !== "all") {
    visibleRecords = visibleRecords.filter((record) => record.playerId === activeResultPlayer);
  }
  if (activeTab === "achievements") {
    if (activeAchievementCategory !== "all") {
      visibleRecords = visibleRecords.filter((record) => record.category === activeAchievementCategory);
    }
    if (activeAchievementYear !== "all") {
      visibleRecords = visibleRecords.filter((record) => Number(record.year) === Number(activeAchievementYear));
    }
  }

  if (!visibleRecords.length) {
    const message = records.length
      ? "このカテゴリーの活動実績はありません。"
      : "登録データはありません。";
    list.innerHTML = `<div class="empty-state">${message}</div>`;
    return;
  }
  list.innerHTML = visibleRecords.map((record) => {
    const view = formatRecord(record);
    const status = record.status === "published" || activeTab === "players"
      ? '<span class="pill red">公開</span>'
      : '<span class="pill draft">下書き</span>';
    const newsImage = activeTab === "news"
      ? (record.images?.find(image => image?.url)?.url || record.image || "")
      : "";
    const blogImage = activeTab === "blogs" ? (record.image || "") : "";
    const firstNewsHeading = activeTab === "news"
      ? (record.sections?.find(section => section?.heading?.trim())?.heading || "")
      : "";
    return `
      <article class="record-item ${activeTab === "news" || activeTab === "blogs" ? "record-item--news" : ""}">
        <div class="record-main">
          ${activeTab === "news" || activeTab === "blogs"
            ? ((newsImage || blogImage) ? `<img class="news-record-thumb" src="${escapeHTML(newsImage || blogImage)}" alt="記事画像">` : `<div class="news-record-thumb news-record-thumb--empty">NO IMAGE</div>`)
            : `<h3 class="record-title">${escapeHTML(view.title)}</h3>`}
          <div class="record-meta">${view.meta.map((value) => `<span>${escapeHTML(value)}</span>`).join(" ・ ")}</div>
          ${activeTab === "news"
            ? `<div class="news-record-heading">${firstNewsHeading ? escapeHTML(firstNewsHeading) : "見出し未設定"}</div>`
            : activeTab === "blogs" ? `<div class="news-record-heading">${escapeHTML(view.title)}</div>` : ""}
          <div style="margin-top:8px">${status}</div>
        </div>
        <div class="record-actions">
          <button type="button" data-edit="${escapeHTML(record.id)}" aria-label="編集"><i class="ri-edit-line"></i></button>
          <button type="button" data-delete="${escapeHTML(record.id)}" aria-label="削除"><i class="ri-delete-bin-line"></i></button>
        </div>
      </article>`;
  }).join("");

  list.querySelectorAll("[data-edit]").forEach((button) =>
    button.addEventListener("click", () => editRecord(button.dataset.edit))
  );
  list.querySelectorAll("[data-delete]").forEach((button) =>
    button.addEventListener("click", () => removeRecord(button.dataset.delete))
  );
}

async function loadRecords() {
  $("records-list").innerHTML = '<p class="muted">読み込み中...</p>';
  try {
    const snapshot = await getDocs(collection(db, COLLECTIONS[activeTab]));
    records = snapshot.docs.map((item) => ({ id: item.id, ...item.data() }));
    if (activeTab === "achievements") updateAchievementFilters();
    if (activeTab === "news") updateNewsCategoryFilters();
    if (activeTab === "playerResults") updatePlayerFilters();
    records.sort((a, b) => {
      if (activeTab === "achievements") return Number(b.year || 0) - Number(a.year || 0) || Number(a.displayOrder || 0) - Number(b.displayOrder || 0);
      if (activeTab === "events" || activeTab === "hostedEvents") {
        const da = a.date?.toDate ? a.date.toDate().getTime() : 0;
        const db = b.date?.toDate ? b.date.toDate().getTime() : 0;
        return da - db;
      }
      if (activeTab === "news" || activeTab === "blogs") return String(b.date || "").localeCompare(String(a.date || ""));
      if (activeTab === "players") return Number(a.displayOrder || 0) - Number(b.displayOrder || 0);
      return Number(a.displayOrder || 0) - Number(b.displayOrder || 0);
    });
    renderRecords();
  } catch (error) {
    console.error(error);
    $("records-list").innerHTML = '<div class="empty-state">読み込みに失敗しました。Firestoreルールと管理者権限を確認してください。</div>';
  }
}

function editRecord(id) {
  const record = records.find((item) => item.id === id);
  if (!record) return;
  $("record-id").value = id;
  $("record-status").value = record.status || "published";

  if (activeTab === "events" || activeTab === "hostedEvents") {
    const prefix = activeTab === "hostedEvents" ? "hostedEvent" : "event";
    $(`${prefix}-title`).value = record.title || "";
    $(`${prefix}-division`).value = record.division || "";
    $(`${prefix}-category`).value = record.category || "";
    $(`${prefix}-date`).value = dateToInput(record.date);
    $(`${prefix}-description`).value = record.description || "";
    $(`${prefix}-url`).value = record.url || "";
    if (activeTab === "hostedEvents" && $("hostedEvent-image")) {
      $("hostedEvent-image").value = record.image || "";
    }
  } else if (activeTab === "birthdays") {
    $("birthday-name").value = record.name || "";
    $("birthday-date").value = record.birthday || "";
    $("birthday-division").value = record.division || "";
    $("birthday-role").value = record.role || "";
    $("birthday-active").checked = record.active !== false;
    $("birthday-order").value = Number(record.displayOrder ?? 1);
  } else if (activeTab === "news") {
    $("news-title").value = record.title || "";
    $("news-category").value = record.category || "announcement";
    $("news-date").value = record.date || "";
    $("news-publish-at").value = record.publishAt?.toDate ? dateToInput(record.publishAt) : "";
    $("news-leads-list").replaceChildren();
    $("news-sections-list").replaceChildren();
    $("news-images-list").replaceChildren();
    (Array.isArray(record.leads) ? record.leads : (record.lead ? [record.lead] : [])).forEach(item => addLeadEditor(item));
    (Array.isArray(record.sections) ? record.sections : (record.body ? [{heading:"", body:record.body}] : [])).forEach(item => addSectionEditor(item.heading || "", item.body || ""));
    (Array.isArray(record.images) ? record.images : (record.image ? [{url:record.image, caption:"", positionX:record.imagePositionX || "center", positionY:record.imagePositionY || "center"}] : [])).forEach(item => addImageEditor(item.url || "", item.caption || "", item.positionX || "center", item.positionY || "center"));
    if (!$("news-leads-list").children.length) addLeadEditor("");
    if (!$("news-sections-list").children.length) addSectionEditor("", "");
    ensureNewsCategory(record.category || "announcement", record.categoryLabel || record.category || "ANNOUNCEMENT");
    $("news-category").value = record.category || "announcement";
    $("news-text-position").value = record.textPosition || "left";
    $("news-body-position").value = record.bodyPosition || "left";
    updateNewsPreview();
  } else if (activeTab === "blogs") {
    $("blog-title").value = record.title || "";
    $("blog-category").value = record.category || "team";
    $("blog-date").value = record.date || "";
    $("blog-image").value = record.image || "";
    $("blog-summary").value = record.summary || "";
    $("blog-body").value = record.body || "";
  } else if (activeTab === "players") {
    $("player-key").value = record.id || "";
    $("player-name").value = record.name || "";
    $("player-role").value = record.role || "";
    renderPlayerCategoryOptions(record.category || "creator");
    $("player-category").value = record.category || "creator";
    $("player-joined").value = record.joined || "";
    $("player-birthday").value = record.birthday || "";
    $("player-image").value = record.image || "";
    $("player-description").value = record.description || "";
    $("player-x").value = record.x || "";
    $("player-youtube").value = record.youtube || "";
    $("player-twitch").value = record.twitch || "";
    $("player-order").value = Number(record.displayOrder ?? 1);
  } else if (activeTab === "playerResults") {
    $("result-player").value = record.playerId || "";
    $("result-type").value = record.type || "";
    $("result-title").value = record.title || "";
    $("result-rank").value = record.rank || "";
    $("result-order").value = Number(record.displayOrder ?? 1);
  } else {
    $("achievement-year").value = Number(record.year || new Date().getFullYear());
    $("achievement-category").value = record.category || "大会出場";
    $("achievement-title").value = record.title || "";
    $("achievement-order").value = Number(record.displayOrder ?? 1);
    $("achievement-placeholder").checked = record.isPlaceholder === true;
  }
  $("form-title").textContent = "登録内容を編集";
  $("save-label").textContent = "変更を保存";
  $("cancel-edit").hidden = false;
  setMessage("form-message", "編集モードです。内容を変更して保存してください。");
  window.scrollTo({ top: 0, behavior: "smooth" });
}

async function removeRecord(id) {
  const record = records.find((item) => item.id === id);
  const label = record?.title || record?.name || "このデータ";
  if (!confirm(`「${label}」を削除しますか？\nこの操作は元に戻せません。`)) return;
  try {
    await deleteDoc(doc(db, COLLECTIONS[activeTab], id));
    await loadRecords();
    setMessage("form-message", "削除しました。", "success");
  } catch (error) {
    console.error(error);
    setMessage("form-message", "削除に失敗しました。管理者権限を確認してください。", "error");
  }
}

function buildPayload() {
  const status = $("record-status").value;
  if (activeTab === "events" || activeTab === "hostedEvents") {
    const prefix = activeTab === "hostedEvents" ? "hostedEvent" : "event";
    const title = $(`${prefix}-title`).value.trim();
    const dateValue = $(`${prefix}-date`).value;
    if (!title) throw new Error("イベント名を入力してください。");
    // 主催イベントは開催日時未定でも登録可能。参加・出場イベントは従来どおり必須。
    if (activeTab === "events" && !dateValue) {
      throw new Error("開催日時を入力してください。");
    }
    const date = dateValue ? new Date(dateValue) : null;
    if (dateValue && Number.isNaN(date.getTime())) throw new Error("開催日時が正しくありません。");
    const url = $(`${prefix}-url`).value.trim();
    if (url && !/^https?:\/\//i.test(url)) throw new Error("URLは https:// または http:// から入力してください。");
    const image = activeTab === "hostedEvents" ? $("hostedEvent-image").value.trim() : "";
    if (image && !/^https?:\/\//i.test(image)) throw new Error("アイコン画像URLは https:// または http:// から入力してください。");
    return {
      title,
      division: $(`${prefix}-division`).value.trim(),
      category: $(`${prefix}-category`).value.trim(),
      date: date ? Timestamp.fromDate(date) : null,
      description: $(`${prefix}-description`).value.trim(),
      url,
      ...(activeTab === "hostedEvents" ? { image } : {}),
      status,
      updatedAt: serverTimestamp()
    };
  }
  if (activeTab === "birthdays") {
    const name = $("birthday-name").value.trim();
    const birthday = $("birthday-date").value.trim();
    if (!name || !birthday) throw new Error("メンバー名と誕生日を入力してください。");
    return {
      name,
      birthday,
      division: $("birthday-division").value.trim(),
      role: $("birthday-role").value.trim(),
      active: $("birthday-active").checked,
      displayOrder: Number($("birthday-order").value || 1),
      status,
      updatedAt: serverTimestamp()
    };
  }
  if (activeTab === "news") {
    const date = $("news-date").value;
    const publishAtInput = $("news-publish-at").value;
    const leads = [];
    const sections = collectSectionItems();
    const images = collectImageItems();
    if (!date || (!sections.length && !images.length)) {
      throw new Error("公開日と記事本文または画像を1つ以上入力してください。");
    }
    let publishAt = null;
    let newsStatus = status;
    if (publishAtInput) {
      const publishDate = new Date(publishAtInput);
      if (Number.isNaN(publishDate.getTime())) throw new Error("予約公開日時が正しくありません。");
      publishAt = Timestamp.fromDate(publishDate);
      if (publishDate.getTime() > Date.now() && status === "published") {
        newsStatus = "scheduled";
      } else if (publishDate.getTime() <= Date.now() && status === "scheduled") {
        newsStatus = "published";
      }
    }
    const title = sections.find(item => item.heading)?.heading || "ARTICLE";
    const category = $("news-category").value;
    const categoryLabel = newsCategoryOptions.find((item) => item.value === category)?.label || category.toUpperCase();
    return {
      title, category, categoryLabel, date,
      publishAt,
      leads, sections, images,
      // 旧形式の互換性も維持
      lead: leads[0] || "",
      body: sections.map(item => [item.heading, item.body].filter(Boolean).join("\\n")).join("\\n\\n"),
      image: images[0]?.url || "",
      imagePositionX: images[0]?.positionX || "center",
      imagePositionY: images[0]?.positionY || "center",
      textPosition: $("news-text-position").value,
      bodyPosition: $("news-body-position").value,
      status: newsStatus, updatedAt: serverTimestamp()
    };
  }
  if (activeTab === "blogs") {
    const title = $("blog-title").value.trim();
    const date = $("blog-date").value;
    const body = $("blog-body").value.trim();
    const image = $("blog-image").value.trim();
    if (!title || !date || !body) throw new Error("記事タイトル・公開日・本文を入力してください。");
    if (image && !/^https?:\/\//i.test(image)) throw new Error("画像URLは https:// または http:// から入力してください。");
    const category = $("blog-category").value;
    const categoryLabels = { team: "TEAM", member: "MEMBER", event: "EVENT", activity: "ACTIVITY", update: "UPDATE" };
    return {
      title, category, categoryLabel: categoryLabels[category] || category.toUpperCase(),
      date, image, summary: $("blog-summary").value.trim(), body,
      status, updatedAt: serverTimestamp()
    };
  }
  if (activeTab === "players") {
    const key = $("player-key").value.trim();
    const name = $("player-name").value.trim();
    if (!key || !/^[A-Za-z0-9_-]+$/.test(key)) throw new Error("選手IDは英数字・ハイフン・アンダースコアで入力してください。");
    if (!name) throw new Error("表示名を入力してください。");
    const image = $("player-image").value.trim();
    if (image && !image.startsWith("https://") && !image.startsWith("http://") && !/^[A-Za-z0-9_./-]+$/.test(image)) throw new Error("画像URLまたは画像パスを確認してください。");
    return { id:key, name, role:$("player-role").value.trim(), category:$("player-category").value, joined:$("player-joined").value.trim(), birthday:$("player-birthday").value.trim(), image, description:$("player-description").value.trim(), x:$("player-x").value.trim(), youtube:$("player-youtube").value.trim(), twitch:$("player-twitch").value.trim(), displayOrder:Number($("player-order").value || 1), status, updatedAt:serverTimestamp() };
  }
  if (activeTab === "playerResults") {
    const playerId = $("result-player").value;
    const title = $("result-title").value.trim();
    if (!playerId || !title) throw new Error("メンバーと大会・実績名を入力してください。");
    return { playerId, type: $("result-type").value.trim(), title, rank: $("result-rank").value.trim(), displayOrder: Number($("result-order").value || 1), status, updatedAt: serverTimestamp() };
  }
  const year = Number($("achievement-year").value);
  const category = $("achievement-category").value;
  const isPlaceholder = $("achievement-placeholder").checked;
  const title = $("achievement-title").value.trim();
  if (!Number.isInteger(year) || year < 2000 || year > 2100) throw new Error("年度を正しく入力してください。");
  if (!isPlaceholder && !title) throw new Error("実績名を入力してください。");
  return {
    year,
    category,
    title: isPlaceholder ? "" : title,
    displayOrder: Number($("achievement-order").value || 1),
    isPlaceholder,
    status,
    updatedAt: serverTimestamp()
  };
}

async function checkLegacyPage(path) {
  if (!path) return true;
  const url = new URL(path, window.location.href);
  let response = await fetch(url.href, { method: "HEAD", cache: "no-store" });
  if (response.status === 405 || response.status === 501) {
    response = await fetch(url.href, { method: "GET", cache: "no-store" });
  }
  // Only a definitive missing-page response is treated as deleted.
  // Network/server errors abort the import instead of risking data deletion.
  if (response.status === 404 || response.status === 410) return false;
  if (!response.ok) throw new Error(`旧記事の存在確認に失敗しました (${response.status}): ${path}`);
  return true;
}

async function importLegacyContent() {
  if (!currentUser) return;
  const button = $("import-legacy-button");
  if (!confirm("既存のNEWS・BLOG・PLAYERS・Player ResultをFirestoreへ取り込みます。既存記事・画像ファイルは削除されません。続行しますか？")) return;
  button.disabled = true;
  const old = button.innerHTML; button.textContent = "取り込み中...";
  try {
    const response = await fetch("legacy-content-seed.json", { cache: "no-store" });
    if (!response.ok) throw new Error("legacy-content-seed.jsonを読み込めませんでした。");
    const seed = await response.json();
    const groups = [["news", seed.news || []], ["blogs", seed.blogs || []], ["players", seed.players || []], ["playerResults", seed.playerResults || []]];
    let added = 0, skipped = 0, missingSkipped = 0, staleDeleted = 0;

    // Clean up previously imported legacy BLOG records whose original HTML page
    // has since been deleted from the deployed site.
    const existingBlogs = await getDocs(collection(db, "blogs"));
    for (const blogDoc of existingBlogs.docs) {
      const blog = blogDoc.data();
      if (blog.legacy === true && blog.legacyPath) {
        const exists = await checkLegacyPage(blog.legacyPath);
        if (!exists) {
          await deleteDoc(doc(db, "blogs", blogDoc.id));
          staleDeleted++;
        }
      }
    }

    for (const [collectionName, items] of groups) {
      for (const item of items) {
        // BLOG legacy entries are imported only while their original page exists.
        if (collectionName === "blogs" && item.data.legacyPath) {
          const exists = await checkLegacyPage(item.data.legacyPath);
          if (!exists) { missingSkipped++; continue; }
        }
        const key = item.data.legacyKey;
        const already = await getDocs(query(collection(db, collectionName), where("legacyKey", "==", key)));
        if (!already.empty) { skipped++; continue; }
        await setDoc(doc(db, collectionName, item.id), { ...item.data, createdAt: serverTimestamp(), updatedAt: serverTimestamp() }, { merge: false });
        added++;
      }
    }
    setMessage("form-message", `既存データを取り込みました（新規 ${added}件 / 重複スキップ ${skipped}件 / 削除済みBLOG除外 ${missingSkipped}件 / 既存の不要BLOG削除 ${staleDeleted}件）。`, "success");
    await loadRecords();
  } catch (error) {
    console.error(error);
    setMessage("form-message", error.message || "取り込みに失敗しました。Firestoreルールを確認してください。", "error");
  } finally { button.disabled = false; button.innerHTML = old; }
}

$("login-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  setMessage("login-message", "ログイン中...");
  try {
    await signInWithEmailAndPassword(auth, $("login-email").value.trim(), $("login-password").value);
  } catch (error) {
    console.error(error);
    setMessage("login-message", "ログインできませんでした。メールアドレス・パスワード・Authenticationの設定を確認してください。", "error");
  }
});

$("logout-button").addEventListener("click", () => signOut(auth));
$("cancel-edit").addEventListener("click", resetForm);
$("refresh-button").addEventListener("click", loadRecords);
$("import-legacy-button").addEventListener("click", importLegacyContent);
document.querySelectorAll(".tab").forEach((button) =>
  button.addEventListener("click", () => showTab(button.dataset.tab))
);
document.querySelectorAll("[data-category-filter]").forEach((button) =>
  button.addEventListener("click", () => setAchievementCategory(button.dataset.categoryFilter))
);
$("achievement-year-filter").addEventListener("change", (event) => {
  activeAchievementYear = event.target.value;
  renderRecords();
});
$("news-record-category").addEventListener("change", (event) => {
  activeNewsCategory = event.target.value;
  renderRecords();
});
$("player-record-member").addEventListener("change", (event) => {
  activeResultPlayer = event.target.value;
  renderRecords();
});
$("add-news-category").addEventListener("click", addNewsCategory);
$("add-player-category")?.addEventListener("click", addPlayerCategory);

$("add-news-section").addEventListener("click", () => addSectionEditor("", ""));
$("add-news-image").addEventListener("click", () => addImageEditor());
["news-title","news-category","news-text-position","news-body-position"].forEach((id) => {
  $(id).addEventListener("input", updateNewsPreview);
  $(id).addEventListener("change", updateNewsPreview);
});

$("content-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  try {
    const payload = buildPayload();
    const id = $("record-id").value;
    if (activeTab === "players") {
      const playerId = payload.id; delete payload.id;
      const existingId = id || playerId;
      if (id && id !== playerId) { await deleteDoc(doc(db, "players", id)); }
      await setDoc(doc(db, "players", playerId), payload, { merge: true });
      setMessage("form-message", "選手情報を保存しました。", "success");
    } else if (id) {
      await updateDoc(doc(db, COLLECTIONS[activeTab], id), payload);
      setMessage("form-message", "変更を保存しました。", "success");
    } else {
      payload.createdAt = serverTimestamp();
      await addDoc(collection(db, COLLECTIONS[activeTab]), payload);
      setMessage("form-message", "登録しました。", "success");
    }
    resetForm();
    await loadRecords();
  } catch (error) {
    console.error(error);
    setMessage("form-message", error.message || "保存に失敗しました。管理者権限を確認してください。", "error");
  }
});

onAuthStateChanged(auth, async (user) => {
  currentUser = user;
  $("login-panel").hidden = !!user;
  $("manager-panel").hidden = !user;
  $("logout-button").hidden = !user;
  $("user-email").textContent = user?.email || "";
  if (user) {
    try { await loadPlayerCategories(); } catch (error) { console.error("Player category load failed:", error); }
    showTab("hostedEvents");
  }
});
