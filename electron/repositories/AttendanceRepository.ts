import { BaseRepository } from "./BaseRepository";

import {
    Attendance,
    CreateAttendanceDto,
    UpdateAttendanceDto,
    AttendanceSummary
} from "../types/Attendance";


export class AttendanceRepository extends BaseRepository {

    private static readonly SELECT_FIELDS = `
        id,
        employee_id,
        att_date AS date,
        check_in,
        check_out,
        status,
        working_hours AS work_hours,
        overtime_hours,
        remarks AS notes,
        NULL AS created_by,
        NULL AS updated_by,
        '' AS created_at,
        '' AS updated_at
    `;


    public create(
        attendance: CreateAttendanceDto
    ): number {

        const result =
            this.execute(
                `
                INSERT INTO attendance (
                    employee_id,
                    att_date,
                    check_in,
                    check_out,
                    working_hours,
                    overtime_hours,
                    late_minutes,
                    status,
                    remarks
                )
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                `,
                [
                    attendance.employee_id,
                    attendance.date,
                    attendance.check_in ?? null,
                    attendance.check_out ?? null,
                    attendance.work_hours ?? 0,
                    attendance.overtime_hours ?? 0,
                    0,
                    attendance.status,
                    attendance.notes ?? null
                ]
            );

        return Number(
            result.lastInsertRowid
        );
    }


    public update(
        id: number,
        attendance: UpdateAttendanceDto
    ): boolean {

        const fields: string[] = [];
        const params: any[] = [];

        if (attendance.check_in !== undefined) {
            fields.push("check_in = ?");
            params.push(attendance.check_in);
        }

        if (attendance.check_out !== undefined) {
            fields.push("check_out = ?");
            params.push(attendance.check_out);
        }

        if (attendance.status !== undefined) {
            fields.push("status = ?");
            params.push(attendance.status);
        }

        if (attendance.work_hours !== undefined) {
            fields.push("working_hours = ?");
            params.push(attendance.work_hours);
        }

        if (attendance.overtime_hours !== undefined) {
            fields.push("overtime_hours = ?");
            params.push(attendance.overtime_hours);
        }

        if (attendance.notes !== undefined) {
            fields.push("remarks = ?");
            params.push(attendance.notes);
        }

        if (fields.length === 0) {
            return true;
        }

        params.push(id);

        const result =
            this.execute(
                `
                UPDATE attendance
                SET ${fields.join(", ")}
                WHERE id = ?
                `,
                params
            );

        return result.changes > 0;
    }


    public delete(
        id: number
    ): boolean {

        const result =
            this.execute(
                "DELETE FROM attendance WHERE id = ?",
                [id]
            );

        return result.changes > 0;
    }


    public findById(
        id: number
    ): Attendance | undefined {

        return this.queryOne<Attendance>(
            `
            SELECT
                ${AttendanceRepository.SELECT_FIELDS}
            FROM attendance
            WHERE id = ?
            LIMIT 1
            `,
            [id]
        );
    }


    public findAll(): Attendance[] {

        return this.queryAll<Attendance>(
            `
            SELECT
                ${AttendanceRepository.SELECT_FIELDS}
            FROM attendance
            ORDER BY att_date DESC, id DESC
            `
        );
    }


    public findByEmployee(
        employeeId: number
    ): Attendance[] {

        return this.queryAll<Attendance>(
            `
            SELECT
                ${AttendanceRepository.SELECT_FIELDS}
            FROM attendance
            WHERE employee_id = ?
            ORDER BY att_date DESC, id DESC
            `,
            [employeeId]
        );
    }


    public findByDate(
        date: string
    ): Attendance[] {

        return this.queryAll<Attendance>(
            `
            SELECT
                ${AttendanceRepository.SELECT_FIELDS}
            FROM attendance
            WHERE att_date = ?
            ORDER BY id DESC
            `,
            [date]
        );
    }


    public findByEmployeeAndDate(
        employeeId: number,
        date: string
    ): Attendance | undefined {

        return this.queryOne<Attendance>(
            `
            SELECT
                ${AttendanceRepository.SELECT_FIELDS}
            FROM attendance
            WHERE employee_id = ?
              AND att_date = ?
            LIMIT 1
            `,
            [
                employeeId,
                date
            ]
        );
    }


    public findByDateRange(
        employeeId: number,
        fromDate: string,
        toDate: string
    ): Attendance[] {

        return this.queryAll<Attendance>(
            `
            SELECT
                ${AttendanceRepository.SELECT_FIELDS}
            FROM attendance
            WHERE employee_id = ?
              AND att_date BETWEEN ? AND ?
            ORDER BY att_date DESC, id DESC
            `,
            [
                employeeId,
                fromDate,
                toDate
            ]
        );
    }


