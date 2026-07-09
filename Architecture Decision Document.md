---
status: 'complete'
project_name: 'Elgoury'
user_name: 'Kosbah'
date: '2026-06-09'
---

# Architecture Decision Document

_This document builds collaboratively through step-by-step discovery. Sections are appended as we work through each architectural decision together._

---

## Project Context Analysis

### Confirmed Decisions (from PRD deferred items)

| ID | Decision |
|---|---|
| OQ-6 | Push notification delivery: **Firebase Cloud Messaging (FCM)** |
| OQ-7 | Authentication: **Laravel Sanctum** — token-based, separate admin and customer guards |
| OQ-8 | API format: **RESTful JSON API** |
| OQ-9 | Banner `start_date` behavior: banners excluded from customer response when `start_date` is in the future |

### Requirements Overview

**Functional Requirements:**
15 functional requirement areas mapping to 14 capabilities: Dashboard, Orders, Products, Clients, Sidebar, Banners, Pages, Discounts, Reviews, Settings, Notifications, Wallet, Popups, Cart, and Order Placement. The system covers the full shop lifecycle — admin management surface and customer browse/cart/checkout surface — via a single API.

**Non-Functional Requirements:**

- Bilingual (Arabic + English) required on all content writes — enforced as a validation layer
- Order snapshot fields are write-once and immutable post-creation
- Checkout (wallet + discount + order) must execute as a single atomic DB transaction
- Single-tenant — no multi-shop routing or data isolation layer needed
- Auth: Laravel Sanctum token scopes — admin-scoped (email+password) and customer-scoped (phone OTP or Google OAuth) tokens are distinct; no email/password auth for customers
- REST JSON API format confirmed
- Fixed payment method set (5 methods seeded at deploy, toggleable only)

**Scale & Complexity:**

- Primary domain: Backend REST API
- Complexity level: Medium-High
- Database tables: 30+ across 10+ domains
- Integrations: FCM (push delivery), OTO (credential storage only — no API calls in scope), Payment Methods (toggleable via settings)

### Technical Constraints & Dependencies

- All bilingual content fields must be populated on write; partial language submissions rejected
- `product_type` is a closed enum (`sim | mobile | other`); mobile-only sub-tables are gated by type
- Payment methods are a fixed seeded set — only `is_active` toggleable, no CRUD
- `wallet_settings.is_active = false` blocks all wallet operations globally (read + write)
- Order line items and client/shipping/payment snapshots are write-once at order creation
- OTO credentials stored in settings; actual OTO API calls out of scope for this build
- FCM integration required for push notification dispatch (record + trigger)

### Cross-Cutting Concerns Identified

1. **Bilingual validation** — applies to every content entity create/update operation
2. **Auth guard separation** — admin / customer-authenticated / public on every route
3. **Snapshot immutability** — order columns must be protected from all post-creation mutation
4. **Atomic checkout transaction** — wallet debit + discount usage + order creation in one DB transaction
5. **Global wallet gate** — `wallet_settings.is_active` check must be centralized, not per-controller
6. **Date-window filtering** — banners, popups, and discount codes share scheduling exclusion logic
7. **Product type conditional** — mobile-only sub-entities gated at both input validation and response serialization

---

## Starter Template Evaluation

### Primary Technology Domain

Backend REST API — Laravel 13 / PHP 8.4

### Starter Options Considered

| Option | Description | Verdict |
|---|---|---|
| Bare Laravel 13 + `install:api` | Fresh scaffold, Sanctum auto-installed, full control | **Selected** |
| grazulex/laravel-api-kit | Community API-only starter, 2026 best practices | Viable but introduces unknown structure opinions |
| pola5h API Starter Kit | Sanctum + Spatie Permissions + versioning pre-wired | Overkill — single admin, no role hierarchy needed |

### Selected Starter: Bare Laravel 13 + `php artisan install:api`

**Rationale:** Elgoury is single-tenant with a single admin identity and a fixed feature scope. A minimal scaffold avoids inherited opinions on structure, eliminates unused dependencies, and gives full control over route grouping, service boundaries, and response formatting.

**Initialization Commands:**

```bash
laravel new elgoury
# Select: None (no starter kit), MySQL, Pest (testing framework)
cd elgoury
php artisan install:api
```

**Architectural Decisions Provided by Starter:**

**Language & Runtime:**

- PHP 8.4 — strong typing, readonly properties, named arguments, match expressions
- Laravel 13 framework with auto-discovery

**Authentication:**

- Laravel Sanctum auto-installed via `install:api`
- `personal_access_tokens` migration published and run
- `routes/api.php` registered and wired into bootstrap
- `auth:sanctum` middleware available for route protection

**Routing:**

- `routes/api.php` as the sole routing file for all API endpoints
- No `routes/web.php` usage — all responses are JSON

**Build Tooling:**

- No Vite/NPM pipeline (API-only — no frontend assets)
- Composer for PHP dependency management

**Testing Framework:**

- Pest PHP (selected at init) — expressive, feature-test-first approach

**Code Organization:**

- Standard Laravel MVC structure (`app/Http/Controllers`, `app/Models`, `app/Services`)
- Custom `app/Services` layer to be established for business logic
- Custom `app/Http/Resources` for JSON API response shaping

**Development Experience:**

- `php artisan serve` for local dev
- Artisan commands for migration, seeding, and model generation

**Note:** Project initialization using these commands should be the first implementation story.

---

## Core Architectural Decisions

### Decision Priority Analysis

**Critical Decisions (Block Implementation):**

- Database engine: MySQL 8+
- Auth guard architecture: Two separate Sanctum guards (admin / customer)
- URL structure: `/api/v1/` versioned prefix
- Response envelope format: Consistent `{success, data, message}` wrapper via `ApiResponse` helper
- Queue driver: Database queue for async FCM dispatch

