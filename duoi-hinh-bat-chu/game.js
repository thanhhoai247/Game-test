"use strict";
const ROUND = 10, TIMES = [15, 30, 60, 90, 120, 0], MIN_TIME = 5, MAX_TIME = 600;
const $ = id => document.getElementById(id);
const plain = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[đĐ]/g, "D").toUpperCase();
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const el = (tag, cls, props = {}) => Object.assign(document.createElement(tag), { className: cls }, props);
const icon = name => `hinh/${name}.webp`;
const inCat = cat => PUZZLES.map((p, i) => i).filter(i => cat === "all" || catOf(PUZZLES[i]) === cat);

let S = { home: true };                       // trạng thái lượt chơi
let perTime = load("dhbc-time", 60);          // giây cho mỗi câu, 0 = không giới hạn
let typing = load("dhbc-typing", false);      // true = gõ cả câu, false = ghép từng chữ
let musicOn = load("dhbc-music", true), fxOn = load("dhbc-fx", true);

// ---------- Lượt chơi ----------
function goHome() { S = { home: true }; Sound.play(false); render(); }

// Ưu tiên câu chưa gặp; hết câu mới thì trộn lại từ đầu
function newRound(cat) {
  const pool = inCat(cat), size = Math.min(ROUND, pool.length), key = "dhbc-seen-" + cat;
  let seen = load(key, []);
  const fresh = shuffle(pool.filter(i => !seen.includes(PUZZLES[i].a)));
  const old = shuffle(pool.filter(i => seen.includes(PUZZLES[i].a)));
  if (fresh.length < size) seen = [];
  const order = shuffle(fresh.concat(old).slice(0, size));
  save(key, seen.concat(order.map(i => PUZZLES[i].a)));
  S = { cat, order, n: 0, score: 0, log: [] };
  preload(order);
  Sound.play(true);
  newPuzzle();
}

// Tải sẵn hình của cả lượt để sang câu không bị chớp
function preload(order) {
  preload.keep = order.map(i => Object.assign(new Image(), { src: picOf(PUZZLES[i]) }));
}

function newPuzzle() {
  const letters = target().split(""), extra = "ABCDEGHIKLMNOPQRSTUVXY";
  const total = Math.max(14, letters.length + 3), tiles = letters.slice();
  while (tiles.length < total) tiles.push(extra[Math.floor(Math.random() * extra.length)]);
  Object.assign(S, { tiles: shuffle(tiles), slots: letters.map(() => null), locked: [], hints: 0, typed: "", miss: false, done: null, limit: perTime, left: perTime * 1000 });
  render(); focusType();
}

const puzzle = () => PUZZLES[S.order[S.n]];
const target = () => plain(puzzle().a).replace(/ /g, "");
const points = () => Math.max(1, 10 - 3 * S.hints);
const playing = () => !S.home && S.n < S.order.length && !S.done;

