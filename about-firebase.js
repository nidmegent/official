/* =====================================================
   NIDMEGENT ESPORTS | ABOUT FIRESTORE
   Upcoming Events + Monthly Birthdays
===================================================== */

import { db } from "./firebase-config.js";
import {
  collection,
  getDocs,
  query,
  where
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

"use strict";

const $ = (id) => document.getElementById(id);

function getJapanDate() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Tokyo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).formatToParts(new Date());

  const result = {};
  parts.forEach((part) => { result[part.type] = part.value; });

  return {
    year: Number(result.year),
    month: Number(result.month),
    day: Number(result.day)
  };
}

function toDate(value) {
  if (value && typeof value.toDate === "function") return value.toDate();
  if (value instanceof Date) return value;
  if (typeof value === "string" || typeof value === "number") {
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }
  return null;
}

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
}

function safeExternalURL(value) {
  try {
    const url = new URL(String(value));
    return ["https:", "http:"].includes(url.protocol) ? url.href : "";
  } catch {
    return "";
  }
}

/* -----------------------------
   UPCOMING EVENTS
----------------------------- */

function formatEventDate(date) {
  return new Intl.DateTimeFormat("ja-JP", {
    timeZone: "Asia/Tokyo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).format(date);
}

function renderEvent(event) {
  const date = toDate(event.date);
  if (!date) return "";

  const dateText = formatEventDate(date);
  const url = safeExternalURL(event.url);
  const division = event.division ? `<span class="event-tag">${escapeHTML(event.division)}</span>` : "";
  const category = event.category ? `<span class="event-tag event-tag--category">${escapeHTML(event.category)}</span>` : "";
  const description = event.description
    ? `<p class="event-description">${escapeHTML(event.description)}</p>`
    : "";
  const link = url
    ? `<a class="event-link" href="${escapeHTML(url)}" target="_blank" rel="noopener noreferrer" aria-label="${escapeHTML(event.title || "イベント")}の詳細"><i class="ri-arrow-up-right-line"></i></a>`
    : "";

  return `
    <article class="event-row reveal">
      <div class="event-date">
        <span class="event-date__day">${escapeHTML(dateText)}</span>
      </div>
      <div class="event-main">
        <div class="event-meta">${division}${category}</div>
        <h3 class="event-title">${escapeHTML(event.title || "名称未設定")}</h3>
        ${description}
      </div>
      ${link}
    </article>
  `;
}

async function loadUpcomingEvents() {
  const list = $("events-list");
  const status = $("events-status");
  const empty = $("events-empty");
  if (!list || !status || !empty) return;

  status.hidden = false;
  empty.hidden = true;

  try {
    const eventsQuery = query(
      collection(db, "events"),
      where("status", "==", "published")
    );
    const snapshot = await getDocs(eventsQuery);
    const now = new Date();

    const events = snapshot.docs
      .map((doc) => ({ id: doc.id, ...doc.data() }))
      .map((event) => ({ ...event, _date: toDate(event.date) }))
      .filter((event) => event._date && event._date >= now)
      .sort((a, b) => a._date - b._date);

    status.hidden = true;

    if (!events.length) {
      list.innerHTML = "";
      empty.hidden = false;
      return;
    }

    list.innerHTML = events.map(renderEvent).join("");

    // 新しく生成した行にもスクロール表示アニメーションを適用
    list.querySelectorAll(".reveal").forEach((element) => {
      if (!("IntersectionObserver" in window)) {
        element.classList.add("is-visible");
        return;
      }
      const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        });
      }, { threshold: 0.12 });
      observer.observe(element);
    });
  } catch (error) {
    console.error("イベント情報の取得に失敗しました:", error);
    status.hidden = false;
    status.innerHTML = "<p>イベント情報を取得できませんでした。時間をおいて再度アクセスしてください。</p>";
    const loader = status.querySelector(".events-loader");
    if (loader) loader.remove();
  }
}

/* -----------------------------
   BIRTHDAYS
----------------------------- */

