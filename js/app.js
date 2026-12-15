// ============================================================
//  Application : écrans, inscription, liaison, choix de l'animal,
//  quiz qui nourrit, caresses, animal de l'autre.
// ============================================================
import { COURSES } from "./lessons.js";
import { buildSession, currentLesson, visibleLessons, isCorrectTiles, makeTiles, PASS_SCORE } from "./course.js";
import { configured, init, signUp, signIn, signOut, api, joinPairChannel, PET_COOLDOWN_MS, FEED_PER_WORD, COINS_PER_WORD } from "./store.js";
import { allowedStakes, duelPool, createDeck, tugPosition } from "./duel.js";
import { createArena } from "./arena.js";
import { createAnimal, SPECIES } from "./animals.js";
import { sayWord, sayPhrase, warm, wordUrl, phraseUrl, isMuted, setMuted } from "./voice.js";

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
  pairChannel?.leave?.();
  pairChannel = null;
  channelGen++; // un canal encore en cours de connexion sera fermé à son arrivée
  partnerOnline = false;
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

function setGauges(bellyId, loveId, pet) {
  for (const [id, v] of [[bellyId, pet.hunger], [loveId, pet.love]]) {
    $(id).style.width = `${v}%`;
    $(id).classList.toggle("low", v < 35);
  }
}