function finish(how) {
  S.done = how; S.log.push(how);
  if (how === "right") { S.score += points(); Sound.fx("good"); confetti(36); }
  else { S.slots = S.slots.map(() => null); S.locked = []; Sound.fx(how === "time" ? "time" : "back"); }
}
function check() {
  if (S.slots.every(x => x !== null)) {
    if (S.slots.map(i => S.tiles[i]).join("") === target()) finish("right"); else Sound.fx("bad");
  }
  render();
}
function place(tile) {
  const i = S.slots.indexOf(null);
  if (!playing() || i < 0 || S.slots.includes(tile)) return;
  S.slots[i] = tile; Sound.fx("tap"); check();
}
function remove(i) {
  if (!playing() || S.locked.includes(i) || S.slots[i] === null) return;
  S.slots[i] = null; Sound.fx("back"); render();
}
function clearAll() {
  if (!playing()) return;
  S.typed = ""; S.miss = false; focusType();
  S.slots = S.slots.map((v, i) => S.locked.includes(i) ? v : null); Sound.fx("back"); render();
}
function hint() {
  if (!playing()) return;
  const t = target(), i = S.slots.findIndex((v, k) => v === null || S.tiles[v] !== t[k]);
  if (i < 0) return;
  // Lấy một ô chữ đúng chưa dùng; nếu đã dùng hết thì gỡ khỏi ô chưa khóa
  let tile = S.tiles.findIndex((c, k) => c === t[i] && !S.slots.includes(k));
  if (tile < 0) tile = S.tiles.findIndex((c, k) => c === t[i] && !S.locked.includes(S.slots.indexOf(k)));
  const old = S.slots.indexOf(tile);
  if (old >= 0) S.slots[old] = null;
  S.slots[i] = tile; S.locked.push(i); S.hints++; Sound.fx("hint"); check();
}
// Gõ cả câu: có dấu hay không dấu, hoa hay thường, thừa thiếu dấu cách đều được
const bare = s => plain(s).replace(/[^A-Z0-9]/g, "");
function answer() {
  if (!playing() || !typing) return;
  if (!bare(S.typed)) return $("type").focus();
  if (bare(S.typed) === target()) { S.slots = target().split("").map((c, i, t) => sameTile(c, i, t)); finish("right"); }
  else { S.miss = true; Sound.fx("bad"); $("type").select(); }
  render();
}
// Ô chữ cho chữ cái thứ i của đáp án, để hiện đủ đáp án trên hàng ô
const sameTile = (c, i, t) => S.tiles.map((x, k) => x === c ? k : -1).filter(k => k >= 0)[t.slice(0, i).filter(x => x === c).length];
function setMode(on) {
  typing = on; save("dhbc-typing", on); Sound.unlock(); Sound.fx("tap"); drawModes();
  if (S.home || !playing()) return;
  S.slots = S.slots.map((v, i) => S.locked.includes(i) ? v : null); S.typed = ""; S.miss = false;
  render(); focusType();
}
// Chỉ tự đưa con trỏ vào ô gõ khi dùng chuột, để bàn phím điện thoại không bật lên che tranh
function focusType() { if (typing && playing() && matchMedia("(pointer:fine)").matches) $("type").focus({ preventScroll: true }); }
function drawModes() {
  document.querySelectorAll(".modes").forEach(box => box.replaceChildren(...[["Ghép từng chữ", false], ["Gõ cả câu", true]].map(([name, on]) => {
    const b = el("button", "chip", { type: "button", textContent: name, onclick: () => setMode(on) }); b.setAttribute("aria-pressed", typing === on); return b;
  })));
}
function skip() { if (playing()) { finish("skip"); render(); } }
function next() {
  if (S.home || !S.done) return;
  S.n++;
  if (S.n < S.order.length) newPuzzle();
  else { Sound.fx("win"); if (S.score >= S.order.length * 5) confetti(80); render(); }
}

// ---------- Đồng hồ ----------
const label = s => s ? s % 60 === 0 && s >= 60 ? `${s / 60} phút` : s > 99 ? `${Math.floor(s / 60)}p${s % 60}s` : `${s} giây` : "Không giới hạn";
let last = performance.now();
function tick() {
  const now = performance.now(), dt = now - last; last = now;
  if (!playing() || !S.limit || document.hidden || $("timebox").open) return;
  const before = Math.ceil(S.left / 1000);
  S.left = Math.max(0, S.left - dt);
  const sec = Math.ceil(S.left / 1000);
  if (sec !== before && sec <= 10 && sec > 0) Sound.fx("tick");
  if (S.left <= 0) { finish("time"); render(); } else drawClock();
}
setInterval(tick, 100);

function drawClock() {
  const sec = Math.ceil(S.left / 1000), k = S.limit ? S.left / (S.limit * 1000) : 1;
  $("clock-num").textContent = !S.limit ? "∞" : sec >= 100 ? `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}` : sec;
  $("clock-ring").style.strokeDashoffset = 1 - k;
  $("clock").classList.toggle("hurry", !!S.limit && sec <= 10 && !S.done);
}
// Bộ chọn giờ, dùng chung cho màn hình chính và hộp thoại lúc đang chơi
function setTime(s) {
  perTime = s; save("dhbc-time", s); Sound.unlock(); Sound.fx("tap");
  document.querySelectorAll(".times").forEach(drawTimes);
}
function drawTimes(box) {
  const step = d => { const b = el("button", "step", { type: "button", textContent: d < 0 ? "−" : "+", onclick: () => setTime(Math.min(MAX_TIME, Math.max(MIN_TIME, (perTime || 60) + d))) }); b.setAttribute("aria-label", d < 0 ? "Bớt 5 giây" : "Thêm 5 giây"); return b; };
  const fine = el("div", "fine");
  fine.append(step(-5), el("output", "", { textContent: label(perTime) }), step(5));
  const chips = el("div", "chips");
  chips.append(...TIMES.map(t => { const b = el("button", "chip", { type: "button", textContent: label(t), onclick: () => setTime(t) }); b.setAttribute("aria-pressed", t === perTime); return b; }));
  box.replaceChildren(chips, fine);
}

