// ============================================================
//  Application : écrans, quiz qui nourrit, caresses.
// ============================================================
import { DECKS } from "./words.js";
import { store, RULES } from "./store.js";
import { createCapybara } from "./capybara.js";

const $ = id => document.getElementById(id);
const MAX_QUESTIONS = 10;

// ---------------- Textes (français / espagnol) ----------------
const T = {
  fr: {
    belly: "🍉 Ventre", love: "💛 Amour",
    level: (n, xp) => `Niveau ${n} · ${xp} bonnes réponses`,
    status: { starving: "meurt de faim 😢", hungry: "a faim 🥺", lonely: "se sent délaissé 💔", happy: "est aux anges 🥰", ok: "va bien 🙂" },
    petHint: "Caresse-le du doigt 👆",
    feedTitle: "Le nourrir en apprenant",
    words: n => `${n} mots`,
    question: (i, n) => `Question ${i} / ${n}`,
    whatMeans: "Que veut dire…", howSay: "Comment on dit…",
    streak: n => `🔥 Série de ${n} !`,
    correct: (g, n) => `${g}/${n} bonnes réponses`,
    fed: n => (n > 0 ? `+${n * RULES.feedPerWord} 🍉 pour Capy !` : "Capy n'a rien mangé… 🥺"),
    back: "Retour à Capy",
    feedEvt: "l'a nourri", petEvt: "l'a caressé",
    ago: m => (m < 1 ? "à l'instant" : m < 60 ? `il y a ${m} min` : m < 1440 ? `il y a ${Math.floor(m / 60)} h` : `il y a ${Math.floor(m / 1440)} j`),
    nameQ: "Ton prénom ?", login: "Connexion", email: "Email", password: "Mot de passe", logout: "Se déconnecter",
    error: "Oups : ",
  },
  es: {
    belly: "🍉 Barriga", love: "💛 Amor",
    level: (n, xp) => `Nivel ${n} · ${xp} respuestas correctas`,
    status: { starving: "se muere de hambre 😢", hungry: "tiene hambre 🥺", lonely: "se siente abandonado 💔", happy: "está feliz 🥰", ok: "está bien 🙂" },
    petHint: "Acarícialo con el dedo 👆",
    feedTitle: "Aliméntalo aprendiendo",
    words: n => `${n} palabras`,
    question: (i, n) => `Pregunta ${i} / ${n}`,
    whatMeans: "¿Qué significa…?", howSay: "¿Cómo se dice…?",
    streak: n => `🔥 ¡Racha de ${n}!`,
    correct: (g, n) => `${g}/${n} correctas`,
    fed: n => (n > 0 ? `¡+${n * RULES.feedPerWord} 🍉 para Capy!` : "Capy no comió nada… 🥺"),
    back: "Volver con Capy",
    feedEvt: "le dio de comer", petEvt: "lo acarició",
    ago: m => (m < 1 ? "ahora mismo" : m < 60 ? `hace ${m} min` : m < 1440 ? `hace ${Math.floor(m / 60)} h` : `hace ${Math.floor(m / 1440)} d`),
    nameQ: "¿Tu nombre?", login: "Entrar", email: "Email", password: "Contraseña", logout: "Cerrar sesión",
    error: "Ups: ",
  },
};
let lang = localStorage.getItem("lang") || "fr";
const t = () => T[lang];

// ---------------- Navigation ----------------
function show(id) {
  document.querySelectorAll(".screen").forEach(s => s.classList.toggle("active", s.id === id));
}

function toast(msg) {
  const el = $("toast");
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => el.classList.remove("show"), 3500);
}
const fail = e => { console.error(e); toast(t().error + (e.message || e)); };

// ---------------- Capybara ----------------
let capy = null;
let state = { hunger: 70, love: 70, xp: 0, events: [] };
let lastPetCall = 0;

