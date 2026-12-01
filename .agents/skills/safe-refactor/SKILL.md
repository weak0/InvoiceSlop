---
name: safe-refactor
description: >-
  Test-first safe refactoring workflow (characterization testing) for extracting
  and moving code without breaking behavior. Use this skill whenever extracting
  logic out of legacy files (e.g., App.tsx, electron/main.ts, utils/), writing
  safety-net tests before moving code, and verifying identical behavior after
  relocating modules into the target architecture.
---

# Safe Test-First Refactoring (Characterization Workflow)

Follow this strict 2-gate procedure whenever isolating, extracting, or moving a piece of existing code. **Never move or rewrite logic before locking its current behavior with passing tests.**

## Prerequisites
1. Read `.agents/skills/accounting-architecture/SKILL.md` to confirm the target destination (`shared/`, `core/`, `electron/`, or `src/features/`).
2. Verify that a test runner (e.g., `vitest`) is installed in `package.json`. If no test runner exists yet, report it or set up Vitest first before starting extraction. Never claim tests passed without actually running them.

---

## Step-by-Step Procedure

### Step 1: Identify the Slice & Create a Minimal Seam
- Locate the exact target unit (function group, calculation, formatter, XML/HTML builder, service, or helper) and list all its callers.
- If the code is private/inline (e.g., inside `App.tsx` or `electron/main.ts`), apply **only** the minimal change needed to export/expose it without altering behavior.

### Step 2: Write Characterization Tests (Pin Current Behavior)
- Create a test file (`*.test.ts` / `*.test.tsx`) that tests the target's **public behavior** (inputs → outputs, return values, thrown errors, side effects via mocks).
- Cover:
  - Normal / happy-path cases (realistic Polish invoice, NIP, VAT, KSeF, date inputs),
  - Edge cases (empty strings, `0`, missing optional fields, rounding boundaries, special characters/XML escaping),
  - Error paths and invariants.
- Test observable contracts, not internal implementation details, so tests remain valid after moving the code.

### Step 3: Gate 1 — Run Tests BEFORE Refactoring
- Run the new tests:
  ```bash
  npx vitest run <path-to-test-file>
  ```
- **Hard Gate**: Every test MUST pass against the original code before moving anything.
- If a test reveals a pre-existing bug in the legacy code, document it explicitly and ask or preserve behavior per task instructions—do not silently change behavior during a pure move.

### Step 4: Move & Refactor into Target Architecture
- Move the code to its proper destination according to `accounting-architecture` (e.g., `core/modules/invoicing/domain/`, `src/lib/`, `electron/services/`).
- Clean up imports and update all callers across the codebase.
- Move the test file alongside the relocated module (or update its import path).
- **Strict Rule**: Do **not** weaken, delete, or alter test assertions to force green results after moving. Only import paths (or agreed contract updates) may change.

### Step 5: Gate 2 — Re-run Tests & Full Verification AFTER Refactoring
Run all three checks and verify every one exits with code `0`:
1. Target & full test suite:
   ```bash
   npx vitest run
   ```
2. TypeScript check:
   ```bash
   npx tsc --noEmit
   ```
3. Production build (Vite + Electron):
   ```bash
   npm run build
   ```

---

## Required Report Format

When finishing a safe refactor slice, report concisely:
1. **Extracted slice**: source file/lines → destination file.
2. **Tests added**: test file path + summary of covered cases.
3. **Gate 1 (before move)**: exact command & pass count.
4. **Changes made**: moved files + updated callers.
5. **Gate 2 (after move)**: exact results of `vitest`, `tsc --noEmit`, and `npm run build`.
