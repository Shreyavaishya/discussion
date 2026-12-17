import { Schema, model } from 'mongoose';

const postSchema = new Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 150
    },

    body: {
      type: String,
      required: true,
      trim: true,
      maxlength: 5000
    },

    author: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true
    }
  },
  {
    timestamps: true
  }
);

postSchema.index({ createdAt: -1 });

export const Post = model('Post', postSchema);