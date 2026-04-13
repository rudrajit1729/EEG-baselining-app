# Study baseline app (EEG calibration tasks)

A **browser-based** tool to run three standard **2-minute** baseline blocks used in EEG and BCI studies: **mental arithmetic**, **eyes-open rest**, and **guided eye movements**. It is intended as a **cross-platform** alternative to macOS-only recorder software when you need a simple, consistent stimulus presentation (for example with **OpenBCI** or other headsets that are not supported by vendor-specific calibration apps).

The tasks mirror common lab protocols (including descriptions in published work that use mental math, passive rest, and structured eye movements for calibration or baselining). **This app does not record EEG**; it only presents instructions and timers. Pair it with your acquisition software and event markers as your lab requires.

---

## Features

| Block | Duration | What the participant does |
|--------|----------|---------------------------|
| **Mental mathematics** | 2:00 | Continuous mental calculation on randomly generated **multiplication** (~55%) and **addition** problems; **in-head only** (no speaking or writing). |
| **Resting** | 2:00 | **Eyes open**, no assigned cognitive task; sit still and relax; minimize head and body movement. |
| **Eye movements** | 2:00 | **Scripted** sequence: deliberate blinks, **smooth pursuit of a moving dot** for horizontal and vertical sweeps, natural blinks, eyes closed, then central fixation (see [Eye-movement script](#eye-movement-script) below). |

Additional behavior:

- **Math difficulty**: Easy / Moderate / Hard (operand ranges differ; see [Math problem generation](#math-problem-generation)).
- **Block order**: any of the **six permutations** of Math, Rest, and Eye (e.g. Rest → Eye → Math); default is Math → Rest → Eye.
- **Fullscreen** mode for a clean display on a lab monitor.
- **Keyboard shortcuts** during the session (see [Keyboard shortcuts](#keyboard-shortcuts)).
- **No audio** by default (avoids unexpected auditory evoked responses during baseline).

---

## Requirements

- A **modern desktop or mobile browser** (Chrome, Firefox, Safari, Edge).
- **Optional but recommended**: a **local HTTP server** so fonts load reliably and fullscreen behaves consistently (opening `index.html` directly as `file://` works for basic use; Google Fonts may require network access).

No Node.js, Python packages, or build step are required unless you choose to serve the files with a small static server.

---

## Quick start

### Option A: Open the file directly

1. Clone or copy this folder to the machine that faces the participant.
2. Double-click **`index.html`** or drag it into a browser window.

### Option B: Local server (recommended)

From the project directory:

```bash
cd study-baseline-app
python3 -m http.server 8765
```

Then open **http://localhost:8765** in the browser.

On macOS you can also use:

```bash
npx --yes serve -l 8765
```

### Running a session

1. Choose **math difficulty** and **block order** on the setup screen.
2. Click **Begin session** (or have the experimenter start after EEG recording is ready).
3. Use **Fullscreen** if desired.
4. After all three blocks, **Session complete** appears; use **New session** to return to setup.

---

## Protocol details for methods sections

You can adapt the following text for IRB protocols or papers.

### Mental mathematics

- **Duration**: 2 minutes per participant (fixed in code as `DURATION_MS` in `app.js`).
- **Instruction**: Solve problems **mentally only**, as **quickly as comfortably possible**, for the entire block.
- **Stimulus**: One arithmetic expression at a time; participant advances with **Next problem** or **Space**.
- **Problem types**: Pseudo-random mix of **multiplication** and **addition** with difficulty governed by the selected tier.

### Resting

- **Duration**: 2 minutes.
- **Instruction**: No assigned task; **relax**; **eyes open** unless natural blinking; **minimize** head and body motion.

### Eye movements

- **Duration**: 2 minutes total, divided into **timed sub-segments** with on-screen text (and directional cues for horizontal/vertical segments).
- **Instruction**: Follow prompts; **move only the eyes** when requested; **keep the head still**.

---

## Math problem generation

Problems are generated in `generateMathProblem()` in **`app.js`**. Approximate operand ranges:

| Tier | Multiplication | Addition |
|------|----------------|----------|
| **Easy** | Two factors in roughly **12–99** | Two addends in roughly **50–999** |
| **Moderate** | Two factors in roughly **20–999** | Two addends in roughly **500–9999** |
| **Hard** | Two factors in roughly **100–9999** | Two addends in roughly **2000–99999** |

About **55%** of trials are multiplication and **45%** addition (see the `roll < 0.55` check in code). There is **no** correctness check or logging in the app; the task is **self-paced** cognitive load, not a scored test.

---

## Eye-movement script

Segments are defined in the `EYE_SEGMENTS` array in **`app.js`**. They are **synchronized** with the 2:00 countdown (shared clock anchor). Default timeline:

| Order | Duration | Cue (summary) |
|-------|----------|----------------|
| 1 | 20 s | Slow, deliberate blinks |
| 2 | 25 s | Horizontal: **follow the dot** as it moves left ↔ right (smooth pursuit) |
| 3 | 25 s | Vertical: **follow the dot** as it moves up ↔ down (smooth pursuit) |
| 4 | 20 s | Natural blinking |
| 5 | 15 s | Eyes closed |
| 6 | 15 s | Eyes open, fixate center |

**Total: 120 seconds.** To change wording or timing, edit `EYE_SEGMENTS` and ensure the **sum of `ms` values equals** `DURATION_MS` (or update `DURATION_MS` to match your new total).

---

## Keyboard shortcuts

| Key | Action |
|-----|--------|
| **Space** | During the **math** block only: show the **next** problem. |
| **F** | Toggle **fullscreen** (when not combined with Ctrl/Meta). |
| **Esc** | Browser default: usually **exit fullscreen**. |

---

## Project structure

```
study-baseline-app/
├── index.html    # Markup: setup + one screen per block
├── styles.css    # Layout and visual design
├── app.js        # Timers, math RNG, eye script, navigation
└── README.md     # This file
```

---

## Customization

| Goal | Where to change |
|------|------------------|
| Block length (e.g. 3 minutes) | `DURATION_MS` in **`app.js`**; if you change eye block length, adjust **`EYE_SEGMENTS`** so total `ms` matches. |
| Eye protocol text or timing | `EYE_SEGMENTS` in **`app.js`** |
| Math difficulty ranges | `generateMathProblem()` in **`app.js`** |
| Add custom order presets | New `<input type="radio" name="order" value="math,rest,eye">` entries in **`index.html`** (comma-separated: `math`, `rest`, `eye`); flow is driven by **`phaseOrder`** / **`parsePhaseOrder`** in **`app.js`** |
| Visual styling | **`styles.css`** |

---

## Limitations and integration notes

- **No EEG I/O**: The app does not connect to OpenBCI, LSL, or triggers. For event alignment, use your recording software’s manual markers, hardware triggers, or a separate integration layer.
- **No logging**: Problem lists, timestamps, and segment boundaries are **not** saved. Add logging or LSL events in `app.js` if you need them for analysis.
- **Clock**: Timers use `performance.now()` in the browser; they are adequate for block-level baselining but not a substitute for hardware-synchronized triggers for millisecond-critical designs.
- **Fonts**: The UI loads **DM Sans** and **JetBrains Mono** from Google Fonts; offline labs may wish to bundle local fonts or remove the font links in **`index.html`**.
- **Accessibility**: Large text and `aria-live` regions are used where appropriate; adjust further if your IRB requires specific accessibility measures.

---

## Troubleshooting

| Issue | Suggestion |
|-------|------------|
| Fonts do not load | Use a local server and allow network access, or switch to system fonts in CSS. |
| Fullscreen blocked | Browser may require a **user gesture**; use the Fullscreen button or **F** after clicking the page. |
| Participant advances math too slowly | Experimenter can remind them to use **Space** or **Next problem**; consider **Hard** tier only if appropriate. |
| Need exact replication of another lab’s script | Compare your target paper’s timings verbatim and edit **`EYE_SEGMENTS`** (and possibly block order) to match. |

---

## License and attribution

If you use this in publications, cite your **EEG hardware**, **acquisition software**, and the **original protocol** you are following. This repository is a minimal presentation layer; it is not affiliated with MIT, BioSignal, or OpenBCI.

---

## Version note

Behavior described here matches the **`app.js`** / **`index.html`** shipped in this folder (three 2-minute blocks, **six** block-order options, three math tiers, six eye segments totaling 120 s). If you fork the project, update this README when you change timings or instructions so your methods section stays accurate.
