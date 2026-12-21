package fi.oph.opiskelijavalinta.service

import fi.oph.opiskelijavalinta.TestUtils.{objectMapper, HAKUKOHDE_OID, PERSON_OID}
import fi.oph.opiskelijavalinta.clients.ValintaTulosServiceClient
import fi.oph.opiskelijavalinta.mockdata.VTSMockData.{
  ehdollinenTulos,
  hakutoive1Hyvaksytty,
  hakutoiveEhdollisestiHyvaksytty,
  hakutoiveSitovastiVastaanotettu
}
import fi.oph.opiskelijavalinta.model.{
  HakemuksenTulosRaw,
  Hakukohde,
  Ilmoittautumistapa,
  Ilmoittautumistila,
  KoodistoKoodi,
  KoodistoMetadata,
  PaateltyAlkamisajankohta,
  PaateltyAlkamiskausi,
  PaatettavaOpiskeluOikeus,
  TranslatedName
}
import fi.oph.opiskelijavalinta.security.{MigriJsonWebToken, OiliJsonWebToken}
import com.fasterxml.jackson.databind.node.ObjectNode
import org.junit.jupiter.api.{Assertions, Test, TestInstance}
import org.junit.jupiter.api.TestInstance.Lifecycle
import org.junit.jupiter.params.ParameterizedTest
import org.junit.jupiter.params.provider.CsvSource
import org.mockito.{ArgumentMatchers, Mockito}

@TestInstance(Lifecycle.PER_METHOD)
class VTSServiceTest {

  val vtsClient: ValintaTulosServiceClient = Mockito.mock(classOf[ValintaTulosServiceClient])

  val HAKIJA_OID  = "HAKIJA_OID-1"
  val HAKU_OID    = "HAKU-OID-1"
  val HAKEMUS_OID = "HAKEMUS-OID-1"

  val mockKoodistoService: KoodistoService = Mockito.mock(classOf[KoodistoService])
  val mockSupaService: SupaService         = Mockito.mock(classOf[SupaService])
  val mockKoutaService: KoutaService       = Mockito.mock(classOf[KoutaService])
  val migriToken: MigriJsonWebToken        = Mockito.mock(classOf[MigriJsonWebToken])
  val oiliToken: OiliJsonWebToken          = Mockito.mock(classOf[OiliJsonWebToken])
  val vtsService                           =
    VTSService(
      vtsClient,
      mockKoodistoService,
      mockSupaService,
      mockKoutaService,
      migriToken,
      oiliToken
    )

  val hakukohdeYosPiirissa: Hakukohde = Hakukohde(
    HAKUKOHDE_OID,
    TranslatedName("Liukumäen lisensiaatti", "", ""),
    TranslatedName("Leikkipuisto, Liukumäki", "", ""),
    None,
    Some(PaateltyAlkamiskausi(kausiUri = Some("kausi_k"))),
    Some(PaateltyAlkamisajankohta(pvm = Some("2027-01-01"), henkilokohtainenSuunnitelma = false)),
    kuuluuYosinPiiriin = Some(true)
  )

  val hakukohdeEiYosPiirissa: Hakukohde = hakukohdeYosPiirissa.copy(kuuluuYosinPiiriin = Some(false))

