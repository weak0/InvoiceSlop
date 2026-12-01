---
name: accounting-architecture
description: >-
  Architectural blueprint, coding standards, and implementation workflow for building
  and refactoring InvoiceSlop into a full-fledged Electron + React + TypeScript
  accounting application. Use this skill whenever designing new features, creating
  modules, refactoring existing code, adding IPC channels, implementing accounting
  or KSeF/tax logic, or reviewing code structure.
---

# Accounting Application Architecture (Pragmatic Modular Monolith)

This project follows a **Pragmatic Modular Monolith** combining:
- **Domain-Driven Design (DDD) + Clean Architecture** in the backend core (`core/`),
- **Typed IPC & Composition Root** in Electron (`shared/` + `electron/`),
- **Feature-Based (Vertical Slices) UI** in React + Tailwind (`src/`).

---

## 1. High-Level Structure & Dependency Direction

Dependencies must strictly point **inward** toward `core/` and `shared/`:

```text
src/ (React + Tailwind UI) ──▶ shared/ (IPC contracts & DTOs) ◀── electron/ (IPC, OS, DI)
                                                                       │
                                                                       ▼
                                                        core/ (Pure Accounting Domain)
```

```text
shared/
  types.ts                      # Shared DTOs & domain primitives serialized across IPC
  defaults.ts                   # Single source of truth for default settings & constants
  ipc.ts                        # Channel names, ElectronAPI interface, IpcResult<T>

core/                           # Pure TypeScript (NO React, NO Electron imports in domain/app)
  kernel/                       # Shared Value Objects: Money, Nip, VatRate, TaxPeriod
  modules/
    invoicing/                  # Sales invoices, corrections, numbering, FA(3) XML
      domain/                   # Entities, invariants, pure calculators, XML builders
      application/              # Use Cases + Port interfaces (repositories, gateways)
      infrastructure/           # Concrete adapters (JSON today -> SQLite tomorrow)
    expenses/                   # Purchase/cost invoices (KSeF & manual), cost categories
    contractors/                # Contractors + NIP lookup port (GUS BIR1 / MF White List)
    ksef/                       # KSeF API v2 auth, crypto, session & invoice sync
    tax/                        # VAT registers, KPiR / lump-sum, PIT/ZUS, JPK_V7
    payments/                   # Settlements, payment statuses, bank imports
    settings/                   # Lean module for seller/company configuration (no over-engineering)

electron/                       # Runtime shell & Composition Root
  main.ts                       # App lifecycle, --profile isolation, window creation, DI wiring
  preload.ts                    # Thin contextBridge implementing ElectronAPI from shared/ipc.ts
  ipc/                          # Thin IPC controllers delegating to core Use Cases
  services/                     # Native OS services (PDF printToPDF, save dialogs, safeStorage)

src/                            # Thin Presentation Layer (React + Tailwind)
  App.tsx                       # App shell only (~80-120 lines): layout, nav, banners, routing
  platform/                     # Single Platform Adapter (Electron IPC vs Web dev fallback)
  store/                        # Client UI/cache state (Zustand or Context)
  lib/                          # Pure UI helpers (dates, display formatting, polishWords)
  components/
    layout/                     # TopNavbar, Sidebar, StatusBanner
    ui/                         # Reusable Tailwind primitives (Modal, Button, Card, CopyButton)
  features/                     # Vertical slices mirroring business domains
    invoicing/                  # Editor sections, Live A4 Preview, KSeF workflow & modals
    invoice-history/            # Issued invoices list, filtering, actions
    expenses/                   # Received KSeF costs & expense management
    contractors/                # Contractor book & NIP lookup UI
    tax/                        # Registers & tax summaries
    settings/                   # Seller, bank, GUS & KSeF configuration UI
```

---

## 2. Backend Core Rules (`core/` — Pragmatic DDD & Clean Architecture)

