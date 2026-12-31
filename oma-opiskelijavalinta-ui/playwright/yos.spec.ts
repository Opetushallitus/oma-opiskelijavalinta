import { expect, test, type Page } from '@playwright/test';
import { clone } from 'remeda';
import {
  mockHakemuksetFetch,
  mockAuthenticatedUser,
} from './lib/playwrightUtils';
import {
  hakemuksenTulosVastaanotettu,
  hakemuksenTulosHyvaksytty,
  hakemus2,
  hakukohde3,
  mockSession,
  hakemuksenTuloksiaYlempiVarallaAlempiHyvaksytty,
  hakemus1,
  hakukohde1Yps,
  hakemuksenTuloksiaYlempiVarallaAlempiEhdollisestiVastaanotettavissa,
  hakemuksenTuloksiaYlempiVarallaAlempiVastaanotettuEhdollinen,
} from './mocks';
import type { HakemusResponse } from '@/lib/hakemus-service';
import { addDays, format } from 'date-fns';
import { KOUTA_DATE_FORMAT, toFinnishDate } from '@/lib/time-utils';
import {
  type HakutoiveenTulosDto,
  type PaatettavaOpiskeluOikeus,
  VastaanottoTila,
} from '@/lib/valinta-tulos-types';

/*eslint-disable @typescript-eslint/no-non-null-assertion */

const PAATETTAVAT_OPISKELUOIKEUDET: Array<PaatettavaOpiskeluOikeus> = [
  {
    tunniste: 'tunniste-1',
    organisaatioOid: '',
    organisaatioNimi: { fi: 'Valkoiset Lakanat Oy', sv: '', en: '' },
    supaNimi: { fi: 'Lakana Lisensiaatti', sv: '', en: '' },
    virtaNimi: { fi: 'Lakana', sv: '', en: '' },
  },
  {
    tunniste: 'tunniste-2',
    organisaatioOid: '',
    organisaatioNimi: { fi: 'Poral', sv: '', en: '' },
    supaNimi: { fi: 'Hampaiden Poraaja', sv: '', en: '' },
    virtaNimi: { fi: 'Poraaja', sv: '', en: '' },
  },
] as const;

const PAATETTAVAT_OPISKELUOIKEUDET_VARASIJALLA: Array<PaatettavaOpiskeluOikeus> =
  [
    {
      tunniste: 'tunniste-3',
      organisaatioOid: '',
      organisaatioNimi: {
        fi: 'Hervannan Purkanpurijoiden AMK',
        sv: '',
        en: '',
      },
      supaNimi: { fi: 'Hammashygienisti', sv: '', en: '' },
      virtaNimi: { fi: '', sv: '', en: '' },
    },
    PAATETTAVAT_OPISKELUOIKEUDET[0]!,
    {
      tunniste: 'tunniste-4',
      organisaatioOid: '',
      organisaatioNimi: { fi: 'Rotamon rotevat rotat', sv: '', en: '' },
      supaNimi: { fi: 'Eläinlääketieteen lisensiaatti', sv: '', en: '' },
      virtaNimi: { fi: '', sv: '', en: '' },
    },
  ];

test('Näyttää päättyvät opiskeluoikeudet kk-haun vastaanotossa', async ({
  page,
}) => {
  const dateInFuture = format(
    addDays(toFinnishDate(new Date()), 1),
    KOUTA_DATE_FORMAT,
  );
  const hyvaksyttyPrioKkApplication = {
    ...hakemus2,
    hakukohteet: [{ ...hakukohde3, koulutuksenAlkamisPvm: dateInFuture }],
    hakemuksenTulokset: [
      {
        ...hakemuksenTulosHyvaksytty,
        paatettavatOpiskeluOikeudet: PAATETTAVAT_OPISKELUOIKEUDET,
      },
    ],
  };
  await setup(page, hyvaksyttyPrioKkApplication);
  const vastaanotot = page.getByTestId('vastaanotot-hakemus-oid-2');
  await expect(
    vastaanotot.getByRole('heading', { name: 'Aiemmat opiskeluoikeutesi pää' }),
  ).toBeVisible();
  await expect(vastaanotot.getByText('Valkoiset Lakanat Oy')).toBeVisible();
  await expect(vastaanotot.getByText('Lakana Lisensiaatti')).toBeVisible();
  await expect(vastaanotot.getByText('Poral')).toBeVisible();
  await expect(vastaanotot.getByText('Hampaiden Poraaja')).toBeVisible();
  await expect(
    vastaanotot.getByText('Opiskeluoikeutesi päätetään'),
  ).toBeVisible();
  await expect(
    vastaanotot.getByText(
      'Jos tulet hyväksytyksi ylempään hakutoiveeseen varasijalta',
    ),
  ).toBeHidden();
  await expect(
    vastaanotot.getByRole('link', { name: 'Lisätietoja yhden' }),
  ).toBeVisible();

  await vastaanotot
    .getByRole('radio', { name: 'Otan tämän opiskelupaikan' })
    .click();
  await vastaanotot.getByRole('button', { name: 'Lähetä vastaus' }).click();
  await expect(
    page.getByText('Vahvista opiskelupaikan vastaanotto'),
  ).toBeVisible();
  const vastaanottoModal = page.getByLabel(
    'Vahvista opiskelupaikan vastaanotto',
  );
  await expect(
    vastaanottoModal.getByRole('heading', {
      name: 'Aiemmat opiskeluoikeutesi pää',
    }),
  ).toBeVisible();
  await expect(
    vastaanottoModal.getByText('Valkoiset Lakanat Oy'),
  ).toBeVisible();
  await expect(vastaanottoModal.getByText('Lakana Lisensiaatti')).toBeVisible();
  await expect(vastaanottoModal.getByText('Poral')).toBeVisible();
  await expect(vastaanottoModal.getByText('Hampaiden Poraaja')).toBeVisible();
  await expect(
    vastaanottoModal.getByText('Opiskeluoikeutesi päätetään'),
  ).toBeVisible();
});

