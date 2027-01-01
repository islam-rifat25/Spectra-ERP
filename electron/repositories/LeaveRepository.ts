import { BaseRepository } from "./BaseRepository";

import {
    Leave,
    CreateLeaveDto,
    UpdateLeaveDto
} from "../types/Leave";

export class LeaveRepository extends BaseRepository {

    /* ==========================================================
       CREATE
    ========================================================== */

    public create(
        leave: CreateLeaveDto
    ): number {

        const sql = `
            INSERT INTO leaves (
                employee_id,
                leave_type,
                start_date,
                end_date,
                reason,
                status,
                notes,
                created_by,
                created_at,
                updated_at
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))
        `;

        const result = this.execute(sql, [
            leave.employee_id,
            leave.leave_type,
            leave.start_date,
            leave.end_date,
            leave.reason,
            leave.status ?? "Pending",
            leave.notes ?? null,
            leave.created_by ?? null
        ]);

        return Number(result.lastInsertRowid);

    }

    /* ==========================================================
       UPDATE
    ========================================================== */

    public update(
        id: number,
        leave: UpdateLeaveDto
    ): boolean {

        const sql = `
            UPDATE leaves
            SET
                employee_id = ?,
                leave_type = ?,
                start_date = ?,
                end_date = ?,
                reason = ?,
                status = ?,
                notes = ?,
                updated_at = datetime('now')
            WHERE id = ?
        `;

        const result = this.execute(sql, [
            leave.employee_id,
            leave.leave_type,
            leave.start_date,
            leave.end_date,
            leave.reason,
            leave.status,
            leave.notes ?? null,
            id
        ]);

        return result.changes > 0;

    }

    /* ==========================================================
       DELETE
    ========================================================== */

    public delete(
        id: number
    ): boolean {

        const result = this.execute(
            "DELETE FROM leaves WHERE id = ?",
            [id]
        );

        return result.changes > 0;

    }

    /* ==========================================================
       FIND BY ID
    ========================================================== */

    public findById(
        id: number
    ): Leave | undefined {

        return this.queryOne<Leave>(
            "SELECT * FROM leaves WHERE id = ? LIMIT 1",
            [id]
        );

    }

    /* ==========================================================
       FIND ALL
    ========================================================== */

    public findAll(): Leave[] {

        return this.queryAll<Leave>(
            "SELECT * FROM leaves ORDER BY start_date DESC, id DESC"
        );

    }

    /* ==========================================================
       FIND BY EMPLOYEE
    ========================================================== */

    public findByEmployee(
        employeeId: number
    ): Leave[] {

        return this.queryAll<Leave>(
            "SELECT * FROM leaves WHERE employee_id = ? ORDER BY start_date DESC",
            [employeeId]
        );

    }

    /* ==========================================================
       FIND BY STATUS
    ========================================================== */

    public findByStatus(
        status: Leave["status"]
    ): Leave[] {

        return this.queryAll<Leave>(
            "SELECT * FROM leaves WHERE status = ? ORDER BY start_date DESC",
            [status]
        );

    }

    /* ==========================================================
       FIND BY DATE RANGE
    ========================================================== */

    public findByDateRange(
        fromDate: string,
        toDate: string
    ): Leave[] {

        return this.queryAll<Leave>(
            "SELECT * FROM leaves WHERE start_date BETWEEN ? AND ? ORDER BY start_date DESC",
            [fromDate, toDate]
        );

    }

    /* ==========================================================
       SEARCH
    ========================================================== */

    public search(
        keyword: string
    ): Leave[] {

        const value = `%${keyword}%`;

        return this.queryAll<Leave>(
            `
            SELECT * FROM leaves
            WHERE reason LIKE ?
               OR notes LIKE ?
            ORDER BY start_date DESC
            `,
            [value, value]
        );

    }

    /* ==========================================================
       CHECK EXISTS
    ========================================================== */

    public checkExists(
        id: number
    ): boolean {

        return super.existsQuery(
            "SELECT id FROM leaves WHERE id = ?",
            [id]
        );

    }

    /* ==========================================================
       GET SUMMARY
    ========================================================== */

    public getSummary(): {
        total_leaves: number;
        pending: number;
        approved: number;
        rejected: number;
        by_type: Record<string, number>;
    } {

        const counts = this.queryOne<{
            total: number;
            pending: number;
            approved: number;
            rejected: number;
        }>(
            `
            SELECT 
                COUNT(*) as total,
                SUM(CASE WHEN status = 'Pending' THEN 1 ELSE 0 END) as pending,
                SUM(CASE WHEN status = 'Approved' THEN 1 ELSE 0 END) as approved,
                SUM(CASE WHEN status = 'Rejected' THEN 1 ELSE 0 END) as rejected
            FROM leaves
            `
        );

        const byType = this.queryAll<{ type: string; count: number }>(
            `
            SELECT leave_type as type, COUNT(*) as count
            FROM leaves
            GROUP BY leave_type
            `
        );

        const typeMap: Record<string, number> = {};
        for (const row of byType) {
            typeMap[row.type] = row.count;
        }

        return {
            total_leaves: counts?.total ?? 0,
            pending: counts?.pending ?? 0,
            approved: counts?.approved ?? 0,
            rejected: counts?.rejected ?? 0,
            by_type: typeMap
        };

    }

}
