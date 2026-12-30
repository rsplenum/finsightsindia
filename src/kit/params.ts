import type { Spec, Values } from './types';

/** The figures as a link writes them; how one is read is in params-read.ts, which a page fetches only when its address holds one. The address bar carries only what differs from the opening case. A copied link and a
 * link to another calculator carry every main box as well: an opening rate moves when a new one is announced, and a case
 * sent today should still open as it was sent. */
export function writeParams(spec: Pick<Spec, 'fields'>, v: Values, whole = false): string {
  const q = new URLSearchParams();
  for (const f of spec.fields) if (v[f.id] !== f.value || (whole && !f.more && (!f.when || f.when(v)))) q.set(f.id, f.day ? f.day.write(v[f.id]!) : String(v[f.id]));
  return q.toString();
}
