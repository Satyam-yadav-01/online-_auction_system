import { body } from 'express-validator';
import User from '../models/User.js';
import { catchAsync, sendTokenResponse } from '../utils/AppError.js';
import { generateToken, hashToken } from '../utils/tokenUtils.js';
import { sendVerificationEmail, sendPasswordResetEmail } from '../utils/email.js';

export const registerValidation = [
  body('name').trim().notEmpty().withMessage('Name is required'),
  body('email').isEmail().withMessage('Valid email is required'),
  body('password')
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters'),
  body('role')
    .optional()
    .isIn(['buyer', 'seller'])
    .withMessage('Role must be buyer or seller'),
];

export const loginValidation = [
  body('email').isEmail().withMessage('Valid email is required'),
  body('password').notEmpty().withMessage('Password is required'),
];

export const register = catchAsync(async (req, res) => {
  const { name, email, password, role, phone } = req.body;

  const existingUser = await User.findOne({ email });
  if (existingUser) {
    return res.status(400).json({ success: false, message: 'Email already registered' });
  }

  const verificationToken = generateToken();
  const user = await User.create({
    name,
    email,
    password,
    role: role || 'buyer',
    phone,
    verificationToken: hashToken(verificationToken),
    verificationTokenExpires: Date.now() + 24 * 60 * 60 * 1000,
  });

  try {
    await sendVerificationEmail(user, verificationToken);
  } catch (err) {
    console.error('Verification email failed:', err.message);
  }

  sendTokenResponse(user, 201, res);
});

export const login = catchAsync(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select('+password');
  if (!user || !(await user.comparePassword(password))) {
    return res.status(401).json({ success: false, message: 'Invalid email or password' });
  }

  if (!user.isActive) {
    return res.status(403).json({ success: false, message: 'Account deactivated' });
  }

  sendTokenResponse(user, 200, res);
});

export const logout = catchAsync(async (req, res) => {
  res.cookie('token', 'none', {
    expires: new Date(Date.now() + 10 * 1000),
    httpOnly: true,
  });
  res.status(200).json({ success: true, message: 'Logged out successfully' });
});

export const getMe = catchAsync(async (req, res) => {
  res.status(200).json({ success: true, user: req.user });
});

export const verifyEmail = catchAsync(async (req, res) => {
  const hashedToken = hashToken(req.params.token);
  const user = await User.findOne({
    verificationToken: hashedToken,
    verificationTokenExpires: { $gt: Date.now() },
  });

  if (!user) {
    return res.status(400).json({ success: false, message: 'Invalid or expired verification token' });
  }

  user.isVerified = true;
  user.verificationToken = undefined;
  user.verificationTokenExpires = undefined;
  await user.save();

  res.status(200).json({ success: true, message: 'Email verified successfully' });
});

export const forgotPassword = catchAsync(async (req, res) => {
  const user = await User.findOne({ email: req.body.email });
  if (!user) {
    return res.status(200).json({
      success: true,
      message: 'If that email exists, a reset link has been sent',
    });
  }

  const resetToken = generateToken();
  user.resetPasswordToken = hashToken(resetToken);
  user.resetPasswordExpires = Date.now() + 60 * 60 * 1000;
  await user.save();

  try {
    await sendPasswordResetEmail(user, resetToken);
  } catch (err) {
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    await user.save();
    return res.status(500).json({ success: false, message: 'Failed to send reset email' });
  }

  res.status(200).json({
    success: true,
    message: 'If that email exists, a reset link has been sent',
  });
});

export const resetPassword = catchAsync(async (req, res) => {
  const hashedToken = hashToken(req.params.token);
  const user = await User.findOne({
    resetPasswordToken: hashedToken,
    resetPasswordExpires: { $gt: Date.now() },
  }).select('+password');

  if (!user) {
    return res.status(400).json({ success: false, message: 'Invalid or expired reset token' });
  }

  user.password = req.body.password;
  user.resetPasswordToken = undefined;
  user.resetPasswordExpires = undefined;
  await user.save();

  sendTokenResponse(user, 200, res);
});

export const updateProfile = catchAsync(async (req, res) => {
  const allowed = ['name', 'phone', 'address'];
  const updates = {};
  allowed.forEach((field) => {
    if (req.body[field] !== undefined) updates[field] = req.body[field];
  });

  const user = await User.findByIdAndUpdate(req.user._id, updates, {
    new: true,
    runValidators: true,
  });

  res.status(200).json({ success: true, user });
});

export const changePassword = catchAsync(async (req, res) => {
  const user = await User.findById(req.user._id).select('+password');
  const { currentPassword, newPassword } = req.body;

  if (!(await user.comparePassword(currentPassword))) {
    return res.status(400).json({ success: false, message: 'Current password is incorrect' });
  }

  user.password = newPassword;
  await user.save();

  sendTokenResponse(user, 200, res);
});

export const resendVerification = catchAsync(async (req, res) => {
  const user = await User.findById(req.user._id);
  if (user.isVerified) {
    return res.status(400).json({ success: false, message: 'Email already verified' });
  }

  const verificationToken = generateToken();
  user.verificationToken = hashToken(verificationToken);
  user.verificationTokenExpires = Date.now() + 24 * 60 * 60 * 1000;
  await user.save();

  await sendVerificationEmail(user, verificationToken);

  res.status(200).json({ success: true, message: 'Verification email sent' });
});
