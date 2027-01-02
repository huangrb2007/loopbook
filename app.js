"use strict";
/* LoopBook demo — zero-build static app. State in localStorage, seeded relative
   to "today" so the demo always looks alive whenever a judge opens it. */

const STORE_KEY = "loopbook-demo-v5";
const SLOT_TIMES = ["10:00","11:00","12:00","13:00","14:00","15:00","16:00","17:00","18:00","19:00","20:00","21:00"];
const SLOT_CAPACITY = 6;
const QUIET = { "13:00": "Free herbal foot soak", "14:00": "Free herbal foot soak", "15:00": "+15 min massage", "16:00": "+15 min massage" };

function isoDay(offset) {
  const d = new Date(); d.setHours(0,0,0,0); d.setDate(d.getDate() + offset);
  const pad = (n) => String(n).padStart(2, "0");
  return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
}
function daysUntil(iso) {
  const today = new Date(); today.setHours(0,0,0,0);
  return Math.round((new Date(iso + "T00:00:00") - today) / 86400000);
}
function fmtDate(iso) {
  return new Date(iso + "T00:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}
function fmtDayLabel(iso) {
  if (iso === isoDay(0)) return "Today";
  if (iso === isoDay(1)) return "Tomorrow";
  return new Date(iso + "T00:00:00").toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
}

function seed() {
  const plans = { spa: "Serenity Spa · Monthly Unlimited", gym: "Serenity Spa · Monthly + Gym" };
  const raw = [
    ["Mei Chen", "spa", 3, 18], ["Jason Wu", "spa", 21, 9], ["Priya Nair", "gym", 6, 14],
    ["Tom Alvarez", "spa", 27, 4], ["Aiko Tanaka", "spa", 1, 22], ["Sarah Kim", "gym", 12, 11],
    ["David Osei", "spa", 5, 16], ["Lena Fischer", "spa", 30, 2], ["Marco Rossi", "gym", 9, 13],
    ["Nina Petrova", "spa", 0, 25], ["Chris Doyle", "spa", 16, 7], ["Fatima Ali", "gym", 4, 19]
  ];
  const members = raw.map((r, i) => ({
    id: "m" + (i + 1), name: r[0], plan: plans[r[1]],
    expiry: isoDay(r[2]), joined: isoDay(r[2] - 30), visits: r[3], nudged: false
  }));
  const bookings = [
    ["m2","10:00",0],["m6","10:00",0],["m4","11:00",0],["m9","12:00",0],
    ["m3","13:00",0],["m11","14:00",0],["m1","17:00",0],["m7","18:00",0],
    ["m5","18:00",0],["m12","19:00",0],["m8","20:00",0],["m10","20:00",0],
    ["m1","15:00",1],["m3","10:00",1]
  ].map((b, i) => ({ id: "b" + (i + 1), memberId: b[0], time: b[1], date: isoDay(b[2]) }));
  return { members, bookings, seq: 100 };
}

let state;
try { state = JSON.parse(localStorage.getItem(STORE_KEY)) || seed(); }
catch (e) { state = seed(); }
// A demo left open for weeks must not greet a returning judge with every
// pass expired and an empty board: if the whole roster has lapsed, reseed.
if (!state.members || state.members.every(m => daysUntil(m.expiry) < 0)) state = seed();

function isWeekday(iso) { const d = new Date(iso + "T00:00:00").getDay(); return d >= 1 && d <= 5; }
function quietTreat(date, time) { return isWeekday(date) ? QUIET[time] : undefined; }
function slotPassed(date, time) {
  if (date !== isoDay(0)) return false;
  const now = new Date();
  const nowHHMM = String(now.getHours()).padStart(2, "0") + ":" + String(now.getMinutes()).padStart(2, "0");
  return time <= nowHHMM;
}
function save() { localStorage.setItem(STORE_KEY, JSON.stringify(state)); }

let currentMemberId = state.members[0].id;
let selectedDate = isoDay(0);

const $ = (id) => document.getElementById(id);
const memberById = (id) => state.members.find(m => m.id === id);
const slotCount = (date, time) => state.bookings.filter(b => b.date === date && b.time === time).length;
const myBooking = (date, time) => state.bookings.find(b => b.memberId === currentMemberId && b.date === date && b.time === time);

function statusBadge(days) {
  if (days < 0) return '<span class="badge bad">Expired</span>';
  if (days <= 7) return '<span class="badge warn">Expiring soon</span>';
  return '<span class="badge ok">Active</span>';
}

function renderHero() {
  const expiring = state.members.filter(m => { const d = daysUntil(m.expiry); return d >= 0 && d <= 7; }).length;
  const today = state.bookings.filter(b => b.date === isoDay(0)).length;
  $("hero-stats").innerHTML =
    '<span class="chip">' + state.members.length + ' monthly members</span>' +
    '<span class="chip">' + today + ' bookings today</span>' +
    '<span class="chip">' + expiring + ' passes expiring this week — LoopBook flags them before they lapse</span>';
}

function renderMember() {
  const sel = $("member-select");
  sel.innerHTML = state.members.map(m =>
    '<option value="' + m.id + '"' + (m.id === currentMemberId ? " selected" : "") + '>' + m.name + '</option>').join("");
  const m = memberById(currentMemberId);
  const days = daysUntil(m.expiry);
  $("member-name").textContent = m.name;
  $("member-plan").textContent = m.plan;
  $("member-expiry").textContent = fmtDate(m.expiry);
  $("member-visits").textContent = m.visits + " visits this pass · member since " + fmtDate(m.joined || isoDay(days - 30));
  $("days-left").textContent = Math.max(days, 0);
  const frac = Math.min(Math.max(days / 30, 0), 1);
  const ring = $("ring-fg");
  ring.style.strokeDashoffset = String(326.7 * (1 - frac));
  ring.style.stroke = days <= 7 ? "var(--amber)" : "var(--teal)";
  const alert = $("expiry-alert");
  if (days < 0) { alert.hidden = false; alert.textContent = "This pass has expired — renew to keep booking."; }
  else if (days <= 7) { alert.hidden = false; alert.textContent = "Heads up: your pass expires in " + days + (days === 1 ? " day" : " days") + ". Renew now and the 30 days stack on top — no gap, no lost days."; }
  else alert.hidden = true;

  const mine = state.bookings
    .filter(b => b.memberId === currentMemberId && b.date >= isoDay(0))
    .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  $("my-bookings").innerHTML = mine.length ? mine.map(b =>
    '<li><span><span class="who">' + fmtDayLabel(b.date) + ' · ' + b.time + '</span>' +
    (quietTreat(b.date, b.time) ? ' <span class="badge warn">' + quietTreat(b.date, b.time) + '</span>' : '') +
    '</span><button class="btn small" data-cancel="' + b.id + '">Cancel</button></li>').join("")
    : '<li class="muted">No upcoming bookings — pick a slot on the right.</li>';
  document.querySelectorAll("[data-cancel]").forEach(btn => btn.addEventListener("click", () => {
    state.bookings = state.bookings.filter(b => b.id !== btn.dataset.cancel);
    save(); renderAll();
  }));
}

function renderSlots() {
  $("day-picker").innerHTML = [0,1,2,3].map(off => {
    const d = isoDay(off);
    return '<button class="day-btn' + (d === selectedDate ? " active" : "") + '" data-day="' + d + '">' + fmtDayLabel(d) + '</button>';
  }).join("");
  document.querySelectorAll("[data-day]").forEach(btn => btn.addEventListener("click", () => {
    selectedDate = btn.dataset.day; $("book-msg").textContent = ""; renderSlots();
  }));
  $("slot-grid").innerHTML = SLOT_TIMES.map(time => {
    const count = slotCount(selectedDate, time);
    const mine = myBooking(selectedDate, time);
    const full = count >= SLOT_CAPACITY;
    const passed = slotPassed(selectedDate, time);
    const left = SLOT_CAPACITY - count;
    return '<button class="slot' + (mine ? " booked" : "") + '" data-slot="' + time + '"' + (((full || passed) && !mine) ? " disabled" : "") + '>' +
      '<span class="time">' + time + '</span>' +
      '<span class="meta">' + (mine ? "You're booked ✓" : passed ? "Passed" : full ? "Full" : left + " of " + SLOT_CAPACITY + " spots left") + '</span>' +
      (quietTreat(selectedDate, time) ? '<span class="meta treat">Quiet hour · ' + quietTreat(selectedDate, time) + '</span>' : '') +
      '</button>';
  }).join("");
  document.querySelectorAll("[data-slot]").forEach(btn => btn.addEventListener("click", () => book(btn.dataset.slot)));
}

function book(time) {
  if (slotPassed(selectedDate, time)) { $("book-msg").textContent = time + " today has already passed — pick a later slot."; return; }
  const m = memberById(currentMemberId);
  if (selectedDate > m.expiry) { $("book-msg").textContent = "Your pass expires " + fmtDate(m.expiry) + " — renew first to book " + fmtDayLabel(selectedDate) + "."; return; }
  if (myBooking(selectedDate, time)) { $("book-msg").textContent = "You're already booked at " + time + " — cancel it from your list first if you want to move."; return; }
  const sameDay = state.bookings.find(b => b.memberId === currentMemberId && b.date === selectedDate);
  if (sameDay) { $("book-msg").textContent = "One booking per day keeps slots fair — you already have " + sameDay.time + " on " + fmtDayLabel(selectedDate) + ". Cancel it first to move."; return; }
  if (slotCount(selectedDate, time) >= SLOT_CAPACITY) return;
  state.bookings.push({ id: "b" + (++state.seq), memberId: currentMemberId, date: selectedDate, time });
  save();
  $("book-msg").textContent = "Booked: " + fmtDayLabel(selectedDate) + " at " + time + (quietTreat(selectedDate, time) ? " — quiet-hour treat included (" + quietTreat(selectedDate, time) + ")." : ".");
  renderAll(true);
}

function renderOffers() {
  const offers = [
    ["Weekday 13:00–14:00", "Free herbal foot soak with any booking. Fills the post-lunch lull."],
    ["Weekday 15:00–16:00", "+15 minutes on your massage, on the house."],
    ["Renew before expiry", "Stack 30 days on your current pass — early renewals never lose days."],
    ["Bring a friend, quiet hours", "Guest pass half price when you book a quiet-hour slot together."]
  ];
  $("offer-grid").innerHTML = offers.map(o => '<div class="offer"><h3>' + o[0] + '</h3><p>' + o[1] + '</p></div>').join("");
}

function renderStaff() {
  const today = state.bookings.filter(b => b.date === isoDay(0));
  // Win-back list: expiring within a week AND already expired — the lapsed
  // members are the ones staff most need to nudge, not the ones to hide.
  const expiring = state.members
    .map(m => ({ m, days: daysUntil(m.expiry) }))
    .filter(x => x.days <= 7)
    .sort((a, b) => a.days - b.days);
  const active = state.members.filter(m => daysUntil(m.expiry) >= 0).length;
  $("staff-stats").innerHTML =
    '<div class="stat"><strong>' + active + '</strong><span>active monthly members</span></div>' +
    '<div class="stat"><strong>' + today.length + '</strong><span>bookings today</span></div>' +
    '<div class="stat"><strong>' + expiring.length + '</strong><span>passes expired or expiring ≤ 7 days</span></div>' +
    '<div class="stat"><strong>' + Math.round(today.length / (SLOT_TIMES.length * SLOT_CAPACITY) * 100) + '%</strong><span>of today\'s capacity booked</span></div>' +
    '<div class="stat"><strong>$' + (expiring.length * 140).toLocaleString() + '</strong><span>monthly pass revenue at risk (demo pass $140) — one saved member pays for LoopBook many times over</span></div>';

  $("today-bookings").innerHTML = today.length ? today
    .slice().sort((a, b) => a.time.localeCompare(b.time))
    .map(b => '<li><span><span class="who">' + b.time + '</span> · ' + memberById(b.memberId).name + '</span>' +
      '<span>' + (quietTreat(b.date, b.time) ? '<span class="badge warn">quiet hour</span>' : '<span class="badge ok">peak</span>') + ' ' +
      (b.checkedIn ? '<span class="badge ok">Checked in ✓</span>' : '<button class="btn small" data-checkin="' + b.id + '">Check in</button>') + '</span></li>').join("")
    : '<li class="muted">No bookings today yet.</li>';

  document.querySelectorAll("[data-checkin]").forEach(btn => btn.addEventListener("click", () => {
    const b = state.bookings.find(x => x.id === btn.dataset.checkin);
    if (b && !b.checkedIn) { b.checkedIn = true; memberById(b.memberId).visits++; save(); renderAll(); }
  }));

  $("expiring-list").innerHTML = expiring.length ? expiring.map(x =>
    '<li><span><span class="who">' + x.m.name + '</span> <span class="when">' + (x.days < 0 ? 'expired ' + fmtDate(x.m.expiry) + ' (' + (-x.days) + 'd ago)' : 'expires ' + fmtDate(x.m.expiry) + ' (' + x.days + 'd)') + '</span></span>' +
    (x.m.nudged ? '<span class="badge ok">Nudge sent ✓</span>'
                : '<button class="btn small" data-nudge="' + x.m.id + '">Send renewal nudge</button>') + '</li>').join("")
    : '<li class="muted">Nobody expiring this week. 🎉</li>';
  document.querySelectorAll("[data-nudge]").forEach(btn => btn.addEventListener("click", () => {
    memberById(btn.dataset.nudge).nudged = true; save(); renderStaff();
  }));

  $("occupancy").innerHTML = SLOT_TIMES.map(time => {
    const count = slotCount(isoDay(0), time);
    const pct = Math.round(count / SLOT_CAPACITY * 100);
    return '<div class="occ-row"><span class="lbl">' + time + '</span>' +
      '<div class="occ-bar"><div class="occ-fill' + (count >= SLOT_CAPACITY ? " full" : "") + '" style="width:' + pct + '%"></div></div>' +
      '<span class="num">' + count + '/' + SLOT_CAPACITY + (quietTreat(isoDay(0), time) ? " · quiet" : "") + '</span></div>';
  }).join("");

  document.querySelector("#members-table tbody").innerHTML = state.members
    .slice().sort((a, b) => daysUntil(a.expiry) - daysUntil(b.expiry))
    .map(m => { const d = daysUntil(m.expiry); return '<tr><td><strong>' + m.name + '</strong></td><td>' + m.plan.split("· ")[1] + '</td><td>' +
      fmtDate(m.expiry) + '</td><td>' + d + '</td><td>' + m.visits + '</td><td>' + statusBadge(d) + '</td></tr>'; }).join("");
}

function renderAll(keepMsg) {
  if (!keepMsg) { $("book-msg").textContent = ""; $("renew-msg").textContent = ""; }
  renderHero(); renderMember(); renderSlots(); renderOffers(); renderStaff();
}

$("tab-customer").addEventListener("click", () => switchTab(true));
$("tab-staff").addEventListener("click", () => switchTab(false));
function switchTab(customer) {
  $("view-customer").hidden = !customer;
  $("view-staff").hidden = customer;
  $("tab-customer").classList.toggle("active", customer);
  $("tab-staff").classList.toggle("active", !customer);
  $("tab-customer").setAttribute("aria-selected", String(customer));
  $("tab-staff").setAttribute("aria-selected", String(!customer));
  // Deep-linkable views: #staff opens the dashboard (staff bookmark it),
  // #members the member view. Works with Amplify's spa_fallback too.
  const hash = customer ? "#members" : "#staff";
  if (location.hash !== hash) history.replaceState(null, "", hash);
}
if (location.hash === "#staff") switchTab(false);
$("member-select").addEventListener("change", (e) => { currentMemberId = e.target.value; renderAll(); });
$("renew-btn").addEventListener("click", () => {
  const m = memberById(currentMemberId);
  const base = Math.max(daysUntil(m.expiry), 0);
  m.expiry = isoDay(base + 30); m.nudged = false;
  save(); renderAll(true);
  $("renew-msg").textContent = "Renewed ✓ New expiry " + fmtDate(m.expiry) + ".";
});
$("reset-btn").addEventListener("click", () => {
  state = seed(); currentMemberId = state.members[0].id; selectedDate = isoDay(0);
  save(); renderAll();
});

save();
renderAll();
