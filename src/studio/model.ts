// What the mockup shows, and the markup for it. Used on the server for the first
// picture and in the browser for everything that changes.
import { icons } from './icons';

export const VERSION = 'v0.5.0-pre3';

export interface Source {
  id: string;
  name: string;
  kind: string;
  icon: string;
  visible: boolean;
  locked: boolean;
  /** In the 600 x 338 picture. */
  x: number;
  y: number;
  w: number;
  h: number;
  text?: string;
}

export interface Scene {
  id: string;
  name: string;
  /** Front first, as the Sources panel lists them. */
  sources: Source[];
}

type Box = [x: number, y: number, w: number, h: number];
const source = (id: string, name: string, kind: string, icon: string, box: Box, text?: string): Source => ({
  id, name, kind, icon, visible: true, locked: false, x: box[0], y: box[1], w: box[2], h: box[3], text,
});

const FULL: Box = [0, 0, 600, 338];

export const initialScenes = (): Scene[] => [
  {
    id: 'soon',
    name: 'Starting soon',
    sources: [
      source('soon-title', 'Title', 'title', 'text-icon', [60, 112, 480, 64], 'Starting soon'),
      source('soon-clock', 'Countdown', 'clock', 'browser', [225, 186, 150, 40], '04:59'),
      source('soon-logo', 'Logo', 'logo', 'image', [24, 22, 34, 34]),
      source('soon-back', 'Mountains', 'night', 'media', FULL),
    ],
  },
  {
    id: 'play',
    name: 'Gameplay',
    sources: [
      source('play-cam', 'Camera', 'cam', 'camera', [424, 212, 152, 102]),
      source('play-chat', 'Chat', 'chat', 'browser', [24, 148, 150, 166]),
      source('play-bar', 'Now playing', 'bar', 'text-icon', [191, 20, 218, 28], 'Night drive, lap 3 of 5'),
      source('play-game', 'Game capture', 'game', 'game', FULL),
    ],
  },
  {
    id: 'brb',
    name: 'Be right back',
    sources: [
      source('brb-title', 'Title', 'title', 'text-icon', [60, 132, 480, 64], 'Be right back'),
      source('brb-logo', 'Logo', 'logo', 'image', [24, 22, 34, 34]),
      source('brb-back', 'Color', 'dusk', 'color', FULL),
    ],
  },
];

/** What a source of a new kind looks like until it is set up. */
export const newSources: [kind: string, name: string, plugin: string, icon: string, group: string][] = [
  ['screen', 'Display Capture (XSHM)', 'linux-capture', 'display', 'Screen and camera'],
  ['cam', 'Video Capture Device (V4L2)', 'linux-v4l2', 'camera', 'Screen and camera'],
  ['media', 'Media', 'obs-ffmpeg', 'media', 'Video and media'],
  ['dusk', 'Color', 'image-source', 'color', 'Images and text'],
  ['logo', 'Image', 'image-source', 'image', 'Images and text'],
  ['title', 'Text (FreeType 2)', 'text-freetype2', 'text-icon', 'Images and text'],
  ['chat', 'Browser', 'obs-browser', 'browser', 'Web'],
  ['audio', 'Audio Input Capture (PulseAudio)', 'linux-pulseaudio', 'volume', 'Audio'],
];

export const sourceFor = (kind: string, name: string, icon: string, id: string): Source => {
  const boxes: Record<string, Box> = {
    title: [150, 60, 300, 50], logo: [530, 20, 46, 46], cam: [430, 30, 146, 96], chat: [24, 40, 140, 150],
    dusk: [40, 230, 180, 80], screen: [60, 40, 480, 258], media: [300, 60, 250, 140], audio: [0, 0, 0, 0],
  };
  return source(id, name, kind, icon, boxes[kind] ?? [200, 100, 200, 120], kind === 'title' ? 'Your text' : undefined);
};

export interface Theme {
  id: string;
  name: string;
  square?: boolean;
  /** background, surface, elevated, active, border, strong border, text, muted, accent, success, danger, on accent */
  colors: string[];
}

