// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const { enqueueTask, waitForIdle, getQueueStats } = require('../../server/services/eventQueue');

describe('Fila assíncrona de eventos', () => {
  it('processa tarefas enfileiradas em ordem', async () => {
    const executed = [];
    enqueueTask(async () => {
      executed.push('A');
    }, 'taskA');
    enqueueTask(async () => {
      executed.push('B');
    }, 'taskB');

    const drained = await waitForIdle(2000);
    expect(drained).toBe(true);
    expect(executed).toEqual(['A', 'B']);
  });

  it('retorna estatísticas da fila', async () => {
    const stats = getQueueStats();
    expect(typeof stats.size).toBe('number');
    expect(typeof stats.processing).toBe('boolean');
  });
});

