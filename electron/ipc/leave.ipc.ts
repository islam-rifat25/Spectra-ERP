import { registerIPC } from './base.ipc';

registerIPC('leave', {
  getAll: 'SELECT * FROM leaves ORDER BY start_date DESC',
  getById: 'SELECT * FROM leaves WHERE id=$1',
  create: 'INSERT INTO leaves (employee_id, start_date, end_date, reason, status) VALUES ($1, $2, $3, $4, $5) RETURNING *',
  update: 'UPDATE leaves SET status=$1 WHERE id=$2 RETURNING *',
  delete: 'DELETE FROM leaves WHERE id=$1'
});