  @Test
  def returnsEhdollisuudenSyyFromKoodisto(): Unit = {
    Mockito.when(mockKoutaService.getHakukohde(ArgumentMatchers.anyString())).thenReturn(hakukohdeEiYosPiirissa)
    Mockito
      .when(vtsClient.getValinnanTulokset(HAKU_OID, HAKEMUS_OID))
      .thenReturn(
        Right(
          objectMapper.writeValueAsString(
            ehdollinenTulos
          )
        )
      )
    Mockito
      .when(mockKoodistoService.getKooditForKoodisto("hyvaksynnanehdot"))
      .thenReturn(
        Seq(
          KoodistoKoodi(
            "ltt",
            List(
              KoodistoMetadata("Ehdollinen: lopullinen tutkintotodistus toimitettava määräaikaan mennessä", "FI"),
              KoodistoMetadata("Villkor: lämna in ditt slutliga examensbetyg inom utsatt tid", "SV"),
              KoodistoMetadata("Condition: Submit your final qualification certificate by the deadline", "EN")
            )
          )
        )
      )
    val tulos = vtsService.getValinnanTulokset(HAKIJA_OID, HAKU_OID, HAKEMUS_OID)
    Assertions.assertFalse(tulos.isEmpty)
    Assertions.assertFalse(tulos.get.hakutoiveet.isEmpty)
    val hakutoiveenTulosEnriched = tulos.get.hakutoiveet.head
    Assertions.assertEquals(true, hakutoiveenTulosEnriched.ehdollisestiHyvaksyttavissa.getOrElse(false))
    Assertions.assertFalse(hakutoiveenTulosEnriched.ehdollisenHyvaksymisenEhto.isEmpty)
    Assertions.assertEquals(
      "Ehdollinen: lopullinen tutkintotodistus toimitettava määräaikaan mennessä",
      hakutoiveenTulosEnriched.ehdollisenHyvaksymisenEhto.get.fi
    )
  }

  @Test
  def doesNotCallKoodistoIfEhdollisuudenSyyMuu(): Unit = {
    Mockito.when(mockKoutaService.getHakukohde(ArgumentMatchers.anyString())).thenReturn(hakukohdeEiYosPiirissa)
    Mockito
      .when(vtsClient.getValinnanTulokset(HAKU_OID, HAKEMUS_OID))
      .thenReturn(
        Right(
          objectMapper.writeValueAsString(
            ehdollinenTulos.copy(
              hakutoiveet = List(
                hakutoiveEhdollisestiHyvaksytty.copy(
                  ehdollisenHyvaksymisenEhtoKoodi = Some("muu"),
                  ehdollisenHyvaksymisenEhtoFI = Some("Muu syy"),
                  ehdollisenHyvaksymisenEhtoSV = Some("Muu syy SV"),
                  ehdollisenHyvaksymisenEhtoEN = Some("Muu syy EN")
                )
              )
            )
          )
        )
      )
    Mockito.verifyNoInteractions(mockKoodistoService)
    Mockito.verifyNoInteractions(mockSupaService)
    val tulos = vtsService.getValinnanTulokset(HAKIJA_OID, HAKU_OID, HAKEMUS_OID)
    Assertions.assertFalse(tulos.isEmpty)
    Assertions.assertFalse(tulos.get.hakutoiveet.isEmpty)
    val hakutoiveenTulosEnriched = tulos.get.hakutoiveet.head
    Assertions.assertEquals(true, hakutoiveenTulosEnriched.ehdollisestiHyvaksyttavissa.getOrElse(false))
    Assertions.assertFalse(hakutoiveenTulosEnriched.ehdollisenHyvaksymisenEhto.isEmpty)
    Assertions.assertEquals("Muu syy", hakutoiveenTulosEnriched.ehdollisenHyvaksymisenEhto.get.fi)
  }

  private def vtsVastausIlmoittautumistilalla(ilmoittautumistila: Ilmoittautumistila): String =
    objectMapper.writeValueAsString(
      HakemuksenTulosRaw(
        hakuOid = Some(HAKU_OID),
        hakemusOid = Some(HAKEMUS_OID),
        hakijaOid = Some(HAKIJA_OID),
        hakutoiveet = List(hakutoiveSitovastiVastaanotettu.copy(ilmoittautumistila = Some(ilmoittautumistila)))
      )
    )

  @Test
  def valittaaLukuvuosimaksunIlmoittautumisenEstonSyyn(): Unit = {
    Mockito.when(mockKoutaService.getHakukohde(ArgumentMatchers.anyString())).thenReturn(hakukohdeEiYosPiirissa)
    Mockito
      .when(vtsClient.getValinnanTulokset(HAKU_OID, HAKEMUS_OID))
      .thenReturn(
        Right(
          vtsVastausIlmoittautumistilalla(
            Ilmoittautumistila(
              ilmoittautumisaika = None,
              ilmoittautumistila = Some("EI_TEHTY"),
              ilmoittauduttavissa = Some(false),
              ilmoittautumistapa = None,
              ilmoittautumisenEstonSyy = Some("LUKUVUOSIMAKSU_MAKSAMATTA")
            )
          )
        )
      )
    val tulos = vtsService.getValinnanTulokset(HAKIJA_OID, HAKU_OID, HAKEMUS_OID)
    Assertions.assertEquals(
      Some("LUKUVUOSIMAKSU_MAKSAMATTA"),
      tulos.get.hakutoiveet.head.ilmoittautumistila.flatMap(_.ilmoittautumisenEstonSyy)
    )
  }