test('Ei näytä päättyviä opiskeluoikeuksia modaalissa kun opiskelupaikkaa ei oteta vastaan', async ({
  page,
}) => {
  await setup(page, {
    ...hakemus2,
    hakemuksenTulokset: [
      {
        ...hakemuksenTulosHyvaksytty,
        paatettavatOpiskeluOikeudet: PAATETTAVAT_OPISKELUOIKEUDET,
      },
    ],
  });
  const vastaanotot = page.getByTestId('vastaanotot-hakemus-oid-2');
  await expect(
    vastaanotot.getByRole('heading', { name: 'Aiemmat opiskeluoikeutesi pää' }),
  ).toBeVisible();

  await vastaanotot
    .getByRole('radio', { name: 'En ota tätä opiskelupaikkaa' })
    .click();
  await vastaanotot.getByRole('button', { name: 'Lähetä vastaus' }).click();

  const peruModal = page.getByRole('dialog');
  await expect(
    peruModal.getByRole('button', { name: 'En ota opiskelupaikkaa vastaan' }),
  ).toBeVisible();
  await expect(
    peruModal.getByText('Aiemmat opiskeluoikeutesi pää'),
  ).toBeHidden();
  await expect(peruModal.getByText('Valkoiset Lakanat Oy')).toBeHidden();
  await expect(peruModal.getByText('Opiskeluoikeutesi päätetään')).toBeHidden();
});

test('Ei näytä päättyviä opiskeluoikeuksia hakemuksella kun opiskelupaikkaa ei otettu vastaan', async ({
  page,
}) => {
  await setup(page, {
    ...hakemus2,
    hakemuksenTulokset: [
      {
        ...hakemuksenTulosHyvaksytty,
        paatettavatOpiskeluOikeudet: PAATETTAVAT_OPISKELUOIKEUDET,
      },
    ],
  });
  const hakemus = page.getByTestId('application-hakemus-oid-2');
  await expect(hakemus.getByText('Valkoiset Lakanat Oy')).toBeVisible();

  await page.route(
    '**/api/vastaanotto/hakemus/hakemus-oid-2/**',
    async (route) => {
      await route.fulfill({ status: 200 });
    },
  );
  // Oikeudet ovat vastauksessa mukana, jotta testi varmistaa ettei niitä näytetä perutulle paikalle
  await page.route(
    '**/api/valintatulos/hakemus/hakemus-oid-2/**',
    async (route) => {
      await route.fulfill({
        status: 200,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify([
          {
            ...hakemuksenTulosHyvaksytty,
            vastaanotettavuustila: 'EI_VASTAANOTETTAVISSA',
            vastaanottotila: VastaanottoTila.PERUNUT,
            paatettavatOpiskeluOikeudet: PAATETTAVAT_OPISKELUOIKEUDET,
            naytetytPaatettavatOpiskeluoikeudet: PAATETTAVAT_OPISKELUOIKEUDET,
          },
        ]),
      });
    },
  );

  await hakemus
    .getByRole('radio', { name: 'En ota tätä opiskelupaikkaa' })
    .click();
  await hakemus.getByRole('button', { name: 'Lähetä vastaus' }).click();
  await page
    .getByRole('button', { name: 'En ota opiskelupaikkaa vastaan' })
    .click();

  await expect(
    page
      .getByTestId('vastaanotot-hakemus-oid-2')
      .getByText('Opiskelupaikkaa ei vastaanotettu', { exact: true }),
  ).toBeVisible();
  await expect(
    hakemus.getByRole('button', { name: 'Lähetä vastaus' }),
  ).toBeHidden();
  await expect(hakemus.getByText('Aiemmat opiskeluoikeutesi pää')).toBeHidden();
  await expect(hakemus.getByText('Valkoiset Lakanat Oy')).toBeHidden();
  await expect(hakemus.getByText('Opiskeluoikeutesi päätetään')).toBeHidden();
});

