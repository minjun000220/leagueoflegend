// 로그인 (Firebase Authentication: Google + 이메일/비밀번호) & 계정 데이터 동기화 (Cloud Firestore)
const $ = s => document.querySelector(s);
const cfg = window.FIREBASE_CONFIG;
const SDK = "https://www.gstatic.com/firebasejs/10.12.2";

let mode = "login"; // login | signup
const modal = $("#authModal"), msg = $("#authMsg");
const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const say = (t, kind = "err") => { msg.textContent = t; msg.className = "auth-msg " + kind; };
const open = () => { say("", ""); modal.classList.add("on"); };
const close = () => modal.classList.remove("on");
$("#authClose").onclick = close;
modal.addEventListener("click", e => { if (e.target === modal) close(); });
document.addEventListener("keydown", e => { if (e.key === "Escape") close(); });

function setMode(m){
  mode = m;
  $("#authTitle").textContent = m === "signup" ? "회원가입" : "로그인";
  $("#aSubmit").textContent = m === "signup" ? "가입하기" : "로그인";
  $("#nameField").hidden = m !== "signup";
  $("#aPw").autocomplete = m === "signup" ? "new-password" : "current-password";
  $("#toggleMode").textContent = m === "signup" ? "이미 계정이 있나요? 로그인" : "계정이 없나요? 회원가입";
  say("", "");
}
$("#toggleMode").onclick = () => setMode(mode === "login" ? "signup" : "login");
$("#loginBtn").onclick = open;

const ERR = {
  "auth/invalid-email": "이메일 형식이 올바르지 않아요.",
  "auth/missing-password": "비밀번호를 입력해 주세요.",
  "auth/weak-password": "비밀번호는 6자 이상이어야 해요.",
  "auth/email-already-in-use": "이미 가입된 이메일이에요. 로그인해 주세요.",
  "auth/invalid-credential": "이메일 또는 비밀번호가 올바르지 않아요.",
  "auth/wrong-password": "이메일 또는 비밀번호가 올바르지 않아요.",
  "auth/user-not-found": "가입되지 않은 이메일이에요.",
  "auth/too-many-requests": "시도가 너무 많아요. 잠시 후 다시 시도해 주세요.",
  "auth/popup-blocked": "팝업이 차단됐어요. 팝업을 허용하고 다시 시도해 주세요.",
  "auth/unauthorized-domain": "이 도메인이 Firebase 승인 도메인에 등록되지 않았어요.",
  "auth/operation-not-allowed": "Firebase 콘솔에서 이 로그인 방식이 꺼져 있어요.",
  "auth/network-request-failed": "네트워크 오류가 발생했어요.",
};
const errText = e => ERR[e.code] || "오류가 발생했어요. (" + (e.code || e.message) + ")";

if (!cfg) {
  // 설정 전: 안내만 표시
  $("#authBody").innerHTML = `<div class="auth-off">아직 로그인이 설정되지 않았어요.<br>사이트 관리자가 <code>firebase-config.js</code>에 Firebase 설정을 넣으면 Google·이메일 로그인을 쓸 수 있어요.</div>`;
} else {
  init().catch(e => { console.error(e); say("로그인 모듈을 불러오지 못했어요."); });
}

