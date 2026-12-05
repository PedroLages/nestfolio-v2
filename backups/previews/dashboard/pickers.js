"use strict";

const accountPicker = byId("account-picker");
const datePicker = byId("date-picker");
const firstFixture = "10-22";
const lastFixture = "11-30";
const dateInputLabel = day => day ? dayLabel(day, true) : "";
let accountDraft;
let dateDraft;

function openPicker(dialog, trigger) {
  const box = trigger.getBoundingClientRect();
  const width = dialog === accountPicker ? 334 : 375;
  dialog.style.setProperty("--picker-top", `${box.bottom + 8}px`);
  dialog.style.setProperty("--picker-left", `${Math.max(12, Math.min(box.right - width, innerWidth - width - 12))}px`);
  trigger.setAttribute("aria-expanded", "true");
  dialog.showModal();
}

for (const [dialog, trigger] of [[accountPicker, byId("scope")], [datePicker, byId("date")]]) {
  dialog.addEventListener("close", () => {
    if (dialog.open) return;
    trigger.setAttribute("aria-expanded", "false");
    trigger.focus({ preventScroll: true });
  });
  dialog.addEventListener("click", event => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
  });
}

byId("scope").addEventListener("click", () => {
  accountDraft = { ids: new Set(state.accounts), to: state.to };
  const choices = [...new Set([...dates, state.to])].sort().reverse();
  accountPicker.innerHTML = `<header class="picker-header"><h2 id="accounts-title">Accounts</h2><button class="close" type="button" data-account-cancel aria-label="Close account picker">${icon("close")}</button></header>
    <div class="account-pickers"><label class="sr-only" for="account-search">Search accounts</label><input id="account-search" type="search" placeholder="Search accounts" autocomplete="off">
    <label class="account-asof">As of <select id="account-date">${choices.map(day => `<option value="${day}" ${day === state.to ? "selected" : ""}>${dayLabel(day)}</option>`).join("")}</select></label></div>
    <div id="account-options"></div>
    <footer class="picker-footer"><div id="account-subtotal" aria-live="polite"></div><div class="picker-actions"><button type="button" class="link-button" data-account-cancel>Cancel</button><button type="button" id="account-apply" class="action primary">Apply</button></div></footer>`;
  showAccountOptions();
  openPicker(accountPicker, byId("scope"));
  if (innerWidth > 580) byId("account-search").focus({ preventScroll: true });
});

function visibleAccounts() {
  const query = byId("account-search").value.trim().toLowerCase();
  return accounts.filter(account => `${account.name} ${account.group}`.toLowerCase().includes(query));
}

function showAccountOptions() {
  const visible = visibleAccounts();
  const searching = !!byId("account-search").value.trim();
  const groups = [...new Set(visible.map(account => account.group))];
  byId("account-options").innerHTML = `${visible.length ? `<label class="select-all"><input id="select-visible" type="checkbox">${searching ? "Select visible accounts" : "Select all"}</label>` : ""}
    ${searching ? '<p class="search-hint subtle" id="outside-search" aria-live="polite"></p>' : ""}
    ${groups.map(group => `<fieldset class="account-group"><legend>${group}</legend>
      ${visible.filter(account => account.group === group).map(account => {
        const data = valuation(accountDraft.to, [account.id]);
        return `<label class="account-option"><input type="checkbox" data-account="${account.id}"><span>${account.name}</span><span class="account-amount">${money(data.subtotal)}
          ${!data.complete && data.subtotal !== null ? '<small>Partial</small>' : ""}</span></label>`;
      }).join("")}</fieldset>`).join("")}
    ${!visible.length ? '<div class="no-matches"><p>No matching accounts</p><button class="action" id="clear-account-search">Clear search</button></div>' : ""}`;
  updateAccountDraft();
}

