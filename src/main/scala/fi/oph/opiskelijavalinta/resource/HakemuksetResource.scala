package fi.oph.opiskelijavalinta.resource

import fi.oph.opiskelijavalinta.resource.ApiConstants.HAKEMUKSET_PATH
import fi.oph.opiskelijavalinta.model.{HakemuksetEnriched, HakemusEnriched, PaatettavaOpiskeluOikeus}
import fi.oph.opiskelijavalinta.security.{AuditLog, AuditOperation}
import fi.oph.opiskelijavalinta.service.{AuthorizationService, HakemuksetService, VTSService}
import fi.oph.opiskelijavalinta.util.{LogHakemus, LogPaatettavatOpiskeluOikeudet, LogUtil}
import jakarta.servlet.http.HttpServletRequest
import org.slf4j.{Logger, LoggerFactory}
import org.springframework.beans.factory.annotation.{Autowired, Value}
import org.springframework.http.ResponseEntity
import org.springframework.web.bind.annotation.{GetMapping, RequestMapping, RestController}

@RequestMapping(path = Array(HAKEMUKSET_PATH))
@RestController
class HakemuksetResource @Autowired (
  hakemuksetService: HakemuksetService,
  authorizationService: AuthorizationService,
  vtsService: VTSService
) {

  val LOG: Logger = LoggerFactory.getLogger(classOf[HakemuksetResource]);

  // Kun kytkin on päällä (oletus), Suomi.fi- tai eIDAS-kirjautunut avaa hakemuksen hakemuspalvelussa
  // kirjautumisellaan. Muuten ja linkillä tunnistautuneelle muokkauslinkki käyttää salaisuutta. Kytkimellä voidaan
  // palata salaisuuslinkkiin ilman uutta julkaisua, jos hakemuspalvelun istuntopohjainen avaus perutaan.
  @Value("${oma-opiskelijavalinta.sessiomuokkaus:true}")
  val sessioMuokkausEnabled: Boolean = true

  @GetMapping(path = Array(""))
  def response(request: HttpServletRequest): ResponseEntity[HakemuksetEnriched] = {
    val personOid: Option[String] = authorizationService.getPersonOid
    val linkUser                  = authorizationService.hasLinkUserRole
    var hakemukset                = personOid match {
      case None =>
        LOG.info(s"Oppilasnumeroa ei löydy, palautetaan tyhjä hakemuslistaus")
        HakemuksetEnriched(Seq.empty, Seq.empty)
      case Some(oppilasnumero) =>
        LOG.info(s"Haetaan hakemukset${if (linkUser) " linkillä tunnistautuneelle" else ""} oppijalle: $oppilasnumero")
        hakemuksetService.getHakemukset(oppilasnumero)
    }
    AuditLog.log(
      request,
      Map(
        "paatettavatopiskeluoikeudet" -> hakemukset.current
          .map(h => LogPaatettavatOpiskeluOikeudet(h).toString)
          .foldLeft("")((a, b) => String.join("\n", a, b))
      ),
      AuditOperation.HaeHakemukset,
      None
    )
    if (linkUser) {
      val hakemusOid      = authorizationService.getHakemusOidFromLinkUser
      val masterOid       = authorizationService.getMasterOidOrPersonOid.get
      val currentFiltered = hakemukset.current
        .filter(h => h.oid.equals(hakemusOid.getOrElse("")))
        .map(h => mapTuloksetWithJwtsForLinkUser(h, masterOid))
      val oldFiltered = hakemukset.old.filter(h => h.oid.equals(hakemusOid.getOrElse("")))
      hakemukset = HakemuksetEnriched(currentFiltered, oldFiltered)
    }
    LOG.info(
      s"Haettu hakemukset valinnan tila tiedoilla: ${(hakemukset.current ++ hakemukset.old).map(h => LogHakemus(h.oid, h.hakemuksenTulokset.map(LogUtil.toValintaTulos)).toString).foldLeft("")((a, b) => String.join("\n", a, b))}"
    )
    ResponseEntity.ok(hakemukset.copy(sessioMuokkaus = sessioMuokkausEnabled && !linkUser))
  }

  private def mapTuloksetWithJwtsForLinkUser(hakemus: HakemusEnriched, hakijaOid: String): HakemusEnriched = {
    hakemus.copy(hakemuksenTulokset =
      hakemus.hakemuksenTulokset.map(ht => vtsService.addJwtsForLinkUserIfNecessary(hakijaOid, ht))
    )
  }

}
