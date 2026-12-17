import { Router, Response } from 'express';
import mongoose from 'mongoose';

import {
  authenticateToken,
  AuthRequest
} from '../middleware/Auth.js';

import {
  postLimiter,
  commentLimiter,
  deleteLimiter
} from '../middleware/rateLimit.js';

import {Post} from '../models/Post.js';
import {Comment} from '../models/Comment.js';
import {User} from '../models/User.js';
import {CreditConfig} from '../models/CreditConfig.js';

const router = Router();

// --------------------------------------------------
// CONFIGURATION
// --------------------------------------------------

const MAX_TITLE_LENGTH = 150;
const MAX_POST_LENGTH = 5000;
const MAX_COMMENT_LENGTH = 2000;
const MAX_REPLY_DEPTH = 10;

const LEGACY_BASE_CREDIT = 1;
const LEGACY_COMMON_DIFFERENCE = 2;

const DELETED_COMMENT_BODY =
  'This comment was deleted by the user';

// --------------------------------------------------
// ERROR HANDLING
// --------------------------------------------------

class ForumError extends Error {
  public readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'ForumError';
    this.status = status;
  }
}

function handleError(error: unknown, res: Response) {
  if (error instanceof ForumError) {
    return res.status(error.status).json({
      message: error.message
    });
  }

  if (error instanceof mongoose.Error.ValidationError) {
    return res.status(400).json({
      message: 'Invalid information provided.'
    });
  }

  console.error(
    'Forum request failed:',
    error instanceof Error ? error.name : 'Unknown error'
  );

  return res.status(500).json({
    message: 'Something went wrong. Please try again.'
  });
}

// --------------------------------------------------
// VALIDATION HELPERS
// --------------------------------------------------

function isValidId(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    /^[a-fA-F0-9]{24}$/.test(value)
  );
}

function cleanText(
  value: unknown,
  field: string,
  maxLength: number
): string {
  if (typeof value !== 'string') {
    throw new ForumError(
      400,
      `${field} is required.`
    );
  }

  const cleaned = value.trim();

  if (!cleaned) {
    throw new ForumError(
      400,
      `${field} cannot be empty.`
    );
  }

  if (cleaned.length > maxLength) {
    throw new ForumError(
      400,
      `${field} cannot exceed ${maxLength} characters.`
    );
  }

  return cleaned;
}

function getUserId(req: AuthRequest): string {
  const userId = req.user?.id;

  if (!isValidId(userId)) {
    throw new ForumError(
      401,
      'Invalid or expired session. Please log in again.'
    );
  }

  return userId;
}

// --------------------------------------------------
// CREDIT CALCULATION
// --------------------------------------------------

function calculateCredits(
  depth: number,
  baseCredit: number,
  commonDifference: number
): number {
  if (
    !Number.isSafeInteger(depth) ||
    depth < 1 ||
    !Number.isSafeInteger(baseCredit) ||
    baseCredit < 0 ||
    !Number.isSafeInteger(commonDifference) ||
    commonDifference < 0
  ) {
    throw new ForumError(
      500,
      'Invalid credit configuration.'
    );
  }

  const credits =
    baseCredit + (depth - 1) * commonDifference;

  if (
    !Number.isSafeInteger(credits) ||
    credits < 0
  ) {
    throw new ForumError(
      500,
      'Invalid credit calculation.'
    );
  }

  return credits;
}

// --------------------------------------------------
// CREATE POST
// POST /api/forum/posts
// --------------------------------------------------

router.post(
  '/posts',
  authenticateToken,
  postLimiter,
  async (req: AuthRequest, res: Response) => {
    try {
      const userId = getUserId(req);

      const title = cleanText(
        req.body?.title,
        'Title',
        MAX_TITLE_LENGTH
      );

      const body = cleanText(
        req.body?.body,
        'Post',
        MAX_POST_LENGTH
      );

      const userExists = await User.exists({
        _id: userId
      });

      if (!userExists) {
        throw new ForumError(
          401,
          'User account not found. Please log in again.'
        );
      }

      const post = await Post.create({
        title,
        body,
        author: userId
      });

      return res.status(201).json(post);
    } catch (error) {
      return handleError(error, res);
    }
  }
);

