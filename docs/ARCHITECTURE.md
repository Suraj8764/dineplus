# DinePlus architecture

Multi-tenant restaurant SaaS: one codebase and deployment, many isolated restaurants.

## Layers

```
UI (RSC / client components)
  -> Server Actions / Route Handlers   (parse with Zod, check permission)
    -> Service layer                    (business rules, transactions, audit)
      -> Tenant-scoped data access      (getTenantDb(session): forces restaurantId)
        -> MongoDB (Mongoose)
```

Feature code must not call `Model.find()` directly on tenant collections; it goes through `getTenantDb` (`src/lib/tenant-db.ts`).

## Routes (target)

| Route | Audience |
|---|---|
| `/super-admin/*` | Platform owner |
| `/app/*` | Restaurant admin and staff (role-based UI) |
| `/kitchen` | Kitchen display |
| `/r/[slug]/t/[code]` | Customer QR app (no login) |
| `/accept-invite/[token]` | Owner / staff activation |
| `/api/*` | Route handlers, webhooks |

Legacy routes (`/admin/*`, `/t/*`, `/activate/*`, `/r/[slug]/table/*`) stay working until the phase that replaces them, then redirect.

## Tenant isolation rules

1. Every tenant record has `restaurantId` and compound indexes starting with it.
2. `restaurantId` comes only from the server session. Public customer routes resolve it from the slug and verify the table session token.
3. `getTenantDb(session)` rejects any filter, document or update that names a different `restaurantId`.
4. Super Admin reaches tenant data only through `getTenantDbForPlatform(session, restaurantId)`.
5. Authorization is enforced server-side with the permission map in `src/lib/permissions.ts`.
6. Money is integer paise; rates are integer basis points (`src/lib/money.ts`).
7. Orders store a snapshot of item name, price, variant and add-ons.

## Roles and permissions

Roles: `super_admin`, `restaurant_admin`, `manager`, `waiter`, `kitchen`, `cashier`. The permission matrix lives in `src/lib/permissions.ts` (single source of truth; the legacy `owner` role maps to `restaurant_admin` until migrated).

## Collections, relationships, indexes

`r` = `restaurantId`. "Status" column: **live** = model in `src/models`, **P#** = existing model changes in that phase.

| Collection | Relationships | Indexes | Status |
|---|---|---|---|
| Users | r? -> Restaurants | `email` unique; `{r, role}` | live (role enum extended) |
| Restaurants | planId -> Plans | `slug` unique; `tenantId` unique; `status`; `planId` | live (additive) |
| RestaurantSettings | r (1:1) | `r` unique | P3 (GST, UPI, hours, onboarding) |
| Plans | - | `key` unique; `{isActive, sortOrder}` | live |
| Subscriptions | r (1:1), planId | `r` unique; `{status, renewsAt}` | live |
| Branches | r | `{r, code}` unique | live |
| Tables | r | `{r, tableNumber}` unique | P3 (floor position, soft delete) |
| QRCodes | r, tableId | `code` unique; `{r, tableId, active}`; `tableId` unique where `active` | live |
| MenuCategories | r | `{r, slug}` unique | live |
| MenuItems | r, categoryId, customizationGroupIds | `{r, categoryId, sortOrder}`; `{r, slug}` unique | P3 (paise, draft/published, soft delete) |
| MenuVariants | r, itemId | `{r, itemId, sortOrder}` | live |
| CustomizationGroups | r | `{r, sortOrder}` | live |
| Orders | r, tableId, sessionId | `{r, status, createdAt}`; `{r, tableId, createdAt}`; `{r, orderNumber}` unique | P4 (paise, full snapshot, sequence) |
| Payments | r, orderIds | `{r, createdAt}`; `razorpayPaymentId` unique sparse | P5/P6 |
| StaffAssignments | r, userId, branchId, tableIds | `{r, userId}` unique | live |
| CustomerSessions | r, tableId, qrCodeId | `sessionId` unique; `{r, tableId, expiresAt}`; TTL on `expiresAt` | live |
| Reviews | r, orderId | `{r, createdAt}`; `{r, orderId}` unique | live |
| Notifications | r, userId? | `{r, createdAt}`; `{r, userId, readAt}` | live |
| AuditLogs | r?, actorId | `{r, createdAt}`; `{action, createdAt}` | live |
| InviteTokens | r?, userId | `tokenHash` unique; TTL on `expiresAt` (+1 day) | live |
| AIScanJobs | r, createdBy | `{r, createdAt}` | live |
| Counters | r | `{r, key}` unique | live (order numbers) |

OrderItems are embedded in Orders as snapshots rather than a separate collection, so a menu or price edit can never change an existing bill.

## Design system

Stitch export is the source of truth (`stitch_reference/`, tokens in `hospitality_precision/DESIGN.md`). Tokens are mapped in `src/app/globals.css`: Plus Jakarta Sans (headlines, body) and Inter (labels, numerals, tabular figures), primary `#9d4300` / `#f97316`, radii 4/8/12 px, status colours for ready / preparing / alert.

## Phases

See the release plan: P1 foundations, P2 auth + super admin + provisioning, P3 onboarding + menu + tables/QR, P4 customer app, P5 orders/kitchen/staff, P6 AI scanner + Razorpay + floor map + reviews + PWA, P7 analytics, subscriptions, branches, hardening.
