import { expect, type Locator, test } from '@playwright/test';
import {
  expectPageAccessibilityOk,
  mockHakemuksetFetch,
  mockAuthenticatedUser,
  mockHakemusmaksunMaksupaiva,
} from './lib/playwrightUtils';
import {
  hakemuksenTulosHyvaksytty,
  hakemuksenTulosPeruuntunut,
  hakemuksenTulosVarasijalla,
  hakemuksenTulosVastaanotettu,
  hakemus1,
  hakemus2,
  hakemus5JatkuvaHaku,
  mockSession,
} from './mocks';

test('Näyttää käyttäjän ajankohtaiset hakemukset', async ({ page }) => {
  await mockHakemuksetFetch(page);
  await mockAuthenticatedUser(page);
  await mockSession(page);
  await page.goto('');
  const activehakemukset = page.getByTestId('active-hakemukset');

  const app1 = page.getByTestId('application-hakemus-oid-1');
  await expect(
    app1.getByText('Hurrikaaniopiston erillishaku 2025'),
  ).toBeVisible();
  await expect(
    app1.getByText('Meteorologi, Tornadoinen tutkimislinja'),
  ).toBeVisible();
  await expect(
    app1.getByText('Hurrikaaniopisto, Hiekkalinnan kampus'),
  ).toBeVisible();
  await expect(
    app1.getByText('Meteorologi, Hurrikaanien tutkimislinja'),
  ).toBeVisible();
  await expect(
    app1.getByText('Hurrikaaniopisto, Myrskynsilmän kampus'),
  ).toBeVisible();
  await expect(
    app1.getByText(
      'Voit muokata hakemustasi hakuajan päättymiseen 19.10.2025 klo 13:00 asti.',
    ),
  ).toBeVisible();
  await expect(
    app1.getByText('Hakuaika päättyy 19.10.2025 klo 13:00.'),
  ).toBeVisible();
  await expect(app1.getByText('1', { exact: true })).toBeVisible();
  await expect(app1.getByText('2', { exact: true })).toBeVisible();

  const app2 = page.getByTestId('application-hakemus-oid-2');
  await expect(
    app2.getByText('Tsunamiopiston tohtoritutkinnon haku 2025'),
  ).toBeVisible();
  await expect(
    app2.getByText('Meteorologi, Hyökyaaltojen tutkimislinja'),
  ).toBeVisible();
  await expect(
    app2.getByText('Tsunamiopisto, Merenpohjan kampus'),
  ).toBeVisible();
  await expect(
    app2.getByText('Voit muokata hakemustasi hakuajan päättymiseen'),
  ).toBeHidden();
  await expect(
    app2.getByText(
      'Opiskelijavalinta on kesken. Hakuaika päättyi 19.6.2025 klo 09:00.',
    ),
  ).toBeVisible();
  await expect(app2.getByText('1', { exact: true })).toBeHidden();

  await expect(
    activehakemukset.getByRole('link', { name: 'Näytä valintaperusteet' }),
  ).toHaveCount(3);

  await expect(
    activehakemukset.getByRole('link', { name: 'Muokkaa hakemusta' }),
  ).toHaveCount(1);

  await expect(
    activehakemukset.getByRole('link', { name: 'Näytä hakemus' }),
  ).toHaveCount(1);

  await expect(
    activehakemukset
      .getByRole('link', { name: 'Näytä valintaperusteet' })
      .first(),
  ).toHaveAttribute('title', 'Näytä valintaperusteet');
  await expect(
    activehakemukset.getByRole('link', { name: 'Muokkaa hakemusta' }),
  ).toHaveAttribute('title', 'Muokkaa hakemusta');
  // Kirjautunut avaa hakemuksen hakemuspalvelussa istunnollaan, ei salaisuudella
  await expect(
    activehakemukset.getByRole('link', { name: 'Muokkaa hakemusta' }),
  ).toHaveAttribute(
    'href',
    /\/hakemus\/auth\/application\/hakemus-oid-\d+\?lang=fi$/,
  );
  await expect(
    activehakemukset.getByRole('link', { name: 'Näytä hakemus' }),
  ).toHaveAttribute('title', 'Näytä hakemus');

  await expect(
    activehakemukset.getByRole('link', {
      name: 'Siirry Kelan asiointipalveluun',
    }),
  ).toHaveCount(0);

  await expect(
    activehakemukset.getByRole('link', { name: 'Hae oleskelulupaa' }),
  ).toHaveCount(0);

  await expect(
    page
      .getByTestId('past-hakemukset')
      .getByText('Sinulla ei ole aiempia hakemuksia.', { exact: true }),
  ).toBeVisible();
});