    public search(
        keyword: string
    ): Attendance[] {

        const value =
            `%${keyword}%`;

        return this.queryAll<Attendance>(
            `
            SELECT
                a.id,
                a.employee_id,
                a.att_date AS date,
                a.check_in,
                a.check_out,
                a.status,
                a.working_hours AS work_hours,
                a.overtime_hours,
                a.remarks AS notes,
                NULL AS created_by,
                NULL AS updated_by,
                '' AS created_at,
                '' AS updated_at
            FROM attendance a
            INNER JOIN employees e
                ON e.id = a.employee_id
            WHERE e.full_name LIKE ?
               OR COALESCE(e.mobile, '') LIKE ?
               OR e.designation LIKE ?
               OR COALESCE(a.remarks, '') LIKE ?
            ORDER BY a.att_date DESC, a.id DESC
            `,
            [
                value,
                value,
                value,
                value
            ]
        );
    }


    public checkExists(
        id: number
    ): boolean {

        return super.existsQuery(
            "SELECT id FROM attendance WHERE id = ?",
            [id]
        );
    }


    public existsByEmployeeAndDate(
        employeeId: number,
        date: string
    ): boolean {

        return super.existsQuery(
            `
            SELECT id
            FROM attendance
            WHERE employee_id = ?
              AND att_date = ?
            `,
            [
                employeeId,
                date
            ]
        );
    }


    public getSummary(
        employeeId: number,
        fromDate: string,
        toDate: string
    ): AttendanceSummary {

        const rows =
            this.queryAll<{
                status: string;
                working_hours: number | null;
                overtime_hours: number | null;
            }>(
                `
                SELECT
                    status,
                    working_hours,
                    overtime_hours
                FROM attendance
                WHERE employee_id = ?
                  AND att_date BETWEEN ? AND ?
                `,
                [
                    employeeId,
                    fromDate,
                    toDate
                ]
            );

        const summary: AttendanceSummary = {
            total_days: rows.length,
            present: 0,
            absent: 0,
            late: 0,
            half_day: 0,
            leave: 0,
            holiday: 0,
            total_work_hours: 0,
            total_overtime_hours: 0
        };

        for (const row of rows) {

            if (row.status === "Present") {
                summary.present += 1;
            }
            else if (row.status === "Absent") {
                summary.absent += 1;
            }
            else if (row.status === "Late") {
                summary.late += 1;
            }
            else if (row.status === "Half Day") {
                summary.half_day += 1;
            }
            else if (row.status === "Leave") {
                summary.leave += 1;
            }
            else if (row.status === "Holiday") {
                summary.holiday += 1;
            }

            summary.total_work_hours +=
                row.working_hours ?? 0;

            summary.total_overtime_hours +=
                row.overtime_hours ?? 0;
        }

        return summary;
    }


    public countByStatus(
        employeeId: number,
        status: Attendance["status"],
        fromDate?: string,
        toDate?: string
    ): number {

        let sql = `
            SELECT COUNT(*) AS count
            FROM attendance
            WHERE employee_id = ?
              AND status = ?
        `;

        const params: any[] = [
            employeeId,
            status
        ];

        if (fromDate && toDate) {
            sql += " AND att_date BETWEEN ? AND ?";
            params.push(
                fromDate,
                toDate
            );
        }

        const row =
            this.queryOne<{
                count: number;
            }>(
                sql,
                params
            );

        return row?.count ?? 0;
    }


    public getTotalWorkHours(
        employeeId: number,
        fromDate?: string,
        toDate?: string
    ): number {

        let sql = `
            SELECT
                COALESCE(
                    SUM(working_hours),
                    0
                ) AS total
            FROM attendance
            WHERE employee_id = ?
        `;

        const params: any[] = [
            employeeId
        ];

        if (fromDate && toDate) {
            sql += " AND att_date BETWEEN ? AND ?";
            params.push(
                fromDate,
                toDate
            );
        }

        const row =
            this.queryOne<{
                total: number;
            }>(
                sql,
                params
            );

        return row?.total ?? 0;
    }


    public getTotalOvertimeHours(
        employeeId: number,
        fromDate?: string,
        toDate?: string
    ): number {

        let sql = `
            SELECT
                COALESCE(
                    SUM(overtime_hours),
                    0
                ) AS total
            FROM attendance
            WHERE employee_id = ?
        `;

        const params: any[] = [
            employeeId
        ];

        if (fromDate && toDate) {
            sql += " AND att_date BETWEEN ? AND ?";
            params.push(
                fromDate,
                toDate
            );
        }

        const row =
            this.queryOne<{
                total: number;
            }>(
                sql,
                params
            );

        return row?.total ?? 0;
    }
}
