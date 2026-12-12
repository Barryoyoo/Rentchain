/**
 * Tenna Kenya - Distributed Saga Pattern Orchestrator
 * Coordinates multi-step distributed PropTech workflows (bookings, escrows, payments)
 * with backward compensating transactions on step failures.
 */

const { db } = require('../db');
const logger = require('./logger');

class SagaStep {
  constructor(name, executeFn, compensateFn = null) {
    this.name = name;
    this.execute = executeFn;
    this.compensate = compensateFn;
  }
}

class Saga {
  constructor(name) {
    this.name = name;
    this.steps = [];
  }

  addStep(name, executeFn, compensateFn = null) {
    this.steps.push(new SagaStep(name, executeFn, compensateFn));
    return this;
  }

  async execute(initialContext = {}) {
    const sagaId = `saga_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const context = { ...initialContext, sagaId, stepResults: {} };
    const executedSteps = [];

    logger.info(`[Saga:${this.name}] Starting execution (${sagaId})...`);

    try {
      for (const step of this.steps) {
        logger.info(`[Saga:${this.name}] [${sagaId}] Executing step: '${step.name}'`);
        const result = await step.execute(context);
        context.stepResults[step.name] = result;
        executedSteps.push(step);
      }

      logger.info(`[Saga:${this.name}] [${sagaId}] All ${executedSteps.length} steps completed successfully.`);

      // Persist success log
      try {
        if (db) {
          await db.collection('saga_executions').insertOne({
            saga_id: sagaId,
            name: this.name,
            status: 'completed',
            executed_steps: executedSteps.map(s => s.name),
            context: sanitizeSagaContext(context),
            completed_at: new Date()
          });
        }
      } catch {}

      return { success: true, sagaId, context };
    } catch (err) {
      logger.error(`[Saga:${this.name}] [${sagaId}] Step execution failed: ${err.message}. Triggering compensating rollback...`);

      const compensationErrors = [];

      // Execute compensations in reverse order
      for (let i = executedSteps.length - 1; i >= 0; i--) {
        const step = executedSteps[i];
        if (typeof step.compensate === 'function') {
          try {
            logger.warn(`[Saga:${this.name}] [${sagaId}] Compensating step: '${step.name}'...`);
            await step.compensate(context, err);
            logger.info(`[Saga:${this.name}] [${sagaId}] Step '${step.name}' compensated successfully.`);
          } catch (compErr) {
            logger.error(`[Saga:${this.name}] [${sagaId}] Compensation failed for step '${step.name}': ${compErr.message}`);
            compensationErrors.push({ step: step.name, error: compErr.message });
          }
        }
      }

      // Persist compensation log
      try {
        if (db) {
          await db.collection('saga_executions').insertOne({
            saga_id: sagaId,
            name: this.name,
            status: 'compensated',
            failed_at_step: this.steps[executedSteps.length]?.name || 'unknown',
            error: err.message,
            compensated_steps: executedSteps.map(s => s.name),
            compensation_errors: compensationErrors,
            context: sanitizeSagaContext(context),
            failed_at: new Date()
          });
        }
      } catch {}

      const failure = new Error(`Saga '${this.name}' failed at step '${this.steps[executedSteps.length]?.name}': ${err.message}`);
      failure.sagaId = sagaId;
      failure.compensationErrors = compensationErrors;
      throw failure;
    }
  }
}

function sanitizeSagaContext(ctx) {
  const sanitized = { ...ctx };
  delete sanitized.stepResults;
  return sanitized;
}

// ─────────────────────────────────────────────────────────────
// Pre-configured Production Sagas
// ─────────────────────────────────────────────────────────────

/**
 * Short-Stay BnB Booking & Escrow Saga
 * 1. Reserve date tokens in booking_date_reservations
 * 2. Create booking stay in bookings collection
 * 3. Hold escrow funds in transactions ledger
 * 4. Dispatch SMS notification via async work queue
 */
function createBookingCheckoutSaga() {
  const saga = new Saga('BookingCheckoutSaga');

  // Step 1: Reserve Dates
  saga.addStep(
    'reserve_date_tokens',
    async (ctx) => {
      const { property_id, room_number, stay_dates, booking_id } = ctx;
      if (!stay_dates || stay_dates.length === 0) return { reserved: 0 };

      const reservationDocs = stay_dates.map(date_str => ({
        property_id: String(property_id),
        room_number: String(room_number),
        date_str,
        booking_id,
        created_at: new Date()
      }));

      await db.collection('booking_date_reservations').insertMany(reservationDocs, { ordered: true });
      return { reserved: reservationDocs.length };
    },
    // Compensation: Release dates if subsequent step fails
    async (ctx) => {
      await db.collection('booking_date_reservations').deleteMany({ booking_id: ctx.booking_id });
    }
  );

  // Step 2: Create Booking Record
  saga.addStep(
    'create_booking_record',
    async (ctx) => {
      const { bookingDoc } = ctx;
      await db.collection('bookings').insertOne(bookingDoc);
      return { booking_id: bookingDoc.booking_id };
    },
    // Compensation: Cancel booking record
    async (ctx) => {
      await db.collection('bookings').updateOne(
        { booking_id: ctx.booking_id },
        { $set: { status: 'cancelled_saga_rollback', cancelled_at: new Date() } }
      );
    }
  );

  // Step 3: Record Escrow Transaction
  saga.addStep(
    'record_escrow_hold',
    async (ctx) => {
      const { escrowDoc } = ctx;
      if (!escrowDoc) return { escrow: false };
      await db.collection('transactions').insertOne(escrowDoc);
      return { escrow_id: escrowDoc.transaction_id };
    },
    // Compensation: Reverse escrow transaction
    async (ctx) => {
      if (ctx.escrowDoc?.transaction_id) {
        await db.collection('transactions').updateOne(
          { transaction_id: ctx.escrowDoc.transaction_id },
          { $set: { status: 'reversed_saga_rollback', reversed_at: new Date() } }
        );
      }
    }
  );

  // Step 4: Dispatch Confirmation SMS
  saga.addStep(
    'dispatch_confirmation_alert',
    async (ctx) => {
      const { guest_phone, guest_name, total_amount, booking_id } = ctx;
      if (guest_phone) {
        const { workQueue } = require('./queue');
        const msg = `Tenna Stay: Reservation ${booking_id} confirmed for ${guest_name}. Total: KES ${Number(total_amount).toLocaleString()}. Welcome!`;
        workQueue.enqueueSMS(guest_phone, msg);
      }
      return { dispatched: true };
    },
    // Compensation: Notification step is non-reversible but logged
    async () => {}
  );

  return saga;
}

module.exports = {
  Saga,
  SagaStep,
  createBookingCheckoutSaga
};
