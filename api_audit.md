# Elgoury — Full API Audit v2
> **Scope**: Backend (`Elgoury-api`) ↔ Dashboard (`goory-dashboard`) ↔ Website (`gory_shop`)
> **Generated**: 2026-07-13 | **PHP**: 8.3.16 | **Laravel**: 13.19 | **Next.js**: (both frontends)

---

## 📌 Project Config Snapshot

| Item | Backend | Dashboard | Website |
|------|---------|-----------|---------|
| **Base URL** | `http://127.0.0.1:8000` | `${NEXT_PUBLIC_API_URL \|\| 'http://localhost:8000'}` | `${NEXT_PUBLIC_API_URL \|\| 'http://localhost:8000'}` |
| **API prefix** | `/api/v1` | `/api/v1/admin` (hardcoded) | `/api/v1` |
| **Auth guard** | `admin` / `customer` (Sanctum) | `Bearer admin_token` from `localStorage['admin_token']` | `Bearer token` from `localStorage['elgoury-auth']` → `state.token` |
| **Guest identity** | `X-Session-ID` header | ❌ Not sent | ✅ `localStorage['elgoury-session-id']` |
| **Response envelope** | `{ success, data, message, meta? }` | Unwrapped via `toCamelCase()` | Unwrapped directly |
| **Key casing** | `snake_case` | Converted to `camelCase` automatically | Kept as `snake_case` |

---

## ⚠️ Critical Architecture Note

The dashboard's `api-client.ts` auto-converts **all request bodies from camelCase → snake_case** and **all responses from snake_case → camelCase**. This is fine for simple fields but causes issues for fields like `nameAr`/`nameEn` which it sends as `name_ar`/`name_en` — matching the backend correctly. However for nested objects and multipart/form-data (file uploads), **the conversion is skipped** which may cause field name mismatches.

---

## 🔴 ISSUE INDEX — All Problems

| # | Project | Severity | Category | Issue |
|---|---------|----------|----------|-------|
| 1 | Dashboard | 🔴 P0 | Field Name | `addToCart` sends `product_option_id` — backend expects `option_id` |
| 2 | Dashboard | 🔴 P0 | Field Name | `updateCartItem` sends `qty` — backend expects `quantity` |
| 3 | Dashboard | 🔴 P0 | Field Name | `updateProfile` sends `image` as form — backend field is also `image` ✅ but website sends wrong method |
| 4 | Dashboard | 🔴 P0 | Missing Endpoint | `GET /settings` doesn't exist — backend has 4 separate GET endpoints |
| 5 | Dashboard | 🔴 P0 | Missing Endpoint | `PATCH /settings/wallet` doesn't exist — backend uses `PUT` |
| 6 | Dashboard | 🔴 P0 | Missing Endpoint | `PUT /settings` (unified update) doesn't exist |
| 7 | Dashboard | 🔴 P0 | Missing Endpoint | All `/settings/payment-methods` endpoints don't exist |
| 8 | Dashboard | 🔴 P0 | Missing Endpoint | All `/settings/shipping-zones` endpoints don't exist |
| 9 | Dashboard | 🔴 P0 | Missing Endpoint | `DELETE /reviews/{id}` doesn't exist |
| 10 | Dashboard | 🔴 P0 | Missing Endpoint | `PUT /notifications/{id}` doesn't exist |
| 11 | Dashboard | 🔴 P0 | Missing Endpoint | `DELETE /notifications/{id}` doesn't exist |
| 12 | Dashboard | 🔴 P0 | Missing Endpoint | `GET /clients/abandoned-carts` doesn't exist |
| 13 | Dashboard | 🔴 P0 | Missing Endpoint | All `/terms` CRUD endpoints don't exist |
| 14 | Dashboard | 🟡 P1 | Wrong Body | `updateTax` sends `{ tax_rate }` — backend expects `{ tax_number, show_in_orders, percentage }` |
| 15 | Dashboard | 🟡 P1 | Wrong Method | `updateWallet` uses `PATCH` — backend uses `PUT` with body `{ is_active: boolean }` |
| 16 | Dashboard | 🟡 P1 | Wrong Body | `reply()` sends `{ reply }` — backend expects `{ content }` |
| 17 | Dashboard | 🟡 P1 | Type Mismatch | `Product` type uses single `name`/`description` — backend stores `name_ar`/`name_en`/`description` |
| 18 | Dashboard | 🟡 P1 | Missing Field | `updateStatus` doesn't send `cancellation_reason` when status = `cancelled` |
| 19 | Dashboard | 🟡 P1 | Missing Body | `create notification` sends `{ title, message }` — backend expects `{ title, content }` |
| 20 | Dashboard | 🟡 P1 | Wrong Body | `createCoupon` camelCase body may not convert correctly for all fields |
| 21 | Website | 🔴 P0 | Wrong Endpoint | `getProfile()` calls `GET /profile` — backend is `GET /auth/me` |
| 22 | Website | 🔴 P0 | Wrong Method | `updateProfile()` uses `PUT` — backend is `PATCH /profile` |
| 23 | Website | 🔴 P0 | Auth Violation | `getPaymentMethods()` calls `GET /admin/settings` — admin-protected, website has no admin token |
| 24 | Website | 🟡 P1 | Missing Field | `validateDiscount` sends only `{ code }` — backend also requires `{ subtotal }` |
| 25 | Website | 🟡 P1 | Wrong Field | `addCartItem` sends `product_option_id` — backend expects `option_id` |
| 26 | Website | 🟡 P1 | Wrong Field | `updateCartItem` sends `{ qty }` — backend expects `{ quantity }` |
| 27 | Website | 🟡 P1 | Missing Feature | No `cancelOrder()` — `PATCH /orders/{id}/cancel` is never called |
| 28 | Website | 🟡 P1 | Missing Feature | No favourites endpoints implemented |
| 29 | Website | 🟡 P1 | Missing Field | `createReview` sends `{ comment_ar, comment_en }` — backend expects `{ rating, content }` (single field!) |
| 30 | Website | 🟡 P1 | Missing Field | `mergeCart` sends no body — backend requires `{ session_id }` in body |

