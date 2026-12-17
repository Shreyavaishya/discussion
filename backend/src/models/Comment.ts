import { Schema, model } from 'mongoose';

const commentSchema = new Schema(
  {
    postId: {
      type: Schema.Types.ObjectId,
      ref: 'Post',
      required: true
    },

    author: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },

    body: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2000
    },

    parentCommentId: {
      type: Schema.Types.ObjectId,
      ref: 'Comment',
      default: null
    },

    depth: {
      type: Number,
      default: 1,
      min: 1,
      validate: Number.isInteger
    },

    isDeleted: {
      type: Boolean,
      default: false
    },

    awardedCredits: {
      type: Number,
      min: 0,
      validate: Number.isSafeInteger
    }
  },
  {
    timestamps: true
  }
);

commentSchema.index({
  postId: 1,
  createdAt: 1
});

export const Comment = model('Comment', commentSchema);