// ============================================================
//  Application : écrans, inscription, liaison, choix de l'animal,
//  quiz qui nourrit, caresses, animal de l'autre.
// ============================================================
import { COURSES } from "./lessons.js";
import { buildSession, currentLesson, visibleLessons, isCorrectTiles, PASS_SCORE } from "./course.js";
import { configured, init, signUp, signIn, signOut, api, PET_COOLDOWN_MS, FEED_PER_WORD, COINS_PER_WORD } from "./store.js";
import { createAnimal, SPECIES } from "./animals.js";

const $ = id => document.getElementById(id);

// ---------------- Textes (français / espagnol) ----------------
const T = {
  fr: {
    signup: "Créer mon compte", login: "Se connecter", haveAccount: "J'ai déjà un compte", noAccount: "Créer un compte",
    name: "Ton prénom", email: "Email", password: "Mot de passe (6 caractères min.)",
    learnQ: "Tu veux apprendre…", lingala: "Le lingala", espagnol: "L'espagnol",
    checkMail: "Vérifie ta boîte mail pour confirmer ton compte, puis connecte-toi.",
    pairTitle: "Relie-toi à ton/ta partenaire",
    pairHelp: "L'un de vous crée un code, l'autre le saisit.",
    createCode: "Créer un code", joinCode: "J'ai un code", join: "Rejoindre", codePh: "CODE",
    yourCode: "Ton code (valable 15 min) :", waitingPartner: "En attente de ton/ta partenaire…", newCode: "Nouveau code",
    chooseTitle: p => `Choisis l'animal dont ${p} va prendre soin`,
    give: (p, s) => `Offrir ${({ capybara: "un capybara", chat: "un chat", chien: "un chien" }[s])} à ${p} 🎁`,
    waitingPet: p => `${p} est en train de choisir ton animal… 🎁`,
    myPet: s => ({ capybara: "Ton capybara", chat: "Ton chat", chien: "Ton chien" }[s]),
    theirPet: (s, p) => `${({ capybara: "Le capybara", chat: "Le chat", chien: "Le chien" }[s])} de ${p}`,
    status: { sick: "est malade 🤒", starving: "meurt de faim 😢", hungry: "a faim 🥺", lonely: "se sent délaissé 💔", happy: "est aux anges 🥰", ok: "va bien 🙂" },
    belly: "🍉 Ventre", love: "💛 Amour",
    level: n => `Niveau ${n}`,
    petHint: "Caresse-le du doigt 👆",
    feedTitle: "Le nourrir en apprenant",
    continueLesson: title => `▶ ${title}`,
    lessonOf: (i, n) => `Leçon ${i} / ${n}`,
    noLessons: "Leçons en préparation… 🛠️",
    start: "C'est parti !", check: "Vérifier", build: "Construis la phrase :", transform: "✏️ Transforme",
    passed: next => (next ? `🎉 Leçon réussie ! Prochaine : ${next}` : "🎉 Leçon réussie !"),
    retry: `Encore un essai : ${PASS_SCORE}/10 pour passer à la suite 💪`,
    question: (i, n) => `Question ${i} / ${n}`,
    whatMeans: "Que veut dire…", howSay: "Comment on dit…",
    streak: n => `🔥 Série de ${n} !`,
    correct: (g, n) => `${g}/${n} bonnes réponses`,
    fed: n => (n > 0 ? `+${n * FEED_PER_WORD} 🍉   +${n * COINS_PER_WORD} 🪙` : "Rien à manger cette fois… 🥺"),
    back: "Retour",
    evt: { feed: "a appris et nourri son animal", pet: "a fait un câlin à son animal", choose: "a offert un animal", join: "a rejoint l'aventure" },
    ago: m => (m < 1 ? "à l'instant" : m < 60 ? `il y a ${m} min` : m < 1440 ? `il y a ${Math.floor(m / 60)} h` : `il y a ${Math.floor(m / 1440)} j`),
    logout: "Se déconnecter", error: "Oups : ",
    duelTitle: "⚔️ Duel",
    duelChoose: p => `Défie ${p} : 60 s de phrases, le gagnant prend le pot. Ta mise :`,
    duelOffline: p => `${p} n'est pas dans l'app en ce moment.`,
    duelNoCoins: "Il vous faut au moins 10 🪙 chacun pour un duel.",
    duelInvite: (p, n) => `${p} te défie ! Mise : ${n} 🪙`,
    duelWaiting: p => `En attente de la réponse de ${p}…`,
    accept: "Accepter", decline: "Refuser", cancel: "Annuler",
    duelCancelled: "Duel annulé.",
    duelFinishing: "Le juge compte les points…",
    duelLater: "Résultat bientôt : reviens sur l'accueil.",
    duelResult: { win: "🏆 Victoire !", lose: "Perdu… la revanche ? 😤", draw: "🤝 Égalité" },
  },
  es: {
    signup: "Crear mi cuenta", login: "Entrar", haveAccount: "Ya tengo cuenta", noAccount: "Crear una cuenta",
    name: "Tu nombre", email: "Email", password: "Contraseña (mín. 6 caracteres)",
    learnQ: "Quieres aprender…", lingala: "Lingala", espagnol: "Español",
    checkMail: "Revisa tu correo para confirmar tu cuenta y luego entra.",
    pairTitle: "Conéctate con tu pareja",
    pairHelp: "Uno crea un código, el otro lo escribe.",
    createCode: "Crear un código", joinCode: "Tengo un código", join: "Unirme", codePh: "CÓDIGO",
    yourCode: "Tu código (válido 15 min):", waitingPartner: "Esperando a tu pareja…", newCode: "Nuevo código",
    chooseTitle: p => `Elige el animal que ${p} va a cuidar`,
    give: (p, s) => `Regalar ${({ capybara: "un capibara", chat: "un gato", chien: "un perro" }[s])} a ${p} 🎁`,
    waitingPet: p => `${p} está eligiendo tu animal… 🎁`,
    myPet: s => ({ capybara: "Tu capibara", chat: "Tu gato", chien: "Tu perro" }[s]),
    theirPet: (s, p) => `${({ capybara: "El capibara", chat: "El gato", chien: "El perro" }[s])} de ${p}`,
    status: { sick: "está enfermo 🤒", starving: "se muere de hambre 😢", hungry: "tiene hambre 🥺", lonely: "se siente abandonado 💔", happy: "está feliz 🥰", ok: "está bien 🙂" },
    belly: "🍉 Barriga", love: "💛 Amor",
    level: n => `Nivel ${n}`,
    petHint: "Acarícialo con el dedo 👆",
    feedTitle: "Aliméntalo aprendiendo",
    continueLesson: title => `▶ ${title}`,
    lessonOf: (i, n) => `Lección ${i} / ${n}`,
    noLessons: "Lecciones en preparación… 🛠️",
    start: "¡Vamos!", check: "Comprobar", build: "Construye la frase:", transform: "✏️ Transforma",
    passed: next => (next ? `🎉 ¡Lección superada! Siguiente: ${next}` : "🎉 ¡Lección superada!"),
    retry: `Otro intento: ${PASS_SCORE}/10 para pasar a la siguiente 💪`,
    question: (i, n) => `Pregunta ${i} / ${n}`,
    whatMeans: "¿Qué significa…?", howSay: "¿Cómo se dice…?",
    streak: n => `🔥 ¡Racha de ${n}!`,
    correct: (g, n) => `${g}/${n} correctas`,
    fed: n => (n > 0 ? `+${n * FEED_PER_WORD} 🍉   +${n * COINS_PER_WORD} 🪙` : "Nada que comer esta vez… 🥺"),
    back: "Volver",
    evt: { feed: "aprendió y alimentó a su animal", pet: "abrazó a su animal", choose: "regaló un animal", join: "se unió a la aventura" },
    ago: m => (m < 1 ? "ahora mismo" : m < 60 ? `hace ${m} min` : m < 1440 ? `hace ${Math.floor(m / 60)} h` : `hace ${Math.floor(m / 1440)} d`),
    logout: "Cerrar sesión", error: "Ups: ",
    duelTitle: "⚔️ Duelo",
    duelChoose: p => `Reta a ${p}: 60 s de frases, el ganador se lleva el bote. Tu apuesta:`,
    duelOffline: p => `${p} no está en la app ahora mismo.`,
    duelNoCoins: "Necesitáis al menos 10 🪙 cada uno para un duelo.",
    duelInvite: (p, n) => `¡${p} te reta! Apuesta: ${n} 🪙`,
    duelWaiting: p => `Esperando la respuesta de ${p}…`,
    accept: "Aceptar", decline: "Rechazar", cancel: "Cancelar",
    duelCancelled: "Duelo cancelado.",
    duelFinishing: "El juez cuenta los puntos…",
    duelLater: "Resultado pronto: vuelve al inicio.",
    duelResult: { win: "🏆 ¡Victoria!", lose: "Perdiste… ¿revancha? 😤", draw: "🤝 Empate" },
  },
};
let lang = localStorage.getItem("lang") || (navigator.language?.startsWith("es") ? "es" : "fr");
const t = () => T[lang];

