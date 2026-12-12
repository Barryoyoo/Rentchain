const EventEmitter = require('events');
const { db } = require('../db');
const logger = require('./logger');

class AsyncWorkQueue extends EventEmitter {
  constructor(concurrency = 8) {
    super();
    this.concurrency = concurrency;
    this.running = 0;
    this.queue = [];
    this.handlers = new Map();
    this.completedCount = 0;
    this.failedCount = 0;
  }

  /**
   * Register a named worker handler for background execution and DLQ replay
   */
  registerHandler(jobName, handler) {
    this.handlers.set(jobName, handler);
    return this;
  }

  /**
   * Enqueue a job with exponential backoff & DLQ protection
   */
  add(jobName, handlerOrPayload, maybePayload = {}, maxRetries = 3) {
    let handler;
    let payload;

    if (typeof handlerOrPayload === 'function') {
      handler = handlerOrPayload;
      payload = maybePayload;
    } else {
      payload = handlerOrPayload;
      handler = this.handlers.get(jobName);
      if (!handler) {
        throw new Error(`No registered handler found for background job: ${jobName}`);
      }
    }

    const job = {
      id: `job_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      name: jobName,
      handler,
      payload,
      retries: 0,
      maxRetries,
      createdAt: new Date()
    };

    this.queue.push(job);
    this.processNext();
    return job.id;
  }

  /**
   * Internal scheduler executing concurrency-bounded async work
   */
  async processNext() {
    if (this.running >= this.concurrency || this.queue.length === 0) {
      return;
    }

    const job = this.queue.shift();
    if (!job) return;

    this.running++;
    try {
      await job.handler(job.payload);
      this.completedCount++;
      this.emit('completed', job);
    } catch (err) {
      job.retries++;
      if (job.retries < job.maxRetries) {
        // Exponential backoff with randomized jitter to prevent thundering herd
        const baseDelay = Math.pow(2, job.retries) * 1000;
        const jitter = Math.floor(Math.random() * 500);
        const delay = baseDelay + jitter;

        logger.warn(`[Queue Retry] Job ${job.name} (${job.id}) attempt ${job.retries}/${job.maxRetries} failed: ${err.message}. Retrying in ${delay}ms...`);
        setTimeout(() => {
          this.queue.push(job);
          this.processNext();
        }, delay);
      } else {
        this.failedCount++;
        this.emit('failed', { job, error: err.message });
        logger.error(`[Queue Job Exceeded Retries -> DLQ] ${job.name} (${job.id}): ${err.message}`);

        // Persist to Dead Letter Queue (DLQ) in MongoDB
        try {
          if (db) {
            await db.collection('dead_letter_jobs').insertOne({
              job_id: job.id,
              job_name: job.name,
              payload: job.payload,
              error: err.message,
              stack: err.stack,
              attempts: job.retries,
              status: 'unresolved',
              failed_at: new Date()
            });
          }
        } catch (dlqErr) {
          logger.error(`[DLQ Persistence Failed] ${dlqErr.message}`);
        }
      }
    } finally {
      this.running--;
      this.processNext();
    }
  }

  /**
   * Retry a failed job stored in the Dead Letter Queue
   */
  async retryDlqJob(dlqJobId) {
    if (!db) throw new Error('Database connection unavailable');
    const record = await db.collection('dead_letter_jobs').findOne({ job_id: dlqJobId });
    if (!record) throw new Error('DLQ job not found');

    const handler = this.handlers.get(record.job_name);
    if (!handler) throw new Error(`No registered handler found for job: ${record.job_name}`);

    // Update status to retried
    await db.collection('dead_letter_jobs').updateOne(
      { job_id: dlqJobId },
      { $set: { status: 're-queued', retried_at: new Date() } }
    );

    return this.add(record.job_name, record.payload);
  }

  /**
   * Convenience dispatcher: Asynchronous SMS notification
   */
  enqueueSMS(phone, message) {
    return this.add('send_sms', { phone, message });
  }

  /**
   * Convenience dispatcher: Asynchronous Email notification
   */
  enqueueEmail(options) {
    return this.add('send_email', options);
  }

  /**
   * Queue Health & Operational Metrics
   */
  getStats() {
    return {
      pending: this.queue.length,
      running: this.running,
      concurrency: this.concurrency,
      completed_total: this.completedCount,
      failed_total: this.failedCount
    };
  }
}

const workQueue = new AsyncWorkQueue(8);

// Register Default Handlers
try {
  const { sendSMS } = require('./sms');
  workQueue.registerHandler('send_sms', async (payload) => {
    await sendSMS(payload.phone, payload.message);
  });
} catch (e) {}

try {
  const { sendEmail } = require('./email');
  workQueue.registerHandler('send_email', async (payload) => {
    await sendEmail(payload);
  });
} catch (e) {}

module.exports = {
  workQueue,
  AsyncWorkQueue
};
