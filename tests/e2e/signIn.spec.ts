import { expect, test } from '@playwright/test';
import {
  ADMIN_PHONE,
  chosen,
  DIVISION_6_PHONE,
  games,
  hasNoHorizontalScroll,
  pick,
  PLAYER_PHONE,
  saveButton,
  signIn
} from './session';

const SCREENSHOTS = '/Users/javier/.moxie/plans/100527-assets';

test.describe('signing in', () => {
  test('signs in with the phone in any format and out again', async ({
    page
  }) => {
    await page.goto('/');
    await page.getByRole('link', { name: 'Entrar' }).click();

    await expect(
      page.getByText('Ingresa tu número de teléfono para acceder')
    ).toBeVisible();
    expect(await hasNoHorizontalScroll(page)).toBe(true);

    await signIn(page, ADMIN_PHONE);

    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByRole('banner')).toContainText('Javier Salinas');

    await page.goto('/entrar');
    await expect(page).toHaveURL(/\/$/);

    await page.getByRole('button', { name: 'Salir' }).click();
    await expect(page.getByRole('link', { name: 'Entrar' })).toBeVisible();
    await expect(
      page.getByRole('region', { name: 'Partidos pendientes' })
    ).toHaveCount(0);
  });

  test('opens the division of the signed-in player and still lets them pick another', async ({
    page
  }, testInfo) => {
    await signIn(page, DIVISION_6_PHONE);
    const divisions = page.getByRole('navigation', { name: 'División' });

    await expect(
      page.getByText('División 6 · Noviembre 2026', { exact: true })
    ).toBeVisible();
    await expect(
      divisions.getByRole('link', { name: 'División 6 (la tuya)' })
    ).toHaveAttribute('aria-current', 'page');
    const yours = page
      .getByRole('table')
      .getByRole('row', { name: /Marc Ramon/ });
    await expect(yours).toContainText('(tú)');
    await expect(yours.getByRole('cell').first()).toHaveCSS(
      'box-shadow',
      /inset/
    );
    if (testInfo.project.name === 'iPhone 13')
      await page.screenshot({ path: `${SCREENSHOTS}/ranking-movement.png` });

    await divisions
      .getByRole('link', { name: 'División 2', exact: true })
      .click();

    await expect(page).toHaveURL(/\?t=2026&mes=Noviembre&div=2$/);
    await expect(
      page.getByText('División 2 · Noviembre 2026', { exact: true })
    ).toBeVisible();
    await expect(
      divisions.getByRole('link', { name: 'División 6 (la tuya)' })
    ).not.toHaveAttribute('aria-current');
  });

  test('says so to a phone that is not in the club', async ({ page }) => {
    await page.goto('/entrar');
    const phone = page.getByRole('textbox', { name: 'Número de teléfono' });

    await phone.fill('+34 611 222 333');
    await page.getByRole('button', { name: 'Entrar' }).click();

    await expect(page.getByRole('main').getByRole('alert')).toHaveText(
      'No estás en el club'
    );
    await expect(phone).toHaveValue('+34 611 222 333');
  });

  test('asks to sign in before registering a match', async ({ page }) => {
    await page.goto('/registrar');

    await expect(page).toHaveURL(/\/entrar$/);
  });
});

