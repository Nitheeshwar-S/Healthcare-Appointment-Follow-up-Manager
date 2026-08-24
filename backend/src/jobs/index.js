const { startNotificationWorker } = require('./notificationWorker');
const { startReminderWorker } = require('./reminderWorker');
const { startHoldCleanupJob } = require('./holdCleanupJob');

const initBackgroundJobs = () => {
  console.log('[Jobs] Starting background workers and schedulers...');
  const notifTimer = startNotificationWorker();
  const reminderTimer = startReminderWorker();
  const holdTimer = startHoldCleanupJob();

  return {
    stop: () => {
      clearInterval(notifTimer);
      clearInterval(reminderTimer);
      clearInterval(holdTimer);
      console.log('[Jobs] Stopped background workers.');
    },
  };
};

module.exports = { initBackgroundJobs };
