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
    const pb = (await panel.boundingBox())!;
    expect(pb.y).toBeGreaterThanOrEqual(0);
    expect(Math.abs(pb.y + pb.height - bb.y)).toBeLessThanOrEqual(1.5);       // the list ends where the bar begins
    await page.mouse.click(195, 40);
    await expect(panel).toBeHidden();
    expect(page.url()).toContain('/for-renters');

    // More opens the full menu and turns into Close; the same button closes it. The page stays where it was.
    await tapCentre(page, '[data-bn-more]');
    await expect(page.locator('body')).toHaveClass(/mobile-menu-open/);
    await page.waitForTimeout(400);                                    // opening animation
    await expect(page.locator('[data-bn-more] .bn-label')).toHaveText('Close');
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

test('desktop keeps its fixed header menu and has no bottom bar', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/for-renters');
  await expect(page.locator('nav[data-bn]')).toBeHidden();
  await expect(page.locator('nav.primary')).toBeVisible();
  await page.evaluate(() => { document.documentElement.style.scrollBehavior = 'auto'; window.scrollTo(0, 1500); });
  await expect(page.locator('body > header .logo')).toBeInViewport();
});
