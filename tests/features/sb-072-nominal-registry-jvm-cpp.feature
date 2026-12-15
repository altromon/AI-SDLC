# language: es
# Source: specs/product/sb-072-nominal-registry-jvm-cpp.md
@SB-072-NOMINAL-REGISTRY-JVM-CPP @automated @regression @UC-072-POLYGLOT-REGISTRY-BDD-JVM-CPP @BR-SPEC-TRACEABILITY-INVARIANT
Característica: Resolución unificada JVM y C/C++ y prioridad de manifiesto primario
  Escenario: Resolución unificada JVM y C/C++ y prioridad de manifiesto primario
    Dado el registro unificado POLYGLOT_LANGUAGE_REGISTRY en @aisdlc/core
    Y proyectos con pom.xml, build.gradle(.kts), CMakeLists.txt o manifiesto primario en src/ junto a requirements.txt en raíz
    Cuando se ejecutan detectDefaultScaffoldLanguage, normalizeScaffoldLanguage y el resolvedor BDD
    Entonces kotlin se normaliza a kt y se soportan *Steps.java, *Steps.kt, *_steps.c y *_steps.cpp con licencias MIT y BSL-1.0
    Y el manifiesto primario en src/ prevalece sobre archivos auxiliares en la raíz
