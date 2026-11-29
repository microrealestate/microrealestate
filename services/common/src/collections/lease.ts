import {
  LAST_DAY_OF_MONTH,
  type LeaseType,
  RENT_FREQUENCIES,
  RENT_PAYMENT_TIMINGS
} from '@microrealestate/shared';
import { model, Schema } from 'mongoose';
import Realm from './realm';
import type { MongooseDocType } from './types';

const LeaseSchema = new Schema<Omit<LeaseType, '_id'>>({
  realmId: { type: String, ref: Realm, required: true },
  name: { type: String, required: true },
  description: String,
  numberOfTerms: Number,
  timeRange: {
    type: String,
    enum: [...RENT_FREQUENCIES]
  },
  dueDay: {
    type: Schema.Types.Mixed,
    validate: (value: unknown) =>
      value == null ||
      value === LAST_DAY_OF_MONTH ||
      (Number.isInteger(value) && Number(value) >= 1 && Number(value) <= 31)
  },
  dueMonth: { type: Number, min: 1, max: 12 },
  avoidWeekend: { type: Boolean, default: true },
  paymentTiming: {
    type: String,
    enum: [...RENT_PAYMENT_TIMINGS],
    default: 'advance'
  },
  active: { type: Boolean, default: false },
  autoRenew: { type: Boolean, default: false },

  stepperMode: { type: Boolean, default: false }
});

export type LeaseDocType<Realm = string> = MongooseDocType<LeaseType<Realm>>;
export default model<LeaseDocType>('Lease', LeaseSchema);
