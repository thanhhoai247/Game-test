"use strict";
/* Dựng tranh: node dung.js xem <ra.png> <câu...>   xem thử
                node dung.js tranh <thư mục tạm> [phần] [tổng]   xuất các lớp ảnh (rồi chạy ghep.py)
                node dung.js hinh <thư mục ra>   xuất hình giao diện (biểu tượng, logo, nền) */
const { chromium } = require("playwright"), fs = require("fs"), path = require("path");
const read = f => fs.readFileSync(path.join(__dirname, f), "utf8");
const SPR = {};
for (const f of fs.readdirSync(path.join(__dirname, "openmoji"))) if (f.endsWith(".svg")) {
  const e = f.slice(0, -4).split("-").map(h => String.fromCodePoint(parseInt(h, 16))).join("").replace(/\ufe0f/g, "");
  SPR[e] = fs.readFileSync(path.join(__dirname, "openmoji", f), "utf8").replace(/^[\s\S]*?<svg[^>]*>|<\/svg>\s*$/g, "").replace(/ id="[^"]*"/g, "").replace(/\s+/g, " ");
}
const fonts = `@font-face{font-family:Mali;font-weight:700;src:url(file://${path.resolve(__dirname, "../fonts/mali-vietnamese-700-normal.woff2")});unicode-range:U+0102-0103,U+0110-0111,U+0128-0129,U+0168-0169,U+01A0-01A1,U+01AF-01B0,U+0300-0309,U+0323,U+1EA0-1EF9}@font-face{font-family:Mali;font-weight:700;src:url(file://${path.resolve(__dirname, "../fonts/mali-latin-700-normal.woff2")});unicode-range:U+0000-00FF}`;
const filters = `<filter id="toon" x="-20%" y="-20%" width="140%" height="140%"><feOffset in="SourceAlpha" dx="-3.4" dy="-3" result="o"/><feComposite in="SourceAlpha" in2="o" operator="out" result="c"/><feFlood flood-color="#3a2013" flood-opacity=".2"/><feComposite in2="c" operator="in" result="s"/><feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="s"/></feMerge></filter>
<filter id="ink" filterUnits="userSpaceOnUse" x="-20" y="-20" width="440" height="290" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency=".022" numOctaves="1" seed="4" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="5" xChannelSelector="R" yChannelSelector="G" result="w"/><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="3" seed="9"/><feColorMatrix values="0 0 0 0 .3  0 0 0 0 .17  0 0 0 0 .08  .8 0 0 0 -.36" result="g"/><feComposite in="g" in2="w" operator="in" result="gr"/><feMerge><feMergeNode in="w"/><feMergeNode in="gr"/></feMerge></filter>`;
const filters2 = filters.slice(filters.indexOf('<filter id="ink"')).replace('id="ink"', 'id="inkto"').replace('x="-20" y="-20" width="440" height="290"', 'x="-20" y="-20" width="1240" height="800"');
const shell = `<!DOCTYPE html><meta charset=utf-8><style>${fonts} body{margin:0;background:transparent}</style><svg width=0 height=0 style="position:absolute"><defs>${filters}${filters2}</defs></svg><div id=v></div><span style="font:700 20px Mali;opacity:0;position:absolute">aĐữ</span><script>const SPR=${JSON.stringify(SPR)};${read("but.js")};${read("canh.js")};${read("hinh.js")};Object.assign(window,{TRANH,HINH})</script>`;
(async () => {
  const [, , mode, out, ...rest] = process.argv, b = await chromium.launch(), tmp = path.join(require("os").tmpdir(), `ve-${process.pid}.html`);
  fs.writeFileSync(tmp, shell);
  const p = await b.newPage({ viewport: { width: mode === "xem" ? 1640 : 460, height: mode === "xem" ? 700 : 310 }, deviceScaleFactor: mode === "xem" ? 1 : 2 });
  p.on("pageerror", e => console.log("LỖI", e.message));
  await p.goto("file://" + tmp); await p.evaluate(() => document.fonts.ready);
  if (mode === "xem") {
    const all = await p.evaluate(() => Object.keys(TRANH)), want = rest.length === 1 && /^\d+-\d+$/.test(rest[0]) ? all.slice(...rest[0].split("-").map(Number)) : rest.length ? rest : all;
    const bad = await p.evaluate(w => { const bad = []; document.body.style.background = "#fff"; v.innerHTML = `<div style="display:grid;grid-template-columns:repeat(${w.length<5?2:4},1fr);gap:6px;font:700 14px Mali">` + w.map(k => { let h = ""; try { h = TRANH[k](); } catch (e) { bad.push(k + ": " + e.message); } return `<div><svg viewBox="0 0 400 250" style="display:block;width:100%"><g filter="url(#ink)">${h}</g></svg>${k}</div>`; }).join("") + "</div>"; return bad; }, want);
    if (bad.length) console.log("LỖI", bad); await p.screenshot({ path: out, fullPage: true }); console.log(out, want.length);
  } else if (mode === "hinh") {
    for (const [k, w, h, z] of await p.evaluate(() => Object.entries(HINH).map(([k, x]) => [k, x.w, x.h, x.z]))) {
      await p.setViewportSize({ width: Math.round(w * z), height: Math.round(h * z) });
      await p.evaluate(([k, w, h, z]) => { v.innerHTML = `<svg viewBox="0 0 ${w} ${h}" width="${w * z}" height="${h * z}" style="display:block"><g filter="url(#${w > 440 ? "inkto" : "ink"})">${HINH[k].g()}</g></svg>`; }, [k, w, h, z]);
      await p.screenshot({ path: `${out}/${k}.png`, omitBackground: true });
    }
  } else {
    // Tách cảnh thành lớp: phần tĩnh liền nhau gộp một lớp, mỗi phần động một lớp. Khung chừa lề 30.
    const [i, n] = [+(rest[0] || 0), +(rest[1] || 1)], keys = (await p.evaluate(() => Object.keys(TRANH))).filter((_, k) => k % n === i), info = {};
    for (const k of keys) {
      const list = await p.evaluate(k => { const s = document.createElementNS("http://www.w3.org/2000/svg", "svg"); s.innerHTML = TRANH[k](); window.L = []; for (const c of [...s.children]) { const a = c.dataset?.a, last = L.at(-1); if (a || !last || last.a) L.push({ a: a || "", d: c.dataset?.d || 0, h: c.outerHTML }); else last.h += c.outerHTML; } return L.map(x => [x.a, +x.d]); }, k);
      info[k] = list;
      for (let j = 0; j < list.length; j++) {
        await p.evaluate(j => { v.innerHTML = `<svg viewBox="-30 -30 460 310" width="460" height="310" style="display:block"><g filter="url(#ink)">${L[j].h}</g></svg>`; }, j);
        await p.screenshot({ path: `${out}/${keys.indexOf(k) * n + i}-${j}.png`, omitBackground: true });
      }
    }
    fs.writeFileSync(`${out}/lop-${i}.json`, JSON.stringify(Object.entries(info).map(([k, l], q) => [q * n + i, k, l])));
    console.log("xong phần", i, keys.length);
  }
  await b.close(); fs.unlinkSync(tmp);
})();