function heart(x, y) {
  const el = document.createElement("div");
  el.className = "heart";
  el.textContent = ["💛", "💕", "🧡", "✨"][Math.floor(Math.random() * 4)];
  el.style.left = `${x}px`;
  el.style.top = `${y}px`;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 1000);
}

async function onStroke(x, y) {
  heart(x, y);
  // Le cœur s'affiche à chaque caresse, mais le serveur n'est appelé que toutes les 4 s
  if (Date.now() - lastPetCall < RULES.petCooldownMs) return;
  lastPetCall = Date.now();
  try { render(await store.pet()); } catch (e) { fail(e); }
}

function statusKey(s) {
  if (s.hunger < 15) return "starving";
  if (s.hunger < 35) return "hungry";
  if (s.love < 35) return "lonely";
  if (s.hunger > 75 && s.love > 75) return "happy";
  return "ok";
}

function render(s) {
  state = s;
  const L = t();
  $("status").textContent = `Capy ${L.status[statusKey(s)]}`;
  $("belly-label").textContent = L.belly;
  $("love-label").textContent = L.love;
  $("belly-bar").style.width = `${s.hunger}%`;
  $("love-bar").style.width = `${s.love}%`;
  $("belly-bar").classList.toggle("low", s.hunger < 35);
  $("love-bar").classList.toggle("low", s.love < 35);
  $("level").textContent = L.level(1 + Math.floor(s.xp / 20), s.xp);
  $("pet-hint").textContent = L.petHint;
  $("feed-title").textContent = L.feedTitle;

  // Dernières actions (qui a fait quoi : de quoi se chamailler)
  const list = $("events");
  list.replaceChildren();
  for (const ev of (s.events || []).slice(0, 3)) {
    const li = document.createElement("li");
    const mins = Math.floor((Date.now() - new Date(ev.created_at)) / 60000);
    li.textContent = `${ev.kind === "feed" ? "🍉" : "💛"} ${ev.name} ${ev.kind === "feed" ? L.feedEvt : L.petEvt} · ${L.ago(mins)}`;
    list.appendChild(li);
  }

  // Les decks
  const box = $("decks");
  box.replaceChildren();
  for (const [key, deck] of Object.entries(DECKS)) {
    const b = document.createElement("button");
    b.className = "deck-btn";
    const flag = document.createElement("span");
    flag.className = "flag";
    flag.textContent = deck.flag;
    const label = document.createElement("span");
    label.textContent = deck.title[lang];
    const small = document.createElement("small");
    small.textContent = L.words(deck.words.length);
    label.appendChild(small);
    b.append(flag, label);
    b.onclick = () => startQuiz(key);
    box.appendChild(b);
  }

  capy?.setMood({ hunger: s.hunger, love: s.love });
  capy?.setGrowth(0.8 + Math.min(0.45, s.xp / 500)); // il grandit avec vos bonnes réponses
}

async function refresh() {
  try { render(await store.load()); } catch (e) { fail(e); }
}

// ---------------- Quiz ----------------
const shuffle = arr => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

let quiz = null;

function startQuiz(deckKey) {
  const deck = DECKS[deckKey];
  quiz = { deck, questions: shuffle(deck.words).slice(0, MAX_QUESTIONS), i: 0, good: 0, streak: 0, points: 0, locked: false };
  show("quiz");
  nextQuestion();
}

function nextQuestion() {
  const q = quiz;
  const L = t();
  if (q.i >= q.questions.length) return endQuiz();

  const [word, translation] = q.questions[q.i];
  const reverse = Math.random() < 0.5; // une fois sur deux, dans l'autre sens
  const prompt = reverse ? translation : word;
  const answer = reverse ? word : translation;
  const side = reverse ? 0 : 1;
  const others = shuffle(q.deck.words.map(w => w[side]).filter(x => x !== answer)).slice(0, 3);

  $("q-count").textContent = L.question(q.i + 1, q.questions.length);
  $("q-bar").style.width = `${(q.i / q.questions.length) * 100}%`;
  $("q-label").textContent = reverse ? L.howSay : L.whatMeans;
  $("q-prompt").textContent = prompt;
  $("q-streak").textContent = q.streak >= 2 ? L.streak(q.streak) : "";

  const box = $("q-choices");
  box.replaceChildren();
  for (const c of shuffle([answer, ...others])) {
    const b = document.createElement("button");
    b.className = "choice";
    b.textContent = c;
    b.onclick = () => answerQuestion(b, c === answer, answer);
    box.appendChild(b);
  }
  q.locked = false;
}