// --------------------------------------------------
// GET ALL POSTS
// GET /api/forum/posts
// --------------------------------------------------

router.get(
  '/posts',
  async (_req, res: Response) => {
    try {
      const posts = await Post.find()
        .populate(
          'author',
          'username totalCredits'
        )
        .sort({ createdAt: -1 })
        .lean();

      return res.status(200).json(posts);
    } catch (error) {
      return handleError(error, res);
    }
  }
);

// --------------------------------------------------
// GET SINGLE POST AND COMMENTS
// GET /api/forum/posts/:id
// --------------------------------------------------

router.get(
  '/posts/:id',
  async (req, res: Response) => {
    try {
      const postId = req.params.id;

      if (!isValidId(postId)) {
        throw new ForumError(
          400,
          'Invalid post ID.'
        );
      }

      const post = await Post.findById(postId)
        .populate('author', 'username')
        .lean();

      if (!post) {
        throw new ForumError(
          404,
          'Thread not found.'
        );
      }

      const comments = await Comment.find({
        postId
      })
        .populate('author', 'username')
        .sort({ createdAt: 1 })
        .lean();

      return res.status(200).json({
        post,
        comments
      });
    } catch (error) {
      return handleError(error, res);
    }
  }
);

// --------------------------------------------------
// CREATE COMMENT OR NESTED REPLY
// POST /api/forum/comments
// --------------------------------------------------

router.post(
  '/comments',
  authenticateToken,
  commentLimiter,
  async (req: AuthRequest, res: Response) => {
    try {
      const userId = getUserId(req);

      const postId = req.body?.postId;

      const parentCommentId =
        req.body?.parentCommentId ?? null;

      const body = cleanText(
        req.body?.body,
        'Comment',
        MAX_COMMENT_LENGTH
      );

      if (!isValidId(postId)) {
        throw new ForumError(
          400,
          'Invalid post ID.'
        );
      }

      if (
        parentCommentId !== null &&
        !isValidId(parentCommentId)
      ) {
        throw new ForumError(
          400,
          'Invalid parent comment ID.'
        );
      }

      const comment =
        await mongoose.connection.transaction(
          async (session) => {
            // Verify authenticated account.
            const userExists = await User.exists({
              _id: userId
            }).session(session);

            if (!userExists) {
              throw new ForumError(
                401,
                'User account not found. Please log in again.'
              );
            }

            // Verify target thread.
            const targetPost = await Post.findById(
              postId
            ).session(session);

            if (!targetPost) {
              throw new ForumError(
                404,
                'Thread not found.'
              );
            }

            let computedDepth = 1;

            // Validate nested reply.
            if (parentCommentId !== null) {
              const parentComment =
                await Comment.findById(
                  parentCommentId
                ).session(session);

              if (!parentComment) {
                throw new ForumError(
                  404,
                  'Parent comment not found.'
                );
              }

              // Prevent cross-thread replies.
              if (
                !parentComment.postId.equals(
                  targetPost._id
                )
              ) {
                throw new ForumError(
                  400,
                  'The parent comment belongs to another thread.'
                );
              }

              computedDepth =
                parentComment.depth + 1;
            }

            // Prevent excessively deep nesting.
            if (
              !Number.isSafeInteger(computedDepth) ||
              computedDepth < 1 ||
              computedDepth > MAX_REPLY_DEPTH
            ) {
              throw new ForumError(
                400,
                `Replies cannot exceed ${MAX_REPLY_DEPTH} levels.`
              );
            }

            // Prevent users earning credits from
            // comments on their own threads.
            const isSelfComment =
              targetPost.author.equals(userId);

            let earnedCredits = 0;

            if (!isSelfComment) {
              const config =
                await CreditConfig.findOne()
                  .session(session);

              const baseCredit =
                config?.baseCredit ??
                LEGACY_BASE_CREDIT;

              const commonDifference =
                config?.commonDifference ??
                LEGACY_COMMON_DIFFERENCE;

              earnedCredits = calculateCredits(
                computedDepth,
                baseCredit,
                commonDifference
              );
            }

            // Store the original awarded amount.
            const [createdComment] =
              await Comment.create(
                [
                  {
                    postId,
                    author: userId,
                    body,
                    parentCommentId,
                    depth: computedDepth,
                    awardedCredits: earnedCredits,
                    isDeleted: false
                  }
                ],
                { session }
              );

            // Award credits to the thread creator.
            if (earnedCredits > 0) {
              const result = await User.updateOne(
                {
                  _id: targetPost.author
                },
                {
                  $inc: {
                    totalCredits: earnedCredits
                  }
                },
                { session }
              );

              if (result.matchedCount !== 1) {
                throw new ForumError(
                  409,
                  'Unable to update thread earnings.'
                );
              }
            }

            return createdComment;
          }
        );

      return res.status(201).json(comment);
    } catch (error) {
      return handleError(error, res);
    }
  }
);

