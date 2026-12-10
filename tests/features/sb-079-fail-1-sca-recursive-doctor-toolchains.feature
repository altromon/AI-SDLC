# language: es
# Source: specs/product/sb-079-fail-1-sca-recursive-doctor-toolchains.md
@SB-079-FAIL-1-SCA-RECURSIVE-DOCTOR-TOOLCHAINS @automated @regression @UC-079-SCA-RECURSIVE-DOCTOR-TOOLCHAINS
Característica: Rechazo determinista en Recursive Multi-Ecosystem SCA Scanning and Stack-Aware Doctor Toolchains
  Escenario: Rechazo determinista en Recursive Multi-Ecosystem SCA Scanning and Stack-Aware Doctor Toolchains
    Dado un entorno con precondición incumplida o entrada inválida para UC-079-SCA-RECURSIVE-DOCTOR-TOOLCHAINS
    Cuando se ejecuta UC-079-SCA-RECURSIVE-DOCTOR-TOOLCHAINS con una precondición incumplida o violación determinista
    Entonces la operación falla de forma determinista reportando el diagnóstico