test('Muokkauslinkki käyttää salaisuutta, kun sessiolinkki ei ole käytössä', async ({
  page,
}) => {
  await mockHakemuksetFetch(page, {
    current: [hakemus1, hakemus2],
    old: [],
    sessioMuokkaus: false,
  });
  await mockAuthenticatedUser(page);
  await mockSession(page);
  await page.goto('');
  const activehakemukset = page.getByTestId('active-hakemukset');
  await expect(
    activehakemukset.getByRole('link', { name: 'Muokkaa hakemusta' }),
  ).toHaveAttribute('href', /\/hakemus\?modify=secret-\d+$/);
});

test('Näyttää käyttäjän hakemukset joiden tulokset ovat osittain valmiit', async ({
  page,
}) => {
  await mockHakemuksetFetch(page, {
    current: [
      {
        ...hakemus1,
        haku: { ...hakemus1.haku, hakuaikaKaynnissa: false },
        hakemuksenTulokset: [hakemuksenTulosVarasijalla],
      },
    ],
    old: [],
  });
  await mockAuthenticatedUser(page);
  await page.goto('');

  const hakemukset = page.getByTestId('active-hakemukset');
  const app = page.getByTestId('application-hakemus-oid-1');
  await expect(
    app.getByText('Hurrikaaniopiston erillishaku 2025'),
  ).toBeVisible();
  await expect(
    app.getByText('Meteorologi, Tornadoinen tutkimislinja'),
  ).toBeVisible();
  await expect(
    app.getByText(
      'Olet täyttänyt hakemuksen. Voit muokata hakemustasi alla olevan painikkeen kautta',
    ),
  ).toBeHidden();
  await expect(
    app.getByText('Hakuaika on päättynyt. Tällä hetkellä'),
  ).toBeVisible();
  await expect(
    app.getByText('Valintojen tulokset julkaistaan hakijoille 20.5.2026.'),
  ).toBeVisible();
  await expect(
    app.getByText('Varasijoilta valitseminen päättyy 22.5.2026'),
  ).toBeVisible();

  await expect(
    hakemukset.getByRole('link', { name: 'Näytä hakemus' }),
  ).toHaveCount(1);

  await expect(
    hakemukset.getByRole('link', { name: 'Muokkaa hakemusta' }),
  ).toHaveCount(0);
});

test('Ei näytä infoa hakuajan päättymisestä jos ei ole keskeneräisiä tuloksia', async ({
  page,
}) => {
  const hyvaksyttyJaPeruuntunutApplication = {
    ...hakemus1,
    haku: { ...hakemus1.haku, hakuaikaKaynnissa: false },
    hakemuksenTulokset: [
      { ...hakemuksenTulosHyvaksytty, hakukohdeOid: 'hakukohde-oid-1' },
      {
        ...hakemuksenTulosPeruuntunut,
        hakukohdeOid: 'hakukohde-oid-2',
        julkaistavissa: false,
      },
    ],
  };
  await mockHakemuksetFetch(page, {
    current: [hyvaksyttyJaPeruuntunutApplication],
    old: [],
  });
  await mockAuthenticatedUser(page);
  await page.goto('');
  const app1 = page.getByTestId('application-hakemus-oid-1');
  await expect(
    app1.getByText('Meteorologi, Hurrikaanien tutkimislinja'),
  ).toBeVisible();
  await expect(
    app1.getByText('Hakuaika on päättynyt. Tällä hetkellä'),
  ).toBeHidden();
});