function parseBirthday(value) {
  if (value === null || value === undefined || value === "") return null;
  const text = String(value).trim();
  let match = text.match(/^(?:\d{4}[-/])?(\d{1,2})[-/](\d{1,2})(?:$|T|\s)/);
  if (!match) match = text.match(/^(\d{1,2})月(\d{1,2})日?$/);
  if (!match) return null;

  const month = Number(match[1]);
  const day = Number(match[2]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  return { month, day };
}

function getThisMonthBirthdays(birthdays) {
  const today = getJapanDate();

  return birthdays
    .filter((member) => {
      if (
        member.active === false ||
        String(member.active).toLowerCase() === "false" ||
        String(member.active) === "0"
      ) return false;

      const birthday = parseBirthday(member.birthday);
      return birthday && birthday.month === today.month;
    })
    .sort((a, b) => {
      const birthdayA = parseBirthday(a.birthday);
      const birthdayB = parseBirthday(b.birthday);
      return birthdayA.day - birthdayB.day ||
        Number(a.displayOrder || 9999) - Number(b.displayOrder || 9999);
    });
}

function renderBirthdayCard(member, featured = false) {
  const birthday = parseBirthday(member.birthday);
  return `
    <article class="birthday-card ${featured ? "birthday-card-featured" : ""}">
      <div class="birthday-card-date">
        <span class="birthday-card-month">${birthday ? String(birthday.month).padStart(2, "0") : ""}</span>
        <span class="birthday-card-day">${birthday ? String(birthday.day).padStart(2, "0") : ""}</span>
      </div>
      <div class="birthday-card-info">
        <p class="birthday-card-label">${featured ? "BIRTHDAY OF THE MONTH" : "BIRTHDAY"}</p>
        <h3 class="birthday-card-name">${escapeHTML(member.name || "名前未設定")}</h3>
        ${member.division ? `<p class="birthday-card-division">${escapeHTML(member.division)}</p>` : ""}
        ${member.role ? `<p class="birthday-card-role">${escapeHTML(member.role)}</p>` : ""}
      </div>
    </article>
  `;
}

function renderBirthdays(birthdays) {
  const grid = $("birthdays-grid");
  const feature = $("birthday-feature");
  const status = $("birthdays-status");
  const empty = $("birthdays-empty");
  if (!grid || !feature || !status || !empty) return;

  const today = getJapanDate();
  const monthLabel = `${today.month}月`;
  const monthly = getThisMonthBirthdays(birthdays);

  status.textContent = `${monthLabel}の誕生日メンバー`;
  feature.innerHTML = "";
  grid.innerHTML = "";

  if (!monthly.length) {
    feature.hidden = true;
    grid.hidden = true;
    empty.hidden = false;
    empty.textContent = `今月（${monthLabel}）誕生日を迎えるメンバーはいません。`;
    return;
  }

  empty.hidden = true;
  feature.hidden = false;
  feature.innerHTML = renderBirthdayCard(monthly[0], true);

  const remaining = monthly.slice(1);
  grid.hidden = remaining.length === 0;
  grid.innerHTML = remaining.map((member) => renderBirthdayCard(member)).join("");
}

async function loadMonthlyBirthdays() {
  const status = $("birthdays-status");
  const feature = $("birthday-feature");
  const grid = $("birthdays-grid");
  const empty = $("birthdays-empty");

  if (status) status.textContent = "誕生日データを読み込み中...";
  if (empty) empty.hidden = true;

  try {
    const snapshot = await getDocs(collection(db, "birthdays"));
    const birthdays = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
    renderBirthdays(birthdays);
  } catch (error) {
    console.error("誕生日データの取得に失敗しました:", error);
    if (status) status.textContent = "誕生日データを取得できませんでした。";
    if (feature) feature.hidden = true;
    if (grid) grid.hidden = true;
    if (empty) {
      empty.hidden = false;
      empty.textContent = "誕生日データを読み込めませんでした。時間をおいて再度アクセスしてください。";
    }
  }
}

/* -----------------------------
   ACHIEVEMENTS
   Firestore: achievements collection
   One document = one achievement record
----------------------------- */

const ACHIEVEMENT_CATEGORY_ORDER = [
  "大会出場",
  "VLRT PREMIER",
  "大会運営実績"
];

function renderAchievementYear(year, records) {
  const categories = ACHIEVEMENT_CATEGORY_ORDER.map((category) => {
    const categoryRecords = records
      .filter((record) => record.category === category)
      .sort((a, b) => Number(a.displayOrder || 0) - Number(b.displayOrder || 0));

    const visibleRecords = categoryRecords.filter((record) => !record.isPlaceholder);
    const items = visibleRecords.length
      ? visibleRecords.map((record) => `<li>${escapeHTML(record.title || "")}</li>`).join("")
      : "<li>Coming Soon</li>";

    return `
      <div class="achievement-category">
        <h3>${escapeHTML(category)} - ${visibleRecords.length}件</h3>
        <ul>${items}</ul>
      </div>
    `;
  }).filter((markup, index) => records.some((record) => record.category === ACHIEVEMENT_CATEGORY_ORDER[index]) || index < 3);

  return `
    <div class="achievement-item">
      <button class="achievement-header" type="button" aria-expanded="false">
        <span class="achievement-year">${escapeHTML(year)}</span>
        <span class="achievement-header__label">ACTIVITY RECORD</span>
        <i class="ri-add-line" aria-hidden="true"></i>
      </button>
      <div class="achievement-content">${categories.join("")}</div>
    </div>
  `;
}

async function loadAchievements() {
  const list = $("achievement-list");
  const status = $("achievements-status");
  const empty = $("achievements-empty");
  if (!list || !status || !empty) return;

  status.hidden = false;
  empty.hidden = true;

  try {
    const recordsQuery = query(
      collection(db, "achievements"),
      where("status", "==", "published")
    );
    const snapshot = await getDocs(recordsQuery);
    const records = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));

    const years = [...new Set(records
      .map((record) => Number(record.year))
      .filter((year) => Number.isInteger(year) && year > 1900))]
      .sort((a, b) => b - a);

    status.remove();

    if (!years.length) {
      empty.hidden = false;
      return;
    }

    list.insertAdjacentHTML("beforeend", years.map((year) =>
      renderAchievementYear(year, records.filter((record) => Number(record.year) === year))
    ).join(""));
  } catch (error) {
    console.error("活動実績の取得に失敗しました:", error);
    status.hidden = false;
    status.innerHTML = "<p>活動実績を取得できませんでした。時間をおいて再度アクセスしてください。</p>";
    const loader = status.querySelector(".achievements-loader");
    if (loader) loader.remove();
  }
}

/* -----------------------------
   INIT + MONTH CHANGE REFRESH
----------------------------- */

document.addEventListener("DOMContentLoaded", () => {
  loadUpcomingEvents();
  loadMonthlyBirthdays();
  loadAchievements();

  let monthKey = "";
  const refreshMonth = () => {
    const today = getJapanDate();
    const nextKey = `${today.year}-${today.month}`;
    if (monthKey && monthKey !== nextKey) loadMonthlyBirthdays();
    monthKey = nextKey;
  };

  refreshMonth();
  window.setInterval(refreshMonth, 60 * 1000);
});
