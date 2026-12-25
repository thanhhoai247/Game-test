"use strict";
/* Nhạc nền và hiệu ứng âm thanh, tạo trực tiếp bằng Web Audio (giai điệu tự soạn, không dùng file nhạc). */
(() => {
  let ac, musicBus, fxBus, timer = 0, step = 0, nextAt = 0, musicOn = true, fxOn = true, wanted = false;
  const hz = m => 440 * 2 ** ((m - 69) / 12);
  const EIGHTH = 60 / 116 / 2;

  // 16 ô nhịp, mỗi ô 8 móc đơn. Số là nốt MIDI, 0 là nghỉ.
  const TUNE = [
    [76, 0, 79, 0, 84, 83, 79, 0], [81, 0, 79, 76, 72, 0, 74, 0], [77, 0, 81, 0, 84, 0, 81, 79], [79, 0, 74, 76, 74, 0, 0, 0],
    [76, 0, 79, 0, 84, 83, 79, 0], [81, 0, 84, 0, 88, 86, 84, 0], [86, 84, 81, 0, 77, 0, 81, 0], [79, 77, 74, 71, 72, 0, 0, 0],
    [81, 81, 0, 84, 81, 0, 77, 0], [79, 79, 0, 83, 79, 0, 74, 0], [76, 0, 79, 83, 0, 79, 76, 0], [81, 0, 76, 0, 72, 0, 0, 0],
    [77, 0, 77, 81, 84, 0, 81, 0], [83, 0, 79, 0, 86, 0, 83, 0], [84, 0, 79, 0, 76, 79, 84, 0], [84, 0, 0, 79, 84, 0, 0, 0]];
  const C = [48, 64, 67, 72], Am = [45, 60, 64, 69], F = [41, 60, 65, 69], G = [43, 59, 62, 67], Dm = [50, 62, 65, 69], Em = [40, 59, 64, 67];
  const CHORDS = [C, Am, F, G, C, Am, Dm, G, F, G, Em, Am, F, G, C, C];

  function init() {
    if (ac) return ac.resume();
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ac = new AC();
    const out = ac.createDynamicsCompressor(); out.connect(ac.destination);
    musicBus = ac.createGain(); musicBus.gain.value = .45; musicBus.connect(out);
    fxBus = ac.createGain(); fxBus.gain.value = .6; fxBus.connect(out);
    return ac.resume();
  }
  // Một nốt: loại sóng, cao độ, thời điểm, độ dài, âm lượng
  function note(bus, type, f, t, len, vol, slide) {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + len);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + len);
    o.connect(g).connect(bus); o.start(t); o.stop(t + len + .02);
  }
  let hiss;
  function shaker(t, vol) {
    if (!hiss) { hiss = ac.createBuffer(1, ac.sampleRate * .06, ac.sampleRate); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 2; }
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = hiss; f.type = "highpass"; f.frequency.value = 6000; g.gain.value = vol;
    s.connect(f).connect(g).connect(musicBus); s.start(t);
  }
  const bell = (m, t, v) => { note(musicBus, "sine", hz(m), t, .55, v); note(musicBus, "sine", hz(m) * 4, t, .12, v * .28); note(musicBus, "triangle", hz(m), t, .22, v * .4); };
  function schedule() {
    // Tab bị treo lâu thì bỏ qua phần đã lỡ
    if (nextAt < ac.currentTime - .2) nextAt = ac.currentTime + .05;
    while (nextAt < ac.currentTime + .25) {
      const bar = step >> 3 & 15, e = step & 7, ch = CHORDS[bar], t = nextAt + (e % 2 ? EIGHTH * .16 : 0);
      if (TUNE[bar][e]) bell(TUNE[bar][e], t, .34);
      if (e === 0 || e === 4) note(musicBus, "triangle", hz(ch[0] - (e ? 5 : 0) + (e ? 12 : 0)), t, .42, .4);
      if (e === 2 || e === 6) ch.slice(1).forEach((m, i) => note(musicBus, "triangle", hz(m), t + i * .012, .2, .13));
      if (e === 5) note(musicBus, "triangle", hz(ch[2]), t, .14, .09);
      shaker(t, e % 4 === 2 ? .22 : .08);
      if (e === 0 || e === 3) note(musicBus, "sine", 130, t, .13, .42, 48);
      step++; nextAt += EIGHTH;
    }
  }
  function sync() {
    const run = ac && wanted && musicOn && !document.hidden;
    if (run && !timer) { nextAt = ac.currentTime + .06; schedule(); timer = setInterval(schedule, 60); }
    if (!run && timer) { clearInterval(timer); timer = 0; }
  }
  document.addEventListener("visibilitychange", sync);

  const FX = {
    tap: t => note(fxBus, "sine", 620, t, .07, .25, 880),
    back: t => note(fxBus, "sine", 520, t, .08, .22, 330),
    hint: t => [76, 81, 88].forEach((m, i) => note(fxBus, "sine", hz(m), t + i * .06, .3, .25)),
    good: t => [72, 76, 79, 84, 88].forEach((m, i) => { note(fxBus, "triangle", hz(m), t + i * .075, .35, .4); note(fxBus, "sine", hz(m + 12), t + i * .075, .3, .14); }),
    bad: t => [58, 54].forEach((m, i) => note(fxBus, "triangle", hz(m), t + i * .14, .22, .45)),
    tick: t => note(fxBus, "square", 1250, t, .035, .1),
    time: t => [79, 75, 71, 67].forEach((m, i) => note(fxBus, "triangle", hz(m), t + i * .13, .3, .4)),
    win: t => [72, 72, 72, 76, 79, 76, 79, 84].forEach((m, i) => note(fxBus, "triangle", hz(m), t + [0, .12, .24, .36, .54, .72, .84, .98][i], i === 7 ? .9 : .3, .4)),
  };
  window.Sound = {
    unlock: init,
    play(on) { wanted = on; if (on) { init(); if (!timer) step = 0; } sync(); },
    music(on) { musicOn = on; if (on) init(); sync(); },
    effects(on) { fxOn = on; },
    fx(name) { if (ac && fxOn) FX[name](ac.currentTime + .01); },
    get playing() { return !!timer; },
  };
})();