// ---------- Vẽ giao diện ----------
function render() {
  const ended = !S.home && S.n >= S.order.length;
  $("home").hidden = !S.home; $("play").hidden = S.home || ended; $("end").hidden = !ended;
  if (S.home) return drawHome();
  if (ended) return drawEnd();

  const p = puzzle(), words = p.a.split(" ");
  $("dots").replaceChildren(...S.order.map((_, i) => el("i", S.log[i] || (i === S.n ? "now" : ""))));
  $("num").textContent = `Câu ${S.n + 1}/${S.order.length}`;
  $("score").textContent = S.score;
  $("cat").textContent = CATS[S.cat].name;
  if ($("pic").dataset.a !== p.a) { $("pic").dataset.a = p.a; $("pic").innerHTML = scene(p); }
  const c = CATS[catOf(p)];
  $("ask").textContent = p.c === "tn" && p.kind ? `Đây là câu ${p.kind.toLowerCase()} nào?` : c.ask;
  $("kind").textContent = `${p.kind || c.label}, ${words.length} tiếng`;
  drawClock();

  let k = 0;
  const full = S.slots.every(x => x !== null);
  $("slots").replaceChildren(...words.map(w => {
    const box = el("div", "word");
    for (let c = 0; c < plain(w).length; c++, k++) {
      const i = k, on = S.slots[i] !== null;
      const b = el("button", "slot" + (on ? " on" : "") + (S.locked.includes(i) ? " locked" : ""), { textContent: on ? S.tiles[S.slots[i]] : "", onclick: () => remove(i) });
      b.setAttribute("aria-label", on ? `Ô ${i + 1}: ${b.textContent}, bấm để gỡ` : `Ô ${i + 1} trống`);
      b.style.setProperty("--i", i);
      box.append(b);
    }
    return box;
  }));
  $("slots").className = S.done === "right" ? "right" : full && !S.done ? "wrong" : "";
  $("slots").hidden = !!S.done && S.done !== "right";
  $("msg").textContent = (full || S.miss) && !S.done ? "Chưa đúng rồi, thử lại nhé!" : "";
  $("tiles").replaceChildren(...S.tiles.map((ch, i) => el("button", "tile", { textContent: ch, disabled: S.slots.includes(i), onclick: () => place(i) })));
  $("tiles").hidden = !!S.done || typing; $("tools").hidden = $("modes").hidden = !!S.done;
  $("typebox").hidden = !!S.done || !typing; $("typebox").classList.toggle("miss", !!S.miss);
  $("desk").classList.toggle("typing", typing && !S.done);
  if ($("type").value !== (S.typed || "")) $("type").value = S.typed || "";
  $("result").hidden = !S.done;
  if (S.done) {
    const [img, say] = { right: ["dung", `Chính xác! +${points()} điểm`], skip: ["khongsao", "Không sao, đáp án là"], time: ["hetgio", "Hết giờ mất rồi! Đáp án là"] }[S.done];
    $("r-img").src = icon(img); $("r-say").textContent = say; $("r-answer").textContent = p.a; $("r-why").textContent = p.e;
    $("next").textContent = S.n + 1 < S.order.length ? "Câu tiếp theo" : "Xem kết quả";
  }
}

function drawHome() {
  $("cats").replaceChildren(...Object.entries(CATS).map(([id, c]) => {
    const b = el("button", "cat", { onclick: () => newRound(id) }), best = load("dhbc-best-" + id, 0);
    b.style.setProperty("--c", c.bg);
    b.innerHTML = `<img src="${icon(id)}" alt=""><b>${c.name}</b><small>${inCat(id).length} câu${best ? `, kỷ lục ${best}` : ""}</small>`;
    return b;
  }));
}