// ---------------- Utilitaires ----------------
function show(id) {
  document.querySelectorAll(".screen").forEach(s => s.classList.toggle("active", s.id === id));
  current = id;
}
let current = null;

function toast(msg) {
  const el = $("toast");
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => el.classList.remove("show"), 4000);
}
const fail = e => { console.error(e); toast(t().error + (e.message || e)); };

async function busy(btn, fn) {
  btn.disabled = true;
  try { await fn(); } catch (e) { fail(e); }
  btn.disabled = false;
}

function setText(id, text) { const el = $(id); if (el) el.textContent = text; }

function statusKey(p) {
  if (p.sick) return "sick";
  if (p.hunger < 15) return "starving";
  if (p.hunger < 35) return "hungry";
  if (p.love < 35) return "lonely";
  if (p.hunger > 75 && p.love > 75) return "happy";
  return "ok";
}
const levelOf = xp => 1 + Math.floor(xp / 20);
const growthOf = xp => 0.8 + Math.min(0.45, xp / 500);

// ---------------- Textes fixes ----------------
function applyStaticTexts() {
  const L = t();
  document.querySelectorAll(".lang-btn").forEach(b => (b.textContent = lang === "fr" ? "🇪🇸 ES" : "🇫🇷 FR"));
  setText("auth-submit", authMode === "signup" ? L.signup : L.login);
  setText("auth-switch", authMode === "signup" ? L.haveAccount : L.noAccount);
  $("auth-name").placeholder = L.name;
  $("auth-email").placeholder = L.email;
  $("auth-password").placeholder = L.password;
  setText("learn-q", L.learnQ);
  setText("learn-lingala", `🇨🇩 ${L.lingala}`);
  setText("learn-espagnol", `🇪🇸 ${L.espagnol}`);
  setText("pair-title", L.pairTitle);
  setText("pair-help", L.pairHelp);
  setText("pair-create", L.createCode);
  setText("pair-join-label", L.joinCode);
  setText("pair-join", L.join);
  $("pair-input").placeholder = L.codePh;
  setText("pair-code-label", L.yourCode);
  setText("pair-waiting", L.waitingPartner);
  setText("pair-renew", L.newCode);
  setText("pet-hint", L.petHint);
  setText("feed-title", L.feedTitle);
  document.querySelectorAll(".logout").forEach(b => (b.textContent = L.logout));
}