export const themes: Theme[] = [
  { id: 'future', name: 'RevoFuture', colors: ['#080810', '#0c131b', '#0f1720', '#152238', '#202c3c', '#2c3a4e', '#e2e8f2', '#8b98a9', '#285cfc', '#16a34a', '#e42c2c', '#f4f7fc'] },
  { id: 'classic', name: 'RevoClassic', colors: ['#0f1115', '#151820', '#1b1f2a', '#232838', '#2b3142', '#3a4258', '#e5e7eb', '#a1a1aa', '#5b7cfa', '#15803d', '#ef4444', '#ffffff'] },
  { id: 'cyberpunk', name: 'Cyberpunk', colors: ['#09060f', '#120a1f', '#1a0f2d', '#23123d', '#5b2b88', '#7b35b2', '#ffe8ff', '#c6a7d9', '#ff4fd8', '#39ff9f', '#ff4d8a', '#000000'] },
  { id: 'white', name: 'Default White', colors: ['#f7f5f2', '#ffffff', '#f1efec', '#e8e5e2', '#d5d0ca', '#bdb6ae', '#2f2a24', '#6f675e', '#7c6ee6', '#2f8f63', '#c44f4f', '#ffffff'] },
  { id: 'sequoia', name: 'macOS Sequoia Night', colors: ['#131417', '#1b1d23', '#23262e', '#2a2e38', '#313543', '#4a4f61', '#edf1f7', '#a6afc0', '#64d2ff', '#32d74b', '#ff6961', '#000000'] },
  { id: 'sonoma', name: 'macOS Sonoma', colors: ['#f4f5f7', '#ffffff', '#f2f3f6', '#e9ebf0', '#d3d7de', '#b7bec9', '#1f2430', '#5b6472', '#0a84ff', '#30d158', '#ff453a', '#000000'] },
  { id: 'nord', name: 'Nord', colors: ['#2e3440', '#3b4252', '#434c5e', '#4c566a', '#5e677a', '#6f7b91', '#eceff4', '#c2c9d6', '#88c0d0', '#a3be8c', '#bf616a', '#000000'] },
  { id: 'retro', name: 'Retro Terminal', colors: ['#06110a', '#0a1a10', '#0e2416', '#11301c', '#1f5a34', '#2f7a49', '#8aff9a', '#5fbb73', '#39ff14', '#6fff6f', '#ff5f5f', '#000000'] },
  { id: 'win', name: 'Windows Classic', square: true, colors: ['#bfbfbf', '#d4d0c8', '#c6c1b8', '#e3e0d7', '#7f7f7f', '#4f4f4f', '#111111', '#3c3c3c', '#0a246a', '#1f7a1f', '#9f1f1f', '#ffffff'] },
  { id: 'luna', name: 'Windows XP Luna', square: true, colors: ['#d6e9ff', '#f2f7ff', '#e6f0ff', '#d9e8ff', '#7fa2d8', '#5f85c7', '#10233f', '#3b5c86', '#2b74d6', '#2f9e44', '#c92a2a', '#ffffff'] },
];

export const themeStyle = (theme: Theme): string =>
  ['bg', 'surface', 'raised', 'active', 'line', 'line2', 'text', 'muted', 'accent', 'success', 'danger', 'on']
    .map((name, index) => `--r-${name}:${theme.colors[index]}`).join(';');

export const escape = (text: string): string =>
  text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export const icon = (name: string, size: number, label = ''): string =>
  `<svg class="ri" width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true">${icons[name] ?? ''}</svg>${label}`;

/** Whether the text of a source can be edited. */
export const isText = (source?: Source): boolean => source?.kind === 'title' || source?.kind === 'bar';
export const firstText = (scene: Scene): string => scene.sources.find(isText)?.id ?? '';

/** Long text gets smaller instead of leaving its box. */
const fitted = (s: Source, size: number): number =>
  Math.min(size, Math.max(5, Math.floor((s.w * 1.6) / Math.max(1, s.text?.length ?? 1))));

