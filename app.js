/**
 * EEG baseline: 2-minute mental math, rest, and guided eye movements.
 */

const DURATION_MS = 2 * 60 * 1000;

const screens = {
  setup: document.getElementById("screen-setup"),
  math: document.getElementById("screen-math"),
  rest: document.getElementById("screen-rest"),
  eye: document.getElementById("screen-eye"),
  done: document.getElementById("screen-done"),
};

const els = {
  mathTimer: document.getElementById("math-timer"),
  mathProblem: document.getElementById("math-problem"),
  restTimer: document.getElementById("rest-timer"),
  eyeTimer: document.getElementById("eye-timer"),
  eyeCue: document.getElementById("eye-cue"),
  eyeSub: document.getElementById("eye-sub"),
  eyeChase: document.getElementById("eye-chase"),
  eyeDot: document.getElementById("eye-dot"),
  phaseMath: document.querySelector("#screen-math .phase-label"),
  phaseRest: document.querySelector("#screen-rest .phase-label"),
  phaseEye: document.querySelector("#screen-eye .phase-label"),
};

let difficulty = "medium";

/** @type {("math" | "rest" | "eye")[]} */
let phaseOrder = ["math", "rest", "eye"];

/** 0-based index of the block currently running */
let phaseIndex = 0;

let timerId = null;
let eyeScriptId = null;

function showScreen(name) {
  Object.values(screens).forEach((el) => {
    el.classList.remove("screen-active");
  });
  screens[name].classList.add("screen-active");
}

