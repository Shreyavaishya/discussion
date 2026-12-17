import { Schema, model } from 'mongoose';

const userSchema = new Schema(
  {
    username: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 30
    },

    email: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
      maxlength: 254
    },

    password: {
      type: String,
      required: true,
      select: false
    },

    totalCredits: {
      type: Number,
      default: 0
    }
  },
  {
    timestamps: true
  }
);

export const User = model('User', userSchema);