function updateAccountDraft() {
  const visible = visibleAccounts();
  const { ids, to } = accountDraft;
  const count = visible.filter(account => ids.has(account.id)).length;
  const selectVisible = byId("select-visible");
  if (selectVisible) {
    selectVisible.checked = count === visible.length;
    selectVisible.indeterminate = count > 0 && count < visible.length;
  }
  accountPicker.querySelectorAll("[data-account]").forEach(box => { box.checked = ids.has(box.dataset.account); });
  if (byId("outside-search")) byId("outside-search").textContent = `${ids.size - count} selected outside this search`;
  const data = valuation(to, [...ids]);
  byId("account-subtotal").innerHTML = `<strong>${ids.size ? `${data.complete ? "Selected" : data.subtotal !== null ? "Partial subtotal" : "Selected value"} ${money(data.subtotal)}` : "Select an account"}</strong>
    <small>${ids.size} of ${accounts.length} accounts · As of ${dayLabel(to)}</small>`;
  byId("account-apply").disabled = !ids.size || (ids.size === state.accounts.length && state.accounts.every(id => ids.has(id)) && to === state.to);
}

accountPicker.addEventListener("input", event => {
  if (event.target.id === "account-search") showAccountOptions();
});
accountPicker.addEventListener("change", event => {
  const { id, checked, dataset, value } = event.target;
  if (id === "account-date") {
    accountDraft.to = value;
    showAccountOptions();
    return;
  }
  const ids = id === "select-visible" ? visibleAccounts().map(account => account.id) : [dataset.account];
  ids.forEach(account => checked ? accountDraft.ids.add(account) : accountDraft.ids.delete(account));
  updateAccountDraft();
});
accountPicker.addEventListener("click", event => {
  const button = event.target.closest("button");
  if (!button) return;
  if (button.hasAttribute("data-account-cancel")) accountPicker.close();
  if (button.id === "clear-account-search") {
    byId("account-search").value = "";
    showAccountOptions();
    byId("account-search").focus();
  }
  if (button.id === "account-apply") {
    const { ids, to } = accountDraft;
    accountPicker.close();
    applyReview({ accounts: accounts.filter(account => ids.has(account.id)).map(account => account.id), from: to < state.from ? to : state.from, to });
  }
});

const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function parseDate(value) {
  const iso = /^(2026)-(\d{2})-(\d{2})$/.exec(value.trim());
  const typed = /^(\d{1,2})\s+([a-z]{3})\s+2026$/i.exec(value.trim());
  const month = iso ? Number(iso[2]) : months.findIndex(name => name.toLowerCase() === typed?.[2].toLowerCase()) + 1;
  const date = Number(iso?.[3] ?? typed?.[1]);
  if (month < 1 || month > 12 || !date || date > new Date(Date.UTC(2026, month, 0)).getUTCDate()) return null;
  return `${String(month).padStart(2, "0")}-${String(date).padStart(2, "0")}`;
}

byId("date").addEventListener("click", () => {
  dateDraft = { month: Number(state.to.slice(0, 2)), pending: null };
  datePicker.innerHTML = `<header class="picker-header"><h2 id="range-title">Custom date range</h2><button class="close" type="button" data-date-cancel aria-label="Close date picker">${icon("close")}</button></header>
    <div class="date-fields">
      <label>From <input id="date-from" type="text" value="${dateInputLabel(state.from)}" placeholder="22 Oct 2026" autocomplete="off" aria-describedby="range-help range-error"></label>
      <label>To <input id="date-to" type="text" value="${dateInputLabel(state.to)}" placeholder="19 Nov 2026" autocomplete="off" aria-describedby="range-help range-error"></label>
    </div>
    <p id="range-help" class="subtle">22 Oct–30 Nov 2026 · Use DD Mon YYYY or YYYY-MM-DD</p>
    <div class="month-nav"><button type="button" class="close previous-month" data-month="-1" aria-label="Previous month">${icon("chevron")}</button><strong id="month-label" aria-live="polite"></strong><button type="button" class="close" data-month="1" aria-label="Next month">${icon("chevron")}</button></div>
    <div class="weekdays" aria-hidden="true">${["M", "T", "W", "T", "F", "S", "S"].map(name => `<span>${name}</span>`).join("")}</div>
    <div class="calendar" role="group" aria-labelledby="month-label"></div>
    <p id="range-error" class="range-error" aria-live="polite"></p>
    <footer class="picker-footer"><button type="button" class="action" data-date-cancel>Cancel</button><button type="button" id="range-apply" class="action primary">Apply range</button></footer>`;
  showCalendar();
  openPicker(datePicker, byId("date"));
  if (innerWidth > 580) byId("date-from").focus({ preventScroll: true });
});