test.describe('registering a match', () => {
  test('a player cannot register a match of others, even tampering the form', async ({
    page
  }) => {
    await signIn(page, PLAYER_PHONE);
    await page.goto('/registrar');
    expect(await hasNoHorizontalScroll(page)).toBe(true);

    await pick(page, 'Tus juegos', 9);
    await pick(page, 'Juegos de Javier Salinas', 2);
    await page.evaluate(() => {
      const player1 = document.querySelector<HTMLInputElement>(
        'input[name="player1"]'
      )!;
      player1.value = 'Joan Real';
    });
    await saveButton(page).click();

    await expect(page.getByRole('main').getByRole('alert')).toHaveText(
      'Solo puedes registrar tus partidos'
    );
    await expect(page).toHaveURL(/\/registrar$/);
  });

  test('offers up to 9 games and the server rejects more, even tampering the form', async ({
    page
  }) => {
    await signIn(page, PLAYER_PHONE);
    await page.goto('/registrar');

    await expect(games(page, 'Tus juegos').getByRole('radio')).toHaveCount(10);
    for (const name of ['10', '11'])
      await expect(
        games(page, 'Tus juegos').getByRole('radio', { name, exact: true })
      ).toHaveCount(0);

    await pick(page, 'Tus juegos', 9);
    await pick(page, 'Juegos de Javier Salinas', 2);
    await page.evaluate(() => {
      document.querySelector<HTMLInputElement>(
        'input[name="games1"]:checked'
      )!.value = '10';
    });
    await saveButton(page).click();

    await expect(page.getByRole('main').getByRole('alert')).toHaveText(
      'Los juegos van de 0 a 9'
    );
    await expect(page).toHaveURL(/\/registrar$/);
  });

  test('asks for the tie-break at 9-8 and keeps what was entered', async ({
    page
  }) => {
    await signIn(page, PLAYER_PHONE);
    await page.goto('/registrar?rival=Mateu%20Rodriguez');

    await pick(page, 'Tus juegos', 9);
    await pick(page, 'Juegos de Mateu Rodriguez', 8);
    await expect(page.getByRole('group', { name: 'Tie-break' })).toBeVisible();
    await saveButton(page).click();

    await expect(page.getByRole('main').getByRole('alert')).toHaveText(
      'El tie-break es obligatorio en 9-8'
    );
    await expect(page.getByRole('combobox', { name: /Rival/ })).toHaveValue(
      'Mateu Rodriguez'
    );
    await expect(chosen(page, 'Tus juegos')).toHaveAttribute('value', '9');
    await expect(chosen(page, 'Juegos de Mateu Rodriguez')).toHaveAttribute(
      'value',
      '8'
    );
    expect(await hasNoHorizontalScroll(page)).toBe(true);
  });

  for (const width of [320, 360]) {
    test(`fits a ${width}px wide phone with big enough touch targets`, async ({
      page
    }) => {
      await page.setViewportSize({ width, height: 640 });
      await page.goto('/entrar');
      expect(await hasNoHorizontalScroll(page)).toBe(true);

      await signIn(page, PLAYER_PHONE);
      await page.goto('/registrar');
      expect(await hasNoHorizontalScroll(page)).toBe(true);

      for (const radio of await games(page, 'Tus juegos')
        .getByRole('radio')
        .all()) {
        const box = (await radio.boundingBox())!;
        expect(box.height).toBeGreaterThanOrEqual(44);
        expect(box.width).toBeGreaterThanOrEqual(44);
      }
    });
  }
});

test('screenshots for the review', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'iPhone 13');

  await page.goto('/entrar');
  await page.screenshot({ path: `${SCREENSHOTS}/step5-entrar.png` });

  await signIn(page, ADMIN_PHONE);
  await expect(
    page.getByRole('region', { name: 'Partidos pendientes' })
  ).toBeVisible();
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await page.screenshot({ path: `${SCREENSHOTS}/step5-inicio.png` });

  await page.goto('/partidos');
  await page.screenshot({ path: `${SCREENSHOTS}/step5-partidos.png` });

  await page.goto('/jugador/Javier%20Salinas');
  await page
    .getByRole('heading', { level: 2, name: 'Partidos' })
    .scrollIntoViewIfNeeded();
  await page.screenshot({ path: `${SCREENSHOTS}/step5-jugador.png` });

  await page.goto('/registrar?rival=Alejandro%20Rodriguez');
  await pick(page, 'Tus juegos', 9);
  await pick(page, 'Juegos de Alejandro Rodriguez', 8);
  await page.getByRole('spinbutton', { name: 'Tus puntos' }).fill('10');
  await page
    .getByRole('spinbutton', { name: 'Puntos de Alejandro Rodriguez' })
    .fill('8');
  await expect(saveButton(page)).toHaveAccessibleDescription(
    'Javier Salinas 9-8 (10-8) Alejandro Rodriguez'
  );
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({
    path: `${SCREENSHOTS}/step5-registrar.png`,
    fullPage: true,
    scale: 'css'
  });
});
