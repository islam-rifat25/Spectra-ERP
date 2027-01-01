/* ============================================================
   SPECTRA ATTENDANCE FRONTEND SERVICE V1
============================================================ */


export type AttendanceStatus =
    | "Present"
    | "Absent"
    | "Late"
    | "Half Day"
    | "Leave";


export type AttendanceRow = {

    id: number;

    employee_id: number;

    date: string;

    check_in: string | null;

    check_out: string | null;

    status: AttendanceStatus;

    work_hours: number | null;

    overtime_hours: number | null;

    notes: string | null;

};


export type AttendanceEmployee = {

    id: number;

    employee_code: string;

    full_name: string;

    mobile?: string | null;

    department: string;

    designation: string;

    is_active: boolean | number;

};


export type AttendanceInput = {

    employee_id: number;

    date: string;

    check_in?: string | null;

    check_out?: string | null;

    status: AttendanceStatus;

    work_hours?: number | null;

    overtime_hours?: number | null;

    notes?: string | null;

    created_by?: number | null;

    updated_by?: number | null;

};


export type AttendancePrayerName =
    | "Dhuhr"
    | "Asr"
    | "Maghrib"
    | "Isha";


export type AttendancePrayerLog = {

    id: number;

    employee_id: number;

    attendance_id: number;

    prayer_date: string;

    prayer_name: AttendancePrayerName;

    prayer_time: string;

    confirmed_at: string;

    bonus_amount: number;

};


/* ============================================================
   SPECTRA ATTENDANCE V2 FOUNDATION V1
============================================================ */

export type AttendanceBreakCategory =
    | "Breakfast"
    | "Lunch"
    | "Prayer"
    | "Washroom"
    | "Other";


export type AttendanceLeaveType =
    | "Paid"
    | "Unpaid";


export type AttendanceBreakRecord = {

    id: number;

    attendance_id: number;

    employee_id: number;

    break_date: string;

    category: AttendanceBreakCategory;

    start_time: string | null;

    end_time: string | null;

    duration_hours: number;

    notes: string | null;

};


export type AttendanceMonthSummary = {

    employee_id: number;

    employee_code?: string;

    employee_name?: string;

    year: number;

    month: number;

    period: {
        from: string;
        to: string;
    };

    standard_work_hours_per_day: number;

    duty_window_hours: number;

    break_allowance_hours: number;

    required_work_days: number;

    required_basic_hours: number;

    actual_normal_hours: number;

    basic_hours_shortage: number;

    normal_excess_hours: number;

    holiday_ot_hours: number;

    final_ot_hours: number;

    total_actual_hours: number;

    paid_leave_days: number;

    unpaid_leave_days: number;

    absent_days: number;

    friday_holidays: number;

    special_holidays: number;

    breakfast_eligible_days: number;

    namaz_bonus_total: number;

    total_break_hours: number;

};


function rootApi(): any {

    const api =
        (window as any).api;


    if (!api) {

        throw new Error(
            "Application API is unavailable."
        );

    }


    return api;

}


function attendanceApi(): any {

    const api =
        rootApi().attendance;


    if (!api) {

        throw new Error(
            "Attendance API is unavailable."
        );

    }


    return api;

}