test('Näyttää jatkuvan haun hakemuksen joka ei ole käsittelyssä', async ({
  page,
}) => {
  await mockHakemuksetFetch(page, { current: [hakemus5JatkuvaHaku], old: [] });
  await mockAuthenticatedUser(page);
  await page.goto('');

  const hakemukset = page.getByTestId('active-hakemukset');

  const app = page.getByTestId('application-hakemus-oid-5');
  await expect(app.getByText('Rötkönperän jatkuva haku')).toBeVisible();
  await expect(
    app.getByText('Lötkönperän koulutuskeskus, Sohva'),
  ).toBeVisible();
  await expect(
    app.getByText(
      'Olet täyttänyt hakemuksen. Voit muokata hakemustasi alla olevan painikkeen kautta',
    ),
  ).toBeVisible();
  await expect(
    app.getByText('Hakemuksesi on otettu käsittelyyn.'),
  ).toBeHidden();
  await expect(
    app.getByText('Valintojen tulokset julkaistaan hakijoille 24.1-25.1.2026.'),
  ).toBeHidden();
  await expect(
    app.getByText('Varasijoilta valitseminen päättyy 27.1.2026'),
  ).toBeHidden();

  await expect(
    hakemukset.getByRole('link', { name: 'Muokkaa hakemusta' }),
  ).toHaveCount(1);

  await expect(
    hakemukset.getByRole('link', { name: 'Näytä hakemus' }),
  ).toHaveCount(0);
});

test('Näyttää jatkuvan haun hakemuksen joka on käsittelyssä', async ({
  page,
}) => {
  await mockHakemuksetFetch(page, {
    current: [{ ...hakemus5JatkuvaHaku, processing: true }],
    old: [],
  });
  await mockAuthenticatedUser(page);
  await page.goto('');

  const hakemukset = page.getByTestId('active-hakemukset');

  const app = page.getByTestId('application-hakemus-oid-5');
  await expect(app.getByText('Rötkönperän jatkuva haku')).toBeVisible();
  await expect(
    app.getByText('Lötkönperän koulutuskeskus, Sohva'),
  ).toBeVisible();
  await expect(
    app.getByText(
      'Olet täyttänyt hakemuksen. Voit muokata hakemustasi alla olevan painikkeen kautta',
    ),
  ).toBeHidden();
  await expect(
    app.getByText('Hakemuksesi on otettu käsittelyyn.'),
  ).toBeVisible();
  await expect(
    app.getByText('Valintojen tulokset julkaistaan hakijoille 24.1-25.1.2026.'),
  ).toBeVisible();
  await expect(
    app.getByText('Varasijoilta valitseminen päättyy 27.1.2026'),
  ).toBeVisible();

  await expect(
    hakemukset.getByRole('link', { name: 'Näytä hakemus' }),
  ).toHaveCount(1);

  await expect(
    hakemukset.getByRole('link', { name: 'Muokkaa hakemusta' }),
  ).toHaveCount(0);
});

test('Näyttää jatkuvan haun hakemuksen jonka tulokset ovat valmiit', async ({
  page,
}) => {
  const tulosHyvaksytty = {
    ...hakemuksenTulosHyvaksytty,
    hakukohdeOid: hakemus5JatkuvaHaku?.hakukohteet[0]?.oid,
    hakukohdeNimi: hakemus5JatkuvaHaku?.hakukohteet[1]?.nimi.fi,
  };
  await mockHakemuksetFetch(page, {
    current: [
      {
        ...hakemus5JatkuvaHaku,
        processing: true,
        hakemuksenTulokset: [tulosHyvaksytty],
      },
    ],
    old: [],
  });
  await mockAuthenticatedUser(page);
  await page.goto('');

  const hakemukset = page.getByTestId('active-hakemukset');

  const app = page.getByTestId('application-hakemus-oid-5');
  await expect(app.getByText('Rötkönperän jatkuva haku')).toBeVisible();
  await expect(app.getByText('Lötkönperän koulutuskeskus, Sohva')).toHaveCount(
    2,
  );
  await expect(
    app.getByText(
      'Olet täyttänyt hakemuksen. Voit muokata hakemustasi alla olevan painikkeen kautta',
    ),
  ).toBeHidden();
  await expect(
    app.getByText('Hakemuksesi on otettu käsittelyyn.'),
  ).toBeHidden();
  await expect(
    app.getByText('Valintojen tulokset julkaistaan hakijoille 24.1-25.1.2026.'),
  ).toBeHidden();
  await expect(
    app.getByText('Varasijoilta valitseminen päättyy 27.1.2026'),
  ).toBeHidden();
  const vastaanotot = page.getByTestId('vastaanotot-hakemus-oid-5');
  await expect(
    vastaanotot.getByText('Ota opiskelupaikka vastaan'),
  ).toBeVisible();

  await expect(
    hakemukset.getByRole('link', { name: 'Näytä hakemus' }),
  ).toHaveCount(1);

  await expect(
    hakemukset.getByRole('link', { name: 'Muokkaa hakemusta' }),
  ).toHaveCount(0);
});

