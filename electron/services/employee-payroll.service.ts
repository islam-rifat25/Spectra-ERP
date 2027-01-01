import { getDb } from "../db/database";
import { AttendanceV2Service } from "./AttendanceV2Service";


/* ============================================================
   SPECTRA EMPLOYEE PAYROLL FOUNDATION V1
============================================================ */


/* SPECTRA PAYROLL V2 ATTENDANCE + AUTO DEDUCTIONS V1 */

interface EmployeePayrollProfile {

    id: number;

    employee_code: string;

    full_name: string;

    basic_salary: number;

    overtime_rate: number;

    allowance: number;

    bonus: number;

}


interface PayrollPeriodInput {

    employee_id: number;

    year: number;

    month: number;

}


interface FinalizePayrollInput
extends PayrollPeriodInput {

    deduction?: number;

    note?: string | null;

    created_by?: number | null;

}


interface YearlyBonusInput {

    employee_id: number;

    year: number;

}


interface YearlyBonusInstallmentInput
extends YearlyBonusInput {

    amount: number;

    payment_date?: string;

    note?: string | null;

    created_by?: number | null;

}


export class EmployeePayrollService {


    /* ========================================================
       SCHEMA
    ======================================================== */

    public static ensureSchema():
        void {

        const db =
            getDb();


        db.exec(
            `
            CREATE TABLE IF NOT EXISTS
                employee_payroll_snapshots
            (
                id INTEGER PRIMARY KEY AUTOINCREMENT,

                employee_id INTEGER NOT NULL
                    REFERENCES employees(id),

                payroll_year INTEGER NOT NULL
                    CHECK(
                        payroll_year BETWEEN 2025 AND 2100
                    ),

                payroll_month INTEGER NOT NULL
                    CHECK(
                        payroll_month BETWEEN 1 AND 12
                    ),

                period_from TEXT NOT NULL,

                period_to TEXT NOT NULL,

                basic_salary REAL NOT NULL
                    CHECK(basic_salary >= 0),

                overtime_rate REAL NOT NULL
                    CHECK(overtime_rate >= 0),

                overtime_hours REAL NOT NULL
                    DEFAULT 0
                    CHECK(overtime_hours >= 0),

                overtime_amount REAL NOT NULL
                    DEFAULT 0
                    CHECK(overtime_amount >= 0),

                breakfast_allowance_rate REAL NOT NULL
                    DEFAULT 0
                    CHECK(breakfast_allowance_rate >= 0),

                duty_days INTEGER NOT NULL
                    DEFAULT 0
                    CHECK(duty_days >= 0),

                breakfast_allowance_amount REAL NOT NULL
                    DEFAULT 0
                    CHECK(breakfast_allowance_amount >= 0),

                namaz_bonus_rate REAL NOT NULL
                    DEFAULT 0
                    CHECK(namaz_bonus_rate >= 0),

                namaz_prayer_count INTEGER NOT NULL
                    DEFAULT 0
                    CHECK(namaz_prayer_count >= 0),

                namaz_bonus_amount REAL NOT NULL
                    DEFAULT 0
                    CHECK(namaz_bonus_amount >= 0),

                gross_salary REAL NOT NULL
                    DEFAULT 0
                    CHECK(gross_salary >= 0),

                deduction REAL NOT NULL
                    DEFAULT 0
                    CHECK(deduction >= 0),

                net_salary REAL NOT NULL
                    DEFAULT 0
                    CHECK(net_salary >= 0),

                note TEXT,

                status TEXT NOT NULL
                    DEFAULT 'Finalized'
                    CHECK(
                        status IN (
                            'Finalized'
                        )
                    ),

                created_by INTEGER,

                created_at TEXT NOT NULL
                    DEFAULT (datetime('now')),

                UNIQUE(
                    employee_id,
                    payroll_year,
                    payroll_month
                )
            );


            CREATE INDEX IF NOT EXISTS
                idx_employee_payroll_employee_period
            ON employee_payroll_snapshots(
                employee_id,
                payroll_year,
                payroll_month
            );


            CREATE TABLE IF NOT EXISTS
                employee_yearly_bonus_entitlements
            (
                id INTEGER PRIMARY KEY AUTOINCREMENT,

                employee_id INTEGER NOT NULL
                    REFERENCES employees(id),

                bonus_year INTEGER NOT NULL
                    CHECK(
                        bonus_year BETWEEN 2025 AND 2100
                    ),

                basic_salary_snapshot REAL NOT NULL
                    CHECK(
                        basic_salary_snapshot >= 0
                    ),

                entitlement_amount REAL NOT NULL
                    CHECK(
                        entitlement_amount >= 0
                    ),

                locked_at TEXT NOT NULL
                    DEFAULT (datetime('now')),

                created_by INTEGER,

                created_at TEXT NOT NULL
                    DEFAULT (datetime('now')),

                UNIQUE(
                    employee_id,
                    bonus_year
                )
            );


            CREATE INDEX IF NOT EXISTS
                idx_employee_yearly_bonus_employee_year
            ON employee_yearly_bonus_entitlements(
                employee_id,
                bonus_year
            );


            CREATE TABLE IF NOT EXISTS
                employee_yearly_bonus_installments
            (
                id INTEGER PRIMARY KEY AUTOINCREMENT,

                entitlement_id INTEGER NOT NULL
                    REFERENCES employee_yearly_bonus_entitlements(id)
                    ON DELETE CASCADE,

                employee_id INTEGER NOT NULL
                    REFERENCES employees(id),

                bonus_year INTEGER NOT NULL
                    CHECK(
                        bonus_year BETWEEN 2025 AND 2100
                    ),

                amount REAL NOT NULL
                    CHECK(
                        amount > 0
                    ),

                payment_date TEXT NOT NULL,

                note TEXT,

                created_by INTEGER,

                created_at TEXT NOT NULL
                    DEFAULT (datetime('now'))
            );


            CREATE INDEX IF NOT EXISTS
                idx_employee_yearly_bonus_installment
            ON employee_yearly_bonus_installments(
                employee_id,
                bonus_year,
                payment_date
            );
            `
        );

        /*
         * Payroll V2 audit columns.
         *
         * Existing finalized payroll remains intact.
         * Legacy deduction values are preserved as
         * Manual Deduction on first migration.
         */
        const snapshotColumnRows =
            db.prepare(
                `
                PRAGMA table_info(
                    employee_payroll_snapshots
                )
                `
            )
                .all() as
                Array<{
                    name: string;
                }>;


        const snapshotColumns =
            new Set(
                snapshotColumnRows.map(
                    (
                        row
                    ) =>
                        String(
                            row.name
                        )
                )
            );


        const hadManualDeduction =
            snapshotColumns.has(
                "manual_deduction"
            );


        const snapshotMigrations =
            [
                {
                    name:
                        "normal_overtime_hours",

                    sql:
                        `
                        ALTER TABLE employee_payroll_snapshots
                        ADD COLUMN normal_overtime_hours
                            REAL NOT NULL
                            DEFAULT 0
                            CHECK(normal_overtime_hours >= 0)
                        `,
                },
                {
                    name:
                        "holiday_overtime_hours",

                    sql:
                        `
                        ALTER TABLE employee_payroll_snapshots
                        ADD COLUMN holiday_overtime_hours
                            REAL NOT NULL
                            DEFAULT 0
                            CHECK(holiday_overtime_hours >= 0)
                        `,
                },
                {
                    name:
                        "paid_leave_days",

                    sql:
                        `
                        ALTER TABLE employee_payroll_snapshots
                        ADD COLUMN paid_leave_days
                            INTEGER NOT NULL
                            DEFAULT 0
                            CHECK(paid_leave_days >= 0)
                        `,
                },
                {
                    name:
                        "unpaid_leave_days",

                    sql:
                        `
                        ALTER TABLE employee_payroll_snapshots
                        ADD COLUMN unpaid_leave_days
                            INTEGER NOT NULL
                            DEFAULT 0
                            CHECK(unpaid_leave_days >= 0)
                        `,
                },
                {
                    name:
                        "absent_days",

                    sql:
                        `
                        ALTER TABLE employee_payroll_snapshots
                        ADD COLUMN absent_days
                            INTEGER NOT NULL
                            DEFAULT 0
                            CHECK(absent_days >= 0)
                        `,
                },
                {
                    name:
                        "daily_basic_rate",

                    sql:
                        `
                        ALTER TABLE employee_payroll_snapshots
                        ADD COLUMN daily_basic_rate
                            REAL NOT NULL
                            DEFAULT 0
                            CHECK(daily_basic_rate >= 0)
                        `,
                },
                {
                    name:
                        "unpaid_leave_deduction",

                    sql:
                        `
                        ALTER TABLE employee_payroll_snapshots
                        ADD COLUMN unpaid_leave_deduction
                            REAL NOT NULL
                            DEFAULT 0
                            CHECK(unpaid_leave_deduction >= 0)
                        `,
                },
                {
                    name:
                        "absent_deduction",

                    sql:
                        `
                        ALTER TABLE employee_payroll_snapshots
                        ADD COLUMN absent_deduction
                            REAL NOT NULL
                            DEFAULT 0
                            CHECK(absent_deduction >= 0)
                        `,
                },
                {
                    name:
                        "automatic_deduction",

                    sql:
                        `
                        ALTER TABLE employee_payroll_snapshots
                        ADD COLUMN automatic_deduction
                            REAL NOT NULL
                            DEFAULT 0
                            CHECK(automatic_deduction >= 0)
                        `,
                },
                {
                    name:
                        "manual_deduction",

                    sql:
                        `
                        ALTER TABLE employee_payroll_snapshots
                        ADD COLUMN manual_deduction
                            REAL NOT NULL
                            DEFAULT 0
                            CHECK(manual_deduction >= 0)
                        `,
                },

                /* SPECTRA_PAYROLL_WORK_HOUR_AUDIT_COLUMNS_V1 */
                {
                    name: "required_basic_hours",
                    sql: `
                        ALTER TABLE employee_payroll_snapshots
                        ADD COLUMN required_basic_hours
                            REAL NOT NULL DEFAULT 0
                            CHECK(required_basic_hours >= 0)
                    `,
                },
                {
                    name: "actual_normal_hours",
                    sql: `
                        ALTER TABLE employee_payroll_snapshots
                        ADD COLUMN actual_normal_hours
                            REAL NOT NULL DEFAULT 0
                            CHECK(actual_normal_hours >= 0)
                    `,
                },
                {
                    name: "raw_basic_hours_shortage",
                    sql: `
                        ALTER TABLE employee_payroll_snapshots
                        ADD COLUMN raw_basic_hours_shortage
                            REAL NOT NULL DEFAULT 0
                            CHECK(raw_basic_hours_shortage >= 0)
                    `,
                },
                {
                    name: "ot_hours_used_for_shortage",
                    sql: `
                        ALTER TABLE employee_payroll_snapshots
                        ADD COLUMN ot_hours_used_for_shortage
                            REAL NOT NULL DEFAULT 0
                            CHECK(ot_hours_used_for_shortage >= 0)
                    `,
                },
                {
                    name: "basic_hours_shortage",
                    sql: `
                        ALTER TABLE employee_payroll_snapshots
                        ADD COLUMN basic_hours_shortage
                            REAL NOT NULL DEFAULT 0
                            CHECK(basic_hours_shortage >= 0)
                    `,
                },
            ];


        for (
            const migration
            of snapshotMigrations
        ) {

            if (
                !snapshotColumns.has(
                    migration.name
                )
            ) {

                db.exec(
                    migration.sql
                );

            }

        }


        if (
            !hadManualDeduction
        ) {

            db.prepare(
                `
                UPDATE employee_payroll_snapshots

                SET manual_deduction =
                    COALESCE(
                        deduction,
                        0
                    )
                `
            )
                .run();

        }

    }


