package fi.oph.opiskelijavalinta.mockdata

import fi.oph.opiskelijavalinta.TestUtils.{HAKEMUS_OID, HAKUKOHDE_OID, HAKU_OID, PERSON_OID}
import fi.oph.opiskelijavalinta.model.{
  HakemuksenTulos,
  HakemuksenTulosRaw,
  HakutoiveenTulos,
  HakutoiveenTulosEnriched,
  Ilmoittautumistila,
  JonokohtainenTulostieto
}

object VTSMockData {

  val hakutoiveEhdollisestiHyvaksytty: HakutoiveenTulos = HakutoiveenTulos(
    hakukohdeOid = Some("hakukohde-oid-1"),
    hakukohdeNimi = Some("Liukumäen lisensiaatti"),
    tarjoajaOid = Some("organisaatio-oid-1"),
    tarjoajaNimi = Some("Leikkipuisto, Liukumäki"),
    valintatapajonoOid = Some("12246562200000000000000007599136"),
    valintatila = Some("HYVAKSYTTY"),
    vastaanottotila = Some("KESKEN"),
    ilmoittautumistila = Some(
      Ilmoittautumistila(
        ilmoittautumisaika = Some(Map("loppu" -> "2026-01-16T21:59:59Z")),
        ilmoittautumistila = Some("EI_TEHTY"),
        ilmoittauduttavissa = Some(false),
        None
      )
    ),
    vastaanotettavuustila = Some("VASTAANOTETTAVISSA_SITOVASTI"),
    vastaanottoDeadline = Some("2025-12-12T13:00:00Z"),
    viimeisinHakemuksenTilanMuutos = Some("2025-11-17T08:25:19Z"),
    hyvaksyttyJaJulkaistuDate = Some("2025-11-17T08:25:23Z"),
    varasijanumero = None,
    julkaistavissa = Some(true),
    ehdollisestiHyvaksyttavissa = Some(true),
    ehdollisenHyvaksymisenEhtoKoodi = Some("ltt"),
    ehdollisenHyvaksymisenEhtoFI = None,
    ehdollisenHyvaksymisenEhtoSV = None,
    ehdollisenHyvaksymisenEhtoEN = None,
    tilanKuvaukset = Some(Map.empty),
    showMigriURL = Some(false),
    ilmoittautumisenAikaleima = None,
    jonokohtaisetTulostiedot = List(
      JonokohtainenTulostieto(
        oid = Some("12246562200000000000000007599136"),
        nimi = Some("todistusvalinta"),
        pisteet = None,
        alinHyvaksyttyPistemaara = None,
        valintatila = Some("HYVAKSYTTY"),
        julkaistavissa = Some(true),
        valintatapajonoPrioriteetti = Some(1),
        tilanKuvaukset = Some(Map.empty),
        ehdollisestiHyvaksyttavissa = Some(false),
        ehdollisenHyvaksymisenEhto = Some(Map.empty),
        eiVarasijatayttoa = Some(false),
        varasijanumero = None,
        varasijat = None,
        varasijasaannotKaytossa = Some(false)
      )
    ),
    None,
    List.empty
  )

  val hakutoiveSitovastiVastaanotettu: HakutoiveenTulos = hakutoiveEhdollisestiHyvaksytty.copy(
    vastaanottotila = Some("VASTAANOTTANUT_SITOVASTI"),
    vastaanotettavuustila = Some("EI_VASTAANOTETTAVISSA"),
    ehdollisestiHyvaksyttavissa = Some(false),
    ehdollisenHyvaksymisenEhtoKoodi = None
  )

  val ehdollinenTulos: HakemuksenTulosRaw = HakemuksenTulosRaw(
    hakuOid = Some("HAKU-OID-1"),
    hakemusOid = Some("HAKEMUS-OID-1"),
    hakijaOid = Some("HAKIJA-OID-1"),
    hakutoiveet = List(hakutoiveEhdollisestiHyvaksytty)
  )

