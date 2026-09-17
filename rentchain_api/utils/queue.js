const EventEmitter = require('events');

class AsyncWorkQueue extends EventEmitter {
  constructor(concurrency = 5) {
    super();
    this.concurrency = concurrency;
    this.running = 0;
    this.queue = [];
  }

  add(jobName, handler, payload = {}, maxRetries = 3) {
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

  async processNext() {
    if (this.running >= this.concurrency || this.queue.length === 0) {
      return;
    }

    const job = this.queue.shift();
    if (!job) return;

    this.running++;
    try {
      await job.handler(job.payload);
      this.emit('completed', job);
    } catch (err) {
      job.retries++;
      if (job.retries < job.maxRetries) {
        const delay = Math.pow(2, job.retries) * 1000;
        setTimeout(() => {
          this.queue.push(job);
          this.processNext();
        }, delay);
      } else {
        this.emit('failed', { job, error: err.message });
        console.error(`[Queue Job Failed] ${job.name} (${job.id}):`, err.message);
      }
    } finally {
      this.running--;
      this.processNext();
    }
  }

  getStats() {
    return {
      pending: this.queue.length,
      running: this.running,
      concurrency: this.concurrency
    };
  }
}

const workQueue = new AsyncWorkQueue(8);

module.exports = {
  workQueue
};
