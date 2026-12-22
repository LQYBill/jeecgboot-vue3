type Estimate = (isCurrent: () => boolean) => Promise<void>;

// A cancelled HTTP request can still run on the server. Wait for it to settle,
// keeping only the newest selection while a calculation is active.
export function createEstimateQueue(delay = 350) {
  let revision = 0;
  let running = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let pending: Estimate | undefined;

  function clear() {
    revision++;
    clearTimeout(timer);
    pending = undefined;
  }

  async function drain() {
    if (running || !pending) return;
    const task = pending;
    const id = revision;
    pending = undefined;
    running = true;
    try {
      await task(() => id === revision);
    } catch (error) {
      if (id === revision) console.error(error);
    } finally {
      running = false;
      if (pending) void drain();
    }
  }

  function schedule(task: Estimate) {
    clear();
    timer = setTimeout(() => {
      pending = task;
      void drain();
    }, delay);
  }

  return { schedule, clear };
}