  @Test
  def tulkitseeEstonSyynPuuttuvaksiKunVtsEiPalautaKenttaa(): Unit = {
    Mockito.when(mockKoutaService.getHakukohde(ArgumentMatchers.anyString())).thenReturn(hakukohdeEiYosPiirissa)
    val json = objectMapper.readTree(
      vtsVastausIlmoittautumistilalla(
        Ilmoittautumistila(
          ilmoittautumisaika = None,
          ilmoittautumistila = Some("EI_TEHTY"),
          ilmoittauduttavissa = Some(true),
          ilmoittautumistapa = None
        )
      )
    )
    json.get("hakutoiveet").get(0).get("ilmoittautumistila").asInstanceOf[ObjectNode].remove("ilmoittautumisenEstonSyy")
    Mockito
      .when(vtsClient.getValinnanTulokset(HAKU_OID, HAKEMUS_OID))
      .thenReturn(Right(objectMapper.writeValueAsString(json)))
    val tulos = vtsService.getValinnanTulokset(HAKIJA_OID, HAKU_OID, HAKEMUS_OID)
    Assertions.assertEquals(None, tulos.get.hakutoiveet.head.ilmoittautumistila.flatMap(_.ilmoittautumisenEstonSyy))
  }

  @Test
  def addsMigriTokenToMigriUrl(): Unit = {
    Mockito.when(migriToken.createMigriJWT(PERSON_OID)).thenReturn("MIGRI_TOKEN")
    val tulos =
      vtsService.addJwtsForLinkUserIfNecessary(PERSON_OID, hakutoive1Hyvaksytty.copy(showMigriURL = Some(true)))
    Assertions.assertTrue(tulos.migriURL.get.contains("MIGRI_TOKEN"))
    Mockito.verifyNoInteractions(oiliToken)
  }

  @Test
  def throwsExceptionWhenDeserializationFails(): Unit = {
    Mockito
      .when(vtsClient.getValinnanTulokset(HAKU_OID, HAKEMUS_OID))
      .thenReturn(Right("invalid json"))
    Assertions.assertThrows(
      classOf[RuntimeException],
      () => vtsService.getValinnanTulokset(HAKIJA_OID, HAKU_OID, HAKEMUS_OID)
    )
  }

  @Test
  def addsOiliTokenToIlmoittautumisUrl(): Unit = {
    Mockito.when(oiliToken.createOiliJWT(PERSON_OID)).thenReturn("OILI_TOKEN")
    val tulos = vtsService.addJwtsForLinkUserIfNecessary(
      PERSON_OID,
      hakutoive1Hyvaksytty.copy(ilmoittautumistila =
        Some(
          Ilmoittautumistila(
            ilmoittautumisaika = None,
            ilmoittautumistila = None,
            ilmoittauduttavissa = Some(true),
            ilmoittautumistapa =
              Some(Ilmoittautumistapa(url = Some("/oili"), nimi = Some(TranslatedName("Oili", "Oili", "Oili"))))
          )
        )
      )
    )
    Assertions.assertEquals("/oili?token=OILI_TOKEN", tulos.ilmoittautumistila.get.ilmoittautumistapa.get.url.get)
    Mockito.verifyNoInteractions(migriToken)
  }