    /* ========================================================
       HELPERS
    ======================================================== */

    private static money(
        value: unknown
    ): number {

        const number =
            Number(
                value
                ??
                0
            );


        if (
            !Number.isFinite(
                number
            )
        ) {

            return 0;
        }


        return (
            Math.round(
                number
                *
                100
            )
            /
            100
        );
    }


    private static integer(
        value: unknown
    ): number {

        return Math.trunc(
            Number(
                value
                ??
                0
            )
        );
    }


    private static pad(
        value: number
    ): string {

        return String(
            value
        ).padStart(
            2,
            "0"
        );
    }


    private static today():
        string {

        const now =
            new Date();


        return (
            `${now.getFullYear()}`
            +
            `-${this.pad(
                now.getMonth()
                +
                1
            )}`
            +
            `-${this.pad(
                now.getDate()
            )}`
        );
    }


    private static validateYear(
        year: number
    ): void {

        if (
            !Number.isInteger(
                year
            )
            ||
            year <
                2025
            ||
            year >
                2100
        ) {

            throw new Error(
                "Invalid payroll year."
            );
        }

    }


    private static validatePeriod(
        year: number,
        month: number
    ): void {

        this.validateYear(
            year
        );


        if (
            !Number.isInteger(
                month
            )
            ||
            month <
                1
            ||
            month >
                12
        ) {

            throw new Error(
                "Invalid payroll month."
            );
        }

    }