### Layer Responsibilities
1. **`domain/` (Zero external dependencies)**
   - Contains entities, Value Objects, calculators, validators, and document generators (FA(3) XML, JPK).
   - **Never** import `react`, `electron`, `fs`, `better-sqlite3`, or perform `fetch` calls.
   - Enforce business invariants inside domain functions/entities (e.g., an invoice with status `sent_to_ksef` is immutable — modifications must produce a correction invoice).
2. **`application/` (Use Cases & Ports)**
   - One clear Use Case per user action: `IssueInvoice`, `DuplicateInvoice`, `CreateCorrectionInvoice`, `SendInvoiceToKsef`, `SyncKsefCosts`, `LookupContractorByNip`.
   - Define **Ports** (TypeScript interfaces) for external needs: `InvoiceRepository`, `KsefGateway`, `NipLookupGateway`, `Clock`, `IdGenerator`.
   - Orchestrate domain rules + repository calls without knowing whether storage is JSON or SQLite.
3. **`infrastructure/` (Adapters)**
   - Implements Ports (`JsonInvoiceRepository`, `SqliteInvoiceRepository`, `KsefV2Gateway`, `GusBir1Client`, `MfWhiteListClient`).
   - Isolates third-party schemas, SOAP/REST details, and database queries.

### Accounting-Specific Domain Rules
- **Money arithmetic**: Represent monetary amounts as **integer minor units (grosze)** via a `Money` Value Object (`{ amountGrosze: number; currency: CurrencyCode }`) or explicit decimal helper — never accumulate raw JS floats across line items, VAT rates, or registers.
- **VAT rates**: Always model VAT rates explicitly (`23 | 8 | 5 | 0 | 'zw' | 'np' | 'oo'`) and group totals by rate. Never hardcode `23%` in totals, PDFs, or FA(3) XML.
- **Identifiers & Value Objects**: Validate and normalize `Nip` (10 digits + checksum), `Iban` / bank account, and `TaxPeriod` (`YYYY-MM`) in `core/kernel/`.
- **Pragmatism over dogma**: Apply full `domain / application / infrastructure` separation where real accounting rules live (`invoicing`, `expenses`, `tax`, `payments`, `ksef`). Keep simple CRUD (e.g., `settings`, `contractors` list) lean — do not add redundant DTO-to-Entity-to-DTO mapper chains where a plain typed object suffices.

---

## 3. Electron & IPC Rules (`shared/` + `electron/`)

- **Single Source of Truth**: Define all IPC channel names (`<module>:<action>`, e.g., `invoicing:save`, `ksef:send`), payloads, and `ElectronAPI` once in `shared/ipc.ts`. Never duplicate types across `src/` and `electron/`.
- **Uniform Response Envelope**: Return discriminated results from IPC handlers:
  ```ts
  export type IpcResult<T> =
    | { ok: true; data: T }
    | { ok: false; error: string; code?: string };
  ```
- **Thin IPC Handlers (`electron/ipc/`)**: Validate input, call the corresponding Use Case from `core/`, catch/format errors, and return `IpcResult`. No business rules, SQL, or HTTP logic inside IPC handlers.
- **Composition Root (`electron/main.ts`)**: Instantiate repositories and gateways once and inject them into Use Cases and IPC registrars.
- **Security**:
  - Keep `contextIsolation: true` and `nodeIntegration: false`.
  - Never expose raw `ipcRenderer` in `preload.ts`.
  - Prefer Electron `safeStorage` for sensitive credentials (`ksefToken`, `gusApiKey`) when persisting to disk.
- **Storage Evolution**: Keep persistence behind repository interfaces so migrating from JSON file storage to SQLite (`better-sqlite3`) requires swapping only `infrastructure/` adapters, with zero changes to `domain/`, `application/`, or `src/`.

---

## 4. Frontend Rules (`src/` — Feature-Based React + Tailwind)

