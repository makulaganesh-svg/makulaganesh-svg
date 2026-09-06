type BreakerState = "CLOSED" | "OPEN" | "HALF_OPEN";

/**
 * A minimal circuit breaker so we never hammer an official upstream API
 * during a high-severity weather event when it is already struggling.
 */
export class CircuitBreaker {
  private state: BreakerState = "CLOSED";
  private failureCount = 0;
  private openedAt = 0;

  constructor(
    private readonly failureThreshold: number,
    private readonly cooldownMs: number,
  ) {}

  canAttempt(): boolean {
    if (this.state === "OPEN") {
      if (Date.now() - this.openedAt >= this.cooldownMs) {
        this.state = "HALF_OPEN";
        return true;
      }
      return false;
    }
    return true;
  }

  onSuccess() {
    this.state = "CLOSED";
    this.failureCount = 0;
  }

  onFailure() {
    this.failureCount += 1;
    if (this.state === "HALF_OPEN" || this.failureCount >= this.failureThreshold) {
      this.state = "OPEN";
      this.openedAt = Date.now();
    }
  }

  getState() {
    return {
      state: this.state,
      failureCount: this.failureCount,
      openedAt: this.openedAt || null,
    };
  }
}
