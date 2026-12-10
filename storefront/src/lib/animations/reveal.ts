const SELECTOR = [
  'main section',
  'main .card',
  'main .promo',
  'main .banner',
  'main .item-block',
  'main .value',
  'main .department',
  'main .empty',
  'main .price-match',
  'main .features',
  'main .kit',
].join(', ');

const seen = new WeakSet<Element>();
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

let observer: IntersectionObserver | null = null;
let mutation: MutationObserver | null = null;
let frame = 0;

function reveal(element: Element): void {
  if (seen.has(element)) return;
  seen.add(element);
  if (reduced) return;

  element.classList.add('reveal');
  const parent = element.parentElement;
  const siblings = parent
    ? [...parent.children].filter((child) => child.classList.contains('reveal'))
    : [];
  const index = Math.min(Math.max(siblings.indexOf(element), 0), 7);
  (element as HTMLElement).style.setProperty('--reveal-delay', `${index * 55}ms`);
  observer?.observe(element);
}

function scan(): void {
  for (const element of document.querySelectorAll(SELECTOR)) reveal(element);
}

function schedule(): void {
  cancelAnimationFrame(frame);
  frame = requestAnimationFrame(scan);
}

export function initReveal(): void {
  if (!observer) {
    observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const element = entry.target as HTMLElement;
          element.classList.add('is-revealed');
          observer?.unobserve(element);
        }
      },
      { threshold: 0.08, rootMargin: '0px 0px -36px 0px' },
    );

    mutation = new MutationObserver(schedule);
    mutation.observe(document.body, { childList: true, subtree: true });
  }

  schedule();
}