// --------------------------------------------------
// DELETE COMMENT AND REVERSE ORIGINAL CREDITS
// DELETE /api/forum/comments/:id
// --------------------------------------------------

router.delete(
  '/comments/:id',
  authenticateToken,
  deleteLimiter,
  async (req: AuthRequest, res: Response) => {
    try {
      const userId = getUserId(req);

      const commentId = req.params.id;

      if (!isValidId(commentId)) {
        throw new ForumError(
          400,
          'Invalid comment ID.'
        );
      }

      const deletedComment =
        await mongoose.connection.transaction(
          async (session) => {
            const comment =
              await Comment.findById(
                commentId
              ).session(session);

            if (!comment) {
              throw new ForumError(
                404,
                'Comment not found.'
              );
            }

            // Only the original author can delete.
            if (!comment.author.equals(userId)) {
              throw new ForumError(
                403,
                'You can only delete your own comments.'
              );
            }

            // Prevent repeated credit deductions.
            if (comment.isDeleted) {
              throw new ForumError(
                400,
                'This comment has already been deleted.'
              );
            }

            // Use the exact amount originally awarded.
            // Older comments use the original formula.
            const deductionCredits =
              comment.awardedCredits ??
              calculateCredits(
                comment.depth,
                LEGACY_BASE_CREDIT,
                LEGACY_COMMON_DIFFERENCE
              );

            if (
              !Number.isSafeInteger(deductionCredits) ||
              deductionCredits < 0
            ) {
              throw new ForumError(
                500,
                'Invalid stored credit amount.'
              );
            }

            // Soft-delete the comment.
            // Nested replies remain available.
            const updatedComment =
              await Comment.findOneAndUpdate(
                {
                  _id: commentId,
                  author: userId,
                  isDeleted: { $ne: true }
                },
                {
                  $set: {
                    isDeleted: true,
                    body: DELETED_COMMENT_BODY,
                    awardedCredits: deductionCredits
                  }
                },
                {
                  new: true,
                  session,
                  runValidators: true
                }
              );

            if (!updatedComment) {
              throw new ForumError(
                409,
                'The comment could not be deleted.'
              );
            }

            // Reverse the original reward.
            if (deductionCredits > 0) {
              const targetPost =
                await Post.findById(
                  comment.postId
                ).session(session);

              if (!targetPost) {
                throw new ForumError(
                  409,
                  'The original thread could not be found.'
                );
              }

              // Prevent negative credit balances.
              const result = await User.updateOne(
                {
                  _id: targetPost.author,
                  totalCredits: {
                    $gte: deductionCredits
                  }
                },
                {
                  $inc: {
                    totalCredits: -deductionCredits
                  }
                },
                { session }
              );

              if (result.matchedCount !== 1) {
                throw new ForumError(
                  409,
                  'Thread earnings are inconsistent. Unable to delete this comment.'
                );
              }
            }

            return updatedComment;
          }
        );

      return res.status(200).json({
        message: 'Comment successfully soft-deleted',
        comment: deletedComment
      });
    } catch (error) {
      return handleError(error, res);
    }
  }
);

export default router;