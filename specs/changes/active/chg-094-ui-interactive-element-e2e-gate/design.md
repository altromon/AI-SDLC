---
id: DSG-CHG-094-UI-INTERACTIVE-ELEMENT-E2E-GATE
type: spec-design
change-id: CHG-094-UI-INTERACTIVE-ELEMENT-E2E-GATE
title: "Diseño Técnico: Exhaustive UI interactive-element E2E coverage enforcement in Quality Gate and agent-auditor"
version: "1.1.0"
schema-version: "1.0"
handoff: "HOF-CHG-094-UI-INTERACTIVE-ELEMENT-E2E-GATE"
architecture-component: "CMP-063-UI-E2E-MODALITY-GATE"
enclave: "SEC-ENC-DMZ"
status: draft
contracts:
  - stripTestCommentsAndStrings
  - extractInteractiveUiElements
  - hasInteractiveDriverAction
  - evaluateUiComponentCoverage
  - isUiComponentTested
  - auditUiComponents
citations:
  - id: UC-063-UI-E2E-MODALITY-GATE
    digest: sha256:9883aba86e0c62a14bac56b2b15050b7aada3268dfee3b3d8a52dad3e802ce4e
    comment: Citación de use-case (Verificación determinista de pruebas UI y E2E por modalidad (Web Playwright, Desktop FlaUI, Consola CLI/TUI y Mobile) en el Quality Gate)
  - id: FR-063-UI-E2E-MODALITY-GATE-001
    digest: sha256:0eef226d8136855f101908d6ecc4302d14ee0dee711b250b205ae60274835e62
    comment: Artefacto derivado de UC-063-UI-E2E-MODALITY-GATE
  - id: CMP-063-UI-E2E-MODALITY-GATE
    digest: sha256:3a636075ec06a93c90ad5e59dcbfa92c424449193e5b64d498536f2fac3ff56d
    comment: Componente arquitectónico del gate determinista políglota de pruebas UI y E2E por modalidad
pdac-scope: cited
---

# Diseño Técnico: CHG-094-UI-INTERACTIVE-ELEMENT-E2E-GATE

## 1. Mapeo Arquitectónico, Diseño Modular y Enclave Zero Trust
Extiende `CMP-063-UI-E2E-MODALITY-GATE` dentro de `CMP-CORE` (`@aisdlc/core`, enclave `SEC-ENC-DMZ`) siguiendo **Modular & Hexagonal Architecture (Ports & Adapters)** y **Simplicity First (YAGNI)**, sin dependencias externas nuevas y sin cambios de versión SemVer.

### Parte 1 — Gate Determinista de Elementos UI Interactivos en `@aisdlc/core`

1. **Tipos de Dominio (`packages/core/src/types/index.ts`)**:
   - Añadir `verify_ui_interactive_elements?: boolean;` a `QualityPolicy`.
   - Añadir `verifyUiInteractiveElements?: boolean;` a `QualityGateOptions`.
   - Definir `InteractiveUiElementGroup` e `InteractiveUiElementSummary`:
     ```ts
     export interface InteractiveUiElementGroup {
       primaryId: string;
       aliases: string[];
     }

     export interface InteractiveUiElementSummary {
       interactiveCount: number;
       elementIds: string[];
       elementGroups: InteractiveUiElementGroup[];
     }
     ```
   - Extender `UntestedUiComponentItem` con campos diagnósticos opcionales (manteniendo `{ file, componentName }` puro cuando falta el test por completo para preservar retrocompatibilidad):
     ```ts
     export interface UntestedUiComponentItem {
       file: string;
       componentName: string;
       interactiveElementCount?: number;
       missingInteractiveActions?: boolean;
       untestedElements?: string[];
     }
     ```