test('Näyttää kelalinkin kun sellainen löytyy', async ({ page }) => {
  await mockHakemuksetFetch(page, {
    current: [
      hakemus1,
      {
        ...hakemus2,
        hakemuksenTulokset: [
          { ...hakemuksenTulosVastaanotettu, kelaURL: 'kela.fi' },
        ],
      },
    ],
    old: [],
  });
  await mockAuthenticatedUser(page);
  await page.goto('');

  const hakemukset = page.getByTestId('active-hakemukset');

  await expect(
    hakemukset.getByRole('link', { name: 'Siirry Kelan asiointipalveluun' }),
  ).toHaveCount(1);
  await expect(
    hakemukset.getByRole('link', { name: 'Siirry Kelan asiointipalveluun' }),
  ).toHaveAttribute('title', 'Tämä linkki vie Kelan asiointipalveluun');
});

test('Näyttää migrilinkin kun sellainen löytyy', async ({ page }) => {
  await mockHakemuksetFetch(page, {
    current: [
      hakemus1,
      {
        ...hakemus2,
        hakemuksenTulokset: [
          {
            ...hakemuksenTulosVastaanotettu,
            showMigriURL: true,
            migriURL: 'migri.fi',
          },
        ],
      },
    ],
    old: [],
  });
  await mockAuthenticatedUser(page);
  await page.goto('');

  const hakemukset = page.getByTestId('active-hakemukset');
  await expect(
    hakemukset.getByText('Voit nyt hakea oleskelulupaa'),
  ).toBeVisible();
  await expect(
    hakemukset.getByRole('link', { name: 'opas opiskelijoille' }),
  ).toBeVisible();
  await expect(
    hakemukset.getByRole('link', { name: 'opas opiskelijoille' }),
  ).toHaveAttribute('href', 'https://migri.fi/opiskelijan-opas');
  await expect(
    hakemukset.getByRole('link', { name: 'opas opiskelijoille' }),
  ).toHaveAttribute('title', 'Tämä linkki vie Maahanmuuttoviraston palveluun');

  await expect(
    hakemukset.getByRole('link', { name: 'Hae oleskelulupaa' }),
  ).toHaveCount(1);
  await expect(
    hakemukset.getByRole('link', { name: 'Hae oleskelulupaa' }),
  ).toHaveAttribute('title', 'Tämä linkki vie Maahanmuuttoviraston palveluun');
});

test('Näyttää tutustu opiskelupaikkaan linkin', async ({ page }) => {
  await mockHakemuksetFetch(page, {
    current: [
      { ...hakemus1, hakemuksenTulokset: [hakemuksenTulosVastaanotettu] },
      hakemus2,
    ],
    old: [],
  });
  await mockAuthenticatedUser(page);
  await page.goto('');

  const hakemukset = page.getByTestId('active-hakemukset');

  await expect(
    hakemukset.getByRole('link', {
      name: 'Tietoa opiskelupaikasta uudelle opiskelijalle',
    }),
  ).toHaveAttribute('href', 'linkkioppilaitokseen.fi');
  await expect(
    hakemukset.getByRole('link', {
      name: 'Tietoa opiskelupaikasta uudelle opiskelijalle',
    }),
  ).toHaveAttribute(
    'title',
    'Tämä linkki vie oppilaitoksen uuden opiskelijan ohjeisiin',
  );
});

test('Näyttää ei hakemuksia tekstin kun käyttäjällä ei ole hakemuksia', async ({
  page,
}) => {
  await mockHakemuksetFetch(page, { current: [], old: [] });
  await mockAuthenticatedUser(page);
  await page.goto('');
  await expect(
    page.getByText('Sinulla ei ole ajankohtaisia opiskelupaikan hakemuksia.'),
  ).toBeVisible();
  await expect(
    page.getByText('Sinulla ei ole aiempia hakemuksia'),
  ).toBeVisible();
});