function answerQuestion(btn, ok, answer) {
  const q = quiz;
  if (q.locked) return;
  q.locked = true;
  if (ok) {
    q.good++;
    q.streak++;
    btn.classList.add("good");
  } else {
    q.streak = 0;
    btn.classList.add("bad");
    [...$("q-choices").children].forEach(b => { if (b.textContent === answer) b.classList.add("good"); });
  }
  q.i++;
  setTimeout(nextQuestion, ok ? 600 : 1500);
}

async function endQuiz() {
  const L = t();
  $("e-score").textContent = L.correct(quiz.good, quiz.questions.length);
  $("e-fed").textContent = L.fed(quiz.good);
  $("e-back").textContent = L.back;
  show("end");
  try { render(await store.feed(quiz.good)); } catch (e) { fail(e); }
}
$("e-back").onclick = () => show("home");
$("q-quit").onclick = () => show("home");

// ---------------- Langue ----------------
$("lang").onclick = () => {
  lang = lang === "fr" ? "es" : "fr";
  localStorage.setItem("lang", lang);
  $("lang").textContent = lang === "fr" ? "🇪🇸 ES" : "🇫🇷 FR";
  applyStaticTexts();
  render(state);
};

function applyStaticTexts() {
  const L = t();
  $("lang").textContent = lang === "fr" ? "🇪🇸 ES" : "🇫🇷 FR";
  $("name-q").textContent = L.nameQ;
  $("login-title").textContent = L.login;
  $("login-email").placeholder = L.email;
  $("login-password").placeholder = L.password;
  $("login-btn").textContent = L.login;
  $("logout").textContent = L.logout;
}

// ---------------- Démarrage ----------------
async function enterHome() {
  show("home");
  if (!capy) capy = createCapybara($("stage"), { onStroke });
  await refresh();
}

async function boot() {
  applyStaticTexts();
  try { await store.init(); } catch (e) { fail(e); }

  if (store.mode === "supabase") {
    $("logout").hidden = false;
    $("logout").onclick = async () => { await store.logout(); show("login"); };
    if (store.needsLogin) return show("login");
    // La langue suit le deck : elle apprend le lingala → interface en espagnol
    if (!localStorage.getItem("lang")) lang = store.me.deck === "lingala" ? "es" : "fr";
    applyStaticTexts();
    return enterHome();
  }

  // Mode local : on demande juste un prénom
  if (!localStorage.getItem("name")) return show("name");
  enterHome();
}

$("name-ok").onclick = () => {
  const v = $("name-input").value.trim().slice(0, 20);
  if (!v) return;
  localStorage.setItem("name", v);
  enterHome();
};

$("login-form").onsubmit = async e => {
  e.preventDefault();
  $("login-btn").disabled = true;
  try {
    await store.login($("login-email").value.trim(), $("login-password").value);
    if (!localStorage.getItem("lang")) lang = store.me.deck === "lingala" ? "es" : "fr";
    applyStaticTexts();
    await enterHome();
  } catch (err) { fail(err); }
  $("login-btn").disabled = false;
};

// Rafraîchir quand on revient sur l'app, et chaque minute (pour voir ce que l'autre a fait)
document.addEventListener("visibilitychange", () => { if (!document.hidden && capy) refresh(); });
setInterval(() => { if (!document.hidden && capy) refresh(); }, 60_000);

boot();