2. **Extracción Estática de Elementos Interactivos y Detección de Acciones E2E (`packages/core/src/verifiers/test-discovery.ts`)**:
   - **Limpieza de comentarios de marcado (`stripUiMarkupComments(content: string): string`)**:
     - Escáner lineal $O(n)$ que elimina comentarios Razor (`@* ... *@`), HTML/XML (`<!-- ... -->`), bloque (`/* ... */`, cubriendo JSX `{/* ... */}`) y línea (`// ...`, preservando literales entrecomillados y URLs `http://`/`https://`), evitando ReDoS y falsos positivos por controles o JSX comentados.
   - **Limpieza de comentarios y literales de cadena en tests (`stripTestCommentsAndStrings(content: string): string`)**:
     - Escáner lineal $O(n)$ que elimina todos los comentarios (igual que `stripTestComments`) y reemplaza los literales de cadena entrecomillados (`'...'`, `"..."`, `` `...` ``, `@"..."`) por `""`, neutralizando ataques de *string-literal spoofing* (p. ej. `const fake = ".click()";` o `expect(".ClickAsync(").toBeTruthy();`) mientras preserva claves YAML sin comillas (`tapOn:`, `inputText:`) en flujos Maestro de `mobile`.
   - **Escáner lineal de etiquetas de apertura (`extractOpeningTags(content: string): string[]`)**:
     - Recorre el contenido limpio en $O(n)$ respetando:
       1. Profundidad de llaves `{ ... }` (y comillas `'`, `"`, `` ` `` dentro de llaves) para que `>` dentro de funciones flecha JSX (`onClick={() => submit()}`) o expresiones (`disabled={count > 0}`) jamás trunque la etiqueta.
       2. Comillas (`"` y `'`) en valores de atributos.
       3. Rechazo de `<TagName` cuando va inmediatamente precedido por `[A-Za-z0-9_$]`, eliminando falsos positivos en genéricos TypeScript/C# (`Array<Button>`, `List<Select>`, `Map<string, Modal>`).
       4. Ignora etiquetas de cierre `</...>`, declaraciones `<!...>` y directivas `<?...>`.
   - **Clasificación de etiquetas interactivas (`isInteractiveOpeningTag(tag: string): boolean`)**:
     - **HTML / JSX / Vue / Svelte nativo (case-insensitive)**: `button`, `input`, `select`, `textarea`, `form`, y `a` con atributo `href`.
     - **Blazor / BootstrapBlazor / librerías de componentes y XAML / Desktop (estrictamente case-sensitive / PascalCase)**: `EditForm`, `InputText`, `InputNumber`, `InputSelect`, `InputCheckbox`, `InputDate`, `Button`, `BootstrapInput`, `Select`, `Checkbox`, `Switch`, `Modal`, `Table`, `Tab`, `Dropdown`, `Pagination`, `DateTimePicker`, `AutoComplete`, `Search`, `TextBox`, `ComboBox`, `CheckBox`, `ToggleButton`, `RadioButton`, `Slider`, `MenuItem`, `DataGrid`. Al exigir coincidencia sensible a mayúsculas para controles de librería, un `<table>` HTML de solo visualización no se clasifica erróneamente como componente interactivo `<Table>`.
     - **Bindings de eventos interactivos en cualquier etiqueta**: `@onclick`, `@onchange`, `@oninput`, `@onsubmit`, `onClick`, `onChange`, `onInput`, `onSubmit`, `@click`, `v-on:click`, `on:click`.
   - **Filtrado de atributos dinámicos (`isDynamicAttributeValue(attrName: string, value: string): boolean`)**:
     - Descarta cualquier valor que contenga `{`, `}`, `$`, `{{`, `${`, o interpolación Razor en inicio o mitad de cadena (`/(?:^|[^A-Za-z0-9._%+-])@(?:[A-Za-z_(])/`). Para identificadores técnicos (`data-testid`, `id`, `name`, `x:Name`, `AutomationProperties.AutomationId`), descarta además cualquier valor que contenga `@` (p. ej. `delete-@item.Id` o `row-@i`).
   - **Extracción de grupos de alias verificables por elemento (`extractTestableElementGroup(tag: string): InteractiveUiElementGroup | null`)**:
     - Extrae los valores estáticos (no dinámicos) presentes en la etiqueta siguiendo el orden de precedencia canónico:
       `data-testid` > `id` > `AutomationProperties.AutomationId` > `x:Name` > `name` > `aria-label`.
     - Deduplica los valores preservando la precedencia, asigna `primaryId = aliases[0]` y retorna `{ primaryId, aliases }` (o `null` si la etiqueta no declara ningún identificador estático).
   - **`extractInteractiveUiElements(content: string): InteractiveUiElementSummary`**:
     - Aplica `stripUiMarkupComments(content)` $\rightarrow$ `extractOpeningTags()` $\rightarrow$ filtra con `isInteractiveOpeningTag()`, contabiliza `interactiveCount`, recopila los grupos con `extractTestableElementGroup()` (deduplicando/fusionando por `primaryId` en orden determinista) y deriva `elementIds = elementGroups.map((g) => g.primaryId)`.
   - **Acciones reales del driver E2E por modalidad (`INTERACTIVE_DRIVER_ACTIONS` & `hasInteractiveDriverAction(content: string, modality: UiModality): boolean`)**:
     - Evalúa `INTERACTIVE_DRIVER_ACTIONS[modality]` sobre `stripTestCommentsAndStrings(content)` para neutralizar invocaciones falsas dentro de comentarios o literales de cadena en todas las modalidades de código (`web`, `desktop`, `console` y tests de código `mobile`), preservando al mismo tiempo claves YAML sin comillas (`tapOn:`, `inputText:`) para Maestro en `mobile`:
       * `web`: `.click(`, `.ClickAsync(`, `.fill(`, `.FillAsync(`, `.type(`, `.TypeAsync(`, `.press(`, `.PressAsync(`, `.selectOption(`, `.SelectOptionAsync(`, `.select_option(`, `.check(`, `.CheckAsync(`, `.uncheck(`, `.UncheckAsync(`, `.clear(`, `.ClearAsync(`, `.tap(`, `.TapAsync(`, `.dblclick(`, `.DblClickAsync(`, `.hover(`, `.HoverAsync(`, `.trigger(`, `fireEvent.`, `userEvent.`, `.Click(`, `.Change(`, `.Input(`, `.Submit(`.
       * `desktop`: `.Invoke(`, `.Click(`, `.DoubleClick(`, `.Enter(`, `.SetText(`, `.SendKeys(`, `.Select(`, `.Toggle(`, `.Check(`, `.Uncheck(`, `.RaiseEvent(`.
       * `console`: `spawn(`, `spawnSync(`, `execFile(`, `execFileSync(`, `execSync(`, `CommandAppTester`, `.Run(`, `.Invoke(`, `.invoke(`, `.write(`, `sendKeys(`.
       * `mobile`: `.tap(`, `.enterText(`, `.drag(`, `.longPress(`, `.perform(click(`, `.perform(typeText(`, `.performClick(`, `.performTextInput(`, `tapOn:`, `inputText:`, `.typeText(`, `.multiTap(`.
   - **Coincidencia de identificadores con límites de token (`matchesElementIdentifier(cleanedTestContent: string, alias: string): boolean`)**:
     - Comprueba `new RegExp('(?<![A-Za-z0-9_-])' + escapeRegexChars(alias) + '(?![A-Za-z0-9_-])').test(cleanedTestContent)` en lugar de `.includes()`, evitando que un identificador corto como `save` coincida falsamente con `save-draft` o `autosave`.

3. **Integración en el Motor del Quality Gate (`packages/core/src/verifiers/quality-gate.ts` y `packages/core/src/index.ts`)**:
   - `createDefaultQualityPolicy()`: añade `verify_ui_interactive_elements: true`.
   - `applyTestEnforcement(policy, raw)`: lee `verify_ui_interactive_elements` booleano desde `quality-policy.yaml`.
   - `evaluateUiComponentCoverage(...)`: función modular ($\le 40$ LOC, CC $\le 10$):
     1. Filtra los tests UI/E2E coincidentes con `componentName` (referencia en cuerpo limpio `stripTestComments`) y firma de driver (`hasModalityDriverSignature` cuando `verifyDriver` está activo).
     2. Si no existe ningún test coincidente, retorna `{ tested: false }` $\rightarrow$ `auditUiComponents` emite `{ file, componentName }`.
     3. Si `verifyInteractive` está activo y `componentContent` está disponible, ejecuta `extractInteractiveUiElements(componentContent)`.
     4. Si `interactiveCount === 0`, retorna `{ tested: true }` (100% retrocompatible con componentes de solo visualización y fixtures existentes).
     5. Si `interactiveCount >= 1`:
        - Verifica si al menos un test coincidente satisface `hasInteractiveDriverAction(testContent, modality)`. Si ninguno lo satisface, marca `missingInteractiveActions: true`.
        - Para cada grupo `{ primaryId, aliases }` en `elementGroups`, considera el control cubierto si **al menos un** alias en `aliases` cumple `matchesElementIdentifier(cleanedTest, alias)` en alguno de los tests coincidentes. Si ningún alias coincide, añade únicamente `primaryId` a `untestedElements`.
        - Si `missingInteractiveActions` es `true` o `untestedElements.length > 0`, retorna `{ tested: false, interactiveElementCount, missingInteractiveActions, untestedElements }`.
   - `isUiComponentTested(...)`: mantiene intactos sus 4 parámetros existentes y acepta un 5º parámetro opcional `options?: { componentContent?: string; verifyInteractiveElements?: boolean }` delegando en `evaluateUiComponentCoverage()`.
   - `auditUiComponents(rootDir, policy, verifyDriverOverride?, verifyInteractiveOverride?)`: lee el contenido del componente y construye `UntestedUiComponentItem` con los campos diagnósticos solo cuando existan carencias de cobertura interactiva.
   - `verifyQualityGate(options)`: pasa `options.verifyUiDriverSignatures, options.verifyUiInteractiveElements` a `auditUiComponents(...)` sin incrementar el número de líneas ($\le 40$ LOC).
   - `packages/core/src/index.ts`: re-exporta `InteractiveUiElementGroup`, `InteractiveUiElementSummary`, `INTERACTIVE_DRIVER_ACTIONS`, `stripUiMarkupComments`, `stripTestCommentsAndStrings`, `extractOpeningTags`, `isInteractiveOpeningTag`, `isDynamicAttributeValue`, `extractTestableElementGroup`, `extractInteractiveUiElements`, `hasInteractiveDriverAction`, `matchesElementIdentifier` y `evaluateUiComponentCoverage`.

### Parte 2 — Endurecimiento de Directivas Bloqueantes en `agent-auditor`
- En `packages/core/src/init/agent-templates.ts` (`SPECIALIZED_AGENT_TEMPLATES` $\rightarrow$ `agent-auditor`) y `process/09_agent_protocols.md` (`### 9. agent-auditor`):
  - Reforzar la directiva **1:1 Method Unit Test & UI Component Test Enforcement** para exigir explícitamente que `agent-auditor` inspeccione **cada control interactivo** de cada componente UI (botones, campos de texto, selectores, formularios, modales, tablas, pestañas, desplegables, interruptores y controles desktop/mobile) y emita `[BLOCKING_DEFECT]` ante:
    1. Tests *smoke* de solo navegación/renderizado (p. ej., `GotoAsync` / render sin acciones interactivas reales del driver).
    2. Cualquier control interactivo que carezca de aserciones E2E de **Happy Path**, **Sad Path** y **Boundary Values**.
    3. Cualquier componente UI que omita la verificación E2E de los **4 estados UI** (`Loading`, `Empty`, `Error`, `Nominal`).
- Sincronizar la definición actualizada en todos los artefactos nativos de IDE (`.agent/agents/agent-auditor.md`, `.claude/agents/agent-auditor.md`, `.claude/skills/agent-auditor/SKILL.md`, `.cursor/rules/agent-auditor.mdc`, `.github/agents/agent-auditor.agent.md`) preservando paridad exacta con `packages/core/tests/agent-native-configs-drift.spec.ts`.

### Diagrama de Flujo (Mermaid)
```mermaid
flowchart TD
    A["auditUiComponents()"] --> B["Find matching UI/E2E tests (body ref + driver signature)"]
    B -->|No matching test| C["Emit { file, componentName }"]
    B -->|Matching tests found| D{"verify_ui_interactive_elements?"}
    D -->|false| E["PASS"]
    D -->|true| F["extractInteractiveUiElements(componentContent)"]
    F -->|interactiveCount == 0| E
    F -->|interactiveCount >= 1| G["Check hasInteractiveDriverAction() (comment+string stripped) & any alias per elementGroup (boundary-aware)"]
    G -->|All covered| E
    G -->|Smoke-only OR uncovered group| H["Emit UntestedUiComponentItem with missingInteractiveActions / untestedElements (primaryId)"]
```

---

## 2. Contratos de Datos e Interfaces

```ts
// packages/core/src/types/index.ts
export interface InteractiveUiElementGroup {
  primaryId: string;
  aliases: string[];
}

export interface InteractiveUiElementSummary {
  interactiveCount: number;
  elementIds: string[];
  elementGroups: InteractiveUiElementGroup[];
}

export interface UntestedUiComponentItem {
  file: string;
  componentName: string;
  interactiveElementCount?: number;
  missingInteractiveActions?: boolean;
  untestedElements?: string[];
}

// packages/core/src/verifiers/test-discovery.ts
export const INTERACTIVE_DRIVER_ACTIONS: Readonly<Record<UiModality, RegExp>>;
export function stripUiMarkupComments(content: string): string;
export function stripTestCommentsAndStrings(content: string): string;
export function extractOpeningTags(content: string): string[];
export function isInteractiveOpeningTag(tag: string): boolean;
export function isDynamicAttributeValue(attrName: string, value: string): boolean;
export function extractTestableElementGroup(tag: string): InteractiveUiElementGroup | null;
export function extractInteractiveUiElements(content: string): InteractiveUiElementSummary;
export function hasInteractiveDriverAction(content: string, modality: UiModality): boolean;
export function matchesElementIdentifier(cleanedTestContent: string, alias: string): boolean;

// packages/core/src/verifiers/quality-gate.ts
export interface UiComponentCoverageEvaluation {
  tested: boolean;
  interactiveElementCount?: number;
  missingInteractiveActions?: boolean;
  untestedElements?: string[];
}

export function evaluateUiComponentCoverage(
  componentName: string,
  uiTests: Array<{ relPath: string; content: string }>,
  modality?: UiModality | null,
  verifyDriverSignatures?: boolean,
  options?: { componentContent?: string; verifyInteractiveElements?: boolean }
): UiComponentCoverageEvaluation;

export function isUiComponentTested(
  componentName: string,
  uiTests: Array<{ relPath: string; content: string }>,
  modality?: UiModality | null,
  verifyDriverSignatures?: boolean,
  options?: { componentContent?: string; verifyInteractiveElements?: boolean }
): boolean;

export function auditUiComponents(
  rootDir: string,
  policy: QualityPolicy,
  verifyDriverOverride?: boolean,
  verifyInteractiveOverride?: boolean
): UntestedUiComponentItem[];
```

---

## 3. Protocolos de Manejo de Errores y Mitigación
- **Resistencia a ReDoS y marcado malformado**: `stripUiMarkupComments`, `stripTestCommentsAndStrings` y `extractOpeningTags` operan en tiempo lineal $O(n)$ sin cuantificadores anidados vulnerables a backtracking catastrófico. Etiquetas sin cierre o archivos vacíos retornan `{ interactiveCount: 0, elementIds: [], elementGroups: [] }` de forma segura.
- **Anti-bypass por comentarios y literales de cadena (`ADV-CHG-094-001`)**: `hasInteractiveDriverAction()` evalúa sobre `stripTestCommentsAndStrings(content)`, bloqueando acciones comentadas o falsificadas dentro de literales de cadena (`".click("`, `".ClickAsync("`).
- **Prevención de falsos positivos y negativos (`ADV-CHG-094-002`, `ADV-CHG-094-003`, `ADV-CHG-094-004`)**:
  - Los grupos de alias por elemento permiten que un test referencie cualquiera de los identificadores estáticos del control (`data-testid`, `id`, `AutomationProperties.AutomationId`, `x:Name`, `name`, `aria-label`).
  - El seguimiento de profundidad de llaves `{ ... }` evita truncar etiquetas JSX con `=>`, el chequeo de prefijo descarta genéricos `Array<Button>`/`List<Select>`, y la sensibilidad a mayúsculas evita clasificar `<table>` HTML como `<Table>`.
  - La detección de `@` en interpolaciones Razor y la coincidencia con límites `(?<![A-Za-z0-9_-])...(?![A-Za-z0-9_-])` previenen falsos positivos por expresiones dinámicas y falsos negativos por subcadenas.
- **Cobertura unitaria 1:1 (`require_function_unit_tests: true`)**: Toda función auxiliar exportada o de nivel superior añadida en `test-discovery.ts` y `quality-gate.ts` cuenta con pruebas unitarias directas en `packages/core/tests/ui-e2e-modality-gate.spec.ts`.
- **Lectura segura de archivos**: Si un archivo de componente no puede leerse en disco, `auditUiComponents()` degrada de forma determinista a contenido vacío (`''`) sin lanzar excepciones no controladas.

---

## 4. Conformidad con la Política de Licencias (`license-policy.yaml`)
- Cero dependencias externas nuevas; 100% TypeScript nativo y módulos integrados de Node.js.

---

## 5. Historial de Revisiones

| Versión | Fecha | Autor | Descripción del Cambio | Referencia |
| :--- | :--- | :--- | :--- | :--- |
| **1.0.0** | 2026-12-16 | agent-system-architect | Diseño técnico inicial del gate determinista de elementos UI interactivos y endurecimiento de `agent-auditor` | CHG-094-UI-INTERACTIVE-ELEMENT-E2E-GATE |
| **1.1.0** | 2026-12-16 | agent-system-architect | Remediación Checkpoint 1 Ronda 1: `stripTestCommentsAndStrings` (`ADV-CHG-094-001`), grupos de alias por elemento (`ADV-CHG-094-002`), escáner JSX con llaves/genéricos/PascalCase (`ADV-CHG-094-003`), interpolación Razor mid-string y coincidencia con límites (`ADV-CHG-094-004`), y pruebas unitarias 1:1 para helpers | CHG-094-UI-INTERACTIVE-ELEMENT-E2E-GATE |
