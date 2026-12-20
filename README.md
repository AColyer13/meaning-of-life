# The Meaning of Life

A Next.js site about what, if anything, makes a life meaningful. It reads twenty thinkers on purpose, suffering, and a life worth living, then turns Stoicism, Existentialism, and Daoism into a daily practice.

The reading does not pick a winning answer. The practice gives each of those three schools a job: choose the work, move along the grain of the problem, and stay steady when the result is out of your hands.

## Pages

| Section | Route | What it holds |
| --- | --- | --- |
| Overview | `/overview` | The question, the limit of the site, and a map of the other pages. |
| Philosophical answers | `/philosophical-answers` | Twenty thinkers, four shared warnings, and five fault lines. |
| Religious answers | `/religious-answers` | Augustine, Pascal, Boethius, the Buddha, Laozi, Zhuangzi, and Confucius. |
| Scientific and secular answers | `/scientific-and-secular-answers` | Frankl's will to meaning, Cook Ding, and flow set beside wu wei. |
| Practice | `/practice` | A five-scenario lean diagnostic, blind-spot habits, a wall checklist, a 90-second reset, and a five-minute morning and evening ritual. |
| Personal reflection | `/personal-reflection` | A first-person working note: Stoic and Existentialist drive, with Daoism as the thin edge. |
| Sources | `/sources` | Primary texts, grouped by the page they support. |

The diagnostic stores its result in the browser and shows it again on the personal reflection page. Nothing is sent to a server.

## Run locally

Requires Node.js 20.9 or newer.

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Other scripts:

- `npm run build` — production build
- `npm run start` — serve the production build
- `npm run lint` — ESLint
