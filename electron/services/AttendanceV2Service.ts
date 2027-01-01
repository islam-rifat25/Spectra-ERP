import { getDb } from "../db/database";


/* ============================================================
   SPECTRA ATTENDANCE V2 FOUNDATION V1

   Core business rules:
   - Standard paid-work requirement: 10 actual hours / required day.
   - 13-hour duty window may include up to 3 hours of breaks.
   - Normal-day OT is calculated MONTHLY, not per day.
   - Friday is a paid weekly holiday.
   - Special Holiday may be marked separately.
   - Work performed on Friday / Special Holiday is 100% Holiday OT.
   - Paid / Unpaid Leave remove that date from required basic hours.
   - Absent does NOT reduce required basic hours.
============================================================ */


/* SPECTRA ATTENDANCE UNPAID LEAVE EXEMPT V1 */

export type AttendanceBreakCategory =
    | "Breakfast"
    | "Lunch"
    | "Prayer"
    | "Washroom"
    | "Other";


export type AttendanceLeaveType =
    | "Paid"
    | "Unpaid";


export interface AttendanceBreakInput {

    attendance_id: number;

    employee_id: number;

    date: string;

    category: AttendanceBreakCategory;

    start_time?: string | null;

    end_time?: string | null;

    duration_hours?: number | null;

    notes?: string | null;

    created_by?: number | null;

}


export interface AttendanceLeaveInput {

    employee_id: number;

    date: string;

    leave_type: AttendanceLeaveType;

    reason?: string | null;

    notes?: string | null;

    application_name?: string | null;

    application_path?: string | null;

    created_by?: number | null;

}


const STANDARD_WORK_HOURS =
    10;


const DUTY_WINDOW_HOURS =
    13;


const BREAK_ALLOWANCE_HOURS =
    3;


/* SPECTRA_MONTHLY_WORK_BANK_AND_NAMAZ_POLICY_V1 */
const MIN_NAMAZ_BONUS_PER_WAQT =
    10;


const payrollPrayerNames =
    new Set([
        "Dhuhr",
        "Asr",
        "Maghrib",
        "Isha",
    ]);

const eligibleDutyStatuses =
    new Set([
        "Present",
        "Late",
        "Half Day",
    ]);


export class AttendanceV2Service {


    public ensureSchema():
        void {

        getDb()
            .exec(`
                CREATE TABLE IF NOT EXISTS
                    attendance_breaks (
                        id INTEGER PRIMARY KEY AUTOINCREMENT,

                        attendance_id INTEGER NOT NULL
                            REFERENCES attendance(id)
                            ON DELETE CASCADE,

                        employee_id INTEGER NOT NULL
                            REFERENCES employees(id)
                            ON DELETE CASCADE,

                        break_date TEXT NOT NULL,

                        category TEXT NOT NULL
                            CHECK (
                                category IN (
                                    'Breakfast',
                                    'Lunch',
                                    'Prayer',
                                    'Washroom',
                                    'Other'
                                )
                            ),

                        start_time TEXT,
                        end_time TEXT,

                        duration_hours REAL NOT NULL
                            DEFAULT 0
                            CHECK (duration_hours >= 0),

                        notes TEXT,

                        created_by INTEGER,

                        created_at TEXT NOT NULL
                            DEFAULT (datetime('now'))
                    );


                CREATE INDEX IF NOT EXISTS
                    idx_attendance_breaks_attendance
                ON attendance_breaks(
                    attendance_id
                );


                CREATE INDEX IF NOT EXISTS
                    idx_attendance_breaks_employee_date
                ON attendance_breaks(
                    employee_id,
                    break_date
                );


                CREATE TABLE IF NOT EXISTS
                    attendance_calendar (
                        calendar_date TEXT PRIMARY KEY,

                        is_holiday INTEGER NOT NULL
                            DEFAULT 1
                            CHECK (is_holiday IN (0,1)),

                        holiday_name TEXT,

                        holiday_type TEXT NOT NULL
                            DEFAULT 'Special'
                            CHECK (
                                holiday_type IN (
                                    'Special'
                                )
                            ),

                        is_paid INTEGER NOT NULL
                            DEFAULT 1
                            CHECK (is_paid IN (0,1)),

                        created_by INTEGER,
                        updated_by INTEGER,

                        created_at TEXT NOT NULL
                            DEFAULT (datetime('now')),

                        updated_at TEXT NOT NULL
                            DEFAULT (datetime('now'))
                    );


                CREATE INDEX IF NOT EXISTS
                    idx_attendance_calendar_holiday
                ON attendance_calendar(
                    is_holiday,
                    calendar_date
                );


                CREATE TABLE IF NOT EXISTS
                    attendance_leave_records (
                        id INTEGER PRIMARY KEY AUTOINCREMENT,

                        employee_id INTEGER NOT NULL
                            REFERENCES employees(id)
                            ON DELETE CASCADE,

                        leave_date TEXT NOT NULL,

                        leave_type TEXT NOT NULL
                            CHECK (
                                leave_type IN (
                                    'Paid',
                                    'Unpaid'
                                )
                            ),

                        reason TEXT,
                        notes TEXT,

                        application_name TEXT,
                        application_path TEXT,

                        approval_status TEXT NOT NULL
                            DEFAULT 'Approved'
                            CHECK (
                                approval_status IN (
                                    'Pending',
                                    'Approved',
                                    'Rejected'
                                )
                            ),

                        created_by INTEGER,
                        updated_by INTEGER,

                        created_at TEXT NOT NULL
                            DEFAULT (datetime('now')),

                        updated_at TEXT NOT NULL
                            DEFAULT (datetime('now')),

                        UNIQUE(
                            employee_id,
                            leave_date
                        )
                    );


                CREATE INDEX IF NOT EXISTS
                    idx_attendance_leave_employee_date
                ON attendance_leave_records(
                    employee_id,
                    leave_date
                );


                CREATE INDEX IF NOT EXISTS
                    idx_attendance_leave_type
                ON attendance_leave_records(
                    leave_type,
                    approval_status,
                    leave_date
                );
            `);

    }


