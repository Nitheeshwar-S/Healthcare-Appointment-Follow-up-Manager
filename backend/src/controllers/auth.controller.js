const authService = require('../services/auth.service');

const register = async (req, res, next) => {
  try {
    const { name, email, password, phone, dateOfBirth, gender } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Name, email, and password are required.',
        code: 'VALIDATION_ERROR',
      });
    }

    const result = await authService.register({ name, email, password, phone, dateOfBirth, gender });
    res.status(201).json({
      success: true,
      message: 'Registration successful.',
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email and password are required.',
        code: 'VALIDATION_ERROR',
      });
    }

    const result = await authService.login({ email, password });
    res.status(200).json({
      success: true,
      message: 'Login successful.',
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

const me = async (req, res) => {
  const { passwordHash, ...sanitized } = req.user;
  res.status(200).json({
    success: true,
    data: sanitized,
  });
};

const logout = async (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Logout successful.',
  });
};

module.exports = { register, login, me, logout };
