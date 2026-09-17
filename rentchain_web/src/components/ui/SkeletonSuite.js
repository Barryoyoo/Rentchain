import React from 'react';
import { cn } from '@/lib/utils';
import { Card, CardContent } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

/**
 * Specular Shimmer Box Base Primitive
 */
export const ShimmerBox = ({ className = '', rounded = 'rounded-xl', delay = 0, style, ...props }) => (
  <div
    className={cn(
      'shimmer-active bg-surface-alt/70 dark:bg-[#18211C] border border-border/40',
      rounded,
      className
    )}
    style={{
      ...(delay ? { '--shimmer-delay': `${delay}ms` } : {}),
      ...style,
    }}
    {...props}
  />
);

/**
 * 1:1 Pixel-Accurate Property Card Skeleton
 * Exactly mirrors PropertyCard.js geometry, aspect ratio, badges, and typography
 */
export const PropertyCardSkeleton = ({ delay = 0 }) => (
  <div
    className="rounded-2xl border border-border bg-card text-card-foreground overflow-hidden shadow-sm flex flex-col h-full"
    role="status"
    aria-busy="true"
    aria-label="Loading property..."
  >
    {/* Image Hero with Aspect Ratio */}
    <div
      className="relative h-64 overflow-hidden shrink-0 bg-surface-alt dark:bg-[#141A17] shimmer-active"
      style={{ '--shimmer-delay': `${delay}ms` }}
    >
      {/* Top Left Badge Skeleton */}
      <div className="absolute top-4 left-4 flex flex-col gap-2">
        <div className="h-6 w-24 rounded-full bg-black/30 dark:bg-white/10 backdrop-blur-md" />
      </div>

      {/* Top Right Comparison Button Skeleton */}
      <div className="absolute top-4 right-4">
        <div className="w-8 h-8 rounded-full bg-black/40 dark:bg-white/10 backdrop-blur-md" />
      </div>

      {/* Bottom Right Price Pill Skeleton */}
      <div className="absolute bottom-4 right-4">
        <div className="h-11 w-32 rounded-xl bg-black/60 dark:bg-black/80 backdrop-blur-md border border-white/10 flex flex-col justify-center px-3 gap-1">
          <div className="h-2 w-16 rounded bg-white/20" />
          <div className="h-3.5 w-24 rounded bg-white/40" />
        </div>
      </div>
    </div>

    {/* Content Body */}
    <div className="p-6 flex flex-col flex-grow space-y-3">
      {/* Title & Verified Tag */}
      <div className="flex justify-between items-start gap-2">
        <div
          className="h-5 w-3/5 rounded-lg bg-surface-alt dark:bg-[#1E2722] shimmer-active"
          style={{ '--shimmer-delay': `${delay + 60}ms` }}
        />
        <div className="h-5 w-18 rounded bg-primary/10 border border-primary/20" />
      </div>

      {/* Location */}
      <div className="flex items-center gap-1.5">
        <div className="w-3.5 h-3.5 rounded-full bg-primary/20" />
        <div
          className="h-3.5 w-2/5 rounded bg-surface-alt/80 dark:bg-[#18211C] shimmer-active"
          style={{ '--shimmer-delay': `${delay + 100}ms` }}
        />
      </div>

      {/* Bedroom / Amenity Tag */}
      <div className="h-7 w-36 rounded-lg bg-surface-alt/60 dark:bg-[#18211C] border border-border/40 shimmer-active my-1" />

      {/* Description lines */}
      <div className="space-y-1.5 pt-1">
        <div className="h-3 w-full rounded bg-surface-alt/60 dark:bg-[#18211C] shimmer-active" />
        <div className="h-3 w-4/5 rounded bg-surface-alt/40 dark:bg-[#141A17] shimmer-active" />
      </div>

      {/* Bottom Action Toolbar */}
      <div className="pt-4 border-t border-border flex items-center justify-between mt-auto">
        <div className="h-4 w-20 rounded bg-primary/20" />
        <div className="h-7 w-24 rounded-lg bg-emerald-500/10 border border-emerald-500/20" />
      </div>
    </div>
  </div>
);

/**
 * Grid of Property Cards with Staggered Wave Delays
 */
export const PropertyGridSkeleton = ({ count = 6 }) => (
  <div
    className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6"
    role="status"
    aria-busy="true"
    aria-label="Loading properties grid..."
  >
    <span className="sr-only">Loading properties...</span>
    {Array.from({ length: count }).map((_, i) => (
      <PropertyCardSkeleton key={i} delay={i * 120} />
    ))}
  </div>
);

