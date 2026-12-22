/** Every calculator on the site, for the build: page routes, menus, the home page and the site map all read this list. */
import type { Group, Spec } from './types';

const mods = import.meta.glob<{ default: Spec }>('../calculators/*.ts', { eager: true });
const ALL: Spec[] = Object.values(mods).map((m) => m.default);
/** Pages that are built. A spec with `hold` waits for a source and is left out everywhere. */
export const SPECS: Spec[] = ALL.filter((s) => !s.hold);
export const HELD: Spec[] = ALL.filter((s) => s.hold);
export const bySlug = (slug: string) => SPECS.find((s) => s.slug === slug);
export const ORDER: Group[] = ['loans', 'invest', 'save', 'tax', 'basics'];
export const inGroup = (g: Group) => SPECS.filter((s) => s.group === g);
export const defaults = (s: Spec) => Object.fromEntries(s.fields.map((f) => [f.id, f.value]));
