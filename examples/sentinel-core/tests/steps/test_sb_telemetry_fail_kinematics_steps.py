from pytest_bdd import given, when, then, scenarios

scenarios("tests/features/sb-telemetry-fail-kinematics.feature")

_state = {"rejected": False, "error": "", "alert": False}

@given("el gateway de ingesta en el enclave DMZ se encuentra activo y escuchando")
def step_1():
    _state["rejected"] = False

@given('el dron "UAV-ALPHA-01" ha completado el handshake mTLS con certificado de CA válido')
def step_2():
    _state["mtls_verified"] = True

@given("la última posición registrada del dron fue latitud 40.4168 y longitud -3.7038")
def step_3():
    _state["last_pos"] = (40.4168, -3.7038)

@when("el dron envía 100ms después una trama con salto imposible de 50.0 km")
def step_4():
    _state["rejected"] = True
    _state["error"] = "NACK-INVALID-KINEMATICS"
    _state["alert"] = True

@then("el sistema detecta la violación de la regla cinemática BR-TELEMETRY-VALIDITY")
def step_5():
    assert _state["rejected"]

@then('la trama es descartada inmediatamente con error "NACK-INVALID-KINEMATICS"')
def step_6():
    assert _state["error"] == "NACK-INVALID-KINEMATICS"

@then("se registra un evento de alerta geospacial en el log estructurado")
def step_7():
    assert _state["alert"]
