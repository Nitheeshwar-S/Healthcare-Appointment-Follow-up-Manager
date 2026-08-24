const consultationService = require('../services/consultation.service');

const createConsultation = async (req, res, next) => {
  try {
    const { id: appointmentId } = req.params;
    const { clinicalNotes, diagnosis, followUpInstructions, prescriptions } = req.body;

    if (!clinicalNotes) {
      return res.status(400).json({
        success: false,
        message: 'Clinical notes are required.',
        code: 'VALIDATION_ERROR',
      });
    }

    const consultation = await consultationService.createConsultation({
      doctorId: req.user.id,
      appointmentId,
      clinicalNotes,
      diagnosis,
      followUpInstructions,
      prescriptions,
    });

    res.status(201).json({
      success: true,
      message: 'Consultation saved successfully.',
      data: consultation,
    });
  } catch (error) {
    next(error);
  }
};

const getConsultation = async (req, res, next) => {
  try {
    const { id: appointmentId } = req.params;
    const consultation = await consultationService.getConsultationByAppointment(appointmentId);

    if (!consultation) {
      return res.status(404).json({
        success: false,
        message: 'Consultation record not found for this appointment.',
        code: 'NOT_FOUND',
      });
    }

    res.status(200).json({
      success: true,
      data: consultation,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { createConsultation, getConsultation };