export const AttendanceService = {


    async employees():
        Promise<AttendanceEmployee[]> {

        const api =
            rootApi().employees;


        if (
            !api
            ||
            typeof api.list !==
                "function"
        ) {

            throw new Error(
                "Employees API is unavailable."
            );

        }


        const rows =
            await api.list();


        return Array.isArray(
            rows
        )
            ? rows
            : [];

    },


    async getByDate(
        date: string
    ): Promise<AttendanceRow[]> {

        const rows =
            await attendanceApi()
                .getByDate(
                    date
                );


        return Array.isArray(
            rows
        )
            ? rows
            : [];

    },


    async create(
        input: AttendanceInput
    ) {

        return attendanceApi()
            .create(
                input
            );

    },


    async update(
        id: number,
        input: Partial<AttendanceInput>
    ) {

        return attendanceApi()
            .update(
                id,
                input
            );

    },


    async checkIn(
        employeeId: number,
        date: string,
        checkInTime: string
    ) {

        return attendanceApi()
            .checkIn(
                employeeId,
                date,
                checkInTime
            );

    },


    async checkOut(
        employeeId: number,
        date: string,
        checkOutTime: string,
        workHours: number,
        overtimeHours: number
    ) {

        return attendanceApi()
            .checkOut(
                employeeId,
                date,
                checkOutTime,
                workHours,
                overtimeHours
            );

    },


    async getSummary(
        employeeId: number,
        fromDate: string,
        toDate: string
    ) {

        return attendanceApi()
            .getSummary(
                employeeId,
                fromDate,
                toDate
            );

    },


    /* ========================================================
       SPECTRA ATTENDANCE NAMAZ CHECKBOX V1
    ======================================================== */

    async getPrayerLogsByDate(
        date: string
    ): Promise<AttendancePrayerLog[]> {

        const rows =
            await attendanceApi()
                .getPrayerLogsByDate(
                    date
                );


        return Array.isArray(
            rows
        )
            ? rows
            : [];

    },


    async setPrayer(
        employeeId: number,
        attendanceId: number,
        date: string,
        prayerName: AttendancePrayerName,
        checked: boolean
    ) {

        return attendanceApi()
            .setPrayer(
                employeeId,
                attendanceId,
                date,
                prayerName,
                checked
            );

    },


    /* ========================================================
       SPECTRA ATTENDANCE V2 FOUNDATION V1
    ======================================================== */

    async v2DayContext(
        employeeId: number,
        date: string
    ) {

        return attendanceApi()
            .v2DayContext(
                employeeId,
                date
            );

    },


    async v2SetHoliday(
        date: string,
        checked: boolean,
        name?: string
    ) {

        return attendanceApi()
            .v2SetHoliday(
                date,
                checked,
                name
            );

    },


    async v2AddBreak(
        input: {
            attendance_id: number;
            employee_id: number;
            date: string;
            category: AttendanceBreakCategory;
            start_time?: string | null;
            end_time?: string | null;
            duration_hours?: number | null;
            notes?: string | null;
        }
    ) {

        return attendanceApi()
            .v2AddBreak(
                input
            );

    },


    async v2DeleteBreak(
        id: number
    ) {

        return attendanceApi()
            .v2DeleteBreak(
                id
            );

    },


    async v2SetLeave(
        input: {
            employee_id: number;
            date: string;
            leave_type: AttendanceLeaveType;
            reason?: string | null;
            notes?: string | null;
            application_name?: string | null;
            application_path?: string | null;
        }
    ) {

        return attendanceApi()
            .v2SetLeave(
                input
            );

    },


    async v2ClearLeave(
        employeeId: number,
        date: string
    ) {

        return attendanceApi()
            .v2ClearLeave(
                employeeId,
                date
            );

    },


    async v2MonthSummary(
        employeeId: number,
        year: number,
        month: number,
        throughDate?: string
    ):
        Promise<AttendanceMonthSummary> {

        return attendanceApi()
            .v2MonthSummary(
                employeeId,
                year,
                month,
                throughDate
            );

    },


    /* ========================================================
       SPECTRA ATTENDANCE V2 OPERATIONAL BRIDGE V1
    ======================================================== */

    async v2CalendarDay(
        date: string
    ) {

        return attendanceApi()
            .v2CalendarDay(
                date
            );

    },


    async v2SetAbsent(
        employeeId: number,
        date: string,
        checked: boolean
    ) {

        return attendanceApi()
            .v2SetAbsent(
                employeeId,
                date,
                checked
            );

    },


    async v2RecalculateDay(
        employeeId: number,
        date: string
    ) {

        return attendanceApi()
            .v2RecalculateDay(
                employeeId,
                date
            );

    },


    async v2UploadLeaveApplication(
        employeeId: number,
        date: string
    ):
        Promise<
            {
                name: string;
                path: string;
            }
            |
            null
        > {

        return attendanceApi()
            .v2UploadLeaveApplication(
                employeeId,
                date
            );

    },};