    private static period(
        year: number,
        month: number
    ) {

        this.validatePeriod(
            year,
            month
        );


        const lastDay =
            new Date(
                year,
                month,
                0
            ).getDate();


        return {

            from:
                `${year}-${this.pad(month)}-01`,

            to:
                `${year}-${this.pad(month)}-${this.pad(
                    lastDay
                )}`,
        };

    }


    private static employee(
        employeeId: number
    ): EmployeePayrollProfile {

        const id =
            this.integer(
                employeeId
            );


        if (
            id <=
            0
        ) {

            throw new Error(
                "Invalid employee."
            );
        }


        const employee =
            getDb()
                .prepare(
                    `
                    SELECT
                        id,
                        employee_code,
                        full_name,
                        basic_salary,
                        overtime_rate,
                        allowance,
                        bonus

                    FROM employees

                    WHERE id = ?

                    LIMIT 1
                    `
                )
                .get(
                    id
                ) as
                EmployeePayrollProfile
                |
                undefined;


        if (
            !employee
        ) {

            throw new Error(
                "Employee not found."
            );
        }


        return employee;

    }


    /* ========================================================
       MONTHLY PAYROLL PREVIEW
    ======================================================== */

    public static monthlyPreview(
        input:
            PayrollPeriodInput
    ) {

        this.ensureSchema();


        const employee =
            this.employee(
                input.employee_id
            );


        const year =
            this.integer(
                input.year
            );


        const month =
            this.integer(
                input.month
            );


        const period =
            this.period(
                year,
                month
            );


        const db =
            getDb();


        /*
         * Attendance V2 is Payroll's attendance
         * source of truth.
         */
        const attendanceSummary =
            new AttendanceV2Service()
                .monthSummary(
                    employee.id,
                    year,
                    month,
                    period.to
                );


        const prayerCountRow =
            db.prepare(
                `
                SELECT
                    COUNT(*) AS prayer_count

                FROM employee_prayer_logs

                WHERE employee_id = ?

                  AND prayer_date
                      BETWEEN ?
                      AND ?
                `
            )
                .get(
                    employee.id,
                    period.from,
                    period.to
                ) as
                {
                    prayer_count?: number;
                }
                |
                undefined;


        const basicSalary =
            this.money(
                employee.basic_salary
            );


        /* SPECTRA_FIXED_30_DAY_PAYROLL_POLICY_START */
        const salaryDivisorDays =
            30;

        const dutyHoursPerDay =
            13;

        const overtimeMultiplier =
            1.5;


        const rawDailyBasicRate =
            basicSalary
            /
            salaryDivisorDays;


        const rawRegularHourlyRate =
            rawDailyBasicRate
            /
            dutyHoursPerDay;


        const rawOvertimeRate =
            rawRegularHourlyRate
            *
            overtimeMultiplier;


        const overtimeRate =
            this.money(
                rawOvertimeRate
            );
        /* SPECTRA_FIXED_30_DAY_PAYROLL_POLICY_END */


        /*
         * Payroll OT =
         * Normal Monthly OT
         * +
         * Friday / Special Holiday OT.
         */
        const overtimeHours =
            this.money(
                attendanceSummary
                    ?.final_ot_hours
                ??
                0
            );


        const normalOvertimeHours =
            this.money(
                attendanceSummary
                    ?.normal_excess_hours
                ??
                0
            );


        const holidayOvertimeHours =
            this.money(
                attendanceSummary
                    ?.holiday_ot_hours
                ??
                0
            );


        const overtimeAmount =
            this.money(
                overtimeHours
                *
                rawOvertimeRate
            );


        const breakfastRate =
            this.money(
                Math.max(
                    0,
                    Number(
                        employee.allowance
                        ??
                        20
                    )
                )
            );


        const dutyDays =
            Math.max(
                0,
                this.integer(
                    attendanceSummary
                        ?.breakfast_eligible_days
                    ??
                    0
                )
            );


        const breakfastAmount =
            this.money(
                dutyDays
                *
                breakfastRate
            );


        const namazBonusRate =
            this.money(
                Math.max(
                    10,
                    Number(
                        employee.bonus
                        ??
                        0
                    )
                )
            );


        const prayerCount =
            Math.max(
                0,
                this.integer(
                    attendanceSummary
                        ?.namaz_prayer_count
                    ??
                    prayerCountRow
                        ?.prayer_count
                    ??
                    0
                )
            );


        const namazBonusAmount =
            this.money(
                attendanceSummary
                    ?.namaz_bonus_total
                ??
                0
            );


        /* SPECTRA_PAYROLL_WORK_HOUR_AUDIT_VALUES_V1 */
        const requiredBasicHours =
            this.money(
                attendanceSummary
                    ?.required_basic_hours
                ??
                0
            );


        const actualNormalHours =
            this.money(
                attendanceSummary
                    ?.actual_normal_hours
                ??
                0
            );


        const rawBasicHoursShortage =
            this.money(
                attendanceSummary
                    ?.raw_basic_hours_shortage
                ??
                0
            );


        const otHoursUsedForShortage =
            this.money(
                attendanceSummary
                    ?.ot_hours_used_for_shortage
                ??
                0
            );


        const basicHoursShortage =
            this.money(
                attendanceSummary
                    ?.basic_hours_shortage
                ??
                0
            );

        const paidLeaveDays =
            Math.max(
                0,
                this.integer(
                    attendanceSummary
                        ?.paid_leave_days
                    ??
                    0
                )
            );


        const unpaidLeaveDays =
            Math.max(
                0,
                this.integer(
                    attendanceSummary
                        ?.unpaid_leave_days
                    ??
                    0
                )
            );


        const absentDays =
            Math.max(
                0,
                this.integer(
                    attendanceSummary
                        ?.absent_days
                    ??
                    0
                )
            );


        /*
         * Salary deduction semantics:
         *
         * Paid Leave:
         *     no Basic Salary deduction.
         *
         * Unpaid Leave:
         *     Basic / fixed 30-day divisor x leave days.
         *
         * Absent:
         *     Basic / fixed 30-day divisor x absent days.
         */
        const daysInMonth =
            salaryDivisorDays;


        const dailyBasicRate =
            this.money(
                rawDailyBasicRate
            );


        const unpaidLeaveDeduction =
            this.money(
                rawDailyBasicRate
                *
                unpaidLeaveDays
            );


        const absentDeduction =
            this.money(
                rawDailyBasicRate
                *
                absentDays
            );


        const automaticDeduction =
            this.money(
                unpaidLeaveDeduction
                +
                absentDeduction
            );


        const grossSalary =
            this.money(
                basicSalary
                +
                overtimeAmount
                +
                breakfastAmount
                +
                namazBonusAmount
            );


        return {

            employee: {

                id:
                    employee.id,

                employee_code:
                    employee.employee_code,

                full_name:
                    employee.full_name,
            },


            period: {

                year,

                month,

                from:
                    period.from,

                to:
                    period.to,
            },


            rates: {

                basic_salary:
                    basicSalary,

                overtime_rate_per_hour:
                    overtimeRate,

                regular_hourly_rate:
                    this.money(
                        rawRegularHourlyRate
                    ),

                salary_divisor_days:
                    salaryDivisorDays,

                duty_hours_per_day:
                    dutyHoursPerDay,

                overtime_multiplier:
                    overtimeMultiplier,

                breakfast_allowance_per_duty_day:
                    breakfastRate,

                namaz_bonus_per_waqt:
                    namazBonusRate,
            },


            attendance: {

                duty_days:
                    dutyDays,

                overtime_hours:
                    overtimeHours,

                normal_overtime_hours:
                    normalOvertimeHours,

                holiday_overtime_hours:
                    holidayOvertimeHours,

                required_basic_hours:
                    requiredBasicHours,

                actual_normal_hours:
                    actualNormalHours,

                raw_basic_hours_shortage:
                    rawBasicHoursShortage,

                ot_hours_used_for_shortage:
                    otHoursUsedForShortage,

                basic_hours_shortage:
                    basicHoursShortage,

                paid_leave_days:
                    paidLeaveDays,

                unpaid_leave_days:
                    unpaidLeaveDays,

                absent_days:
                    absentDays,
            },


            namaz: {

                prayer_count:
                    prayerCount,

                bonus_amount:
                    namazBonusAmount,
            },


            deductions: {

                days_in_month:
                    daysInMonth,

                daily_basic_rate:
                    dailyBasicRate,

                paid_leave_days:
                    paidLeaveDays,

                unpaid_leave_days:
                    unpaidLeaveDays,

                absent_days:
                    absentDays,

                unpaid_leave_deduction:
                    unpaidLeaveDeduction,

                absent_deduction:
                    absentDeduction,

                automatic_deduction:
                    automaticDeduction,
            },


            earnings: {

                basic_salary:
                    basicSalary,

                overtime_amount:
                    overtimeAmount,

                breakfast_allowance_amount:
                    breakfastAmount,

                namaz_bonus_amount:
                    namazBonusAmount,

                gross_salary:
                    grossSalary,
            },

        };

    }

