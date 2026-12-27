import { requireElement } from './dom';

/** Space between a box and the arrow, in pixels. */
const ARROW_GAP = 6;

const map = requireElement('map');
const tabs = [...requireElement('tabs').querySelectorAll('button')];
const back = requireElement<HTMLButtonElement>('back');
const next = requireElement<HTMLButtonElement>('next');
const line = requireElement('arrow').querySelector('line');
const journeys = [...requireElement('journeys').querySelectorAll<HTMLElement>('.journey')].map((list) => ({
	list,
	steps: [...list.querySelectorAll('li')],
}));

let journey = 0;
let step = 0;

function currentStep(): HTMLElement {
	const element = journeys[journey]?.steps[step];
	if (!element) throw new Error(`There is no step ${step} in journey ${journey}`);
	return element;
}

function boxOf(name = ''): { x: number; y: number; width: number; height: number } {
	const outer = map.getBoundingClientRect();
	const box = requireElement(`map-${name}`).getBoundingClientRect();
	return { x: box.x - outer.x + box.width / 2, y: box.y - outer.y + box.height / 2, width: box.width, height: box.height };
}

/** Joins the two boxes of a step from edge to edge. A step within one box has no arrow. */
function drawArrow(): void {
	const { from, to } = currentStep().dataset;
	line?.classList.toggle('hidden', from === to);
	if (from === to) return;
	const [a, b] = [boxOf(from), boxOf(to)];
	const [dx, dy] = [b.x - a.x, b.y - a.y];
	// How much of the line lies inside a box. Dividing by zero gives Infinity, which min() passes over.
	const inside = (box: typeof a): number =>
		Math.min((box.width / 2 + ARROW_GAP) / Math.abs(dx), (box.height / 2 + ARROW_GAP) / Math.abs(dy));
	const [start, end] = [inside(a), 1 - inside(b)];
	line?.setAttribute('x1', String(a.x + dx * start));
	line?.setAttribute('y1', String(a.y + dy * start));
	line?.setAttribute('x2', String(a.x + dx * end));
	line?.setAttribute('y2', String(a.y + dy * end));
}

function showStep(): void {
	const current = currentStep();
	const { from, to } = current.dataset;
	for (const node of map.querySelectorAll('.node')) {
		node.classList.toggle('to', node.id === `map-${to ?? ''}`);
		node.classList.toggle('from', from !== to && node.id === `map-${from ?? ''}`);
	}
	journeys.forEach(({ list, steps }, index) => {
		list.hidden = index !== journey;
		for (const element of steps) element.hidden = element !== current;
	});
	tabs.forEach((tab, index) => tab.setAttribute('aria-pressed', String(index === journey)));
	const total = journeys[journey]?.steps.length ?? 0;
	requireElement('count').textContent = `Step ${step + 1} of ${total}`;
	back.disabled = step === 0;
	next.textContent = step === total - 1 ? 'Start again' : 'Next step';
	drawArrow();
}

tabs.forEach((tab, index) =>
	tab.addEventListener('click', () => {
		journey = index;
		step = 0;
		showStep();
	}),
);
back.addEventListener('click', () => {
	step -= 1;
	showStep();
});
next.addEventListener('click', () => {
	step = (step + 1) % (journeys[journey]?.steps.length ?? 1);
	showStep();
});
new ResizeObserver(drawArrow).observe(map);
showStep();
