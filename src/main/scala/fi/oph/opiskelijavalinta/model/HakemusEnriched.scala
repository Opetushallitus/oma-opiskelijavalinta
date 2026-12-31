package fi.oph.opiskelijavalinta.model

case class HakemusEnriched(
  oid: String,
  haku: Option[HakuEnriched],
  hakukohteet: List[HakukohdeEnriched],
  ohjausparametrit: Option[Ohjausparametrit],
  secret: String,
  submitted: String,
  hakemuksenTulokset: List[HakutoiveenTulosEnriched],
  processing: Boolean,
  paymentState: Option[Maksutila],
  paymentDueDate: Option[String],
  paymentSum: Option[String],
  paymentLink: Option[String],
  formName: TranslatedName,
  tuloskirjeModified: Option[Long],
  enrichmentFailed: Boolean = false,
  vtsFailed: Boolean = false
)

// sessioMuokkaus kertoo käyttöliittymälle, avataanko hakemus hakemuspalvelussa kirjautumisella vai salaisuudella.
case class HakemuksetEnriched(
  current: Seq[HakemusEnriched],
  old: Seq[HakemusEnriched],
  sessioMuokkaus: Boolean = false
)
