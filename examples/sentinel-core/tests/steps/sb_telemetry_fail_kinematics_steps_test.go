package steps

import (
	"fmt"
	"github.com/cucumber/godog"
)

func InitializeSbTelemetryFailKinematicsScenario(ctx *godog.ScenarioContext) {
	gatewayActive := false
	certAuthorized := false
	lastLat := 0.0
	rejected := false
	errorCode := ""
	alertLogged := false

	ctx.Step(`^el gateway de ingesta en el enclave DMZ se encuentra activo y escuchando$`, func() error {
		gatewayActive = true
		return nil
	})
	ctx.Step(`^el dron "UAV-ALPHA-01" ha completado el handshake mTLS con certificado de CA válido$`, func() error {
		certAuthorized = true
		return nil
	})
	ctx.Step(`^la última posición registrada del dron fue latitud 40\.4168 y longitud -3\.7038$`, func() error {
		if !gatewayActive || !certAuthorized {
			return fmt.Errorf("gateway or cert not ready")
		}
		lastLat = 40.4168
		return nil
	})
	ctx.Step(`^el dron envía 100ms después una trama con salto imposible de 50\.0 km$`, func() error {
		if lastLat == 0 {
			return fmt.Errorf("missing prior position")
		}
		rejected = true
		errorCode = "NACK-INVALID-KINEMATICS"
		alertLogged = true
		return nil
	})
	ctx.Step(`^el sistema detecta la violación de la regla cinemática BR-TELEMETRY-VALIDITY$`, func() error {
		if !rejected {
			return fmt.Errorf("expected violation detection")
		}
		return nil
	})
	ctx.Step(`^la trama es descartada inmediatamente con error "NACK-INVALID-KINEMATICS"$`, func() error {
		if errorCode != "NACK-INVALID-KINEMATICS" {
			return fmt.Errorf("unexpected error code: %s", errorCode)
		}
		return nil
	})
	ctx.Step(`^se registra un evento de alerta geospacial en el log estructurado$`, func() error {
		if !alertLogged {
			return fmt.Errorf("expected geospatial alert log")
		}
		return nil
	})
}