test('Näyttää päättyvät opiskeluoikeudet kun jonotetaan ylempää, eikä näytä lisäinfotekstiä kun ylemmällä ei ole päätettäviä opiskeluoikeuksia', async ({
  page,
}) => {
  const tulokset: Array<HakutoiveenTulosDto> = [
    hakemuksenTuloksiaYlempiVarallaAlempiHyvaksytty[0]!,
    {
      ...hakemuksenTuloksiaYlempiVarallaAlempiHyvaksytty[1]!,
      paatettavatOpiskeluOikeudet: PAATETTAVAT_OPISKELUOIKEUDET,
    },
  ];
  await setup(page, { ...hakemus1, hakemuksenTulokset: tulokset });
  const vastaanotot = page.getByTestId('vastaanotot-hakemus-oid-1');

  await expect(
    vastaanotot.getByRole('heading', { name: 'Aiemmat opiskeluoikeutesi pää' }),
  ).toBeVisible();
  await expect(vastaanotot.getByText('Valkoiset Lakanat Oy')).toBeVisible();
  await expect(vastaanotot.getByText('Lakana Lisensiaatti')).toBeVisible();
  await expect(vastaanotot.getByText('Lakana', { exact: true })).toBeVisible();
  await expect(vastaanotot.getByText('Poral')).toBeVisible();
  await expect(vastaanotot.getByText('Hampaiden Poraaja')).toBeVisible();
  await expect(vastaanotot.getByText('Poraaja', { exact: true })).toBeVisible();
  await expect(
    vastaanotot.getByText('Opiskeluoikeutesi päätetään ennen uuden'),
  ).toBeVisible();
  await expect(
    vastaanotot.getByText(
      'Jos tulet hyväksytyksi ylempään hakutoiveeseen varasijalta',
    ),
  ).toBeHidden();

  await vastaanotot.getByText('Luovun jonotuksesta ja muutan').click();
  await vastaanotot.getByRole('button', { name: 'Lähetä vastaus' }).click();
  await expect(
    page.getByText('Vahvista jonotuksesta luopuminen'),
  ).toBeVisible();
  const luopumisModal = page.getByLabel('Vahvista jonotuksesta luopuminen');
  await expect(
    luopumisModal.getByRole('heading', {
      name: 'Aiemmat opiskeluoikeutesi pää',
    }),
  ).toBeVisible();
  await expect(luopumisModal.getByText('Valkoiset Lakanat Oy')).toBeVisible();
  await expect(luopumisModal.getByText('Lakana Lisensiaatti')).toBeVisible();
  await expect(
    luopumisModal.getByText('Lakana', { exact: true }),
  ).toBeVisible();
  await expect(luopumisModal.getByText('Poral')).toBeVisible();
  await expect(luopumisModal.getByText('Hampaiden Poraaja')).toBeVisible();
  await expect(
    luopumisModal.getByText('Poraaja', { exact: true }),
  ).toBeVisible();
  await expect(
    luopumisModal.getByText('Opiskeluoikeutesi päätetään ennen uuden'),
  ).toBeVisible();
  await expect(
    luopumisModal.getByText(
      'Jos tulet hyväksytyksi ylempään hakutoiveeseen varasijalta',
    ),
  ).toBeHidden();
});

test('Ei näytä ylemmän varasijan lisätietoa jonotuksesta luopumisen vahvistuksessa', async ({
  page,
}) => {
  const tulokset = hakemuksenTuloksiaYlempiVarallaAlempiHyvaksytty.map(
    (tulos, index) => ({
      ...tulos,
      paatettavatOpiskeluOikeudet:
        index === 0
          ? PAATETTAVAT_OPISKELUOIKEUDET_VARASIJALLA
          : PAATETTAVAT_OPISKELUOIKEUDET,
    }),
  );
  await setup(page, { ...hakemus1, hakemuksenTulokset: tulokset });
  const vastaanotot = page.getByTestId('vastaanotot-hakemus-oid-1');
  const lisatieto =
    'Jos tulet hyväksytyksi ylempään hakutoiveeseen varasijalta';
  await expect(vastaanotot.getByText(lisatieto)).toBeVisible();

  await vastaanotot.getByText('Luovun jonotuksesta ja muutan').click();
  await vastaanotot.getByRole('button', { name: 'Lähetä vastaus' }).click();

  const luopumisModal = page.getByRole('dialog', {
    name: 'Vahvista jonotuksesta luopuminen',
  });
  await expect(luopumisModal).toBeVisible();
  await expect(
    luopumisModal.getByRole('heading', {
      name: 'Aiemmat opiskeluoikeutesi pää',
    }),
  ).toBeVisible();
  await expect(
    luopumisModal.getByText('Opiskeluoikeutesi päätetään ennen uuden'),
  ).toBeVisible();
  await expect(luopumisModal.getByText(lisatieto)).toBeHidden();
});

