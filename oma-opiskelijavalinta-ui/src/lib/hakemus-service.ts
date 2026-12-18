import { client } from '@/http-client';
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
import type { AuthMethod } from './auth/auth-types';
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
 * Hakemuksen muokkauslinkki. Suomi.fi- tai eIDAS-tunnistautunut (cas) avaa hakemuksen hakemuspalvelussa
 * kirjautumisellaan, linkillä tunnistautunut salaisuudella. Linkki näytetään vain, jos hakemuspalvelu on
 * palauttanut hakemukselle salaisuuden, kuten ennen tätä muutosta. Kirjautumislinkkiin välitetään kieli, jotta
 * mahdollinen uudelleenkirjautuminen näytetään hakijan kielellä.
 */
function muokkausLinkki(
  app: HakemusResponse,
  authMethod: AuthMethod,
  urlit: MuokkausUrlit,
): string | null {
  if (!app.secret) {
    return null;
  }
  return authMethod === 'cas'
    ? `${urlit.sessioMuokkausUrl}/${app.oid}?lang=${urlit.lang}`
    : `${urlit.muokkausUrl}=${app.secret}`;
}

function convertToHakemus(
  app: HakemusResponse,
  authMethod: AuthMethod,
  urlit: MuokkausUrlit,
): Hakemus {
  const modifyLink = muokkausLinkki(app, authMethod, urlit);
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

export async function getHakemukset(
  authMethod: AuthMethod,
): Promise<Hakemukset> {
  const config = await getConfiguration();
  const response = await fetchHakemukset();
  const urlit = {
    muokkausUrl: config.routes.hakemukset.muokkausUrl,
    sessioMuokkausUrl: config.routes.hakemukset.sessioMuokkausUrl,
    lang: getLanguage(),
  };
  const current = response.data.current
    .map((app) => convertToHakemus(app, authMethod, urlit))
    .sort((a, b) => b.submitted - a.submitted);
  const old = response.data.old
    .map((app) => convertToHakemus(app, authMethod, urlit))
    .sort((a, b) => b.submitted - a.submitted);
  return { current, old };
}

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