**Important Decisions (Shape Architecture):**

- File storage: public disk (local filesystem, stored under storage/app/public and symlinked to public/storage)
- Caching: No query result caching; short TTL (60s) for `wallet_settings` and `payment_methods` only
- Guest cart: `X-Session-ID` request header for session identification
- Pagination: Page-based (`?page=1&per_page=15`)
- API documentation: Bruno (API client collections stored in /bruno directory in the repo)

**Deferred Decisions (Post-Deploy):**

- Horizontal scaling strategy (single-server initially; evaluate if traffic demands it)
- Redis queue upgrade (database queue sufficient for launch volume)
- CDN for file assets (when traffic demands it)

---

### Data Architecture

**D1 — Database Engine:**

- **MySQL 8+** via Laravel Eloquent ORM
- Selected at `laravel new` init; aligns with Eloquent's full feature support
- JSON column support available for `shipping_address_snapshot`
- Migrations managed via Laravel's built-in migration system

**D2 — File Storage:**

- **Public disk** — files stored in `storage/app/public`, symlinked to `public/storage` via `php artisan storage:link`
- Assets: product images, brand logos, banner images, popup images, client profile images
- File paths stored as relative paths in DB; full URLs generated at response time via `Storage::url()`

**D3 — Caching Strategy:**

- **No query result caching** — dashboard stats computed live per NFR-2; no stale aggregations
- **Short TTL cache (60s)** for `wallet_settings.is_active` and `payment_methods` via `Cache::remember()` — read on nearly every checkout
- `php artisan config:cache` and `php artisan route:cache` applied at deploy time

---

### Authentication & Security

**D4 — Guard Architecture (Updated: Phone OTP + Google Auth only for customers):**

- **Two separate Sanctum guards:**
  - `admin` guard — backed by `admins` table (single admin user); token issued via email + password login
  - `customer` guard — backed by `clients` table; token issued via **phone OTP** or **Google OAuth** only
- **Customer auth flows:**
  - Phone OTP: `POST /api/v1/auth/send-otp` → `POST /api/v1/auth/verify-otp` → returns Sanctum token
  - Google OAuth: `POST /api/v1/auth/google` (client sends Google ID token) → server verifies with Google → returns Sanctum token
- **Removed:** email/password registration and login for customers — `password_hash` column dropped from `clients` table
- **Added to `clients` table:** `google_id` (string, nullable, unique) for Google-linked accounts
- **Added table:** `client_otps` — stores OTP codes for phone verification (see data model update below)
- Admin and customer tokens cannot cross-authenticate; middleware enforces guard scope
- Route middleware: `auth:sanctum` with guard specified per route group

**D5 — Guest Cart Session:**

- Guest customers identified by **`X-Session-ID` header** (UUID generated client-side on first visit)
- Header value stored in `carts.session_id`; on login, guest cart merged into authenticated cart
- No server-side session state — fully stateless

**D6 — Rate Limiting:**

- Laravel built-in `throttle` middleware:
  - Public endpoints: `throttle:60,1` (60 req/min)
  - Authenticated endpoints: `throttle:600,1`
  - Auth endpoints (login/register): `throttle:10,1` (brute-force protection)

---

### API & Communication Patterns

**D7 — URL Versioning:**

- All routes prefixed `/api/v1/`
- Admin routes: `/api/v1/admin/...`
- Customer/public routes: `/api/v1/...`

**D8 — Response Envelope:**

- Consistent JSON wrapper via shared `App\Http\Helpers\ApiResponse` class (no third-party package)
- Structure:

  ```json
  // Success — single resource
  { "success": true, "data": { ... }, "message": "..." }

  // Success — collection
  { "success": true, "data": [...], "meta": { "current_page": 1, "last_page": 5, "per_page": 15, "total": 72 } }

  // Error
  { "success": false, "message": "Validation failed.", "errors": { "field": ["..."] } }
  ```

- HTTP status codes used correctly: 200 (ok), 201 (created), 204 (deleted, no body), 401, 403, 404, 422, 500

**D9 — Pagination:**

- **Page-based** via Laravel's `paginate()` — `?page=1&per_page=15`
- `per_page` capped at 100 to prevent abuse
- Pagination meta included in collection responses (current_page, last_page, per_page, total)

**D10 — API Documentation:**

- **Bruno** — API collections stored in `bruno/` directory at the repo root
- Collections organized by route group: admin, customer, public
- No generated HTML docs; all endpoint testing and documentation done via Bruno

**D11 — Queue Driver (FCM Dispatch):**

- **Database queue** (`QUEUE_CONNECTION=database`) for async push notification dispatch
- `php artisan queue:work` runs as a process on the server
- All FCM notifications dispatched as `SendPushNotification` jobs
- Upgradeable to Redis if throughput requires it

---

### Infrastructure & Deployment

**D12 — Hosting:**

- **Hostinger VPS** (primary target, ~80% likelihood)
- **GCP** as fallback option (~20%)
- Deployment design is **environment-agnostic**: no cloud-specific SDK usage; all infra config via `.env`
- File storage abstracted via Laravel `Storage` facade — driver swappable without code changes

**D13 — CI/CD:**

- **GitHub Actions** for automated deployments
- Pipeline: lint → test (Pest) → deploy on merge to main
- Secrets (DB credentials, FCM key) stored in GitHub Actions secrets

**D14 — Logging & Monitoring:**

- Laravel built-in logging — `daily` channel in production (log rotation)
- Application errors logged; sensitive data (tokens, passwords) never logged

---

### Decision Impact Analysis

**Implementation Sequence:**