document.querySelectorAll(".lang-btn").forEach(b => (b.onclick = () => {
  lang = lang === "fr" ? "es" : "fr";
  localStorage.setItem("lang", lang);
  applyStaticTexts();
  if (state) route(state);
}));

// ---------------- Inscription / connexion ----------------
let authMode = "signup";
let learning = null;

function renderAuth() {
  $("auth-signup-only").hidden = authMode !== "signup";
  $("auth-name").required = authMode === "signup";
  applyStaticTexts();
  show("auth");
}

$("auth-switch").onclick = () => { authMode = authMode === "signup" ? "login" : "signup"; renderAuth(); };

document.querySelectorAll(".learn-choice").forEach(b => (b.onclick = () => {
  learning = b.dataset.learning;
  document.querySelectorAll(".learn-choice").forEach(x => x.classList.toggle("selected", x === b));
  // La personne qui apprend le lingala parle espagnol → interface en espagnol
  if (!localStorage.getItem("lang")) { lang = learning === "lingala" ? "es" : "fr"; applyStaticTexts(); }
}));

$("auth-form").onsubmit = e => {
  e.preventDefault();
  busy($("auth-submit"), async () => {
    const email = $("auth-email").value.trim();
    const password = $("auth-password").value;
    if (authMode === "signup") {
      const name = $("auth-name").value.trim();
      if (!learning) throw new Error(t().learnQ);
      localStorage.setItem("pending_profile", JSON.stringify({ name, learning }));
      const hasSession = await signUp(email, password);
      if (!hasSession) { authMode = "login"; renderAuth(); return toast(t().checkMail); }
    } else {
      await signIn(email, password);
    }
    await loadProgress(); // sinon la leçon en cours repartirait de la 1re après connexion
    await refresh();
  });
};

