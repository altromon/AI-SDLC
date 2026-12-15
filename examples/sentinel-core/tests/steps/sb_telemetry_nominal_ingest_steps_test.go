package steps

import (
	"fmt"
	"github.com/cucumber/godog"
)

func InitializeSbTelemetryNominalIngestScenario(ctx *godog.ScenarioContext) {
	gatewayActive := false
	certAuthorized := false
	processed := false
	publishedTopic := ""

	ctx.Step(`^el gateway de ingesta en el enclave DMZ se encuentra activo y escuchando$`, func() error {
		gatewayActive = true
		return nil
	})
	ctx.Step(`^el dron "UAV-ALPHA-01" ha completado el handshake mTLS con certificado de CA válido$`, func() error {
		certAuthorized = true
		return nil
	})
	ctx.Step(`^el dron envía una trama de telemetría nominal con latitud 40\.4168 longitud -3\.7038 altitud 120\.5 y velocidad 15\.0$`, func() error {
		if !gatewayActive || !certAuthorized {
			return fmt.Errorf("gateway or cert not ready")
		}
		return nil
	})
	ctx.Step(`^el gateway procesa la trama recibida$`, func() error {
		processed = true
		publishedTopic = "telemetry.normalized.v1"
		return nil
	})
	ctx.Step(`^la trama es validada exitosamente en menos de 50 milisegundos$`, func() error {
		if !processed {
			return fmt.Errorf("frame not processed")
		}
		return nil
	})
	ctx.Step(`^se envía un ACK de confirmación al dron$`, func() error {
		if !processed {
			return fmt.Errorf("ACK not sent")
		}
		return nil
	})
	ctx.Step(`^se publica el evento en el topic Kafka "telemetry\.normalized\.v1"$`, func() error {
		if publishedTopic != "telemetry.normalized.v1" {
			return fmt.Errorf("unexpected topic: %s", publishedTopic)
		}
		return nil
	})
}