function renderHome(s) {
  const L = t();
  const p = s.my_pet;
  setText("coins", `🪙 ${s.me.coins}`);
  setText("my-status", `${L.myPet(p.species)} ${L.status[statusKey(p)]}`);
  document.querySelectorAll(".belly-label").forEach(el => (el.textContent = L.belly));
  document.querySelectorAll(".love-label").forEach(el => (el.textContent = L.love));
  setGauges("belly-bar", "love-bar", p);
  setText("level", L.level(levelOf(p.xp)));

  if (!mine) { mine = createAnimal($("stage"), { species: p.species, onStroke, shiftUp: 0.1 }); mine.species = p.species; }
  if (mine.species !== p.species) { mine.setSpecies(p.species); mine.species = p.species; }
  mine.setMood({ hunger: p.hunger, love: p.love });
  mine.setGrowth(growthOf(p.xp));

  // L'animal de l'autre : même cadre (jauges sans chiffres)
  const op = s.partner_pet;
  $("partner-gauges").hidden = !op;
  if (op) {
    setText("partner-status", `${L.theirPet(op.species, s.partner.name)} ${L.status[statusKey(op)]}`);
    setGauges("partner-belly-bar", "partner-love-bar", op);
    if (!theirs) { theirs = createAnimal($("partner-stage"), { species: op.species, shiftUp: 0.04 }); theirs.species = op.species; }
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

  ensureChannel(s);
  renderDuelCard(s);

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
  if (s.duel && !s.duel.received_at) s.duel.received_at = Date.now(); // pour corriger server_now si on reroute plus tard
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
  if (["quiz", "end", "lesson", "duel"].includes(current)) return renderHome(s); // ne pas interrompre
  renderHome(s);
  const d = s.duel;
  if (d?.status === "done" && !localStorage.getItem(`duel_seen_${d.id}`)) {
    localStorage.setItem(`duel_seen_${d.id}`, "1");
    toast(`${t().duelResult[d.result]} ${d.my_score} – ${d.their_score}`);
  }
  // Un duel vient de démarrer (accepté par l'autre) : on y va, sauf si on l'a quitté exprès
  if (d?.status === "live" && d.id !== duelLeft && Date.parse(d.ends_at) > Date.parse(d.server_now) + (Date.now() - d.received_at)) {
    return startDuel(d);
  }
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

// ---------------- Voix (exercices à étiquettes du quiz seulement) ----------------
const learnLang = () => state.me.learning; // la langue apprise = le dossier audio/<langue>
function renderMute() { setText("q-mute", isMuted() ? "🔇" : "🔈"); }
$("q-mute").onclick = () => { setMuted(!isMuted()); renderMute(); };
$("q-say").onclick = () => { const ex = quiz?.questions[quiz.i]; if (ex?.kind === "tiles") sayPhrase(learnLang(), ex.item.t); };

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
  $("q-say").hidden = ex.kind !== "tiles"; // 🔊 : la phrase entière, dès le début, autant qu'on veut
  if (ex.kind === "tiles") warm([phraseUrl(learnLang(), ex.item.t)]);
  renderMute();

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
function mountTiles({ built, pool, solution, check }, item, words, isLocked, onAnswer, { voice = false } = {}) {
  built.replaceChildren(); pool.replaceChildren();
  built.classList.remove("good", "bad");
  solution.textContent = "";
  check.textContent = t().check;
  const say = w => { if (voice) sayWord(learnLang(), w); };
  if (voice) warm(words.map(w => wordUrl(learnLang(), w)));
  for (const w of words) {
    const src = document.createElement("button");
    src.className = "tile";
    src.textContent = w;
    src.onclick = () => {
      if (isLocked() || src.classList.contains("used")) return;
      say(w);
      src.classList.add("used");
      const placed = document.createElement("button");
      placed.className = "tile";
      placed.textContent = w;
      placed.onclick = () => { if (isLocked()) return; say(w); placed.remove(); src.classList.remove("used"); };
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
    if (voice) sayPhrase(learnLang(), item.t); // la bonne phrase, relue (synchrone : toujours dans le geste)
    onAnswer(ok);
  };
}

function renderTiles(ex) {
  mountTiles(
    { built: $("q-built"), pool: $("q-pool"), solution: $("q-solution"), check: $("q-check") },
    ex.item, ex.tiles, () => quiz.locked, ok => answerQuestion(null, ok, ex.item.t), { voice: true },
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
  // Étiquettes (btn absent) : le temps d'entendre la phrase relue
  setTimeout(nextQuestion, ok ? (btn ? 600 : 1800) : btn ? 1500 : 2500);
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

// ---------------- Duel ----------------
// Le canal temps réel ne fait que prévenir : à chaque message, on relit l'état serveur.
let pairChannel = null;   // { send, leave } une fois connecté
let channelGen = 0;       // change à la déconnexion
let partnerOnline = false;
let duel = null;          // duel en cours sur cet écran
let duelLeft = null;      // id d'un duel quitté avec ✕ (ne pas y renvoyer)
let arena = null;         // terrain 3D du tir à la corde (js/arena.js)

function ensureChannel(s) {
  if (pairChannel || !s.duel_topic) return;
  pairChannel = {}; // connexion en cours
  const gen = channelGen;
  joinPairChannel(s.duel_topic, {
    onOnline: on => { partnerOnline = on; if (state && current === "home") renderDuelCard(state); },
    onMessage: onDuelMessage,
  }).then(
    ch => { if (gen !== channelGen) return ch.leave(); pairChannel = ch; },
    e => { if (gen === channelGen) pairChannel = null; fail(e); },
  );
}
const notify = (event, payload) => pairChannel?.send?.(event, payload);

function onDuelMessage(event, payload) {
  if (event === "point") {
    if (duel && payload.id === duel.id && payload.score > duel.theirScore) {
      duel.theirScore = payload.score;
      arena?.pull("them"); // son animal tire la corde
      renderDuelScores();
    }
    return;
  }
  if (event === "decline") toast(t().duelCancelled);
  refresh(); // invite / start / decline
}

function makeButton(text, cls, onclick) {
  const b = document.createElement("button");
  b.className = cls;
  b.textContent = text;
  b.onclick = () => busy(b, onclick);
  return b;
}

function renderDuelCard(s) {
  const L = t();
  const d = s.duel;
  const box = $("duel-stakes");
  box.replaceChildren();
  setText("duel-title", L.duelTitle);
  if (d?.status === "pending" && !d.challenger) {
    setText("duel-text", L.duelInvite(s.partner.name, d.stake));
    box.append(makeButton(L.accept, "primary", () => acceptDuel(d)), makeButton(L.decline, "secondary", () => declineDuel(d)));
  } else if (d?.status === "pending") {
    setText("duel-text", L.duelWaiting(s.partner.name));
    box.append(makeButton(L.cancel, "secondary", () => declineDuel(d)));
  } else if (!partnerOnline) {
    setText("duel-text", L.duelOffline(s.partner.name));
  } else if (!allowedStakes(s.duel_max_stake).length) {
    setText("duel-text", L.duelNoCoins);
  } else {
    setText("duel-text", L.duelChoose(s.partner.name));
    for (const stake of allowedStakes(s.duel_max_stake)) box.append(makeButton(`${stake} 🪙`, "secondary", () => createDuel(stake)));
  }
}

async function createDuel(stake) {
  try { await api.createDuel(stake); } catch (e) {
    await refresh(); // ex. les deux se défient en même temps : on affiche l'invitation de l'autre
    if (/duels_one_active_idx/.test(e.message)) return;
    throw e;
  }
  notify("invite");
  await refresh();
  setTimeout(refresh, 31_000); // l'invitation expire au bout de 30 s
}

async function acceptDuel(d) {
  let live;
  try { live = await api.acceptDuel(d.id); } catch (e) { await refresh(); throw e; }
  live.received_at = Date.now();
  notify("start");
  startDuel(live);
}

async function declineDuel(d) {
  const after = await api.declineDuel(d.id);
  if (after?.status === "declined") notify("decline"); // sinon l'autre a déjà accepté : le duel est lancé
  await refresh();
}

const serverNow = () => Date.now() + duel.offset;

function startDuel(d) {
  const L = t();
  duel = {
    id: d.id,
    offset: Date.parse(d.server_now) - (d.received_at ?? Date.now()), // décalage horloge téléphone / serveur
    startsAt: Date.parse(d.starts_at),
    endsAt: Date.parse(d.ends_at),
    myScore: d.my_score,
    theirScore: d.their_score,
    deck: createDeck(duelPool(COURSES[state.me.learning], passed)),
    started: false,
    locked: true,
    finished: false,
  };
  setText("d-me", state.me.name);
  setText("d-them", state.partner.name);
  setText("d-label", L.build);
  setText("d-timer", "");
  $("d-end").hidden = true;
  show("duel");
  // Une seule scène 3D animée : on met en pause celles de l'accueil (et du choix de l'animal)
  for (const a of [mine, theirs, chooser]) a?.setPaused(true);
  arena?.dispose();
  arena = createArena($("d-arena"), {
    mine: { species: state.my_pet.species, growth: growthOf(state.my_pet.xp) },
    theirs: { species: state.partner_pet.species, growth: growthOf(state.partner_pet.xp) },
  });
  renderDuelScores();
  duelTick();
}

function duelTick() {
  if (!duel || current !== "duel") return;
  const now = serverNow();
  const before = now < duel.startsAt;
  $("d-count").hidden = !before;
  $("d-tiles").hidden = before;
  if (before) {
    setText("d-count", String(Math.ceil((duel.startsAt - now) / 1000)));
  } else if (now < duel.endsAt) {
    if (!duel.started) { duel.started = true; nextDuelSentence(); }
    setText("d-timer", `⏱ ${Math.ceil((duel.endsAt - now) / 1000)} s`);
  } else {
    return endDuel();
  }
  setTimeout(duelTick, 200);
}

function nextDuelSentence() {
  const entry = duel.deck.next();
  if (!entry) return; // aucune phrase disponible (pas de leçon visible)
  setText("d-prompt", entry.item.tr);
  duel.locked = false;
  mountTiles(
    { built: $("d-built"), pool: $("d-pool"), solution: $("d-solution"), check: $("d-check") },
    entry.item, makeTiles(entry.item, entry.items), () => duel.locked, onDuelAnswer,
  );
}

async function onDuelAnswer(ok) {
  const id = duel.id;
  duel.locked = true;
  // 1 s après une bonne réponse (le serveur accepte au plus un point par seconde), 1,5 s après une erreur
  setTimeout(() => { if (duel?.id === id && serverNow() < duel.endsAt) nextDuelSentence(); }, ok ? 1000 : 1500);
  if (!ok) return;
  duel.myScore++; // affichage immédiat ; la réponse du serveur fait foi
  arena?.pull("me"); // mon animal tire la corde
  renderDuelScores();
  try {
    const d = await api.duelPoint(id);
    if (duel?.id !== id) return;
    duel.myScore = d.my_score;
    if (d.their_score > duel.theirScore) arena?.pull("them");
    duel.theirScore = Math.max(duel.theirScore, d.their_score);
    renderDuelScores();
    notify("point", { id, score: d.my_score });
  } catch (e) { if (duel?.id === id && !duel.finished) fail(e); } // après la fin, le refus est normal
}

function renderDuelScores() {
  setText("d-my-score", String(duel.myScore));
  setText("d-their-score", String(duel.theirScore));
  arena?.setTug((tugPosition(duel.myScore, duel.theirScore) - 50) / 45); // 50 % = égalité → 0
}

async function endDuel() {
  if (!duel || duel.finished) return;
  duel.finished = true;
  duel.locked = true;
  const L = t();
  const id = duel.id;
  duelLeft = id; // ne jamais y revenir, même depuis un état pas encore rafraîchi
  setText("de-result", L.duelFinishing);
  setText("de-score", "");
  setText("de-coins", "");
  setText("de-back", L.back);
  $("d-tiles").hidden = true; // le terrain reste visible pour l'animation de fin
  $("d-count").hidden = true;
  $("d-end").hidden = false;
  let d = null;
  // L'horloge du téléphone peut avoir un peu d'avance : on réessaie quelques secondes
  for (let i = 0; i < 6; i++) {
    try { d = await api.finishDuel(id); } catch (e) { fail(e); break; }
    if (d.status === "done") break;
    await new Promise(r => setTimeout(r, 1000));
  }
  duel = null;
  if (d?.status !== "done") return setText("de-result", L.duelLater);
  localStorage.setItem(`duel_seen_${id}`, "1");
  arena?.finish(d.result);
  setText("de-result", L.duelResult[d.result]);
  setText("de-score", `${d.my_score} – ${d.their_score}`);
  setText("de-coins", d.result === "win" ? `+${2 * d.stake} 🪙` : d.result === "draw" ? `↩ ${d.stake} 🪙` : `−${d.stake} 🪙`);
  refresh();
}

function leaveDuelScreen() {
  arena?.dispose();
  arena = null;
  for (const a of [mine, theirs]) a?.setPaused(false);
  show("home");
  if (state) route(state);
}
$("de-back").onclick = leaveDuelScreen;
$("d-quit").onclick = () => {
  duelLeft = duel?.id ?? null; // les points marqués restent ; le duel se règle tout seul à la fin
  duel = null;
  leaveDuelScreen();
};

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
  if (["quiz", "end", "choose", "lesson", "duel"].includes(current)) return;
  // Invitation en attente : 5 s (au cas où un message temps réel se perd)
  const every = current === "home" && state.duel?.status !== "pending" ? 60_000 : 5_000;
  if (Date.now() - lastRefresh < every) return;
  lastRefresh = Date.now();
  refresh();
}, 5_000);

boot();