const PICTURES: Record<string, (source: Source) => string> = {
  title: (s) => `<b class="pic-title" style="font-size:${fitted(s, Math.round(s.h * 0.72))}px">${escape(s.text ?? '')}</b>`,
  clock: (s) => `<span class="pic-clock" data-clock>${escape(s.text ?? '')}</span>`,
  bar: (s) => `<span class="pic-bar" style="font-size:${fitted(s, 12)}px">${escape(s.text ?? '')}</span>`,
  logo: () => '<svg viewBox="0 0 40 40" class="pic-fill" style="color:#5b8cff"><path fill="currentColor" d="M7 7h15.5C30.5 7 35 11.2 35 17.3c0 5-3.1 8.5-8.1 9.5L35 33H25.8l-7.3-8.1H14V33H7V7Zm7 6v5.9h7.7c2.5 0 4-1.1 4-3s-1.5-2.9-4-2.9H14Z"/><path fill="currentColor" opacity=".72" d="M4 5h5v30H4z"/></svg>',
  night: () => '<svg viewBox="0 0 600 338" preserveAspectRatio="none" class="pic-fill"><rect width="600" height="338" fill="#0a1030"/><rect y="120" width="600" height="218" fill="#1a2a66" opacity=".55"/><circle cx="470" cy="84" r="34" fill="#e9ecff"/><circle cx="456" cy="76" r="30" fill="#0a1030"/><path d="M0 250 90 160l60 60 90-110 110 130 70-70 90 90 90-60v178H0Z" fill="#131c48"/><path d="M0 300 120 226l100 60 120-84 130 84 130-70v122H0Z" fill="#0a0f2a"/><g fill="#cdd6ff"><circle cx="60" cy="50" r="1.4"/><circle cx="140" cy="90" r="1"/><circle cx="230" cy="40" r="1.5"/><circle cx="330" cy="70" r="1"/><circle cx="390" cy="34" r="1.4"/><circle cx="560" cy="130" r="1.2"/><circle cx="290" cy="110" r=".9"/></g></svg>',
  dusk: () => '<svg viewBox="0 0 600 338" preserveAspectRatio="none" class="pic-fill"><rect width="600" height="338" fill="#2a1450"/><path d="M0 338V210c120-50 200 30 310 0s180-60 290-20v148Z" fill="#4a1d78"/><path d="M0 338v-70c140-40 220 30 340 10s170-30 260-10v70Z" fill="#7a2b8f"/></svg>',
  game: () => '<svg viewBox="0 0 600 338" preserveAspectRatio="none" class="pic-fill"><rect width="600" height="338" fill="#13093a"/><circle cx="300" cy="150" r="74" fill="#ff8a4c"/><path d="M0 160h600v16H0zM0 120h600v5H0z" fill="#13093a"/><path d="M0 178 60 130l40 48 70-90 80 90h110l50-66 60 66 60-40 70 40v10H0Z" fill="#2a1266"/><rect y="178" width="600" height="160" fill="#1b0c4a"/><path d="M286 178h28l150 160H136Z" fill="#0c0626"/><g stroke="#ff4fd8" stroke-width="1.5" opacity=".65"><path d="M0 196h600M0 220h600M0 256h600M0 304h600M286 178 136 338M314 178 464 338"/></g><g class="pic-road" fill="#ffd84d"><path d="M298 190h4l1 12h-6zM296 214h8l2 20h-12zM293 252h14l4 34h-22zM288 302h24l5 36h-34z"/></g><path d="M262 300h76l10 24h-96Z" fill="#e42c2c"/><path d="M274 280h52l12 20h-76Z" fill="#8f1b2a"/><path d="M258 312h16v10h-16zm68 0h16v10h-16z" fill="#ffd84d"/></svg>',
  cam: () => '<svg viewBox="0 0 152 102" preserveAspectRatio="xMidYMid slice" class="pic-fill pic-round"><rect width="152" height="102" fill="#24405a"/><rect x="96" width="56" height="60" fill="#35597a"/><path d="M36 102c4-26 22-34 40-34s36 8 40 34Z" fill="#16263a"/><circle cx="76" cy="46" r="21" fill="#e0a98a"/><path d="M54 44c0-16 10-24 22-24s22 8 22 24c-6-10-12-12-22-12s-16 2-22 12Z" fill="#2b1a14"/><path d="M52 46a24 24 0 0 1 48 0" fill="none" stroke="#0e1622" stroke-width="4"/><rect x="48" y="44" width="8" height="15" rx="4" fill="#0e1622"/><rect x="96" y="44" width="8" height="15" rx="4" fill="#0e1622"/></svg>',
  chat: () => '<div class="pic-chat"><p><b style="color:#6d9cff">mira</b> that corner!</p><p><b style="color:#39ff9f">olek</b> new scene looks great</p><p><b style="color:#ffd84d">juno</b> hello from Gdańsk</p><p><b style="color:#ff8ab5">tess</b> how did you do the overlay?</p></div>',
  screen: () => '<svg viewBox="0 0 480 258" preserveAspectRatio="none" class="pic-fill"><rect width="480" height="258" fill="#1e2b3d"/><rect x="30" y="30" width="260" height="170" rx="6" fill="#0e1622"/><rect x="30" y="30" width="260" height="20" rx="6" fill="#2c3a4e"/><rect x="250" y="90" width="190" height="130" rx="6" fill="#16263a"/><g fill="#5b8cff"><rect x="50" y="70" width="120" height="6"/><rect x="50" y="86" width="170" height="6" opacity=".6"/><rect x="50" y="102" width="90" height="6" opacity=".6"/></g></svg>',
  media: () => '<svg viewBox="0 0 250 140" preserveAspectRatio="none" class="pic-fill"><rect width="250" height="140" fill="#123a3a"/><path d="M100 40v60l54-30Z" fill="#7fe0c8"/></svg>',
  audio: () => '',
};

