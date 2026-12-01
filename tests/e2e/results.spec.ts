import { expect, Page, test } from '@playwright/test';
import { copyFileSync, readFileSync } from 'node:fs';
import { pendingOpponents } from '../../src/league/pending';
import { League } from '../../src/league/types';
import {
  ADMIN_PHONE,
  chosen,
  DIVISION_6_PHONE,
  DIVISION_6_RIVAL_PHONE,
  hasNoHorizontalScroll,
  pick,
  saveButton,
  signIn
} from './session';

const SCREENSHOTS = '/Users/javier/.moxie/plans/100527-assets';

const SEED = 'public/leagueData.json';

test.describe.configure({ mode: 'default' });

test.beforeEach(() => {
  copyFileSync(SEED, process.env.E2E_LEAGUE_DATA_FILE!);
});

const league: League = JSON.parse(readFileSync(SEED, 'utf8'));
const pending = pendingOpponents(league, 'Javier Salinas');
const rivals = league[league.length - 1].monthData[0].players.length - 1;
const rival = pending[0];

const pendingCard = (page: Page) =>
  page.getByRole('region', { name: 'Partidos pendientes' });

const rankingRow = (page: Page) =>
  page
    .getByRole('table')
    .getByRole('row')
    .filter({ has: page.getByRole('rowheader', { name: /Javier Salinas/ }) });

const latestMatchAgainst = (page: Page, name: string) =>
  page
    .locator('section')
    .filter({ has: page.getByRole('heading', { level: 2, name: 'Partidos' }) })
    .getByRole('listitem')
    .filter({ has: page.getByRole('link', { name, exact: true }) })
    .first();

test('registers, edits and deletes a result', async ({ page }) => {
  await signIn(page, ADMIN_PHONE);
  await expect(pendingCard(page)).toContainText(
    `Pendientes: ${pending.length} / ${rivals}`
  );
  await expect(rankingRow(page)).toHaveText(/6\s*2\s*2-0\s*\+10$/);

  await pendingCard(page)
    .getByRole('link', { name: `+ Resultado contra ${rival}` })
    .click();
  await expect(page.getByRole('combobox', { name: 'Rival' })).toHaveValue(
    rival
  );
  await pick(page, 'Tus juegos', 9);
  await pick(page, `Juegos de ${rival}`, 6);
  await expect(saveButton(page)).toHaveAccessibleDescription(
    `Javier Salinas 9-6 ${rival}`
  );
  await saveButton(page).click();

  await expect(page).toHaveURL(/\/\?t=2026&mes=Noviembre&div=1&guardado=1$/);
  await expect(page.getByRole('status')).toContainText('Resultado guardado');
  await expect(rankingRow(page)).toHaveText(/9\s*3\s*3-0\s*\+13$/);
  await expect(pendingCard(page)).toContainText(
    `Pendientes: ${pending.length - 1} / ${rivals}`
  );
  await expect(
    pendingCard(page).getByRole('link', { name: `+ Resultado contra ${rival}` })
  ).toHaveCount(0);

  await page.goto('/jugador/Javier%20Salinas');
  await expect(latestMatchAgainst(page, rival)).toContainText('9-6');

  await latestMatchAgainst(page, rival)
    .getByRole('link', { name: `Editar resultado contra ${rival}` })
    .click();
  await expect(
    page.getByText('Ya hay un resultado: se reemplazará')
  ).toBeVisible();
  await expect(chosen(page, 'Tus juegos')).toHaveAttribute('value', '9');
  await pick(page, `Juegos de ${rival}`, 8);
  await page.getByRole('spinbutton', { name: 'Tus puntos' }).fill('10');
  await page.getByRole('spinbutton', { name: `Puntos de ${rival}` }).fill('8');
  await saveButton(page).click();

  await expect(page.getByRole('status')).toContainText('Resultado guardado');
  await page.goto('/jugador/Javier%20Salinas');
  await expect(latestMatchAgainst(page, rival)).toContainText(/9-8\s*\(10-8\)/);

  await page.goto('/partidos');
  page.once('dialog', (dialog) => dialog.accept());
  await page
    .getByRole('button', { name: `Borrar resultado contra ${rival}` })
    .click();
  await expect(
    page.getByRole('button', { name: `Borrar resultado contra ${rival}` })
  ).toHaveCount(0);

  await page.goto('/');
  await expect(pendingCard(page)).toContainText(
    `Pendientes: ${pending.length} / ${rivals}`
  );
  await expect(rankingRow(page)).toHaveText(/6\s*2\s*2-0\s*\+10$/);
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('signs in and registers a 9-8 with its tie-break', async ({ page }) => {
    const last = pending[pending.length - 1];
    await signIn(page, ADMIN_PHONE);
    await pendingCard(page)
      .getByRole('link', { name: `+ Resultado contra ${last}` })
      .click();

    await pick(page, 'Tus juegos', 9);
    await pick(page, `Juegos de ${last}`, 8);
    await page.getByRole('spinbutton', { name: 'Tus puntos' }).fill('10');
    await page.getByRole('spinbutton', { name: `Puntos de ${last}` }).fill('8');
    await saveButton(page).click();

    await expect(page.getByRole('status')).toContainText('Resultado guardado');
    await expect(pendingCard(page)).toContainText(
      `Pendientes: ${pending.length - 1} / ${rivals}`
    );
    await page.goto('/jugador/Javier%20Salinas');
    await expect(latestMatchAgainst(page, last)).toContainText(
      /9-8\s*\(10-8\)/
    );
  });
});

