import { expect, Page, test } from '@playwright/test';
import { hasNoHorizontalScroll } from './session';

const chart = (page: Page, title: string) =>
  page.locator('section').filter({
    has: page.getByRole('heading', { level: 2, name: title, exact: true })
  });

test.describe('player charts', () => {
  test('charts the form and the months, following the period', async ({
    page
  }) => {
    await page.goto('/jugador/Marc%20Ramon');

    await expect(chart(page, 'Forma').getByRole('listitem')).not.toHaveCount(0);
    await expect(
      chart(page, 'Evolución de división').getByRole('img', {
        name: 'División de cada mes, la 1 arriba'
      })
    ).toHaveAccessibleDescription(/^De la 9 a la 6 /);
    await expect(
      chart(page, 'Ganados y perdidos por mes').getByRole('img')
    ).toHaveAccessibleDescription(/^Ganó \d+ y perdió \d+ en \d+ meses$/);

    await page.getByRole('link', { name: 'Histórico' }).click();

    await expect(page).toHaveURL(/\?ver=todo$/);
    await expect(
      page.getByText('De la 11 a la 6 en 8 meses · 5 ascensos, 1 descenso')
    ).toBeVisible();
    await expect(page.getByText('Ganó 15 y perdió 9 en 8 meses')).toBeVisible();
    expect(await hasNoHorizontalScroll(page)).toBe(true);
  });

  test('charts the position of a player who never changed division', async ({
    page
  }) => {
    await page.goto('/jugador/Javier%20Salinas?ver=todo');

    await expect(
      chart(page, 'Evolución de posición').getByText(
        'Siempre en la División 1 · mejor puesto 1º'
      )
    ).toBeVisible();
    await expect(chart(page, 'Evolución de división')).toHaveCount(0);
  });

  for (const width of [320, 375]) {
    test(`fits the charts in ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      await page.goto('/jugador/Marc%20Ramon?ver=todo');

      for (const title of [
        'Forma',
        'Evolución de división',
        'Ganados y perdidos por mes'
      ]) {
        const box = (await chart(page, title).boundingBox())!;
        expect(box.x + box.width).toBeLessThanOrEqual(width);
      }
      expect(await hasNoHorizontalScroll(page)).toBe(true);
    });
  }
});
