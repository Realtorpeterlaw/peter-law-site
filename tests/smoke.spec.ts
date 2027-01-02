import { test, expect, type Page } from '@playwright/test';

// ─── HOMEPAGE ──────────────────────────────────────────────
test('homepage loads with expected content', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle(/Toronto Rental Realtor/i);
  await expect(page.locator('h1').first()).toBeVisible();
  await expect(page.locator('section#book')).toBeVisible();
});

test('language switcher offers EN / 中文 / FR', async ({ page }) => {
  await page.goto('/');
  const bar = page.locator('.topbar-right').first();
  await expect(bar.getByRole('link', { name: '中文' })).toBeVisible();
  await expect(bar.getByRole('link', { name: 'FR' })).toBeVisible();
});

// ─── LANGUAGES ─────────────────────────────────────────────
test('French homepage loads and shows French copy', async ({ page }) => {
  await page.goto('/french');
  await expect(page.locator('h1').first()).toBeVisible();
  await expect(page.locator('body')).toContainText(/(Toronto|Location|Immobilier)/i);
});

test('Chinese homepage loads', async ({ page }) => {
  await page.goto('/chinese');
  await expect(page.locator('h1').first()).toBeVisible();
});

// ─── CALCULATORS ───────────────────────────────────────────
test('Rental Calculator computes a verdict', async ({ page }) => {
  await page.goto('/rental-calculator');
  await page.locator('#rc-income').fill('3000');
  await page.locator('#rc-rent').fill('2200');
  // trigger recompute — most inputs listen to input event, but explicitly tab out
  await page.locator('#rc-rent').blur();
  await expect(page.locator('#rc-verdict-title')).not.toContainText('Type your numbers above.');
  await expect(page.locator('#rc-meter-pct')).not.toHaveText('0%');
});

test('Rental Calculator 80%+ verdict shows the "too high" message', async ({ page }) => {
  await page.goto('/rental-calculator');
  await page.locator('#rc-income').fill('1000');
  await page.locator('#rc-rent').fill('2000');
  await page.locator('#rc-rent').blur();
  await expect(page.locator('#rc-verdict-title')).toContainText(/too high|won't suffice/i);
});

test('Payment Calculator page loads (Mortgage)', async ({ page }) => {
  await page.goto('/mortgage-calculator');
  await expect(page.locator('h1')).toContainText(/Mortgage|Calculator/i);
});

test('BUY Calculator (buy-calculator) page loads', async ({ page }) => {
  await page.goto('/buy-calculator');
  await expect(page.locator('h1').first()).toBeVisible();
});

// ─── NAV / PAGES ───────────────────────────────────────────
test('For Renters page loads and CTA works', async ({ page }) => {
  await page.goto('/for-renters');
  await expect(page.locator('h1')).toBeVisible();
  await expect(page.locator('section#book')).toBeVisible();
});

test('Buyer Guide loads', async ({ page }) => {
  await page.goto('/buyer-guide');
  await expect(page.locator('h1')).toBeVisible();
});

test('About page loads with credentials', async ({ page }) => {
  await page.goto('/about');
  await expect(page.locator('body')).toContainText(/RECO/i);
});

test('Refinance Calculator computes 3 scenarios', async ({ page }) => {
  await page.goto('/refinance-calculator');
  await expect(page.locator('h1')).toContainText(/refinance/i);
  await expect(page.locator('[data-output="a-monthly"]')).not.toHaveText('$0');
});

test('Form thank-you page still exists', async ({ page }) => {
  await page.goto('/contact/thanks');
  await expect(page.locator('h1')).toBeVisible();
});

// ─── BLOG ──────────────────────────────────────────────────
test('Blog index lists posts', async ({ page }) => {
  await page.goto('/blog');
  const cards = page.locator('.blog-card');
  await expect(cards).not.toHaveCount(0);
});

test('New Ontario Property Taxes post renders charts + collapsible', async ({ page }) => {
  await page.goto('/blog/ontario-property-taxes-rising');
  await expect(page.locator('h1')).toContainText(/Property Taxes/i);
  await expect(page.locator('.bar-chart').first()).toBeVisible();
  await expect(page.locator('#means summary')).toBeVisible();
});

// ─── 404 ───────────────────────────────────────────────────
test('404 page renders on unknown route', async ({ page }) => {
  const response = await page.goto('/this-page-does-not-exist-abc123', { waitUntil: 'load' });
  // Static hosts serve 200 for the 404.html fallback; we check the content
  await expect(page.locator('h1')).toContainText(/moved on|404|not found/i);
});

// ─── SEO / METADATA ────────────────────────────────────────
test('homepage has canonical + og tags', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', /https:\/\/www\.realtorpeterlaw\.com/);
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', /peter-cn-tower\.jpg/);
});

// ─── NEIGHBORHOOD MAP ──────────────────────────────────────
test('Neighborhood is in the header and its page embeds the map', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('nav.primary a[href="/condo"]')).toHaveText('Condo');
  await page.goto('/condo');
  await expect(page.locator('h1')).toContainText(/Condo Map/i);
  await expect(page.locator('iframe#nb-map')).toHaveAttribute('src', '/condo-map');
});

