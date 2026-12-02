// 미니게임: 선택한 챔피언으로 맵을 돌아다니며 몬스터 처치 (탑다운 2D 생존)
(() => {
  const cv = document.getElementById("gcv"), ctx = cv.getContext("2d");
  const W = 960, H = 600, WORLD = { w: 2400, h: 1600 };
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const BODY = { A: "#ff7a45", P: "#8b7bff", M: "#e8c25a" };
  const SKILL = {
    "탱커": { name: "대지 강타", cd: 6, desc: "주변 적에게 큰 피해 + 기절" },
    "브루저": { name: "회전 베기", cd: 7, desc: "잠시 회전하며 주변 적을 베고 체력 회복" },
    "결투가": { name: "돌진 일격", cd: 4.5, desc: "이동 방향으로 돌진하며 경로의 적을 벰" },
    "원거리": { name: "일제 사격", cd: 5, desc: "사방으로 투사체 16발 발사" },
  };
  const MON = {
    slime: { hp: 28, spd: 70, r: 16, atk: 8, xp: 1, col: "#5bd17a" },
    bat:   { hp: 14, spd: 145, r: 12, atk: 6, xp: 1, col: "#b07cff" },
    golem: { hp: 140, spd: 48, r: 26, atk: 16, xp: 4, col: "#8d96a6" },
    boss:  { hp: 900, spd: 60, r: 44, atk: 26, xp: 25, col: "#ff4d5e" },
  };

  // 장식(풀, 돌, 꽃) — 한 번만 생성
  const rand = (a, b) => a + Math.random() * (b - a);
  const decor = Array.from({ length: 260 }, () => ({ x: rand(0, WORLD.w), y: rand(0, WORLD.h), k: Math.random(), s: rand(.6, 1.4) }));

  const keys = {};
  let G = null, champ = null, icon = null, raf = 0, last = 0, joy = null;

  const $ = s => document.querySelector(s);
  const sel_ = $("#gChamp");
  const ids = Object.keys(CHAMPS).sort((a, b) => CHAMPS[a].ko.localeCompare(CHAMPS[b].ko, "ko"));
  sel_.innerHTML = ids.map(id => `<option value="${id}">${CHAMPS[id].ko} · ${CHAMPS[id].type}</option>`).join("");
  sel_.value = store.get("gameChamp", typeof sel === "string" && sel in CHAMPS ? sel : "Darius");
  const updInfo = () => {
    const id = sel_.value, t = CHAMPS[id].type, p = PROFILE[id];
    $("#gInfo").innerHTML = `<b>${SKILL[t].name}</b> — ${SKILL[t].desc}<br><span>체력 ${100 + p.f * 35} · 이동 ${190 + p.s * 18} · ${t === "원거리" ? "원거리 공격" : "근접 공격"}</span>`;
  };
  sel_.onchange = () => { store.set("gameChamp", sel_.value); updInfo(); };
  updInfo();

  function loadIcon(id){
    const img = new Image(); img.src = `${DD}/cdn/${VER}/img/champion/${id}.png`;
    img.onerror = () => { img.failed = true; };
    return img;
  }

  function start(){
    champ = sel_.value; icon = loadIcon(champ);
    const p = PROFILE[champ], type = CHAMPS[champ].type, ranged = type === "원거리";
    G = {
      t: 0, kills: 0, spawnT: 0, bossT: 90, over: false, paused: false, shake: 0,
      mons: [], bullets: [], fx: [], texts: [], orbs: [],
      p: {
        x: WORLD.w / 2, y: WORLD.h / 2, r: 20, type, ranged,
        maxHp: 100 + p.f * 35, hp: 100 + p.f * 35, spd: 190 + p.s * 18,
        dmg: (ranged ? 11 : 15) + p.s * 1.5 - (type === "탱커" ? 3 : 0),
        range: ranged ? 300 : 80, rate: ranged ? .5 : .62,
        atkCd: 0, skillCd: 0, inv: 0, lvl: 1, xp: 0, next: 6,
        face: { x: 1, y: 0 }, walk: 0, swing: 0, spin: 0, dash: 0,
      },
    };
    $("#gover").hidden = true;
    cv.focus();
    last = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
  }

  function gameOver(){
    G.over = true;
    const best = Math.max(store.get("gameBest", 0), G.kills);
    store.set("gameBest", best);
    const m = Math.floor(G.t / 60), s = Math.floor(G.t % 60);
    $("#gover").innerHTML = `<div class="gcard">
      <div class="eyebrow">Game Over</div><h3>${CHAMPS[champ].ko} 쓰러짐</h3>
      <div class="gstats"><div><b>${G.kills}</b><small>처치</small></div><div><b>${m}:${String(s).padStart(2, "0")}</b><small>생존 시간</small></div><div><b>Lv.${G.p.lvl}</b><small>레벨</small></div><div><b>${best}</b><small>최고 기록</small></div></div>
      <div class="gsubmit" id="gSubmit"></div>
      <button class="pbtn" id="gRetry">다시 하기</button><button class="linkbtn" id="gBack" style="margin-top:10px">챔피언 바꾸기</button></div>`;
    $("#gover").hidden = false;
    $("#gRetry").onclick = start;
    $("#gBack").onclick = showStart;
    submit({ kills: G.kills, time: Math.round(G.t), lvl: G.p.lvl, champ });
  }
  async function submit(r){
    const box = $("#gSubmit"), c = window.cloud;
    if (!c) { box.innerHTML = ""; return; }
    if (!c.user) { box.innerHTML = `<button class="linkbtn" id="gLoginRank">🏆 로그인하면 랭킹에 기록돼요</button>`; $("#gLoginRank").onclick = () => document.getElementById("loginBtn")?.click(); return; }
    if (r.kills <= 0) { box.textContent = ""; return; }
    box.textContent = "랭킹 등록 중…";
    try {
      const res = await c.submitScore(r);
      box.innerHTML = res.saved ? `<span class="ok">🏆 새 최고 기록! 랭킹에 등록했어요</span>` : `<span>내 최고 기록 ${res.best.kills}마리를 넘지 못했어요</span>`;
      window.Rank.refresh();
    } catch (e) { console.error(e); box.innerHTML = `<span class="err">랭킹 등록 실패 — Firestore 규칙을 확인하세요</span>`; }
  }
  function showStart(){
    $("#gover").innerHTML = startHTML; $("#gover").hidden = false; bindStart();
  }
  const startHTML = $("#gover").innerHTML;
  function bindStart(){
    const s = $("#gChamp");
    if (s !== sel_) { s.replaceWith(sel_); }
    updInfo(); $("#gStart").onclick = start;
    $("#gBest").textContent = store.get("gameBest", 0);
  }
  bindStart();

  /* ---------- 입력 ---------- */
  const active = () => G && !G.over && $("#v-game").classList.contains("on");
  addEventListener("keydown", e => {
    if (!active() || e.target.closest("input,select,textarea")) return;
    const k = e.key.toLowerCase();
    if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(k)) e.preventDefault();
    keys[k] = true;
    if (k === " " || k === "k") useSkill();
    if (k === "p" || k === "escape") G.paused = !G.paused;
  });
  addEventListener("keyup", e => { keys[e.key.toLowerCase()] = false; });
  addEventListener("blur", () => { for (const k in keys) keys[k] = false; });
  $("#gSkill").onclick = e => { e.preventDefault(); useSkill(); };

  // 터치 조이스틱
  const toLocal = e => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H }; };
  cv.addEventListener("pointerdown", e => { if (G && G.paused && !G.over) { G.paused = false; return; } if (e.pointerType === "mouse") return; const q = toLocal(e); joy = { id: e.pointerId, ox: q.x, oy: q.y, x: q.x, y: q.y }; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener("pointermove", e => { if (joy && e.pointerId === joy.id) { const q = toLocal(e); joy.x = q.x; joy.y = q.y; } });
  const endJoy = e => { if (joy && e.pointerId === joy.id) joy = null; };
  cv.addEventListener("pointerup", endJoy); cv.addEventListener("pointercancel", endJoy);

  function inputVec(){
    let x = (keys.d || keys.arrowright ? 1 : 0) - (keys.a || keys.arrowleft ? 1 : 0);
    let y = (keys.s || keys.arrowdown ? 1 : 0) - (keys.w || keys.arrowup ? 1 : 0);
    if (joy) { const dx = joy.x - joy.ox, dy = joy.y - joy.oy, d = Math.hypot(dx, dy); if (d > 8) { x = dx / Math.max(d, 50); y = dy / Math.max(d, 50); } }
    const l = Math.hypot(x, y); return l > 1 ? { x: x / l, y: y / l } : { x, y };
  }

  /* ---------- 전투 ---------- */
  function hurt(m, dmg, color = "#fff"){
    const crit = Math.random() < .12; dmg = Math.round(dmg * (crit ? 1.8 : 1) * rand(.9, 1.1));
    m.hp -= dmg; m.hit = .1;
    G.texts.push({ x: m.x + rand(-8, 8), y: m.y - m.r, v: dmg, life: .7, crit, color });
  }
  function useSkill(){
    if (!active() || G.paused) return;
    const p = G.p; if (p.skillCd > 0) return;
    p.skillCd = SKILL[p.type].cd;
    if (p.type === "탱커") {
      G.fx.push({ k: "ring", x: p.x, y: p.y, r: 10, max: 190, life: .45, col: "#e8c25a" }); G.shake = .3;
      for (const m of G.mons) if (Math.hypot(m.x - p.x, m.y - p.y) < 190 + m.r) { hurt(m, p.dmg * 3, "#ffd36b"); m.stun = 1.6; }
    } else if (p.type === "브루저") {
      p.spin = 1.4;
    } else if (p.type === "결투가") {
      p.dash = .18; p.dashHit = new Set();
      G.fx.push({ k: "trail", x: p.x, y: p.y, life: .3 });
    } else {
      for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; G.bullets.push({ x: p.x, y: p.y, vx: Math.cos(a) * 560, vy: Math.sin(a) * 560, dmg: p.dmg * 1.6, life: .8, big: true }); }
    }
  }
  function spawn(kind){
    const p = G.p, a = rand(0, Math.PI * 2), d = rand(560, 720);
    const x = Math.max(20, Math.min(WORLD.w - 20, p.x + Math.cos(a) * d)), y = Math.max(20, Math.min(WORLD.h - 20, p.y + Math.sin(a) * d));
    const b = MON[kind], scale = 1 + G.t / 120;
    G.mons.push({ kind, x, y, r: b.r, hp: b.hp * scale, maxHp: b.hp * scale, spd: b.spd * (1 + G.t / 600), atk: b.atk, xp: b.xp, col: b.col, hit: 0, stun: 0, ph: rand(0, 6) });
    if (kind === "boss") G.texts.push({ x: p.x, y: p.y - 80, v: "보스 등장!", life: 1.6, big: true, color: "#ff4d5e" });
  }

  function update(dt){
    const p = G.p; G.t += dt;
    // 이동
    const v = inputVec(), moving = v.x || v.y;
    if (moving) { p.face = { x: v.x, y: v.y }; const l = Math.hypot(p.face.x, p.face.y); p.face.x /= l; p.face.y /= l; p.walk += dt * 10; }
    let sp = p.spd * (p.spin > 0 ? .8 : 1);
    if (p.dash > 0) {
      sp = 1300; p.dash -= dt;
      for (const m of G.mons) if (!p.dashHit.has(m) && Math.hypot(m.x - p.x, m.y - p.y) < p.r + m.r + 18) { p.dashHit.add(m); hurt(m, p.dmg * 3, "#7ff0ff"); }
      p.x += p.face.x * sp * dt; p.y += p.face.y * sp * dt;
      G.fx.push({ k: "ghost", x: p.x, y: p.y, life: .2 });
    } else { p.x += v.x * sp * dt; p.y += v.y * sp * dt; }
    p.x = Math.max(p.r, Math.min(WORLD.w - p.r, p.x)); p.y = Math.max(p.r, Math.min(WORLD.h - p.r, p.y));

    // 타이머
    p.atkCd -= dt; p.skillCd = Math.max(0, p.skillCd - dt); p.inv -= dt; p.swing -= dt; G.shake = Math.max(0, G.shake - dt);
    if (p.spin > 0) {
      p.spin -= dt; p.spinTick = (p.spinTick || 0) - dt;
      if (p.spinTick <= 0) { p.spinTick = .18; for (const m of G.mons) if (Math.hypot(m.x - p.x, m.y - p.y) < 115 + m.r) { hurt(m, p.dmg * .9, "#ffb36b"); p.hp = Math.min(p.maxHp, p.hp + 1.5); } }
    }

    // 자동 공격
    let tgt = null, td = Infinity;
    for (const m of G.mons) { const d = Math.hypot(m.x - p.x, m.y - p.y) - m.r; if (d < td) { td = d; tgt = m; } }
    if (tgt && td < p.range && p.atkCd <= 0 && p.dash <= 0) {
      p.atkCd = p.rate;
      const dx = tgt.x - p.x, dy = tgt.y - p.y, d = Math.hypot(dx, dy) || 1;
      if (p.ranged) G.bullets.push({ x: p.x, y: p.y, vx: dx / d * 640, vy: dy / d * 640, dmg: p.dmg, life: .7 });
      else {
        p.swing = .2; p.swingDir = Math.atan2(dy, dx);
        for (const m of G.mons) {
          const mx = m.x - p.x, my = m.y - p.y, md = Math.hypot(mx, my);
          if (md < p.range + m.r + 6 && (md < p.r + m.r + 8 || (mx * dx + my * dy) / (md * d) > .35)) hurt(m, p.dmg * 1.3);
        }
      }
    }

    // 투사체
    for (const b of G.bullets) {
      b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
      for (const m of G.mons) if (m.hp > 0 && Math.hypot(m.x - b.x, m.y - b.y) < m.r + (b.big ? 8 : 5)) { hurt(m, b.dmg, b.big ? "#c9b8ff" : "#fff"); b.life = 0; break; }
    }
    G.bullets = G.bullets.filter(b => b.life > 0);

    // 몬스터 생성
    G.spawnT -= dt;
    if (G.spawnT <= 0) {
      G.spawnT = Math.max(.22, 1.1 - G.t * .009);
      const n = 1 + Math.floor(G.t / 45);
      for (let i = 0; i < n; i++) spawn(G.t > 50 && Math.random() < .15 ? "golem" : G.t > 15 && Math.random() < .4 ? "bat" : "slime");
    }
    G.bossT -= dt; if (G.bossT <= 0) { G.bossT = 90; spawn("boss"); }

    // 몬스터 이동·충돌
    for (const m of G.mons) {
      m.hit -= dt; m.ph += dt;
      if (m.stun > 0) { m.stun -= dt; continue; }
      const dx = p.x - m.x, dy = p.y - m.y, d = Math.hypot(dx, dy) || 1;
      const wob = m.kind === "bat" ? Math.sin(m.ph * 6) * .6 : 0;
      m.x += (dx / d - dy / d * wob) * m.spd * dt; m.y += (dy / d + dx / d * wob) * m.spd * dt;
      if (d < p.r + m.r && p.inv <= 0 && p.dash <= 0) {
        p.hp -= m.atk * (p.type === "탱커" ? .8 : 1); p.inv = .6; G.shake = .2;
        G.texts.push({ x: p.x, y: p.y - 30, v: "-" + Math.round(m.atk), life: .7, color: "#ff5d6c" });
      }
    }
    // 겹침 완화
    const ms = G.mons;
    for (let i = 0; i < ms.length; i++) for (let j = i + 1; j < ms.length; j++) {
      const a = ms[i], b = ms[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), min = a.r + b.r;
      if (d > 0 && d < min) { const push = (min - d) / 2, ux = dx / d, uy = dy / d; a.x -= ux * push; a.y -= uy * push; b.x += ux * push; b.y += uy * push; }
    }
    // 처치
    for (const m of G.mons) if (m.hp <= 0) {
      G.kills++; p.xp += m.xp;
      for (let i = 0; i < 10; i++) G.fx.push({ k: "spark", x: m.x, y: m.y, vx: rand(-160, 160), vy: rand(-160, 160), life: rand(.3, .6), col: m.col });
      if (Math.random() < (m.kind === "boss" ? 1 : .04)) G.orbs.push({ x: m.x, y: m.y, ph: 0 });
    }
    G.mons = G.mons.filter(m => m.hp > 0);
    // 회복 구슬
    for (const o of G.orbs) { o.ph += dt; if (Math.hypot(o.x - p.x, o.y - p.y) < p.r + 14) { o.got = true; p.hp = Math.min(p.maxHp, p.hp + p.maxHp * .25); G.texts.push({ x: p.x, y: p.y - 30, v: "+체력", life: .8, color: "#3ccf91" }); } }
    G.orbs = G.orbs.filter(o => !o.got);
    // 레벨업
    if (p.xp >= p.next) {
      p.xp -= p.next; p.lvl++; p.next = Math.floor(p.next * 1.4) + 3;
      p.dmg *= 1.15; p.maxHp += 12; p.hp = Math.min(p.maxHp, p.hp + p.maxHp * .3); p.rate = Math.max(.25, p.rate * .96);
      G.texts.push({ x: p.x, y: p.y - 50, v: "LEVEL UP!", life: 1.2, big: true, color: "#f0e6d2" });
      G.fx.push({ k: "ring", x: p.x, y: p.y, r: 10, max: 90, life: .4, col: "#f0e6d2" });
    }
    // 이펙트
    for (const f of G.fx) { f.life -= dt; if (f.vx) { f.x += f.vx * dt; f.y += f.vy * dt; f.vx *= .9; f.vy *= .9; } }
    G.fx = G.fx.filter(f => f.life > 0);
    for (const t of G.texts) { t.life -= dt; t.y -= 40 * dt; }
    G.texts = G.texts.filter(t => t.life > 0);

    if (p.hp <= 0) { p.hp = 0; gameOver(); }
  }

  /* ---------- 그리기 ---------- */
  function draw(){
    const p = G.p;
    let cx = Math.max(0, Math.min(WORLD.w - W, p.x - W / 2)), cy = Math.max(0, Math.min(WORLD.h - H, p.y - H / 2));
    if (G.shake > 0) { cx += rand(-5, 5); cy += rand(-5, 5); }
    ctx.save(); ctx.clearRect(0, 0, W, H); ctx.translate(-cx, -cy);

    // 바닥
    ctx.fillStyle = "#18241d"; ctx.fillRect(cx, cy, W, H);
    ctx.strokeStyle = "rgba(255,255,255,.035)"; ctx.lineWidth = 1;
    for (let x = Math.floor(cx / 80) * 80; x < cx + W; x += 80) { ctx.beginPath(); ctx.moveTo(x, cy); ctx.lineTo(x, cy + H); ctx.stroke(); }
    for (let y = Math.floor(cy / 80) * 80; y < cy + H; y += 80) { ctx.beginPath(); ctx.moveTo(cx, y); ctx.lineTo(cx + W, y); ctx.stroke(); }
    for (const d of decor) {
      if (d.x < cx - 20 || d.x > cx + W + 20 || d.y < cy - 20 || d.y > cy + H + 20) continue;
      if (d.k < .6) { ctx.strokeStyle = "#2d4a33"; ctx.lineWidth = 2; for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(d.x + i * 4, d.y); ctx.lineTo(d.x + i * 6 * d.s, d.y - 9 * d.s); ctx.stroke(); } }
      else if (d.k < .85) { ctx.fillStyle = "#33403a"; ctx.beginPath(); ctx.ellipse(d.x, d.y, 9 * d.s, 6 * d.s, 0, 0, 7); ctx.fill(); }
      else { ctx.fillStyle = d.k < .93 ? "#c8aa6e" : "#d27aa8"; ctx.beginPath(); ctx.arc(d.x, d.y, 2.5, 0, 7); ctx.fill(); }
    }
    // 맵 경계
    ctx.strokeStyle = "rgba(200,170,110,.35)"; ctx.lineWidth = 4; ctx.strokeRect(0, 0, WORLD.w, WORLD.h);

    // 회복 구슬
    for (const o of G.orbs) { const y = o.y + Math.sin(o.ph * 4) * 3; ctx.fillStyle = "rgba(60,207,145,.25)"; ctx.beginPath(); ctx.arc(o.x, y, 13, 0, 7); ctx.fill(); ctx.fillStyle = "#3ccf91"; ctx.beginPath(); ctx.arc(o.x, y, 7, 0, 7); ctx.fill(); }

    // 이펙트(바닥)
    for (const f of G.fx) {
      if (f.k === "ring") { const t = 1 - f.life / .45; ctx.strokeStyle = f.col; ctx.globalAlpha = Math.max(0, f.life * 2); ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(f.x, f.y, f.r + (f.max - f.r) * Math.min(1, t * 1.2), 0, 7); ctx.stroke(); ctx.globalAlpha = 1; }
      if (f.k === "ghost") { ctx.globalAlpha = f.life * 2; ctx.fillStyle = BODY[PROFILE[champ].d]; ctx.beginPath(); ctx.arc(f.x, f.y, p.r, 0, 7); ctx.fill(); ctx.globalAlpha = 1; }
    }

    // 몬스터
    for (const m of G.mons) drawMon(m);
    // 투사체
    for (const b of G.bullets) { ctx.fillStyle = b.big ? "#c9b8ff" : "#fff3c4"; ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = 10; ctx.beginPath(); ctx.arc(b.x, b.y, b.big ? 6 : 4, 0, 7); ctx.fill(); ctx.shadowBlur = 0; }
    drawPlayer(p);
    // 파편
    for (const f of G.fx) if (f.k === "spark") { ctx.globalAlpha = Math.min(1, f.life * 2.5); ctx.fillStyle = f.col; ctx.fillRect(f.x - 2, f.y - 2, 4, 4); ctx.globalAlpha = 1; }
    // 피해 숫자
    ctx.textAlign = "center";
    for (const t of G.texts) {
      ctx.globalAlpha = Math.min(1, t.life * 2); ctx.fillStyle = t.color || "#fff";
      ctx.font = `800 ${t.big ? 22 : t.crit ? 17 : 13}px Pretendard, system-ui, sans-serif`;
      ctx.strokeStyle = "rgba(0,0,0,.6)"; ctx.lineWidth = 3; ctx.strokeText(t.v + (t.crit ? "!" : ""), t.x, t.y); ctx.fillText(t.v + (t.crit ? "!" : ""), t.x, t.y);
      ctx.globalAlpha = 1;
    }
    ctx.restore();
    drawHUD(p);
  }

  function drawMon(m){
    const sq = Math.sin(m.ph * 8) * .08, flash = m.hit > 0;
    ctx.fillStyle = "rgba(0,0,0,.3)"; ctx.beginPath(); ctx.ellipse(m.x, m.y + m.r * .8, m.r * .9, m.r * .35, 0, 0, 7); ctx.fill();
    ctx.fillStyle = flash ? "#fff" : m.col;
    if (m.kind === "slime") { ctx.beginPath(); ctx.ellipse(m.x, m.y, m.r * (1 + sq), m.r * (1 - sq), 0, Math.PI, 0); ctx.lineTo(m.x + m.r * (1 + sq), m.y + m.r * .6); ctx.lineTo(m.x - m.r * (1 + sq), m.y + m.r * .6); ctx.fill(); }
    else if (m.kind === "bat") {
      const f = Math.sin(m.ph * 20) * 6; ctx.beginPath();
      ctx.moveTo(m.x, m.y); ctx.lineTo(m.x - m.r * 2, m.y - 6 + f); ctx.lineTo(m.x - m.r * .8, m.y + 4); ctx.moveTo(m.x, m.y); ctx.lineTo(m.x + m.r * 2, m.y - 6 + f); ctx.lineTo(m.x + m.r * .8, m.y + 4); ctx.fill();
      ctx.beginPath(); ctx.arc(m.x, m.y, m.r * .8, 0, 7); ctx.fill();
    } else if (m.kind === "golem") { rr(m.x - m.r, m.y - m.r, m.r * 2, m.r * 2, 8); ctx.fill(); ctx.fillStyle = flash ? "#fff" : "#6b7383"; rr(m.x - m.r * .6, m.y - m.r * .2, m.r * 1.2, m.r * .9, 5); ctx.fill(); }
    else {
      ctx.beginPath(); ctx.arc(m.x, m.y, m.r, 0, 7); ctx.fill();
      ctx.fillStyle = flash ? "#fff" : "#ffd36b"; ctx.beginPath();
      for (let i = 0; i < 5; i++) { const x = m.x - m.r * .6 + i * m.r * .3; ctx.moveTo(x - 6, m.y - m.r * .75); ctx.lineTo(x, m.y - m.r * 1.25); ctx.lineTo(x + 6, m.y - m.r * .75); } ctx.fill();
    }
    // 눈
    const ex = m.r * .32, ey = m.kind === "bat" ? -2 : -m.r * .15, glow = m.kind === "golem" || m.kind === "boss";
    ctx.fillStyle = glow ? "#ffd36b" : "#111";
    ctx.beginPath(); ctx.arc(m.x - ex, m.y + ey, Math.max(2, m.r * .13), 0, 7); ctx.arc(m.x + ex, m.y + ey, Math.max(2, m.r * .13), 0, 7); ctx.fill();
    if (m.stun > 0) { ctx.fillStyle = "#ffd36b"; ctx.font = "700 12px sans-serif"; ctx.textAlign = "center"; ctx.fillText("★", m.x + Math.cos(m.ph * 6) * 10, m.y - m.r - 6); }
    if (m.hp < m.maxHp) { const w = m.r * 2; ctx.fillStyle = "rgba(0,0,0,.55)"; ctx.fillRect(m.x - w / 2, m.y - m.r - 10, w, 4); ctx.fillStyle = "#ff5d6c"; ctx.fillRect(m.x - w / 2, m.y - m.r - 10, w * Math.max(0, m.hp / m.maxHp), 4); }
  }

  function drawPlayer(p){
    const col = BODY[PROFILE[champ].d], bob = Math.sin(p.walk) * 2, y = p.y + bob;
    ctx.fillStyle = "rgba(0,0,0,.35)"; ctx.beginPath(); ctx.ellipse(p.x, p.y + p.r * .9, p.r * .9, p.r * .35, 0, 0, 7); ctx.fill();
    // 회전 베기
    if (p.spin > 0) { ctx.save(); ctx.translate(p.x, y); ctx.rotate(G.t * 18); ctx.strokeStyle = "rgba(255,179,107,.8)"; ctx.lineWidth = 6; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(0, 0, 105, i * 2.1, i * 2.1 + 1.2); ctx.stroke(); } ctx.restore(); }
    // 근접 베기 궤적
    if (!p.ranged && p.swing > 0) {
      ctx.save(); ctx.translate(p.x, y); ctx.rotate(p.swingDir);
      ctx.fillStyle = `rgba(255,255,255,${p.swing * 2.5})`; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, p.range + 10, -1.1, 1.1); ctx.closePath(); ctx.fill(); ctx.restore();
    }
    // 발
    const st = Math.sin(p.walk) * 5;
    ctx.fillStyle = "#2a2f38"; ctx.beginPath(); ctx.arc(p.x - 8, p.y + p.r * .85 + st * .3, 5, 0, 7); ctx.arc(p.x + 8, p.y + p.r * .85 - st * .3, 5, 0, 7); ctx.fill();
    // 몸(테두리) + 얼굴(아이콘)
    const blink = p.inv > 0 && Math.floor(p.inv * 20) % 2 === 0;
    ctx.globalAlpha = blink ? .5 : 1;
    ctx.fillStyle = col; ctx.beginPath(); ctx.arc(p.x, y, p.r + 4, 0, 7); ctx.fill();
    ctx.save(); ctx.beginPath(); ctx.arc(p.x, y, p.r, 0, 7); ctx.clip();
    if (icon && icon.complete && icon.naturalWidth && !icon.failed) ctx.drawImage(icon, p.x - p.r * 1.15, y - p.r * 1.15, p.r * 2.3, p.r * 2.3);
    else { ctx.fillStyle = "#1c2430"; ctx.fillRect(p.x - p.r, y - p.r, p.r * 2, p.r * 2); ctx.fillStyle = col; ctx.font = "800 18px Pretendard, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(CHAMPS[champ].ko[0], p.x, y + 1); ctx.textBaseline = "alphabetic"; }
    ctx.restore();
    // 무기
    const a = p.ranged ? G.t * 3 : Math.atan2(p.face.y, p.face.x);
    if (p.ranged) { ctx.fillStyle = col; ctx.shadowColor = col; ctx.shadowBlur = 12; ctx.beginPath(); ctx.arc(p.x + Math.cos(a) * (p.r + 12), y + Math.sin(a) * (p.r + 12), 5, 0, 7); ctx.fill(); ctx.shadowBlur = 0; }
    else { ctx.save(); ctx.translate(p.x + Math.cos(a) * (p.r + 4), y + Math.sin(a) * (p.r + 4)); ctx.rotate(a + (p.swing > 0 ? -.8 + (1 - p.swing / .2) * 1.6 : .5)); ctx.fillStyle = "#d9dde5"; ctx.fillRect(0, -2.5, 22, 5); ctx.fillStyle = col; ctx.fillRect(-4, -5, 6, 10); ctx.restore(); }
    ctx.globalAlpha = 1;
  }

  function rr(x, y, w, h, r){ ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }

  function drawHUD(p){
    // 체력·경험치
    ctx.fillStyle = "rgba(8,11,16,.7)"; rr(14, 14, 260, 58, 10); ctx.fill();
    ctx.fillStyle = "#eef1f6"; ctx.font = "700 13px Pretendard, system-ui, sans-serif"; ctx.textAlign = "left";
    ctx.fillText(`${CHAMPS[champ].ko}  Lv.${p.lvl}`, 26, 34);
    ctx.fillStyle = "#1c2430"; rr(26, 42, 236, 10, 5); ctx.fill();
    ctx.fillStyle = p.hp / p.maxHp < .3 ? "#ff5d6c" : "#3ccf91"; rr(26, 42, Math.max(0, 236 * p.hp / p.maxHp), 10, 5); ctx.fill();
    ctx.fillStyle = "#1c2430"; ctx.fillRect(26, 58, 236, 4); ctx.fillStyle = "#c8aa6e"; ctx.fillRect(26, 58, 236 * p.xp / p.next, 4);
    ctx.textAlign = "right"; ctx.fillStyle = "#eef1f6"; ctx.font = "600 11px Pretendard, sans-serif"; ctx.fillText(`${Math.ceil(p.hp)} / ${Math.round(p.maxHp)}`, 262, 34);
    // 시간·처치
    const m = Math.floor(G.t / 60), s = Math.floor(G.t % 60);
    ctx.fillStyle = "rgba(8,11,16,.7)"; rr(W - 174, 14, 160, 58, 10); ctx.fill();
    ctx.fillStyle = "#eef1f6"; ctx.font = "800 22px Pretendard, sans-serif"; ctx.textAlign = "right"; ctx.fillText(`${m}:${String(s).padStart(2, "0")}`, W - 26, 42);
    ctx.font = "600 12px Pretendard, sans-serif"; ctx.fillStyle = "#8b95a7"; ctx.fillText(`처치 ${G.kills}  ·  보스까지 ${Math.ceil(G.bossT)}초`, W - 26, 62);
    // 스킬 버튼 상태
    const btn = $("#gSkill"), cd = p.skillCd;
    btn.classList.toggle("cd", cd > 0);
    btn.style.setProperty("--p", cd > 0 ? (cd / SKILL[p.type].cd * 360) + "deg" : "0deg");
    btn.querySelector("small").textContent = cd > 0 ? cd.toFixed(1) : "Space";
    // 조이스틱
    if (joy) { ctx.strokeStyle = "rgba(255,255,255,.3)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(joy.ox, joy.oy, 50, 0, 7); ctx.stroke(); ctx.fillStyle = "rgba(255,255,255,.35)"; const dx = joy.x - joy.ox, dy = joy.y - joy.oy, d = Math.min(50, Math.hypot(dx, dy)), a = Math.atan2(dy, dx); ctx.beginPath(); ctx.arc(joy.ox + Math.cos(a) * d, joy.oy + Math.sin(a) * d, 20, 0, 7); ctx.fill(); }
    if (G.paused) { ctx.fillStyle = "rgba(0,0,0,.5)"; ctx.fillRect(0, 0, W, H); ctx.fillStyle = "#fff"; ctx.font = "800 30px Pretendard, sans-serif"; ctx.textAlign = "center"; ctx.fillText("일시정지", W / 2, H / 2); ctx.font = "500 14px Pretendard, sans-serif"; ctx.fillText("P 키 또는 화면을 눌러 계속", W / 2, H / 2 + 28); }
  }

  function loop(now){
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    if (!G || G.over) return;
    if (!$("#v-game").classList.contains("on") || document.hidden) G.paused = true;
    if (!G.paused) update(dt);
    if (!G.over) { draw(); raf = requestAnimationFrame(loop); } else draw();
  }

  /* ---------- 랭킹 ---------- */
  const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const fmt = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`;
  const rf = $("#rFilter");
  rf.innerHTML = `<option value="">전체 챔피언</option>` + ids.map(id => `<option value="${id}">${CHAMPS[id].ko}</option>`).join("");
  let rows = [], loading = false;
  async function refresh(){
    const c = window.cloud, body = $("#rBody"), me = $("#rMe");
    if (!c) { body.innerHTML = `<div class="empty">랭킹은 로그인(Firebase) 설정이 끝나면 열려요.<br>지금은 이 기기의 최고 기록만 저장돼요: <b>${store.get("gameBest", 0)}마리</b></div>`; me.innerHTML = ""; return; }
    if (loading) return; loading = true;
    body.innerHTML = `<div class="empty">불러오는 중…</div>`;
    try { rows = (await c.topScores()).filter(r => r.kills > 0).sort((a, b) => b.kills - a.kills || a.time - b.time); render(); }
    catch (e) { console.error(e); body.innerHTML = `<div class="empty">랭킹을 불러오지 못했어요. Firestore 규칙을 확인하세요.</div>`; }
    finally { loading = false; }
    renderMe();
  }
  function render(){
    const f = rf.value, uid = window.cloud?.user?.uid;
    const list = rows.filter(r => !f || r.champ === f).slice(0, 30);
    $("#rBody").innerHTML = list.length ? `<div class="rlist">${list.map((r, i) => `
      <div class="rrow ${r.uid === uid ? "mine" : ""} ${i < 3 ? "m" + (i + 1) : ""}">
        <span class="rk">${i + 1}</span>
        ${CHAMPS[r.champ] ? av(r.champ) : '<div class="av ph">?</div>'}
        <div class="rn"><b>${esc(r.name)}</b><small>${esc(CHAMPS[r.champ]?.ko || "")} · Lv.${+r.lvl || 1}</small></div>
        <div class="rs"><b>${+r.kills}</b><small>${fmt(+r.time || 0)}</small></div>
      </div>`).join("")}</div>` : `<div class="empty">${f ? "이 챔피언의 기록이 아직 없어요" : "아직 기록이 없어요. 첫 번째 주인공이 되어 보세요!"}</div>`;
  }
  async function renderMe(){
    const c = window.cloud, me = $("#rMe");
    if (!c || !c.user) { me.innerHTML = c ? `<button class="linkbtn" id="rLogin">로그인하고 랭킹 참가하기 →</button>` : ""; const b = $("#rLogin"); if (b) b.onclick = () => document.getElementById("loginBtn")?.click(); return; }
    const mine = await c.myScore().catch(() => null), name = mine?.name || c.defaultNick();
    const pos = rows.findIndex(r => r.uid === c.user.uid);
    me.innerHTML = `<div class="rme"><span>내 닉네임 <b>${esc(name)}</b> <button class="linkbtn" id="rEdit">변경</button></span>
      <span>${mine && mine.kills ? `최고 ${mine.kills}마리 · ${pos >= 0 ? pos + 1 + "위" : "순위권 밖"}` : "아직 기록 없음"}</span></div>`;
    $("#rEdit").onclick = async () => {
      const n = (prompt("랭킹에 표시될 닉네임 (2~16자)", name) || "").trim();
      if (!n || n === name) return;
      if (n.length < 2 || n.length > 16) return alert("닉네임은 2~16자로 입력해 주세요.");
      try { await c.setNickname(n); refresh(); } catch (e) { alert("닉네임 변경에 실패했어요."); }
    };
  }
  rf.onchange = render;
  $("#rRefresh").onclick = refresh;
  document.querySelector('[data-view="game"]').addEventListener("click", () => refresh());
  window.Rank = { refresh };
  refresh();

  // 대기 화면 배경
  ctx.fillStyle = "#18241d"; ctx.fillRect(0, 0, W, H);
})();
