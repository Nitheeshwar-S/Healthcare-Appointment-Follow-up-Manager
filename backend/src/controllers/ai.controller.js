const appointmentService = require('../services/appointment.service');
const consultationService = require('../services/consultation.service');

const retryPreVisitSummary = async (req, res, next) => {
  try {
    const { appointmentId } = req.body;
    if (!appointmentId) {
      return res.status(400).json({
        success: false,
        message: 'appointmentId is required.',
        code: 'VALIDATION_ERROR',
      });
    }

    const summary = await appointmentService.retryPreVisitSummary(appointmentId);
    res.status(200).json({
      success: true,
      message: 'Pre-visit summary regenerated successfully.',
      data: summary,
    });
  } catch (error) {
    next(error);
  }
};

const retryPostVisitSummary = async (req, res, next) => {
  try {
    const { consultationId } = req.body;
    if (!consultationId) {
      return res.status(400).json({
        success: false,
        message: 'consultationId is required.',
        code: 'VALIDATION_ERROR',
      });
    }

    const summary = await consultationService.retryPostVisitSummary(consultationId);
    res.status(200).json({
      success: true,
      message: 'Post-visit summary regenerated successfully.',
      data: summary,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { retryPreVisitSummary, retryPostVisitSummary };
