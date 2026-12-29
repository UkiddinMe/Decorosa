// Le jeu de vivre (stories/JeuStory.astro): the dice [data-die] in the title's drawer. Each
// is a CSS cube turned by `--rx`/`--ry`; a roll adds quarter turns to both, so it always
// lands flat on a random face. They roll once when they first come into view, then
// whenever they are hovered or tapped. Never under reduced motion.
import { prefersReduced } from './motion';

/** the hop's length (`hop` in JeuStory) */
const ROLL_MS = 950;

export function dice(viewport: HTMLElement): () => void {
  const all = Array.from(viewport.querySelectorAll<HTMLElement>('[data-die]'));
  if (!all.length || prefersReduced()) return () => {};
  const offs: Array<() => void> = [];

  const rolls = all.map((die) => {
    let timer = 0;
    let [x, y] = ['--rx', '--ry'].map((turn) => parseFloat(die.style.getPropertyValue(turn)));
    const quarters = (): number => 90 * (3 + Math.floor(Math.random() * 4));
    const roll = (): void => {
      if (timer) return;
      x += quarters();
      y += quarters();
      die.style.setProperty('--rx', `${x}deg`);
      die.style.setProperty('--ry', `${y}deg`);
      die.classList.add('is-rolling');
      timer = window.setTimeout(() => {
        die.classList.remove('is-rolling');
        timer = 0;
      }, ROLL_MS);
    };
    for (const on of ['pointerenter', 'click']) {
      die.addEventListener(on, roll);
      offs.push(() => die.removeEventListener(on, roll));
    }
    offs.push(() => clearTimeout(timer));
    return roll;
  });

  const seen = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue;
      seen.unobserve(target);
      rolls[all.indexOf(target as HTMLElement)]();
    }
  });
  for (const die of all) seen.observe(die);
  offs.push(() => seen.disconnect());

  return () => {
    for (const off of offs) off();
  };
}