test('Näyttää hauttoman hakemuksen', async ({ page }) => {
  const oldApplication = {
    oid: 'hakemus-oid-07',
    secret: 'secret-07',
    haku: null,
    formName: {
      fi: 'Hajuton hakemus',
    },
    submitted: '2024-06-18T19:00:00',
    hakukohteet: [],
    ohjausparametrit: null,
  };
  await mockHakemuksetFetch(page, { current: [], old: [oldApplication] });
  await mockAuthenticatedUser(page);
  await page.goto('');

  const hakemukset = page.getByTestId('past-hakemukset');

  const app = page.getByTestId('application-hakemus-oid-07');
  await expect(app.getByText('Hajuton hakemus')).toBeVisible();
  await expect(app.getByText('Hakutoiveesi')).toBeHidden();

  await expect(
    hakemukset.getByRole('link', { name: 'Näytä hakemus' }),
  ).toHaveCount(1);
});

test('Näyttää virheilmoituksen hakemukselle jonka rikastaminen epäonnistui', async ({
  page,
}) => {
  await mockHakemuksetFetch(page, {
    current: [{ ...hakemus1, enrichmentFailed: true }],
    old: [],
  });
  await mockAuthenticatedUser(page);
  await page.goto('');

  const app = page.getByTestId('application-hakemus-oid-1');
  await expect(app.getByTestId('error-box')).toBeVisible();
  await expect(
    app.getByText('Tietojen hakemisessa on ongelmia', { exact: true }),
  ).toBeVisible();
  await expect(
    app.getByText(
      'Hakemuksen hakemus-oid-1 tietojen hakemisessa on ongelmia. Hakemus on jätetty 18.10.2025.',
    ),
  ).toBeVisible();

  await expect(
    page.getByTestId('active-hakemukset').getByTestId('error-box'),
  ).toBeHidden();
});

