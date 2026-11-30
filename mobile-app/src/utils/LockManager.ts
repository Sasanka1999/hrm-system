class LockManagerClass {
  private bypassUntil: number = 0;

  setBypassLock(bypass: boolean, durationMs: number = 0) {
    if (bypass) {
      this.bypassUntil = Date.now() + durationMs;
    } else {
      this.bypassUntil = 0;
    }
  }

  isLockBypassed(): boolean {
    return Date.now() < this.bypassUntil;
  }
}

export const LockManager = new LockManagerClass();