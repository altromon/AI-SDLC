# language: es
# Source: specs/product/sb-079-nominal-sca-recursive-doctor-toolchains.md
@SB-079-NOMINAL-SCA-RECURSIVE-DOCTOR-TOOLCHAINS @automated @regression @UC-079-SCA-RECURSIVE-DOCTOR-TOOLCHAINS
Característica: Ejecución nominal conforme de Recursive Multi-Ecosystem SCA Scanning and Stack-Aware Doctor Toolchains
  Escenario: Ejecución nominal conforme de Recursive Multi-Ecosystem SCA Scanning and Stack-Aware Doctor Toolchains
    Dado un repositorio y entorno conformes para UC-079-SCA-RECURSIVE-DOCTOR-TOOLCHAINS
    Cuando se ejecuta UC-079-SCA-RECURSIVE-DOCTOR-TOOLCHAINS con entradas y artefactos conformes
    Entonces la operación completa exitosamente y alcanza el estado conforme