  @Test
  def palauttaaPaatettavatOpiskeluOikeudetTulokselleJokaOnVastaanotettavissa(): Unit = {
    Mockito
      .when(vtsClient.getValinnanTulokset(HAKU_OID, HAKEMUS_OID))
      .thenReturn(
        Right(
          objectMapper.writeValueAsString(
            ehdollinenTulos.copy(hakutoiveet =
              List(
                hakutoiveEhdollisestiHyvaksytty.copy(
                  hakukohdeOid = Some(HAKUKOHDE_OID),
                  ehdollisestiHyvaksyttavissa = Some(false)
                )
              )
            )
          )
        )
      )
    Mockito
      .when(mockKoutaService.getHakukohde(HAKUKOHDE_OID))
      .thenReturn(hakukohdeYosPiirissa)
    Mockito
      .when(mockSupaService.haePaattyvatOpiskeluOikeudet(HAKIJA_OID, HAKU_OID, HAKUKOHDE_OID))
      .thenReturn(
        List(
          PaatettavaOpiskeluOikeus(
            virtaOpiskeluOikeusId = "nuke-tunniste",
            organisaatioOid = "",
            organisaatioNimi = TranslatedName("NukeTehdas", "", ""),
            supaNimi = TranslatedName("Räjäyttäjä", "", ""),
            virtaNimi = TranslatedName("", "", "")
          )
        )
      )
    val tulos = vtsService.getValinnanTulokset(HAKIJA_OID, HAKU_OID, HAKEMUS_OID)
    Assertions.assertEquals(1, tulos.get.hakutoiveet.head.paatettavatOpiskeluOikeudet.size)
    val oikeus = tulos.get.hakutoiveet.head.paatettavatOpiskeluOikeudet.head
    Assertions.assertEquals("NukeTehdas", oikeus.organisaatioNimi.fi)
    Assertions.assertEquals("Räjäyttäjä", oikeus.supaNimi.fi)
    Assertions.assertEquals(false, tulos.get.hakutoiveet.head.yosCheckFailed)
  }

  @ParameterizedTest
  @CsvSource(Array("VARALLA,true", "VARALLA,false", "HYLATTY,true", "KESKEN,true"))
  def hakeeVarasijallaOlevanOikeudetVainYosPiirissa(valintatila: String, yosPiirissa: Boolean): Unit = {
    val hakutoive = hakutoiveEhdollisestiHyvaksytty.copy(
      hakukohdeOid = Some(HAKUKOHDE_OID),
      valintatila = Some(valintatila),
      vastaanotettavuustila = Some("EI_VASTAANOTETTAVISSA"),
      ehdollisestiHyvaksyttavissa = Some(false)
    )
    Mockito
      .when(vtsClient.getValinnanTulokset(HAKU_OID, HAKEMUS_OID))
      .thenReturn(Right(objectMapper.writeValueAsString(ehdollinenTulos.copy(hakutoiveet = List(hakutoive)))))
    Mockito
      .when(mockKoutaService.getHakukohde(HAKUKOHDE_OID))
      .thenReturn(hakukohdeYosPiirissa.copy(kuuluuYosinPiiriin = Some(yosPiirissa)))
    val oikeudet = List(
      PaatettavaOpiskeluOikeus(
        virtaOpiskeluOikeusId = "tunniste",
        organisaatioOid = "",
        organisaatioNimi = TranslatedName("Korkeakoulu", "", ""),
        supaNimi = TranslatedName("Tutkinto", "", ""),
        virtaNimi = TranslatedName("", "", "")
      )
    )
    Mockito
      .when(mockSupaService.haePaattyvatOpiskeluOikeudet(HAKIJA_OID, HAKU_OID, HAKUKOHDE_OID))
      .thenReturn(oikeudet)

    val tulos = vtsService.getValinnanTulokset(HAKIJA_OID, HAKU_OID, HAKEMUS_OID).get.hakutoiveet.head
    if (valintatila == "VARALLA" && yosPiirissa) {
      Assertions.assertEquals(oikeudet, tulos.paatettavatOpiskeluOikeudet)
      Mockito.verify(mockSupaService).haePaattyvatOpiskeluOikeudet(HAKIJA_OID, HAKU_OID, HAKUKOHDE_OID)
    } else {
      Assertions.assertTrue(tulos.paatettavatOpiskeluOikeudet.isEmpty)
      Mockito.verifyNoInteractions(mockSupaService)
    }
    Assertions.assertFalse(tulos.yosCheckFailed)
  }