    private validateDate(
        date: string
    ):
        string {

        const value =
            String(
                date
                ??
                ""
            ).trim();


        if (
            !/^\d{4}-\d{2}-\d{2}$/.test(
                value
            )
        ) {

            throw new Error(
                "Invalid attendance date."
            );

        }


        return value;

    }


    private dateFromParts(
        year: number,
        month: number,
        day: number
    ):
        string {

        return (
            `${year}-`
            +
            `${String(month).padStart(2, "0")}-`
            +
            `${String(day).padStart(2, "0")}`
        );

    }


    private monthLastDay(
        year: number,
        month: number
    ):
        number {

        return new Date(
            Date.UTC(
                year,
                month,
                0
            )
        ).getUTCDate();

    }


    private isFriday(
        date: string
    ):
        boolean {

        const [
            year,
            month,
            day,
        ] =
            date
                .split("-")
                .map(
                    Number
                );


        return (
            new Date(
                Date.UTC(
                    year,
                    month - 1,
                    day
                )
            ).getUTCDay()
            ===
            5
        );

    }


    private addDays(
        date: string,
        count: number
    ):
        string {

        const [
            year,
            month,
            day,
        ] =
            date
                .split("-")
                .map(
                    Number
                );


        const value =
            new Date(
                Date.UTC(
                    year,
                    month - 1,
                    day + count
                )
            );


        return this.dateFromParts(
            value.getUTCFullYear(),
            value.getUTCMonth() + 1,
            value.getUTCDate()
        );

    }


    private timeDifferenceHours(
        start:
            string,
        end:
            string
    ):
        number {

        const parse =
            (
                value:
                    string
            ) => {

                const parts =
                    String(
                        value
                        ??
                        ""
                    )
                        .slice(
                            0,
                            5
                        )
                        .split(
                            ":"
                        );


                if (
                    parts.length !==
                    2
                ) {

                    return 0;
                }


                const hours =
                    Number(
                        parts[0]
                    );


                const minutes =
                    Number(
                        parts[1]
                    );


                if (
                    !Number.isFinite(
                        hours
                    )
                    ||
                    !Number.isFinite(
                        minutes
                    )
                ) {

                    return 0;
                }


                return (
                    hours
                    *
                    60
                    +
                    minutes
                );

            };


        const startMinutes =
            parse(
                start
            );


        let endMinutes =
            parse(
                end
            );


        if (
            endMinutes <
            startMinutes
        ) {

            endMinutes +=
                24
                *
                60;

        }


        return Math.max(
            0,
            Math.round(
                (
                    (
                        endMinutes
                        -
                        startMinutes
                    )
                    /
                    60
                )
                *
                10000
            )
            /
            10000
        );

    }


    private specialHoliday(
        date: string
    ):
        any {

        this.ensureSchema();


        return getDb()
            .prepare(`
                SELECT
                    calendar_date,
                    holiday_name,
                    holiday_type,
                    is_paid

                FROM attendance_calendar

                WHERE calendar_date = ?
                  AND is_holiday = 1
            `)
            .get(
                date
            );

    }


    private totalBreakHours(
        attendanceId: number
    ):
        number {

        this.ensureSchema();


        const row =
            getDb()
                .prepare(`
                    SELECT
                        COALESCE(
                            SUM(
                                duration_hours
                            ),
                            0
                        ) AS total

                    FROM attendance_breaks

                    WHERE attendance_id = ?
                `)
                .get(
                    attendanceId
                ) as
                {
                    total?: number;
                }
                |
                undefined;


        return Math.max(
            0,
            Number(
                row
                    ?.total
                ??
                0
            )
        );

    }


    public recalculateAttendance(
        attendanceId: number
    ):
        any {

        this.ensureSchema();


        const attendance =
            getDb()
                .prepare(`
                    SELECT
                        id,
                        employee_id,
                        att_date,
                        check_in,
                        check_out,
                        working_hours,
                        overtime_hours,
                        status

                    FROM attendance

                    WHERE id = ?
                `)
                .get(
                    attendanceId
                ) as
                any;


        if (
            !attendance
        ) {

            throw new Error(
                "Attendance record not found."
            );

        }


        const totalBreak =
            this.totalBreakHours(
                attendance.id
            );


        let actualWork =
            Math.max(
                0,
                Number(
                    attendance.working_hours
                    ??
                    0
                )
            );


        if (
            attendance.check_in
            &&
            attendance.check_out
        ) {

            const spanHours =
                this.timeDifferenceHours(
                    attendance.check_in,
                    attendance.check_out
                );


            actualWork =
                Math.max(
                    0,
                    spanHours
                    -
                    totalBreak
                );


            actualWork =
                Math.round(
                    actualWork
                    *
                    100
                )
                /
                100;

        }


        const specialHoliday =
            Boolean(
                this.specialHoliday(
                    attendance.att_date
                )
            );


        const holiday =
            this.isFriday(
                attendance.att_date
            )
            ||
            specialHoliday;


        const dailyCompatibilityOt =
            holiday
                ? actualWork
                : 0;


        getDb()
            .prepare(`
                UPDATE attendance

                SET
                    working_hours = ?,
                    overtime_hours = ?

                WHERE id = ?
            `)
            .run(
                actualWork,
                dailyCompatibilityOt,
                attendance.id
            );


        return {
            attendance_id:
                Number(
                    attendance.id
                ),

            total_break_hours:
                totalBreak,

            actual_work_hours:
                actualWork,

            holiday_work_hours:
                dailyCompatibilityOt,
        };

    }


