import { test, expect } from '@playwright/test';
import { publicSites, sitesForRun, openPage, assertNoHorizontalOverflow, runtimeErrors, screenshot } from './helpers.mjs';

test.describe('Manac careers — iPhone layout, filters and localized pages', () => {
  test.skip(!sitesForRun(['manac']).length, 'Manac tests run centrally or for QA_SITE=manac');

  for (const lang of ['ru', 'fr', 'uk']) {
    const prefix = lang === 'ru' ? '' : lang + '/';
    test('all vacancies and the mobile header render in ' + lang, async ({ page }, testInfo) => {
      const errors = runtimeErrors(page);
      await openPage(page, publicSites.manac + prefix);
      await expect(page.locator('main h1').first()).toBeVisible();
      const cards = page.locator('article.job');
      const visibleCards = page.locator('article.job:not([hidden])');
      await expect(cards.first()).toBeVisible();
      const total = await cards.count();
      await expect(visibleCards).toHaveCount(total);
      // Privacy and visual-integrity guardrail: crossorigin images must
      // actually load; otherwise third-party cookie mitigation is not safe.
      const hero = page.locator('.hero-image img');
      await expect(hero).toHaveAttribute('crossorigin','anonymous');
      await expect.poll(() => hero.evaluate(img => img.complete && img.naturalWidth > 0), {timeout: 20000})
        .toBe(true);
      const cardPhoto = page.locator('article.job .job-photo img').first();
      await cardPhoto.scrollIntoViewIfNeeded();
      await expect(cardPhoto).toHaveAttribute('crossorigin','anonymous');
      await expect.poll(() => cardPhoto.evaluate(img => img.complete && img.naturalWidth > 0), {timeout: 20000})
        .toBe(true);
      const uaLink = page.locator('.qx-language-switch a[hreflang="uk"]');
      await expect(uaLink).toHaveText('UA');
      await expect(uaLink).toHaveAttribute('href', /(?:\/uk\/|[?&]lang=uk)/);
      await assertNoHorizontalOverflow(page, 'Manac ' + lang);
      await screenshot(page, testInfo, 'manac-' + lang + '-hero');
      await page.locator('footer').scrollIntoViewIfNeeded();
      await expect(page.locator('.qx-footer')).toBeVisible();
      await assertNoHorizontalOverflow(page, 'Manac footer ' + lang);
      await screenshot(page, testInfo, 'manac-' + lang + '-footer');
      errors.assertNone();
    });

    test('client-side category and vacancy search work in ' + lang, async ({ page }) => {
      const errors = runtimeErrors(page);
      await openPage(page, publicSites.manac + prefix);
      const cards = page.locator('article.job');
      const visibleCards = page.locator('article.job:not([hidden])');
      await expect(cards.first()).toBeVisible();
      const total = await cards.count();
      await expect(visibleCards).toHaveCount(total);
      const officeCards = cards.and(page.locator('[data-category="office"]'));
      const officeCount = await officeCards.count();
      const visibleOfficeCards = officeCards.and(visibleCards);
      await page.locator('button[data-filter="office"]').click();
      await expect(page.locator('button[data-filter="office"]')).toHaveAttribute('aria-pressed', 'true');
      await expect(visibleCards).toHaveCount(officeCount);
      await expect(visibleOfficeCards).toHaveCount(officeCount);
      await page.locator('button[data-filter="all"]').click();
      await expect(visibleCards).toHaveCount(total);
      await page.locator('#jobSearch').fill('zzzz-no-vacancy-match-qa');
      await expect(visibleCards).toHaveCount(0);
      await expect(page.locator('#noJobs')).toBeVisible();
      await page.locator('#jobSearch').fill('');
      await expect(visibleCards).toHaveCount(total);
      await expect(page.locator('#noJobs')).toBeHidden();
      errors.assertNone();
    });
  }
});