1. Project init (`laravel new` + `install:api`) — establishes Sanctum, MySQL connection, `routes/api.php`
2. `ApiResponse` helper class — all endpoints depend on this
3. Auth guard configuration — admin and customer guards; login/logout endpoints
4. Database migrations — all 30+ tables
5. Core models with relationships and snapshot protection
6. Domain services (WalletService, DiscountService, CheckoutService)
7. Admin controllers (14 capability areas)
8. Customer controllers (cart, checkout, profile)
9. FCM job and queue setup
10. Bruno collection setup for all API endpoints

**Cross-Component Dependencies:**

- `WalletService` depended on by checkout, admin client management, and wallet endpoints
- `DiscountService` depended on by checkout and admin discount management
- `ApiResponse` depended on by every controller
- `wallet_settings` cache depended on by wallet gate checks across all surfaces
- Sanctum guards depended on by every authenticated route

---

## Data Model Updates (Auth Scope Change)

### Modified: `clients` table

| Column | Change |
|---|---|
| `password_hash` | **Removed** — customers no longer authenticate with passwords |
| `email` | Retained as optional profile field only — not used for auth |
| `google_id` | **Added** — `string nullable unique` — stores Google account ID for OAuth-linked clients |

### Added: `client_otps` table

| Column | Type | Notes |
|---|---|---|
| id | bigint PK | |
| phone | string | The phone number the OTP was sent to |
| otp_code | string | Hashed OTP value |
| expires_at | timestamp | OTP valid for 5 minutes |
| used_at | timestamp nullable | Set when OTP is consumed; null = unused |
| created_at | timestamp | |

OTP records are not linked to a `client_id` at creation time — the phone number is the identifier. On successful verification, the API matches or creates a `clients` record by phone, then issues a Sanctum token.

---

## Implementation Patterns & Consistency Rules

### Auth Scope Change Notice

> **Breaking change from original PRD (NFR-5):** Customer authentication is exclusively via **Phone OTP** or **Google OAuth**. Email/password registration and login are removed entirely. Admin authentication remains email + password via `admins` table.

### Critical Conflict Points Identified

9 areas where AI agents could make different choices without explicit rules: naming conventions, controller/service organization, response format, date formats, bilingual validation, wallet gate enforcement, product type gating, snapshot protection, and queue job dispatch.

---

### Naming Patterns

**Database Naming Conventions:**

- Tables: `snake_case` plural — `orders`, `order_items`, `discount_codes`, `wallet_transactions`
- Columns: `snake_case` — `order_status`, `client_id`, `created_at`
- Foreign keys: `{singular_model}_id` — `client_id`, `product_id`, `order_id`
- Pivot tables: `{model_a}_{model_b}` in alphabetical order
- Timestamps: always `created_at` / `updated_at` via `$table->timestamps()`

**API Endpoint Naming Conventions:**

- Resources: **plural nouns** — `/api/v1/products`, `/api/v1/orders`, `/api/v1/clients`
- Nested sub-resources: `/api/v1/products/{id}/options`, `/api/v1/orders/{id}/items`
- Admin-only endpoints: `/api/v1/admin/` prefix — `/api/v1/admin/products`, `/api/v1/admin/orders`
- Customer/public endpoints: no special prefix — `/api/v1/products`, `/api/v1/cart`
- Non-CRUD actions: POST to action noun — `/api/v1/admin/orders/{id}/status`, `/api/v1/cart/merge`
- Route parameters: `{id}` — Laravel convention

**Code Naming Conventions:**

- PHP classes: `PascalCase` — `OrderController`, `WalletService`, `ProductResource`
- Methods: `camelCase` — `applyDiscount()`, `getWalletBalance()`
- Variables: `camelCase` — `$clientId`, `$walletBalance`
- JSON API response fields: `snake_case` — `order_status`, `total_amount`, `is_active`
- Laravel Events: `PascalCase` verb-noun — `OrderPlaced`, `WalletDebited`
- Laravel Jobs: `PascalCase` verb-noun — `SendPushNotification`

---

### Structure Patterns

**Project Organization:**

```
app/
├── Http/
│   ├── Controllers/
│   │   ├── Admin/           ← all admin-surface controllers
│   │   └── Customer/        ← all customer-surface controllers
│   ├── Requests/
│   │   ├── Admin/           ← admin Form Request classes
│   │   └── Customer/        ← customer Form Request classes
│   ├── Resources/           ← API Resource classes (one per model)
│   └── Helpers/
│       └── ApiResponse.php  ← shared response wrapper
├── Models/                  ← flat, no subdirectories
├── Services/                ← one service class per domain
│   ├── AuthService.php      ← OTP generation, Google token verification
│   ├── WalletService.php
│   ├── DiscountService.php
│   ├── CheckoutService.php
│   └── ...
├── Jobs/
│   └── SendPushNotification.php
├── Observers/
│   └── OrderObserver.php    ← enforces snapshot immutability
├── Rules/
│   └── BilingualRequired.php
└── Exceptions/
    ├── WalletDisabledException.php
    ├── InsufficientStockException.php
    ├── DiscountValidationException.php
    └── ImmutableFieldException.php

tests/
├── Feature/
│   ├── Admin/               ← admin endpoint tests
│   ├── Customer/            ← customer endpoint tests (OTP + Google flows)
│   └── Public/              ← unauthenticated endpoint tests
└── Unit/                    ← service class unit tests
```

**Organizational Rules:**

- No Repository pattern — services access Eloquent models directly
- No Policies — single admin identity, no per-record authorization
- Controllers are thin — all business logic delegated to Service classes
- One `ApiResource` class per model — no anonymous resource arrays in controllers

---

### Format Patterns

**API Response Formats:**