---

## 🛠️ BACKEND — Complete Endpoint Reference

### Endpoint Format
```
METHOD  /api/v1/{path}
Auth:   none | throttle:N,1 | auth:customer | auth:admin
```

---

### 🏥 Health Check

```
GET  /api/health
Auth: none
Response: { status, database, cache, timestamp }
⚠️  WARNING: cache check calls Cache::store('redis') — will fail if Redis is down
```

---

### 🔐 OTP Auth (throttle:3,1 — 3 req/min)

#### `POST /api/v1/auth/send-otp`
```json
// Request body (validated by SendOtpRequest):
{ "phone": "string (required)" }

// Success 200:
{ "success": true, "data": null, "message": "OTP sent" }

// Error 503 — SMS provider failed:
{ "success": false, "message": "Failed to send OTP" }
```

#### `POST /api/v1/auth/resend-otp`
```json
// Same as send-otp — identical validation
{ "phone": "string (required)" }
```

---

### 🌐 Public Routes (throttle:60,1)

#### `POST /api/v1/auth/verify-otp`
```json
// Request (VerifyOtpRequest):
{ "phone": "string (required)", "otp": "string, digits:6 (required)" }

// Success 200:
{
  "success": true,
  "data": {
    "token": "1|abc...",
    "client": { "id", "name", "phone", "email", "google_id", "is_active", "created_at", "updated_at" }
  }
}
// Error 422 — wrong OTP or expired
```

#### `POST /api/v1/auth/google`
```json
// Request (GoogleAuthRequest):
{ "id_token": "string (required)" }

// Success 200: same envelope as verify-otp
// Error 401 — invalid Google token
```

#### `GET /api/v1/categories`
```
No params required. Returns all categories (no pagination).
```

#### `GET /api/v1/products`
```
Query params (all optional):
  page        integer (default 1)
  per_page    integer (default 15, max 100)
  category_id integer
  brand_id    integer
  sort        newest | price_asc | price_desc
  search      string (searches name_ar, name_en, sku)

Returns paginated with meta: { current_page, last_page, per_page, total }
```

#### `GET /api/v1/products/{id}`
```
Returns full product with:
  brand, category, options, images, specs, highlights, badges,
  mobileColors, mobileStorage, mobileWarranty,
  avg_rating (float), reviews_count (int)
```

#### `GET /api/v1/reviews`
#### `GET /api/v1/products/{id}/reviews`
#### `GET /api/v1/sidebar`
#### `GET /api/v1/banners`
#### `GET /api/v1/pages/{slug}`
#### `GET /api/v1/popups`

#### `POST /api/v1/cart/items` *(Guest allowed via X-Session-ID)*
```json
// Request (AddToCartRequest):
{
  "product_id": "integer, required, exists:products,id",
  "option_id":  "integer, nullable, optional, exists:product_options,id",
  "quantity":   "integer, required, min:1"
}
// ⚠️ NOTE: field is `option_id` NOT `product_option_id`
// ⚠️ NOTE: field is `quantity` NOT `qty`
// ⚠️ GUEST: X-Session-ID header required if not authenticated — returns 422 if missing
```

---

### 👤 Customer Authenticated (auth:customer + throttle:600,1)

#### `POST /api/v1/auth/logout`
```
No body. Revokes current Sanctum token.
Response 200: { success: true, data: null, message: "Logged out" }
```