    public getDayContext(
        employeeId: number,
        date: string
    ):
        any {

        this.ensureSchema();

        const day =
            this.validateDate(
                date
            );


        const attendance =
            getDb()
                .prepare(`
                    SELECT
                        id,
                        employee_id,
                        att_date,
                        check_in,
                        check_out,
                        working_hours,
                        overtime_hours,
                        late_minutes,
                        status,
                        remarks

                    FROM attendance

                    WHERE employee_id = ?
                      AND att_date = ?
                `)
                .get(
                    employeeId,
                    day
                ) as
                any;


        const breaks =
            getDb()
                .prepare(`
                    SELECT
                        id,
                        attendance_id,
                        employee_id,
                        break_date,
                        category,
                        start_time,
                        end_time,
                        duration_hours,
                        notes,
                        created_at

                    FROM attendance_breaks

                    WHERE employee_id = ?
                      AND break_date = ?

                    ORDER BY
                        id
                `)
                .all(
                    employeeId,
                    day
                );


        const leave =
            getDb()
                .prepare(`
                    SELECT
                        id,
                        employee_id,
                        leave_date,
                        leave_type,
                        reason,
                        notes,
                        application_name,
                        application_path,
                        approval_status,
                        created_at,
                        updated_at

                    FROM attendance_leave_records

                    WHERE employee_id = ?
                      AND leave_date = ?
                `)
                .get(
                    employeeId,
                    day
                );


        const specialHoliday =
            this.specialHoliday(
                day
            );


        const weeklyHoliday =
            this.isFriday(
                day
            );


        const totalBreak =
            attendance
                ? this.totalBreakHours(
                    Number(
                        attendance.id
                    )
                )
                : 0;


        let spanHours =
            0;


        if (
            attendance
            ?.check_in
            &&
            attendance
                ?.check_out
        ) {

            spanHours =
                this.timeDifferenceHours(
                    attendance.check_in,
                    attendance.check_out
                );

        }


        return {
            date:
                day,

            attendance,

            breaks,

            leave,

            weekly_holiday:
                weeklyHoliday,

            special_holiday:
                specialHoliday,

            paid_holiday:
                weeklyHoliday
                ||
                Boolean(
                    specialHoliday
                ),

            holiday_name:
                weeklyHoliday
                    ? "Friday Weekly Holiday"
                    : (
                        specialHoliday
                            ?.holiday_name
                        ??
                        null
                    ),

            duty_window_hours:
                DUTY_WINDOW_HOURS,

            break_allowance_hours:
                BREAK_ALLOWANCE_HOURS,

            standard_work_hours:
                STANDARD_WORK_HOURS,

            span_hours:
                spanHours,

            total_break_hours:
                totalBreak,

            actual_work_hours:
                attendance
                    ? Number(
                        attendance
                            .working_hours
                        ??
                        0
                    )
                    : 0,

            break_over_allowance:
                totalBreak
                >
                BREAK_ALLOWANCE_HOURS,
        };

    }


    /* ========================================================
       SPECTRA ATTENDANCE V2 OPERATIONAL BACKEND V1
    ======================================================== */

    /* ========================================================
       SPECTRA ATTENDANCE V2 LIFECYCLE + CLEAR LEAVE V1
    ======================================================== */

