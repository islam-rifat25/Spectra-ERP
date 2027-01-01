/* ===========================================================
   ATTENDANCE
=========================================================== */

export interface Attendance {

    id: number;

    employee_id: number;

    date: string;

    check_in: string | null;

    check_out: string | null;

    status:
        | "Present"
        | "Absent"
        | "Late"
        | "Half Day"
        | "Leave"
        | "Holiday";

    work_hours: number | null;

    overtime_hours: number | null;

    notes: string | null;

    created_by: number | null;

    updated_by: number | null;

    created_at: string;

    updated_at: string;

}

/* ===========================================================
   DTO
=========================================================== */

export interface CreateAttendanceDto {
    employee_id: number;
    date: string;
    check_in?: string | null;
    check_out?: string | null;
    status: Attendance["status"];
    work_hours?: number | null;
    overtime_hours?: number | null;
    notes?: string | null;
    created_by?: number | null;
    updated_by?: number | null;
}

export type UpdateAttendanceDto = Partial<CreateAttendanceDto>;

/* ===========================================================
   SEARCH FILTERS
=========================================================== */

export interface AttendanceSearchFilters {

    keyword?: string;

    employee_id?: number;

    status?: Attendance["status"];

    date_from?: string;

    date_to?: string;

}

/* ===========================================================
   ATTENDANCE SUMMARY
=========================================================== */

export interface AttendanceSummary {

    total_days: number;

    present: number;

    absent: number;

    late: number;

    half_day: number;

    leave: number;

    holiday: number;

    total_work_hours: number;

    total_overtime_hours: number;

}

/* ===========================================================
   EMPLOYEE ATTENDANCE REPORT
=========================================================== */

export interface EmployeeAttendanceReport {

    employee_id: number;

    employee_name: string;

    period: {
        from: string;
        to: string;
    };

    attendance: Attendance[];

    summary: AttendanceSummary;

}
