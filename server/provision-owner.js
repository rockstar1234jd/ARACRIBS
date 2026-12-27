// One production release only. Target the verified, server-generated account ID.
import { transaction, closeDB, hosted } from './database.js';

if (process.env.VERCEL_ENV === 'production' && hosted) {
  try {
    await transaction(async (q) => {
      const id = '78b8f0f1-6ac3-4695-afa4-de42284b4fd1';
      const rows = await q("UPDATE ac_users SET role='admin' WHERE id=? AND role='customer' RETURNING id", [id]);
      if (rows.length) await q('DELETE FROM ac_sessions WHERE owner=?', [id]);
    });
  } finally {
    await closeDB();
  }
}
