import { db, auth } from "./firebase-config.js";
import {
  onAuthStateChanged, signInWithEmailAndPassword, signOut
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";
import {
  collection, getDocs, addDoc, updateDoc, deleteDoc, doc,
  serverTimestamp, Timestamp, query, orderBy
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

const $ = (id) => document.getElementById(id);
const COLLECTIONS = {
  events: "events",
  birthdays: "birthdays",
  achievements: "achievements",
  news: "news",
  playerResults: "playerResults"
};
const LABELS = {
  events: "イベント一覧",
  birthdays: "誕生日一覧",
  achievements: "活動実績一覧",
  news: "ニュース記事一覧",
  playerResults: "メンバーResult一覧"
};
let activeTab = "events";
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
    birthdays: $("birthday-fields"),
    achievements: $("achievement-fields"),
    news: $("news-fields"),
    playerResults: $("playerResults-fields")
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
  const formNames = { events: "イベント", birthdays: "誕生日", achievements: "活動実績", news: "ニュース記事", playerResults: "メンバーResult" };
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
  loadRecords();
}

function resetForm() {
  $("content-form").reset();
  $("record-id").value = "";
  $("record-status").value = "published";
  $("birthday-active").checked = true;
  $("birthday-order").value = "1";
  if ($("news-image-x")) $("news-image-x").value = "center";
  if ($("news-image-y")) $("news-image-y").value = "center";
  if ($("news-text-position")) $("news-text-position").value = "left";
  if ($("news-body-position")) $("news-body-position").value = "left";
  if ($("news-new-category")) $("news-new-category").value = "";
  updateNewsPreview();
  $("achievement-order").value = "1";
  $("cancel-edit").hidden = true;
  $("save-label").textContent = "登録する";
  setMessage("form-message", "");
}

function formatRecord(record) {
  if (activeTab === "events") {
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
    return { title: record.title || "タイトル未設定", meta: [record.date, record.categoryLabel || record.category, record.lead].filter(Boolean) };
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
function updateNewsPreview() {
  if (!$("news-preview-title")) return;
  const title = $("news-title").value.trim() || "記事タイトル";
  const lead = $("news-lead").value.trim() || "リード文がここに表示されます。";
  const body = $("news-body").value.trim() || "記事本文のプレビュー";
  const image = $("news-image").value.trim();
  const category = newsCategoryOptions.find((item) => item.value === $("news-category").value)?.label || $("news-category").value;
  $("news-preview-title").textContent = title;
  $("news-preview-lead").textContent = lead;
  $("news-preview-body").textContent = body;
  $("news-preview-category").textContent = category;
  $("news-preview-copy").style.textAlign = $("news-text-position").value;
  $("news-preview-body").style.textAlign = $("news-body-position").value;
  $("news-preview-image").style.backgroundImage = image ? `url("${image.replace(/["\\\\]/g, "")}")` : "none";
  $("news-preview-image").style.backgroundPosition = `${$("news-image-x").value} ${$("news-image-y").value}`;
  $("news-preview-image").classList.toggle("has-image", !!image);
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
    const status = record.status === "published"
      ? '<span class="pill red">公開</span>'
      : '<span class="pill draft">下書き</span>';
    return `
      <article class="record-item">
        <div class="record-main">
          <h3 class="record-title">${escapeHTML(view.title)}</h3>
          <div class="record-meta">${view.meta.map((value) => `<span>${escapeHTML(value)}</span>`).join(" ・ ")}</div>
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
      if (activeTab === "events") {
        const da = a.date?.toDate ? a.date.toDate().getTime() : 0;
        const db = b.date?.toDate ? b.date.toDate().getTime() : 0;
        return da - db;
      }
      if (activeTab === "news") return String(b.date || "").localeCompare(String(a.date || ""));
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

  if (activeTab === "events") {
    $("event-title").value = record.title || "";
    $("event-division").value = record.division || "";
    $("event-category").value = record.category || "";
    $("event-date").value = dateToInput(record.date);
    $("event-description").value = record.description || "";
    $("event-url").value = record.url || "";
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
    $("news-image").value = record.image || "";
    $("news-lead").value = record.lead || "";
    $("news-body").value = record.body || "";
    ensureNewsCategory(record.category || "announcement", record.categoryLabel || record.category || "ANNOUNCEMENT");
    $("news-category").value = record.category || "announcement";
    $("news-image-x").value = record.imagePositionX || "center";
    $("news-image-y").value = record.imagePositionY || "center";
    $("news-text-position").value = record.textPosition || "left";
    $("news-body-position").value = record.bodyPosition || "left";
    updateNewsPreview();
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
  if (activeTab === "events") {
    const title = $("event-title").value.trim();
    const dateValue = $("event-date").value;
    if (!title || !dateValue) throw new Error("イベント名と開催日時を入力してください。");
    const date = new Date(dateValue);
    if (Number.isNaN(date.getTime())) throw new Error("開催日時が正しくありません。");
    const url = $("event-url").value.trim();
    if (url && !/^https?:\/\//i.test(url)) throw new Error("URLは https:// または http:// から入力してください。");
    return {
      title,
      division: $("event-division").value.trim(),
      category: $("event-category").value.trim(),
      date: Timestamp.fromDate(date),
      description: $("event-description").value.trim(),
      url,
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
    const title = $("news-title").value.trim();
    const date = $("news-date").value;
    const body = $("news-body").value.trim();
    if (!title || !date || !body) throw new Error("記事タイトル・公開日・記事本文を入力してください。");
    const category = $("news-category").value;
    const categoryLabel = newsCategoryOptions.find((item) => item.value === category)?.label || category.toUpperCase();
    return {
      title, category, categoryLabel, date,
      image: $("news-image").value.trim(),
      imagePositionX: $("news-image-x").value,
      imagePositionY: $("news-image-y").value,
      textPosition: $("news-text-position").value,
      bodyPosition: $("news-body-position").value,
      lead: $("news-lead").value.trim(), body, status,
      updatedAt: serverTimestamp()
    };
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
["news-title","news-lead","news-body","news-image","news-category","news-image-x","news-image-y","news-text-position","news-body-position"].forEach((id) => {
  $(id).addEventListener("input", updateNewsPreview);
  $(id).addEventListener("change", updateNewsPreview);
});

$("content-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  try {
    const payload = buildPayload();
    const id = $("record-id").value;
    if (id) {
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
    showTab("events");
  }
});
