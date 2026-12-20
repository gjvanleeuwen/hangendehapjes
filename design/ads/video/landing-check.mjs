// Local mobile smoke test. Intercept all writes, including partial enquiries.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
const toolkit = process.env.BANDWEB_MEDIA || '../bandweb/scripts/media';
const { chromium } = await import(
	pathToFileURL(resolve(toolkit, '../../frontend/node_modules/playwright/index.mjs'))
);
const ads = JSON.parse(readFileSync('design/ads/out/jan27/selectie/selectie.json', 'utf8'));
const base = 'http://127.0.0.1:5187';
const browser = await chromium.launch({ channel: 'chrome' });
const routes = {
	'/blog/tiramisu-bruiloft': 'tiramisu-taart',
	'/blog/italiaanse-bruidstaart': 'millefeuille',
	'/blog/bruidstaart': 'bruidstaart'
};
try {
	for (const ad of [...ads, { id: 'direct', link: base + '/blog/bruidstaart' }]) {
		const page = await browser.newPage({
			viewport: { width: 390, height: 844 },
			serviceWorkers: 'block'
		});
		page.setDefaultTimeout(9000);
		const post = {};
		await page.route('**/*', async (route) => {
			const request = route.request(),
				url = new URL(request.url());
			if (url.origin !== base) return route.abort();
			if (request.method() === 'GET' && !url.pathname.startsWith('/api/')) return route.continue();
			if (
				request.method() === 'POST' &&
				['/api/contact/lead', '/api/contact'].includes(url.pathname)
			) {
				post[url.pathname] = request.postDataJSON();
				return route.fulfill({ json: { ok: true } });
			}
			return route.abort();
		});
		const link = new URL(ad.link);
		const response = await page.goto(base + link.pathname + link.search + link.hash, {
			waitUntil: 'domcontentloaded'
		});
		assert.equal(response.status(), 200);
		await page.waitForFunction(() => localStorage.getItem('hh_touch_first'));
		if (link.hash === '#bruidstaarten') {
			const cakes = page.locator('#bruidstaarten a');
			assert.deepEqual(await cakes.evaluateAll((els) => els.map((e) => e.getAttribute('href'))), [
				'/blog/tiramisu-bruiloft',
				'/blog/bruidstaart',
				'/blog/italiaanse-bruidstaart'
			]);
			await page.waitForFunction(() => {
				const top = document.getElementById('bruidstaarten').getBoundingClientRect().top;
				return top >= 0 && top < 240;
			});
			await cakes.nth(1).click();
			await page.waitForURL(base + '/blog/bruidstaart');
		}
		const path = new URL(page.url()).pathname;
		const form = page.locator('form').first();
		await form.locator('input[name=choice]:checked').waitFor({ state: 'attached' });
		assert.equal(await form.locator('input[name=choice]:checked').inputValue(), routes[path]);
		if (path === '/blog/bruidstaart') {
			assert.match(
				await page.locator('meta[property="og:image"]').getAttribute('content'),
				/\/og-blog-bruidstaart\.jpg$/
			);
			if (ad.id === 'sweettable-foto')
				await form.locator('label:has([value="sweettable"])').click();
		}
		assert.doesNotMatch(await page.locator('body').innerText(), /8\s+(verschillende\s+)?smaken/);
		await form.locator('[name=name]').fill('Lokale controle');
		await form.locator('[name=email]').fill('test@example.com');
		await form.locator('button[type=button]').last().click();
		await form.locator('[name=eventDate]').fill('2027-10-10');
		await form.locator('[name=guests]').fill('50');
		await form.locator('[name=message]').fill('Lokale controle zonder verzending');
		const consent = form.locator('input[name=metaConsent]');
		assert.equal(await consent.count(), ad.id === 'direct' ? 0 : 1, ad.id + ' consent');
		const optIn = ad.id === 'millefoglie-split';
		if (ad.id !== 'direct') assert.equal(await consent.isChecked(), false);
		if (optIn) await consent.check();
		await form.locator('button[type=submit]').click();
		await page.locator('form [name=email]').waitFor({ state: 'attached' });
		for (const key of ['/api/contact/lead', '/api/contact']) {
			assert.ok(post[key], key);
			const attr = JSON.parse(post[key].attribution);
			if (ad.id === 'direct') {
				assert.equal(attr.first.cnt, '');
				continue;
			}
			assert.equal(attr.first.cnt, ad.id);
			assert.equal(attr.first.cmp, 'trouwen-jan27');
			assert.equal(attr.first.land, link.pathname);
			assert.equal(attr.last.cnt, ad.id);
		}
		assert.equal(post['/api/contact'].metaConsent, optIn);
		console.log(ad.id, post['/api/contact'].choice, 'OK');
		await page.close();
	}
} finally {
	await browser.close();
}