test('Näyttää virheilmoituksen aktiiviselle hakemukselle jonka tulosten hakeminen epäonnistui', async ({
  page,
}) => {
  await mockHakemuksetFetch(page, {
    current: [{ ...hakemus1, vtsFailed: true }],
    old: [],
  });
  await mockAuthenticatedUser(page);
  await page.goto('');

  const app = page.getByTestId('application-hakemus-oid-1');
  const activehakemukset = page.getByTestId('active-hakemukset');
  await expect(activehakemukset.getByTestId('error-box')).toBeVisible();
  await expect(
    activehakemukset.getByText('Valintatulosten hakemisessa on ongelmia', {
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    activehakemukset.getByText(
      'Valitettavasti tietojen haku ei nyt onnistunut.',
    ),
  ).toBeVisible();
  await expect(
    app.getByText('Hakuaika päättyy 19.10.2025 klo 13:00.'),
  ).toBeVisible();
  await expect(
    activehakemukset.getByRole('link', { name: 'Näytä hakemus' }),
  ).toHaveCount(1);
  await expect(
    app.getByText('Hurrikaaniopiston erillishaku 2025'),
  ).toBeVisible();
  await expect(
    app.getByText('Meteorologi, Tornadoinen tutkimislinja'),
  ).toBeVisible();
  await expect(
    app.getByText('Hurrikaaniopisto, Hiekkalinnan kampus'),
  ).toBeVisible();
  await expect(
    app.getByText('Meteorologi, Hurrikaanien tutkimislinja'),
  ).toBeVisible();
  await expect(
    app.getByText('Hurrikaaniopisto, Myrskynsilmän kampus'),
  ).toBeVisible();
});

test('Hakemusten saavutettavuus', async ({ page }) => {
  await mockHakemuksetFetch(page);
  await mockAuthenticatedUser(page);
  await page.goto('');
  await expect(
    page.getByText('Hurrikaaniopiston erillishaku 2025'),
  ).toBeVisible();
  await expectPageAccessibilityOk(page);
});

test('Näyttää varoituksen, kun hakemusmaksu on maksamatta', async ({
  page,
}) => {
  await mockHakemuksetFetch(page, {
    current: [
      {
        ...hakemus1,
        paymentState: 'awaiting',
        paymentSum: '142',
        paymentDueDate: '2025-10-22T23:59+03:00',
        paymentLink: 'http://maksut.test/secret-6',
      },
    ],
    old: [],
  });
  await mockAuthenticatedUser(page);
  await page.goto('');

  const warning = page.getByTestId('warning-box');

  await expect(
    warning.getByText(
      'Jos et maksa hakemusmaksua määräaikaan mennessä, hakemustasi ei käsitellä, etkä voi tulla hyväksytyksi koulutukseen.',
    ),
  ).toBeVisible();
  await expect(warning.getByText('Määrä: 142€')).toBeVisible();
  await expect(warning.getByText('Eräpäivä: 22.10.2025')).toBeVisible();
  await expect(
    warning.getByText(
      'Maksu voimassa keväällä 2027 (1.1.2027 – 31.7.2027) alkavissa koulutuksissa',
    ),
  ).toBeVisible();
  await expect(warning.getByRole('link')).toHaveAttribute(
    'href',
    'http://maksut.test/secret-6',
  );
  await expect(warning.getByRole('link')).toHaveText('Siirry maksamaan');
  await expectPageAccessibilityOk(page);
});

test('Näyttää virheen, kun hakemusmaksu on erääntynyt', async ({ page }) => {
  await mockHakemuksetFetch(page, {
    current: [
      {
        ...hakemus1,
        paymentState: 'overdue',
        paymentSum: '112',
        paymentDueDate: '2025-09-17T23:59+03:00',
        paymentLink: 'http://maksut.test/secret-6',
      },
    ],
    old: [],
  });
  await mockAuthenticatedUser(page);
  await page.goto('');

  const error = page.getByTestId('error-box');

  await expect(
    error.getByText(
      'Hakemusmaksun määräaika on erääntynyt, etkä voi enää maksaa hakemusmaksua.',
    ),
  ).toBeVisible();
  await expect(error.getByText('Määrä: 112€')).toBeVisible();
  await expect(error.getByText('Eräpäivä: 17.9.2025')).toBeVisible();
  await expectPageAccessibilityOk(page);
});

test('Näyttää maksun tiedot, kun hakemusmaksu on maksettu', async ({
  page,
}) => {
  await mockHakemuksetFetch(page, {
    current: [
      {
        ...hakemus1,
        paymentState: 'paid',
        paymentSum: '112',
        paymentDueDate: '2025-09-17T23:59+03:00',
        paymentLink: 'http://maksut.test/secret-6',
        haku: { ...hakemus1.haku, alkamiskausi: 'kausi_s' },
      },
    ],
    old: [],
  });
  await mockAuthenticatedUser(page);
  const maksupaivaKutsut = await mockHakemusmaksunMaksupaiva(page, {
    maksupaiva: '2026-08-20',
  });
  await page.goto('');

  const tiedotButton = page.getByRole('button', {
    name: 'Hakemusmaksun tiedot',
  });
  const hakemusmaksuTitle = page.getByRole('heading', { name: 'Hakemusmaksu' });

  await expect(tiedotButton).toBeVisible();
  expect(maksupaivaKutsut).toEqual([]);

  await tiedotButton.click();
  await expect(
    page.getByText(
      'Olet maksanut hakemusmaksun. Olet saanut vahvistuksen maksun onnistumisesta sähköpostiisi. Olet saanut myös kuitin maksustasi erillisellä sähköpostilla.',
    ),
  ).toBeVisible();
  await expect(page.getByText('Maksettu')).toBeVisible();
  await expect(page.getByText('Maksupäivä')).toBeVisible();
  await expect(page.getByText('20.8.2026')).toBeVisible();
  expect(maksupaivaKutsut).toEqual([hakemus1.oid]);
  await expect(page.getByText('112€')).toBeVisible();
  await expect(
    page.getByText(
      'syksyllä 2027 (1.8.2027 – 31.12.2027) alkavissa koulutuksissa',
    ),
  ).toBeVisible();

  await expect(hakemusmaksuTitle).toBeVisible();
  const suljeIcon = page.getByLabel('Sulje');
  await suljeIcon.click();
  await expect(hakemusmaksuTitle).toBeHidden();

  await tiedotButton.click();
  await expect(hakemusmaksuTitle).toBeVisible();
  const suljeButton = page.getByText('Sulje');
  await suljeButton.click();
  await expect(hakemusmaksuTitle).toBeHidden();

  await expectPageAccessibilityOk(page);
});

test('Näyttää maksupäivän, kun hakemusmaksu on maksettu toisessa haussa', async ({
  page,
}) => {
  await mockHakemuksetFetch(page, {
    current: [{ ...hakemus1, paymentState: 'okByProxy' }],
    old: [],
  });
  await mockAuthenticatedUser(page);
  await mockHakemusmaksunMaksupaiva(page, {
    maksupaiva: '2026-08-03',
  });
  await page.goto('');

  await page.getByRole('button', { name: 'Hakemusmaksun tiedot' }).click();
  await expect(page.getByText('Maksettu toisessa haussa')).toBeVisible();
  await expect(page.getByText('Maksupäivä')).toBeVisible();
  await expect(page.getByText('3.8.2026')).toBeVisible();
});

const sijainti = async (locator: Locator) => {
  const box = await locator.boundingBox();
  if (!box) throw new Error('Elementin sijaintia ei saatu');
  return box;
};

test('Hakemusmaksun tiedot mahtuvat dialogiin kapeassa näkymässä', async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 760 });
  await mockHakemuksetFetch(page, {
    current: [{ ...hakemus1, paymentState: 'okByProxy' }],
    old: [],
  });
  await mockAuthenticatedUser(page);
  await mockHakemusmaksunMaksupaiva(page, {
    maksupaiva: '2026-08-03',
  });
  await page.goto('');

  await page.getByRole('button', { name: 'Hakemusmaksun tiedot' }).click();
  const dialoginSisalto = page.locator('#modal-modal-description');
  await expect(page.getByText('3.8.2026')).toBeVisible();
  const sisaltoBox = await sijainti(dialoginSisalto);
  for (const teksti of ['Tila', 'Maksettu toisessa haussa', 'Maksupäivä']) {
    const box = await sijainti(
      dialoginSisalto.getByText(teksti, { exact: true }),
    );
    expect(box.x).toBeGreaterThanOrEqual(sisaltoBox.x);
    expect(box.x + box.width).toBeLessThanOrEqual(
      sisaltoBox.x + sisaltoBox.width,
    );
  }
});