#### `GET /api/v1/auth/me`
```json
// Response:
{
  "success": true,
  "data": {
    "auth_user": { "id", "name", "phone", "email", "google_id", "is_active", "created_at", "updated_at" }
  }
}
// ⚠️ NOTE: data is nested under "auth_user" key, not returned directly
```

#### `PATCH /api/v1/profile` *(multipart/form-data if uploading image)*
```json
// Request (UpdateProfileRequest):
{
  "name":  "string, optional, max:255",
  "email": "email, optional, nullable, unique:clients",
  "image": "file, optional, nullable, image, max:4096KB"
}
// ⚠️ NOTE: method is PATCH, NOT PUT
// ⚠️ NOTE: file upload requires multipart/form-data, not JSON
```

#### Address CRUD `/api/v1/addresses`
```json
// POST — StoreAddressRequest:
{
  "address_line1": "string, required, max:255",
  "address_line2": "string, optional, nullable, max:255",
  "city":          "string, required, max:100",
  "country":       "string, optional, nullable, max:100",
  "postal_code":   "string, optional, nullable, max:20"
}
// ⚠️ NOTE: Backend uses address_line1/2, city, country, postal_code
//          Website type has: label, city, district, street, building, notes — FIELD MISMATCH!
```

#### `GET /api/v1/wallet`
```json
// Response data: { "balance": float, "is_active": boolean }
```

#### `GET /api/v1/cart` *(auth required)*
```
Also auto-merges guest cart if X-Session-ID header is present.
```

#### `PATCH /api/v1/cart/items/{id}`
```json
// Request (UpdateCartItemRequest):
{ "quantity": "integer, required, min:1" }
// ⚠️ NOTE: field is `quantity` NOT `qty`
```

#### `DELETE /api/v1/cart/items/{id}` → `204 No Content`

#### `POST /api/v1/cart/merge`
```json
// Request (MergeCartRequest):
{ "session_id": "string, required" }
// ⚠️ NOTE: body required — website sends no body (BROKEN)
```

#### `POST /api/v1/discounts/validate`
```json
// Request (ValidateDiscountRequest):
{
  "code":    "string, required, max:100",
  "subtotal": "numeric, required, min:0"
}
// ⚠️ NOTE: website only sends { code } — missing required `subtotal` field → 422
```

#### `POST /api/v1/orders` *(Checkout)*
```json
// Request (PlaceOrderRequest):
{
  "address_id":        "integer, required, must belong to current client",
  "payment_method_id": "integer, required, must be active payment method",
  "discount_code":     "string, optional, nullable, max:100",
  "wallet_amount":     "numeric, optional, nullable, min:0.01"
}
// ⚠️ NOTE: Website sends `use_wallet: boolean` + `discount_code` but backend expects
//          `wallet_amount: number` (the amount, not a flag) and `discount_code` ✅
// ⚠️ NOTE: `address_id` is REQUIRED — website type marks it as optional
```

#### `PATCH /api/v1/orders/{id}/cancel`
```json
// Request (CancelOrderRequest):
{ "cancellation_reason": "string, optional, nullable, max:500" }
// ⚠️ NOTE: Website has NO cancelOrder() function — feature missing entirely
```

#### `POST /api/v1/products/{id}/reviews`
```json
// Request (CreateReviewRequest):
{
  "rating":  "integer, required, min:1, max:5",
  "content": "string, required"
}
// ⚠️ CRITICAL: Website sends { comment_ar, comment_en } — backend expects { rating, content }
//              This will cause 422 Unprocessable Entity every time
```

#### Favourites
```
GET    /api/v1/favourites          — list wishlist
POST   /api/v1/favourites          { "product_id": integer, required }
DELETE /api/v1/favourites/{productId}
// ⚠️ NOTE: Website has NO favourites implementation at all
```

---

### 🔑 Admin Login (throttle:10,1)

#### `POST /api/v1/admin/auth/login`
```json
// Request (LoginRequest):
{
  "email":    "email, required",
  "password": "string, required"
}

// Success 200:
{
  "success": true,
  "data": {
    "token": "1|abc...",
    "admin": { "id", "name", "email" }
  },
  "message": "Login successful"
}
// Error 401 — wrong credentials (NOT 422)
// Error 422 — missing/invalid fields
```

---

### 🛡️ Admin Routes (auth:admin + throttle:600,1)

#### `POST /api/v1/admin/auth/logout` → revokes token, `200`

---

#### Brands — `apiResource` (full CRUD)
```json
// POST/PUT — StoreBrandRequest / UpdateBrandRequest
{
  "name_ar":        "string, required (bilingual pair)",
  "name_en":        "string, required (bilingual pair)",
  "description_ar": "string, optional, nullable",
  "description_en": "string, optional, nullable",
  "logo":           "file, optional, image, max:2048KB"
}
// ✅ Dashboard sends nameAr/nameEn which auto-converts to name_ar/name_en — OK
// ⚠️ BUT: dashboard sends single `name`/`description`, converts to name/description (NOT name_ar/name_en)
//         The code does: apiPayload = { nameAr: payload.name, nameEn: payload.name } 
//         After snake_case conversion: { name_ar: val, name_en: val } ✅ Correct
```

