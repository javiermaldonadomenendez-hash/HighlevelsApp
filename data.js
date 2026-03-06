// ============================================================
// Highlevels — Vercel Serverless API
// Route: /api/data
// Requires: Vercel KV (add via Dashboard → Storage → KV)
// ============================================================

import { kv } from '@vercel/kv';

// Helper: deep-merge two objects (cloud wins for existing keys)
function mergeDeep(local, cloud) {
  if (typeof cloud !== 'object' || cloud === null) return cloud;
  const result = Object.assign({}, local);
  for (const key of Object.keys(cloud)) {
    if (
      typeof cloud[key] === 'object' &&
      cloud[key] !== null &&
      !Array.isArray(cloud[key]) &&
      typeof local[key] === 'object' &&
      local[key] !== null
    ) {
      result[key] = mergeDeep(local[key], cloud[key]);
    } else {
      result[key] = cloud[key];
    }
  }
  return result;
}

// Helper: safely parse JSON string or return value as-is
function safeParse(val) {
  if (typeof val === 'string') {
    try { return JSON.parse(val); } catch (e) { return val; }
  }
  return val;
}

export default async function handler(req, res) {
  // CORS — allow same-origin Vercel domain
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  // ──────────────────────────────────────────────
  // GET /api/data?action=getUser&userId=<id>
  // Returns all stored data for a user
  // ──────────────────────────────────────────────
  if (req.method === 'GET') {
    const { action, userId } = req.query;

    if (action !== 'getUser' || !userId) {
      return res.status(400).json({ error: 'Missing action or userId' });
    }

    try {
      const raw = await kv.hgetall(`user:${userId}`);

      if (!raw) {
        return res.status(200).json({});
      }

      // Parse all stored fields back to objects
      const response = {};

      if (raw.kpi)      response.kpi      = safeParse(raw.kpi);
      if (raw.quests)   response.quests   = safeParse(raw.quests);
      if (raw.mn)       response.mn       = safeParse(raw.mn);
      if (raw.xp !== undefined) response.xp = parseInt(raw.xp) || 0;
      if (raw.streak)   response.streak   = safeParse(raw.streak);
      if (raw.bws)      response.bws      = safeParse(raw.bws);

      return res.status(200).json(response);
    } catch (err) {
      console.error('GET error:', err);
      return res.status(500).json({ error: 'KV read failed' });
    }
  }

  // ──────────────────────────────────────────────
  // POST /api/data
  // Body: { action, userId, ...payload }
  // ──────────────────────────────────────────────
  if (req.method === 'POST') {
    const { action, userId, ...payload } = req.body;

    if (!action || !userId) {
      return res.status(400).json({ error: 'Missing action or userId' });
    }

    const key = `user:${userId}`;

    try {
      switch (action) {

        // ── KPI: merge week key into existing kpi object ──
        case 'saveKPI': {
          const { weekKey, data } = payload;
          const existing = await kv.hget(key, 'kpi');
          const current = safeParse(existing) || {};
          current[weekKey] = data;
          await kv.hset(key, { kpi: JSON.stringify(current) });
          break;
        }

        // ── Quests: merge day key into existing quests object ──
        case 'saveQuests': {
          const { dayKey, data } = payload;
          const existing = await kv.hget(key, 'quests');
          const current = safeParse(existing) || {};
          current[dayKey] = data;
          await kv.hset(key, { quests: JSON.stringify(current) });
          break;
        }

        // ── Maßnahmen: merge day key into existing mn object ──
        case 'saveMassnahmen': {
          const { dayKey, data } = payload;
          const existing = await kv.hget(key, 'mn');
          const current = safeParse(existing) || {};
          current[dayKey] = data;
          await kv.hset(key, { mn: JSON.stringify(current) });
          break;
        }

        // ── XP & Streak ──
        case 'saveXP': {
          const { data } = payload;
          await kv.hset(key, {
            xp: data.xp,
            streak: JSON.stringify(data.streak),
          });
          break;
        }

        // ── BWS: merge month key into existing bws object ──
        case 'saveBWS': {
          const { monthKey, data } = payload;
          const existing = await kv.hget(key, 'bws');
          const current = safeParse(existing) || {};
          current[monthKey] = data;
          await kv.hset(key, { bws: JSON.stringify(current) });
          break;
        }

        default:
          return res.status(400).json({ error: `Unknown action: ${action}` });
      }

      return res.status(200).json({ ok: true });
    } catch (err) {
      console.error('POST error:', err);
      return res.status(500).json({ error: 'KV write failed' });
    }
  }

  // Method not allowed
  return res.status(405).json({ error: 'Method not allowed' });
}
