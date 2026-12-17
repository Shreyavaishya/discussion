import { Router, Request, Response } from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { User } from '../models/User.js';
import {
  authenticateToken,
  AuthRequest
} from '../middleware/Auth.js';
import {
  loginLimiter,
  signupLimiter
} from '../middleware/rateLimit.js';
const router = Router();

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// SIGNUP
router.post('/signup', signupLimiter, async (req: Request, res: Response) => {
  try {
    const { username, email, password } = req.body ?? {};

    if (
      typeof username !== 'string' ||
      typeof email !== 'string' ||
      typeof password !== 'string'
    ) {
      return res.status(400).json({
        message: 'Please complete all required fields.'
      });
    }

    const cleanUsername = username.trim();
    const cleanEmail = email.trim().toLowerCase();

    if (
      cleanUsername.length < 2 ||
      cleanUsername.length > 30
    ) {
      return res.status(400).json({
        message: 'Username must contain 2 to 30 characters.'
      });
    }

    if (
      cleanEmail.length > 254 ||
      !EMAIL_PATTERN.test(cleanEmail)
    ) {
      return res.status(400).json({
        message: 'Please enter a valid email address.'
      });
    }

    if (
      password.length < 8 ||
      Buffer.byteLength(password, 'utf8') > 72
    ) {
      return res.status(400).json({
        message: 'Password must contain at least 8 characters and no more than 72 bytes.'
      });
    }

    const existingUser = await User.findOne({
      email: cleanEmail
    });

    if (existingUser) {
      return res.status(400).json({
        message: 'Email is already registered.'
      });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    await User.create({
      username: cleanUsername,
      email: cleanEmail,
      password: hashedPassword
    });

    return res.status(201).json({
      message: 'User registered successfully!'
    });
  } catch (error) {
    if (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      error.code === 11000
    ) {
      return res.status(400).json({
        message: 'Email is already registered.'
      });
    }

    console.error('Registration failed.');

    return res.status(500).json({
      message: 'Unable to create account. Please try again.'
    });
  }
});

// LOGIN
router.post('/login', loginLimiter, async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body ?? {};

    if (
      typeof email !== 'string' ||
      typeof password !== 'string' ||
      !email.trim() ||
      email.length > 254 ||
      !password ||
      Buffer.byteLength(password, 'utf8') > 1024
    ) {
      return res.status(400).json({
        message: 'Invalid email or password.'
      });
    }

    const cleanEmail = email.trim().toLowerCase();

    const user = await User.findOne({
      email: cleanEmail
    }).select('+password');

    if (!user) {
      return res.status(400).json({
        message: 'Invalid email or password.'
      });
    }

    const isMatch = await bcrypt.compare(
      password,
      user.password
    );

    if (!isMatch) {
      return res.status(400).json({
        message: 'Invalid email or password.'
      });
    }

    const secret = process.env.JWT_SECRET;

    if (!secret) {
      return res.status(500).json({
        message: 'Authentication service unavailable.'
      });
    }

    const token = jwt.sign(
      { id: user._id.toString() },
      secret,
      {
        algorithm: 'HS256',
        expiresIn: '24h'
      }
    );

    return res.status(200).json({
      token,
      user: {
        id: user._id,
        username: user.username,
        totalCredits: user.totalCredits
      }
    });
  } catch {
    console.error('Login failed.');

    return res.status(500).json({
      message: 'Unable to log in. Please try again.'
    });
  }
});

// GET CURRENT AUTHENTICATED USER
router.get(
  '/me',
  authenticateToken,
  async (req: AuthRequest, res: Response) => {
    try {
      const user = await User.findById(req.user?.id)
        .select('username totalCredits')
        .lean();

      if (!user) {
        return res.status(401).json({
          message: 'User account not found. Please log in again.'
        });
      }

      res.setHeader('Cache-Control', 'no-store');

      return res.status(200).json({
        user: {
          id: user._id.toString(),
          username: user.username,
          totalCredits: user.totalCredits ?? 0
        }
      });
    } catch {
      console.error('Unable to retrieve current user.');

      return res.status(500).json({
        message: 'Unable to refresh account information.'
      });
    }
  }
);
export default router;