```json
// Single resource — HTTP 200
{ "success": true, "data": { "id": 1, "order_status": "pending" }, "message": "OK" }

// Created — HTTP 201
{ "success": true, "data": { "id": 5 }, "message": "Created successfully." }

// Deleted — HTTP 204 (no body)

// Collection — HTTP 200
{ "success": true, "data": [...], "meta": { "current_page": 1, "last_page": 5, "per_page": 15, "total": 72 } }

// Validation error — HTTP 422
{ "success": false, "message": "Validation failed.", "errors": { "name_ar": ["The Arabic name is required."] } }

// Not found — HTTP 404
{ "success": false, "message": "Resource not found." }

// Unauthorized — HTTP 401
{ "success": false, "message": "Unauthenticated." }

// Forbidden — HTTP 403
{ "success": false, "message": "Unauthorized." }
```

**Data Exchange Formats:**

- All timestamps: ISO 8601 UTC — `"2026-06-09T14:30:00Z"`
- Date-only fields: `"YYYY-MM-DD"` — `"2026-06-09"`
- Booleans: `true` / `false` — **never** `1` / `0`
- Nullable fields: explicitly `null` — **never** omit the key
- Empty collections: `[]` — **never** `null`

---

### Process Patterns

**Customer Authentication (OTP + Google):**

- Phone OTP flow: `POST /api/v1/auth/send-otp {phone}` → `POST /api/v1/auth/verify-otp {phone, otp}` → returns `{token, client}`
- Google OAuth flow: `POST /api/v1/auth/google {id_token}` → `AuthService::verifyGoogleToken()` → returns `{token, client}`
- `AuthService::verifyGoogleToken()` calls Google's tokeninfo endpoint — never trust the client-decoded JWT payload
- OTP expires after 5 minutes; `client_otps.used_at` set on consumption; expired/used codes return distinct errors
- **Anti-pattern:** accepting raw Google JWT payload without server-side verification

**Bilingual Validation:**

- Shared `App\Rules\BilingualRequired` rule applied to both `_ar` and `_en` variants together in every content Form Request
- **Anti-pattern:** validating `name_ar` and `name_en` as independent `required` rules without joint enforcement

**Wallet Gate Enforcement:**

- Call `WalletService::assertEnabled()` at the start of every wallet operation
- `assertEnabled()` reads from `Cache::remember('wallet_settings', 60, ...)` — never queries DB inline
- Throws `WalletDisabledException` → global handler maps to HTTP 403 `{"success": false, "message": "Wallet service is currently disabled."}`
- **Anti-pattern:** checking `wallet_settings.is_active` inline in controllers

**Product Type Gating:**

- Mobile-only relations loaded only when `product_type === 'mobile'` — enforced in `ProductResource` via `$this->when(...)`
- Input validation for mobile-only fields also gated in the Form Request by `product_type` value
- **Anti-pattern:** always eager-loading all product relations

**Snapshot Immutability:**

- `OrderObserver::updating()` blocks writes to snapshot columns and throws `ImmutableFieldException`
- No update route registered for `order_items` — enforced at routing layer
- **Anti-pattern:** relying on developer discipline alone

**Error Handling:**

- Global `Handler.php` maps all known exception types to `ApiResponse` error format
- Custom exceptions in `app/Exceptions/` for all business rule violations
- Stack traces and DB errors never exposed in HTTP responses
- **Anti-pattern:** `try/catch` wrapping everything in controllers for unknown exceptions

**Queue Job Dispatch:**

- All FCM dispatches via `SendPushNotification::dispatch($notification)` — never inline FCM HTTP calls
- 3 retry attempts with exponential backoff; failures written to `failed_jobs` table
- **Anti-pattern:** calling FCM API synchronously inside a controller

---

### Enforcement Guidelines

**All AI Agents MUST:**

- Use `ApiResponse` helper for every controller response — no raw `response()->json()` calls
- Call `WalletService::assertEnabled()` before any wallet read or write
- Apply bilingual validation via shared rule — never validate `_ar`/`_en` fields as independent `required` rules
- Use `/api/v1/admin/` prefix for admin routes, `/api/v1/` for customer/public
- Return `null` for nullable fields — never omit them from resources
- Return `[]` for empty collections — never `null`
- Use `snake_case` for all JSON response field names
- Load mobile-only product relations conditionally — never unconditionally
- Never call FCM API directly — always dispatch `SendPushNotification` job
- Never verify Google ID tokens client-side — always call `AuthService::verifyGoogleToken()`

**Per-Story Verification Checklist:**

- [ ] All responses go through `ApiResponse`
- [ ] Wallet operations call `assertEnabled()` first
- [ ] Bilingual fields validated with shared rule
- [ ] Snapshot columns not touched post-order-creation
- [ ] No stack traces in HTTP responses
- [ ] Route registered in correct group (admin vs customer vs public)
- [ ] Google tokens verified server-side via `AuthService`

---

## Project Structure & Boundaries

### Complete Project Directory Structure

