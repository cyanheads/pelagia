/** src/main.ts — browser events and the requestAnimationFrame clock. */
import { Motion, type Species, species } from './ocean/motion';
import { renderer } from './ocean/render';
import { Resolution } from './ocean/resolution';
import { instrument } from './sound/instrument';

function element<T extends HTMLElement = HTMLElement>(selector: string) {
  const target = document.querySelector<T>(selector);
  if (!target) throw new Error(`Missing ${selector} in index.html`);
  return target;
}

const canvas = element<HTMLCanvasElement>('canvas');
const main = element('main');
const dialog = element<HTMLDialogElement>('dialog');
const title = element('h1');
const sound = element('#sound');
const show = element('#show');
const full = element('#full');
const pause = element('#pause');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const motion = new Motion(innerWidth, innerHeight);
let audio: AudioContext | undefined;
let song: ReturnType<typeof instrument> | undefined;
let audible = false;
let paused = reduced.matches;
let lastNotice: number | undefined;
function notify(message: string, persist = false) {
  const notice = element('#notice');
  notice.textContent = message;
  clearTimeout(lastNotice);
  if (!persist)
    lastNotice = window.setTimeout(() => {
      notice.textContent = '';
    }, 2200);
}

function indicateSound(value: boolean) {
  audible = value;
  sound.ariaPressed = String(value);
  element('#sound-label').textContent = value ? 'Sound on' : 'Sound off';
}

async function toggleSound() {
  try {
    audio ??= new AudioContext();
    song ??= instrument(audio, motion.kind.hz);
    indicateSound(!audible);
    song.volume(audible);
    if (audible) {
      await audio.resume();
      if (audible) {
        song.swell(motion.holding);
        song.tune(motion.kind.hz);
      }
    } else {
      // Fade out before stopping the oscillators and reverb. Sound may be back on by then.
      await new Promise((resolve) => setTimeout(resolve, 200));
      if (!audible) await audio.suspend();
    }
  } catch {
    indicateSound(false);
    song?.volume(false);
    notify('Sound is unavailable. Check audio permissions for this tab.');
  }
}
sound.onclick = toggleSound;

function oceanContext() {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false });
  if (!gl) {
    notify('Pelagia needs WebGL 2. Enable graphics acceleration or use another browser.', true);
    main.hidden = true;
    throw new Error('WebGL 2 is unavailable.');
  }
  return gl;
}

const gl = oceanContext();
const resolution = new Resolution();
let draw = renderer(gl, motion);
let previous = 0;
let frameId = 0;
let dirty = true;

function frame(now: number) {
  frameId = 0;
  const dt = previous ? (now - previous) / 1000 : 0;
  previous = now;
  const moving = !paused || motion.holding || motion.wave[2] < 2.25;
  if (moving) {
    if (!paused && resolution.sample(dt)) resizeBuffer();
    motion.step(dt, pointer !== null);
  }
  if (moving || dirty) {
    draw();
    dirty = false;
  }
  if (moving) requestFrame();
}
function requestFrame() {
  if (!frameId && !document.hidden && !gl.isContextLost()) frameId = requestAnimationFrame(frame);
}
function resizeBuffer() {
  const scale =
    resolution.scale *
    Math.min(devicePixelRatio, 2, Math.sqrt(3500000 / (innerWidth * innerHeight)));
  canvas.width = Math.max(1, Math.round(innerWidth * scale));
  canvas.height = Math.max(1, Math.round(innerHeight * scale));
}
function resize() {
  resizeBuffer();
  motion.resize(innerWidth, innerHeight);
  dirty = true;
  requestFrame();
}
window.addEventListener('resize', resize);
document.addEventListener('visibilitychange', async () => {
  previous = 0;
  if (document.hidden) {
    cancelAnimationFrame(frameId);
    frameId = 0;
  } else requestFrame();
  if (!audio) return;
  try {
    if (document.hidden) await audio.suspend();
    else if (audible) await audio.resume();
  } catch {
    indicateSound(false);
    song?.volume(false);
    notify('Sound was interrupted. Turn sound back on to resume.');
  }
});
canvas.addEventListener('webglcontextlost', (event) => {
  event.preventDefault();
  cancelAnimationFrame(frameId);
  frameId = 0;
  notify('Graphics paused. Waiting for WebGL to recover.', true);
});
canvas.addEventListener('webglcontextrestored', () => {
  notify('');
  previous = 0;
  draw = renderer(gl, motion);
  resize();
});

