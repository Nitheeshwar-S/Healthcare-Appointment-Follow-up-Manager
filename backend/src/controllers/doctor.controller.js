const doctorService = require('../services/doctor.service');

const getDoctors = async (req, res, next) => {
  try {
    const { specialization } = req.query;
    const doctors = await doctorService.getDoctors({ specialization });
    res.status(200).json({
      success: true,
      data: doctors,
    });
  } catch (error) {
    next(error);
  }
};

const getDoctorById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const doctor = await doctorService.getDoctorById(id);
    res.status(200).json({
      success: true,
      data: doctor,
    });
  } catch (error) {
    next(error);
  }
};

const getAvailability = async (req, res, next) => {
  try {
    const { doctorId } = req.params;
    const { date } = req.query;
    if (!date) {
      return res.status(400).json({
        success: false,
        message: 'Date query parameter (YYYY-MM-DD) is required.',
        code: 'VALIDATION_ERROR',
      });
    }

    const availability = await doctorService.getAvailability(doctorId, date);
    res.status(200).json({
      success: true,
      data: availability,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { getDoctors, getDoctorById, getAvailability };