```
elgoury/
├── .env
├── .env.example
├── .gitignore
├── composer.json
├── artisan
├── bruno/                            ← API collections (admin / customer / public)
├── .github/
│   └── workflows/
│       ├── ci.yml                        ← Pest tests on push/PR
│       └── deploy.yml                    ← Deploy to Hostinger VPS on main merge
│
├── config/
│   ├── sanctum.php
│   ├── queue.php
│   ├── filesystems.php                   ← public disk driver
│   └── services.php                      ← FCM key, Google OAuth client_id
│
├── routes/
│   └── api.php                           ← All routes; grouped by admin/customer/public
│
├── database/
│   ├── migrations/
│   │   ├── ..._create_admins_table.php
│   │   ├── ..._create_clients_table.php              ← google_id; no password_hash
│   │   ├── ..._create_client_otps_table.php          ← NEW (auth scope change)
│   │   ├── ..._create_client_addresses_table.php
│   │   ├── ..._create_client_wallets_table.php
│   │   ├── ..._create_wallet_transactions_table.php
│   │   ├── ..._create_wallet_settings_table.php
│   │   ├── ..._create_categories_table.php
│   │   ├── ..._create_brands_table.php
│   │   ├── ..._create_products_table.php
│   │   ├── ..._create_product_options_table.php
│   │   ├── ..._create_product_images_table.php
│   │   ├── ..._create_product_specs_table.php
│   │   ├── ..._create_product_highlights_table.php
│   │   ├── ..._create_product_badges_table.php
│   │   ├── ..._create_product_mobile_colors_table.php
│   │   ├── ..._create_product_mobile_storage_table.php
│   │   ├── ..._create_product_mobile_warranty_table.php
│   │   ├── ..._create_carts_table.php
│   │   ├── ..._create_cart_items_table.php
│   │   ├── ..._create_orders_table.php
│   │   ├── ..._create_order_items_table.php
│   │   ├── ..._create_discount_codes_table.php
│   │   ├── ..._create_discount_code_usages_table.php
│   │   ├── ..._create_reviews_table.php
│   │   ├── ..._create_review_replies_table.php
│   │   ├── ..._create_sidebar_items_table.php
│   │   ├── ..._create_banners_table.php
│   │   ├── ..._create_pages_table.php
│   │   ├── ..._create_notifications_table.php
│   │   ├── ..._create_in_app_messages_table.php
│   │   ├── ..._create_popups_table.php
│   │   ├── ..._create_tax_settings_table.php
│   │   ├── ..._create_store_brand_table.php
│   │   ├── ..._create_oto_settings_table.php
│   │   ├── ..._create_payment_methods_table.php
│   │   └── ..._create_personal_access_tokens_table.php  ← via Sanctum install:api
│   └── seeders/
│       ├── DatabaseSeeder.php
│       ├── AdminSeeder.php               ← seeds single admin user
│       ├── PaymentMethodSeeder.php       ← seeds 5 fixed payment methods
│       └── SettingsSeeder.php            ← seeds tax, wallet, store brand defaults
│
├── app/
│   ├── Http/
│   │   ├── Controllers/
│   │   │   ├── Admin/
│   │   │   │   ├── AuthController.php
│   │   │   │   ├── DashboardController.php
│   │   │   │   ├── OrderController.php
│   │   │   │   ├── ProductController.php
│   │   │   │   ├── ProductOptionController.php
│   │   │   │   ├── ProductImageController.php
│   │   │   │   ├── ProductSpecController.php
│   │   │   │   ├── ProductHighlightController.php
│   │   │   │   ├── ProductBadgeController.php
│   │   │   │   ├── CategoryController.php
│   │   │   │   ├── BrandController.php
│   │   │   │   ├── ClientController.php
│   │   │   │   ├── WalletController.php
│   │   │   │   ├── SidebarItemController.php
│   │   │   │   ├── BannerController.php
│   │   │   │   ├── PageController.php
│   │   │   │   ├── DiscountCodeController.php
│   │   │   │   ├── ReviewController.php
│   │   │   │   ├── SettingsController.php
│   │   │   │   ├── NotificationController.php
│   │   │   │   └── PopupController.php
│   │   │   └── Customer/
│   │   │       ├── AuthController.php            ← OTP send/verify + Google OAuth
│   │   │       ├── ProfileController.php
│   │   │       ├── AddressController.php
│   │   │       ├── CartController.php
│   │   │       ├── CheckoutController.php
│   │   │       ├── OrderController.php
│   │   │       ├── ReviewController.php
│   │   │       ├── WalletController.php
│   │   │       ├── ProductController.php
│   │   │       ├── CategoryController.php
│   │   │       ├── BannerController.php
│   │   │       ├── SidebarController.php
│   │   │       ├── PageController.php
│   │   │       ├── PopupController.php
│   │   │       └── DiscountController.php
│   │   ├── Requests/
│   │   │   ├── Admin/
│   │   │   │   ├── Auth/LoginRequest.php
│   │   │   │   ├── Order/UpdateOrderStatusRequest.php
│   │   │   │   ├── Product/CreateProductRequest.php
│   │   │   │   ├── Product/UpdateProductRequest.php
│   │   │   │   ├── Category/CreateCategoryRequest.php
│   │   │   │   ├── Category/UpdateCategoryRequest.php
│   │   │   │   ├── Client/ManualWalletRequest.php
│   │   │   │   ├── Discount/CreateDiscountCodeRequest.php
│   │   │   │   ├── Discount/UpdateDiscountCodeRequest.php
│   │   │   │   ├── Notification/CreatePushNotificationRequest.php
│   │   │   │   ├── Notification/CreateInAppMessageRequest.php
│   │   │   │   ├── Settings/UpdateTaxSettingsRequest.php
│   │   │   │   ├── Settings/UpdateStoreBrandRequest.php
│   │   │   │   └── Settings/UpdateOtoSettingsRequest.php
│   │   │   └── Customer/
│   │   │       ├── Auth/SendOtpRequest.php
│   │   │       ├── Auth/VerifyOtpRequest.php
│   │   │       ├── Auth/GoogleAuthRequest.php
│   │   │       ├── Cart/AddToCartRequest.php
│   │   │       ├── Cart/UpdateCartItemRequest.php
│   │   │       ├── Checkout/PlaceOrderRequest.php
│   │   │       ├── Address/CreateAddressRequest.php
│   │   │       ├── Address/UpdateAddressRequest.php
│   │   │       └── Review/CreateReviewRequest.php
│   │   └── Resources/
│   │       ├── DashboardResource.php
│   │       ├── OrderResource.php
│   │       ├── OrderItemResource.php
│   │       ├── ProductResource.php             ← conditionally includes mobile-only relations
│   │       ├── ProductOptionResource.php
│   │       ├── CategoryResource.php
│   │       ├── BrandResource.php
│   │       ├── ClientResource.php
│   │       ├── AddressResource.php
│   │       ├── WalletResource.php
│   │       ├── WalletTransactionResource.php
│   │       ├── SidebarItemResource.php
│   │       ├── BannerResource.php
│   │       ├── PageResource.php
│   │       ├── DiscountCodeResource.php
│   │       ├── ReviewResource.php
│   │       ├── ReviewReplyResource.php
│   │       ├── NotificationResource.php
│   │       ├── InAppMessageResource.php
│   │       └── PopupResource.php
│   ├── Helpers/
│   │   └── ApiResponse.php
│   ├── Models/
│   │   ├── Admin.php
│   │   ├── Client.php                          ← HasApiTokens; google_id; no password_hash
│   │   ├── ClientOtp.php
│   │   ├── ClientAddress.php
│   │   ├── ClientWallet.php
│   │   ├── WalletTransaction.php
│   │   ├── WalletSettings.php
│   │   ├── Category.php
│   │   ├── Brand.php
│   │   ├── Product.php
│   │   ├── ProductOption.php
│   │   ├── ProductImage.php
│   │   ├── ProductSpec.php
│   │   ├── ProductHighlight.php
│   │   ├── ProductBadge.php
│   │   ├── ProductMobileColor.php
│   │   ├── ProductMobileStorage.php
│   │   ├── ProductMobileWarranty.php
│   │   ├── Cart.php
│   │   ├── CartItem.php
│   │   ├── Order.php
│   │   ├── OrderItem.php
│   │   ├── DiscountCode.php
│   │   ├── DiscountCodeUsage.php
│   │   ├── Review.php
│   │   ├── ReviewReply.php
│   │   ├── SidebarItem.php
│   │   ├── Banner.php
│   │   ├── Page.php
│   │   ├── Notification.php
│   │   ├── InAppMessage.php
│   │   ├── Popup.php
│   │   ├── TaxSettings.php
│   │   ├── StoreBrand.php
│   │   ├── OtoSettings.php
│   │   └── PaymentMethod.php
│   ├── Services/
│   │   ├── AuthService.php
│   │   ├── WalletService.php
│   │   ├── DiscountService.php
│   │   ├── CheckoutService.php
│   │   ├── ProductService.php
│   │   ├── OrderService.php
│   │   ├── DashboardService.php
│   │   └── NotificationService.php
│   ├── Jobs/
│   │   └── SendPushNotification.php
│   ├── Observers/
│   │   └── OrderObserver.php
│   ├── Rules/
│   │   └── BilingualRequired.php
│   ├── Exceptions/
│   │   ├── Handler.php
│   │   ├── WalletDisabledException.php
│   │   ├── InsufficientStockException.php
│   │   ├── DiscountValidationException.php
│   │   └── ImmutableFieldException.php
│   └── Providers/
│       ├── AppServiceProvider.php
│       └── AuthServiceProvider.php
│
└── tests/
    ├── Feature/
    │   ├── Admin/
    │   │   ├── AuthTest.php
    │   │   ├── DashboardTest.php
    │   │   ├── OrderTest.php
    │   │   ├── ProductTest.php
    │   │   ├── ClientTest.php
    │   │   ├── WalletTest.php
    │   │   ├── DiscountCodeTest.php
    │   │   ├── ReviewTest.php
    │   │   ├── SettingsTest.php
    │   │   ├── NotificationTest.php
    │   │   ├── SidebarTest.php
    │   │   ├── BannerTest.php
    │   │   ├── PageTest.php
    │   │   └── PopupTest.php
    │   ├── Customer/
    │   │   ├── AuthTest.php
    │   │   ├── CartTest.php
    │   │   ├── CheckoutTest.php
    │   │   ├── OrderTest.php
    │   │   ├── ReviewTest.php
    │   │   └── WalletTest.php
    │   └── Public/
    │       ├── ProductTest.php
    │       ├── CategoryTest.php
    │       ├── BannerTest.php
    │       ├── SidebarTest.php
    │       ├── PageTest.php
    │       └── PopupTest.php
    └── Unit/
        ├── WalletServiceTest.php
        ├── DiscountServiceTest.php
        ├── CheckoutServiceTest.php
        └── AuthServiceTest.php
```

