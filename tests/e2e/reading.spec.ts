import { expect, Page, test } from '@playwright/test';

const consoleErrors = (page: Page) => {
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('pageerror', (error) => errors.push(error.message));
  return errors;
};

const hasNoHorizontalScroll = (page: Page) =>
  page.evaluate(
    () => document.documentElement.scrollWidth <= window.innerWidth
  );

const ranking = (page: Page) => page.getByRole('table');

const divisions = (page: Page) =>
  page.getByRole('navigation', { name: 'División' });

const summaryTile = (page: Page, label: string) =>
  page
    .getByRole('region', { name: 'Resumen' })
    .locator('div')
    .filter({ has: page.locator('dt', { hasText: new RegExp(`^${label}$`) }) })
    .getByRole('definition');

test.describe('reading the league', () => {
  for (const url of [
    '/',
    '/?t=2025&mes=Octubre&div=12',
    '/partidos',
    '/jugador/Javier%20Salinas',
    '/jugador/Javier%20Salinas?ver=todo',
    '/jugador/Daniel%20Mero%C3%B1o'
  ]) {
    test(`${url} fits the screen without errors`, async ({ page }) => {
      const errors = consoleErrors(page);
      await page.goto(url);

      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      expect(await hasNoHorizontalScroll(page)).toBe(true);
      expect(errors).toEqual([]);
    });
  }

  test('shows every division of the month at a glance', async ({ page }) => {
    await page.goto('/?t=2025&mes=Octubre');

    const links = divisions(page).getByRole('link');
    await expect(links).toHaveCount(12);
    for (const link of await links.all()) {
      await expect(link).toBeInViewport();
      expect((await link.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    }
    expect(await hasNoHorizontalScroll(page)).toBe(true);
  });

  test('marks who goes up and who goes down', async ({ page }) => {
    const row = (name: string) =>
      ranking(page)
        .getByRole('row')
        .filter({ has: page.getByRole('rowheader', { name }) });

    await page.goto('/?t=2026&mes=Noviembre&div=6');
    await expect(row('Derek Joseph')).toContainText('↑sube');
    await expect(row('Gonzalo Roca')).toContainText('↓baja');
    await expect(row('Marc Ramon')).not.toContainText(/sube|baja/);
    await expect(page.getByText('↑ sube · ↓ baja')).toBeVisible();

    await page.goto('/?t=2026&mes=Noviembre&div=1');
    await expect(ranking(page)).not.toContainText('sube');
    await expect(row('Joan Real')).toContainText('↓baja');
    expect(await hasNoHorizontalScroll(page)).toBe(true);
  });

  test('changes month and division from the ranking', async ({ page }) => {
    const errors = consoleErrors(page);
    await page.goto('/');
    await expect(
      page.getByText('División 1 · Noviembre 2026', { exact: true })
    ).toBeVisible();

    await divisions(page).getByRole('link', { name: 'División 11' }).click();

    await expect(page).toHaveURL(/\?t=2026&mes=Noviembre&div=11$/);
    await expect(
      divisions(page).getByRole('link', { name: 'División 11' })
    ).toHaveAttribute('aria-current', 'page');
    await expect(
      page.getByText('División 11 · Noviembre 2026', { exact: true })
    ).toBeVisible();

    await page
      .getByRole('combobox', { name: 'Mes' })
      .selectOption({ label: 'Octubre 2025' });

    await expect(page).toHaveURL(/\?t=2025&mes=Octubre&div=11$/);
    await expect(page.getByRole('combobox', { name: 'Mes' })).toHaveValue(
      '/?t=2025&mes=Octubre&div=11'
    );
    await expect(
      page.getByText('División 11 · Octubre 2025', { exact: true })
    ).toBeVisible();
    await expect(divisions(page).getByRole('link')).toHaveCount(12);
    await expect(ranking(page).getByRole('row')).not.toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test('opens a player page from the ranking and switches to the history', async ({
    page
  }) => {
    const errors = consoleErrors(page);
    await page.goto('/');

    await ranking(page).getByRole('link', { name: 'Javier Salinas' }).click();

    await expect(page).toHaveURL(/\/jugador\/Javier%20Salinas$/);
    await expect(
      page.getByRole('heading', { level: 1, name: 'Javier Salinas' })
    ).toBeVisible();
    await expect(summaryTile(page, 'PJ')).toHaveText('9');
    await expect(summaryTile(page, 'G-P')).toHaveText('8-1');

    await page.getByRole('link', { name: 'Histórico' }).click();

    await expect(page).toHaveURL(/\?ver=todo$/);
    await expect(summaryTile(page, 'PJ')).toHaveText('26');
    await expect(summaryTile(page, 'G-P')).toHaveText('20-6');
    expect(await hasNoHorizontalScroll(page)).toBe(true);

    await page
      .getByRole('link', { name: 'Alfonso Pazos' })
      .filter({ visible: true })
      .first()
      .click();
    await expect(
      page.getByRole('heading', { level: 1, name: 'Alfonso Pazos' })
    ).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('keeps the focused link clear of the sticky header going back up the player page', async ({
    page
  }) => {
    await page.goto('/jugador/Javier%20Salinas?ver=todo');
    await page.getByRole('link').last().focus();

    const obscured: string[] = [];
    for (let step = 0; step < 60; step++) {
      await page.keyboard.press('Shift+Tab');
      const focus = await page.evaluate(() => {
        const focused = document.activeElement!;
        const header = document.querySelector('header')!;
        if (header.contains(focused)) return 'header';
        return focused.getBoundingClientRect().top <
          header.getBoundingClientRect().bottom
          ? focused.textContent
          : 'visible';
      });
      if (focus === 'header') break;
      if (focus !== 'visible') obscured.push(`${step}: ${focus}`);
    }
    expect(obscured).toEqual([]);
  });

  test('goes from the ranking to the matches and back', async ({ page }) => {
    await page.goto('/?t=2025&mes=Octubre&div=1');

    await page.getByRole('link', { name: 'Ver partidos' }).click();

    await expect(page).toHaveURL(/\/partidos\?t=2025&mes=Octubre&div=1$/);
    await expect(
      page.getByRole('heading', { name: 'Octubre 2025 · División 1' })
    ).toBeVisible();

    await page.getByRole('link', { name: 'Volver' }).click();
    await expect(page).toHaveURL(/\/\?t=2025&mes=Octubre&div=1$/);
  });

  test('redirects the old player filter to the player page', async ({
    page
  }) => {
    await page.goto('/partidos?jugador=Javier+Salinas');

    await expect(page).toHaveURL(/\/jugador\/Javier%20Salinas$/);
    await expect(
      page.getByRole('heading', { level: 1, name: 'Javier Salinas' })
    ).toBeVisible();
  });

  test('says so for an unknown player', async ({ page }) => {
    const response = await page.goto('/jugador/Rafael%20Nadal');

    expect(response?.status()).toBe(404);
    await expect(
      page.getByRole('heading', { name: 'No encontramos a ese jugador' })
    ).toBeVisible();
  });

  test('does not ship the archived season to the browser', async ({ page }) => {
    const scripts: Promise<string>[] = [];
    page.on('response', (response) => {
      if (response.request().resourceType() === 'script')
        scripts.push(response.text());
    });
    await page.goto('/');
    await expect(divisions(page)).toBeVisible();

    const bodies = await Promise.all(scripts);
    expect(bodies.length).toBeGreaterThan(0);
    expect(bodies.filter((body) => body.includes('Javier Tejedo'))).toEqual([]);
  });
});
