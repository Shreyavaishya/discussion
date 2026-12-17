import { rateLimit } from 'express-rate-limit';

const sharedOptions = {
  standardHeaders: 'draft-7' as const,
  legacyHeaders: false
};

export const apiLimiter = rateLimit({
  ...sharedOptions,
  windowMs: 15 * 60 * 1000,
  limit: 300,
  message: {
    message: 'Too many requests. Please try again later.'
  }
});

export const loginLimiter = rateLimit({
  ...sharedOptions,
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true,
  message: {
    message: 'Too many login attempts. Please try again in 15 minutes.'
  }
});

export const signupLimiter = rateLimit({
  ...sharedOptions,
  windowMs: 60 * 60 * 1000,
  limit: 5,
  message: {
    message: 'Too many registration attempts. Please try again later.'
  }
});

export const postLimiter = rateLimit({
  ...sharedOptions,
  windowMs: 15 * 60 * 1000,
  limit: 10,
  message: {
    message: 'You are creating threads too quickly. Please try again later.'
  }
});

export const commentLimiter = rateLimit({
  ...sharedOptions,
  windowMs: 15 * 60 * 1000,
  limit: 30,
  message: {
    message: 'You are commenting too quickly. Please try again later.'
  }
});

export const deleteLimiter = rateLimit({
  ...sharedOptions,
  windowMs: 15 * 60 * 1000,
  limit: 30,
  message: {
    message: 'Too many deletion requests. Please try again later.'
  }
});