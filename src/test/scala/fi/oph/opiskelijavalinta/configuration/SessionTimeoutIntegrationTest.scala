package fi.oph.opiskelijavalinta.configuration

import fi.oph.opiskelijavalinta.BaseIntegrationTest
import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Test
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.session.{Session, SessionRepository}

import java.time.Duration

class SessionTimeoutIntegrationTest extends BaseIntegrationTest {

  @Autowired val sessionRepository: SessionRepository[? <: Session] = null

  @Test
  def usesConfiguredSessionTimeoutInsteadOfSpringSessionDefault(): Unit =
    assertEquals(Duration.ofHours(4), sessionRepository.createSession().getMaxInactiveInterval)
}
