# RentChain Performance & Optimization Implementation Plan

This document outlines the step-by-step technical implementation to optimize the RentChain platform across the database, backend, and frontend.

## Phase 1: Database & Backend Core (Week 1)
*Focus: Resolving severe bottlenecks, implementing caching, and securing endpoints.*

1. **Database Indexing & N+1 Query Resolution**
   - Identify missing indexes on MongoDB collections (e.g., `properties.company_id`, `transactions.tenant_id`, `users.email`).
   - Audit Express route handlers to replace iterative DB calls (N+1 queries) with MongoDB `$lookup` aggregations.
2. **Implementation of Pagination**
   - Update all `GET` endpoints that return arrays (properties, tenants, transactions) to accept `page` and `limit` queries.
   - Return `{ data, total, page, totalPages }` payloads.
3. **API Payload Compression & Connection Pooling**
   - Add `compression` middleware to the Express server to enable Gzip/Brotli.
   - Configure MongoDB driver connection pooling limits in `db.js`.
4. **Rate Limiting & Idempotency**
   - Apply `express-rate-limit` to global API routes, with stricter limits on `/auth` and `/pay` endpoints.
   - Implement `Idempotency-Key` headers for all M-Pesa STK push routes.

## Phase 2: Frontend Optimization (Week 2)
*Focus: Perceived performance, bundle size reduction, and render efficiency.*

1. **Debouncing & Lazy Loading**
   - Implement `useDebounce` hook in React for search inputs (e.g., property search filters).
   - Add `React.lazy()` and `Suspense` for heavy route components (e.g., Admin Dashboard, Analytics).
2. **Skeleton Loaders & Optimistic UI**
   - Build reusable `<SkeletonSuite />` components to display while fetching data, preventing layout shifts.
   - Refactor critical mutations (e.g., "Like Property", "Mark Paid") to use optimistic UI updates (updating state before awaiting backend response).
3. **Image Optimization & Chunk Splitting**
   - Configure Vite to split vendor chunks (node_modules) separately from application code.
   - Implement lazy image loading (`loading="lazy"`) and enforce responsive image formats (WebP).
4. **Unnecessary Render Auditing**
   - Audit `PropertiesComponents.js` and other complex views.
   - Wrap expensive child components in `React.memo` and memoize complex derived state using `useMemo`.

## Phase 3: Advanced Caching & Infrastructure (Week 3)
*Focus: Edge caching and global speed.*

1. **Redis Server-Side Caching**
   - Integrate `ioredis` to cache slow, read-heavy queries (like aggregated platform stats).
   - Implement cache invalidation strategies on `POST`/`PUT` requests.
2. **Client-Side Cache Control**
   - Set standard HTTP `Cache-Control` headers for static API data (e.g., property categories, agency branding).
3. **CDN Setup**
   - Route static assets and user uploads through a CDN (e.g., Cloudflare) to offload bandwidth from the primary Node.js server.
4. **Lighthouse Audits & Deferring Scripts**
   - Audit production build with Lighthouse.
   - Ensure non-critical scripts (Chatbots, Analytics) are loaded with the `defer` or `async` attribute.
