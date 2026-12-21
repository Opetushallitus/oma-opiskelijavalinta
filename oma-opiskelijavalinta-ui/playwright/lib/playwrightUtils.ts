import { expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { defaultMockHakemukset } from '../mocks';

export const expectPageAccessibilityOk = async (page: Page) => {
  const accessibilityScanResults = await new AxeBuilder({ page }).analyze();
  expect(accessibilityScanResults.violations).toEqual([]);
};

export const mockAuthenticatedUser = async (page: Page) => {
  await page.route('**/api/user', async (route) => {
    await route.fulfill({
      status: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        kutsumanimi: 'Ruhtinas',
        sukunimi: 'Nukettaja',
        oppijanumero: '1.2.246.562.24.00000000001',
      }),
    });
  });
};

// Käyttäjä joka on kirjautunut mutta jolla ei ole oppijanumeroa eikä hetua (esim. eidas-tunnistautunut),
// jolloin backend palauttaa /api/user -kutsuun 204 No Content
export const mockAuthenticatedUserWithoutOppijanumero = async (page: Page) => {
  await page.route('**/api/user', async (route) => {
    await route.fulfill({ status: 204 });
  });
};

export async function mockHakemuksetFetch(
  page: Page,
  hakemukset?: {
    current: Array<Record<string, string | object | boolean | number | null>>;
    old: Array<Record<string, string | object | boolean | number | null>>;
    sessioMuokkaus?: boolean;
  },
) {
  const hakemuksetToReturn = JSON.stringify(
    hakemukset ? hakemukset : defaultMockHakemukset,
  );
  await page.route('**/api/hakemukset', async (route) => {
    await route.fulfill({
      status: 200,
      headers: { 'Content-Type': 'application/json' },
      body: hakemuksetToReturn,
    });
  });
}

// Palauttaa listan maksupäiväkutsujen hakemus-oideista, jotta testi voi tarkistaa milloin kutsu tehdään
export async function mockHakemusmaksunMaksupaiva(
  page: Page,
  {
    status = 200,
    maksupaiva = null,
  }: { status?: number; maksupaiva?: string | null },
) {
  const kutsututHakemukset: Array<string> = [];
  await page.route(
    '**/api/hakemusmaksu/hakemus/*/maksupaiva',
    async (route) => {
      const hakemusOid = route.request().url().split('/').at(-2) ?? '';
      kutsututHakemukset.push(hakemusOid);
      await route.fulfill({
        status,
        headers: { 'Content-Type': 'application/json' },
        body: status === 200 ? JSON.stringify({ maksupaiva }) : '',
      });
    },
  );
  return kutsututHakemukset;
}
