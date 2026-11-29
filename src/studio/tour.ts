// Ties the window to the page: it puts itself together while it is scrolled to,
// and shows what each feature is about. No scroll listeners: the browser tells
// when marks pass the middle of the screen.

/** Where the window looks on small screens: scale and the point in the middle. */
const CAMERA: Record<string, [scale: number, x: number, y: number]> = {
  live: [1.3, 0.62, 0.3],
  scenes: [1.9, 0.27, 0.8],
  plugins: [1.5, 0.5, 0.5],
  open: [1.2, 0.5, 0.45],
};

export function setup() {
  const tour = document.querySelector<HTMLElement>('[data-tour]');
  const root = tour?.querySelector<HTMLElement>('[data-studio]');
  if (!tour || !root) return;
  const cards = [...tour.querySelectorAll<HTMLElement>('[data-step]')];
  const marks = tour.querySelector<HTMLElement>('.tour-marks')!;
  const camera = root.querySelector<HTMLElement>('.rs-cam')!;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const pinned = matchMedia('(min-width:1100px) and (min-height:620px) and (prefers-reduced-motion:no-preference)');
  const folded = matchMedia('(max-width:1099px) and (max-aspect-ratio:4/5) and (min-height:560px) and (prefers-reduced-motion:no-preference)');
  const small = matchMedia('(max-width:800px)');
  let studio: { step(name: string): void } | undefined;
  let step: string | undefined;

  const look = () => {
    const [scale, x, y] = (small.matches && step && CAMERA[step]) || [1, 0.5, 0.5];
    const limit = (at: number) => Math.min(Math.max(at * scale - 0.5, 0), scale - 1);
    camera.style.transform = scale === 1 ? '' : `translate(${-limit(x) * 100}%,${-limit(y) * 100}%) scale(${scale})`;
  };
  const choose = (name: string) => {
    if (name === step) return;
    step = name;
    for (const card of cards) {
      if (card.dataset.step === name) card.setAttribute('aria-current', 'true');
      else card.removeAttribute('aria-current');
    }
    look();
    studio?.step(name);
  };

  // The behaviour is only loaded when the window is near.
  const near = new IntersectionObserver(async (entries) => {
    if (!entries.some((entry) => entry.isIntersecting)) return;
    near.disconnect();
    const { mount } = await import('./studio');
    studio = mount(root);
    if (step) studio.step(step);
  }, { rootMargin: '600px' });
  near.observe(root);

  let watching: IntersectionObserver | undefined;
  const PARTS = ['0', '1', '2'];
  const arrange = () => {
    watching?.disconnect();
    marks.replaceChildren();
    if (calm.matches) {
      delete root.dataset.built;
      return;
    }
    root.dataset.built ??= '0';
    watching = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const { mark, step: name } = (entry.target as HTMLElement).dataset;
        // Once built it stays built.
        if (mark && Number(mark) > Number(root.dataset.built)) root.dataset.built = mark;
        if (name) {
          root.dataset.built = '2';
          choose(name);
        } else if (mark === '0' || mark === '1') choose('');
      }
    }, { rootMargin: '-50% 0px -50% 0px' });
    if (pinned.matches) {
      // One mark after the other; the features start once the window is built.
      const names = [...PARTS, ...cards.map((card) => card.dataset.step!)];
      names.forEach((name, index) => {
        const mark = document.createElement('i');
        if (PARTS.includes(name)) mark.dataset.mark = name;
        else mark.dataset.step = name;
        mark.style.top = index === 0 ? '0' : `calc(50vh + ${(index - 1) * 42}vh)`;
        mark.style.height = index === 0 ? '50vh' : index === names.length - 1 ? '90vh' : '42vh';
        marks.append(mark);
        watching!.observe(mark);
      });
    } else if (folded.matches) {
      // The window and its cards are held together; each card gets a stretch of the scroll.
      root.dataset.mark = '2';
      watching.observe(root);
      cards.forEach((card, index) => {
        const mark = document.createElement('i');
        mark.dataset.step = card.dataset.step!;
        // Where the middle of the screen is once the block holds still.
        const start = 'max(50svh - 12px, var(--pin-h) + var(--skip-gap, 33px) - 50svh)';
        const early = index === 0 ? 30 : 0;
        mark.style.top = `calc(${start} + ${index * 34 - early}svh)`;
        mark.style.height = `${34 + early + (index === cards.length - 1 ? 38 : 0)}svh`;
        marks.append(mark);
        watching!.observe(mark);
      });
    } else {
      root.dataset.mark = '2';
      watching.observe(root);
      cards.forEach((card) => watching!.observe(card));
    }
    look();
  };
  const pin = tour.querySelector<HTMLElement>('.tour-pin')!;
  new ResizeObserver(() => tour.style.setProperty('--pin-h', `${pin.offsetHeight}px`)).observe(pin);
  // The way back up would cover the last card while the block holds still.
  new IntersectionObserver(([entry]) => {
    document.documentElement.classList.toggle('tour-held', entry.isIntersecting);
  }, { rootMargin: '-50% 0px -50% 0px' }).observe(tour);
  for (const query of [pinned, folded, calm, small]) query.addEventListener('change', arrange);
  arrange();

  cards.forEach((card) => card.addEventListener('click', () => {
    const name = card.dataset.step!;
    root.dataset.built && (root.dataset.built = '2');
    const mark = marks.querySelector<HTMLElement>(`[data-step="${name}"]`);
    if ((pinned.matches || folded.matches) && mark) {
      const top = mark.getBoundingClientRect().top + scrollY + mark.offsetHeight / 2 - innerHeight / 2;
      scrollTo({ top, behavior: 'smooth' });
    }
    choose(name);
  }));
}
