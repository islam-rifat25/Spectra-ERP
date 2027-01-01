import { getDb } from "../db/database";
import { AttendanceRepository } from "../repositories/AttendanceRepository";

import {
    Attendance,
    CreateAttendanceDto,
    UpdateAttendanceDto,
    AttendanceSearchFilters,
    AttendanceSummary,
    EmployeeAttendanceReport
} from "../types/Attendance";

export class AttendanceService {

    /* ===========================================================
       SPECTRA ATTENDANCE LIFECYCLE GUARD V1
    =========================================================== */

    private assertEmployeeLifecycle(
        employeeId: number,
        date: string
    ): void {

        const safeEmployeeId =
            Number(
                employeeId
            );


        const day =
            String(
                date
                ??
                ""
            ).trim();


        if (
            !Number.isInteger(
                safeEmployeeId
            )
        ) {

            throw new Error(
                "Invalid Employee ID."
            );

        }


        if (
            safeEmployeeId <=
            0
        ) {

            throw new Error(
                "Invalid Employee ID."
            );

        }


        if (
            !/^\d{4}-\d{2}-\d{2}$/.test(
                day
            )
        ) {

            throw new Error(
                "Invalid attendance date."
            );

        }


        const employee =
            getDb()
                .prepare(`
                    SELECT
                        id,
                        employee_code,
                        full_name,
                        joining_date,
                        resign_date

                    FROM employees

                    WHERE id = ?
                `)
                .get(
                    safeEmployeeId
                ) as
                {
                    id: number;
                    employee_code: string | null;
                    full_name: string | null;
                    joining_date: string | null;
                    resign_date: string | null;
                }
                |
                undefined;


        if (
            !employee
        ) {

            throw new Error(
                "Employee record not found."
            );

        }


        if (
            employee.joining_date
        ) {

            const joiningDate =
                String(
                    employee.joining_date
                );


            if (
                day <
                joiningDate
            ) {

                throw new Error(
                    `Attendance cannot be recorded before employee joining date (${joiningDate}).`
                );

            }

        }


        if (
            employee.resign_date
        ) {

            const resignDate =
                String(
                    employee.resign_date
                );


            if (
                day >
                resignDate
            ) {

                throw new Error(
                    `Attendance cannot be recorded after employee resign date (${resignDate}).`
                );

            }

        }

    }

    private repository: AttendanceRepository;

    constructor() {
        this.repository = new AttendanceRepository();
    }

    /* ===========================================================
       CREATE ATTENDANCE
    ========================================================== */

    public create(
        attendance: CreateAttendanceDto
    ): number {

        if (!attendance.employee_id) {
            throw new Error("Employee ID is required.");
        }

        if (!attendance.date) {
            throw new Error("Date is required.");
        }

        if (!attendance.status) {
            throw new Error("Status is required.");
        }

        this.assertEmployeeLifecycle(
            attendance.employee_id,
            attendance.date
        );


        if (this.repository.existsByEmployeeAndDate(attendance.employee_id, attendance.date)) {
            throw new Error("Attendance already exists for this employee on this date.");
        }

        return this.repository.create(attendance);

    }

    /* ===========================================================
       UPDATE ATTENDANCE
    ========================================================== */

    public update(
        id: number,
        attendance: UpdateAttendanceDto
    ): boolean {

        const existing = this.repository.findById(id);

        if (!existing) {
            throw new Error("Attendance record not found.");
        }

        this.assertEmployeeLifecycle(
            Number(
                (existing as any).employee_id
            ),
            String(
                (existing as any).date
            )
        );


        return this.repository.update(id, attendance);

    }

    /* ===========================================================
       DELETE ATTENDANCE
    ========================================================== */

    public delete(
        id: number
    ): boolean {

        if (!this.repository.checkExists(id)) {
            throw new Error("Attendance record not found.");
        }

        return this.repository.delete(id);

    }

    /* ===========================================================
       GET ATTENDANCE
    ========================================================== */

    public getById(
        id: number
    ): Attendance {

        const attendance = this.repository.findById(id);

        if (!attendance) {
            throw new Error("Attendance record not found.");
        }

        return attendance;

    }

    /* ===========================================================
       GET ALL ATTENDANCE
    ========================================================== */

    public getAll(): Attendance[] {

        return this.repository.findAll();

    }

    /* ===========================================================
       GET BY EMPLOYEE
    ========================================================== */

    public getByEmployee(
        employeeId: number
    ): Attendance[] {

        return this.repository.findByEmployee(employeeId);

    }

    /* ===========================================================
       GET BY DATE
    ========================================================== */

    public getByDate(
        date: string
    ): Attendance[] {

        return this.repository.findByDate(date);

    }

    /* ===========================================================
       GET BY EMPLOYEE AND DATE
    ========================================================== */

    public getByEmployeeAndDate(
        employeeId: number,
        date: string
    ): Attendance | undefined {

        return this.repository.findByEmployeeAndDate(employeeId, date);

    }

    /* ===========================================================
       GET BY DATE RANGE
    ========================================================== */

    public getByDateRange(
        employeeId: number,
        fromDate: string,
        toDate: string
    ): Attendance[] {

        return this.repository.findByDateRange(employeeId, fromDate, toDate);

    }

    /* ===========================================================
       SEARCH ATTENDANCE
    ========================================================== */