---

#### Categories — `apiResource` (full CRUD)
```json
// POST/PUT — StoreCategoryRequest / UpdateCategoryRequest
{
  "name_ar":        "string, required",
  "name_en":        "string, required",
  "description_ar": "string, optional, nullable",
  "description_en": "string, optional, nullable",
  "image":          "file, optional, image"
}
// Same camelCase→snake_case conversion applies — OK for name_ar/name_en
```

---

#### Products — `apiResource` (full CRUD)

```json
// POST — StoreProductRequest (ALL required):
{
  "name_ar":               "string, required, max:255",
  "name_en":               "string, required, max:255",
  "description":           "string, optional, nullable",
  "meta_description":      "string, optional, nullable",
  "product_type":          "enum: sim | mobile | other (required)",
  "primary_image":         "file, REQUIRED (image, max:5120KB)",
  "base_price":            "numeric, required, min:0",
  "cost_price":            "numeric, optional, nullable, min:0",
  "sale_price":            "numeric, optional, nullable, min:0",
  "sale_start_at":         "date, optional, nullable",
  "sale_end_at":           "date, optional, nullable, after_or_equal:sale_start_at",
  "sku":                   "string, optional, nullable, unique:products",
  "barcode":               "string, optional, nullable, unique:products",
  "quantity":              "integer, optional, min:0",
  "is_vat_included":       "boolean, optional",
  "has_extra_sim":         "boolean, optional",
  "active_on_app":         "boolean, optional",
  "active_on_website":     "boolean, optional",
  "brand_id":              "integer, optional, exists:brands",
  "category_id":           "integer, optional, exists:categories",
  "max_quantity_per_order": "integer, optional, nullable, min:1",
  "requires_shipping":     "boolean, optional",
  "weight":                "numeric, optional, nullable, min:0",
  "weight_unit":           "string, optional, nullable, max:20",
  "low_stock_threshold":   "integer, optional, nullable, min:0"
}
// ⚠️ CRITICAL: `primary_image` is REQUIRED for create — multipart/form-data
// ⚠️ Dashboard Product type uses: name, description, price, stock, sku, image
//    These map to different backend fields and miss many required/optional fields
```

---

#### Orders — `apiResource` except `store`, `destroy`
```json
// GET /orders — query params:
{
  "per_page": "integer (max 100)",
  "status":   "string (order_status filter)",
  "date_from": "date string",
  "date_to":   "date string"
}

// PATCH /orders/{id}/status — UpdateOrderStatusRequest:
{
  "status":               "required, in: pending|confirmed|processing|shipped|delivered|cancelled|refunded",
  "cancellation_reason":  "string, optional"
}
// ⚠️ Dashboard sends only { status } — missing cancellation_reason when cancelling

// PATCH /orders/{id}/payment-status — UpdatePaymentStatusRequest:
{
  "payment_status": "required, in: pending|paid|failed|refunded"
}
// ⚠️ Dashboard has NO updatePaymentStatus() function — feature missing
```

---

#### Clients — `apiResource` except `store`, `destroy`
```json
// GET /clients — query: per_page (max 100)
// Includes: orders_count, wallet balance

// PUT /clients/{id} — UpdateClientRequest:
{
  "name":      "string, optional",
  "email":     "email, optional, nullable, unique",
  "is_active": "boolean, optional"
}

// PATCH /clients/{id}/toggle-active — no body, toggles is_active
// GET /clients/{id}/orders — paginated client order history
// POST /clients/{id}/wallet — ManualWalletTransactionRequest:
{
  "amount":      "numeric, required, min:0.01",
  "type":        "required, in: credit|debit",
  "description": "string, required"
}
// ✅ Dashboard sends this correctly

// ❌ GET /clients/abandoned-carts — DOES NOT EXIST
// Dashboard calls this — 404 every time
```

---

#### Reviews — `only(['index', 'show', 'update'])`
```json
// GET /reviews — query: status (filter), per_page
// Includes: client, product, reply

// PUT /reviews/{id} — UpdateReviewStatusRequest:
{
  "status": "required, in: approved|rejected"
}
// ⚠️ Dashboard has no call for review update (approve/reject) — feature unused

// POST /reviews/{id}/reply — CreateReviewReplyRequest:
{
  "content": "string, required"
}
// ⚠️ Dashboard sends { reply: replyText } — backend expects { content } — FIELD MISMATCH → 422

// ❌ DELETE /reviews/{id} — DOES NOT EXIST
// Dashboard calls ReviewService.delete() → 404
```

---