function drawEnd() {
  const key = "dhbc-best-" + S.cat, max = S.order.length * 10, best = S.oldBest ??= load(key, 0);
  if (S.score > best) save(key, S.score);
  const stars = S.score >= max * .8 ? 3 : S.score >= max * .5 ? 2 : S.score > 0 ? 1 : 0;
  $("e-img").src = icon(stars === 3 ? "cup" : stars === 2 ? "gioi" : "khongsao");
  $("e-title").textContent = S.score > best ? "Kỷ lục mới!" : ["Thử lại nhé!", "Cố thêm chút nữa!", "Giỏi quá!", "Xuất sắc!"][stars];
  $("e-stars").replaceChildren(...[0, 1, 2].map(i => el("img", i < stars ? "" : "off", { src: icon("sao"), alt: "" })));
  $("e-score").textContent = `${S.score}/${max}`;
  $("e-right").textContent = `Đoán đúng ${S.log.filter(x => x === "right").length}/${S.order.length} câu`;
  const missed = S.order.filter((_, i) => S.log[i] !== "right").map(i => PUZZLES[i].a);
  $("e-missed").hidden = !missed.length;
  $("e-list").replaceChildren(...missed.map(a => el("li", "", { textContent: a })));
}

function confetti(n) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const colors = ["#cf4632", "#f3cf55", "#4a9c97", "#83649c", "#93ad4c", "#e8a0a0"];
  for (let i = 0; i < n; i++) {
    const c = el("i", "bit"), x = Math.random() * 100;
    c.style.cssText = `left:${x}vw;background:${colors[i % 6]};width:${7 + i % 4 * 2}px;height:${11 + i % 3 * 3}px;border-radius:${i % 3 ? 3 : 50}px`;
    document.body.append(c);
    c.animate([{ transform: "translate(0,-30px) rotate(0)" }, { transform: `translate(${(Math.random() - .5) * 220}px,105vh) rotate(${500 + Math.random() * 700}deg)` }], { duration: 1700 + Math.random() * 1600, delay: Math.random() * 350, easing: "cubic-bezier(.3,.2,.7,1)", fill: "both" }).onfinish = () => c.remove();
  }
}

// ---------- Nút bấm ----------
$("hint").onclick = hint; $("clear").onclick = clearAll; $("skip").onclick = skip; $("next").onclick = next;
$("typebox").onsubmit = ev => { ev.preventDefault(); answer(); };
$("type").oninput = () => { S.typed = $("type").value; if (S.miss) { S.miss = false; render(); } };
$("again").onclick = () => newRound(S.cat);
$("quit").onclick = $("other").onclick = goHome;

function drawToggles() { $("music").setAttribute("aria-pressed", musicOn); $("fx").setAttribute("aria-pressed", fxOn); }
$("music").onclick = () => { musicOn = !musicOn; save("dhbc-music", musicOn); Sound.music(musicOn); if (musicOn && !S.home) Sound.play(true); drawToggles(); };
$("fx").onclick = () => { fxOn = !fxOn; save("dhbc-fx", fxOn); Sound.effects(fxOn); Sound.unlock(); Sound.fx("tap"); drawToggles(); };

let timeWas;
$("clock").onclick = () => { if (playing()) { timeWas = perTime; $("timebox").showModal(); } };
$("t-ok").onclick = () => $("timebox").close();
// Đổi giờ giữa chừng thì câu đang chơi được tính lại theo giờ mới
$("timebox").addEventListener("close", () => { if (playing() && perTime !== timeWas) { S.limit = perTime; S.left = perTime * 1000; drawClock(); } });

addEventListener("keydown", ev => {
  if (ev.ctrlKey || ev.metaKey || ev.altKey || S.home || $("timebox").open) return;
  if (ev.key === "Enter" && !ev.repeat && S.done && S.n < S.order.length) { ev.preventDefault(); next(); }
  else if (!playing()) return;
  else if (typing) { if (ev.key.length === 1 && bare(ev.key)) $("type").focus(); }
  else if (ev.key === "Backspace") {
    for (let i = S.slots.length - 1; i >= 0; i--) if (S.slots[i] !== null && !S.locked.includes(i)) { remove(i); break; }
  } else if (ev.key.length === 1) {
    const i = S.tiles.findIndex((c, k) => c === plain(ev.key) && !S.slots.includes(k));
    if (i >= 0) place(i);
  }
});
// Trình duyệt chỉ cho phát nhạc sau lần chạm đầu tiên
addEventListener("pointerdown", () => { if (!S.home && musicOn && !Sound.playing) Sound.play(true); });

// ---------- Khởi động ----------
Sound.music(musicOn); Sound.effects(fxOn);
drawToggles(); drawModes();
document.querySelectorAll(".times").forEach(drawTimes);
window.claude?.hot?.snapshot(() => S);
const start = saved => { if (saved?.order) S = saved; render(); };
if (window.claude?.hot?.ready) window.claude.hot.ready(start); else start(window.claude?.hot?.data);
