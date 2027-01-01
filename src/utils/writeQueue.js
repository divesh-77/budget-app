import { applyBudgetChange } from './budgetData.js';

// Compute each change against the last durable snapshot. A rejected write
// must never leak into a later update (or trigger an optimistic success).
export function createWriter(read, write, publish) {
  let tail = Promise.resolve();
  return (change) => {
    const operation = tail.then(async () => {
      const next = applyBudgetChange(read(), change);
      if (next === read()) return;
      await write(next);
      publish(next);
    });
    tail = operation.catch(() => {});
    return operation;
  };
}