#### Notifications — `only(['index', 'store'])`
```json
// POST /notifications — CreatePushNotificationRequest:
{
  "title":   "string, required",
  "content": "string, required"
}
// ⚠️ Dashboard sends { title, message } — backend expects { title, content } — FIELD MISMATCH

// POST /in-app-messages — CreateInAppMessageRequest:
{
  // (check CreateInAppMessageRequest for exact fields)
}

// ❌ PUT /notifications/{id}   — DOES NOT EXIST
// ❌ DELETE /notifications/{id} — DOES NOT EXIST
```

---

#### Settings — **4 separate GET + PUT endpoints** (NO unified `/settings`)

| Endpoint | Method | Request Body |
|----------|--------|--------------|
| `/settings/wallet` | GET | — |
| `/settings/wallet` | PUT | `{ "is_active": boolean }` |
| `/settings/tax` | GET | — |
| `/settings/tax` | PUT | `{ "tax_number": string\|null, "show_in_orders": boolean, "percentage": numeric 0-100 }` |
| `/settings/store-brand` | GET | — |
| `/settings/store-brand` | PUT | `{ "name": string, "logo": file\|null, "meta_description": string\|null, "email": email\|null, "phone": string\|null }` |
| `/settings/oto` | GET | — |
| `/settings/oto` | PUT | `{ "api_key": string, "shipping_address": string }` |

```
// ⚠️ CRITICAL: NO unified GET /settings endpoint
// ⚠️ NO /settings/payment-methods — these are seeded, no admin CRUD
// ⚠️ NO /settings/shipping-zones — not implemented
// ⚠️ updateTax sends { tax_rate } — backend expects { tax_number, show_in_orders, percentage }
// ⚠️ updateStoreBrand requires multipart/form-data if uploading logo
```

---

#### Dashboard Stats
```
GET /dashboard — returns store overview stats (no query params)
Response: DashboardResource (orders, revenue, clients, products counts)
```

---

## 🖥️ DASHBOARD FRONTEND — Detailed Issue Breakdown

### `lib/api-services.ts` Issues

#### ❌ Issue #1 — ReviewService.reply() — Wrong field name
```typescript
// lib/api-services.ts:165 — CURRENT (BROKEN):
return apiRequest<void>(`/reviews/${reviewId}/reply`, {
  method: 'POST',
  body: JSON.stringify({ reply: replyText }),  // ← sends "reply"
});

// Backend expects: { "content": "string" }
// Result: 422 Unprocessable Entity — "The content field is required."
```
**Fix:**
```typescript
body: JSON.stringify({ content: replyText }),
```

---

#### ❌ Issue #2 — SettingsService.updateTax() — Wrong fields
```typescript
// CURRENT (BROKEN):
return apiRequest<void>('/settings/tax', {
  method: 'PUT',
  body: JSON.stringify({ tax_rate: taxRate }),  // ← wrong field name
});

// Backend expects: { tax_number, show_in_orders, percentage }
// Result: 422 — "The percentage field is required."
```
**Fix:**
```typescript
async updateTax(payload: { tax_number?: string | null; show_in_orders: boolean; percentage: number }) {
  return apiRequest<void>('/settings/tax', {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}
```

---

#### ❌ Issue #3 — SettingsService.toggleWallet() — Wrong method + wrong endpoint
```typescript
// CURRENT (BROKEN):
return apiRequest<void>('/settings/wallet', { method: 'PATCH' });
// No body sent, uses PATCH

// Backend: PUT /settings/wallet with body { "is_active": boolean }
// Result: 405 Method Not Allowed
```
**Fix:**
```typescript
async updateWallet(isActive: boolean) {
  return apiRequest<void>('/settings/wallet', {
    method: 'PUT',
    body: JSON.stringify({ is_active: isActive }),
  });
}
```

---

#### ❌ Issue #4 — NotificationService.create() — Wrong field name
```typescript
// CURRENT (BROKEN):
body: JSON.stringify({ title, message })  // ← "message"

// Backend expects: { title, content }
// Result: 422 — "The content field is required."
```
**Fix:**
```typescript
body: JSON.stringify({ title: payload.title, content: payload.message }),
```

---

#### ❌ Issue #5 — SettingsService (10 ghost endpoints)
```typescript
// These all return 404 — endpoints don't exist on backend:
getSystemSettings()    → GET /settings
getSettings()          → GET /settings
update()               → PUT /settings
getPaymentMethods()    → GET /settings/payment-methods
createPaymentMethod()  → POST /settings/payment-methods
updatePaymentMethod()  → PUT /settings/payment-methods/{id}
deletePaymentMethod()  → DELETE /settings/payment-methods/{id}
getShippingZones()     → GET /settings/shipping-zones
createShippingZone()   → POST /settings/shipping-zones
updateShippingZone()   → PUT /settings/shipping-zones/{id}
deleteShippingZone()   → DELETE /settings/shipping-zones/{id}
```