  val hakutoive1Hyvaksytty: HakutoiveenTulosEnriched = HakutoiveenTulosEnriched(
    hakukohdeOid = Some(HAKUKOHDE_OID),
    hakukohdeNimi = Some("Liukumäen lisensiaatti"),
    tarjoajaOid = Some("organisaatio-oid-1"),
    tarjoajaNimi = Some("Leikkipuisto, Liukumäki"),
    valintatapajonoOid = Some("12246562200000000000000007599136"),
    valintatila = Some("HYVAKSYTTY"),
    vastaanottotila = Some("KESKEN"),
    ilmoittautumistila = Some(
      Ilmoittautumistila(
        ilmoittautumisaika = Some(Map("loppu" -> "2026-01-16T21:59:59Z")),
        ilmoittautumistila = Some("EI_TEHTY"),
        ilmoittauduttavissa = Some(false),
        None
      )
    ),
    vastaanotettavuustila = Some("VASTAANOTETTAVISSA_SITOVASTI"),
    vastaanottoDeadline = Some("2025-12-12T13:00:00Z"),
    viimeisinHakemuksenTilanMuutos = Some("2025-11-17T08:25:19Z"),
    hyvaksyttyJaJulkaistuDate = Some("2025-11-17T08:25:23Z"),
    varasijanumero = None,
    julkaistavissa = Some(true),
    ehdollisestiHyvaksyttavissa = Some(false),
    ehdollisenHyvaksymisenEhto = None,
    tilanKuvaukset = Some(Map.empty),
    showMigriURL = Some(false),
    ilmoittautumisenAikaleima = None,
    jonokohtaisetTulostiedot = List(
      JonokohtainenTulostieto(
        oid = Some("12246562200000000000000007599136"),
        nimi = Some("todistusvalinta"),
        pisteet = None,
        alinHyvaksyttyPistemaara = None,
        valintatila = Some("HYVAKSYTTY"),
        julkaistavissa = Some(true),
        valintatapajonoPrioriteetti = Some(1),
        tilanKuvaukset = Some(Map.empty),
        ehdollisestiHyvaksyttavissa = Some(false),
        ehdollisenHyvaksymisenEhto = Some(Map.empty),
        eiVarasijatayttoa = Some(false),
        varasijanumero = None,
        varasijat = None,
        varasijasaannotKaytossa = Some(false)
      )
    ),
    None,
    None,
    List.empty,
    List.empty
  )

  val hakutoive2Kesken: HakutoiveenTulosEnriched = HakutoiveenTulosEnriched(
    hakukohdeOid = Some("hakukohde-oid-2"),
    hakukohdeNimi = Some("Hiekkalaatikon arkeologi"),
    tarjoajaOid = Some("organisaatio-oid-2"),
    tarjoajaNimi = Some("Leikkipuisto, Hiekkalaatikko"),
    valintatapajonoOid = Some(""),
    valintatila = Some("KESKEN"),
    vastaanottotila = Some("KESKEN"),
    ilmoittautumistila = Some(
      Ilmoittautumistila(
        ilmoittautumisaika = Some(Map("loppu" -> "2026-01-16T21:59:59Z")),
        ilmoittautumistila = Some("EI_TEHTY"),
        ilmoittauduttavissa = Some(false),
        None
      )
    ),
    vastaanotettavuustila = Some("EI_VASTAANOTETTAVISSA"),
    vastaanottoDeadline = None,
    viimeisinHakemuksenTilanMuutos = None,
    hyvaksyttyJaJulkaistuDate = None,
    varasijanumero = None,
    julkaistavissa = Some(false),
    ehdollisestiHyvaksyttavissa = Some(false),
    ehdollisenHyvaksymisenEhto = None,
    tilanKuvaukset = Some(Map.empty),
    showMigriURL = None,
    ilmoittautumisenAikaleima = None,
    jonokohtaisetTulostiedot = List.empty,
    None,
    None,
    List.empty,
    List.empty
  )

  val mockVTSResponse: HakemuksenTulos = HakemuksenTulos(
    hakuOid = Some(HAKU_OID),
    hakemusOid = Some(HAKEMUS_OID),
    hakijaOid = Some(PERSON_OID),
    hakutoiveet = List(hakutoive1Hyvaksytty, hakutoive2Kesken)
  )

  val mockVTSKeskenResponse: HakemuksenTulos = HakemuksenTulos(
    hakuOid = Some("1.2.246.562.29.00000000000000065738"),
    hakemusOid = Some("1.2.246.562.11.00000000000002954903"),
    hakijaOid = Some("1.2.246.562.24.97280766274"),
    hakutoiveet = List(
      hakutoive1Hyvaksytty.copy(
        julkaistavissa = Some(false),
        valintatila = Some("PERUUNTUNUT"),
        vastaanotettavuustila = Some("EI_VASTAANOTETTAVISSA"),
        vastaanottoDeadline = None
      ),
      hakutoive2Kesken
    )
  )

}