function readDraftRange() {
  return { from: parseDate(byId("date-from").value), to: parseDate(byId("date-to").value) };
}

function showCalendar(focusDay) {
  const { month } = dateDraft;
  const { from, to } = readDraftRange();
  const fromValid = from && from >= firstFixture && from <= lastFixture;
  const toValid = to && to >= firstFixture && to <= lastFixture;
  const reversed = fromValid && toValid && from > to;
  const valid = fromValid && toValid && !reversed;
  byId("date-from").setAttribute("aria-invalid", String(!fromValid || reversed));
  byId("date-to").setAttribute("aria-invalid", String(!toValid || reversed));
  byId("range-apply").disabled = !valid;
  byId("range-error").textContent = dateDraft.pending ? "Choose an end date."
    : !from || !to ? "Enter valid From and To dates."
    : !fromValid || !toValid ? "Use dates from 22 Oct through 30 Nov 2026."
    : reversed ? "From must be on or before To."
    : !hasDate(to) ? "No valuation fixture for this closing date." : "";
  byId("month-label").textContent = `${month === 10 ? "October" : "November"} 2026`;
  datePicker.querySelector('[data-month="-1"]').disabled = month === 10;
  datePicker.querySelector('[data-month="1"]').disabled = month === 11;
  const start = (new Date(Date.UTC(2026, month - 1, 1)).getUTCDay() + 6) % 7;
  const end = new Date(Date.UTC(2026, month, 0)).getUTCDate();
  const cells = Array.from({ length: Math.ceil((start + end) / 7) * 7 }, (_, index) => {
    const day = index - start + 1;
    if (day < 1 || day > end) return '<span class="calendar-blank" aria-hidden="true">–</span>';
    const key = `${month}-${String(day).padStart(2, "0")}`;
    const inRange = valid && key >= from && key <= to;
    const endpoint = key === from || key === to;
    const label = key === from && key === to ? "range start and end" : key === from ? "range start" : key === to ? "range end" : inRange ? "in range" : "";
    const flags = [inRange && "in-range", endpoint && "endpoint", key === from && "range-start", key === to && "range-end"].filter(Boolean).join(" ");
    return `<div class="calendar-cell ${flags}"><button type="button" data-calendar-day="${key}" aria-label="${dayLabel(key, true)}${label ? `, ${label}` : ""}" ${key < firstFixture || key > lastFixture ? "disabled" : ""}>${day}</button></div>`;
  });
  datePicker.querySelector(".calendar").innerHTML = cells.join("");
  if (focusDay) datePicker.querySelector(`[data-calendar-day="${focusDay}"]`)?.focus({ preventScroll: true });
}

datePicker.addEventListener("input", event => {
  if (!event.target.matches(".date-fields input")) return;
  dateDraft.pending = null;
  const value = parseDate(event.target.value);
  if (value && value >= firstFixture && value <= lastFixture) dateDraft.month = Number(value.slice(0, 2));
  showCalendar();
});
datePicker.addEventListener("click", event => {
  const button = event.target.closest("button");
  if (!button) return;
  const { month, calendarDay } = button.dataset;
  if (button.hasAttribute("data-date-cancel")) datePicker.close();
  if (month) {
    dateDraft.month += Number(month);
    showCalendar();
    datePicker.querySelector(`[data-month="${-Number(month)}"]`).focus({ preventScroll: true });
  }
  if (calendarDay) {
    if (dateDraft.pending) {
      const [from, to] = [dateDraft.pending, calendarDay].sort();
      byId("date-from").value = dateInputLabel(from);
      byId("date-to").value = dateInputLabel(to);
      dateDraft.pending = null;
    } else {
      byId("date-from").value = dateInputLabel(calendarDay);
      byId("date-to").value = "";
      dateDraft.pending = calendarDay;
    }
    showCalendar(calendarDay);
  }
  if (button.id === "range-apply") {
    datePicker.close();
    applyReview(readDraftRange());
  }
});