test('Neighborhood map opens a district from a #code link', async ({ page }) => {
  await page.goto('/condo-map#C08');
  await expect(page.locator('#panel.open .badge')).toHaveText('C08');
  await expect(page.locator('ul.condos li').first()).toBeVisible();
});

// With a condo's sheet open, moving the mouse over a red pin used to drop the selection and close the sheet.
test('Neighborhood map: the pointer passing over a pin keeps the open condo sheet', async ({ page }) => {
  await page.setViewportSize({ width: 1832, height: 1200 });   // wide enough for a free strip of map beside the sheet
  await page.goto('/condo-map');
  await page.fill('#find', 'Minto Plaza');
  await page.keyboard.press('Enter');
  const sheet = page.locator('#sheet');
  await expect(sheet.locator('h2')).toHaveText('Minto Plaza');
  // The map flies the building to the middle of the strip between the sheet and the layer box, at half height.
  const pin = await page.evaluate(() => {
    const s = document.getElementById('sheet')!, y = document.getElementById('layers')!, m = document.getElementById('map')!.getBoundingClientRect();
    return { x: m.left + (s.offsetLeft + s.offsetWidth + y.offsetLeft) / 2, y: m.top + m.height / 2 - 20 };
  });
  await expect(async () => {
    await page.mouse.move(pin.x + 90, pin.y + 130);            // off the pin
    await page.mouse.move(pin.x, pin.y);                        // and onto it
    await expect(page.locator('#map')).toHaveClass(/on-pin/, { timeout: 500 });
  }).toPass({ timeout: 8000 });
  await expect(sheet).toBeVisible();
  await expect(sheet.locator('h2')).toHaveText('Minto Plaza');
  await expect(page.locator('ul.condos li.picked')).toHaveCount(1);
});

// ─── CONDO MAP: PANELS, SEARCH, SORTING, COMPARE ───────────
// A building is chosen through the search box; the map then flies it to the middle of the free strip of map.
async function openCondo(page: Page, name: string) {
  await page.fill('#find', name);
  await page.keyboard.press('Enter');
  await expect(page.locator('#sheet h2')).toHaveText(name);
}

// Clicking a pin used to open the district list and the building's sheet together, covering most of a 1024px window.
test('Condo map: a pin click opens the building sheet only; "Browse buildings" opens the list', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 768 });
  await page.goto('/condo-map');
  await openCondo(page, 'Minto Plaza');
  const sheet = page.locator('#sheet'), list = page.locator('#pbody');
  // the chosen pin comes to rest with its tip in the middle of the map that is left beside the sheet
  const tip = await page.evaluate(() => {
    const s = document.getElementById('sheet')!.getBoundingClientRect(), m = document.getElementById('map')!.getBoundingClientRect();
    return { x: (s.right + m.right) / 2, y: m.top + m.height / 2 };
  });
  await expect(async () => {
    await page.mouse.move(tip.x + 90, tip.y + 110);
    await page.mouse.move(tip.x, tip.y - 20);                         // the chosen pin is drawn large
    await expect(page.locator('#map')).toHaveClass(/on-pin/, { timeout: 500 });
  }).toPass({ timeout: 8000 });
  await page.waitForTimeout(600);                                     // the camera move (0.4s) has finished: the pin is at rest
  await page.keyboard.press('Escape');                                // nothing chosen, no district, no panel
  await expect(sheet).toBeHidden();
  await expect(page.locator('#panel')).toBeHidden();
  await expect(async () => {                                          // the pin itself, back at its normal size, is under the pointer
    await page.mouse.move(tip.x + 90, tip.y + 110);
    await page.mouse.move(tip.x, tip.y - 10);
    await expect(page.locator('#map')).toHaveClass(/on-pin/, { timeout: 500 });
  }).toPass({ timeout: 8000 });
  await page.mouse.click(tip.x, tip.y - 10);
  await expect(sheet).toBeVisible();
  await expect(sheet.locator('h2')).toHaveText('Minto Plaza');
  await expect(list).toBeHidden();                                    // the list stays folded
  expect(await sheet.evaluate((s) => s.getBoundingClientRect().right <= innerWidth / 2 + 1)).toBe(true);   // the map keeps half the window
  const browse = page.getByRole('button', { name: 'Browse buildings' });
  await browse.focus();
  await page.keyboard.press('Enter');
  await expect(list).toBeVisible();
  await expect(sheet).toBeHidden();                                   // below 1280px: one at a time
  await expect(page.locator('ul.condos li.picked')).toHaveCount(1);   // the building is still chosen
  await expect(page.locator('ul.condos li.picked')).toBeFocused();
});