---

#### ❌ Issue #6 — ClientService.getAbandonedCarts()
```typescript
return apiRequest<any[]>('/clients/abandoned-carts');
// → GET /api/v1/admin/clients/abandoned-carts — DOES NOT EXIST → 404
```

---

#### ❌ Issue #7 — TermService (4 broken calls)
```typescript
// All /terms endpoints → 404 — no such controller or routes exist
getAll()   → GET /terms
create()   → POST /terms
update()   → PUT /terms/{id}
delete()   → DELETE /terms/{id}
```

---

#### ❌ Issue #8 — ReviewService.delete() 
```typescript
return apiRequest<void>(`/reviews/${reviewId}`, { method: 'DELETE' });
// → DELETE /api/v1/admin/reviews/{id} — DOES NOT EXIST → 404
// Backend only supports: index, show, update (no destroy in apiResource)
```

---

#### ❌ Issue #9 — NotificationService.update() / delete()
```typescript
// PUT /notifications/{id}   → 404
// DELETE /notifications/{id} → 404
// Backend only supports: index, store
```

---

#### ⚠️ Issue #10 — Product/Brand/Category type field mismatch
```typescript
// Dashboard types/index.ts uses:
interface Product { name: string; description: string; price: number; stock: number; image: string; }

// api-services.ts maps this as:
apiPayload = { ...payload, nameAr: payload.name, nameEn: payload.name }
// After snake_case conversion → { name_ar: val, name_en: val } ✅ OK for bilingual name

// BUT: `description` stays as `description` (single field)
// Backend stores: `description` field  ✅ OK (single description field)
// BUT: `price` → stays as `price` after conversion → backend expects `base_price`  ⚠️ MISMATCH
// `stock` → `stock` but backend field is `quantity`  ⚠️ MISMATCH
// `image` → dashboard sends as `image`, backend expects `primary_image` as file  ⚠️ MISMATCH
```

---

#### ⚠️ Issue #11 — Dashboard uses `PUT` for product update
```typescript
// api-services.ts:54
return apiRequest<Product>(`/products/${id}`, { method: 'PUT', ... });
// Laravel apiResource supports both PUT and PATCH → ✅ OK functionally
// BUT: dashboard sends JSON body — if primary_image upload needed, must use multipart
```

---

#### ⚠️ Issue #12 — OrderService.updateStatus() missing cancellation_reason
```typescript
// Current:
body: JSON.stringify({ status })
// Backend accepts: { status, cancellation_reason? }
// When status = 'cancelled', should send cancellation_reason
```

---

## 🌐 WEBSITE FRONTEND (`gory_shop`) — Detailed Issue Breakdown

#### ❌ Issue #1 — getProfile() wrong endpoint
```typescript
// src/lib/api/endpoints/profile.ts:27 — CURRENT:
return apiClient.get<ApiProfile>("/profile");
// → GET /api/v1/profile → 404 (no such route)

// Backend: GET /api/v1/auth/me
// Response: { auth_user: { id, name, phone, email, google_id, is_active, ... } }
// ⚠️ ALSO: response wraps data under "auth_user" key, not directly
```
**Fix:**
```typescript
export async function getProfile(): Promise<ApiProfile> {
  const res = await apiClient.get<{ auth_user: ApiProfile }>("/auth/me");
  return res.auth_user;
}
```

---

#### ❌ Issue #2 — updateProfile() wrong HTTP method
```typescript
// CURRENT:
return apiClient.put<ApiProfile>("/profile", payload);
// → PUT /api/v1/profile → 405 Method Not Allowed

// Backend: PATCH /api/v1/profile
// Also supports multipart/form-data for image upload
```
**Fix:**
```typescript
return apiClient.patch<ApiProfile>("/profile", payload);
```

---

#### ❌ Issue #3 — getPaymentMethods() crosses auth boundary
```typescript
// CURRENT:
const settings = await apiClient.get<SettingsResponse>("/admin/settings");
// → GET /api/v1/admin/settings → 404 (endpoint doesn't exist)
// → Even if it did, it's admin-protected → 401

// Fix: Ask backend to add public endpoint GET /api/v1/payment-methods
```

---

#### ❌ Issue #4 — createReview() wrong fields
```typescript
// src/lib/api/endpoints/reviews.ts:30-34 — CURRENT:
interface CreateReviewPayload {
  rating: number;
  comment_ar?: string | null;
  comment_en?: string | null;
}
// Sends: { rating, comment_ar, comment_en }

// Backend (CreateReviewRequest) expects: { rating, content }
// "comment_ar" and "comment_en" are ignored, "content" missing → 422
```
**Fix:**
```typescript
interface CreateReviewPayload {
  rating: number;
  content: string;  // single content field, not bilingual
}
```

