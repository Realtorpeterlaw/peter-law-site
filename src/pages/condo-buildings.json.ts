// Building names and addresses from the condo map, for the "Condo Building" suggestions on /condo.
// Built at deploy time from the same data as the map, so the form and the map never disagree.
import { DISTRICTS } from '../map/neighborhood-data.js';

export function GET() {
  const seen = new Set<string>();
  const list: string[] = [];
  for (const d of Object.values(DISTRICTS as Record<string, { condos: string[] }>)) {
    for (const pin of d.condos) {
      const parts = pin.split(';').map((p) => p.split('|'));
      const name = parts[0][0].trim();
      const address = parts.map((p) => p[1].trim()).join(' / ');
      const label = `${name} — ${address}`;
      if (!seen.has(label)) { seen.add(label); list.push(label); }
    }
  }
  list.sort((a, b) => a.localeCompare(b));
  return new Response(JSON.stringify(list), { headers: { 'Content-Type': 'application/json' } });
}
