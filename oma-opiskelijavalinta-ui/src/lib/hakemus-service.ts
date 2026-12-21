import { client } from '@/http-client';
import { queryOptions } from '@tanstack/react-query';
import { getConfiguration } from '@/configuration';
import type { TranslatedName } from './localization/localization-types';
import type { Haku, Hakukohde } from './kouta-types';
import {
  type HakutoiveenTulos,
  type HakutoiveenTulosDto,
  Valintatila,
} from './valinta-tulos-types';
import type { Hakemus, Hakemukset, PaymentState } from './hakemus-types';
import { isTruthy } from 'remeda';
import { getLanguage } from './getLanguage';
import type { Language } from '@/types/ui-types';

type Ohjausparametrit = {
  hakukierrosPaattyy?: number | null;
  valintaTuloksetJulkaistaanHakijoilleAlkaa?: number | null;
  valintaTuloksetJulkaistaanHakijoillePaattyy?: number | null;
  sijoittelu?: boolean;
  jarjestetytHakutoiveet?: boolean;
};

export type HakemusResponse = {
  oid: string;
  haku: Haku;
  hakukohteet: Array<Hakukohde>;
  secret?: string;
  ohjausparametrit?: Ohjausparametrit;
  submitted: string;
  processing: boolean;
  formName: TranslatedName;
  hakemuksenTulokset: Array<HakutoiveenTulosDto>;
  paymentState?: PaymentState;
  paymentDueDate?: string;
  paymentSum?: string;
  paymentLink?: string;
  tuloskirjeModified: number | null;
  enrichmentFailed?: boolean;
  vtsFailed?: boolean;
};

export type HakemuksetResponse = {
  current: Array<HakemusResponse>;
  old: Array<HakemusResponse>;
  // Avataanko hakemus hakemuspalvelussa kirjautumisella. Palvelin päättää kytkimen ja kirjautumistavan perusteella.
  sessioMuokkaus?: boolean;
};

async function fetchHakemukset() {
  const config = await getConfiguration();
  return await client.get<HakemuksetResponse>(
    config.routes.hakemukset.hakemuksetUrl,
  );
}

type MuokkausUrlit = {
  muokkausUrl: string;
  sessioMuokkausUrl: string;
  lang: Language;
};

/**
 * Hakemuksen muokkauslinkki. Kun palvelin sallii (Suomi.fi- tai eIDAS-kirjautunut ja kytkin päällä), hakemus
 * avataan hakemuspalvelussa kirjautumisella, muuten salaisuudella. Linkki näytetään vain, jos hakemuspalvelu on
 * palauttanut hakemukselle salaisuuden, kuten ennen tätä muutosta. Kirjautumislinkkiin välitetään kieli, jotta
 * mahdollinen uudelleenkirjautuminen näytetään hakijan kielellä.
 */
function muokkausLinkki(
  app: HakemusResponse,
  sessioMuokkaus: boolean,
  urlit: MuokkausUrlit,
): string | null {
  if (!app.secret) {
    return null;
  }
  return sessioMuokkaus
    ? `${urlit.sessioMuokkausUrl}/${app.oid}?lang=${urlit.lang}`
    : `${urlit.muokkausUrl}=${app.secret}`;
}

function convertToHakemus(
  app: HakemusResponse,
  sessioMuokkaus: boolean,
  urlit: MuokkausUrlit,
): Hakemus {
  const modifyLink = muokkausLinkki(app, sessioMuokkaus, urlit);
  const hakukierrosPaattyy = app.ohjausparametrit?.hakukierrosPaattyy;
  const valintaTuloksetJulkaistaanHakijoilleAlkaa =
    app.ohjausparametrit?.valintaTuloksetJulkaistaanHakijoilleAlkaa;
  const valintaTuloksetJulkaistaanHakijoillePaattyy =
    app.ohjausparametrit?.valintaTuloksetJulkaistaanHakijoillePaattyy;
  return {
    ...app,
    modifyLink,
    hakukierrosPaattyy,
    valintaTuloksetJulkaistaanHakijoilleAlkaa,
    valintaTuloksetJulkaistaanHakijoillePaattyy,
    priorisoidutHakutoiveet:
      app.ohjausparametrit?.jarjestetytHakutoiveet === true,
    sijoitteluKaytossa: app.ohjausparametrit?.sijoittelu === true,
    enrichmentFailed: app.enrichmentFailed,
    tuloksetFailed: app.vtsFailed,
    submitted: new Date(app.submitted).getTime(),
    hakemuksenTulokset: app.hakemuksenTulokset?.map((tulos) => ({
      ...tulos,
      valintatila: tulos.valintatila as Valintatila,
      jonokohtaisetTulostiedot: tulos.jonokohtaisetTulostiedot.map((jono) => ({
        ...jono,
        valintatila: jono.valintatila as Valintatila,
      })),
      ilmoittautuminen: {
        ...tulos.ilmoittautumistila,
        ilmoittautumisenAikaleima: tulos.ilmoittautumisenAikaleima,
      },
    })),
  };
}

export async function getHakemukset(): Promise<Hakemukset> {
  const config = await getConfiguration();
  const response = await fetchHakemukset();
  const urlit = {
    muokkausUrl: config.routes.hakemukset.muokkausUrl,
    sessioMuokkausUrl: config.routes.hakemukset.sessioMuokkausUrl,
    lang: getLanguage(),
  };
  const sessioMuokkaus = response.data.sessioMuokkaus === true;
  const current = response.data.current
    .map((app) => convertToHakemus(app, sessioMuokkaus, urlit))
    .sort((a, b) => b.submitted - a.submitted);
  const old = response.data.old
    .map((app) => convertToHakemus(app, sessioMuokkaus, urlit))
    .sort((a, b) => b.submitted - a.submitted);
  return { current, old };
}

// Hakemukset haetaan kaikkiin listoihin samalla kyselyllä, ja palvelin päättää linkkien muodon kirjautumistavan
// mukaan, joten kirjautumistapaa ei tarvitse välittää.
export const hakemuksetQueryOptions = queryOptions({
  queryKey: ['hakemukset'],
  queryFn: getHakemukset,
});

export function getKelaUrl(
  tulokset: Array<HakutoiveenTulos>,
): string | null | undefined {
  return tulokset.find((ht) => isTruthy(ht.kelaURL))?.kelaURL;
}

export function hasKelaUrl(tulokset: Array<HakutoiveenTulos>): boolean {
  return isTruthy(getKelaUrl(tulokset));
}

export function showMigriURL(tulokset: Array<HakutoiveenTulos>): boolean {
  return isTruthy(tulokset.find((t) => t.showMigriURL));
}

export function getMigriUrl(tulokset: Array<HakutoiveenTulos>): string {
  return tulokset.find((t) => t.showMigriURL)?.migriURL ?? '';
}
