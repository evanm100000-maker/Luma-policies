const ONLINE_KEY = "luma:online";
const TTL_MS = 45000;

// Fallback store when Redis env vars are not configured yet
const memorySessions = globalThis.__lumaOnlineSessions || new Map();
globalThis.__lumaOnlineSessions = memorySessions;

function sanitizeId(raw) {
  if (typeof raw !== "string") return "";
  return raw.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 48);
}

function getRedisConfig() {
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
  if (!url || !token) return null;
  return { url: url.replace(/\/+$/, ""), token };
}

async function runRedisPipeline(config, commands) {
  const response = await fetch(`${config.url}/pipeline`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${config.token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(commands),
  });

  if (!response.ok) {
    throw new Error(`Upstash REST error: ${response.status}`);
  }

  return response.json();
}

function updateMemoryCount(id, leaving, now) {
  const cutoff = now - TTL_MS;
  for (const [sessionId, lastSeen] of memorySessions.entries()) {
    if (lastSeen < cutoff) memorySessions.delete(sessionId);
  }
  if (id) {
    if (leaving) {
      memorySessions.delete(id);
    } else {
      memorySessions.set(id, now);
    }
  }
  return memorySessions.size;
}

module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, proxy-revalidate");
  res.setHeader("Pragma", "no-cache");

  if (req.method !== "GET" && req.method !== "POST") {
    res.status(405).json({ error: "Method not allowed" });
    return;
  }

  const query = req.query || {};
  const id = sanitizeId(query.id);
  const leaving = query.leave === "1";
  const now = Date.now();
  const cutoff = now - TTL_MS;

  const redis = getRedisConfig();

  if (redis) {
    try {
      const commands = [];
      if (id) {
        commands.push(
          leaving
            ? ["ZREM", ONLINE_KEY, id]
            : ["ZADD", ONLINE_KEY, now, id]
        );
      }
      commands.push(["ZREMRANGEBYSCORE", ONLINE_KEY, "-inf", cutoff]);
      commands.push(["ZCARD", ONLINE_KEY]);

      const results = await runRedisPipeline(redis, commands);
      const countResult = results[results.length - 1];
      const online = Math.max(0, Number(countResult && countResult.result) || 0);

      res.status(200).json({ online, mode: "redis" });
      return;
    } catch (err) {
      // Fall back to in-memory count if Redis is temporarily unreachable
      const online = updateMemoryCount(id, leaving, now);
      res.status(200).json({ online, mode: "memory" });
      return;
    }
  }

  const online = updateMemoryCount(id, leaving, now);
  res.status(200).json({ online, mode: "memory" });
};
