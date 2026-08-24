const adminService = require('../services/admin.service');
const doctorService = require('../services/doctor.service');

const getDashboardStats = async (req, res, next) => {
  try {
    const stats = await adminService.getDashboardStats();
    res.status(200).json({
      success: true,
      data: stats,
    });
  } catch (error) {
    next(error);
  }
};

const createDoctor = async (req, res, next) => {
  try {
    const doctor = await adminService.createDoctor(req.body);
    res.status(201).json({
      success: true,
      message: 'Doctor created successfully.',
      data: doctor,
    });
  } catch (error) {
    next(error);
  }
};

const updateDoctor = async (req, res, next) => {
  try {
    const { id } = req.params;
    const updated = await adminService.updateDoctor(id, req.body);
    res.status(200).json({
      success: true,
      message: 'Doctor profile updated.',
      data: updated,
    });
  } catch (error) {
    next(error);
  }
};

const updateWorkingHours = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { workingHours } = req.body;
    const updated = await adminService.updateWorkingHours(id, workingHours);
    res.status(200).json({
      success: true,
      message: 'Doctor working hours updated.',
      data: updated,
    });
  } catch (error) {
    next(error);
  }
};

const addDoctorLeave = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { leaveDate, reason } = req.body;
    if (!leaveDate) {
      return res.status(400).json({
        success: false,
        message: 'leaveDate (YYYY-MM-DD) is required.',
        code: 'VALIDATION_ERROR',
      });
    }

    const result = await adminService.addDoctorLeave(id, { leaveDate, reason });
    res.status(201).json({
      success: true,
      message: `Leave added. ${result.affectedAppointmentCount} existing appointments updated and notified.`,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

const removeDoctorLeave = async (req, res, next) => {
  try {
    const { id, leaveId } = req.params;
    await adminService.removeDoctorLeave(id, leaveId);
    res.status(200).json({
      success: true,
      message: 'Doctor leave cancelled.',
    });
  } catch (error) {
    next(error);
  }
};

const getAllPatients = async (req, res, next) => {
  try {
    const patients = await adminService.getAllPatients();
    res.status(200).json({
      success: true,
      data: patients,
    });
  } catch (error) {
    next(error);
  }
};

const getAllAppointments = async (req, res, next) => {
  try {
    const appointments = await adminService.getAllAppointments();
    res.status(200).json({
      success: true,
      data: appointments,
    });
  } catch (error) {
    next(error);
  }
};

const getNotificationsLog = async (req, res, next) => {
  try {
    const logs = await adminService.getNotificationsLog();
    res.status(200).json({
      success: true,
      data: logs,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getDashboardStats,
  createDoctor,
  updateDoctor,
  updateWorkingHours,
  addDoctorLeave,
  removeDoctorLeave,
  getAllPatients,
  getAllAppointments,
  getNotificationsLog,
};
