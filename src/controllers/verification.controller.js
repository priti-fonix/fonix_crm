const prisma = require('../config/prisma');
const { Response } = require('../utils/response');

// @desc    Verify that an email belongs to an existing active user
// @route   POST /api/v1/verification/verify-email
// @access  Public
// NOTE:    This is a simple email existence check. A full OTP/link-based
//          verification flow (with email sending) is not yet implemented.
const verifyEmail = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return Response.error(res, 'Email is required', 400);
    }

    const user = await prisma.user.findFirst({
      where: { email, deleted: 0 },
      select: { id: true, email: true, status: true, user_type: true }
    });

    if (!user) {
      return Response.error(res, 'No account found with this email address', 404);
    }

    return Response.success(res, { email: user.email, status: user.status },
      'Email exists in the system');
  } catch (error) {
    console.error('Verify email error:', error);
    return Response.error(res, 'Verification check failed', 500, error.message);
  }
};

// @desc    Resend verification email
// @route   POST /api/v1/verification/resend
// @access  Public
// TODO:    Implement actual email sending via an SMTP provider (e.g. SendGrid, Nodemailer).
//          Currently returns 501 Not Implemented.
const resendVerification = async (req, res) => {
  return Response.error(
    res,
    'Email sending is not yet implemented. Please contact support.',
    501
  );
};

module.exports = { verifyEmail, resendVerification };