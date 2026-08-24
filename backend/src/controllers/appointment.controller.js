const appointmentService = require('../services/appointment.service');
const slotHoldService = require('../services/slotHold.service');

const holdSlot = async (req, res, next) => {
  try {
    const { doctorId, date, startTime, endTime } = req.body;
    if (!doctorId || !date || !startTime || !endTime) {
      return res.status(400).json({
        success: false,
        message: 'doctorId, date, startTime, and endTime are required.',
        code: 'VALIDATION_ERROR',
      });
    }

    const hold = await slotHoldService.holdSlot({
      doctorId,
      patientId: req.user.id,
      date,
      startTime,
      endTime,
    });

    res.status(201).json({
      success: true,
      message: 'Slot temporarily held.',
      data: hold,
    });
  } catch (error) {
    next(error);
  }
};

const createAppointment = async (req, res, next) => {
  try {
    const { doctorId, date, startTime, endTime, symptoms } = req.body;
    if (!doctorId || !date || !startTime || !endTime) {
      return res.status(400).json({
        success: false,
        message: 'doctorId, date, startTime, and endTime are required.',
        code: 'VALIDATION_ERROR',
      });
    }

    const appointment = await appointmentService.bookAppointment({
      patientId: req.user.id,
      doctorId,
      date,
      startTime,
      endTime,
      symptoms,
    });

    res.status(201).json({
      success: true,
      message: 'Appointment confirmed successfully.',
      data: appointment,
    });
  } catch (error) {
    next(error);
  }
};

const getAppointments = async (req, res, next) => {
  try {
    const appointments = await appointmentService.getAppointmentsForUser(req.user);
    res.status(200).json({
      success: true,
      data: appointments,
    });
  } catch (error) {
    next(error);
  }
};

const getAppointmentById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const appointment = await appointmentService.getAppointmentById(id, req.user);
    res.status(200).json({
      success: true,
      data: appointment,
    });
  } catch (error) {
    next(error);
  }
};

const cancelAppointment = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;
    const cancelled = await appointmentService.cancelAppointment(id, req.user, reason);
    res.status(200).json({
      success: true,
      message: 'Appointment cancelled successfully.',
      data: cancelled,
    });
  } catch (error) {
    next(error);
  }
};

const rescheduleAppointment = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { date, startTime, endTime } = req.body;
    if (!date || !startTime || !endTime) {
      return res.status(400).json({
        success: false,
        message: 'New date, startTime, and endTime are required.',
        code: 'VALIDATION_ERROR',
      });
    }

    const updated = await appointmentService.rescheduleAppointment(id, req.user, date, startTime, endTime);
    res.status(200).json({
      success: true,
      message: 'Appointment rescheduled successfully.',
      data: updated,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  holdSlot,
  createAppointment,
  getAppointments,
  getAppointmentById,
  cancelAppointment,
  rescheduleAppointment,
};
