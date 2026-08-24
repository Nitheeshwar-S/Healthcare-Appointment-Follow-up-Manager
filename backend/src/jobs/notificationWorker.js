const notificationService = require('../services/notification.service');

const startNotificationWorker = () => {
  const interval = setInterval(async () => {
    try {
      await notificationService.processPendingNotifications();
    } catch (err) {
      console.error('[NotificationWorker Error]', err);
    }
  }, 10000); // Poll every 10s

  return interval;
};

module.exports = { startNotificationWorker };