  @Test
  def palauttaaTiedonJosPaatettavienOpiskeluoikeuksienHakuEpaonnistui(): Unit = {
    Mockito
      .when(vtsClient.getValinnanTulokset(HAKU_OID, HAKEMUS_OID))
      .thenReturn(
        Right(
          objectMapper.writeValueAsString(
            ehdollinenTulos.copy(hakutoiveet =
              List(
                hakutoiveEhdollisestiHyvaksytty.copy(
                  hakukohdeOid = Some(HAKUKOHDE_OID),
                  ehdollisestiHyvaksyttavissa = Some(false)
                )
              )
            )
          )
        )
      )
    Mockito
      .when(mockKoutaService.getHakukohde(HAKUKOHDE_OID))
      .thenReturn(hakukohdeYosPiirissa)
    Mockito
      .when(mockSupaService.haePaattyvatOpiskeluOikeudet(HAKIJA_OID, HAKU_OID, HAKUKOHDE_OID))
      .thenThrow(RuntimeException())
    val tulos = vtsService.getValinnanTulokset(HAKIJA_OID, HAKU_OID, HAKEMUS_OID)
    Assertions.assertTrue(tulos.get.hakutoiveet.head.paatettavatOpiskeluOikeudet.isEmpty)
    Assertions.assertEquals(true, tulos.get.hakutoiveet.head.yosCheckFailed)
  }

  @Test
  def eiKutsuSupaaJosHakukohdeEiKuuluYosPiiriin(): Unit = {
    Mockito
      .when(vtsClient.getValinnanTulokset(HAKU_OID, HAKEMUS_OID))
      .thenReturn(
        Right(
          objectMapper.writeValueAsString(
            ehdollinenTulos.copy(hakutoiveet =
              List(
                hakutoiveEhdollisestiHyvaksytty.copy(
                  hakukohdeOid = Some(HAKUKOHDE_OID),
                  ehdollisestiHyvaksyttavissa = Some(false)
                )
              )
            )
          )
        )
      )
    Mockito
      .when(mockKoutaService.getHakukohde(HAKUKOHDE_OID))
      .thenReturn(hakukohdeYosPiirissa.copy(kuuluuYosinPiiriin = Some(false)))
    val tulos = vtsService.getValinnanTulokset(HAKIJA_OID, HAKU_OID, HAKEMUS_OID)
    Mockito.verifyNoInteractions(mockSupaService)
    Assertions.assertTrue(tulos.get.hakutoiveet.head.paatettavatOpiskeluOikeudet.isEmpty)
    Assertions.assertEquals(false, tulos.get.hakutoiveet.head.yosCheckFailed)
  }

  @Test
  def eiKutsuSupaaJosKuuluuYosinPiiriinTietoPuuttuu(): Unit = {
    Mockito
      .when(vtsClient.getValinnanTulokset(HAKU_OID, HAKEMUS_OID))
      .thenReturn(
        Right(
          objectMapper.writeValueAsString(
            ehdollinenTulos.copy(hakutoiveet =
              List(
                hakutoiveEhdollisestiHyvaksytty.copy(
                  hakukohdeOid = Some(HAKUKOHDE_OID),
                  ehdollisestiHyvaksyttavissa = Some(false)
                )
              )
            )
          )
        )
      )
    Mockito
      .when(mockKoutaService.getHakukohde(HAKUKOHDE_OID))
      .thenReturn(hakukohdeYosPiirissa.copy(kuuluuYosinPiiriin = None))
    val tulos = vtsService.getValinnanTulokset(HAKIJA_OID, HAKU_OID, HAKEMUS_OID)
    Mockito.verifyNoInteractions(mockSupaService)
    Assertions.assertTrue(tulos.get.hakutoiveet.head.paatettavatOpiskeluOikeudet.isEmpty)
    Assertions.assertEquals(false, tulos.get.hakutoiveet.head.yosCheckFailed)
  }
}
