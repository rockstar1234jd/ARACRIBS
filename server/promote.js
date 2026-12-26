import { transaction, closeDB } from './database.js';
import { email } from './shop.js';
const mail = email(process.argv[2]);
try {
  await transaction(async (q) => {
    const [row] = await q("UPDATE ac_users SET role='admin' WHERE email=? RETURNING id", [mail]);
    if (!row) throw new Error('Register the account first.');
    await q('DELETE FROM ac_sessions WHERE owner=?', [row.id]);
  });
  console.log('Administrator enabled. Sign in again.');
} finally {
  await closeDB();
}