test.describe('disagreeing with a result', () => {
  const MARC = 'Marc Ramon';
  const DANIEL = 'Daniel Chismol';

  const marcVsDaniel = (page: Page) =>
    page
      .getByRole('listitem')
      .or(page.getByRole('row'))
      .filter({ has: page.getByRole('link', { name: MARC, exact: true }) })
      .filter({ has: page.getByRole('link', { name: DANIEL, exact: true }) });

  const reviewLink = (page: Page) =>
    page.getByRole('banner').getByRole('link', { name: /en revisión/ });

  const switchTo = async (page: Page, phone: string) => {
    await page.context().clearCookies();
    await signIn(page, phone);
  };

  const fitsNarrowPhones = async (page: Page) => {
    const size = page.viewportSize()!;
    for (const width of [320, 375]) {
      await page.setViewportSize({ width, height: size.height });
      expect(await hasNoHorizontalScroll(page)).toBe(true);
    }
    await page.setViewportSize(size);
  };

  const marcRegistersAgainstDaniel = async (page: Page) => {
    await signIn(page, DIVISION_6_PHONE);
    await page.goto(`/registrar?rival=${encodeURIComponent(DANIEL)}`);
    const rival = page.getByRole('combobox', { name: /Rival/ });
    await expect(rival).toHaveValue(DANIEL);
    await expect(
      rival.getByRole('option', { name: 'Derek Joseph' })
    ).toHaveCount(0);
    await pick(page, 'Tus juegos', 9);
    await pick(page, `Juegos de ${DANIEL}`, 6);
    await saveButton(page).click();
    await expect(page.getByRole('status')).toContainText('Resultado guardado');
  };

  const danielDisagrees = async (
    page: Page,
    comment: string,
    shoot: boolean
  ) => {
    await switchTo(page, DIVISION_6_RIVAL_PHONE);
    await page.goto('/partidos');
    const match = marcVsDaniel(page);
    await expect(match).toContainText('9-6');
    await expect(
      page.getByRole('link', { name: /Editar resultado/ })
    ).toHaveCount(0);
    await expect(
      page.getByRole('button', { name: /Borrar resultado/ })
    ).toHaveCount(0);

    await match
      .getByRole('button', {
        name: `No estoy de acuerdo con el resultado contra ${MARC}`
      })
      .click();
    const box = match.getByRole('textbox', { name: 'Comentario (opcional)' });
    await expect(box).toBeFocused();
    await box.fill(comment);
    if (shoot) {
      await fitsNarrowPhones(page);
      await page.screenshot({ path: `${SCREENSHOTS}/disputes-form.png` });
    }
    await match.getByRole('button', { name: 'Enviar' }).click();

    await expect(match).toContainText('En revisión');
    await expect(match.getByRole('textbox')).toHaveCount(0);
  };

  test('a player disagrees and the admin corrects the result', async ({
    page
  }, testInfo) => {
    const shoot = testInfo.project.name.startsWith('iPhone');
    await marcRegistersAgainstDaniel(page);
    await danielDisagrees(page, 'Fue 9-7', shoot);
    await expect(marcVsDaniel(page)).toContainText(`${DANIEL}: Fue 9-7`);
    if (shoot)
      await page.screenshot({ path: `${SCREENSHOTS}/disputes-partidos.png` });

    await switchTo(page, ADMIN_PHONE);
    await expect(reviewLink(page)).toHaveAccessibleName(
      '1 resultado en revisión'
    );
    await expect(reviewLink(page)).toHaveText('⚠️ 1');
    if (shoot)
      await page.screenshot({ path: `${SCREENSHOTS}/disputes-cabecera.png` });
    await reviewLink(page).click();

    await expect(page).toHaveURL(/\/revision$/);
    const item = page.getByRole('listitem');
    await expect(item).toHaveCount(1);
    await expect(item).toContainText('Noviembre 2026 · División 6');
    await expect(item).toContainText(`Registrado por ${MARC}`);
    await expect(item).toContainText(`${DANIEL} no está de acuerdo`);
    await expect(item).toContainText('«Fue 9-7»');
    await fitsNarrowPhones(page);
    if (shoot)
      await page.screenshot({ path: `${SCREENSHOTS}/disputes-revision.png` });

    await item.getByRole('link', { name: /^Corregir/ }).click();
    await expect(
      page.getByText(`Este partido está en revisión: ${DANIEL}: Fue 9-7`)
    ).toBeVisible();
    await expect(chosen(page, `Juegos de ${MARC}`)).toHaveAttribute(
      'value',
      '9'
    );
    await pick(page, `Juegos de ${DANIEL}`, 7);
    if (shoot)
      await page.screenshot({
        path: `${SCREENSHOTS}/disputes-corregir.png`,
        fullPage: true,
        scale: 'css'
      });
    await saveButton(page).click();

    await expect(page.getByRole('status')).toContainText('Resultado guardado');
    await expect(reviewLink(page)).toHaveCount(0);
    await page.goto('/partidos?div=6');
    await expect(marcVsDaniel(page)).toContainText('9-7');
    await expect(marcVsDaniel(page)).not.toContainText('En revisión');
  });

  test('the admin accepts a disputed result as it is', async ({
    page
  }, testInfo) => {
    const shoot = testInfo.project.name.startsWith('iPhone');
    await marcRegistersAgainstDaniel(page);
    await danielDisagrees(page, '', false);
    await expect(marcVsDaniel(page)).toContainText(
      `${DANIEL} no está de acuerdo`
    );

    await switchTo(page, ADMIN_PHONE);
    await reviewLink(page).click();
    await page
      .getByRole('button', {
        name: `Dar por bueno el resultado de ${MARC} contra ${DANIEL}`
      })
      .click();

    await expect(page.getByText('No hay resultados en revisión')).toBeVisible();
    await expect(page.getByRole('listitem')).toHaveCount(0);
    if (shoot)
      await page.screenshot({ path: `${SCREENSHOTS}/disputes-vacio.png` });
    await page.goto('/');
    await expect(reviewLink(page)).toHaveCount(0);
    await page.goto('/partidos?div=6');
    await expect(marcVsDaniel(page)).toContainText('9-6');
    await expect(marcVsDaniel(page)).not.toContainText('En revisión');
  });
});