/**
 * Dashboard Metric & Analytics Skeleton
 */
export const DashboardStatsSkeleton = () => (
  <div className="space-y-6" role="status" aria-busy="true" aria-label="Loading dashboard...">
    <span className="sr-only">Loading dashboard analytics...</span>
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {Array.from({ length: 4 }).map((_, i) => (
        <div
          key={i}
          className="p-5 rounded-3xl bg-card border border-border space-y-3 shimmer-active"
          style={{ '--shimmer-delay': `${i * 100}ms` }}
        >
          <div className="flex items-center justify-between">
            <div className="h-3 w-20 rounded bg-surface-alt dark:bg-[#18211C]" />
            <div className="h-8 w-8 rounded-xl bg-primary/10" />
          </div>
          <div className="h-6 w-28 rounded-lg bg-surface-alt dark:bg-[#18211C]" />
          <div className="h-2.5 w-16 rounded bg-surface-alt/60" />
        </div>
      ))}
    </div>

    {/* Chart Wireframe */}
    <div className="p-6 rounded-3xl bg-card border border-border space-y-4">
      <div className="flex justify-between items-center">
        <div className="h-4 w-44 rounded bg-surface-alt dark:bg-[#18211C] shimmer-active" />
        <div className="h-8 w-28 rounded-xl bg-surface-alt dark:bg-[#18211C] shimmer-active" />
      </div>
      <div className="h-64 rounded-2xl bg-surface-alt/40 dark:bg-[#141A17] border border-border/40 shimmer-active flex items-end justify-between p-6 gap-3">
        {Array.from({ length: 7 }).map((_, i) => (
          <div
            key={i}
            className="w-full bg-primary/10 rounded-t-lg transition-all"
            style={{
              height: `${25 + ((i * 13) % 65)}%`,
              animationDelay: `${i * 90}ms`,
            }}
          />
        ))}
      </div>
    </div>
  </div>
);

/**
 * Generic Data Table Skeleton Fallback
 */
export const TableSkeleton = ({ rows = 6, cols = 5 }) => (
  <div
    className="rounded-3xl border border-border bg-card overflow-hidden shadow-sm"
    role="status"
    aria-busy="true"
    aria-label="Loading table..."
  >
    <span className="sr-only">Loading records...</span>
    <div className="p-4 border-b border-border bg-surface-alt/50 dark:bg-[#141A17] flex gap-4">
      {Array.from({ length: cols }).map((_, c) => (
        <div key={c} className="h-3.5 rounded bg-surface-alt dark:bg-[#1E2722] flex-1 shimmer-active" />
      ))}
    </div>
    <div className="divide-y divide-border">
      {Array.from({ length: rows }).map((_, r) => (
        <div key={r} className="p-4 flex gap-4 items-center">
          {Array.from({ length: cols }).map((_, c) => (
            <div
              key={c}
              className="h-4 rounded bg-surface-alt/60 dark:bg-[#18211C] flex-1 shimmer-active"
              style={{ '--shimmer-delay': `${(r * 80) + (c * 25)}ms` }}
            />
          ))}
        </div>
      ))}
    </div>
  </div>
);

/**
 * 1:1 Pixel-Accurate Tenants Table Skeleton
 * Matches Tenants.js Table: Tenant (Avatar+ID), Contact (Email+Phone), Property (Title+Unit), Score, Actions
 */