test('Condo map: layer box folded below 1280px, one search box in the top bar, Map style row', async ({ page }) => {
  const isOpen = () => page.locator('#layers').evaluate((d) => (d as HTMLDetailsElement).open);
  await page.setViewportSize({ width: 1024, height: 768 });
  await page.goto('/condo-map');
  expect(await isOpen()).toBe(false);
  await page.locator('#layers summary').click();                      // the visitor opens it
  await page.reload();
  expect(await isOpen()).toBe(true);                                  // remembered for the visit
  await page.evaluate(() => sessionStorage.clear());                  // a new visit
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.reload();
  expect(await isOpen()).toBe(true);                                  // 1280px and wider: open
  await expect(page.locator('#find')).toHaveCount(1);
  await expect(page.locator('.top #find')).toBeVisible();
  await expect(page.locator('#layers #find')).toHaveCount(0);
  await expect(page.getByRole('group', { name: 'Map style' }).getByRole('checkbox', { name: 'Street Background' })).toBeVisible();
  await expect(page.locator('.lcols #l-base')).toHaveCount(0);
  // the map framed in the Condo page keeps its search box
  await page.goto('/condo');
  await page.locator('#nb-map').scrollIntoViewIfNeeded();
  await expect(page.frameLocator('#nb-map').locator('#find')).toBeVisible();
});

test('Condo map: list sorted nearest first with distances, sort toggle, no stat without a value', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/condo-map');
  await openCondo(page, 'Minto Plaza');
  const rows = page.locator('ul.condos li');
  await expect(rows.first()).toHaveClass(/picked/);                   // the chosen building leads the list
  await expect(rows.nth(1).locator('b.far')).toHaveText(/^\d+ m$/);   // "60 m"
  const metres = (await page.locator('ul.condos b.far').allTextContents()).map((t) => parseFloat(t) * (t.endsWith('km') ? 1000 : 1));
  expect(metres.length).toBeGreaterThan(50);
  expect(metres.every((m, k) => k === 0 || metres[k - 1] <= m)).toBe(true);
  await page.getByRole('button', { name: 'A–Z', exact: true }).click();
  await expect(page.getByRole('button', { name: 'A–Z', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('ul.condos b.far')).toHaveCount(0);
  await expect(page.locator('ul.condos li.picked')).toHaveCount(1);   // still chosen
  const stats = await page.locator('#sheet .sh-stats b').allTextContents();
  expect(stats.length).toBeGreaterThan(0);
  expect(stats.every((t) => t.trim() !== '' && t.trim() !== '—')).toBe(true);
  await expect(page.locator('#sheet')).not.toContainText('—');
});

test('Condo map: compare two buildings side by side', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/condo-map');
  for (const name of ['Minto Plaza', 'The Bond Condos']) {
    await openCondo(page, name);
    await page.getByRole('button', { name: 'Add to compare' }).click();
  }
  await expect(page.locator('#cmp li')).toHaveCount(2);
  await page.locator('#cmpgo').click();
  const dialog = page.getByRole('dialog', { name: 'Compare buildings' });
  await expect(dialog.locator('thead th')).toHaveText(['Minto Plaza', 'The Bond Condos']);
  await expect(dialog.locator('tbody tr').first()).toContainText('38 Elm St');
  await expect(dialog).toContainText('Please verify before you rely on it.');
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(page.locator('#sheet')).toBeVisible();                 // Escape closed the table only
  await page.getByRole('button', { name: 'Remove Minto Plaza from compare' }).click();
  await expect(page.locator('#cmp li')).toHaveCount(1);
});

// District codes (C01, W10...) mean little to a visitor: the suggestions name the district instead.
test('Condo map: search suggestions show no district codes; typing a code still works', async ({ page }) => {
  await page.goto('/condo-map');
  // suggestions are the few best matches for what is typed (the full list of some 5,000 froze phones)
  const typed = async (q: string) => { await page.fill('#find', q); return page.locator('#names option').evaluateAll((os) => os.map((o) => [(o as HTMLOptionElement).value, o.getAttribute('label') || ''])); };
  expect(await typed('')).toHaveLength(0);
  expect(await typed('m')).toHaveLength(0);                           // one letter: nothing yet
  for (const q of ['mi', 'c0', 'downtown', 'king', 'condo', 'st']) {
    const opts = await typed(q);
    expect(opts.length, q).toBeLessThanOrEqual(12);
    expect(opts.filter(([v]) => /^[CEW]\d\d$/.test(v)), q).toHaveLength(0);                       // no bare codes
    expect(opts.filter(([v, l]) => /(^|[^A-Za-z0-9])[CEW]\d\d($|[^A-Za-z0-9])/.test(l) || /\([CEW]\d\d\)$/.test(v)), q).toHaveLength(0);   // none in a tag or after a name
  }
  expect((await typed('minto pl')).some(([v, l]) => v === 'Minto Plaza' && l === 'Condo · Downtown Core & West')).toBe(true);
  await page.fill('#find', 'C08');
  await page.keyboard.press('Enter');
  await expect(page.locator('#panel.open .badge')).toHaveText('C08');
});