    /* ========================================================
       FINALIZE MONTHLY PAYROLL
    ======================================================== */

    public static finalizeMonthly(
        input:
            FinalizePayrollInput
    ) {

        this.ensureSchema();


        const preview =
            this.monthlyPreview(
                input
            );


        /*
         * input.deduction remains Manual Deduction.
         *
         * Unpaid Leave / Absent deductions are
         * calculated automatically.
         */
        const manualDeduction =
            this.money(
                input.deduction
                ??
                0
            );


        if (
            manualDeduction <
                0
        ) {

            throw new Error(
                "Manual deduction cannot be negative."
            );

        }


        const automaticDeduction =
            this.money(
                preview.deductions
                    .automatic_deduction
            );


        const totalDeduction =
            this.money(
                automaticDeduction
                +
                manualDeduction
            );


        if (
            totalDeduction >
                preview.earnings.gross_salary
        ) {

            throw new Error(
                "Total deduction cannot exceed gross salary."
            );

        }


        const netSalary =
            this.money(
                preview.earnings.gross_salary
                -
                totalDeduction
            );


        const db =
            getDb();


        const transaction =
            db.transaction(
                () => {

                    const existing =
                        db.prepare(
                            `
                            SELECT id

                            FROM employee_payroll_snapshots

                            WHERE employee_id = ?

                              AND payroll_year = ?

                              AND payroll_month = ?

                            LIMIT 1
                            `
                        )
                            .get(
                                preview.employee.id,
                                preview.period.year,
                                preview.period.month
                            ) as
                            {
                                id?: number;
                            }
                            |
                            undefined;


                    if (
                        existing
                    ) {

                        throw new Error(
                            "Payroll is already finalized for this employee and month."
                        );

                    }


                    const result =
                        db.prepare(
                            `
                            INSERT INTO
                                employee_payroll_snapshots
                            (
                                employee_id,
                                payroll_year,
                                payroll_month,
                                period_from,
                                period_to,

                                basic_salary,

                                overtime_rate,
                                overtime_hours,
                                overtime_amount,

                                breakfast_allowance_rate,
                                duty_days,
                                breakfast_allowance_amount,

                                namaz_bonus_rate,
                                namaz_prayer_count,
                                namaz_bonus_amount,

                                gross_salary,

                                normal_overtime_hours,
                                holiday_overtime_hours,

                                paid_leave_days,
                                unpaid_leave_days,
                                absent_days,

                                daily_basic_rate,

                                unpaid_leave_deduction,
                                absent_deduction,

                                automatic_deduction,
                                manual_deduction,

                                deduction,
                                net_salary,
                                note,
                                created_by
                            )
                            VALUES
                            (
                                ?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?
                            )
                            `
                        )
                            .run(
                                preview.employee.id,
                                preview.period.year,
                                preview.period.month,
                                preview.period.from,
                                preview.period.to,

                                preview.earnings
                                    .basic_salary,

                                preview.rates
                                    .overtime_rate_per_hour,

                                preview.attendance
                                    .overtime_hours,

                                preview.earnings
                                    .overtime_amount,

                                preview.rates
                                    .breakfast_allowance_per_duty_day,

                                preview.attendance
                                    .duty_days,

                                preview.earnings
                                    .breakfast_allowance_amount,

                                preview.rates
                                    .namaz_bonus_per_waqt,

                                preview.namaz
                                    .prayer_count,

                                preview.earnings
                                    .namaz_bonus_amount,

                                preview.earnings
                                    .gross_salary,

                                preview.attendance
                                    .normal_overtime_hours,

                                preview.attendance
                                    .holiday_overtime_hours,

                                preview.attendance
                                    .paid_leave_days,

                                preview.attendance
                                    .unpaid_leave_days,

                                preview.attendance
                                    .absent_days,

                                preview.deductions
                                    .daily_basic_rate,

                                preview.deductions
                                    .unpaid_leave_deduction,

                                preview.deductions
                                    .absent_deduction,

                                automaticDeduction,

                                manualDeduction,

                                totalDeduction,

                                netSalary,

                                input.note
                                ??
                                null,

                                input.created_by
                                ??
                                null
                            );


                    const snapshotId =
                        Number(
                            result.lastInsertRowid
                        );


                    /* Preserve the finalized work-hour audit. */
                    db.prepare(`
                        UPDATE employee_payroll_snapshots
                        SET
                            required_basic_hours = ?,
                            actual_normal_hours = ?,
                            raw_basic_hours_shortage = ?,
                            ot_hours_used_for_shortage = ?,
                            basic_hours_shortage = ?
                        WHERE id = ?
                    `).run(
                        preview.attendance.required_basic_hours,
                        preview.attendance.actual_normal_hours,
                        preview.attendance.raw_basic_hours_shortage,
                        preview.attendance.ot_hours_used_for_shortage,
                        preview.attendance.basic_hours_shortage,
                        snapshotId
                    );


                    return snapshotId;

                }
            );


        const id =
            transaction();


        return db.prepare(
            `
            SELECT *

            FROM employee_payroll_snapshots

            WHERE id = ?
            `
        )
            .get(
                id
            );

    }