function formatTime(ms) {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function randInt(min, max) {
  return min + Math.floor(Math.random() * (max - min + 1));
}

/**
 * @param {"easy" | "medium" | "hard"} level
 */
function generateMathProblem(level) {
  const roll = Math.random();
  if (roll < 0.55) {
    let a;
    let b;
    if (level === "easy") {
      a = randInt(12, 99);
      b = randInt(12, 99);
    } else if (level === "medium") {
      a = randInt(20, 999);
      b = randInt(20, 999);
    } else {
      a = randInt(100, 9999);
      b = randInt(100, 9999);
    }
    return { text: `${a} × ${b}`, kind: "mul" };
  }
  let a;
  let b;
  if (level === "easy") {
    a = randInt(50, 999);
    b = randInt(50, 999);
  } else if (level === "medium") {
    a = randInt(500, 9999);
    b = randInt(500, 9999);
  } else {
    a = randInt(2000, 99999);
    b = randInt(2000, 99999);
  }
  return { text: `${a} + ${b}`, kind: "add" };
}

function clearTimers() {
  if (timerId !== null) {
    clearInterval(timerId);
    timerId = null;
  }
  if (eyeScriptId !== null) {
    clearInterval(eyeScriptId);
    eyeScriptId = null;
  }
}

/**
 * @param {number} [anchorStartMs] - shared start time for synchronized scripts (e.g. eye cues)
 */
function runCountdown(displayEl, durationMs, onDone, anchorStartMs) {
  const start = anchorStartMs ?? performance.now();
  function tick() {
    const elapsed = performance.now() - start;
    const left = durationMs - elapsed;
    displayEl.textContent = formatTime(left);
    if (left <= 0) {
      clearTimers();
      displayEl.textContent = "00:00";
      onDone();
    }
  }
  tick();
  timerId = setInterval(tick, 250);
}

function nextMathProblem() {
  const p = generateMathProblem(difficulty);
  els.mathProblem.textContent = p.text;
}

/**
 * Guided eye protocol: blinks, horizontal/vertical movements, eyes closed.
 * Segments sum to 120s; instructions rotate for clear EEG markers.
 * @type {ReadonlyArray<{ ms: number, cue: string, sub: string, arrows?: "h"|"v"|null }>}
 */
const EYE_SEGMENTS = [
  { ms: 20_000, cue: "Blink slowly and deliberately", sub: "Full blinks every few seconds; head still", arrows: null },
  {
    ms: 25_000,
    cue: "Follow the dot — left and right",
    sub: "Keep your head still; move only your eyes. Smooth pursuit.",
    arrows: "h",
  },
  {
    ms: 25_000,
    cue: "Follow the dot — up and down",
    sub: "Keep your head still; move only your eyes. Smooth pursuit.",
    arrows: "v",
  },
  { ms: 20_000, cue: "Blink naturally", sub: "Quick, comfortable blinks", arrows: null },
  { ms: 15_000, cue: "Eyes open — fixate on the center", sub: "Steady gaze; blink when needed", arrows: null },
  { ms: 15_000, cue: "Keep your eyes closed", sub: "Relax; minimal face movement", arrows: null },
];

function eyeSegmentsTotalMs() {
  return EYE_SEGMENTS.reduce((s, x) => s + x.ms, 0);
}

function setEyeChaseMode(mode) {
  const chase = els.eyeChase;
  const dot = els.eyeDot;
  if (!chase || !dot) return;

  chase.classList.remove("eye-chase--horizontal", "eye-chase--vertical", "eye-chase--hidden");

  if (mode === "h") {
    chase.classList.add("eye-chase--horizontal");
    chase.setAttribute("aria-hidden", "false");
    void dot.offsetWidth;
    dot.style.animation = "none";
    void dot.offsetWidth;
    dot.style.animation = "";
    return;
  }
  if (mode === "v") {
    chase.classList.add("eye-chase--vertical");
    chase.setAttribute("aria-hidden", "false");
    void dot.offsetWidth;
    dot.style.animation = "none";
    void dot.offsetWidth;
    dot.style.animation = "";
    return;
  }

  chase.classList.add("eye-chase--hidden");
  chase.setAttribute("aria-hidden", "true");
  dot.style.animation = "none";
}

function startEyeScript(startTime) {
  let acc = 0;
  const boundaries = EYE_SEGMENTS.map((seg) => {
    acc += seg.ms;
    return acc;
  });

  let prevSegmentIndex = -1;

  function updateEyeCue(elapsed) {
    let i = 0;
    while (i < boundaries.length && elapsed >= boundaries[i]) i++;
    i = Math.min(i, EYE_SEGMENTS.length - 1);
    const seg = EYE_SEGMENTS[i];

    if (i !== prevSegmentIndex) {
      prevSegmentIndex = i;
      if (seg.arrows === "h") {
        setEyeChaseMode("h");
      } else if (seg.arrows === "v") {
        setEyeChaseMode("v");
      } else {
        setEyeChaseMode("off");
      }
    }

    els.eyeCue.textContent = seg.cue;
    els.eyeSub.textContent = seg.sub;
  }

  updateEyeCue(0);
  eyeScriptId = setInterval(() => {
    const elapsed = performance.now() - startTime;
    updateEyeCue(elapsed);
  }, 400);
}

function setPhaseLabels() {
  const blockNum = (phase) => phaseOrder.indexOf(phase) + 1;
  els.phaseMath.textContent = `Block ${blockNum("math")} — Mental mathematics`;
  els.phaseRest.textContent = `Block ${blockNum("rest")} — Resting (eyes open)`;
  els.phaseEye.textContent = `Block ${blockNum("eye")} — Eye movements & blinks`;
}

/**
 * @param {string} raw - comma-separated: math, rest, eye
 * @returns {("math"|"rest"|"eye")[]}
 */
function parsePhaseOrder(raw) {
  const parts = raw.split(",").map((s) => s.trim().toLowerCase());
  const valid = new Set(["math", "rest", "eye"]);
  const phases = [];
  for (const p of parts) {
    if (valid.has(p)) phases.push(/** @type {"math"|"rest"|"eye"} */ (p));
  }
  if (phases.length !== 3 || new Set(phases).size !== 3) {
    return ["math", "rest", "eye"];
  }
  return phases;
}

function onBlockComplete() {
  phaseIndex++;
  if (phaseIndex >= phaseOrder.length) {
    showScreen("done");
    return;
  }
  runPhase(phaseOrder[phaseIndex]);
}

/**
 * @param {"math"|"rest"|"eye"} phase
 */
function runPhase(phase) {
  if (phase === "math") {
    showScreen("math");
    nextMathProblem();
    runCountdown(els.mathTimer, DURATION_MS, onBlockComplete);
    return;
  }
  if (phase === "rest") {
    showScreen("rest");
    runCountdown(els.restTimer, DURATION_MS, onBlockComplete);
    return;
  }
  showScreen("eye");
  const total = eyeSegmentsTotalMs();
  if (Math.abs(total - DURATION_MS) > 500) {
    console.warn("Eye script duration", total, "expected", DURATION_MS);
  }
  const start = performance.now();
  startEyeScript(start);
  runCountdown(els.eyeTimer, DURATION_MS, onBlockComplete, start);
}

function startFlow() {
  clearTimers();
  const diffInput = document.querySelector('input[name="difficulty"]:checked');
  difficulty = /** @type {"easy"|"medium"|"hard"} */ (diffInput?.value || "medium");
  const orderInput = document.querySelector('input[name="order"]:checked');
  phaseOrder = parsePhaseOrder(orderInput?.value || "math,rest,eye");

  phaseIndex = 0;
  setPhaseLabels();
  runPhase(phaseOrder[0]);
}

function requestFullscreen() {
  const el = document.documentElement;
  if (!document.fullscreenElement) {
    el.requestFullscreen?.().catch(() => {});
  } else {
    document.exitFullscreen?.().catch(() => {});
  }
}

document.getElementById("btn-start-flow").addEventListener("click", startFlow);
document.getElementById("btn-restart").addEventListener("click", () => {
  showScreen("setup");
});
document.getElementById("btn-next-math").addEventListener("click", nextMathProblem);
document.getElementById("btn-fullscreen").addEventListener("click", requestFullscreen);

document.addEventListener("keydown", (e) => {
  if (e.code === "Space" && screens.math.classList.contains("screen-active")) {
    e.preventDefault();
    nextMathProblem();
  }
  if (e.code === "KeyF" && !e.ctrlKey && !e.metaKey) {
    requestFullscreen();
  }
});

document.addEventListener("fullscreenchange", () => {
  const btn = document.getElementById("btn-fullscreen");
  btn.textContent = document.fullscreenElement ? "Exit fullscreen" : "Fullscreen";
});