// Building facts are a file of their own (/map-facts.json), so the map's script stays under its size limit.
test('Condo map: building facts load from their own file and still show on the sheet', async ({ page, request }) => {
  const facts = await (await request.get('/map-facts.json')).json();
  expect(Object.keys(facts).length).toBeGreaterThan(1900);
  expect(facts['825 church st'].slice(0, 3)).toEqual([37, 316, 2014]);
  await page.setViewportSize({ width: 1024, height: 768 });
  await page.goto('/condo-map');
  const src = await page.locator('script[src*="MapDoc"]').getAttribute('src');
  expect((await (await request.get(src!)).body()).length).toBeLessThan(600 * 1024);
  await openCondo(page, 'The Milan Condominiums');
  await expect(page.locator('#shbody .sh-stats').first()).toContainText('316');      // suites
  await expect(page.locator('#shbody .sh-stats').first()).toContainText('37');       // storeys
  // and when the file cannot be fetched, the sheet still opens, without the facts
  await page.route('**/map-facts.json', (r) => r.abort());
  await page.reload();
  await openCondo(page, 'The Milan Condominiums');
  await expect(page.locator('#sheet h2')).toHaveText('The Milan Condominiums');
  await expect(page.locator('#shbody')).not.toContainText('316');
});

// A visitor who knows the address and not the building's name: the address finds the building.
test('Condo map: a street address finds its building, however it is typed', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 768 });
  await page.goto('/condo-map');
  const h2 = page.locator('#sheet h2');
  for (const [typed, name] of [
    ['251 jarvis st', 'Dundas Square Gardens'],             // the second address of a two-address building
    ['200 Dundas Street East, Toronto', 'Dundas Square Gardens'],
    ['5251 Dundas St. W', 'Kipling Station Condos'],
    ['115 McMahon Dr', 'Omega on the Park'],                // inside "113-117 McMahon Dr"
    ['27 mcmahon drive', 'Saisons Condos'],                 // one of "25 & 27 McMahon Dr"
    ['1203-825 Church St', 'The Milan Condominiums'],       // with a unit number in front
    ['308 jarvis', 'JAC Condos'],                           // not finished yet
  ]) {
    await page.fill('#find', typed);
    await page.keyboard.press('Enter');
    await expect(h2, typed).toHaveText(name);
  }
  await page.fill('#find', '251 jar');                                 // offered while typing
  const opts = await page.locator('#names option').evaluateAll((os) => os.map((o) => [(o as HTMLOptionElement).value, o.getAttribute('label') || '']));
  expect(opts.length).toBeLessThanOrEqual(12);
  expect(opts.some(([v, l]) => v === '251 Jarvis St' && l === 'Dundas Square Gardens · Downtown East')).toBe(true);
  await page.fill('#find', '99999 Nowhere St');
  await page.keyboard.press('Enter');
  await expect(page.locator('#note')).toContainText('Try a condo name or address');
});

// The map is dark when the site is, and its own Dark switch (Map style) is the site's choice too.
test('Condo map: dark mode follows the site choice and the Dark switch changes it', async ({ page }) => {
  const state = () => page.evaluate(() => ({
    dark: document.documentElement.getAttribute('data-theme') === 'dark',
    box: (document.getElementById('l-dark') as HTMLInputElement).checked,
    panel: getComputedStyle(document.getElementById('layers')!).backgroundColor,
    saved: localStorage.getItem('theme'),
  }));
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/condo-map');
  expect(await state()).toEqual({ dark: false, box: false, panel: 'rgb(255, 255, 255)', saved: null });
  await page.getByRole('group', { name: 'Map style' }).getByRole('checkbox', { name: 'Dark mode' }).check();
  expect(await state()).toEqual({ dark: true, box: true, panel: 'rgb(28, 31, 43)', saved: 'dark' });
  await page.goto('/');                                               // the rest of the site is now dark as well
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.goto('/condo-map');                                      // and the map opens dark
  expect(await state()).toEqual({ dark: true, box: true, panel: 'rgb(28, 31, 43)', saved: 'dark' });
  await page.locator('#l-dark').focus();
  await page.keyboard.press('Space');                                 // back to light, by keyboard
  expect(await state()).toEqual({ dark: false, box: false, panel: 'rgb(255, 255, 255)', saved: 'light' });
});

// A search flies the map to the building in 0.4 s. When the browser gave the map no animation frame in that time
// (a frozen or background tab), the pins jumped to the new view and the street background stayed on the old one.
test('Condo map: streets stay in step with the pins when the browser freezes during the move to a building', async ({ page }) => {
  const TILE = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=', 'base64');
  await page.route(/tile\.openstreetmap\.org/, r => r.fulfill({ status: 200, contentType: 'image/png', body: TILE }));
  await page.setViewportSize({ width: 1024, height: 768 });
  await page.goto('/condo-map');
  // Where on the street background the chosen building's ring sits, in street-tile pixels.
  const under = () => page.evaluate(() => {
    const ring = document.querySelector('path.sel-glow-ring');
    if (!ring) return null;
    const r = ring.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    for (const im of Array.from(document.querySelectorAll<HTMLImageElement>('img.leaflet-tile'))) {
      const q = im.getBoundingClientRect(), m = im.src.match(/\/(\d+)\/(\d+)\/(\d+)\.png/);
      if (m && x >= q.left && x < q.right && y >= q.top && y < q.bottom) return { z: +m[1], x: (+m[2] + (x - q.left) / q.width) * 256, y: (+m[3] + (y - q.top) / q.height) * 256 };
    }
    return null;
  });
  await openCondo(page, 'Minto Plaza');
  await page.waitForTimeout(700);                                      // the 0.4s move, with animation frames as usual
  const home = await under();
  expect(home).not.toBeNull();
  await openCondo(page, 'Aura at College Park');
  await page.waitForTimeout(700);
  await page.evaluate(() => {                                           // search again, then hold the page for 0.7s
    const find = document.getElementById('find') as HTMLInputElement;
    find.value = 'Minto Plaza';
    find.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    const t = performance.now();
    while (performance.now() - t < 700) { /* no animation frame can run */ }
  });
  await expect(page.locator('#sheet h2')).toHaveText('Minto Plaza');
  await expect.poll(async () => {
    const now = await under();
    return now && now.z === home!.z ? Math.hypot(now.x - home!.x, now.y - home!.y) : 999;
  }, { timeout: 5000 }).toBeLessThan(3);
});

