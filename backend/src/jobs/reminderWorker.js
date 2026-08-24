const reminderService = require('../services/reminder.service');

const startReminderWorker = () => {
  const interval = setInterval(async () => {
    try {
      await reminderService.processPendingReminders();
    } catch (err) {
      console.error('[ReminderWorker Error]', err);
    }
  }, 30000); // Poll every 30s

  return interval;
};

module.exports = { startReminderWorker };