    private assertEmployeeLifecycleDate(
        employeeId: number,
        date: string
    ): void {

        const employee =
            getDb()
                .prepare(`
                    SELECT
                        id,
                        joining_date,
                        resign_date

                    FROM employees

                    WHERE id = ?
                `)
                .get(
                    employeeId
                ) as
                {
                    id: number;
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
                date <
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
                date >
                resignDate
            ) {

                throw new Error(
                    `Attendance cannot be recorded after employee resign date (${resignDate}).`
                );

            }

        }

    }


    public isPaidHoliday(
        date: string
    ):
        boolean {

        this.ensureSchema();


        const day =
            this.validateDate(
                date
            );


        return (
            this.isFriday(
                day
            )
            ||
            Boolean(
                this.specialHoliday(
                    day
                )
            )
        );

    }


    public getCalendarDay(
        date: string
    ):
        any {

        this.ensureSchema();


        const day =
            this.validateDate(
                date
            );


        const friday =
            this.isFriday(
                day
            );


        const special =
            this.specialHoliday(
                day
            );


        return {
            date:
                day,

            weekly_holiday:
                friday,

            special_holiday:
                Boolean(
                    special
                ),

            paid_holiday:
                friday
                ||
                Boolean(
                    special
                ),

            holiday_name:
                friday
                    ? "Friday Weekly Holiday"
                    : (
                        special
                            ?.holiday_name
                        ??
                        null
                    ),

            special_holiday_record:
                special
                ??
                null,
        };

    }


    public recalculateByEmployeeDate(
        employeeId: number,
        date: string
    ):
        any {

        this.ensureSchema();


        const day =
            this.validateDate(
                date
            );


        const attendance =
            getDb()
                .prepare(`
                    SELECT
                        id

                    FROM attendance

                    WHERE employee_id = ?
                      AND att_date = ?
                `)
                .get(
                    employeeId,
                    day
                ) as
                {
                    id: number;
                }
                |
                undefined;


        if (
            !attendance
        ) {

            return null;

        }


        return this.recalculateAttendance(
            Number(
                attendance.id
            )
        );

    }


    public setAbsent(
        employeeId: number,
        date: string,
        checked: boolean
    ):
        any {

        this.ensureSchema();


        const day =
            this.validateDate(
                date
            );


        if (
            checked
        ) {

            this.assertEmployeeLifecycleDate(
                employeeId,
                day
            );


            if (
                this.isPaidHoliday(
                    day
                )
            ) {

                throw new Error(
                    "Paid Holiday cannot be marked Absent."
                );

            }

        }


        const database =
            getDb();


        const apply =
            database.transaction(
                () => {

                    const existing =
                        database
                            .prepare(`
                                SELECT
                                    id,
                                    status

                                FROM attendance

                                WHERE employee_id = ?
                                  AND att_date = ?
                            `)
                            .get(
                                employeeId,
                                day
                            ) as
                            {
                                id: number;
                                status: string;
                            }
                            |
                            undefined;


                    if (
                        checked
                    ) {

                        /*
                         * Absent cannot coexist with Leave,
                         * Breaks or Namaz bonus records.
                         */

                        database
                            .prepare(`
                                DELETE FROM attendance_leave_records

                                WHERE employee_id = ?
                                  AND leave_date = ?
                            `)
                            .run(
                                employeeId,
                                day
                            );


                        database
                            .prepare(`
                                DELETE FROM employee_prayer_logs

                                WHERE employee_id = ?
                                  AND prayer_date = ?
                            `)
                            .run(
                                employeeId,
                                day
                            );


                        database
                            .prepare(`
                                DELETE FROM attendance_breaks

                                WHERE employee_id = ?
                                  AND break_date = ?
                            `)
                            .run(
                                employeeId,
                                day
                            );


                        if (
                            existing
                        ) {

                            database
                                .prepare(`
                                    UPDATE attendance

                                    SET
                                        check_in = NULL,
                                        check_out = NULL,
                                        working_hours = 0,
                                        overtime_hours = 0,
                                        late_minutes = 0,
                                        status = 'Absent',
                                        remarks = 'Absent'

                                    WHERE id = ?
                                `)
                                .run(
                                    existing.id
                                );

                        }
                        else {

                            database
                                .prepare(`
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
                                    VALUES (
                                        ?,
                                        ?,
                                        NULL,
                                        NULL,
                                        0,
                                        0,
                                        0,
                                        'Absent',
                                        'Absent'
                                    )
                                `)
                                .run(
                                    employeeId,
                                    day
                                );

                        }

                    }
                    else {

                        /*
                         * Unchecking Absent returns the date to
                         * unmarked state. A real attendance/leave
                         * can then be entered normally.
                         */

                        if (
                            existing
                            &&
                            existing.status ===
                                "Absent"
                        ) {

                            database
                                .prepare(`
                                    DELETE FROM attendance

                                    WHERE id = ?
                                `)
                                .run(
                                    existing.id
                                );

                        }

                    }

                }
            );


        apply();


        return this.getDayContext(
            employeeId,
            day
        );

    }

    public setHoliday(
        date: string,
        checked: boolean,
        name?:
            string
            |
            null,
        userId:
            number
            |
            null =
                null
    ):
        any {

        this.ensureSchema();

        const day =
            this.validateDate(
                date
            );


        if (
            checked
        ) {

            getDb()
                .prepare(`
                    INSERT INTO attendance_calendar (
                        calendar_date,
                        is_holiday,
                        holiday_name,
                        holiday_type,
                        is_paid,
                        created_by,
                        updated_by
                    )
                    VALUES (
                        ?,
                        1,
                        ?,
                        'Special',
                        1,
                        ?,
                        ?
                    )

                    ON CONFLICT(calendar_date)
                    DO UPDATE SET
                        is_holiday = 1,
                        holiday_name = excluded.holiday_name,
                        holiday_type = 'Special',
                        is_paid = 1,
                        updated_by = excluded.updated_by,
                        updated_at = datetime('now')
                `)
                .run(
                    day,
                    String(
                        name
                        ??
                        ""
                    ).trim()
                    ||
                    "Paid Holiday",
                    userId,
                    userId
                );

        }
        else {

            getDb()
                .prepare(`
                    DELETE FROM attendance_calendar

                    WHERE calendar_date = ?
                `)
                .run(
                    day
                );

        }


        /*
         * Friday / Paid Holiday receives no Namaz Bonus.
         * When a Special Holiday is enabled, existing prayer
         * confirmations for this date are removed.
         */

        if (
            checked
        ) {

            getDb()
                .prepare(`
                    DELETE FROM employee_prayer_logs

                    WHERE prayer_date = ?
                `)
                .run(
                    day
                );

        }

        const attendanceRows =
            getDb()
                .prepare(`
                    SELECT
                        id

                    FROM attendance

                    WHERE att_date = ?
                `)
                .all(
                    day
                ) as
                {
                    id: number;
                }[];


        for (
            const row
            of attendanceRows
        ) {

            this.recalculateAttendance(
                Number(
                    row.id
                )
            );

        }


        return {
            success:
                true,

            date:
                day,

            checked:
                Boolean(
                    checked
                ),
        };

    }


    public addBreak(
        input:
            AttendanceBreakInput
    ):
        any {

        this.ensureSchema();


        const day =
            this.validateDate(
                input.date
            );


        const allowedCategories =
            new Set<AttendanceBreakCategory>([
                "Breakfast",
                "Lunch",
                "Prayer",
                "Washroom",
                "Other",
            ]);


        if (
            !allowedCategories.has(
                input.category
            )
        ) {

            throw new Error(
                "Invalid break category."
            );

        }


        const attendance =
            getDb()
                .prepare(`
                    SELECT
                        id,
                        employee_id,
                        att_date,
                        status

                    FROM attendance

                    WHERE id = ?
                      AND employee_id = ?
                      AND att_date = ?
                `)
                .get(
                    input.attendance_id,
                    input.employee_id,
                    day
                ) as
                any;


        if (
            !attendance
        ) {

            throw new Error(
                "Attendance record not found for this employee and date."
            );

        }


        if (
            !eligibleDutyStatuses.has(
                String(
                    attendance.status
                )
            )
        ) {

            throw new Error(
                "Break can be added only to Present, Late or Half Day attendance."
            );

        }


        let duration =
            Math.max(
                0,
                Number(
                    input.duration_hours
                    ??
                    0
                )
            );


        if (
            input.start_time
            &&
            input.end_time
        ) {

            duration =
                this.timeDifferenceHours(
                    input.start_time,
                    input.end_time
                );

        }


        if (
            duration <=
            0
        ) {

            throw new Error(
                "Break duration must be greater than zero."
            );

        }


        const result =
            getDb()
                .prepare(`
                    INSERT INTO attendance_breaks (
                        attendance_id,
                        employee_id,
                        break_date,
                        category,
                        start_time,
                        end_time,
                        duration_hours,
                        notes,
                        created_by
                    )
                    VALUES (
                        ?,
                        ?,
                        ?,
                        ?,
                        ?,
                        ?,
                        ?,
                        ?,
                        ?
                    )
                `)
                .run(
                    attendance.id,
                    input.employee_id,
                    day,
                    input.category,
                    input.start_time
                    ??
                    null,
                    input.end_time
                    ??
                    null,
                    duration,
                    input.notes
                    ??
                    null,
                    input.created_by
                    ??
                    null
                );


        this.recalculateAttendance(
            Number(
                attendance.id
            )
        );


        return {
            id:
                Number(
                    result.lastInsertRowid
                ),

            context:
                this.getDayContext(
                    input.employee_id,
                    day
                ),
        };

    }


    public deleteBreak(
        id: number
    ):
        any {

        this.ensureSchema();


        const existing =
            getDb()
                .prepare(`
                    SELECT
                        id,
                        attendance_id,
                        employee_id,
                        break_date

                    FROM attendance_breaks

                    WHERE id = ?
                `)
                .get(
                    id
                ) as
                any;


        if (
            !existing
        ) {

            throw new Error(
                "Break record not found."
            );

        }


        getDb()
            .prepare(`
                DELETE FROM attendance_breaks

                WHERE id = ?
            `)
            .run(
                id
            );


        this.recalculateAttendance(
            Number(
                existing.attendance_id
            )
        );


        return {
            success:
                true,

            context:
                this.getDayContext(
                    Number(
                        existing.employee_id
                    ),
                    String(
                        existing.break_date
                    )
                ),
        };

    }


    public setLeave(
        input:
            AttendanceLeaveInput
    ):
        any {

        this.ensureSchema();


        const day =
            this.validateDate(
                input.date
            );


        this.assertEmployeeLifecycleDate(
            input.employee_id,
            day
        );


        if (
            this.isPaidHoliday(
                day
            )
        ) {

            throw new Error(
                "Leave cannot be applied on a Paid Holiday."
            );

        }


        if (
            ![
                "Paid",
                "Unpaid",
            ].includes(
                input.leave_type
            )
        ) {

            throw new Error(
                "Invalid leave type."
            );

        }


        const existingAttendance =
            getDb()
                .prepare(`
                    SELECT
                        id,
                        check_in,
                        check_out,
                        working_hours

                    FROM attendance

                    WHERE employee_id = ?
                      AND att_date = ?
                `)
                .get(
                    input.employee_id,
                    day
                ) as
                any;


        if (
            existingAttendance
            &&
            (
                existingAttendance.check_in
                ||
                existingAttendance.check_out
                ||
                Number(
                    existingAttendance
                        .working_hours
                    ??
                    0
                )
                >
                0
            )
        ) {

            throw new Error(
                "Leave cannot be applied while working time exists for this date."
            );

        }


        getDb()
            .prepare(`
                INSERT INTO attendance_leave_records (
                    employee_id,
                    leave_date,
                    leave_type,
                    reason,
                    notes,
                    application_name,
                    application_path,
                    approval_status,
                    created_by,
                    updated_by
                )
                VALUES (
                    ?,
                    ?,
                    ?,
                    ?,
                    ?,
                    ?,
                    ?,
                    'Approved',
                    ?,
                    ?
                )

                ON CONFLICT(
                    employee_id,
                    leave_date
                )
                DO UPDATE SET
                    leave_type = excluded.leave_type,
                    reason = excluded.reason,
                    notes = excluded.notes,
                    application_name = excluded.application_name,
                    application_path = excluded.application_path,
                    approval_status = 'Approved',
                    updated_by = excluded.updated_by,
                    updated_at = datetime('now')
            `)
            .run(
                input.employee_id,
                day,
                input.leave_type,
                input.reason
                ??
                null,
                input.notes
                ??
                null,
                input.application_name
                ??
                null,
                input.application_path
                ??
                null,
                input.created_by
                ??
                null,
                input.created_by
                ??
                null
            );


        if (
            existingAttendance
        ) {

            getDb()
                .prepare(`
                    UPDATE attendance

                    SET
                        status = 'Leave',
                        check_in = NULL,
                        check_out = NULL,
                        working_hours = 0,
                        overtime_hours = 0

                    WHERE id = ?
                `)
                .run(
                    existingAttendance.id
                );

        }
        else {

            getDb()
                .prepare(`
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
                    VALUES (
                        ?,
                        ?,
                        NULL,
                        NULL,
                        0,
                        0,
                        0,
                        'Leave',
                        ?
                    )
                `)
                .run(
                    input.employee_id,
                    day,
                    input.reason
                    ??
                    (
                        input.leave_type
                        +
                        " Leave"
                    )
                );

        }


        /*
         * Paid / Unpaid Leave is not an active duty day.
         * Break and Namaz records must not remain.
         */

        getDb()
            .prepare(`
                DELETE FROM employee_prayer_logs

                WHERE employee_id = ?
                  AND prayer_date = ?
            `)
            .run(
                input.employee_id,
                day
            );


        getDb()
            .prepare(`
                DELETE FROM attendance_breaks

                WHERE employee_id = ?
                  AND break_date = ?
            `)
            .run(
                input.employee_id,
                day
            );

        return this.getDayContext(
            input.employee_id,
            day
        );

    }


    public clearLeave(
        employeeId: number,
        date: string
    ):
        any {

        this.ensureSchema();


        const day =
            this.validateDate(
                date
            );


        const database =
            getDb();


        const clear =
            database.transaction(
                () => {

                    database
                        .prepare(`
                            DELETE FROM attendance_leave_records

                            WHERE employee_id = ?
                              AND leave_date = ?
                        `)
                        .run(
                            employeeId,
                            day
                        );


                    /*
                     * setLeave() creates or converts a zero-work
                     * attendance row to status Leave.
                     *
                     * Clearing leave must return that synthetic
                     * Leave attendance to the unmarked state.
                     *
                     * Never delete a row that contains work time.
                     */

                    database
                        .prepare(`
                            DELETE FROM attendance

                            WHERE employee_id = ?
                              AND att_date = ?
                              AND status = 'Leave'
                              AND check_in IS NULL
                              AND check_out IS NULL
                              AND COALESCE(working_hours, 0) = 0
                              AND COALESCE(overtime_hours, 0) = 0
                        `)
                        .run(
                            employeeId,
                            day
                        );

                }
            );


        clear();


        return {
            success:
                true,

            employee_id:
                employeeId,

            date:
                day,
        };

    }


    public monthSummary(
        employeeId: number,
        year: number,
        month: number,
        throughDate?:
            string
            |
            null
    ):
        any {

        this.ensureSchema();


        const safeYear =
            Number(
                year
            );


        const safeMonth =
            Number(
                month
            );


        if (
            !Number.isInteger(
                safeYear
            )
            ||
            safeYear <
            2000
            ||
            safeYear >
            2100
        ) {

            throw new Error(
                "Invalid payroll year."
            );

        }


        if (
            !Number.isInteger(
                safeMonth
            )
            ||
            safeMonth <
            1
            ||
            safeMonth >
            12
        ) {

            throw new Error(
                "Invalid payroll month."
            );

        }


        const employee =
            getDb()
                .prepare(`
                    SELECT
                        id,
                        employee_code,
                        full_name,
                        bonus,
                        joining_date,
                        resign_date,
                        is_active

                    FROM employees

                    WHERE id = ?
                `)
                .get(
                    employeeId
                ) as
                any;


        if (
            !employee
        ) {

            throw new Error(
                "Employee record not found."
            );

        }


        const monthStart =
            this.dateFromParts(
                safeYear,
                safeMonth,
                1
            );


        const monthEnd =
            this.dateFromParts(
                safeYear,
                safeMonth,
                this.monthLastDay(
                    safeYear,
                    safeMonth
                )
            );


        let periodStart =
            monthStart;


        let periodEnd =
            monthEnd;


        if (
            employee.joining_date
            &&
            String(
                employee.joining_date
            )
            >
            periodStart
        ) {

            periodStart =
                String(
                    employee.joining_date
                );

        }


        if (
            employee.resign_date
            &&
            String(
                employee.resign_date
            )
            <
            periodEnd
        ) {

            periodEnd =
                String(
                    employee.resign_date
                );

        }


        if (
            throughDate
        ) {

            const requestedEnd =
                this.validateDate(
                    throughDate
                );


            if (
                requestedEnd <
                periodEnd
            ) {

                periodEnd =
                    requestedEnd;

            }

        }


        if (
            periodEnd <
            periodStart
        ) {

            return {
                employee_id:
                    employeeId,

                year:
                    safeYear,

                month:
                    safeMonth,

                period: {
                    from:
                        periodStart,

                    to:
                        periodEnd,
                },

                standard_work_hours_per_day:
                    STANDARD_WORK_HOURS,

                duty_window_hours:
                    DUTY_WINDOW_HOURS,

                break_allowance_hours:
                    BREAK_ALLOWANCE_HOURS,

                required_work_days:
                    0,

                required_basic_hours:
                    0,

                actual_normal_hours:
                    0,

                raw_basic_hours_shortage:
                    0,

                ot_hours_used_for_shortage:
                    0,

                basic_hours_shortage:
                    0,

                normal_excess_hours:
                    0,

                holiday_ot_hours:
                    0,

                final_ot_hours:
                    0,

                total_actual_hours:
                    0,

                paid_leave_days:
                    0,

                unpaid_leave_days:
                    0,

                absent_days:
                    0,

                friday_holidays:
                    0,

                special_holidays:
                    0,

                breakfast_eligible_days:
                    0,

                namaz_prayer_count:
                    0,

                namaz_bonus_total:
                    0,

                total_break_hours:
                    0,
            };

        }


        const specialHolidayRows =
            getDb()
                .prepare(`
                    SELECT
                        calendar_date,
                        holiday_name

                    FROM attendance_calendar

                    WHERE is_holiday = 1
                      AND calendar_date BETWEEN ? AND ?
                `)
                .all(
                    periodStart,
                    periodEnd
                ) as
                any[];


        const specialHolidaySet =
            new Set(
                specialHolidayRows.map(
                    (
                        row
                    ) =>
                        String(
                            row.calendar_date
                        )
                )
            );


        const leaveRows =
            getDb()
                .prepare(`
                    SELECT
                        leave_date,
                        leave_type,
                        approval_status

                    FROM attendance_leave_records

                    WHERE employee_id = ?
                      AND leave_date BETWEEN ? AND ?
                      AND approval_status = 'Approved'
                `)
                .all(
                    employeeId,
                    periodStart,
                    periodEnd
                ) as
                any[];


        const paidLeaveSet =
            new Set(
                leaveRows
                    .filter(
                        (
                            row
                        ) =>
                            row.leave_type ===
                            "Paid"
                    )
                    .map(
                        (
                            row
                        ) =>
                            String(
                                row.leave_date
                            )
                    )
            );


        const unpaidLeaveSet =
            new Set(
                leaveRows
                    .filter(
                        (
                            row
                        ) =>
                            row.leave_type ===
                            "Unpaid"
                    )
                    .map(
                        (
                            row
                        ) =>
                            String(
                                row.leave_date
                            )
                    )
            );


        let requiredWorkDays =
            0;


        let fridayHolidays =
            0;


        let specialHolidays =
            0;


        const requiredDateSet =
            new Set<string>();


        const holidayDateSet =
            new Set<string>();


        let cursor =
            periodStart;


        while (
            cursor <=
            periodEnd
        ) {

            const friday =
                this.isFriday(
                    cursor
                );


            const special =
                specialHolidaySet.has(
                    cursor
                );


            const paidLeave =
                paidLeaveSet.has(
                    cursor
                );

            const unpaidLeave =
                unpaidLeaveSet.has(
                    cursor
                );


            if (
                friday
            ) {

                fridayHolidays +=
                    1;

            }


            if (
                special
            ) {

                specialHolidays +=
                    1;

            }


            if (
                friday
                ||
                special
            ) {

                holidayDateSet.add(
                    cursor
                );

            }


            if (
                !friday
                &&
                !special
                &&
                !paidLeave
                &&
                !unpaidLeave
            ) {

                requiredWorkDays +=
                    1;

                requiredDateSet.add(
                    cursor
                );

            }


            cursor =
                this.addDays(
                    cursor,
                    1
                );

        }


        const attendanceRows =
            getDb()
                .prepare(`
                    SELECT
                        id,
                        att_date,
                        status,
                        working_hours

                    FROM attendance

                    WHERE employee_id = ?
                      AND att_date BETWEEN ? AND ?
                `)
                .all(
                    employeeId,
                    periodStart,
                    periodEnd
                ) as
                any[];


        let actualNormalHours =
            0;


        let holidayOtHours =
            0;


        let absentDays =
            0;


        let breakfastEligibleDays =
            0;


        const attendanceByDate =
            new Map<
                string,
                any
            >();


        for (
            const row
            of attendanceRows
        ) {

            const date =
                String(
                    row.att_date
                );


            attendanceByDate.set(
                date,
                row
            );


            const hours =
                Math.max(
                    0,
                    Number(
                        row.working_hours
                        ??
                        0
                    )
                );


            if (
                holidayDateSet.has(
                    date
                )
            ) {

                holidayOtHours +=
                    hours;

            }
            else if (
                requiredDateSet.has(
                    date
                )
            ) {

                actualNormalHours +=
                    hours;

            }


            if (
                row.status ===
                "Absent"
            ) {

                absentDays +=
                    1;

            }


            if (
                requiredDateSet.has(
                    date
                )
                &&
                eligibleDutyStatuses.has(
                    String(
                        row.status
                    )
                )
                &&
                hours >
                0
            ) {

                breakfastEligibleDays +=
                    1;

            }

        }


        const requiredBasicHours =
            requiredWorkDays
            *
            STANDARD_WORK_HOURS;


        const normalExcessHours =
            Math.max(
                0,
                actualNormalHours
                -
                requiredBasicHours
            );


        /*
         * Monthly work-hour bank:
         * 1. Required work = 10 real hours per duty day.
         * 2. The 13-hour duty window includes 3 paid break hours.
         * 3. Available monthly OT first fills any basic-hour shortage.
         * 4. Only the remaining OT is payable.
         * 5. Remaining shortage is audit-only and never deducts salary.
         */
        const rawBasicHoursShortage =
            Math.max(
                0,
                requiredBasicHours
                -
                actualNormalHours
            );


        const availableOtHours =
            normalExcessHours
            +
            holidayOtHours;


        const otHoursUsedForShortage =
            Math.min(
                rawBasicHoursShortage,
                availableOtHours
            );


        const remainingBasicHoursShortage =
            Math.max(
                0,
                rawBasicHoursShortage
                -
                availableOtHours
            );


        const finalOtHours =
            Math.max(
                0,
                availableOtHours
                -
                rawBasicHoursShortage
            );


        const breakRow =
            getDb()
                .prepare(`
                    SELECT
                        COALESCE(
                            SUM(
                                duration_hours
                            ),
                            0
                        ) AS total

                    FROM attendance_breaks

                    WHERE employee_id = ?
                      AND break_date BETWEEN ? AND ?
                `)
                .get(
                    employeeId,
                    periodStart,
                    periodEnd
                ) as
                {
                    total?: number;
                }
                |
                undefined;


        const prayerRows =
            getDb()
                .prepare(`
                    SELECT
                        prayer_date,
                        prayer_name,
                        bonus_amount

                    FROM employee_prayer_logs

                    WHERE employee_id = ?
                      AND prayer_date BETWEEN ? AND ?
                `)
                .all(
                    employeeId,
                    periodStart,
                    periodEnd
                ) as
                any[];


        let namazPrayerCount =
            0;


        let namazBonusTotal =
            0;


        for (
            const prayer
            of prayerRows
        ) {

            const date =
                String(
                    prayer.prayer_date
                );


            if (
                !requiredDateSet.has(
                    date
                )
            ) {

                continue;

            }


            const attendance =
                attendanceByDate.get(
                    date
                );


            if (
                !attendance
                ||
                !eligibleDutyStatuses.has(
                    String(
                        attendance.status
                    )
                )
            ) {

                continue;

            }


            const prayerName =
                String(
                    prayer.prayer_name
                    ??
                    ""
                );


            if (
                !payrollPrayerNames.has(
                    prayerName
                )
            ) {

                continue;

            }


            const appliedPrayerRate =
                Math.max(
                    MIN_NAMAZ_BONUS_PER_WAQT,
                    Number(
                        employee.bonus
                        ??
                        0
                    ),
                    Number(
                        prayer.bonus_amount
                        ??
                        0
                    )
                );


            namazPrayerCount +=
                1;


            namazBonusTotal +=
                appliedPrayerRate;

        }


        const round =
            (
                value:
                    number
            ) =>
                Math.round(
                    value
                    *
                    100
                )
                /
                100;


        return {
            employee_id:
                employeeId,

            employee_code:
                employee.employee_code,

            employee_name:
                employee.full_name,

            year:
                safeYear,

            month:
                safeMonth,

            period: {
                from:
                    periodStart,

                to:
                    periodEnd,
            },

            standard_work_hours_per_day:
                STANDARD_WORK_HOURS,

            duty_window_hours:
                DUTY_WINDOW_HOURS,

            break_allowance_hours:
                BREAK_ALLOWANCE_HOURS,

            required_work_days:
                requiredWorkDays,

            required_basic_hours:
                round(
                    requiredBasicHours
                ),

            actual_normal_hours:
                round(
                    actualNormalHours
                ),

            raw_basic_hours_shortage:
                round(
                    rawBasicHoursShortage
                ),

            ot_hours_used_for_shortage:
                round(
                    otHoursUsedForShortage
                ),

            basic_hours_shortage:
                round(
                    remainingBasicHoursShortage
                ),

            normal_excess_hours:
                round(
                    normalExcessHours
                ),

            holiday_ot_hours:
                round(
                    holidayOtHours
                ),

            final_ot_hours:
                round(
                    finalOtHours
                ),

            total_actual_hours:
                round(
                    actualNormalHours
                    +
                    holidayOtHours
                ),

            paid_leave_days:
                paidLeaveSet.size,

            unpaid_leave_days:
                unpaidLeaveSet.size,

            absent_days:
                absentDays,

            friday_holidays:
                fridayHolidays,

            special_holidays:
                specialHolidays,

            breakfast_eligible_days:
                breakfastEligibleDays,

            namaz_prayer_count:
                namazPrayerCount,

            namaz_bonus_total:
                round(
                    namazBonusTotal
                ),

            total_break_hours:
                round(
                    Number(
                        breakRow
                            ?.total
                        ??
                        0
                    )
                ),
        };

    }

    /* ========================================================
       DAILY ATTENDANCE MANUAL UPDATE V1
    ======================================================== */

    public updateDailyAttendance(
        employeeId:number,
        date:string,
        status:string,
        workingHours:number,
        overtimeHours:number,
        remarks:string | null,
        userId:number | null
    ) {

        this.validateDate(
            date
        );


        this.assertEmployeeLifecycleDate(
            employeeId,
            date
        );


        const db =
            getDb();


        const existing =
            db.prepare(
                `
                SELECT id
                FROM attendance
                WHERE employee_id = ?
                  AND att_date = ?
                LIMIT 1
                `
            )
            .get(
                employeeId,
                date
            ) as {
                id?: number;
            } | undefined;


        const cleanHours =
            Math.max(
                0,
                Number(
                    workingHours || 0
                )
            );


        const cleanOT =
            Math.max(
                0,
                Number(
                    overtimeHours || 0
                )
            );


        if(existing?.id){

            db.prepare(
                `
                UPDATE attendance
                SET
                    status = ?,
                    working_hours = ?,
                    overtime_hours = ?,
                    remarks = ?
                WHERE id = ?
                `
            )
            .run(
                status,
                cleanHours,
                cleanOT,
                remarks,
                existing.id
            );

        }
        else {

            db.prepare(
                `
                INSERT INTO attendance
                (
                    employee_id,
                    att_date,
                    working_hours,
                    overtime_hours,
                    status,
                    remarks
                )
                VALUES
                (?, ?, ?, ?, ?, ?)
                `
            )
            .run(
                employeeId,
                date,
                cleanHours,
                cleanOT,
                status,
                remarks
            );

        }


        return {
            success:true,
            employee_id:
                employeeId,
            date,
            status,
        };

    }

}
