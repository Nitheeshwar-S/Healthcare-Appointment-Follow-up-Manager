const slotHoldService = require('../services/slotHold.service');

const startHoldCleanupJob = () => {
  const interval = setInterval(async () => {
    try {
      await slotHoldService.cleanupExpiredHolds();
    } catch (err) {
      console.error('[HoldCleanupJob Error]', err);
    }
  }, 15000); // Poll every 15s

  return interval;
};

module.exports = { startHoldCleanupJob };