---

#### ❌ Issue #5 — mergeCart() sends no body
```typescript
// CURRENT:
return apiClient.post<ApiCart>("/cart/merge");
// Sends no body

// Backend (MergeCartRequest) requires: { "session_id": "string, required" }
// Result: 422 — "The session_id field is required."
```
**Fix:**
```typescript
export async function mergeCart(sessionId: string): Promise<ApiCart> {
  return apiClient.post<ApiCart>("/cart/merge", { session_id: sessionId });
}
```

---

#### ❌ Issue #6 — validateDiscount() missing required field
```typescript
// CURRENT:
return apiClient.post<ApiDiscountValidation>("/discounts/validate", payload);
// payload = { code: string }

// Backend (ValidateDiscountRequest) requires: { code, subtotal (numeric, required) }
// Result: 422 — "The subtotal field is required."
```
**Fix:**
```typescript
export async function validateDiscount(payload: { code: string; subtotal: number }) { ... }
```

---

#### ❌ Issue #7 — addCartItem() sends wrong option field name
```typescript
// cart.ts:22-30
interface AddToCartPayload {
  product_id: number;
  product_option_id?: number | null;  // ← "product_option_id"
  qty: number;                         // ← "qty"
}

// Backend expects:
// { product_id, option_id (NOT product_option_id), quantity (NOT qty) }
// Result: option is ignored silently, quantity causes 422
```
**Fix:**
```typescript
interface AddToCartPayload {
  product_id: number;
  option_id?: number | null;   // ✅
  quantity: number;             // ✅
}
```

---

#### ❌ Issue #8 — updateCartItem() sends wrong field name
```typescript
// CURRENT:
return apiClient.patch<ApiCart>(`/cart/items/${id}`, { qty });
// Backend expects: { quantity }
// Result: 422 — "The quantity field is required."
```

---

#### ⚠️ Issue #9 — Address fields mismatch
```typescript
// Website type (ApiAddress):
{ id, label, city, district, street, building, notes, is_default }

// Backend (StoreAddressRequest) expects:
{ address_line1, address_line2, city, country, postal_code }

// Website sends district/street/building — backend ignores them (not in validation)
// Backend address_line1/2 — website never sends these
// This means addresses created from website are mostly empty on backend
```

---

#### ⚠️ Issue #10 — placeOrder() field mismatch
```typescript
// Website orders.ts:19-30 (PlaceOrderPayload):
{
  payment_method_id: number; ✅
  address_id?: number;        ⚠️ marked optional, but backend requires it
  discount_code?: string;     ✅
  use_wallet?: boolean;       ⚠️ backend expects wallet_amount: number, not use_wallet: boolean
  notes?: string;             ⚠️ backend has no 'notes' field in validation
}
```

---

## 📊 COMPLETE SCORE CARDS

### Dashboard (`goory-dashboard`)

| Service | Calls | ✅ OK | 🔴 Broken | ⚠️ Partial |
|---------|-------|--------|----------|-----------|
| ProductService | 5 | 3 | 0 | 2 (field map issues) |
| OrderService | 3 | 2 | 0 | 1 (missing cancel reason) |
| ClientService | 5 | 4 | 1 | 0 |
| CouponService | 4 | 4 | 0 | 0 |
| ReviewService | 3 | 1 | 1 | 1 (reply wrong field) |
| CategoryService | 4 | 4 | 0 | 0 |
| BrandService | 4 | 4 | 0 | 0 |
| **SettingsService** | **14** | **3** | **11** | **0** |
| NotificationService | 5 | 2 | 2 | 1 (wrong field) |
| BannerService | 4 | 4 | 0 | 0 |
| PageService | 4 | 4 | 0 | 0 |
| SidebarService | 4 | 4 | 0 | 0 |
| **TermService** | **4** | **0** | **4** | **0** |
| DashboardService | 1 | 1 | 0 | 0 |
| **TOTAL** | **64** | **40** | **19** | **5** |

### Website (`gory_shop`)

| Module | Calls | ✅ OK | 🔴 Broken | ⚠️ Partial |
|--------|-------|--------|----------|-----------|
| Auth | 4 | 4 | 0 | 0 |
| Profile | 2 | 0 | 2 | 0 |
| Addresses | 5 | 3 | 0 | 2 (field names) |
| Wallet | 1 | 1 | 0 | 0 |
| Cart | 5 | 2 | 0 | 3 (field names) |
| Categories | 1 | 1 | 0 | 0 |
| Products | 2 | 2 | 0 | 0 |
| Orders | 3 | 3 | 0 | 0 |
| Discounts | 1 | 0 | 0 | 1 (missing subtotal) |
| **Payment** | **1** | **0** | **1** | **0** |
| Banners | 1 | 1 | 0 | 0 |
| Popups | 1 | 1 | 0 | 0 |
| Sidebar | 1 | 1 | 0 | 0 |
| Pages | 1 | 1 | 0 | 0 |
| Reviews | 3 | 2 | 0 | 1 (wrong fields) |
| **TOTAL** | **32** | **22** | **3** | **7** |

