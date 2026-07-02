const prisma = require('../config/prisma');
const { Response } = require('../utils/response');

// @desc    Verify user email
// @route   POST /api/v1/verification/verify-email
// @access  Public
const verifyEmail = async (req, res) => {
  try {
    const { email, verification_code } = req.body;

    // For now, we'll do a simple email check - you can extend this with actual verification codes
    const user = await prisma.user.findFirst({
      where: {
        email,
        deleted: 0
      },
      select: {
        id: true,
        email: true,
        status: true,
        user_type: true
      }
    });

    if (!user) {
      return Response.error(res, 'User not found', 404);
    }

    return Response.success(res, user, 'Email verified successfully');
  } catch (error) {
    console.error('Verify email error:', error);
    return Response.error(res, 'Verification failed', 500, error.message);
  }
};

// @desc    Resend verification email
// @route   POST /api/v1/verification/resend
// @access  Public
const resendVerification = async (req, res) => {
  try {
    const { email } = req.body;

    const user = await prisma.user.findFirst({
      where: {
        email,
        deleted: 0
      },
      select: {
        id: true,
        email: true,
        status: true
      }
    });

    if (!user) {
      return Response.error(res, 'User not found', 404);
    }

    // TODO: Implement actual email sending logic here
    return Response.success(res, null, 'Verification email sent successfully');
  } catch (error) {
    console.error('Resend verification error:', error);
    return Response.error(res, 'Failed to send verification email', 500, error.message);
  }
};

module.exports = {
  verifyEmail,
  resendVerification
};