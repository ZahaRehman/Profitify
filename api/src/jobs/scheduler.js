import cron from 'node-cron';
import logger from '../utils/logger.js';
import { tryAcquireCronLock, releaseCronLock } from './advisory-lock.js';
import { runPodSync4h } from './pod-sync-4h.job.js';
import { runNightlyReconciliation } from './nightly-reconciliation.job.js';

/** @type {ReturnType<typeof cron.schedule>[]} */
let scheduledTasks = [];

function timezone() {
  return process.env.SCHEDULE_TIMEZONE || 'UTC';
}

export function stopScheduledJobs() {
  for (const t of scheduledTasks) {
    try {
      t.stop();
    } catch (err) {
      logger.warn({ err: err.message }, 'scheduler: failed to stop task');
    }
  }
  scheduledTasks = [];
}

/**
 * In-process cron: 4-hourly POD sync; daily 02:00 UTC reconciliation.
 * Requires ENABLE_SCHEDULED_JOBS=true. Uses Postgres advisory locks for multi-instance safety.
 */
export function startScheduledJobs() {
  if (process.env.ENABLE_SCHEDULED_JOBS !== 'true') {
    logger.info('ENABLE_SCHEDULED_JOBS is not true — in-process cron disabled');
    return;
  }

  stopScheduledJobs();

  const tz = timezone();
  logger.info({ timezone: tz }, 'Starting in-process scheduled jobs');

  scheduledTasks.push(
    cron.schedule(
      '0 */4 * * *',
      async () => {
        const got = await tryAcquireCronLock('pod_sync_4h');
        if (!got) return;
        try {
          await runPodSync4h();
        } finally {
          await releaseCronLock('pod_sync_4h');
        }
      },
      { timezone: tz }
    )
  );

  scheduledTasks.push(
    cron.schedule(
      '0 2 * * *',
      async () => {
        const got = await tryAcquireCronLock('nightly_reconciliation');
        if (!got) return;
        try {
          await runNightlyReconciliation();
        } finally {
          await releaseCronLock('nightly_reconciliation');
        }
      },
      { timezone: tz }
    )
  );
}