    /* ========================================================
       PAYROLL HISTORY
    ======================================================== */

    public static payrollHistory(
        employeeId:
            number
    ) {

        this.ensureSchema();


        const employee =
            this.employee(
                employeeId
            );


        return getDb()
            .prepare(
                `
                SELECT *

                FROM employee_payroll_snapshots

                WHERE employee_id = ?

                ORDER BY
                    payroll_year DESC,
                    payroll_month DESC,
                    id DESC
                `
            )
            .all(
                employee.id
            );

    }


    /* ========================================================
       YEARLY BONUS SUMMARY
    ======================================================== */

    public static yearlyBonusSummary(
        input:
            YearlyBonusInput
    ) {

        this.ensureSchema();


        const employee =
            this.employee(
                input.employee_id
            );


        const year =
            this.integer(
                input.year
            );


        this.validateYear(
            year
        );


        const db =
            getDb();


        const entitlement =
            db.prepare(
                `
                SELECT *

                FROM employee_yearly_bonus_entitlements

                WHERE employee_id = ?

                  AND bonus_year = ?

                LIMIT 1
                `
            )
            .get(
                employee.id,
                year
            ) as
            any;


        if (
            !entitlement
        ) {

            const currentSalary =
                this.money(
                    employee.basic_salary
                );


            return {

                employee: {

                    id:
                        employee.id,

                    employee_code:
                        employee.employee_code,

                    full_name:
                        employee.full_name,
                },


                year,

                locked:
                    false,

                entitlement_id:
                    null,

                basic_salary_snapshot:
                    currentSalary,

                entitlement_amount:
                    currentSalary,

                paid_amount:
                    0,

                due_amount:
                    currentSalary,

                installments:
                    [],

            };

        }


        const installments =
            db.prepare(
                `
                SELECT *

                FROM employee_yearly_bonus_installments

                WHERE entitlement_id = ?

                ORDER BY
                    payment_date ASC,
                    id ASC
                `
            )
            .all(
                entitlement.id
            ) as
            any[];


        const paid =
            this.money(
                installments.reduce(
                    (
                        total,
                        row
                    ) =>
                        total
                        +
                        Number(
                            row.amount
                            ??
                            0
                        ),
                    0
                )
            );


        const entitlementAmount =
            this.money(
                entitlement.entitlement_amount
            );


        const due =
            this.money(
                Math.max(
                    0,
                    entitlementAmount
                    -
                    paid
                )
            );


        return {

            employee: {

                id:
                    employee.id,

                employee_code:
                    employee.employee_code,

                full_name:
                    employee.full_name,
            },


            year,

            locked:
                true,

            entitlement_id:
                Number(
                    entitlement.id
                ),

            basic_salary_snapshot:
                this.money(
                    entitlement
                        .basic_salary_snapshot
                ),

            entitlement_amount:
                entitlementAmount,

            paid_amount:
                paid,

            due_amount:
                due,

            installments,

        };

    }


