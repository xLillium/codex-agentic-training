export class RetryQueue {
  #pending = new Map();
  #dead = [];
  #sequence = 0;
  #clock;
  #baseDelayMs;
  #maxAttempts;

  constructor({ clock = Date.now, baseDelayMs = 100, maxAttempts = 3 } = {}) {
    if (typeof clock !== 'function' || !Number.isSafeInteger(baseDelayMs) || baseDelayMs < 1 ||
        !Number.isSafeInteger(maxAttempts) || maxAttempts < 1 || maxAttempts > 32) {
      throw new RangeError('Invalid retry settings');
    }
    this.#clock = clock;
    this.#baseDelayMs = baseDelayMs;
    this.#maxAttempts = maxAttempts;
  }

  enqueue(run) {
    if (typeof run !== 'function') throw new TypeError('Expected job function');
    const id = ++this.#sequence;
    this.#pending.set(id, { id, run, attempts: 0, due: this.#clock() });
    return id;
  }

  async runDue() {
    // Claim a snapshot before awaiting, including when two callers drain at once.
    const now = this.#clock();
    const ready = [...this.#pending.values()].filter(job => job.due <= now);
    for (const job of ready) this.#pending.delete(job.id);
    for (const job of ready) {
      job.attempts += 1;
      try {
        await job.run();
      } catch (error) {
        if (job.attempts >= this.#maxAttempts) {
          this.#dead.push({ id: job.id, attempts: job.attempts, reason: String(error?.message ?? error) });
        } else {
          job.due = this.#clock() + this.#baseDelayMs * 2 ** (job.attempts - 1);
          this.#pending.set(job.id, job);
        }
      }
    }
  }

  getDeadLetters() {
    return structuredClone(this.#dead);
  }
}