- **Feature Vertical Slices (`src/features/<feature>/`)**:
  - Co-locate everything belonging to a feature: view component, sub-components, feature hooks, and UI-only helpers.
  - Features may import from `src/components/ui/`, `src/lib/`, `src/platform/`, `src/store/`, and `shared/`.
  - Avoid cross-feature spaghetti imports; if two features share UI or state, lift it to `src/components/ui/` or `src/store/`.
- **Platform Adapter (`src/platform/`)**:
  - Isolate `if (window.electronAPI)` in **one place** (`src/platform/api.ts` switching between `electronAdapter.ts` and `webAdapter.ts`).
  - Components and hooks must call `platformApi.*` and never check `window.electronAPI` directly.
- **Thin UI & Component Size**:
  - `src/App.tsx` is strictly an application shell (navigation, active view switcher, global status banner). Target <= 120 lines.
  - Split React components when they grow past ~200–250 lines or mix state/orchestration with large JSX blocks.
  - Extract repeated Tailwind patterns into `src/components/ui/` (`Modal`, `SectionCard`, `StatusBanner`, `CopyButton`, `FormField`).
- **State & Persistence**:
  - Keep global app state in `src/store/` (e.g., Zustand) instead of prop-drilling through `App.tsx`.
  - Never perform sequential state-dependent writes from UI click handlers (prevents stale-closure overwrites); perform atomic updates through Use Cases / store actions.
- **PDF & Document Templates**:
  - Keep HTML/CSS PDF templates in dedicated template files (e.g., `invoicePdfTemplate.ts`), completely separate from calculation utilities.

---

## 5. Step-by-Step Workflow for Adding a Feature

When adding or refactoring a capability, follow this order:

1. **Contract (`shared/`)**: Add/update DTOs in `shared/types.ts` and IPC channel contract in `shared/ipc.ts`.
2. **Domain (`core/modules/<name>/domain/`)**: Implement pure business logic, invariants, and Value Objects. Add unit tests (Vitest).
3. **Application (`core/modules/<name>/application/`)**: Define required Port interfaces and implement the Use Case.
4. **Infrastructure (`core/modules/<name>/infrastructure/` or `electron/services/`)**: Implement storage/API adapters and wire them in `electron/main.ts`.
5. **IPC (`electron/ipc/` + `electron/preload.ts`)**: Register thin IPC handler and expose typed method in preload.
6. **Frontend (`src/platform/` + `src/features/<name>/`)**: Add method to `platformApi` (with web fallback if applicable) and build the feature UI slice with small, focused components.

---

## 6. Anti-Patterns to Reject

- **God Components**: Putting multiple views, forms, modals, and persistence logic in `App.tsx`.
- **Business Logic in React**: Putting VAT math, numbering rules, KSeF state transitions, or XML generation inside `.tsx` files.
- **Duplicated Types & Defaults**: Redefining `SellerSettings`, `KsefEnvironment`, or `DEFAULT_SELLER_SETTINGS` separately in `src/` and `electron/`.
- **Scattered `window.electronAPI` checks**: Calling Electron IPC directly inside view components.
- **Floating-Point Accounting**: Using raw `a * b` / `reduce((s, x) => s + x)` on floats without minor-unit / explicit rounding discipline.
- **Over-Engineering**: Introducing CQRS, Event Sourcing, DI decorator frameworks, or 5-layer indirection for simple CRUD screens.
- **Build Artifacts Pollution**: Keep `emptyOutDir: true` in `vite.config.ts` so `dist/` does not accumulate stale bundles.

---

## 7. Verification Checklist

Before considering any architectural change or feature complete:

1. **Boundary check**: Verify `core/modules/*/domain/` and `application/` have zero imports from `react`, `electron`, `fs`, or UI code.
2. **Type safety**: Run `npx tsc --noEmit` — zero TypeScript errors across `shared/`, `core/`, `electron/`, and `src/`.
3. **Domain tests**: Run unit tests (e.g., `npm test` / `npx vitest run`) covering calculations, invariants, and XML/JPK output.
4. **Build check**: Run `npm run build` and verify both Vite (`dist/`) and Electron (`dist-electron/`) compile cleanly.
