const calendarService = require('../services/calendar.service');

const getConnectUrl = async (req, res) => {
  const url = calendarService.getAuthUrl(req.user.id);
  if (!url) {
    return res.status(200).json({
      success: true,
      configured: false,
      message: 'Google Calendar OAuth is not configured with CLIENT_ID.',
      url: null,
    });
  }

  res.status(200).json({
    success: true,
    configured: true,
    url,
  });
};

const handleCallback = async (req, res, next) => {
  try {
    const { code, state } = req.query; // state contains userId
    if (!code) {
      return res.status(400).send('Authorization code missing.');
    }

    await calendarService.handleCallback(code, state || req.user?.id);
    res.send(`
      <h2>Google Calendar Connected Successfully!</h2>
      <p>You can close this window and return to your application.</p>
      <script>setTimeout(() => window.close(), 3000);</script>
    `);
  } catch (error) {
    next(error);
  }
};

const syncAppointment = async (req, res, next) => {
  try {
    const { appointmentId } = req.params;
    await calendarService.createAppointmentEvent(appointmentId);
    res.status(200).json({
      success: true,
      message: 'Calendar sync triggered.',
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { getConnectUrl, handleCallback, syncAppointment };