### Architectural Boundaries

**API Route Groups (`routes/api.php`):**

```php
// Public — no auth
Route::prefix('v1')->group(function () {
    Route::post('auth/send-otp',   [Customer\AuthController::class, 'sendOtp']);
    Route::post('auth/verify-otp', [Customer\AuthController::class, 'verifyOtp']);
    Route::post('auth/google',     [Customer\AuthController::class, 'googleAuth']);
    Route::get('products',         [Customer\ProductController::class, 'index']);
    Route::get('products/{id}',    [Customer\ProductController::class, 'show']);
    Route::get('categories',       [Customer\CategoryController::class, 'index']);
    Route::get('banners',          [Customer\BannerController::class, 'index']);
    Route::get('sidebar',          [Customer\SidebarController::class, 'index']);
    Route::get('pages/{slug}',     [Customer\PageController::class, 'show']);
    Route::get('popups',           [Customer\PopupController::class, 'index']);
});

// Customer authenticated
Route::prefix('v1')->middleware('auth:customer')->group(function () {
    Route::post('auth/logout',             [Customer\AuthController::class, 'logout']);
    Route::get('profile',                  [Customer\ProfileController::class, 'show']);
    Route::put('profile',                  [Customer\ProfileController::class, 'update']);
    Route::apiResource('addresses',        Customer\AddressController::class);
    Route::patch('addresses/{id}/default', [Customer\AddressController::class, 'setDefault']);
    Route::get('cart',                     [Customer\CartController::class, 'show']);
    Route::post('cart/items',              [Customer\CartController::class, 'addItem']);
    Route::patch('cart/items/{id}',        [Customer\CartController::class, 'updateItem']);
    Route::delete('cart/items/{id}',       [Customer\CartController::class, 'removeItem']);
    Route::post('cart/merge',              [Customer\CartController::class, 'merge']);
    Route::post('orders',                  [Customer\CheckoutController::class, 'placeOrder']);
    Route::get('orders',                   [Customer\OrderController::class, 'index']);
    Route::get('orders/{id}',              [Customer\OrderController::class, 'show']);
    Route::post('products/{id}/reviews',   [Customer\ReviewController::class, 'store']);
    Route::get('wallet',                   [Customer\WalletController::class, 'show']);
    Route::post('discounts/validate',      [Customer\DiscountController::class, 'validate']);
});

// Admin login — no auth
Route::prefix('v1/admin')->group(function () {
    Route::post('auth/login', [Admin\AuthController::class, 'login']);
});

// Admin authenticated
Route::prefix('v1/admin')->middleware('auth:admin')->group(function () {
    Route::post('auth/logout',                    [Admin\AuthController::class, 'logout']);
    Route::get('dashboard',                       [Admin\DashboardController::class, 'index']);
    Route::apiResource('orders', Admin\OrderController::class)->except(['store', 'destroy']);
    Route::patch('orders/{id}/status',            [Admin\OrderController::class, 'updateStatus']);
    Route::apiResource('products',                Admin\ProductController::class);
    Route::apiResource('products.options',        Admin\ProductOptionController::class)->shallow();
    Route::apiResource('products.images',         Admin\ProductImageController::class)->shallow();
    Route::apiResource('products.specs',          Admin\ProductSpecController::class)->shallow();
    Route::apiResource('products.highlights',     Admin\ProductHighlightController::class)->shallow();
    Route::apiResource('products.badges',         Admin\ProductBadgeController::class)->shallow();
    Route::apiResource('categories',              Admin\CategoryController::class);
    Route::apiResource('brands',                  Admin\BrandController::class);
    Route::apiResource('clients', Admin\ClientController::class)->except(['store', 'destroy']);
    Route::patch('clients/{id}/toggle-active',    [Admin\ClientController::class, 'toggleActive']);
    Route::post('clients/{id}/wallet',            [Admin\WalletController::class, 'manualTransaction']);
    Route::apiResource('sidebar-items',           Admin\SidebarItemController::class);
    Route::apiResource('banners',                 Admin\BannerController::class);
    Route::apiResource('pages',                   Admin\PageController::class);
    Route::apiResource('discount-codes',          Admin\DiscountCodeController::class);
    Route::apiResource('reviews', Admin\ReviewController::class)->only(['index', 'show', 'update']);
    Route::post('reviews/{id}/reply',             [Admin\ReviewController::class, 'reply']);
    Route::get('settings',                        [Admin\SettingsController::class, 'show']);
    Route::put('settings/tax',                    [Admin\SettingsController::class, 'updateTax']);
    Route::put('settings/store-brand',            [Admin\SettingsController::class, 'updateStoreBrand']);
    Route::put('settings/oto',                    [Admin\SettingsController::class, 'updateOto']);
    Route::patch('settings/payment-methods/{id}', [Admin\SettingsController::class, 'togglePaymentMethod']);
    Route::patch('settings/wallet',               [Admin\SettingsController::class, 'toggleWallet']);
    Route::apiResource('notifications', Admin\NotificationController::class)->only(['index', 'store']);
    Route::post('in-app-messages',                [Admin\NotificationController::class, 'storeInApp']);
    Route::apiResource('popups',                  Admin\PopupController::class);
});
```