---

## 🎯 PRIORITIZED FIX PLAN

### P0 — Fix Immediately (Will break at runtime)

#### Backend fixes:
```php
// routes/api.php — inside admin auth group:

// 1. Add DELETE for reviews
Route::apiResource('reviews', AdminReviewController::class)
    ->only(['index', 'show', 'update', 'destroy']);

// 2. Add PUT/DELETE for notifications
Route::apiResource('notifications', AdminNotificationController::class)
    ->only(['index', 'store', 'update', 'destroy']);

// 3. Add unified settings GET + wallet toggle
Route::get('settings', [AdminSettingsController::class, 'getAll']);
Route::patch('settings/wallet/toggle', [AdminSettingsController::class, 'toggleWallet']);

// 4. Add abandoned-carts
Route::get('clients/abandoned-carts', [AdminClientController::class, 'abandonedCarts']);

// 5. Add public payment methods
// In public routes group:
Route::get('payment-methods', [PaymentMethodController::class, 'index']);
```

#### Dashboard fixes (`lib/api-services.ts`):
```typescript
// Fix 1 — ReviewService.reply
body: JSON.stringify({ content: replyText })  // was: { reply: replyText }

// Fix 2 — SettingsService.updateTax
body: JSON.stringify({ tax_number, show_in_orders, percentage })

// Fix 3 — SettingsService.toggleWallet
method: 'PUT', body: JSON.stringify({ is_active: true/false })

// Fix 4 — NotificationService.create
body: JSON.stringify({ title: payload.title, content: payload.message })
```

#### Website fixes:
```typescript
// Fix 1 — profile.ts
async function getProfile() { return apiClient.get("/auth/me") }
async function updateProfile(p) { return apiClient.patch("/profile", p) }  // PUT→PATCH

// Fix 2 — cart.ts
// option_id (not product_option_id), quantity (not qty)

// Fix 3 — reviews.ts
// Send { rating, content } not { rating, comment_ar, comment_en }

// Fix 4 — cart.ts mergeCart
async function mergeCart(sessionId: string) {
  return apiClient.post("/cart/merge", { session_id: sessionId })
}

// Fix 5 — discounts.ts
async function validateDiscount(payload: { code: string; subtotal: number })
```

### P1 — Fix Soon (Feature gaps / data issues)

| Fix | Files |
|-----|-------|
| Add `cancelOrder()` to website | `src/lib/api/endpoints/orders.ts` |
| Add favourites module to website | `src/lib/api/endpoints/favourites.ts` |
| Fix address field names (line1/2 vs district/street) | `src/lib/api/endpoints/profile.ts` + `src/lib/api/types.ts` |
| Fix `placeOrder()` — `address_id` required, `use_wallet` → `wallet_amount` | `src/lib/api/endpoints/orders.ts` |
| Add `OrderService.updatePaymentStatus()` to dashboard | `lib/api-services.ts` |
| Add `ClientService.getClientOrders()` to dashboard | `lib/api-services.ts` |
| Add `ReviewService.update()` (approve/reject) to dashboard | `lib/api-services.ts` |
| Fix Product type to use backend field names | `types/index.ts` + `lib/api-services.ts` |
| Add `Terms` backend controller + routes | Backend (new) |
| Add payment-methods/shipping-zones backend CRUD | Backend (new) |

---

## 🔍 UNUSED BACKEND FEATURES (Not called by either frontend)

| Endpoint | Notes |
|----------|-------|
| `GET /admin/clients/{id}/orders` | Client order history — missing in dashboard |
| `PATCH /admin/orders/{id}/payment-status` | Payment status — missing in dashboard |
| `GET/PUT /admin/reviews/{id}` | Review approve/reject — missing in dashboard |
| `GET /admin/settings/wallet` | Fetched individually — dashboard calls unified (doesn't exist) |
| `GET /admin/settings/tax` | Same as above |
| `GET /admin/settings/store-brand` | Same as above |
| `GET /admin/settings/oto` | Same as above |
| `POST /admin/import/old-store` | Salla CSV import — no UI |
| All product sub-resources | options, images, specs, highlights, badges, mobile-colors, storage, warranty — no UI |
| All popup CRUD | Admin can manage popups — no UI in dashboard |
| `GET /api/v1/favourites` | Wishlist — website never fetches |
| `POST /api/v1/favourites` | Add to wishlist — not implemented |
| `DELETE /api/v1/favourites/{id}` | Remove from wishlist — not implemented |
| `PATCH /api/v1/orders/{id}/cancel` | Cancel order — website has no cancel button |