// A building with pictures (PICS in neighborhood-data.js) shows them one at a time, above "About" in its sheet.
test('Condo map: a building with pictures shows a slideshow above "About"', async ({ page, request }) => {
  await page.setViewportSize({ width: 1024, height: 768 });
  await page.goto('/condo-map');
  await openCondo(page, 'Kipling Station Condos');
  await expect(page.locator('#shbody .sh-stats').last()).toHaveText(/Type\s*Condo/);   // occupied since November 2026: a condo, not pre-construction
  const strip = page.getByRole('list', { name: 'Pictures of Kipling Station Condos' });
  await expect(strip.locator('img')).toHaveCount(13);
  expect(await page.evaluate(() => {                                    // between "Add to compare" and the "About" heading
    const kids = Array.from(document.getElementById('shbody')!.children), at = (s: string) => kids.findIndex(e => e.matches(s));
    return at('.sh-act') >= 0 && at('.sh-pics') === at('.sh-act') + 1 && at('h3') === at('.sh-pics') + 1;
  })).toBe(true);
  const first = strip.locator('img').first();
  await expect(first).toHaveAttribute('alt', 'Kipling Station Condos: picture 1 of 13');
  await expect.poll(() => first.evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth > 0)).toBe(true);
  const count = page.locator('#shpn');
  const prev = page.getByRole('button', { name: 'Previous picture' }), next = page.getByRole('button', { name: 'Next picture' });
  await expect(count).toHaveText('1 / 13');
  await next.click();
  await expect(count).toHaveText('2 / 13');
  await strip.focus();
  await page.keyboard.press('ArrowRight');                              // and by keyboard
  await expect(count).toHaveText('3 / 13');
  await page.keyboard.press('End');
  await expect(count).toHaveText('13 / 13');
  await next.click();                                                   // the arrows go round: after the last picture, the first
  await expect(count).toHaveText('1 / 13');
  await prev.click();                                                   // and before the first, the last
  await expect(count).toHaveText('13 / 13');
  await strip.focus();
  await page.keyboard.press('ArrowRight');                              // the arrow keys go round as well
  await expect(count).toHaveText('1 / 13');
  expect((await request.get('/map/pics/5251-dundas-st-w/13.jpg')).ok()).toBe(true);
  await openCondo(page, 'Dundas Square Gardens');                       // a second building with pictures: two addresses, one set
  const more = page.getByRole('list', { name: 'Pictures of Dundas Square Gardens' }).locator('img');
  await expect(more).toHaveCount(17);
  await expect(count).toHaveText('1 / 17');
  for (const src of await more.evaluateAll(a => a.map(i => i.getAttribute('src') || i.getAttribute('data-src')!))) {
    expect((await request.get(src)).ok(), src).toBe(true);              // every picture in the set is there
  }
  await openCondo(page, 'The Milan Condominiums');
  await expect(page.getByRole('list', { name: 'Pictures of The Milan Condominiums' }).locator('img')).toHaveCount(11);
  await expect(count).toHaveText('1 / 11');
  for (let k = 1; k <= 11; k++) expect((await request.get('/map/pics/825-church-st/' + k + '.jpg')).ok(), 'The Milan Condominiums ' + k).toBe(true);
  await openCondo(page, 'Omega on the Park');
  await expect(page.getByRole('list', { name: 'Pictures of Omega on the Park' }).locator('img')).toHaveCount(9);
  await expect(count).toHaveText('1 / 9');
  for (let k = 1; k <= 9; k++) expect((await request.get('/map/pics/113-117-mcmahon-dr/' + k + '.jpg')).ok(), 'Omega on the Park ' + k).toBe(true);
  await openCondo(page, 'Liberty Central by the Lake');
  await expect(page.getByRole('list', { name: 'Pictures of Liberty Central by the Lake' }).locator('img')).toHaveCount(9);
  await expect(count).toHaveText('1 / 9');
  for (let k = 1; k <= 9; k++) expect((await request.get('/map/pics/51-east-liberty-st/' + k + '.jpg')).ok(), 'Liberty Central by the Lake ' + k).toBe(true);
  await openCondo(page, 'Five Condos');
  await expect(page.getByRole('list', { name: 'Pictures of Five Condos' }).locator('img')).toHaveCount(7);
  await expect(count).toHaveText('1 / 7');
  for (let k = 1; k <= 7; k++) expect((await request.get('/map/pics/5-st-joseph-st/' + k + '.jpg')).ok(), 'Five Condos ' + k).toBe(true);
  await openCondo(page, 'JAC Condos');
  await expect(page.getByRole('list', { name: 'Pictures of JAC Condos' }).locator('img')).toHaveCount(9);
  await expect(count).toHaveText('1 / 9');
  for (let k = 1; k <= 9; k++) expect((await request.get('/map/pics/308-jarvis-st/' + k + '.jpg')).ok(), 'JAC Condos ' + k).toBe(true);
  await openCondo(page, 'Karma Condos');
  await expect(page.getByRole('list', { name: 'Pictures of Karma Condos' }).locator('img')).toHaveCount(14);
  await expect(count).toHaveText('1 / 14');
  for (let k = 1; k <= 14; k++) expect((await request.get('/map/pics/15-grenville-st/' + k + '.jpg')).ok(), 'Karma Condos ' + k).toBe(true);
  await openCondo(page, '50 at Wellesley Station Condos');
  await expect(page.getByRole('list', { name: 'Pictures of 50 at Wellesley Station Condos' }).locator('img')).toHaveCount(10);
  await expect(count).toHaveText('1 / 10');
  for (let k = 1; k <= 10; k++) expect((await request.get('/map/pics/50-wellesley-st-e/' + k + '.jpg')).ok(), '50 at Wellesley Station Condos ' + k).toBe(true);
  await openCondo(page, 'Panda Condos');
  await expect(page.getByRole('list', { name: 'Pictures of Panda Condos' }).locator('img')).toHaveCount(8);
  await expect(count).toHaveText('1 / 8');
  for (let k = 1; k <= 8; k++) expect((await request.get('/map/pics/20-edward-st/' + k + '.jpg')).ok(), 'Panda Condos ' + k).toBe(true);
  await openCondo(page, 'Aura at College Park');
  await expect(page.getByRole('list', { name: 'Pictures of Aura at College Park' }).locator('img')).toHaveCount(9);
  await expect(count).toHaveText('1 / 9');
  for (let k = 1; k <= 9; k++) expect((await request.get('/map/pics/386-yonge-st/' + k + '.jpg')).ok(), 'Aura at College Park ' + k).toBe(true);
  await openCondo(page, 'M5V Condominiums');
  await expect(page.getByRole('list', { name: 'Pictures of M5V Condominiums' }).locator('img')).toHaveCount(8);
  await expect(count).toHaveText('1 / 8');
  for (let k = 1; k <= 8; k++) expect((await request.get('/map/pics/375-king-st-w/' + k + '.jpg')).ok(), 'M5V Condominiums ' + k).toBe(true);
  await openCondo(page, 'College Park South Tower');
  await expect(page.getByRole('list', { name: 'Pictures of College Park South Tower' }).locator('img')).toHaveCount(11);
  await expect(count).toHaveText('1 / 11');
  for (let k = 1; k <= 11; k++) expect((await request.get('/map/pics/761-bay-st/' + k + '.jpg')).ok(), 'College Park South Tower ' + k).toBe(true);
  await openCondo(page, 'Exchange Condos');
  await expect(page.getByRole('list', { name: 'Pictures of Exchange Condos' }).locator('img')).toHaveCount(8);
  await expect(count).toHaveText('1 / 8');
  for (let k = 1; k <= 8; k++) expect((await request.get('/map/pics/90-queens-wharf-rd/' + k + '.jpg')).ok(), 'Exchange Condos ' + k).toBe(true);
  expect((await request.get('/map/pics/90-queens-wharf-rd/9.jpg')).status()).toBe(404);   // three pictures were taken out
  await openCondo(page, 'Time and Space Condos');
  await expect(page.getByRole('list', { name: 'Pictures of Time and Space Condos' }).locator('img')).toHaveCount(8);
  await expect(count).toHaveText('1 / 8');
  for (let k = 1; k <= 8; k++) expect((await request.get('/map/pics/121-lower-sherbourne-st/' + k + '.jpg')).ok(), 'Time and Space Condos ' + k).toBe(true);
  await openCondo(page, 'Nicholas Residences');
  await expect(page.getByRole('list', { name: 'Pictures of Nicholas Residences' }).locator('img')).toHaveCount(7);
  await expect(count).toHaveText('1 / 7');
  for (let k = 1; k <= 7; k++) expect((await request.get('/map/pics/75-st-nicholas-st/' + k + '.jpg')).ok(), 'Nicholas Residences ' + k).toBe(true);
  await openCondo(page, 'Alter');
  await expect(page.getByRole('list', { name: 'Pictures of Alter' }).locator('img')).toHaveCount(7);
  await expect(count).toHaveText('1 / 7');
  for (let k = 1; k <= 7; k++) expect((await request.get('/map/pics/89-mcgill-st/' + k + '.jpg')).ok(), 'Alter ' + k).toBe(true);
  await openCondo(page, 'Colours of Emerald City');
  await expect(page.getByRole('list', { name: 'Pictures of Colours of Emerald City' }).locator('img')).toHaveCount(6);
  await expect(count).toHaveText('1 / 6');
  for (let k = 1; k <= 6; k++) expect((await request.get('/map/pics/52-forest-manor-rd/' + k + '.jpg')).ok(), 'Colours of Emerald City ' + k).toBe(true);
  await openCondo(page, 'Minto Plaza');                                 // a building without pictures has no slideshow
  await expect(page.locator('.sh-pics')).toHaveCount(0);
});

