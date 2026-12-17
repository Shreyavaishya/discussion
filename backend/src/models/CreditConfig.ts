import { Schema, model } from 'mongoose';

const creditConfigSchema = new Schema({
  baseCredit: {
    type: Number,
    default: 1,
    required: true,
    min: 0,
    validate: Number.isSafeInteger
  },

  commonDifference: {
    type: Number,
    default: 2,
    required: true,
    min: 0,
    validate: Number.isSafeInteger
  }
});

export const CreditConfig = model(
  'CreditConfig',
  creditConfigSchema
);