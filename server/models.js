import mongoose from 'mongoose';

const { Schema, model } = mongoose;

const userSchema = new Schema({
  _id: { type: String, required: true },
  name: { type: String, required: true, trim: true, maxlength: 50 },
  email: { type: String, required: true, lowercase: true, trim: true, unique: true },
  salt: { type: String, required: true },
  passwordHash: { type: String, required: true },
  role: { type: String, enum: ['fan', 'admin'], default: 'fan', required: true },
}, { timestamps: true, versionKey: false });

const sessionSchema = new Schema({
  tokenHash: { type: String, required: true, unique: true },
  userId: { type: String, required: true, index: true },
  expiresAt: { type: Date, required: true, expires: 0 },
}, { versionKey: false });

const matchSchema = new Schema({
  matchId: { type: String, required: true, unique: true },
  title: { type: String, required: true },
  format: { type: String, default: 'T20 International' },
  venue: { type: String, required: true },
  status: { type: String, default: 'LIVE' },
  innings: { type: Number, default: 1 },
  seq: { type: Number, default: 0 },
  score: {
    runs: { type: Number, default: 0 },
    wickets: { type: Number, default: 0 },
    legalBalls: { type: Number, default: 0 },
  },
  summaries: { type: [new Schema({ innings: Number, highlights: [String], createdAt: Date }, { _id: false })], default: [] },
}, { timestamps: true, versionKey: false });

const ballSchema = new Schema({
  matchId: { type: String, required: true },
  seq: { type: Number, required: true },
  innings: { type: Number, required: true },
  over: { type: Number, required: true },
  ball: { type: Number, required: true },
  runs: { type: Number, required: true },
  batsmanRuns: { type: Number, default: 0 },
  extras: { type: Number, default: 0 },
  extraType: { type: String, default: null },
  isLegal: { type: Boolean, required: true },
  isWicket: { type: Boolean, required: true },
  commentary: { type: String, default: '' },
  createdAt: { type: Date, default: Date.now },
}, { versionKey: false });
ballSchema.index({ matchId: 1, seq: 1 }, { unique: true });
ballSchema.index({ matchId: 1, innings: 1, over: 1, seq: 1 });

const predictionSchema = new Schema({
  matchId: { type: String, required: true },
  userId: { type: String, required: true },
  name: { type: String, required: true },
  innings: { type: Number, required: true },
  over: { type: Number, required: true },
  bucket: { type: String, enum: ['0-5', '6-10', '11+'], required: true },
  points: { type: Number, default: 0 },
  scored: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now },
}, { versionKey: false });
predictionSchema.index({ matchId: 1, userId: 1, innings: 1, over: 1 }, { unique: true });
predictionSchema.index({ matchId: 1, innings: 1, over: 1 });

const chatSchema = new Schema({
  _id: { type: String, required: true },
  matchId: { type: String, required: true },
  userId: { type: String, required: true },
  name: { type: String, required: true },
  text: { type: String, required: true, maxlength: 500 },
  createdAt: { type: Date, default: Date.now },
}, { versionKey: false });
chatSchema.index({ matchId: 1, createdAt: -1 });

const pushSubscriptionSchema = new Schema({
  userId: { type: String, required: true, index: true },
  matchId: { type: String, required: true },
  endpoint: { type: String, required: true, unique: true },
  keys: {
    p256dh: { type: String, required: true },
    auth: { type: String, required: true },
  },
}, { timestamps: true, versionKey: false });
pushSubscriptionSchema.index({ matchId: 1, userId: 1 });

export const User = model('User', userSchema);
export const Session = model('Session', sessionSchema);
export const Match = model('Match', matchSchema);
export const Ball = model('Ball', ballSchema);
export const Prediction = model('Prediction', predictionSchema);
export const ChatMessage = model('ChatMessage', chatSchema);
export const PushSubscription = model('PushSubscription', pushSubscriptionSchema);