$("profile-form").onsubmit = e => {
  e.preventDefault();
  busy($("profile-submit"), async () => {
    if (!learning) throw new Error(t().learnQ);
    route(await api.register($("profile-name").value.trim(), learning));
  });
};

document.querySelectorAll(".logout").forEach(b => (b.onclick = async () => {
  await signOut();
  state = null;
  passed = new Set();
  authMode = "login";
  renderAuth();
}));

// ---------------- Liaison ----------------
$("pair-create").onclick = () => busy($("pair-create"), async () => route(await api.createPair()));
$("pair-renew").onclick = () => busy($("pair-renew"), async () => route(await api.createPair()));
$("pair-join").onclick = () => busy($("pair-join"), async () => route(await api.joinPair($("pair-input").value)));

function renderPair(s) {
  const code = s.pair?.code;
  $("pair-code-box").hidden = !code;
  $("pair-renew").hidden = !(s.pair && !code);
  setText("pair-code", code || "");
}

// ---------------- Choix de l'animal pour l'autre ----------------
let chooser = null;
let chosen = "capybara";

function renderChoose(s) {
  const L = t();
  setText("choose-title", L.chooseTitle(s.partner.name));
  if (!chooser) chooser = createAnimal($("choose-stage"), { species: chosen });
  chooser.setMood({ hunger: 90, love: 90 });
  const box = $("choose-species");
  box.replaceChildren();
  for (const [key, sp] of Object.entries(SPECIES)) {
    const b = document.createElement("button");
    b.className = "species-btn" + (key === chosen ? " selected" : "");
    b.textContent = `${sp.emoji} ${sp[lang]}`;
    b.onclick = () => { chosen = key; chooser.setSpecies(key); renderChoose(s); };
    box.appendChild(b);
  }
  setText("choose-confirm", L.give(s.partner.name, chosen));
}
$("choose-confirm").onclick = () => busy($("choose-confirm"), async () => route(await api.choosePet(chosen)));

// ---------------- Accueil ----------------
let mine = null;
let theirs = null;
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
  if (Date.now() - lastPetCall < PET_COOLDOWN_MS) return; // le serveur ne compte qu'une caresse toutes les 4 s
  lastPetCall = Date.now();
  try { route(await api.pet()); } catch (e) { fail(e); }
}

function renderHome(s) {
  const L = t();
  const p = s.my_pet;
  setText("coins", `🪙 ${s.me.coins}`);
  setText("my-status", `${L.myPet(p.species)} ${L.status[statusKey(p)]}`);
  setText("belly-label", L.belly);
  setText("love-label", L.love);
  $("belly-bar").style.width = `${p.hunger}%`;
  $("love-bar").style.width = `${p.love}%`;
  $("belly-bar").classList.toggle("low", p.hunger < 35);
  $("love-bar").classList.toggle("low", p.love < 35);
  setText("level", L.level(levelOf(p.xp)));

  if (!mine) { mine = createAnimal($("stage"), { species: p.species, onStroke }); mine.species = p.species; }
  if (mine.species !== p.species) { mine.setSpecies(p.species); mine.species = p.species; }
  mine.setMood({ hunger: p.hunger, love: p.love });
  mine.setGrowth(growthOf(p.xp));

  // L'animal de l'autre : on ne voit que son état, pas de chiffres
  const op = s.partner_pet;
  $("partner-card").hidden = !op;
  if (op) {
    setText("partner-status", `${L.theirPet(op.species, s.partner.name)} ${L.status[statusKey(op)]}`);
    if (!theirs) { theirs = createAnimal($("partner-stage"), { species: op.species }); theirs.species = op.species; }
    if (theirs.species !== op.species) { theirs.setSpecies(op.species); theirs.species = op.species; }
    theirs.setMood({ hunger: op.hunger, love: op.love });
    theirs.setGrowth(growthOf(op.xp));
  } else {
    setText("partner-status", L.waitingPet(s.partner.name));
  }

  // Les leçons : uniquement la langue qu'on apprend
  const course = COURSES[s.me.learning];
  const lesson = currentLesson(course, passed);
  const vis = visibleLessons(course);
  $("deck-btn").disabled = !lesson;
  setText("deck-title", lesson ? `${course.flag} ${L.continueLesson(lesson.title)}` : `${course.flag} ${L.noLessons}`);
  setText("deck-count", lesson ? L.lessonOf(vis.indexOf(lesson) + 1, vis.length) : "");

  const list = $("events");
  list.replaceChildren();
  for (const ev of s.events.slice(0, 4)) {
    const li = document.createElement("li");
    const mins = Math.floor((Date.now() - new Date(ev.created_at)) / 60000);
    li.textContent = `${ev.name} ${L.evt[ev.kind]} · ${L.ago(mins)}`;
    list.appendChild(li);
  }
}
$("deck-btn").onclick = () => openLesson(state.me.learning);