export const TenantsTableSkeleton = ({ rows = 6 }) => (
  <Card className="overflow-hidden border border-border shadow-sm rounded-2xl" role="status" aria-busy="true" aria-label="Loading tenants...">
    <span className="sr-only">Loading tenants...</span>
    <CardContent className="p-0">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="table-header">Tenant</TableHead>
            <TableHead className="table-header">Contact</TableHead>
            <TableHead className="table-header">Property</TableHead>
            <TableHead className="table-header">Score</TableHead>
            <TableHead className="table-header text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {Array.from({ length: rows }).map((_, r) => {
            const delay = r * 90;
            return (
              <TableRow key={r}>
                {/* Tenant: Name + ID */}
                <TableCell className="table-cell">
                  <div className="space-y-1.5">
                    <div
                      className="h-4 w-32 rounded-md bg-surface-alt dark:bg-[#1E2722] shimmer-active"
                      style={{ '--shimmer-delay': `${delay}ms` }}
                    />
                    <div
                      className="h-2.5 w-20 rounded bg-surface-alt/70 dark:bg-[#18211C] shimmer-active"
                      style={{ '--shimmer-delay': `${delay + 30}ms` }}
                    />
                  </div>
                </TableCell>

                {/* Contact: Email + Phone with Icon Placeholders */}
                <TableCell className="table-cell">
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-1.5">
                      <div className="w-3.5 h-3.5 rounded bg-surface-alt/60 dark:bg-[#18211C]" />
                      <div
                        className="h-3 w-36 rounded bg-surface-alt/70 dark:bg-[#18211C] shimmer-active"
                        style={{ '--shimmer-delay': `${delay + 50}ms` }}
                      />
                    </div>
                    <div className="flex items-center gap-1.5">
                      <div className="w-3.5 h-3.5 rounded bg-surface-alt/60 dark:bg-[#18211C]" />
                      <div
                        className="h-3 w-28 rounded bg-surface-alt/70 dark:bg-[#18211C] shimmer-active"
                        style={{ '--shimmer-delay': `${delay + 70}ms` }}
                      />
                    </div>
                  </div>
                </TableCell>

                {/* Property: Title + Unit Tag */}
                <TableCell className="table-cell">
                  <div className="space-y-1.5">
                    <div
                      className="h-3.5 w-32 rounded bg-surface-alt dark:bg-[#1E2722] shimmer-active"
                      style={{ '--shimmer-delay': `${delay + 60}ms` }}
                    />
                    <div
                      className="h-2.5 w-16 rounded bg-surface-alt/60 dark:bg-[#18211C] uppercase"
                    />
                  </div>
                </TableCell>

                {/* Score Badge */}
                <TableCell className="table-cell">
                  <div className="flex items-center gap-1.5">
                    <div className="w-4 h-4 rounded-full bg-amber-500/20" />
                    <div
                      className="h-5 w-16 rounded-full bg-emerald-500/10 border border-emerald-500/20 shimmer-active"
                      style={{ '--shimmer-delay': `${delay + 80}ms` }}
                    />
                  </div>
                </TableCell>

                {/* Action Buttons: View, Lease, SMS, Delete */}
                <TableCell className="table-cell text-right">
                  <div className="flex justify-end gap-1.5">
                    {Array.from({ length: 4 }).map((_, i) => (
                      <div
                        key={i}
                        className="w-8 h-8 rounded-lg bg-surface-alt/70 dark:bg-[#18211C] border border-border/50 shimmer-active"
                        style={{ '--shimmer-delay': `${delay + (i * 20)}ms` }}
                      />
                    ))}
                  </div>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </CardContent>
  </Card>
);

/**
 * 1:1 Pixel-Accurate Transactions Table Skeleton
 * Matches Transactions.js Table: Receipt #, Property / Tenant, Amount, Type, Payment Method, Status, Date, Actions
 */
export const TransactionsTableSkeleton = ({ rows = 7 }) => (
  <Card className="overflow-hidden border border-border shadow-sm rounded-2xl" role="status" aria-busy="true" aria-label="Loading transactions...">
    <span className="sr-only">Loading transactions...</span>
    <CardContent className="p-0">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="table-header">Receipt</TableHead>
            <TableHead className="table-header">Property / Tenant</TableHead>
            <TableHead className="table-header">Amount</TableHead>
            <TableHead className="table-header">Type</TableHead>
            <TableHead className="table-header">Payment</TableHead>
            <TableHead className="table-header">Status</TableHead>
            <TableHead className="table-header">Date</TableHead>
            <TableHead className="table-header text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {Array.from({ length: rows }).map((_, r) => {
            const delay = r * 80;
            return (
              <TableRow key={r}>
                {/* Receipt: Icon + Mono Code */}
                <TableCell className="table-cell">
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 rounded bg-surface-alt/60 dark:bg-[#18211C]" />
                    <div
                      className="h-3.5 w-24 rounded font-mono bg-surface-alt dark:bg-[#1E2722] shimmer-active"
                      style={{ '--shimmer-delay': `${delay}ms` }}
                    />
                  </div>
                </TableCell>

                {/* Property & Tenant */}
                <TableCell className="table-cell">
                  <div className="space-y-1">
                    <div
                      className="h-3.5 w-32 rounded bg-surface-alt dark:bg-[#1E2722] shimmer-active"
                      style={{ '--shimmer-delay': `${delay + 30}ms` }}
                    />
                    <div
                      className="h-2.5 w-20 rounded bg-surface-alt/60 dark:bg-[#18211C] shimmer-active"
                      style={{ '--shimmer-delay': `${delay + 50}ms` }}
                    />
                  </div>
                </TableCell>

                {/* Amount */}
                <TableCell className="table-cell">
                  <div
                    className="h-4 w-20 rounded bg-surface-alt dark:bg-[#1E2722] font-semibold shimmer-active"
                    style={{ '--shimmer-delay': `${delay + 60}ms` }}
                  />
                </TableCell>

                {/* Type */}
                <TableCell className="table-cell">
                  <div
                    className="h-3.5 w-14 rounded bg-surface-alt/70 dark:bg-[#18211C]"
                  />
                </TableCell>

                {/* Payment Method Badge */}
                <TableCell className="table-cell">
                  <div
                    className="h-5 w-20 rounded-full bg-emerald-500/10 border border-emerald-500/20 shimmer-active"
                    style={{ '--shimmer-delay': `${delay + 70}ms` }}
                  />
                </TableCell>

                {/* Status Badge */}
                <TableCell className="table-cell">
                  <div
                    className="h-5 w-22 rounded-full bg-emerald-500/10 border border-emerald-500/20 shimmer-active"
                    style={{ '--shimmer-delay': `${delay + 90}ms` }}
                  />
                </TableCell>

                {/* Date */}
                <TableCell className="table-cell">
                  <div
                    className="h-3 w-24 rounded bg-surface-alt/60 dark:bg-[#18211C] shimmer-active"
                    style={{ '--shimmer-delay': `${delay + 110}ms` }}
                  />
                </TableCell>

                {/* Receipt Download Action */}
                <TableCell className="table-cell text-right">
                  <div className="flex justify-end">
                    <div
                      className="h-8 w-20 rounded-lg bg-surface-alt/70 dark:bg-[#18211C] border border-border/50 shimmer-active"
                      style={{ '--shimmer-delay': `${delay + 120}ms` }}
                    />
                  </div>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </CardContent>
  </Card>
);

/**
 * 1:1 Pixel-Accurate Audit Logs Table Skeleton
 * Matches AuditLogs.js: Timestamp, Initiator, Action, Resource, IP Address, Details
 */
export const AuditLogsTableSkeleton = ({ rows = 7 }) => (
  <Card className="overflow-hidden border border-border shadow-sm rounded-2xl" role="status" aria-busy="true" aria-label="Loading audit logs...">
    <span className="sr-only">Loading audit trail...</span>
    <CardContent className="p-0">
      <Table>
        <TableHeader>
          <TableRow className="bg-surface-alt/70">
            <TableHead className="text-xs font-bold uppercase tracking-wider py-3.5">Timestamp</TableHead>
            <TableHead className="text-xs font-bold uppercase tracking-wider py-3.5">Initiator</TableHead>
            <TableHead className="text-xs font-bold uppercase tracking-wider py-3.5">Action</TableHead>
            <TableHead className="text-xs font-bold uppercase tracking-wider py-3.5">Resource</TableHead>
            <TableHead className="text-xs font-bold uppercase tracking-wider py-3.5">IP Address</TableHead>
            <TableHead className="text-xs font-bold uppercase tracking-wider py-3.5 text-right">Details</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {Array.from({ length: rows }).map((_, r) => {
            const delay = r * 80;
            return (
              <TableRow key={r} className="hover:bg-surface-alt/30">
                <TableCell className="py-3">
                  <div
                    className="h-3.5 w-28 rounded font-mono bg-surface-alt dark:bg-[#1E2722] shimmer-active"
                    style={{ '--shimmer-delay': `${delay}ms` }}
                  />
                </TableCell>
                <TableCell className="py-3">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-xl bg-primary/10 shrink-0" />
                    <div
                      className="h-3.5 w-32 rounded bg-surface-alt dark:bg-[#1E2722] shimmer-active"
                      style={{ '--shimmer-delay': `${delay + 30}ms` }}
                    />
                  </div>
                </TableCell>
                <TableCell className="py-3">
                  <div
                    className="h-5 w-24 rounded-full bg-primary/10 border border-primary/20 shimmer-active"
                    style={{ '--shimmer-delay': `${delay + 60}ms` }}
                  />
                </TableCell>
                <TableCell className="py-3">
                  <div
                    className="h-5 w-20 rounded bg-surface-alt/60 dark:bg-[#18211C]"
                  />
                </TableCell>
                <TableCell className="py-3">
                  <div
                    className="h-3.5 w-20 rounded font-mono bg-surface-alt/70 dark:bg-[#18211C]"
                  />
                </TableCell>
                <TableCell className="py-3 text-right">
                  <div className="flex justify-end">
                    <div className="w-6 h-6 rounded-md bg-surface-alt/60 dark:bg-[#18211C]" />
                  </div>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </CardContent>
  </Card>
);

/**
 * 1:1 Pixel-Accurate Bookings Grid Skeleton
 * Matches Bookings.js cards: Property title, room #, status badge, dates card, guest info, action buttons
 */
export const BookingsGridSkeleton = ({ count = 6 }) => (
  <div
    className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
    role="status"
    aria-busy="true"
    aria-label="Loading bookings..."
  >
    <span className="sr-only">Loading bookings...</span>
    {Array.from({ length: count }).map((_, i) => {
      const delay = i * 110;
      return (
        <Card
          key={i}
          className="rounded-3xl border border-border/40 bg-card/40 overflow-hidden flex flex-col justify-between"
        >
          <CardContent className="p-6 space-y-4">
            {/* Header: Title + Room # + Status Badge */}
            <div className="flex justify-between items-start gap-2">
              <div className="space-y-1">
                <div
                  className="h-4 w-36 rounded-lg bg-surface-alt dark:bg-[#1E2722] shimmer-active"
                  style={{ '--shimmer-delay': `${delay}ms` }}
                />
                <div className="h-2.5 w-16 rounded bg-surface-alt/60 dark:bg-[#18211C]" />
              </div>
              <div
                className="h-5 w-20 rounded-full bg-emerald-500/10 border border-emerald-500/20 shimmer-active"
                style={{ '--shimmer-delay': `${delay + 30}ms` }}
              />
            </div>

            {/* Dates Card Box */}
            <div className="p-3.5 bg-background/50 rounded-2xl space-y-2 border border-border/20">
              <div className="flex justify-between items-center">
                <div className="h-3 w-16 rounded bg-surface-alt/60" />
                <div
                  className="h-3 w-24 rounded bg-surface-alt dark:bg-[#1E2722] shimmer-active"
                  style={{ '--shimmer-delay': `${delay + 50}ms` }}
                />
              </div>
              <div className="flex justify-between items-center">
                <div className="h-3 w-16 rounded bg-surface-alt/60" />
                <div
                  className="h-3 w-24 rounded bg-surface-alt dark:bg-[#1E2722] shimmer-active"
                  style={{ '--shimmer-delay': `${delay + 70}ms` }}
                />
              </div>
            </div>

            {/* Guest & Phone */}
            <div className="space-y-2 pt-1">
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded-full bg-primary/20" />
                <div
                  className="h-3 w-28 rounded bg-surface-alt/80 dark:bg-[#18211C] shimmer-active"
                  style={{ '--shimmer-delay': `${delay + 80}ms` }}
                />
              </div>
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded-full bg-primary/20" />
                <div
                  className="h-3 w-24 rounded bg-surface-alt/80 dark:bg-[#18211C] shimmer-active"
                  style={{ '--shimmer-delay': `${delay + 90}ms` }}
                />
              </div>
            </div>

            {/* Action Buttons Toolbar */}
            <div className="pt-3 border-t border-border/30 flex gap-2">
              <div className="h-8 flex-1 rounded-xl bg-surface-alt/70 dark:bg-[#18211C] border border-border/40 shimmer-active" />
              <div className="h-8 flex-1 rounded-xl bg-primary/10 border border-primary/20 shimmer-active" />
            </div>
          </CardContent>
        </Card>
      );
    })}
  </div>
);

/**
 * 1:1 Pixel-Accurate Users Table Skeleton
 * Matches Users.js: User, Email/Phone, Role, Status, Joined, Actions
 */
export const UsersTableSkeleton = ({ rows = 6 }) => (
  <Card className="overflow-hidden border border-border shadow-sm rounded-2xl" role="status" aria-busy="true" aria-label="Loading users...">
    <span className="sr-only">Loading user registry...</span>
    <CardContent className="p-0">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="table-header">User</TableHead>
            <TableHead className="table-header">Email / Phone</TableHead>
            <TableHead className="table-header">Role</TableHead>
            <TableHead className="table-header">Status</TableHead>
            <TableHead className="table-header text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {Array.from({ length: rows }).map((_, r) => {
            const delay = r * 80;
            return (
              <TableRow key={r}>
                <TableCell className="table-cell">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-primary/10 border border-primary/20 shrink-0" />
                    <div
                      className="h-4 w-28 rounded bg-surface-alt dark:bg-[#1E2722] shimmer-active"
                      style={{ '--shimmer-delay': `${delay}ms` }}
                    />
                  </div>
                </TableCell>
                <TableCell className="table-cell">
                  <div className="space-y-1">
                    <div
                      className="h-3.5 w-36 rounded bg-surface-alt/80 dark:bg-[#18211C] shimmer-active"
                      style={{ '--shimmer-delay': `${delay + 30}ms` }}
                    />
                    <div className="h-2.5 w-24 rounded bg-surface-alt/60 dark:bg-[#18211C]" />
                  </div>
                </TableCell>
                <TableCell className="table-cell">
                  <div
                    className="h-5 w-18 rounded-full bg-primary/10 border border-primary/20 shimmer-active"
                    style={{ '--shimmer-delay': `${delay + 50}ms` }}
                  />
                </TableCell>
                <TableCell className="table-cell">
                  <div
                    className="h-5 w-16 rounded-full bg-emerald-500/10 border border-emerald-500/20 shimmer-active"
                    style={{ '--shimmer-delay': `${delay + 70}ms` }}
                  />
                </TableCell>
                <TableCell className="table-cell text-right">
                  <div className="flex justify-end">
                    <div className="w-8 h-8 rounded-lg bg-surface-alt/70 dark:bg-[#18211C] border border-border/40" />
                  </div>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </CardContent>
  </Card>
);

/**
 * 1:1 Pixel-Accurate Verifications Table Skeleton
 * Matches Verifications.js: Property, Title Deed, Subdomain, Request Date, Status, Actions
 */
export const VerificationsTableSkeleton = ({ rows = 6 }) => (
  <Card className="overflow-hidden border border-border shadow-sm rounded-2xl" role="status" aria-busy="true" aria-label="Loading verifications...">
    <span className="sr-only">Loading property verification requests...</span>
    <CardContent className="p-0">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="table-header">Property</TableHead>
            <TableHead className="table-header">Title Deed / Parcel</TableHead>
            <TableHead className="table-header">Agency / Subdomain</TableHead>
            <TableHead className="table-header">Status</TableHead>
            <TableHead className="table-header text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {Array.from({ length: rows }).map((_, r) => {
            const delay = r * 80;
            return (
              <TableRow key={r}>
                <TableCell className="table-cell">
                  <div
                    className="h-4 w-36 rounded bg-surface-alt dark:bg-[#1E2722] shimmer-active"
                    style={{ '--shimmer-delay': `${delay}ms` }}
                  />
                </TableCell>
                <TableCell className="table-cell">
                  <div
                    className="h-3.5 w-28 rounded font-mono bg-surface-alt/80 dark:bg-[#18211C] shimmer-active"
                    style={{ '--shimmer-delay': `${delay + 30}ms` }}
                  />
                </TableCell>
                <TableCell className="table-cell">
                  <div
                    className="h-3.5 w-24 rounded bg-surface-alt/70 dark:bg-[#18211C]"
                  />
                </TableCell>
                <TableCell className="table-cell">
                  <div
                    className="h-5 w-20 rounded-full bg-amber-500/10 border border-amber-500/20 shimmer-active"
                    style={{ '--shimmer-delay': `${delay + 50}ms` }}
                  />
                </TableCell>
                <TableCell className="table-cell text-right">
                  <div className="flex justify-end gap-2">
                    <div className="h-8 w-20 rounded-lg bg-emerald-500/10 border border-emerald-500/20 shimmer-active" />
                    <div className="h-8 w-16 rounded-lg bg-red-500/10 border border-red-500/20" />
                  </div>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </CardContent>
  </Card>
);

/**
 * Chatbot Thinking / Typing Message Bubble Skeleton
 * Matches ChatbotWidget.js AI assistant responses
 */
export const ChatbotMessageSkeleton = () => (
  <div
    className="flex items-start gap-2 justify-start fade-in"
    role="status"
    aria-busy="true"
    aria-label="Assistant is thinking..."
  >
    <div className="w-7 h-7 rounded-xl bg-[#1E3A2F] text-[#F0F5F2] flex items-center justify-center flex-shrink-0 mt-0.5 border border-[#2D5A47]">
      <span className="w-2 h-2 rounded-full bg-[#A3C9B6] animate-ping" />
    </div>
    <div className="bg-card text-card-foreground border border-border rounded-2xl rounded-tl-none p-3.5 shadow-sm space-y-2 max-w-[80%]">
      <div className="h-3 w-44 rounded bg-surface-alt dark:bg-[#1E2722] shimmer-active" />
      <div
        className="h-3 w-56 rounded bg-surface-alt/80 dark:bg-[#18211C] shimmer-active"
        style={{ '--shimmer-delay': '120ms' }}
      />
      <div
        className="h-3 w-32 rounded bg-surface-alt/60 dark:bg-[#141A17] shimmer-active"
        style={{ '--shimmer-delay': '240ms' }}
      />
    </div>
  </div>
);

/**
 * Interactive Map Preview Skeleton
 * For Leaflet maps while tiles and geo pins load
 */
export const MapSkeleton = ({ className = 'h-[360px] sm:h-[480px]' }) => (
  <div
    className={cn(
      'rounded-3xl border border-border/50 bg-surface-alt/40 dark:bg-[#141A17] relative overflow-hidden flex items-center justify-center shimmer-active',
      className
    )}
    role="status"
    aria-busy="true"
    aria-label="Loading map view..."
  >
    {/* Mock Map Grid lines */}
    <div className="absolute inset-0 opacity-15 bg-[radial-gradient(#2D5A47_1px,transparent_1px)] [background-size:24px_24px]" />

    {/* Center pulsing map pin */}
    <div className="flex flex-col items-center gap-1.5 z-10">
      <div className="w-8 h-8 rounded-full bg-primary/30 border-2 border-primary flex items-center justify-center shadow-lg animate-bounce">
        <div className="w-3 h-3 rounded-full bg-primary" />
      </div>
      <div className="h-3 w-28 rounded-full bg-primary/20 backdrop-blur-md" />
    </div>

    {/* Mock Zoom Control Top Right */}
    <div className="absolute top-4 right-4 flex flex-col gap-1 z-10">
      <div className="w-8 h-8 rounded-xl bg-card/80 border border-border shadow-sm flex items-center justify-center font-bold text-xs">+</div>
      <div className="w-8 h-8 rounded-xl bg-card/80 border border-border shadow-sm flex items-center justify-center font-bold text-xs">-</div>
    </div>
  </div>
);

/**
 * 1:1 Pixel-Accurate Property Detail Page Skeleton
 * Matches PublicPropertyView.js and PropertyDetail.js gallery, specs, amenities & sidebar
 */
export const PropertyDetailSkeleton = () => (
  <div className="min-h-screen bg-background relative pb-16 font-sans text-foreground" role="status" aria-busy="true">
    <span className="sr-only">Loading property details...</span>
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-8">
      {/* Top Breadcrumb & Action Row */}
      <div className="flex justify-between items-center">
        <div className="h-4 w-40 rounded-lg bg-surface-alt dark:bg-[#18211C] shimmer-active" />
        <div className="flex gap-2">
          <div className="h-9 w-24 rounded-xl bg-surface-alt dark:bg-[#18211C] shimmer-active" />
          <div className="h-9 w-9 rounded-xl bg-surface-alt dark:bg-[#18211C] shimmer-active" />
        </div>
      </div>

      {/* Gallery Grid Skeleton */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 rounded-3xl overflow-hidden">
        <div className="lg:col-span-2 h-[340px] sm:h-[460px] bg-surface-alt dark:bg-[#141A17] rounded-3xl shimmer-active" />
        <div className="grid grid-cols-2 lg:grid-cols-1 gap-4">
          <div className="h-[160px] sm:h-[220px] bg-surface-alt dark:bg-[#18211C] rounded-2xl shimmer-active" />
          <div className="h-[160px] sm:h-[220px] bg-surface-alt dark:bg-[#18211C] rounded-2xl shimmer-active" />
        </div>
      </div>

      {/* Main Content & Sidebar Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column: Details & Specs */}
        <div className="lg:col-span-2 space-y-8">
          {/* Header Block */}
          <div className="p-6 rounded-3xl bg-card border border-border space-y-4">
            <div className="flex flex-wrap gap-2">
              <div className="h-6 w-28 rounded-full bg-primary/10 border border-primary/20 shimmer-active" />
              <div className="h-6 w-36 rounded-full bg-emerald-500/10 border border-emerald-500/20 shimmer-active" />
            </div>
            <div className="h-8 w-4/5 rounded-xl bg-surface-alt dark:bg-[#1E2722] shimmer-active" />
            <div className="h-4 w-52 rounded-lg bg-surface-alt/60 dark:bg-[#18211C] shimmer-active" />

            {/* 4-Column Spec Chips */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-border">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="p-3 rounded-2xl bg-surface-alt/50 dark:bg-[#141A17] border border-border/40 space-y-1.5 shimmer-active">
                  <div className="h-2.5 w-12 rounded bg-surface-alt dark:bg-[#18211C]" />
                  <div className="h-4 w-16 rounded bg-surface-alt dark:bg-[#1E2722]" />
                </div>
              ))}
            </div>
          </div>

          {/* Description Block */}
          <div className="p-6 rounded-3xl bg-card border border-border space-y-3">
            <div className="h-5 w-32 rounded-lg bg-surface-alt dark:bg-[#1E2722] shimmer-active" />
            <div className="space-y-2 pt-2">
              <div className="h-3.5 w-full rounded bg-surface-alt/60 dark:bg-[#18211C] shimmer-active" />
              <div className="h-3.5 w-full rounded bg-surface-alt/60 dark:bg-[#18211C] shimmer-active" />
              <div className="h-3.5 w-3/4 rounded bg-surface-alt/40 dark:bg-[#141A17] shimmer-active" />
            </div>
          </div>

          {/* Amenities Grid Block */}
          <div className="p-6 rounded-3xl bg-card border border-border space-y-4">
            <div className="h-5 w-28 rounded-lg bg-surface-alt dark:bg-[#1E2722] shimmer-active" />
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="h-10 rounded-xl bg-surface-alt/50 dark:bg-[#18211C] border border-border/40 shimmer-active" />
              ))}
            </div>
          </div>
        </div>

        {/* Right Column: Pricing & Booking Card Sidebar */}
        <div className="space-y-6">
          <div className="p-6 rounded-3xl bg-card border border-border shadow-xl space-y-5 sticky top-24">
            <div className="space-y-1.5">
              <div className="h-3 w-20 rounded bg-surface-alt dark:bg-[#18211C] shimmer-active" />
              <div className="h-9 w-44 rounded-xl bg-surface-alt dark:bg-[#1E2722] shimmer-active" />
            </div>

            <div className="p-4 rounded-2xl bg-surface-alt/50 dark:bg-[#141A17] border border-border/40 space-y-2.5">
              <div className="flex justify-between">
                <div className="h-3 w-20 rounded bg-surface-alt dark:bg-[#18211C]" />
                <div className="h-3 w-16 rounded bg-surface-alt dark:bg-[#18211C]" />
              </div>
              <div className="flex justify-between">
                <div className="h-3 w-24 rounded bg-surface-alt dark:bg-[#18211C]" />
                <div className="h-3 w-12 rounded bg-surface-alt dark:bg-[#18211C]" />
              </div>
            </div>

            <div className="space-y-3 pt-2">
              <div className="h-12 w-full rounded-2xl bg-primary/20 border border-primary/30 shimmer-active" />
              <div className="h-12 w-full rounded-2xl bg-emerald-500/10 border border-emerald-500/20 shimmer-active" />
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
);

/**
 * Sleek Top Route Transition Skeleton
 * Renders glowing slim progress line at the very top + clean content wireframe
 */
export const PageSkeleton = () => (
  <div className="min-h-screen bg-background relative font-sans" role="status" aria-busy="true">
    {/* Glowing Top Progress Line */}
    <div className="top-route-loader" />

    {/* Realistic Content Wireframe */}
    <div className="max-w-7xl mx-auto px-6 py-10 space-y-8">
      {/* Header bar */}
      <div className="flex justify-between items-center pb-6 border-b border-border">
        <div className="space-y-2">
          <div className="h-7 w-56 rounded-xl bg-surface-alt dark:bg-[#1E2722] shimmer-active" />
          <div className="h-3.5 w-80 rounded bg-surface-alt/60 dark:bg-[#18211C] shimmer-active" />
        </div>
        <div className="flex gap-2.5">
          <div className="h-10 w-28 rounded-xl bg-surface-alt dark:bg-[#18211C] shimmer-active" />
          <div className="h-10 w-10 rounded-xl bg-surface-alt dark:bg-[#18211C] shimmer-active" />
        </div>
      </div>

      {/* Cards Grid Skeleton */}
      <PropertyGridSkeleton count={6} />
    </div>
  </div>
);