// ─── OLDER PHONES ──────────────────────────────────────────
// iPhones on iOS 16.3 or older ignore "@media (width <= 720px)" and show the desktop layout.
// The build must keep the long-standing form, "@media (max-width: 720px)" (astro.config.mjs, cssTarget).
test('phone-size CSS rules are written in the form older iPhones understand', async ({ page, request }) => {
  let classic = 0;
  for (const path of ['/', '/condo-map']) {
    await page.goto(path);
    const hrefs = await page.locator('link[rel="stylesheet"]').evaluateAll(links => links.map(l => (l as HTMLLinkElement).href));
    expect(hrefs.length).toBeGreaterThan(0);
    for (const href of hrefs) {
      const css = await (await request.get(href)).text();
      expect(css, href).not.toMatch(/@media[^{]*\(\s*(?:width|height)\s*[<>]/);
      classic += (css.match(/@media[^{]*\((?:max|min)-width/g) || []).length;
    }
  }
  expect(classic).toBeGreaterThan(20);
});

// ─── PHONE BOTTOM BAR ──────────────────────────────────────
// At 900px wide and under there is no fixed header: a bar at the bottom of the screen carries the menu.
// By position: a locator click could scroll the page first and hide the very thing being checked.
async function tapCentre(page: Page, selector: string) {
  const b = (await page.locator(selector).boundingBox())!;
  await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
}
test('phone bottom bar: stays on screen, opens its lists and the full menu', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const top of [0, 1500]) {
    await page.goto('/for-renters');
    await page.evaluate(y => { document.documentElement.style.scrollBehavior = 'auto'; window.scrollTo(0, y); }, top);
    const bar = page.locator('nav[data-bn]');
    await expect(bar.locator('.bn-label')).toHaveText(['Home', 'Rental', 'Buyer', 'Seller', 'More']);
    const bb = (await bar.boundingBox())!;
    expect(Math.round(bb.y + bb.height)).toBe(844);                    // on the bottom edge, also after scrolling

    // Buyer opens its links above the bar; a tap elsewhere closes the list and does nothing more
    await tapCentre(page, '[data-bn-open="buyer"]');
    const panel = page.locator('#bn-panel');
    await expect(panel.getByRole('link', { name: 'Buyer Guide' })).toBeVisible();
    await page.waitForTimeout(250);                                    // the card's short rise
    const pb = (await panel.boundingBox())!;
    expect(pb.y).toBeGreaterThanOrEqual(0);
    expect(bb.y - (pb.y + pb.height)).toBeGreaterThanOrEqual(8);             // the list is a card floating just above the bar,
    expect(bb.y - (pb.y + pb.height)).toBeLessThanOrEqual(16);
    expect(pb.x).toBeGreaterThanOrEqual(8);                                   // in from both edges of the screen
    expect(pb.x + pb.width).toBeLessThanOrEqual(390 - 8);
    expect(pb.width).toBeLessThan(300);                                       // as wide as its longest line, not the whole screen
    const btn = (await page.locator('[data-bn-open="buyer"]').boundingBox())!;
    expect(Math.abs(pb.x + pb.width / 2 - (btn.x + btn.width / 2))).toBeLessThanOrEqual(2);   // centred over its button
    // opened by touch: no focus outline on a link, one active marker (on Buyer), a dark veil, no border, a shadow
    const look = await page.evaluate(() => {
      const cs = (s: string, p?: string) => getComputedStyle(document.querySelector(s)!, p);
      const act = document.activeElement as HTMLElement;
      return { focusIn: !!act.closest('#bn-panel'), outline: getComputedStyle(act).outlineStyle,
        marks: Array.from(document.querySelectorAll('.bn-item')).filter(b => getComputedStyle(b, '::before').content !== 'none').map(b => b.textContent!.trim()),
        block: cs('[data-bn-open="buyer"]').backgroundColor, veil: cs('[data-bn-scrim]').opacity, border: cs('#bn-panel').borderTopWidth,
        shadow: cs('#bn-panel').boxShadow !== 'none', tail: cs('#bn-panel', '::after').content, radius: cs('#bn-panel').borderTopLeftRadius };
    });
    expect(look).toEqual({ focusIn: false, outline: 'none', marks: ['Buyer'], block: 'rgba(0, 0, 0, 0)', veil: '0.28', border: '0px', shadow: true, tail: 'none', radius: '14px' });
    await page.mouse.click(195, 40);
    await expect(panel).toBeHidden();
    expect(page.url()).toContain('/for-renters');
    // from the keyboard the first link takes focus and shows its outline
    await page.locator('[data-bn-open="buyer"]').focus();
    await page.keyboard.press('Enter');
    await expect(panel.getByRole('link', { name: 'Buyer Guide' })).toBeFocused();
    expect(await panel.getByRole('link', { name: 'Buyer Guide' }).evaluate(a => getComputedStyle(a).outlineStyle)).toBe('solid');
    await page.keyboard.press('Escape');
    await expect(panel).toBeHidden();

    // More opens the full menu and turns into Close; the same button closes it. The page stays where it was.
    await tapCentre(page, '[data-bn-more]');
    await expect(page.locator('body')).toHaveClass(/mobile-menu-open/);
    await page.waitForTimeout(400);                                    // opening animation
    await expect(page.locator('[data-bn-more] .bn-label')).toHaveText('Close');
    expect(await page.locator('[data-bn-more] .bn-icon-close').evaluate(b => getComputedStyle(b).outlineStyle)).toBe('solid');   // the X sits in a red box
    expect(await page.locator('[data-bn-more]').evaluate(b => getComputedStyle(b).boxShadow)).toBe('none');                      // the button itself has none
    await expect(page.locator('#mobile-menu .mobile-section-btn').first()).toBeInViewport();
    await expect(bar).toBeInViewport();
    await tapCentre(page, '[data-bn-more]');
    await expect(page.locator('body')).not.toHaveClass(/mobile-menu-open/);
    await expect(page.locator('[data-bn-more] .bn-label')).toHaveText('More');
    expect(await page.evaluate(() => Math.round(window.scrollY))).toBe(top);
  }
  // The header (logo) is no longer fixed on phones: it has scrolled away with the page
  await expect(page.locator('body > header .logo')).not.toBeInViewport();
});

// Client reviews sit under "Recent Closing" on the home page, in all three languages.
test('home page: testimonials follow Recent Closing, each with its stars', async ({ page }) => {
  for (const [path, heading] of [['/', 'Testimonials'], ['/chinese/', '客户评价'], ['/french/', 'Témoignages']]) {
    await page.goto(path);
    const tm = page.locator('section.tm');
    await expect(tm.locator('h2')).toHaveText(heading);
    expect(await tm.evaluate(s => { let p = s.previousElementSibling; while (p && p.tagName !== 'SECTION') p = p.previousElementSibling; return !!p && p.classList.contains('recent-deals'); })).toBe(true);
    await expect(tm.locator('.tm-slide')).toHaveCount(11);
    await expect(tm.locator('.tm-slide .tm-stars')).toHaveText(Array(11).fill('★★★★★'));
    await expect(tm.locator('.tm-slide .tm-score')).toHaveText(Array(11).fill('5/5'));
    await expect(tm.locator('.tm-who strong')).toHaveText(['Navjyot S.', 'Alice C.', 'Jethro M.', 'David N.', 'Med Oussama N.', 'Olu O.', 'Gopi S.', 'Ricky T.', 'Nethanel C.', 'Olha V.', 'Shylan A.']);
    await expect(tm).not.toContainText('Notable');
    await expect(tm).not.toContainText('Punctuality');
    // a slide show: one review at a time, moved by the arrows (and round again), with a counter
    const shown = tm.locator('.tm-slide.is-active .tm-who strong');
    await expect(tm.locator('.tm-slide.is-active')).toHaveCount(1);
    await expect(shown).toHaveText('Navjyot S.');
    await tm.locator('.tm-next').click();
    await expect(shown).toHaveText('Alice C.');
    await expect(tm.locator('.tm-count')).toHaveText('2 / 11');
    await tm.locator('.tm-prev').click();
    await tm.locator('.tm-prev').click();
    await expect(shown).toHaveText('Shylan A.');
    await expect(tm.locator('.tm-slide').nth(1)).toBeHidden();
  }
});

// The move-in date prompt and an open list do not share the screen.
test('phone bottom bar: an open list closes the move-in date prompt and holds it back', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.clock.install();
  const prompt = page.locator('#contact-popup'), panel = page.locator('#bn-panel');
  // the prompt is showing: opening a list closes it, and it stays closed afterwards
  await page.goto('/for-renters');
  await page.clock.fastForward(10500);
  await expect(prompt).toBeVisible();
  await tapCentre(page, '[data-bn-open="rental"]');
  await expect(panel).toBeVisible();
  await expect(prompt).toBeHidden();
  await page.mouse.click(195, 40);
  await expect(panel).toBeHidden();
  await expect(prompt).toBeHidden();
  // a list is open when the prompt's time comes: it waits, and shows once the list is closed
  await page.evaluate(() => sessionStorage.clear());
  await page.goto('/for-renters');
  await tapCentre(page, '[data-bn-open="rental"]');
  await page.clock.fastForward(10500);
  await expect(panel).toBeVisible();
  await expect(prompt).toBeHidden();
  await page.mouse.click(195, 40);
  await expect(prompt).toBeVisible();
});

test('desktop keeps its fixed header menu and has no bottom bar', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/for-renters');
  await expect(page.locator('nav[data-bn]')).toBeHidden();
  await expect(page.locator('nav.primary')).toBeVisible();
  await page.evaluate(() => { document.documentElement.style.scrollBehavior = 'auto'; window.scrollTo(0, 1500); });
  await expect(page.locator('body > header .logo')).toBeInViewport();
});