### Integration Points

**External Integrations:**

- **FCM:** `NotificationService` → `SendPushNotification` job → FCM HTTP API via key in `config/services.php`
- **Google OAuth:** `AuthService::verifyGoogleToken()` → `https://oauth2.googleapis.com/tokeninfo` → validates `aud` claim
- **OTO:** credentials in `oto_settings` table only; no outbound HTTP calls in this build
- **Payment Methods:** fixed set seeded at deploy; `is_active` toggled via `PATCH /api/v1/admin/settings/payment-methods/{id}`; cached with 60s TTL

**Order Placement Data Flow:**

```
CheckoutController → PlaceOrderRequest
  → CheckoutService::createOrder()
      → WalletService::assertEnabled()       [if wallet used]
      → DiscountService::validateCode()      [if discount used]
      → DB::transaction()
          → WalletService::debit()
          → DiscountService::recordUsage()
          → Order::create() + OrderItem::create() × N   ← snapshots written
          → Cart status → checked_out
      → return Order
  → ApiResponse::success(OrderResource, 201)
```

### Development Workflow

```bash
laravel new elgoury            # choose None, MySQL, Pest
cd elgoury
php artisan install:api        # Sanctum + routes/api.php
php artisan migrate --seed     # full DB + admin + payment methods + settings
php artisan serve              # local API at http://localhost:8000
php artisan queue:work         # process FCM dispatch jobs
./vendor/bin/pest              # run full test suite
```

GitHub Actions `ci.yml` runs Pest on every push; `deploy.yml` SSH-deploys on merge to `main`.

---

## Architecture Validation Results

### Coherence Validation ✅

**Decision Compatibility:** All technologies are mutually compatible — Laravel 13 + PHP 8.4 + Sanctum + MySQL 8+ + Pest + FCM + Google OAuth form a well-established, actively maintained production stack with no version conflicts.

