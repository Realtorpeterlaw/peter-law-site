// Building facts for the condo map (storeys, suites, year built, builder, amenities), by street address.
// Served as its own file so the map's script stays small; the map fetches it as it starts.
import { FACTS } from '../map/neighborhood-facts.js';

export function GET() {
  return new Response(JSON.stringify(FACTS), { headers: { 'Content-Type': 'application/json' } });
}
