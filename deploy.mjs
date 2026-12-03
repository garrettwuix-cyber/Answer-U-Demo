// Copies the built site into public/ so static hosts (Vercel) serve only site files.
import { cpSync, rmSync, mkdirSync } from 'node:fs';
rmSync('public', { recursive: true, force: true });
mkdirSync('public');
for (const f of ['index.html', 'how-it-works.html', 'faq.html', 'our-team.html', 'resources.html']) cpSync(f, `public/${f}`);
for (const d of ['assets', 'css', 'js']) cpSync(d, `public/${d}`, { recursive: true });
console.log('public/ ready');