    public search(
        filters: AttendanceSearchFilters
    ): Attendance[] {

        if (filters.keyword && filters.keyword.trim().length > 0) {
            return this.repository.search(filters.keyword.trim());
        }

        if (filters.employee_id) {
            if (filters.date_from && filters.date_to) {
                return this.repository.findByDateRange(
                    filters.employee_id,
                    filters.date_from,
                    filters.date_to
                );
            }
            return this.repository.findByEmployee(filters.employee_id);
        }

        return this.repository.findAll();

    }

    /* ===========================================================
       CHECK IN
    ========================================================== */

    public checkIn(
        employeeId: number,
        date: string,
        checkInTime: string,
        userId: number | null
    ): number {

        this.assertEmployeeLifecycle(
            employeeId,
            date
        );


        if (this.repository.existsByEmployeeAndDate(employeeId, date)) {
            const existing = this.repository.findByEmployeeAndDate(employeeId, date);
            if (existing) {
                this.repository.update(existing.id, {
                    check_in: checkInTime,
                    status: "Present",
                    updated_by: userId
                });
                return existing.id;
            }
        }

        return this.repository.create({
            employee_id: employeeId,
            date,
            check_in: checkInTime,
            status: "Present",
            created_by: userId,
            updated_by: userId
        });

    }

    /* ===========================================================
       CHECK OUT
    ========================================================== */

    public checkOut(
        employeeId: number,
        date: string,
        checkOutTime: string,
        workHours: number,
        overtimeHours: number,
        userId: number | null
    ): boolean {

        this.assertEmployeeLifecycle(
            employeeId,
            date
        );


        const existing = this.repository.findByEmployeeAndDate(employeeId, date);

        if (!existing) {
            throw new Error("No check-in record found for this employee on this date.");
        }

        return this.repository.update(existing.id, {
            check_out: checkOutTime,
            work_hours: workHours,
            overtime_hours: overtimeHours,
            updated_by: userId
        });

    }

    /* ===========================================================
       MARK ABSENT
    ========================================================== */

    public markAbsent(
        employeeId: number,
        date: string,
        notes: string | null,
        userId: number | null
    ): number {

        this.assertEmployeeLifecycle(
            employeeId,
            date
        );


        if (this.repository.existsByEmployeeAndDate(employeeId, date)) {
            const existing = this.repository.findByEmployeeAndDate(employeeId, date);
            if (existing) {
                this.repository.update(existing.id, {
                    status: "Absent",
                    notes,
                    updated_by: userId
                });
                return existing.id;
            }
        }

        return this.repository.create({
            employee_id: employeeId,
            date,
            status: "Absent",
            notes,
            created_by: userId,
            updated_by: userId
        });

    }

    /* ===========================================================
       MARK LEAVE
    ========================================================== */

    public markLeave(
        employeeId: number,
        date: string,
        notes: string | null,
        userId: number | null
    ): number {

        this.assertEmployeeLifecycle(
            employeeId,
            date
        );


        if (this.repository.existsByEmployeeAndDate(employeeId, date)) {
            const existing = this.repository.findByEmployeeAndDate(employeeId, date);
            if (existing) {
                this.repository.update(existing.id, {
                    status: "Leave",
                    notes,
                    updated_by: userId
                });
                return existing.id;
            }
        }

        return this.repository.create({
            employee_id: employeeId,
            date,
            status: "Leave",
            notes,
            created_by: userId,
            updated_by: userId
        });

    }

    /* ===========================================================
       GET SUMMARY
    ========================================================== */

    public getSummary(
        employeeId: number,
        fromDate: string,
        toDate: string
    ): AttendanceSummary {

        return this.repository.getSummary(employeeId, fromDate, toDate);

    }

    /* ===========================================================
       GET EMPLOYEE REPORT
    ========================================================== */

    public getEmployeeReport(
        employeeId: number,
        employeeName: string,
        fromDate: string,
        toDate: string
    ): EmployeeAttendanceReport {

        const attendance = this.repository.findByDateRange(employeeId, fromDate, toDate);
        const summary = this.repository.getSummary(employeeId, fromDate, toDate);

        return {
            employee_id: employeeId,
            employee_name: employeeName,
            period: {
                from: fromDate,
                to: toDate
            },
            attendance,
            summary
        };

    }

    /* ===========================================================
       COUNT BY STATUS
    ========================================================== */

    public countByStatus(
        employeeId: number,
        status: Attendance["status"],
        fromDate?: string,
        toDate?: string
    ): number {

        return this.repository.countByStatus(employeeId, status, fromDate, toDate);

    }

    /* ===========================================================
       TOTAL WORK HOURS
    ========================================================== */

    public getTotalWorkHours(
        employeeId: number,
        fromDate?: string,
        toDate?: string
    ): number {

        return this.repository.getTotalWorkHours(employeeId, fromDate, toDate);

    }

    /* ===========================================================
       TOTAL OVERTIME HOURS
    ========================================================== */

    public getTotalOvertimeHours(
        employeeId: number,
        fromDate?: string,
        toDate?: string
    ): number {

        return this.repository.getTotalOvertimeHours(employeeId, fromDate, toDate);

    }

    /* ===========================================================
       CHECK EXISTS
    ========================================================== */

    public exists(
        id: number
    ): boolean {

        return this.repository.checkExists(id);

    }

    /* ===========================================================
       CHECK EXISTS BY EMPLOYEE AND DATE
    ========================================================== */

    public existsByEmployeeAndDate(
        employeeId: number,
        date: string
    ): boolean {

        return this.repository.existsByEmployeeAndDate(employeeId, date);

    }

}
