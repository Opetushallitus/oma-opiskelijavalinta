import type { TranslatedName } from './localization/localization-types';

export enum Valintatila {
  HYVAKSYTTY = 'HYVAKSYTTY',
  HARKINNANVARAISESTI_HYVAKSYTTY = 'HARKINNANVARAISESTI_HYVAKSYTTY',
  VARASIJALTA_HYVAKSYTTY = 'VARASIJALTA_HYVAKSYTTY',
  VARALLA = 'VARALLA',
  PERUUTETTU = 'PERUUTETTU',
  PERUNUT = 'PERUNUT',
  PERUUNTUNUT = 'PERUUNTUNUT',
  HYLATTY = 'HYLATTY',
  KESKEN = 'KESKEN',
}

export type VastaanotettavuusTila =
  | 'EI_VASTAANOTETTAVISSA'
  | 'VASTAANOTETTAVISSA_SITOVASTI'
  | 'VASTAANOTETTAVISSA_EHDOLLISESTI';

export enum VastaanottoTila {
  KESKEN = 'KESKEN',
  VASTAANOTTANUT_SITOVASTI = 'VASTAANOTTANUT_SITOVASTI',
  EI_VASTAANOTETTU_MAARA_AIKANA = 'EI_VASTAANOTETTU_MAARA_AIKANA',
  PERUNUT = 'PERUNUT',
  PERUUTETTU = 'PERUUTETTU',
  OTTANUT_VASTAAN_TOISEN_PAIKAN = 'OTTANUT_VASTAAN_TOISEN_PAIKAN',
  EHDOLLISESTI_VASTAANOTTANUT = 'EHDOLLISESTI_VASTAANOTTANUT',
}

export const VASTAANOTETTU_TILAT = [
  VastaanottoTila.EHDOLLISESTI_VASTAANOTTANUT,
  VastaanottoTila.VASTAANOTTANUT_SITOVASTI,
];

export type PaatettavaOpiskeluOikeus = {
  tunniste: string;
  organisaatioOid: string;
  organisaatioNimi: TranslatedName;
  supaNimi: TranslatedName;
  virtaNimi: TranslatedName;
};

export type HakutoiveenTulosDto = {
  hakukohdeOid: string;
  julkaistavissa: boolean;
  valintatila: string;
  varasijanumero?: number | null;
  vastaanotettavuustila?: VastaanotettavuusTila;
  vastaanottoDeadline?: string;
  vastaanottotila?: VastaanottoTila;
  ehdollisestiHyvaksyttavissa?: boolean | null;
  ehdollisenHyvaksymisenEhto?: TranslatedName | null;
  tilanKuvaukset?: { FI: string; SV: string; EN: string };
  jonokohtaisetTulostiedot: Array<JonokohtainenTulostietoDto>;
  ilmoittautumistila: Ilmoittautuminen;
  ilmoittautumisenAikaleima: string | null;
  kelaURL: string | null;
  showMigriURL?: boolean | null;
  migriURL?: string | null;
  paatettavatOpiskeluOikeudet: Array<PaatettavaOpiskeluOikeus>;
  naytetytPaatettavatOpiskeluoikeudet: Array<PaatettavaOpiskeluOikeus>;
  yosCheckFailed: boolean;
};

export type JonokohtainenTulostietoDto = {
  oid: string;
  nimi?: string;
  pisteet?: number;
  alinHyvaksyttyPistemaara?: number;
  valintatila: string;
  julkaistavissa?: boolean;
  valintatapajonoPrioriteetti?: number;
  tilanKuvaukset?: { FI: string; SV: string; EN: string };
  ehdollisestiHyvaksyttavissa?: boolean;
  ehdollisenHyvaksymisenEhto?: { FI: string; SV: string; EN: string };
  varasijanumero?: number;
};

export type JonokohtainenTulostieto = Omit<
  JonokohtainenTulostietoDto,
  'valintatila'
> & {
  valintatila: Valintatila;
};

export enum IlmoittautumisenEstonSyy {
  LUKUVUOSIMAKSU_MAKSAMATTA = 'LUKUVUOSIMAKSU_MAKSAMATTA',
}

export type Ilmoittautuminen = {
  ilmoittautumistila?: string | null;
  ilmoittauduttavissa: boolean;
  ilmoittautumisenEstonSyy?: IlmoittautumisenEstonSyy | null;
  ilmoittautumistapa?: { nimi: TranslatedName; url: string };
  ilmoittautumisenAikaleima?: string | null;
};

export type HakutoiveenTulos = Omit<
  HakutoiveenTulosDto,
  'valintatila' | 'jonokohtaisetTulostiedot' | 'ilmoittautumistila'
> & {
  valintatila: Valintatila;
  jonokohtaisetTulostiedot: Array<JonokohtainenTulostieto>;
  ilmoittautuminen: Ilmoittautuminen;
};

export enum VastaanottoTilaToiminto {
  PERU = 'Peru',
  VASTAANOTA_SITOVASTI = 'VastaanotaSitovasti',
  VASTAANOTA_SITOVASTI_PERU_ALEMMAT = 'VastaanotaSitovastiPeruAlemmat',
  VASTAANOTA_EHDOLLISESTI = 'VastaanotaEhdollisesti',
}