async function init(){
  const [{ initializeApp }, A, F] = await Promise.all([
    import(`${SDK}/firebase-app.js`), import(`${SDK}/firebase-auth.js`), import(`${SDK}/firebase-firestore.js`),
  ]);
  const app = initializeApp(cfg);
  const auth = A.getAuth(app); auth.languageCode = "ko";
  const db = F.getFirestore(app);
  let user = null, timer = null, pending = {};

  // 계정 데이터 저장 (변경 후 0.8초 모아서 저장)
  const defaultNick = () => "소환사#" + user.uid.slice(-4).toUpperCase();
  const scoreRef = () => F.doc(db, "scores", user.uid);
  window.cloud = {
    get user(){ return user; },
    // 랭킹 상위 100개 (처치 수 내림차순)
    async topScores(){
      const snap = await F.getDocs(F.query(F.collection(db, "scores"), F.orderBy("kills", "desc"), F.limit(100)));
      return snap.docs.map(d => ({ uid: d.id, ...d.data() }));
    },
    async myScore(){
      if (!user) return null;
      const s = await F.getDoc(scoreRef()); return s.exists() ? s.data() : null;
    },
    // 최고 기록일 때만 저장
    async submitScore(r){
      if (!user) return { saved: false };
      const cur = (await F.getDoc(scoreRef())).data();
      if (cur && (cur.kills > r.kills || (cur.kills === r.kills && cur.time <= r.time))) return { saved: false, best: cur };
      await F.setDoc(scoreRef(), { name: cur?.name || defaultNick(), kills: r.kills, time: r.time, lvl: r.lvl, champ: r.champ, at: F.serverTimestamp() });
      return { saved: true };
    },
    async setNickname(name){
      const cur = (await F.getDoc(scoreRef())).data();
      await F.setDoc(scoreRef(), cur ? { ...cur, name, at: F.serverTimestamp() } : { name, kills: 0, time: 0, lvl: 1, champ: "", at: F.serverTimestamp() });
    },
    defaultNick: () => user ? defaultNick() : "",
    save(patch){
      if (!user) return;
      Object.assign(pending, patch);
      clearTimeout(timer);
      timer = setTimeout(async () => {
        const data = pending; pending = {};
        try { await F.setDoc(F.doc(db, "users", user.uid), { ...data, updatedAt: F.serverTimestamp() }, { merge: true }); setSync("저장됨"); }
        catch (e) { console.error(e); setSync("저장 실패", true); }
      }, 800);
    },
  };

  $("#gLogin").onclick = async () => {
    try { await A.signInWithPopup(auth, new A.GoogleAuthProvider()); close(); }
    catch (e) {
      if (e.code === "auth/popup-closed-by-user" || e.code === "auth/cancelled-popup-request") return;
      if (e.code === "auth/popup-blocked") return A.signInWithRedirect(auth, new A.GoogleAuthProvider());
      say(errText(e));
    }
  };
  $("#emailForm").onsubmit = async e => {
    e.preventDefault();
    const email = $("#aEmail").value.trim(), pw = $("#aPw").value, btn = $("#aSubmit");
    btn.disabled = true; say("", "");
    try {
      if (mode === "signup") {
        const cred = await A.createUserWithEmailAndPassword(auth, email, pw);
        const name = $("#aName").value.trim();
        if (name) await A.updateProfile(cred.user, { displayName: name });
        renderUser(cred.user);
      } else {
        await A.signInWithEmailAndPassword(auth, email, pw);
      }
      $("#emailForm").reset(); close();
    } catch (err) { say(errText(err)); }
    finally { btn.disabled = false; }
  };
  $("#resetPw").onclick = async () => {
    const email = $("#aEmail").value.trim();
    if (!email) return say("비밀번호를 재설정할 이메일을 먼저 입력해 주세요.");
    try { await A.sendPasswordResetEmail(auth, email); say("재설정 메일을 보냈어요. 메일함을 확인해 주세요.", "ok"); }
    catch (e) { say(errText(e)); }
  };

  A.onAuthStateChanged(auth, async u => {
    user = u; renderUser(u);
    window.Rank?.refresh();
    if (!u) return;
    // 계정에 저장된 데이터가 있으면 불러오고, 없으면 지금 기기의 데이터를 올림
    try {
      const snap = await F.getDoc(F.doc(db, "users", u.uid));
      const d = snap.exists() ? snap.data() : null;
      if (d && (d.draft || d.favs)) { window.App.applyCloud(d); setSync("계정 데이터를 불러왔어요"); }
      else window.cloud.save(window.App.localData());
    } catch (e) { console.error(e); setSync("동기화 실패 — Firestore 설정을 확인하세요", true); }
  });

  function setSync(t, bad){ const el = $("#syncState"); if (el) { el.textContent = (bad ? "⚠ " : "✓ ") + t; el.style.color = bad ? "var(--bad)" : "var(--good)"; } }

  function renderUser(u){
    const box = $("#authbox");
    if (!u) { box.innerHTML = `<button class="btn-login" id="loginBtn">로그인</button>`; $("#loginBtn").onclick = open; return; }
    const name = u.displayName || (u.email || "사용자").split("@")[0];
    box.innerHTML = `<div class="user">
      <button class="user-btn" id="userBtn">${u.photoURL ? `<img src="${esc(u.photoURL)}" alt="" referrerpolicy="no-referrer">` : `<span class="ini">${esc(name[0].toUpperCase())}</span>`}<span>${esc(name)}</span></button>
      <div class="panel menu" id="userMenu">
        <div class="who"><b>${esc(name)}</b><small>${esc(u.email)}</small></div>
        <div class="sync" id="syncState">✓ 계정에 자동 저장 중</div>
        <button id="logoutBtn">로그아웃</button>
      </div></div>`;
    $("#userBtn").onclick = e => { e.stopPropagation(); $("#userMenu").classList.toggle("on"); };
    $("#logoutBtn").onclick = () => A.signOut(auth);
  }
  document.addEventListener("click", e => { const m = $("#userMenu"); if (m && !e.target.closest(".user")) m.classList.remove("on"); });
}
