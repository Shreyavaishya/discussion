import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';

export interface AuthRequest extends Request {
  user?: { id: string };
}

export const authenticateToken = (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  const authHeader = req.headers.authorization;

  const match = authHeader?.match(/^Bearer\s+(\S+)$/i);

  if (!match) {
    return res.status(401).json({
      message: 'Please log in to continue.'
    });
  }

  const secret = process.env.JWT_SECRET;

  if (!secret) {
    return res.status(500).json({
      message: 'Authentication service unavailable.'
    });
  }

  try {
    const decoded = jwt.verify(match[1], secret, {
      algorithms: ['HS256']
    });

    if (
      typeof decoded !== 'object' ||
      typeof decoded.id !== 'string' ||
      !mongoose.isValidObjectId(decoded.id) ||
      typeof decoded.exp !== 'number'
    ) {
      return res.status(401).json({
        message: 'Invalid session token.'
      });
    }

    req.user = { id: decoded.id };

    next();
  } catch {
    return res.status(401).json({
      message: 'Invalid or expired session. Please log in again.'
    });
  }
};