// ---------------- Routage selon l'état serveur ----------------
let state = null;
let passed = new Set(); // ids des leçons réussies (serveur)
const setProgress = list => { passed = new Set(list.filter(p => p.passed).map(p => p.lesson_id)); };
async function loadProgress() {
  try { setProgress(await api.progress()); } catch (e) { fail(e); }
}

function route(s) {
  state = s;
  // Par défaut, la langue suit le profil : qui apprend le lingala parle espagnol
  if (s.me && !localStorage.getItem("lang")) {
    lang = s.me.learning === "lingala" ? "es" : "fr";
    localStorage.setItem("lang", lang);
  }
  applyStaticTexts();
  if (!s.me) {
    // Compte créé mais profil pas encore enregistré
    const pending = JSON.parse(localStorage.getItem("pending_profile") || "null");
    if (pending) {
      localStorage.removeItem("pending_profile");
      learning = pending.learning;
      return api.register(pending.name, pending.learning).then(route, fail);
    }
    return show("profile");
  }
  if (!s.partner) { renderPair(s); return show("pair"); }
  if (!s.partner_pet) { renderChoose(s); return show("choose"); }
  if (!s.my_pet) {
    setText("waiting-text", t().waitingPet(s.partner.name));
    return show("waiting");
  }
  if (["quiz", "end", "lesson"].includes(current)) return renderHome(s); // ne pas interrompre un quiz
  renderHome(s);
  show("home");
}

async function refresh() {
  try { route(await api.state()); } catch (e) { fail(e); }
}

// ---------------- Leçon + exercices ----------------
let quiz = null;

function openLesson(courseKey) {
  const L = t();
  const course = COURSES[courseKey];
  const lesson = currentLesson(course, passed);
  if (!lesson) return;
  const vis = visibleLessons(course);
  setText("l-step", L.lessonOf(vis.indexOf(lesson) + 1, vis.length));
  setText("l-title", lesson.title);
  setText("l-explain", lesson.explain);
  const bd = $("l-breakdown");
  bd.replaceChildren();
  for (const [word, gloss] of lesson.breakdown) {
    const d = document.createElement("div");
    d.className = "part";
    const b = document.createElement("b"); b.textContent = word;
    const sm = document.createElement("small"); sm.textContent = gloss;
    d.append(b, sm);
    bd.appendChild(d);
  }
  setText("l-start", L.start);
  $("l-start").onclick = () => startQuiz(course, lesson);
  show("lesson");
}
$("l-quit").onclick = () => { show("home"); if (state) route(state); };

function startQuiz(course, lesson) {
  quiz = { course, lesson, questions: buildSession(course, lesson, passed), i: 0, good: 0, streak: 0, locked: false };
  show("quiz");
  nextQuestion();
}

function nextQuestion() {
  const q = quiz;
  const L = t();
  if (q.i >= q.questions.length) return endQuiz();
  const ex = q.questions[q.i];

  setText("q-count", L.question(q.i + 1, q.questions.length));
  $("q-bar").style.width = `${(q.i / q.questions.length) * 100}%`;
  setText("q-label", ex.kind === "tiles" ? L.build : ex.kind === "drill" ? L.transform : ex.reverse ? L.howSay : L.whatMeans);
  setText("q-prompt", ex.prompt);
  setText("q-streak", q.streak >= 2 ? L.streak(q.streak) : "");

  const box = $("q-choices");
  box.replaceChildren();
  $("q-tiles").hidden = ex.kind !== "tiles";
  box.hidden = ex.kind === "tiles";
  if (ex.kind === "tiles") renderTiles(ex);
  else {
    for (const c of ex.choices) {
      const b = document.createElement("button");
      b.className = "choice";
      b.textContent = c;
      b.onclick = () => answerQuestion(b, c === ex.answer, ex.answer);
      box.appendChild(b);
    }
  }
  q.locked = false;
}

