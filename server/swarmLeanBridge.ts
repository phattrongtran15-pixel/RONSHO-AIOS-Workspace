import express from 'express';
import { execFile } from 'node:child_process';
import fs from 'node:fs';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

const PYTHON_BIN =
  process.env.RONSHO_PYTHON_BIN ||
  'C:\\Program Files\\RON-SHO MCP Bridge\\.venv\\Scripts\\python.exe';
const AIOS_DB =
  process.env.RONSHO_AIOS_DB ||
  'C:\\Users\\phatt\\AppData\\Local\\RON_AIOS_VAULT\\current_truth\\AIOS.db';
const LEAN_DB =
  process.env.RONSHO_A2A_LEAN_DB ||
  'C:\\Users\\phatt\\AppData\\Local\\RON_AIOS_VAULT\\current_truth\\AIOS_A2A_LEAN.db';

const READ_PY = `
import json, os, sqlite3, sys
from datetime import datetime, timezone

aios_db, lean_db, target_id = sys.argv[1], sys.argv[2], sys.argv[3]
out = {
    "ok": True,
    "runs": [],
    "membersBySwarm": {},
    "messagesBySwarm": {},
    "leanStats": {"dbExists": os.path.exists(lean_db), "tables": [], "taskCount": 0, "recentTasks": []},
    "generatedAtUtc": datetime.now(timezone.utc).isoformat(),
}

def rows_of(conn, sql, args=()):
    cur = conn.execute(sql, args)
    cols = [d[0] for d in cur.description]
    return [dict(zip(cols, r)) for r in cur.fetchall()]

if os.path.exists(aios_db):
    c = sqlite3.connect(f"file:{aios_db}?mode=ro", uri=True, timeout=5)
    try:
        if target_id:
            runs = rows_of(c, "SELECT * FROM swarm_runs WHERE swarm_id = ? ORDER BY updated_at_utc DESC", (target_id,))
        else:
            runs = rows_of(c, "SELECT * FROM swarm_runs ORDER BY updated_at_utc DESC")
        out["runs"] = runs
        ids = [r["swarm_id"] for r in runs]
        for sid in ids:
            out["membersBySwarm"][sid] = rows_of(
                c,
                "SELECT * FROM swarm_members_register WHERE swarm_id = ? ORDER BY stage_order ASC, member_id ASC",
                (sid,),
            )
            out["messagesBySwarm"][sid] = rows_of(
                c,
                "SELECT * FROM swarm_message_board WHERE swarm_id = ? ORDER BY seq ASC",
                (sid,),
            )
    finally:
        c.close()

if os.path.exists(lean_db):
    lc = sqlite3.connect(f"file:{lean_db}?mode=ro", uri=True, timeout=5)
    try:
        tbls = [r[0] for r in lc.execute("SELECT name FROM sqlite_master WHERE type='table'").fetchall()]
        out["leanStats"]["tables"] = tbls
        for tname in ("tasks", "a2a_tasks", "ledger"):
            if tname in tbls:
                cnt = lc.execute(f"SELECT COUNT(*) FROM {tname}").fetchone()[0]
                out["leanStats"]["taskCount"] = int(cnt)
                out["leanStats"]["primaryTable"] = tname
                try:
                    out["leanStats"]["recentTasks"] = rows_of(lc, f"SELECT * FROM {tname} ORDER BY rowid DESC LIMIT 12")
                except Exception:
                    out["leanStats"]["recentTasks"] = []
                break
    finally:
        lc.close()

print(json.dumps(out, ensure_ascii=False))
`;

async function querySwarmAndLean(targetSwarmId = '') {
  const pyBin = fs.existsSync(PYTHON_BIN) ? PYTHON_BIN : 'python';
  const { stdout } = await execFileAsync(pyBin, ['-c', READ_PY, AIOS_DB, LEAN_DB, targetSwarmId], {
    env: { ...process.env, PYTHONUTF8: '1', PYTHONIOENCODING: 'utf-8' },
    timeout: 10000,
    maxBuffer: 8 * 1024 * 1024,
  });
  return JSON.parse(stdout.trim() || '{}');
}

export function createSwarmLeanRouter() {
  const router = express.Router();

  router.get('/health', (_req, res) => {
    res.json({
      ok: true,
      service: 'swarm-lean-bridge',
      aiosDbExists: fs.existsSync(AIOS_DB),
      leanDbExists: fs.existsSync(LEAN_DB),
      timestampUtc: new Date().toISOString(),
    });
  });

  router.get('/status', (_req, res) => {
    res.json({
      ok: true,
      service: 'swarm-lean-bridge',
      status: 'ONLINE',
      aiosDbExists: fs.existsSync(AIOS_DB),
      leanDbExists: fs.existsSync(LEAN_DB),
      timestampUtc: new Date().toISOString(),
    });
  });

  router.get('/overview', async (_req, res) => {
    try {
      const payload = await querySwarmAndLean('');
      res.json(payload);
    } catch (err) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : 'SWARM_OVERVIEW_QUERY_FAILED',
      });
    }
  });

  router.get('/run/:swarmId', async (req, res) => {
    try {
      const swarmId = String(req.params.swarmId || '').trim();
      if (!swarmId) {
        res.status(400).json({ ok: false, error: 'MISSING_SWARM_ID' });
        return;
      }
      const payload = await querySwarmAndLean(swarmId);
      res.json(payload);
    } catch (err) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : 'SWARM_RUN_QUERY_FAILED',
      });
    }
  });

  return router;
}
