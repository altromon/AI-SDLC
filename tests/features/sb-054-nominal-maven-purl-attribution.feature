# language: es
# Source: specs/product/sb-054-nominal-maven-purl-attribution.md
@SB-054-NOMINAL-MAVEN-PURL-ATTRIBUTION @automated @regression @UC-054-SCA-MAVEN-LICENSE-PURL-FIX @BR-SCA-LICENSE-ATTRIBUTION-INTEGRITY
Característica: Atribución sin herencia raíz Maven y PURL por ecosistema en SBOM
  Escenario: Atribución sin herencia raíz Maven y PURL por ecosistema en SBOM
    Dado un proyecto Maven con licencia raíz Apache-2.0 y dependencias de ecosistemas conocidos con vulnerabilidades
    Cuando se ejecuta el escaneo SCA y se genera el SBOM CycloneDX
    Entonces ninguna dependencia hereda la licencia del proyecto raíz ni acepta comentarios XML como licencia
    Y cada vulnerabilities[].affects[].ref coincide con el PURL codificado del ecosistema real del componente