// Étiquettes : toucher = placer, retoucher (dans la phrase) = retirer.
// Partagé par le quiz et le duel. isLocked() bloque pendant la correction ; onAnswer(ok) après « Vérifier ».
function mountTiles({ built, pool, solution, check }, item, words, isLocked, onAnswer) {
  built.replaceChildren(); pool.replaceChildren();
  built.classList.remove("good", "bad");
  solution.textContent = "";
  check.textContent = t().check;
  for (const w of words) {
    const src = document.createElement("button");
    src.className = "tile";
    src.textContent = w;
    src.onclick = () => {
      if (isLocked() || src.classList.contains("used")) return;
      src.classList.add("used");
      const placed = document.createElement("button");
      placed.className = "tile";
      placed.textContent = w;
      placed.onclick = () => { if (isLocked()) return; placed.remove(); src.classList.remove("used"); };
      built.appendChild(placed);
    };
    pool.appendChild(src);
  }
  check.onclick = () => {
    if (isLocked()) return;
    const sentence = [...built.children].map(b => b.textContent).join(" ");
    const ok = isCorrectTiles(sentence, item);
    built.classList.add(ok ? "good" : "bad");
    if (!ok) solution.textContent = item.t;
    onAnswer(ok);
  };
}

function renderTiles(ex) {
  mountTiles(
    { built: $("q-built"), pool: $("q-pool"), solution: $("q-solution"), check: $("q-check") },
    ex.item, ex.tiles, () => quiz.locked, ok => answerQuestion(null, ok, ex.item.t),
  );
}

function answerQuestion(btn, ok, answer) {
  const q = quiz;
  if (q.locked) return;
  q.locked = true;
  if (ok) {
    q.good++;
    q.streak++;
    if (btn) btn.classList.add("good");
  } else {
    q.streak = 0;
    if (btn) btn.classList.add("bad");
    [...$("q-choices").children].forEach(b => { if (b.textContent === answer) b.classList.add("good"); });
  }
  q.i++;
  setTimeout(nextQuestion, ok ? 600 : btn ? 1500 : 2500);
}

async function endQuiz() {
  const L = t();
  const { course, lesson, good, questions } = quiz;
  setText("e-score", L.correct(good, questions.length));
  setText("e-fed", L.fed(good));
  setText("e-lesson", "");
  setText("e-back", L.back);
  show("end");
  try {
    setProgress(await api.completeLesson(lesson.id, good, questions.length));
    const next = currentLesson(course, passed);
    setText("e-lesson", passed.has(lesson.id) ? L.passed(next && next.id !== lesson.id ? next.title : null) : L.retry);
  } catch (e) { fail(e); }
  try { route(await api.feed(good)); } catch (e) { fail(e); }
}
$("e-back").onclick = () => { show("home"); if (state) route(state); };
$("q-quit").onclick = () => { show("home"); if (state) route(state); };

// ---------------- Démarrage ----------------
async function boot() {
  applyStaticTexts();
  if (!configured) return toast("config.js : Supabase non configuré");
  try {
    const loggedIn = await init();
    if (!loggedIn) return renderAuth();
    await loadProgress();
    await refresh();
  } catch (e) { fail(e); renderAuth(); }
}

// Rafraîchir quand on revient sur l'app, et régulièrement (attente de l'autre, état de son animal)
document.addEventListener("visibilitychange", () => { if (!document.hidden && state) refresh(); });
// Toutes les 5 s sur les écrans d'attente, toutes les 60 s sur l'accueil
let lastRefresh = Date.now();
setInterval(() => {
  if (document.hidden || !state) return;
  if (["quiz", "end", "choose", "lesson"].includes(current)) return;
  const every = current === "home" ? 60_000 : 5_000;
  if (Date.now() - lastRefresh < every) return;
  lastRefresh = Date.now();
  refresh();
}, 5_000);

boot();