**Pattern Consistency:** Every implementation pattern maps directly to an architectural decision: `ApiResponse` ↔ REST JSON (D8), `BilingualRequired` ↔ NFR-1, `OrderObserver` ↔ NFR-2, `WalletService::assertEnabled()` ↔ wallet toggle constraint, `ProductResource` conditional loading ↔ product type constraint, `DB::transaction()` ↔ NFR-3, database queue ↔ D11. No contradictions found.

**Structure Alignment:** Admin/Customer controller split ↔ guard separation; `app/Services/` ↔ thin controllers; `app/Rules/` ↔ bilingual validation; `app/Observers/` ↔ snapshot immutability; `app/Jobs/` ↔ FCM async; `app/Exceptions/` ↔ global error handling. Test hierarchy mirrors route grouping exactly.

---

### Requirements Coverage Validation ✅

| Capability | Controller(s) | Service(s) | Status |
|---|---|---|---|
| CAP-1 Dashboard | Admin/DashboardController | DashboardService | ✅ |
| CAP-2 Orders | Admin/OrderController, Customer/OrderController | OrderService | ✅ |
| CAP-3 Products | Admin/ProductController + 5 sub-entity controllers | ProductService | ✅ |
| CAP-4 Clients | Admin/ClientController, Customer/ProfileController | — | ✅ |
| CAP-5 Sidebar | Admin/SidebarItemController, Customer/SidebarController | — | ✅ |
| CAP-6 Banners | Admin/BannerController, Customer/BannerController | — | ✅ |
| CAP-7 Pages | Admin/PageController, Customer/PageController | — | ✅ |
| CAP-8 Discounts | Admin/DiscountCodeController, Customer/DiscountController | DiscountService | ✅ |
| CAP-9 Reviews | Admin/ReviewController, Customer/ReviewController | — | ✅ |
| CAP-10 Settings | Admin/SettingsController | — | ✅ |
| CAP-11 Notifications | Admin/NotificationController | NotificationService + SendPushNotification | ✅ |
| CAP-12 Popups | Admin/PopupController, Customer/PopupController | — | ✅ |
| CAP-13 Cart | Customer/CartController + X-Session-ID | — | ✅ |
| CAP-14 Order Placement | Customer/CheckoutController | CheckoutService + WalletService + DiscountService | ✅ |

| NFR | Coverage | Status |
|---|---|---|
| NFR-1 Bilingual | `BilingualRequired` rule on all content Form Requests | ✅ |
| NFR-2 Snapshot integrity | `OrderObserver` + no `order_items` update routes | ✅ |
| NFR-3 Atomic checkout | `DB::transaction()` in `CheckoutService::createOrder()` | ✅ |
| NFR-4 Single-tenant | No multi-tenancy layer | ✅ |
| NFR-5 Auth | Sanctum — admin (email+password), customer (OTP + Google) | ✅ |
| NFR-6 API format | REST JSON + `ApiResponse` | ✅ |
| NFR-7 Fixed payment methods | `PaymentMethodSeeder` + no CRUD routes | ✅ |
| NFR-8 OTO | `OtoSettings` model + settings endpoint only | ✅ |

---

### Gap Analysis Results

**Critical Gaps:** None

**Important Gap — SMS Delivery Provider:**
`AuthService::sendOtp()` requires an SMS gateway (Twilio, Vonage, or a regional provider). The architecture is provider-agnostic — credentials go in `config/services.php`. This must be selected before implementing customer auth.

**Minor Gaps:**

- Image upload constraints (file size, MIME types) deferred to Form Request implementation
- OTP send endpoint should use `throttle:3,1` (stricter than standard auth `throttle:10,1`) to prevent SMS cost abuse
- OTP code format: 6-digit numeric, defined as a constant in `AuthService`
- SMS provider failure: return HTTP 503 immediately; do not silently fail

---

### Architecture Completeness Checklist

**Requirements Analysis**

- [x] Project context thoroughly analyzed
- [x] Scale and complexity assessed
- [x] Technical constraints identified
- [x] Cross-cutting concerns mapped

**Architectural Decisions**

- [x] Critical decisions documented with versions
- [x] Technology stack fully specified
- [x] Integration patterns defined
- [x] Performance considerations addressed

**Implementation Patterns**

- [x] Naming conventions established
- [x] Structure patterns defined
- [x] Communication patterns specified
- [x] Process patterns documented

**Project Structure**

- [x] Complete directory structure defined
- [x] Component boundaries established
- [x] Integration points mapped
- [x] Requirements to structure mapping complete

---

### Architecture Readiness Assessment

**Overall Status: READY FOR IMPLEMENTATION**

**Confidence Level:** High

**Key Strengths:**

- Zero contradictions across all architectural decisions
- Every cross-cutting concern (bilingual, wallet gate, snapshot, product type, auth) has a named, centralized enforcement mechanism
- Checkout atomic transaction flow fully specified — highest-risk implementation path has no ambiguity
- Auth scope change (OTP + Google) cleanly propagated across data model, services, routes, tests, and patterns
- Environment-agnostic deployment design; full flexibility between Hostinger VPS and GCP

**Areas for Future Enhancement:**

- Redis queue upgrade when notification volume demands it
- CDN integration when asset traffic grows
- Dashboard query caching or materialized views if live aggregation becomes a bottleneck at scale

---

### Implementation Handoff

**Pre-implementation action required:** Select SMS gateway provider and add credentials to `config/services.php` before building customer auth.

**AI Agent Guidelines:**

- Follow all architectural decisions exactly — no technology substitutions
- Use implementation patterns consistently across all 14 capability areas
- Respect the Admin / Customer / Public route boundary strictly
- Refer to this document for all architectural questions before making independent decisions

**First Implementation Commands:**

```bash
laravel new elgoury      # choose: None (starter kit) | MySQL | Pest
cd elgoury
php artisan install:api
```
