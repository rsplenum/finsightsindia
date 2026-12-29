// A plain index for AI assistants: what the site is and what each page answers, with one worked figure each.
import { SITE } from '../kit/site';
import { GROUPS } from '../kit/types';
import { ORDER, inGroup, worked } from '../kit/registry';
import { GUIDES } from '../guides';
import { flatOf } from '../kit/summary';
export const GET = () => {
  const lines = [`# ${SITE.name}`, '', `> ${SITE.tagline} Free to use. Every figure is calculated by tested code in the reader's browser; each page shows a step-by-step calculation, key assumptions and sources.`, ''];
  for (const g of ORDER) {
    const tools = inGroup(g);
    if (!tools.length) continue;
    lines.push(`## ${GROUPS[g].h1}`, '');
    for (const s of tools) lines.push(`- [${s.h1}](${SITE.url}/${s.slug}/): ${s.lede} Worked case: ${s.card(worked(s))}.`);
    lines.push('');
  }
  lines.push('## Guides', '', ...GUIDES.map((g) => `- [${g.h1}](${SITE.url}/guides/${g.slug}/): ${flatOf(g.summary)}`), '');
  lines.push('## About', '', `- [Who makes it](${SITE.url}/about/)`, `- [How the numbers are checked](${SITE.url}/how-we-check/)`, '');
  return new Response(lines.join('\n'), { headers: { 'content-type': 'text/plain; charset=utf-8' } });
};
