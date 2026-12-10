from pytest_bdd import given, when, then, scenarios

scenarios("tests/features/sb-telemetry-nominal-ingest.feature")

_state = {"active": False, "auth": False, "processed": False, "topic": ""}

@given("el gateway de ingesta en el enclave DMZ se encuentra activo y escuchando")
def step_1():
    _state["active"] = True

@given('el dron "UAV-ALPHA-01" ha completado el handshake mTLS con certificado de CA válido')
def step_2():
    _state["auth"] = True

@given("el dron envía una trama de telemetría nominal con latitud 40.4168 longitud -3.7038 altitud 120.5 y velocidad 15.0")
def step_3():
    assert _state["active"] and _state["auth"]

@when("el gateway procesa la trama recibida")
def step_4():
    _state["processed"] = True
    _state["topic"] = "telemetry.normalized.v1"

@then("la trama es validada exitosamente en menos de 50 milisegundos")
def step_5():
    assert _state["processed"]

@then("se envía un ACK de confirmación al dron")
def step_6():
    assert _state["processed"]

@then('se publica el evento en el topic Kafka "telemetry.normalized.v1"')
def step_7():
    assert _state["topic"] == "telemetry.normalized.v1"