function setPaused(value: boolean) {
  paused = value;
  if (value) motion.wave[2] = 10;
  pause.textContent = value ? 'Resume motion' : 'Pause motion';
  previous = 0;
  requestFrame();
}
pause.onclick = () => {
  setPaused(!paused);
  dialog.close();
};
reduced.onchange = () => setPaused(reduced.matches);
function guide(event: PointerEvent) {
  const x = event.clientX / innerWidth;
  const y = event.clientY / innerHeight;
  motion.guide(x, y);
  if (audible) song?.guide(x, y);
}
let pointer: number | null = null;
let keyHeld = false;
function start() {
  motion.holding = true;
  if (audible) song?.swell(true);
  if (paused) {
    previous = 0;
    requestFrame();
  }
}
function release() {
  if (pointer !== null || keyHeld || !motion.holding) return;
  motion.bloom();
  song?.swell(false);
  if (audible) song?.bloom(motion.charge);
}
canvas.onpointerdown = (event) => {
  if (pointer !== null || event.button !== 0) return;
  pointer = event.pointerId;
  canvas.setPointerCapture(pointer);
  guide(event);
  start();
};
canvas.onpointermove = (event) => {
  if (event.isPrimary && (pointer === null || pointer === event.pointerId)) guide(event);
};
function endPointer(event: PointerEvent) {
  if (pointer === event.pointerId) {
    pointer = null;
    release();
  }
}
canvas.onpointerup = endPointer;
canvas.onpointercancel = endPointer;
canvas.onlostpointercapture = endPointer;
window.onblur = () => {
  keyHeld = false;
  pointer = null;
  motion.holding = false;
  song?.swell(false);
};
const steps = species.map((kind) => {
  const button = document.createElement('button');
  button.type = 'button';
  button.title = kind.name;
  button.ariaLabel = kind.name;
  button.ariaCurrent = String(motion.kind === kind);
  button.onclick = () => select(kind);
  element('.steps').append(button);
  return button;
});
const numberLabel = (n: number) => String(n).padStart(2, '0');
element('#count').textContent = numberLabel(species.length);
function select(kind: Species) {
  if (kind === motion.kind) return;
  motion.kind = kind;
  if (audible) song?.tune(kind.hz);
  title.textContent = kind.name;
  document.title = `Pelagia — ${kind.name}`;
  element('#current').textContent = numberLabel(species.indexOf(kind) + 1);
  steps.forEach((button, i) => {
    button.ariaCurrent = String(kind === species[i]);
  });
  document.documentElement.style.setProperty(
    '--aqua',
    `rgb(${kind.light.map((v) => Math.round(104 + v * 151)).join(' ')})`,
  );
  if (!reduced.matches)
    title.animate(
      [
        { opacity: 0.18, transform: 'translateY(7px)' },
        { opacity: 1, transform: 'none' },
      ],
      { duration: 650, easing: 'ease-out' },
    );
  if (paused) {
    motion.light.set(kind.light);
    motion.silk.set(kind.silk);
    motion.fire.set(kind.fire);
    motion.shape.set(kind.shape);
    dirty = true;
    requestFrame();
  } else if (!motion.holding) motion.bloom();
}
function cycle(direction: number) {
  const index = (species.indexOf(motion.kind) + direction + species.length) % species.length;
  const kind = species[index];
  if (kind) select(kind);
}
element('#prev').onclick = () => cycle(-1);
element('#next').onclick = () => cycle(1);
element('#info').onclick = () => dialog.showModal();
dialog.onclick = (event) => {
  if (event.target === dialog) dialog.close();
};
function toggleUI() {
  main.inert = !main.inert;
  show.hidden = !main.inert;
}
element('#hide').onclick = toggleUI;
show.onclick = toggleUI;
full.hidden = element('#full-key').hidden = !document.fullscreenEnabled;
async function fullscreen() {
  if (full.hidden) return;
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    notify('Fullscreen is unavailable in this window.');
  }
}
full.onclick = fullscreen;
function save() {
  if (gl.isContextLost()) return;
  const name = motion.kind.name;
  draw();
  canvas.toBlob((blob) => {
    if (!blob) {
      notify('Could not save this frame.');
      return;
    }
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `Pelagia-${name}-${Date.now()}.png`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(link.href), 30000);
  });
}
element('#save').onclick = save;

// A clicked button would keep focus and take the next Space press meant for the bell.
window.onmousedown = (event) => {
  if (event.target instanceof Element && event.target.closest('button')) event.preventDefault();
};
window.onkeydown = async (event) => {
  if (event.metaKey || event.ctrlKey || event.altKey || dialog.open || event.repeat) return;
  switch (event.key.toLowerCase()) {
    case 'arrowleft':
      cycle(-1);
      break;
    case 'arrowright':
      cycle(1);
      break;
    case ' ':
      if (event.target instanceof HTMLButtonElement && event.target.matches(':focus-visible'))
        return;
      event.preventDefault();
      keyHeld = true;
      start();
      break;
    case 'm':
      await toggleSound();
      break;
    case 's':
      save();
      break;
    case 'f':
      await fullscreen();
      break;
    case 'h':
      toggleUI();
      break;
    case 'escape':
      if (main.inert) toggleUI();
      break;
  }
};
window.onkeyup = (event) => {
  if (event.key === ' ' && keyHeld) {
    keyHeld = false;
    release();
  }
};
setPaused(paused);
resize();
