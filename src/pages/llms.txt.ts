// A plain index for AI assistants: what the site is and what each page answers, with one worked figure each.
import { SITE } from '../kit/site';
import { GROUPS } from '../kit/types';
import { ORDER, inGroup, worked } from '../kit/registry';
export const GET = () => {
  const lines = [`# ${SITE.name}`, '', `> ${SITE.tagline} Free calculators for India. Every figure is worked by tested code in the reader's browser; each page shows its working line by line and states its conventions and sources.`, ''];
  for (const g of ORDER) {
    const tools = inGroup(g);
    if (!tools.length) continue;
    lines.push(`## ${GROUPS[g].h1}`, '');
    for (const s of tools) lines.push(`- [${s.h1}](${SITE.url}/${s.slug}/): ${s.lede} Worked case: ${s.card(worked(s))}.`);
    lines.push('');
  }
  lines.push('## About', '', `- [Who makes it](${SITE.url}/about/)`, `- [How the numbers are checked](${SITE.url}/how-we-check/)`, '');
  return new Response(lines.join('\n'), { headers: { 'content-type': 'text/plain; charset=utf-8' } });
};
