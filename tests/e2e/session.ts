import { expect, Page } from '@playwright/test';

export const ADMIN_PHONE = '600 000 001';
export const PLAYER_PHONE = '600000002';
export const DIVISION_6_PHONE = '600000003';
export const DIVISION_6_RIVAL_PHONE = '600000004';

export const signIn = async (page: Page, phone: string) => {
  await page.goto('/entrar');
  await page.getByRole('textbox', { name: 'Número de teléfono' }).fill(phone);
  await page.getByRole('button', { name: 'Entrar' }).click();
  await expect(page.getByRole('button', { name: 'Salir' })).toBeVisible();
};

export const hasNoHorizontalScroll = (page: Page) =>
  page.evaluate(
    () => document.documentElement.scrollWidth <= window.innerWidth
  );

export const games = (page: Page, legend: string) =>
  page.getByRole('group', { name: legend, exact: true });

export const pick = (page: Page, legend: string, value: number) =>
  games(page, legend)
    .getByRole('radio', { name: `${value}`, exact: true })
    .check();

export const chosen = (page: Page, legend: string) =>
  games(page, legend).getByRole('radio', { checked: true });

export const saveButton = (page: Page) =>
  page.getByRole('button', { name: 'Guardar resultado' });