/** One picture of a scene: back to front, hidden sources left out. */
export const pictureOf = (scene: Scene): string =>
  [...scene.sources].reverse().filter((s) => s.visible).map((s) =>
    `<div class="pic" style="left:${s.x}px;top:${s.y}px;width:${s.w}px;height:${s.h}px">${PICTURES[s.kind]?.(s) ?? ''}</div>`,
  ).join('');

export const scenesMarkup = (scenes: Scene[], active: string, preview = ''): string =>
  scenes.map((scene) =>
    `<button type="button" class="r-scene${scene.id === active ? ' is-on' : ''}${scene.id === preview ? ' is-preview' : ''}" data-scene="${scene.id}" aria-pressed="${scene.id === active}">` +
    `<span class="r-thumb"><span class="r-mini">${pictureOf(scene)}</span></span><span class="r-name">${escape(scene.name)}</span>` +
    `${scene.id === active ? icon('record', 10) : ''}</button>`,
  ).join('');

const small = (action: string, id: string, name: string, label: string, accent = false): string =>
  `<button type="button" class="r-small${accent ? ' is-accent' : ''}" data-do="${action}" data-id="${id}" aria-label="${label}">${icon(name, 13)}</button>`;

export const sourcesMarkup = (scene: Scene, selected = ''): string =>
  scene.sources.map((s) =>
    `<div class="r-source${s.id === selected ? ' is-on' : ''}${s.visible ? '' : ' is-off'}" data-source="${s.id}">${icon(s.icon, 14)}<span class="r-name">${escape(s.name)}</span>` +
    small('up', s.id, 'chevron-up', `Move ${escape(s.name)} up`) + small('down', s.id, 'chevron-down', `Move ${escape(s.name)} down`) +
    small('eye', s.id, s.visible ? 'eye' : 'eye-off', `${s.visible ? 'Hide' : 'Show'} ${escape(s.name)}`) +
    small('lock', s.id, s.locked ? 'lock' : 'unlock', `${s.locked ? 'Unlock' : 'Lock'} ${escape(s.name)}`) +
    small('edit', s.id, 'pencil', `Arrange ${escape(s.name)}`, true) + '</div>',
  ).join('');

export const tools: [id: string, icon: string, name: string, text: string][] = [
  ['mixer', 'tool-mixer', 'Audio Mixer', 'Volume, mute and devices'],
  ['planner', 'layers', 'Graphic Planner', 'Arrange sources on the canvas'],
  ['transitions', 'tool-transitions', 'Transitions', 'Scene change effects'],
  ['plugins', 'tool-plugins', 'Plugins', 'Extend your control room'],
  ['templates', 'tool-templates', 'Templates', 'Ready-made scene layouts'],
];