    /* ========================================================
       YEARLY BONUS INSTALLMENT
    ======================================================== */

    public static addYearlyBonusInstallment(
        input:
            YearlyBonusInstallmentInput
    ) {

        this.ensureSchema();


        const employee =
            this.employee(
                input.employee_id
            );


        const year =
            this.integer(
                input.year
            );


        this.validateYear(
            year
        );


        const amount =
            this.money(
                input.amount
            );


        if (
            amount <=
            0
        ) {

            throw new Error(
                "Yearly Bonus installment amount must be greater than zero."
            );
        }


        const paymentDate =
            String(
                input.payment_date
                ||
                this.today()
            );


        if (
            !/^\d{4}-\d{2}-\d{2}$/.test(
                paymentDate
            )
        ) {

            throw new Error(
                "Invalid Yearly Bonus payment date."
            );
        }


        const db =
            getDb();


        const transaction =
            db.transaction(
                () => {

                    let entitlement =
                        db.prepare(
                            `
                            SELECT *

                            FROM employee_yearly_bonus_entitlements

                            WHERE employee_id = ?

                              AND bonus_year = ?

                            LIMIT 1
                            `
                        )
                        .get(
                            employee.id,
                            year
                        ) as
                        any;


                    /*
                     * First installment locks the year's
                     * Basic Salary snapshot.
                     */

                    if (
                        !entitlement
                    ) {

                        const snapshot =
                            this.money(
                                employee.basic_salary
                            );


                        const result =
                            db.prepare(
                                `
                                INSERT INTO
                                    employee_yearly_bonus_entitlements
                                (
                                    employee_id,

                                    bonus_year,

                                    basic_salary_snapshot,

                                    entitlement_amount,

                                    created_by
                                )
                                VALUES
                                (
                                    ?,?,?,?,?
                                )
                                `
                            )
                            .run(
                                employee.id,

                                year,

                                snapshot,

                                snapshot,

                                input.created_by
                                ??
                                null
                            );


                        entitlement =
                            db.prepare(
                                `
                                SELECT *

                                FROM employee_yearly_bonus_entitlements

                                WHERE id = ?
                                `
                            )
                            .get(
                                Number(
                                    result.lastInsertRowid
                                )
                            );

                    }


                    const paidRow =
                        db.prepare(
                            `
                            SELECT

                                COALESCE(
                                    SUM(
                                        amount
                                    ),
                                    0
                                ) AS paid

                            FROM employee_yearly_bonus_installments

                            WHERE entitlement_id = ?
                            `
                        )
                        .get(
                            entitlement.id
                        ) as
                        {
                            paid?: number;
                        };


                    const paid =
                        this.money(
                            paidRow
                                ?.paid
                            ??
                            0
                        );


                    const entitlementAmount =
                        this.money(
                            entitlement
                                .entitlement_amount
                        );


                    const due =
                        this.money(
                            Math.max(
                                0,
                                entitlementAmount
                                -
                                paid
                            )
                        );


                    if (
                        amount >
                        due
                    ) {

                        throw new Error(
                            `Yearly Bonus installment exceeds remaining entitlement. Remaining: ${due}`
                        );
                    }


                    db.prepare(
                        `
                        INSERT INTO
                            employee_yearly_bonus_installments
                        (
                            entitlement_id,

                            employee_id,

                            bonus_year,

                            amount,

                            payment_date,

                            note,

                            created_by
                        )
                        VALUES
                        (
                            ?,?,?,?,?,?,?
                        )
                        `
                    )
                    .run(
                        entitlement.id,

                        employee.id,

                        year,

                        amount,

                        paymentDate,

                        input.note
                        ??
                        null,

                        input.created_by
                        ??
                        null
                    );

                }
            );


        transaction();


        return this.yearlyBonusSummary({
            employee_id:
                employee.id,

            year,
        });

    }

}