test('Hakemusmaksun tietojen Sulje-napin kohdistusreunus näkyy kokonaan', async ({
  page,
}) => {
  await mockHakemuksetFetch(page, {
    current: [{ ...hakemus1, paymentState: 'paid', paymentSum: '100' }],
    old: [],
  });
  await mockAuthenticatedUser(page);
  await mockHakemusmaksunMaksupaiva(page, { maksupaiva: '2026-08-20' });
  await page.goto('');

  await page.getByRole('button', { name: 'Hakemusmaksun tiedot' }).click();
  await expect(page.getByText('20.8.2026')).toBeVisible();
  const suljeButton = page
    .locator('#modal-modal-description')
    .getByRole('button', { name: 'Sulje' });
  // Kohdistusreunus näkyy vain näppäimistöllä kohdistettaessa: ensin sulkemisikoni, sitten Sulje-nappi
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await expect(suljeButton).toBeFocused();

  const reunuksenTila = await suljeButton.evaluate((nappi) => {
    const tyyli = getComputedStyle(nappi);
    const reunus =
      parseFloat(tyyli.outlineWidth) + parseFloat(tyyli.outlineOffset);
    const sisalto = document.getElementById('modal-modal-description');
    const sisaltoAlareuna = sisalto?.getBoundingClientRect().bottom ?? 0;
    return {
      reunus,
      tila: sisaltoAlareuna - (nappi.getBoundingClientRect().bottom + reunus),
    };
  });
  expect(reunuksenTila.reunus).toBeGreaterThan(0);
  expect(reunuksenTila.tila).toBeGreaterThanOrEqual(0);
});

test('Näyttää maksun tiedot ilman maksupäivää, kun maksupäivän haku epäonnistuu', async ({
  page,
}) => {
  await mockHakemuksetFetch(page, {
    current: [{ ...hakemus1, paymentState: 'paid', paymentSum: '100' }],
    old: [],
  });
  await mockAuthenticatedUser(page);
  const maksupaivaKutsut = await mockHakemusmaksunMaksupaiva(page, {
    status: 500,
  });
  await page.goto('');

  await page.getByRole('button', { name: 'Hakemusmaksun tiedot' }).click();
  await expect(page.getByText('Maksettu')).toBeVisible();
  await expect(page.getByText('100€')).toBeVisible();
  await expect.poll(() => maksupaivaKutsut.length).toBeGreaterThan(0);
  await expect(page.getByText('Maksupäivä')).toBeHidden();
});