for (const [ylemmallaOikeuksia, alemmallaOikeuksia] of [
  [true, false],
  [false, true],
  [true, true],
  [false, false],
] as const) {
  test(`Ehdollisesti vastaanotetun paikan päättymistiedot: ylemmällä oikeuksia=${ylemmallaOikeuksia}, alemmalla oikeuksia=${alemmallaOikeuksia}`, async ({
    page,
  }) => {
    const tulokset = hakemuksenTuloksiaYlempiVarallaAlempiHyvaksytty.map(
      (tulos, index) => ({
        ...tulos,
        paatettavatOpiskeluOikeudet: (
          index === 0 ? ylemmallaOikeuksia : alemmallaOikeuksia
        )
          ? PAATETTAVAT_OPISKELUOIKEUDET
          : [],
      }),
    );
    await setup(page, { ...hakemus1, hakemuksenTulokset: tulokset });
    const vastaanotot = page.getByTestId('vastaanotot-hakemus-oid-1');
    await expect(vastaanotot).toBeVisible();
    await expect(
      vastaanotot.getByText('Opiskeluoikeutesi päätetään ennen uuden'),
    ).toBeVisible({ visible: alemmallaOikeuksia || ylemmallaOikeuksia });
    await expect(
      vastaanotot.getByText(
        'Jos tulet hyväksytyksi ylempään hakutoiveeseen varasijalta',
      ),
    ).toBeVisible({ visible: ylemmallaOikeuksia });
  });
}

for (const jonottaaYlempaa of [true, false]) {
  for (const [ylemmallaOikeuksia, alemmallaOikeuksia] of [
    [true, false],
    [false, true],
    [true, true],
    [false, false],
  ] as const) {
    test(`Vastaanoton vahvistuksen lisätieto: jonottaa=${jonottaaYlempaa}, ylemmällä oikeuksia=${ylemmallaOikeuksia}, alemmalla oikeuksia=${alemmallaOikeuksia}`, async ({
      page,
    }) => {
      const tulokset =
        hakemuksenTuloksiaYlempiVarallaAlempiEhdollisestiVastaanotettavissa.map(
          (tulos, index) => ({
            ...tulos,
            paatettavatOpiskeluOikeudet: (
              index === 0 ? ylemmallaOikeuksia : alemmallaOikeuksia
            )
              ? PAATETTAVAT_OPISKELUOIKEUDET
              : [],
          }),
        );
      await setup(page, { ...hakemus1, hakemuksenTulokset: tulokset });
      const vastaanotot = page.getByTestId('vastaanotot-hakemus-oid-1');
      await vastaanotot
        .getByRole('radio', {
          name: jonottaaYlempaa
            ? 'Otan tämän opiskelupaikan vastaan. Jään myös jonottamaan'
            : 'Otan tämän opiskelupaikan vastaan sitovasti. En jää jonottamaan',
        })
        .click();
      await vastaanotot.getByRole('button', { name: 'Lähetä vastaus' }).click();

      const modal = page.getByLabel('Vahvista opiskelupaikan vastaanotto');
      await expect(modal).toBeVisible();
      await expect(
        modal.getByText('Opiskeluoikeutesi päätetään ennen uuden'),
      ).toBeVisible({
        visible: alemmallaOikeuksia || (jonottaaYlempaa && ylemmallaOikeuksia),
      });
      await expect(
        modal.getByText(
          'Jos tulet hyväksytyksi ylempään hakutoiveeseen varasijalta',
        ),
      ).toBeVisible({ visible: jonottaaYlempaa && ylemmallaOikeuksia });
    });
  }
}

test('Näyttää päättyvät opiskeluoikeudet vastaanotetussa hakemuksessa', async ({
  page,
}) => {
  const dateInFuture = format(
    addDays(toFinnishDate(new Date()), 1),
    KOUTA_DATE_FORMAT,
  );
  const hyvaksyttyPrioKkApplication = {
    ...hakemus2,
    hakukohteet: [{ ...hakukohde1Yps, koulutuksenAlkamisPvm: dateInFuture }],
    hakemuksenTulokset: [
      {
        ...hakemuksenTulosVastaanotettu,
        naytetytPaatettavatOpiskeluoikeudet: PAATETTAVAT_OPISKELUOIKEUDET,
      },
    ],
  };
  await setup(page, hyvaksyttyPrioKkApplication);
  const hakemus = page.getByTestId('application-hakemus-oid-2');
  await expect(
    hakemus.getByRole('heading', { name: 'Aiemmat opiskeluoikeutesi pää' }),
  ).toBeVisible();
  await expect(hakemus.getByText('Valkoiset Lakanat Oy')).toBeVisible();
  await expect(hakemus.getByText('Lakana Lisensiaatti')).toBeVisible();
  await expect(hakemus.getByText('Poral')).toBeVisible();
  await expect(hakemus.getByText('Hampaiden Poraaja')).toBeVisible();
  await expect(hakemus.getByText('Opiskeluoikeutesi päätetään')).toBeVisible();
  await expect(
    hakemus.getByRole('link', { name: 'Lisätietoja yhden' }),
  ).toBeVisible();

  await expect(
    hakemus.getByRole('radio', { name: 'Otan tämän opiskelupaikan' }),
  ).toBeHidden();
  await expect(
    hakemus.getByRole('button', { name: 'Lähetä vastaus' }),
  ).toBeHidden();
});

