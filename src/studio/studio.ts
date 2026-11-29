// Behaviour of the mockup. Loaded when it is about to be seen.
import { escape, firstText, icon, initialScenes, isText, newSources, pictureOf, scenesMarkup, sourceFor, sourcesMarkup, themes, themeStyle, type Scene, type Source } from './model';

type Kind = 'Cut' | 'Fade' | 'Slide' | 'Swipe' | 'Luma wipe';
const KINDS: [Kind, string][] = [
  ['Cut', 'Switches at once.'],
  ['Fade', 'Blends one scene into the next.'],
  ['Slide', 'The next scene pushes the old one out.'],
  ['Swipe', 'The old scene slides off the next one.'],
  ['Luma wipe', 'Reveals the next scene in a pattern.'],
];
const calm = matchMedia('(prefers-reduced-motion: reduce)');

export function mount(root: HTMLElement) {
  const $ = <T extends HTMLElement = HTMLElement>(selector: string) => root.querySelector<T>(selector)!;
  const win = $('.rs-win');
  const layer = $('[data-layer]');
  const program = $('[data-program]');
  let scenes = initialScenes();
  let active = 'soon';
  let preview = '';
  let selected = firstText(scenes[0]);
  let studio = false;
  let live = false;
  let record = false;
  let kind: Kind = 'Fade';
  let draft: Kind = 'Fade';
  let theme = 'future';
  let modal = '';
  let planned = '';
  let count = 0;
  const muted = new Set<string>();
  const volumes: Record<string, number> = { Desktop: 80, Microphone: 65, Music: 40 };
  // Modules that are off, and what the Plugins window changes until it is saved.
  const off = new Set<string>();
  let offDraft = new Set<string>();
  const past: string[] = [];
  const future: string[] = [];

  const state = () => JSON.stringify({ scenes, active, selected });
  const remember = () => {
    past.push(state());
    if (past.length > 50) past.shift();
    future.length = 0;
  };
  const restore = (from: string[], to: string[]) => {
    const last = from.pop();
    if (!last) return;
    to.push(state());
    ({ scenes, active, selected } = JSON.parse(last));
    program.innerHTML = pictureOf(current());
    draw();
  };
  const current = (): Scene => scenes.find((scene) => scene.id === active) ?? scenes[0];
  const find = (id: string): Source | undefined => current().sources.find((s) => s.id === id);

  const html = (selector: string, markup: string) => {
    const element = $(selector);
    // Rebuilding what did not change would drop the keyboard focus.
    if (element.dataset.markup !== markup) {
      const focused = document.activeElement as HTMLElement | null;
      const key = focused && element.contains(focused)
        ? ['scene', 'do', 'id'].map((name) => focused.dataset[name] ? `[data-${name}="${focused.dataset[name]}"]` : '').join('')
        : '';
      const scroll = element.scrollTop;
      element.innerHTML = markup;
      element.dataset.markup = markup;
      element.scrollTop = scroll;
      if (key) element.querySelector<HTMLElement>(key)?.focus({ preventScroll: true });
    }
  };
  const toggle = (name: string, on: boolean, style: string, text: string, idle = '') => {
    const button = $(`.r-header [data-do="${name}"]`);
    button.classList.toggle(style, on);
    if (idle) button.classList.toggle(idle, !on);
    button.setAttribute('aria-pressed', String(on));
    const label = button.querySelector('span');
    if (label) label.textContent = text;
  };
  const draw = () => {
    html('[data-scenes]', scenesMarkup(scenes, active, studio ? preview : ''));
    html('[data-sources]', sourcesMarkup(current(), selected));
    $('[data-do="edit-text"]').hidden = !isText(find(selected));
    win.classList.toggle('is-studio-mode', studio);
    if (studio) html('[data-preview]', pictureOf(scenes.find((s) => s.id === preview) ?? current()));
    toggle('studio', studio, 'is-studio', '');
    toggle('record', record, 'is-danger', record ? 'Stop recording' : 'Record');
    toggle('live', live, 'is-live', live ? 'Stop streaming' : 'Go live', 'is-accent');
  };
  const redraw = () => {
    program.innerHTML = pictureOf(current());
    draw();
  };

  const play = (from: string, animated = kind) => {
    if (animated === 'Cut' || calm.matches || !program.animate) return;
    program.parentElement!.querySelectorAll('.is-old').forEach((old) => old.remove());
    const old = document.createElement('div');
    old.className = 'r-canvas is-old';
    old.innerHTML = from;
    program.after(old);
    const scale = studio ? 'scale(.79)' : 'none';
    const shifted = (x: string) => `translateX(${x})${studio ? ' scale(.79)' : ''}`;
    const frames: Record<string, Keyframe[]> = {
      Fade: [{ opacity: 1 }, { opacity: 0 }],
      Slide: [{ transform: scale }, { transform: shifted('-100%') }],
      Swipe: [{ transform: scale }, { transform: shifted('-100%') }],
      'Luma wipe': [{ clipPath: 'inset(0 0 0 0)' }, { clipPath: 'inset(0 0 0 100%)' }],
    };
    if (animated === 'Slide') {
      program.animate([{ transform: shifted('100%') }, { transform: scale }], { duration: 500, easing: 'ease-in-out' });
    }
    old.animate(frames[animated], { duration: 500, easing: 'ease-in-out' }).finished.finally(() => old.remove());
  };
  const go = (id: string) => {
    if (id === active) return;
    const before = program.innerHTML;
    remember();
    active = id;
    selected = firstText(current());
    redraw();
    play(before);
  };

  const shell = (title: string, width: number, body: string, footer: string, height = 0) =>
    `<div class="r-modal" role="dialog" aria-label="${title}" style="width:${width}px${height ? `;height:${height}px` : ''}"><header><span>${title}</span><button type="button" class="r-close" data-do="close" aria-label="Close">${icon('close', 14)}</button></header><div>${body}</div><footer>${footer}</footer></div>`;
  const act = (name: string, label: string, accent = false) =>
    `<button type="button" class="r-act${accent ? ' is-accent' : ''}" data-do="${name}">${label}</button>`;

  const modals: Record<string, () => string> = {
    'add-source': () => {
      // A module that is off brings no sources.
      const available = newSources.filter((entry) => !off.has(entry[2]));
      let body = '<div class="r-field">Search source types…</div>';
      if (!available.length) body += '<div class="r-muted">Every module with sources is off. Turn one on in Plugins.</div>';
      for (const group of new Set(available.map((entry) => entry[4]))) {
        body += `<div class="r-group">${group}</div><div class="r-tiles">`;
        newSources.forEach(([, name, plugin, image, its], index) => {
          if (its === group && !off.has(plugin)) body += `<button type="button" class="r-tile" data-new="${index}">${icon(image, 20)}<span><b>${name}</b><small>${plugin}</small></span></button>`;
        });
        body += '</div>';
      }
      return shell('Add Source', 800, body, act('close', 'Cancel'), 640);
    },
    'edit-text': () => {
      const s = find(selected);
      return shell('Edit text', 420, `<div class="r-muted" style="font-size:11px">${escape(s?.name ?? '')}</div>` +
        `<input class="r-input" type="text" maxlength="60" autocomplete="off" aria-label="Text" value="${escape(s?.text ?? '')}">` +
        '<div class="r-error" role="alert" hidden>Enter the text first</div>', act('close', 'Cancel') + act('apply-text', 'Apply', true));
    },
    mixer: () => shell('Audio Mixer', 800, Object.keys(volumes).map((name) => {
      const quiet = muted.has(name);
      const small = (what: string, label: string, content: string) => `<button type="button" class="r-small" data-do="${what}" data-id="${name}" aria-label="${label} ${name}">${content}</button>`;
      return `<div class="r-channel${quiet ? ' is-muted' : ''}"><div><span class="r-name">${name}</span>${small('mute', quiet ? 'Unmute' : 'Mute', icon(quiet ? 'volume-x' : 'volume', 14))}</div>` +
        `<div><span class="r-meter"><i style="--v:${volumes[name] / 100}"></i></span>${small('quieter', 'Quieter', '&nbsp;-5')}${small('louder', 'Louder', '&nbsp;+5')}<span>${volumes[name]}%</span></div></div>`;
    }).join(''), act('close', 'Close')),
    transitions: () => shell('Transition between scenes', 860, `<div class="r-columns" style="grid-template-columns:340px 1fr"><div>${KINDS.map(([name, text]) =>
      `<button type="button" class="r-kind${name === draft ? ' is-on' : ''}" data-kind="${name}"><span><b>${name}</b><small>${text}</small></span>${name === kind ? '<em>In use</em>' : ''}</button>`).join('')}</div>` +
      '<div><div class="r-play"><span>Next</span><span data-now>Now</span></div></div></div>', act('close', 'Cancel') + act('apply-kind', 'Apply', true)),
    plugins: () => {
      const all = [...new Set(newSources.map((entry) => entry[2])), 'obs-filters', 'obs-transitions', 'obs-x264', 'obs-vst', 'rtmp-services'];
      return shell('Plugins', 800, `<div class="r-columns" style="grid-template-columns:200px 1fr"><div><div class="r-muted">Profiles</div><div class="r-nav is-on">default (applied)</div><div class="r-nav">+ New profile</div></div>` +
        `<div><div class="r-muted">Discovered modules (${all.length})</div>${all.map((name) => `<div class="r-line"><span>${name}</span><button type="button" class="r-act${offDraft.has(name) ? '' : ' is-accent'}" data-do="module" data-id="${name}" aria-pressed="${!offDraft.has(name)}" style="height:27px">${offDraft.has(name) ? 'Off' : 'On'}</button></div>`).join('')}</div></div>`,
        act('close', 'Cancel') + act('save-modules', 'Save', true), 560);
    },
    templates: () => shell('Templates', 560, `<div class="r-card2"><button type="button" data-do="import">${icon('folder', 26)}<b>Import a template</b><small>Opens a .revotemplate file. You see what is in it and choose what to add.</small></button>` +
      `<button type="button" data-do="close">${icon('plus', 26)}<b>Create a template</b><small>Saves scenes or sources, with their filters, images, and other files.</small></button></div>`, act('close', 'Cancel')),
    settings: () => shell('Settings', 1040, `<div class="r-settings"><div>${[['sliders', 'General'], ['layers', 'Look'], ['media', 'Broadcast'], ['record', 'Output'], ['volume', 'Audio'], ['video', 'Video'], ['sliders', 'Shortcuts'], ['user', 'Accessibility'], ['file-text', 'Other']]
      .map(([image, name]) => `<div class="r-nav${name === 'Look' ? ' is-on' : ''}">${icon(image, 14)}${name}</div>`).join('')}</div><div><div style="font-size:14px;margin-bottom:8px">Interface style</div><div class="r-tiles">${themes.map((entry) =>
      `<button type="button" class="r-theme${entry.id === theme ? ' is-on' : ''}" data-theme="${entry.id}" aria-pressed="${entry.id === theme}"><i>${[0, 2, 8, 9, 10].map((c) => `<u style="background:${entry.colors[c]}"></u>`).join('')}</i><span style="background:${entry.colors[1]};color:${entry.colors[6]}">${entry.name}</span></button>`).join('')}</div></div></div>`,
      act('close', 'Cancel') + act('close', 'Save', true), 560),
    planner: () => {
      const scene = current();
      return shell(`Graphic Planner: ${escape(scene.name)}`, 1040, `<div class="r-columns" style="grid-template-columns:690px 1fr"><div class="r-planner"><div class="r-canvas">${pictureOf(scene)}${[...scene.sources].reverse().filter((s) => s.visible && s.w).map((s) =>
        `<div class="r-handle${s.id === planned ? ' is-on' : ''}" data-handle="${s.id}" style="left:${s.x}px;top:${s.y}px;width:${s.w}px;height:${s.h}px"></div>`).join('')}</div></div><div>${scene.sources.map((s) =>
        `<button type="button" class="r-pick${s.id === planned ? ' is-on' : ''}" data-pick="${s.id}">${icon(s.icon, 14)}<span class="r-name">${escape(s.name)}</span></button>`).join('')}</div></div>`,
        act('undo', 'Undo') + act('close', 'Save', true));
    },
  };
  const show = (name: string) => {
    if (name === 'plugins' && modal !== 'plugins') offDraft = new Set(off);
    modal = name;
    layer.hidden = !modals[name];
    const scroll = layer.querySelector('.r-modal>div')?.scrollTop ?? 0;
    layer.innerHTML = modals[name]?.() ?? '';
    const body = layer.querySelector('.r-modal>div');
    if (body) body.scrollTop = scroll;
  };
  const paint = (id: string) => {
    const next = themes.find((entry) => entry.id === id) ?? themes[0];
    theme = next.id;
    win.style.cssText = themeStyle(next);
    win.classList.toggle('is-square', Boolean(next.square));
    if (modal === 'settings') show('settings');
  };
  const move = (id: string, by: number) => {
    const list = current().sources;
    const from = list.findIndex((s) => s.id === id);
    const to = from + by;
    if (from < 0 || to < 0 || to >= list.length) return;
    remember();
    list.splice(to, 0, ...list.splice(from, 1));
    redraw();
  };

  const actions: Record<string, (id: string) => void> = {
    undo: () => { restore(past, future); if (modal === 'planner') show('planner'); },
    redo: () => restore(future, past),
    studio: () => { studio = !studio; preview = studio ? (scenes.find((s) => s.id !== active) ?? scenes[0]).id : ''; draw(); },
    record: () => { record = !record; draw(); },
    live: () => { live = !live; draw(); },
    settings: () => show('settings'),
    close: () => show(''),
    'add-source': () => show('add-source'),
    'edit-text': () => {
      if (!isText(find(selected))) return;
      show('edit-text');
      const input = layer.querySelector<HTMLInputElement>('.r-input');
      input?.focus({ preventScroll: true });
      input?.select();
    },
    'apply-text': () => {
      const s = find(selected);
      const input = layer.querySelector<HTMLInputElement>('.r-input');
      if (!s || !input) return;
      if (!input.value.trim()) {
        layer.querySelector<HTMLElement>('.r-error')!.hidden = false;
        input.focus({ preventScroll: true });
        return;
      }
      if (input.value !== s.text) {
        remember();
        s.text = input.value;
      }
      show('');
      redraw();
      $('[data-do="edit-text"]').focus({ preventScroll: true });
    },
    'add-scene': () => {
      remember();
      count += 1;
      const id = `new-${count}`;
      scenes.push({ id, name: `scene-${count}`, sources: [] });
      selected = '';
      const before = program.innerHTML;
      active = id;
      redraw();
      play(before);
      const list = $('[data-scenes]');
      list.scrollTop = list.scrollHeight;
    },
    eye: (id) => { const s = find(id); if (s) { remember(); s.visible = !s.visible; redraw(); } },
    lock: (id) => { const s = find(id); if (s) { remember(); s.locked = !s.locked; draw(); } },
    up: (id) => move(id, -1),
    down: (id) => move(id, 1),
    edit: (id) => { planned = id; show('planner'); },
    mute: (id) => { if (!muted.delete(id)) muted.add(id); show('mixer'); },
    quieter: (id) => { volumes[id] = Math.max(0, volumes[id] - 5); show('mixer'); },
    louder: (id) => { volumes[id] = Math.min(200, volumes[id] + 5); show('mixer'); },
    module: (id) => { if (!offDraft.delete(id)) offDraft.add(id); show('plugins'); },
    'save-modules': () => { off.clear(); offDraft.forEach((name) => off.add(name)); show(''); },
    'apply-kind': () => { kind = draft; show(''); },
    import: () => {
      remember();
      count += 1;
      const pattern = initialScenes()[2];
      pattern.id = `new-${count}`;
      pattern.name = 'From template';
      pattern.sources.forEach((s) => { s.id += `-${count}`; if (s.text) s.text = 'New intro'; });
      scenes.push(pattern);
      show('');
      const before = program.innerHTML;
      active = pattern.id;
      selected = firstText(pattern);
      redraw();
      play(before);
    },
  };

  root.addEventListener('click', (event) => {
    const target = (event.target as Element).closest<HTMLElement>('[data-do],[data-scene],[data-tool],[data-new],[data-kind],[data-theme],[data-pick],[data-source]');
    if (!target || !root.contains(target)) return;
    root.dispatchEvent(new CustomEvent('studio:used'));
    const { do: name, id, scene, tool, theme: look, pick } = target.dataset;
    if (name) actions[name]?.(id ?? '');
    else if (scene) {
      if (studio && preview !== scene) { preview = scene; draw(); } else go(scene);
    } else if (tool) {
      draft = kind;
      planned = current().sources.find((s) => s.w && s.w < 600)?.id ?? '';
      show(tool);
    } else if (target.dataset.new) {
      const [what, label, , image] = newSources[Number(target.dataset.new)];
      remember();
      count += 1;
      const s = sourceFor(what, label, image, `added-${count}`);
      current().sources.unshift(s);
      selected = s.id;
      show('');
      redraw();
    } else if (target.dataset.kind) {
      draft = target.dataset.kind as Kind;
      show('transitions');
      const now = layer.querySelector<HTMLElement>('[data-now]');
      const shapes: Record<string, Keyframe[]> = {
        Fade: [{ opacity: 1 }, { opacity: 0 }],
        Slide: [{ transform: 'none' }, { transform: 'translateX(-100%)' }],
        Swipe: [{ transform: 'none' }, { transform: 'translateX(-100%)' }],
        'Luma wipe': [{ clipPath: 'inset(0)' }, { clipPath: 'inset(0 0 0 100%)' }],
        Cut: [{ opacity: 1 }, { opacity: 1, offset: 0.5 }, { opacity: 0, offset: 0.51 }, { opacity: 0 }],
      };
      if (now && !calm.matches) now.animate(shapes[draft], { duration: 900, delay: 200, fill: 'forwards', easing: 'ease-in-out' });
    } else if (look) paint(look);
    else if (pick) { planned = pick; show('planner'); }
    else if (target.dataset.source) { selected = target.dataset.source; draw(); }
  });
  root.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && (event.target as Element).matches('.r-input')) { event.preventDefault(); actions['apply-text'](''); }
    if (event.key === 'Escape' && modal) { show(''); event.stopPropagation(); }
  });

  // Sources are dragged in the planner.
  root.addEventListener('pointerdown', (event) => {
    const handle = (event.target as Element).closest<HTMLElement>('[data-handle]');
    if (!handle) return;
    planned = handle.dataset.handle!;
    const moved = find(planned);
    layer.querySelectorAll('.r-handle').forEach((other) => other.classList.toggle('is-on', other === handle));
    if (!moved || moved.locked) return;
    root.dispatchEvent(new CustomEvent('studio:used'));
    event.preventDefault();
    handle.setPointerCapture(event.pointerId);
    const scale = handle.getBoundingClientRect().width / handle.offsetWidth;
    const start = { x: event.clientX, y: event.clientY, left: moved.x, top: moved.y };
    const drawn = [...current().sources].reverse().filter((s) => s.visible);
    const picture = layer.querySelectorAll<HTMLElement>('.r-planner .pic')[drawn.indexOf(moved)];
    remember();
    const drag = (now: PointerEvent) => {
      moved.x = Math.round(start.left + (now.clientX - start.x) / scale);
      moved.y = Math.round(start.top + (now.clientY - start.y) / scale);
      for (const element of [handle, picture]) {
        if (!element) continue;
        element.style.left = `${moved.x}px`;
        element.style.top = `${moved.y}px`;
      }
    };
    const drop = () => {
      handle.removeEventListener('pointermove', drag);
      redraw();
    };
    handle.addEventListener('pointermove', drag);
    handle.addEventListener('lostpointercapture', drop, { once: true });
  });

  // Only while it is on screen.
  let left = 299;
  let timer = 0;
  new IntersectionObserver(([entry]) => {
    root.classList.toggle('is-running', entry.isIntersecting);
    clearInterval(timer);
    if (entry.isIntersecting) {
      timer = window.setInterval(() => {
        left = left > 0 ? left - 1 : 299;
        const text = `${String(Math.floor(left / 60)).padStart(2, '0')}:${String(left % 60).padStart(2, '0')}`;
        program.querySelectorAll('[data-clock]').forEach((clock) => { clock.textContent = text; });
      }, 1000);
    }
  }).observe(root);

  let cycle = 0;
  const reset = () => {
    clearInterval(cycle);
    show('');
    studio = false;
    live = false;
    record = false;
    if (theme !== 'future') paint('future');
  };
  const steps: Record<string, () => void> = {
    live: () => { live = true; record = true; if (scenes.some((s) => s.id === 'play')) go('play'); draw(); },
    scenes: () => { draw(); if (scenes.some((s) => s.id === 'brb')) go('brb'); },
    plugins: () => { draw(); show('plugins'); },
    open: () => {
      draw();
      show('settings');
      const order = ['nord', 'cyberpunk', 'sonoma', 'retro', 'luna', 'future'];
      let index = 0;
      paint(order[0]);
      if (calm.matches) return;
      cycle = window.setInterval(() => {
        if (!root.classList.contains('is-running')) return;
        // The choice first, then the whole window in each of them.
        if (modal) {
          show('');
          return;
        }
        index = (index + 1) % order.length;
        paint(order[index]);
      }, 1500);
    },
  };
  root.addEventListener('studio:used', () => clearInterval(cycle));
  return {
    /** Shows what a feature is about. */
    step(name: string) {
      reset();
      if (!name && active !== 'soon' && scenes.some((s) => s.id === 'soon')) go('soon');
      (steps[name] ?? draw)();
    },
  };
}
