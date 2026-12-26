import mongoose from 'mongoose';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Ball, ChatMessage, Match, Prediction, User } from './models.js';

const root = path.dirname(fileURLToPath(import.meta.url));
const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/krikbuzz_live';
const state = JSON.parse(await readFile(path.join(root, 'data.json'), 'utf8'));
await mongoose.connect(uri);

try {
  if (state.users?.length) {
    await User.bulkWrite(state.users.map(user => ({
      updateOne: {
        filter: { _id: user.id },
        update: { $set: { name: user.name, email: user.email.toLowerCase(), salt: user.salt, passwordHash: user.hash, role: user.role || 'fan' } },
        upsert: true,
      },
    })), { ordered: false });
  }

  for (const match of state.matches || []) {
    const balls = match.balls || [];
    const currentInningsBalls = balls.filter(ball => ball.innings === match.innings);
    const score = currentInningsBalls.reduce((total, ball) => ({
      runs: total.runs + ball.runs,
      wickets: total.wickets + Number(ball.isWicket),
      legalBalls: total.legalBalls + Number(ball.isLegal),
    }), { runs: 0, wickets: 0, legalBalls: 0 });
    await Match.updateOne({ matchId: match.id }, { $set: {
      title: match.title, format: match.format, venue: match.venue, status: match.status,
      innings: match.innings, seq: Math.max(match.seq || 0, ...balls.map(ball => ball.seq)), score,
    } }, { upsert: true });
    if (balls.length) {
      await Ball.bulkWrite(balls.map(ball => ({
        updateOne: { filter: { matchId: match.id, seq: ball.seq }, update: { $set: ball }, upsert: true },
      })), { ordered: false });
    }
  }

  if (state.predictions?.length) {
    await Prediction.bulkWrite(state.predictions.map(prediction => ({
      updateOne: {
        filter: { matchId: prediction.matchId, userId: prediction.userId, innings: prediction.innings, over: prediction.over },
        update: { $set: { ...prediction, scored: Boolean(prediction.scored || prediction.points > 0) } },
        upsert: true,
      },
    })), { ordered: false });
  }

  if (state.chat?.length) {
    await ChatMessage.bulkWrite(state.chat.map(message => ({
      updateOne: { filter: { _id: message.id }, update: { $set: message }, upsert: true },
    })), { ordered: false });
  }
  console.log('JSON data migration finished. Existing documents were upserted safely.');
} finally {
  await mongoose.disconnect();
}