test('Lähettää ehdollisen vastaanoton päätettävillä opintooikeuksilla onnistuneesti', async ({
  page,
}) => {
  const tulokset = clone(
    hakemuksenTuloksiaYlempiVarallaAlempiEhdollisestiVastaanotettavissa,
  );
  tulokset[1]!.paatettavatOpiskeluOikeudet = PAATETTAVAT_OPISKELUOIKEUDET;
  await setup(page, {
    ...hakemus1,
    hakemuksenTulokset: tulokset,
  });
  const vastaanotot = page.getByTestId('vastaanotot-hakemus-oid-1');
  await expect(
    vastaanotot.getByText('Ehdollinen opiskelijavalinta'),
  ).toBeVisible();
  await expect(
    vastaanotot.getByText('Todistus suorituksesta X pit'),
  ).toBeVisible();

  await expect(vastaanotot.getByText('Valkoiset Lakanat Oy')).toBeVisible();
  await expect(vastaanotot.getByText('Lakana Lisensiaatti')).toBeVisible();
  await expect(vastaanotot.getByText('Lakana', { exact: true })).toBeVisible();
  await expect(vastaanotot.getByText('Poral')).toBeVisible();
  await expect(vastaanotot.getByText('Hampaiden Poraaja')).toBeVisible();
  await expect(vastaanotot.getByText('Poraaja', { exact: true })).toBeVisible();
  await expect(
    vastaanotot.getByText('Opiskeluoikeutesi päätetään ennen uuden'),
  ).toBeVisible();

  await vastaanotot
    .getByRole('radio', {
      name: 'Otan tämän opiskelupaikan vastaan sitovasti',
    })
    .click();

  const sendButton = vastaanotot.getByRole('button', {
    name: 'Lähetä vastaus',
  });
  await sendButton.click();
  await page.route(
    '**/api/vastaanotto/hakemus/hakemus-oid-1/**',
    async (route) => {
      await route.fulfill({
        status: 200,
      });
    },
  );
  const tuloksetResponse = clone(
    hakemuksenTuloksiaYlempiVarallaAlempiVastaanotettuEhdollinen,
  );
  tuloksetResponse[1]!.naytetytPaatettavatOpiskeluoikeudet =
    PAATETTAVAT_OPISKELUOIKEUDET;

  await page.route(
    '**/api/valintatulos/hakemus/hakemus-oid-1/**',
    async (route) => {
      await route.fulfill({
        status: 200,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(tuloksetResponse),
      });
    },
  );

  await page
    .getByRole('button', { name: 'Ota opiskelupaikka vastaan' })
    .click();
  //ilmoitus näkyy ja suljetaan se
  await expect(
    page.getByText('Opiskelupaikka vastaanotettu onnistuneesti'),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Sulje' }).click();
  await expect(
    page.getByText('Opiskelupaikka vastaanotettu onnistuneesti'),
  ).toBeHidden();
  await expect(
    vastaanotot.getByRole('button', { name: 'Lähetä vastaus' }),
  ).toBeHidden();

  await expect(
    vastaanotot.getByText(
      'Huomioithan, että opiskelijavalintasi on ehdollinen',
    ),
  ).toBeVisible();
  await expect(
    vastaanotot.getByText('Todistus suorituksesta X pit'),
  ).toBeVisible();

  await expect(
    vastaanotot.getByRole('heading', { name: 'Aiemmat opiskeluoikeutesi pää' }),
  ).toBeVisible();
  await expect(vastaanotot.getByText('Valkoiset Lakanat Oy')).toBeVisible();
  await expect(vastaanotot.getByText('Lakana Lisensiaatti')).toBeVisible();
  await expect(vastaanotot.getByText('Poral')).toBeVisible();
  await expect(vastaanotot.getByText('Hampaiden Poraaja')).toBeVisible();
  await expect(
    vastaanotot.getByText(
      'Seuraavat opiskeluoikeudet päättyvät kun olet toiminut',
    ),
  ).toBeVisible();
  await expect(
    vastaanotot.getByRole('link', { name: 'Lisätietoja yhden' }),
  ).toBeVisible();
});

test('Varasijoilla olevat päätettävät opiskeluoikeudet näytetään', async ({
  page,
}) => {
  const tulokset = clone(hakemuksenTuloksiaYlempiVarallaAlempiHyvaksytty);
  tulokset[0]!.paatettavatOpiskeluOikeudet =
    PAATETTAVAT_OPISKELUOIKEUDET_VARASIJALLA;
  tulokset[1]!.paatettavatOpiskeluOikeudet = PAATETTAVAT_OPISKELUOIKEUDET;
  await setup(page, {
    ...hakemus1,
    hakemuksenTulokset: tulokset,
  });
  const vastaanotot = page.getByTestId('vastaanotot-hakemus-oid-1');

  await expect(
    vastaanotot.getByRole('heading', { name: 'Aiemmat opiskeluoikeutesi pää' }),
  ).toBeVisible();

  await expect(
    vastaanotot.getByText('Valkoiset Lakanat Oy').first(),
  ).toBeVisible();
  await expect(
    vastaanotot.getByText('Lakana Lisensiaatti').first(),
  ).toBeVisible();
  await expect(
    vastaanotot.getByText('Lakana', { exact: true }).first(),
  ).toBeVisible();
  await expect(vastaanotot.getByText('Poral')).toBeVisible();
  await expect(vastaanotot.getByText('Hampaiden Poraaja')).toBeVisible();
  await expect(vastaanotot.getByText('Poraaja', { exact: true })).toBeVisible();
  await expect(
    vastaanotot.getByText('Opiskeluoikeutesi päätetään ennen uuden'),
  ).toBeVisible();

  await expect(
    vastaanotot.getByRole('heading', { name: 'Varasijoihin liittyvät pää' }),
  ).toBeVisible();
  await expect(
    vastaanotot.getByText('Hakutoive 1: Hurrikaaniopisto'),
  ).toBeVisible();
  await expect(
    vastaanotot.getByText('Hervannan Purkanpurijoiden AMK'),
  ).toBeVisible();
  await expect(vastaanotot.getByText('Hammashygienisti')).toBeVisible();
  await expect(vastaanotot.getByText('Rotamon rotevat rotat')).toBeVisible();
  await expect(
    vastaanotot.getByText('Eläinlääketieteen lisensiaatti'),
  ).toBeVisible();
});

test('Varasijoilla olevat päätettävät opiskeluoikeudet näytetään vaikka vastaanotettavalla ei niitä olisikaan', async ({
  page,
}) => {
  const tulokset = clone(hakemuksenTuloksiaYlempiVarallaAlempiHyvaksytty);
  tulokset[0]!.paatettavatOpiskeluOikeudet =
    PAATETTAVAT_OPISKELUOIKEUDET_VARASIJALLA;
  await setup(page, {
    ...hakemus1,
    hakemuksenTulokset: tulokset,
  });
  const vastaanotot = page.getByTestId('vastaanotot-hakemus-oid-1');

  await expect(
    vastaanotot.getByRole('heading', { name: 'Aiemmat opiskeluoikeutesi pää' }),
  ).toBeHidden();

  await expect(vastaanotot.getByText('Poral')).toBeHidden();
  await expect(vastaanotot.getByText('Hampaiden Poraaja')).toBeHidden();
  await expect(vastaanotot.getByText('Poraaja', { exact: true })).toBeHidden();
  await expect(
    vastaanotot.getByText('Opiskeluoikeutesi päätetään ennen uuden'),
  ).toBeVisible();
  await expect(
    vastaanotot.getByText(
      'Jos tulet hyväksytyksi ylempään hakutoiveeseen varasijalta',
    ),
  ).toBeVisible();

  await expect(
    vastaanotot.getByRole('heading', { name: 'Varasijoihin liittyvät pää' }),
  ).toBeVisible();
  await expect(
    vastaanotot.getByText('Hakutoive 1: Hurrikaaniopisto'),
  ).toBeVisible();
  await expect(
    vastaanotot.getByText('Hervannan Purkanpurijoiden AMK'),
  ).toBeVisible();
  await expect(vastaanotot.getByText('Hammashygienisti')).toBeVisible();
  await expect(vastaanotot.getByText('Rotamon rotevat rotat')).toBeVisible();
  await expect(
    vastaanotot.getByText('Eläinlääketieteen lisensiaatti'),
  ).toBeVisible();
  await expect(vastaanotot.getByText('Valkoiset Lakanat Oy')).toBeVisible();
  await expect(vastaanotot.getByText('Lakana Lisensiaatti')).toBeVisible();
  await expect(vastaanotot.getByText('Lakana', { exact: true })).toBeVisible();

  await expect(
    vastaanotot.getByRole('link', { name: 'Lisätietoja yhden' }),
  ).toBeVisible();
});

test('Lähettää ehdollisen vastaanoton päätettävillä opintooikeuksilla onnistuneesti joilla on varasijoja', async ({
  page,
}) => {
  const tulokset = clone(
    hakemuksenTuloksiaYlempiVarallaAlempiEhdollisestiVastaanotettavissa,
  );
  tulokset[0]!.paatettavatOpiskeluOikeudet =
    PAATETTAVAT_OPISKELUOIKEUDET_VARASIJALLA;
  tulokset[1]!.paatettavatOpiskeluOikeudet = PAATETTAVAT_OPISKELUOIKEUDET;
  await setup(page, {
    ...hakemus1,
    hakemuksenTulokset: tulokset,
  });
  const vastaanotot = page.getByTestId('vastaanotot-hakemus-oid-1');
  await expect(
    vastaanotot.getByText('Ehdollinen opiskelijavalinta'),
  ).toBeVisible();
  await expect(
    vastaanotot.getByText('Todistus suorituksesta X pit'),
  ).toBeVisible();

  await expect(
    vastaanotot.getByText('Valkoiset Lakanat Oy').first(),
  ).toBeVisible();
  await expect(
    vastaanotot.getByText('Lakana Lisensiaatti').first(),
  ).toBeVisible();
  await expect(
    vastaanotot.getByText('Lakana', { exact: true }).first(),
  ).toBeVisible();
  await expect(vastaanotot.getByText('Poral')).toBeVisible();
  await expect(vastaanotot.getByText('Hampaiden Poraaja')).toBeVisible();
  await expect(vastaanotot.getByText('Poraaja', { exact: true })).toBeVisible();
  await expect(
    vastaanotot.getByText('Opiskeluoikeutesi päätetään ennen uuden'),
  ).toBeVisible();

  await expect(
    vastaanotot.getByRole('heading', { name: 'Varasijoihin liittyvät pää' }),
  ).toBeVisible();
  await expect(
    vastaanotot.getByText('Hakutoive 1: Hurrikaaniopisto'),
  ).toBeVisible();
  await expect(
    vastaanotot.getByText('Hervannan Purkanpurijoiden AMK'),
  ).toBeVisible();
  await expect(vastaanotot.getByText('Hammashygienisti')).toBeVisible();
  await expect(vastaanotot.getByText('Rotamon rotevat rotat')).toBeVisible();
  await expect(
    vastaanotot.getByText('Eläinlääketieteen lisensiaatti'),
  ).toBeVisible();

  await vastaanotot
    .getByRole('radio', {
      name: 'Otan tämän opiskelupaikan vastaan sitovasti',
    })
    .click();

  const sendButton = vastaanotot.getByRole('button', {
    name: 'Lähetä vastaus',
  });
  await sendButton.click();
  await page.route(
    '**/api/vastaanotto/hakemus/hakemus-oid-1/**',
    async (route) => {
      await route.fulfill({
        status: 200,
      });
    },
  );
  const tuloksetResponse = clone(
    hakemuksenTuloksiaYlempiVarallaAlempiVastaanotettuEhdollinen,
  );
  tuloksetResponse[1]!.naytetytPaatettavatOpiskeluoikeudet =
    PAATETTAVAT_OPISKELUOIKEUDET;

  await page.route(
    '**/api/valintatulos/hakemus/hakemus-oid-1/**',
    async (route) => {
      await route.fulfill({
        status: 200,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(tuloksetResponse),
      });
    },
  );

  await page
    .getByRole('button', { name: 'Ota opiskelupaikka vastaan' })
    .click();
  //ilmoitus näkyy ja suljetaan se
  await expect(
    page.getByText('Opiskelupaikka vastaanotettu onnistuneesti'),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Sulje' }).click();
  await expect(
    page.getByText('Opiskelupaikka vastaanotettu onnistuneesti'),
  ).toBeHidden();
  await expect(
    vastaanotot.getByRole('button', { name: 'Lähetä vastaus' }),
  ).toBeHidden();

  await expect(
    vastaanotot.getByText(
      'Huomioithan, että opiskelijavalintasi on ehdollinen',
    ),
  ).toBeVisible();
  await expect(
    vastaanotot.getByText('Todistus suorituksesta X pit'),
  ).toBeVisible();

  await expect(
    vastaanotot.getByRole('heading', { name: 'Aiemmat opiskeluoikeutesi pää' }),
  ).toBeVisible();
  await expect(vastaanotot.getByText('Valkoiset Lakanat Oy')).toBeVisible();
  await expect(vastaanotot.getByText('Lakana Lisensiaatti')).toBeVisible();
  await expect(vastaanotot.getByText('Poral')).toBeVisible();
  await expect(vastaanotot.getByText('Hampaiden Poraaja')).toBeVisible();
  await expect(
    vastaanotot.getByText(
      'Seuraavat opiskeluoikeudet päättyvät kun olet toiminut',
    ),
  ).toBeVisible();
  await expect(
    vastaanotot.getByRole('link', { name: 'Lisätietoja yhden' }),
  ).toBeVisible();

  await expect(
    vastaanotot.getByRole('heading', { name: 'Varasijoihin liittyvät pää' }),
  ).toBeHidden();
  await expect(
    vastaanotot.getByText('Hakutoive 1: Hurrikaaniopisto'),
  ).toBeHidden();
  await expect(
    vastaanotot.getByText('Hervannan Purkanpurijoiden AMK'),
  ).toBeHidden();
  await expect(vastaanotot.getByText('Hammashygienisti')).toBeHidden();
  await expect(vastaanotot.getByText('Rotamon rotevat rotat')).toBeHidden();
  await expect(
    vastaanotot.getByText('Eläinlääketieteen lisensiaatti'),
  ).toBeHidden();
});

async function setup(page: Page, overridableApplication?: HakemusResponse) {
  const hyvaksyttyApplication = overridableApplication ?? {
    ...hakemus2,
    hakemuksenTulokset: [hakemuksenTulosHyvaksytty],
  };
  await mockHakemuksetFetch(page, {
    current: [hyvaksyttyApplication],
    old: [],
  });
  await mockAuthenticatedUser(page);
  await mockSession(page);
  await page.goto('');
}

test('Näyttää yos-tarkistuksen virheen kk-haun vastaanotossa mutta ei modaalissa', async ({
  page,
}) => {
  const dateInFuture = format(
    addDays(toFinnishDate(new Date()), 1),
    KOUTA_DATE_FORMAT,
  );
  const yosVirheApplication = {
    ...hakemus2,
    hakukohteet: [{ ...hakukohde3, koulutuksenAlkamisPvm: dateInFuture }],
    hakemuksenTulokset: [
      {
        ...hakemuksenTulosHyvaksytty,
        paatettavatOpiskeluOikeudet: [],
        yosCheckFailed: true,
      },
    ],
  };
  await setup(page, yosVirheApplication);
  const vastaanotot = page.getByTestId('vastaanotot-hakemus-oid-2');
  await expect(
    vastaanotot.getByRole('heading', { name: 'Aiemmat opiskeluoikeutesi pää' }),
  ).toBeVisible();
  await expect(vastaanotot.getByText('Hampaiden Poraaja')).toBeHidden();
  await expect(
    vastaanotot.getByText('Opiskeluoikeutesi päätetään'),
  ).toBeHidden();
  await expect(
    vastaanotot.getByText('Opiskeluoikeuksien hakemisessa on ongelmia.'),
  ).toBeVisible();
  await expect(
    vastaanotot.getByRole('link', { name: 'Lisätietoja yhden' }),
  ).toBeVisible();

  await vastaanotot
    .getByRole('radio', { name: 'Otan tämän opiskelupaikan' })
    .click();
  await vastaanotot.getByRole('button', { name: 'Lähetä vastaus' }).click();
  await expect(
    page.getByText('Vahvista opiskelupaikan vastaanotto'),
  ).toBeVisible();
  const vastaanottoModal = page.getByLabel(
    'Vahvista opiskelupaikan vastaanotto',
  );
  await expect(
    vastaanottoModal.getByRole('heading', {
      name: 'Aiemmat opiskeluoikeutesi pää',
    }),
  ).toBeHidden();
  await expect(
    vastaanottoModal.getByText('Opiskeluoikeutesi päätetään'),
  ).toBeHidden();
  await expect(
    vastaanottoModal.getByText('Opiskeluoikeuksien hakemisessa on ongelmia.'),
  ).toBeHidden();
  await expect(
    vastaanottoModal.getByRole('link', { name: 'Lisätietoja yhden' }),
  ).toBeHidden();
});

test('Näyttää yos-tarkistuksen virheen vastaanotetussa hakemuksessa', async ({
  page,
}) => {
  const dateInFuture = format(
    addDays(toFinnishDate(new Date()), 1),
    KOUTA_DATE_FORMAT,
  );
  const hyvaksyttyPrioKkApplicationYosError = {
    ...hakemus2,
    hakukohteet: [{ ...hakukohde1Yps, koulutuksenAlkamisPvm: dateInFuture }],
    hakemuksenTulokset: [
      {
        ...hakemuksenTulosVastaanotettu,
        naytetytPaatettavatOpiskeluoikeudet: [],
        yosCheckFailed: true,
      },
    ],
  };
  await setup(page, hyvaksyttyPrioKkApplicationYosError);
  const hakemus = page.getByTestId('application-hakemus-oid-2');
  await expect(
    hakemus.getByRole('heading', { name: 'Aiemmat opiskeluoikeutesi pää' }),
  ).toBeVisible();
  await expect(hakemus.getByText('Hampaiden Poraaja')).toBeHidden();
  await expect(hakemus.getByText('Opiskeluoikeutesi päätetään')).toBeHidden();
  await expect(
    hakemus.getByText('Opiskeluoikeuksien hakemisessa on ongelmia.'),
  ).toBeVisible();
  await expect(
    hakemus.getByRole('link', { name: 'Lisätietoja yhden' }),
  ).toBeVisible();
});
