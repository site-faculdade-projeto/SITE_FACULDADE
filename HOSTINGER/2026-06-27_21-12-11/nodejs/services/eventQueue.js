const MAX_QUEUE_SIZE = Number(process.env.EVENT_QUEUE_MAX_SIZE || 2000);

const queue = [];
let processing = false;

const processNext = async () => {
  if (processing) return;
  processing = true;
  try {
    while (queue.length > 0) {
      const task = queue.shift();
      try {
        await task.handler();
      } catch (error) {
        console.error(`Falha na fila de eventos (${task.label}):`, error?.message || error);
      }
    }
  } finally {
    processing = false;
  }
};

const enqueueTask = (handler, label = 'event') => {
  if (typeof handler !== 'function') return false;
  if (queue.length >= MAX_QUEUE_SIZE) {
    queue.shift();
  }
  queue.push({ handler, label, queuedAt: Date.now() });
  setImmediate(() => {
    processNext();
  });
  return true;
};

const getQueueStats = () => ({
  size: queue.length,
  processing
});

const waitForIdle = async (timeoutMs = 2000) => {
  const startedAt = Date.now();
  while (processing || queue.length > 0) {
    if (Date.now() - startedAt > timeoutMs) return false;
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
  return true;
};

module.exports = {
  enqueueTask,
  getQueueStats,
  waitForIdle
};
