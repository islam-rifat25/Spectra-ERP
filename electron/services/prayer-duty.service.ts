import * as https from "https";

import {
    getDb,
} from "../db/database";


export type PrayerName =
    | "Fajr"
    | "Dhuhr"
    | "Asr"
    | "Maghrib"
    | "Isha";


interface AuthUserLike {
    id: number;
    phone?: string | null;
    email?: string | null;
}


interface EmployeeIdentity {
    id: number;
    name: string;
    role: string;
    phone: string | null;
    email: string | null;
}


interface PrayerSettings {
    city: string;
    country: string;
    method: number;
    school: number;
    prayer_bonus: number;
    adhan_enabled: number;
}


export class PrayerDutyService {

    public static ensureSchema():
        void {

        const db =
            getDb();


        db.exec(`
            CREATE TABLE IF NOT EXISTS prayer_settings (
                id INTEGER PRIMARY KEY
                    CHECK(id = 1),

                city TEXT NOT NULL
                    DEFAULT 'Dhaka',

                country TEXT NOT NULL
                    DEFAULT 'Bangladesh',

                method INTEGER NOT NULL
                    DEFAULT 1,

                school INTEGER NOT NULL
                    DEFAULT 1,

                prayer_bonus REAL NOT NULL
                    DEFAULT 10
                    CHECK(prayer_bonus >= 0),

                adhan_enabled INTEGER NOT NULL
                    DEFAULT 1
                    CHECK(adhan_enabled IN (0,1)),

                updated_at TEXT NOT NULL
                    DEFAULT (datetime('now'))
            );


            INSERT OR IGNORE INTO prayer_settings (
                id
            )
            VALUES (
                1
            );


            CREATE TABLE IF NOT EXISTS employee_user_links (
                id INTEGER PRIMARY KEY AUTOINCREMENT,

                user_id INTEGER NOT NULL UNIQUE
                    REFERENCES users(id)
                    ON DELETE CASCADE,

                employee_id INTEGER NOT NULL UNIQUE
                    REFERENCES employees(id)
                    ON DELETE CASCADE,

                created_at TEXT NOT NULL
                    DEFAULT (datetime('now'))
            );


            CREATE TABLE IF NOT EXISTS employee_prayer_logs (
                id INTEGER PRIMARY KEY AUTOINCREMENT,

                employee_id INTEGER NOT NULL
                    REFERENCES employees(id)
                    ON DELETE CASCADE,

                attendance_id INTEGER NOT NULL
                    REFERENCES attendance(id)
                    ON DELETE CASCADE,

                prayer_date TEXT NOT NULL,

                prayer_name TEXT NOT NULL
                    CHECK(
                        prayer_name IN (
                            'Dhuhr',
                            'Asr',
                            'Maghrib',
                            'Isha'
                        )
                    ),

                prayer_time TEXT NOT NULL,

                confirmed_at TEXT NOT NULL,

                bonus_amount REAL NOT NULL
                    DEFAULT 10
                    CHECK(bonus_amount >= 0),

                created_by INTEGER,

                UNIQUE(
                    employee_id,
                    prayer_date,
                    prayer_name
                )
            );


            CREATE INDEX IF NOT EXISTS
                idx_employee_prayer_logs_employee_date
            ON employee_prayer_logs(
                employee_id,
                prayer_date
            );


            CREATE TABLE IF NOT EXISTS prayer_time_cache (
                prayer_date TEXT PRIMARY KEY,

                city TEXT NOT NULL,

                country TEXT NOT NULL,

                timings_json TEXT NOT NULL,

                timezone TEXT,

                fetched_at TEXT NOT NULL
                    DEFAULT (datetime('now'))
            );
        `);
    }


    private static pad(
        value:
            number
    ):
        string {

        return String(
            value
        ).padStart(
            2,
            "0"
        );
    }


    private static dateKey(
        date =
            new Date()
    ):
        string {

        return (
            `${date.getFullYear()}-`
            +
            `${this.pad(date.getMonth() + 1)}-`
            +
            `${this.pad(date.getDate())}`
        );
    }


    private static apiDate(
        date =
            new Date()
    ):
        string {

        return (
            `${this.pad(date.getDate())}-`
            +
            `${this.pad(date.getMonth() + 1)}-`
            +
            `${date.getFullYear()}`
        );
    }


    private static timeKey(
        date =
            new Date()
    ):
        string {

        return (
            `${this.pad(date.getHours())}:`
            +
            `${this.pad(date.getMinutes())}:`
            +
            `${this.pad(date.getSeconds())}`
        );
    }


    private static cleanClock(
        value:
            unknown
    ):
        string {

        const match =
            String(
                value ??
                ""
            ).match(
                /(\d{1,2}):(\d{2})/
            );

        if (!match) {
            throw new Error(
                "Invalid prayer time received."
            );
        }

        return (
            `${this.pad(Number(match[1]))}:`
            +
            `${match[2]}`
        );
    }


    private static clockSeconds(
        value:
            string
    ):
        number {

        const parts =
            value
                .split(":")
                .map(Number);

        return (
            (parts[0] || 0) * 3600
            +
            (parts[1] || 0) * 60
            +
            (parts[2] || 0)
        );
    }


    private static getSettings():
        PrayerSettings {

        this.ensureSchema();

        const row =
            getDb()
                .prepare(`
                    SELECT
                        city,
                        country,
                        method,
                        school,
                        prayer_bonus,
                        adhan_enabled
                    FROM prayer_settings
                    WHERE id = 1
                    LIMIT 1
                `)
                .get() as
                PrayerSettings
                |
                undefined;

        if (!row) {
            throw new Error(
                "Prayer settings are unavailable."
            );
        }

        return row;
    }


    private static requestJson(
        url:
            string
    ):
        Promise<any> {

        return new Promise(
            (
                resolve,
                reject
            ) => {

                const request =
                    https.get(
                        url,
                        (
                            response
                        ) => {

                            let body =
                                "";

                            response.setEncoding(
                                "utf8"
                            );

                            response.on(
                                "data",
                                (
                                    chunk
                                ) => {

                                    body +=
                                        chunk;
                                }
                            );

                            response.on(
                                "end",
                                () => {

                                    const status =
                                        Number(
                                            response.statusCode ||
                                            0
                                        );

                                    if (
                                        status < 200
                                        ||
                                        status >= 300
                                    ) {

                                        reject(
                                            new Error(
                                                `Prayer API HTTP ${status}`
                                            )
                                        );

                                        return;
                                    }

                                    try {

                                        resolve(
                                            JSON.parse(
                                                body
                                            )
                                        );
                                    }
                                    catch {

                                        reject(
                                            new Error(
                                                "Prayer API returned invalid JSON."
                                            )
                                        );
                                    }
                                }
                            );
                        }
                    );

                request.setTimeout(
                    10000,
                    () => {

                        request.destroy(
                            new Error(
                                "Prayer API request timed out."
                            )
                        );
                    }
                );

                request.on(
                    "error",
                    reject
                );
            }
        );
    }


    private static cachedToday():

        any | null {

        const today =
            this.dateKey();

        const row =
            getDb()
                .prepare(`
                    SELECT
                        city,
                        country,
                        timings_json,
                        timezone
                    FROM prayer_time_cache
                    WHERE prayer_date = ?
                    LIMIT 1
                `)
                .get(
                    today
                ) as
                {
                    city: string;
                    country: string;
                    timings_json: string;
                    timezone: string | null;
                }
                |
                undefined;

        if (!row) {
            return null;
        }

        return {
            date:
                today,

            city:
                row.city,

            country:
                row.country,

            timezone:
                row.timezone,

            timings:
                JSON.parse(
                    row.timings_json
                ),

            source:
                "cache",
        };
    }


    public static async getToday():

        Promise<any> {

        this.ensureSchema();

        const settings =
            this.getSettings();

        const now =
            new Date();

        const today =
            this.dateKey(
                now
            );

        const apiDate =
            this.apiDate(
                now
            );

        const url =
            "https://api.aladhan.com/v1/timingsByCity/"
            +
            encodeURIComponent(
                apiDate
            )
            +
            "?city="
            +
            encodeURIComponent(
                settings.city
            )
            +
            "&country="
            +
            encodeURIComponent(
                settings.country
            )
            +
            "&method="
            +
            encodeURIComponent(
                String(
                    settings.method
                )
            )
            +
            "&school="
            +
            encodeURIComponent(
                String(
                    settings.school
                )
            );


        try {

            const response =
                await this.requestJson(
                    url
                );

            const source =
                response
                    ?.data
                    ?.timings;

            if (!source) {
                throw new Error(
                    "Prayer timings were not returned."
                );
            }

            const timings = {
                Fajr:
                    this.cleanClock(
                        source.Fajr
                    ),

                Dhuhr:
                    this.cleanClock(
                        source.Dhuhr
                    ),

                Asr:
                    this.cleanClock(
                        source.Asr
                    ),

                Maghrib:
                    this.cleanClock(
                        source.Maghrib
                    ),

                Isha:
                    this.cleanClock(
                        source.Isha
                    ),
            };

            const timezone =
                String(
                    response
                        ?.data
                        ?.meta
                        ?.timezone
                    ||
                    ""
                );

            getDb()
                .prepare(`
                    INSERT INTO prayer_time_cache (
                        prayer_date,
                        city,
                        country,
                        timings_json,
                        timezone,
                        fetched_at
                    )
                    VALUES (
                        ?,
                        ?,
                        ?,
                        ?,
                        ?,
                        datetime('now')
                    )

                    ON CONFLICT(prayer_date)
                    DO UPDATE SET
                        city = excluded.city,
                        country = excluded.country,
                        timings_json = excluded.timings_json,
                        timezone = excluded.timezone,
                        fetched_at = datetime('now')
                `)
                .run(
                    today,
                    settings.city,
                    settings.country,
                    JSON.stringify(
                        timings
                    ),
                    timezone
                );

            return {
                date:
                    today,

                city:
                    settings.city,

                country:
                    settings.country,

                timezone,

                timings,

                adhan_enabled:
                    Boolean(
                        settings.adhan_enabled
                    ),

                prayer_bonus:
                    Number(
                        settings.prayer_bonus
                    ),

                source:
                    "api",
            };
        }
        catch (
            error
        ) {

            const cached =
                this.cachedToday();

            if (cached) {

                return {
                    ...cached,

                    adhan_enabled:
                        Boolean(
                            settings.adhan_enabled
                        ),

                    prayer_bonus:
                        Number(
                            settings.prayer_bonus
                        ),

                    warning:
                        error instanceof Error
                            ? error.message
                            : "Prayer API unavailable.",
                };
            }

            throw error;
        }
    }


    private static resolveEmployee(
        user:
            AuthUserLike
    ):
        EmployeeIdentity | null {

        this.ensureSchema();

        const db =
            getDb();


        const linked =
            db.prepare(`
                SELECT
                    e.id,
                    e.full_name AS name,
                    e.designation AS role,
                    e.mobile AS phone,
                    e.email

                FROM employee_user_links link

                INNER JOIN employees e
                    ON e.id =
                        link.employee_id

                WHERE link.user_id = ?
                  AND e.is_active = 1

                LIMIT 1
            `).get(
                user.id
            ) as
                EmployeeIdentity
                |
                undefined;


        if (linked) {
            return linked;
        }


        const phone =
            String(
                user.phone ??
                ""
            ).trim();

        const email =
            String(
                user.email ??
                ""
            )
                .trim()
                .toLowerCase();


        if (
            !phone
            &&
            !email
        ) {
            return null;
        }


        const matches =
            db.prepare(`
                SELECT
                    id,
                    full_name AS name,
                    designation AS role,
                    mobile AS phone,
                    email

                FROM employees

                WHERE is_active = 1

                  AND (
                        (
                            ? <> ''
                            AND
                            TRIM(
                                COALESCE(
                                    mobile,
                                    ''
                                )
                            ) = ?
                        )

                        OR

                        (
                            ? <> ''
                            AND
                            LOWER(
                                TRIM(
                                    COALESCE(
                                        email,
                                        ''
                                    )
                                )
                            ) = ?
                        )
                  )

                ORDER BY id
            `).all(
                phone,
                phone,
                email,
                email
            ) as
                EmployeeIdentity[];


        if (
            matches.length ===
            1
        ) {
            return matches[0];
        }


        if (
            matches.length >
            1
        ) {
            throw new Error(
                "More than one Employee profile matches this login."
            );
        }


        return null;
    }


    private static todayAttendance(
        employeeId:
            number
    ):
        any | null {

        const row =
            getDb()
                .prepare(`
                    SELECT
                        id,
                        employee_id,
                        att_date AS date,
                        check_in,
                        check_out,
                        working_hours AS work_hours,
                        overtime_hours,
                        status,
                        remarks AS notes

                    FROM attendance

                    WHERE employee_id = ?
                      AND att_date = ?

                    LIMIT 1
                `)
                .get(
                    employeeId,
                    this.dateKey()
                );

        return (
            row ??
            null
        );
    }


    public static monthSummary(
        employeeId:
            number
    ):
        any {

        const now =
            new Date();

        const year =
            now.getFullYear();

        const month =
            now.getMonth();

        const start =
            `${year}-${this.pad(month + 1)}-01`;

        const last =
            new Date(
                year,
                month + 1,
                0
            );

        const end =
            `${year}-${this.pad(month + 1)}-${this.pad(last.getDate())}`;


        const attendance =
            getDb()
                .prepare(`
                    SELECT
                        COUNT(*) AS total_records,

                        COALESCE(
                            SUM(
                                CASE
                                    WHEN check_in IS NOT NULL
                                    THEN 1
                                    ELSE 0
                                END
                            ),
                            0
                        ) AS duty_days,

                        COALESCE(
                            SUM(
                                CASE
                                    WHEN status = 'Leave'
                                    THEN 1
                                    ELSE 0
                                END
                            ),
                            0
                        ) AS leave_days,

                        COALESCE(
                            SUM(
                                working_hours
                            ),
                            0
                        ) AS total_work_hours,

                        COALESCE(
                            SUM(
                                overtime_hours
                            ),
                            0
                        ) AS total_overtime_hours

                    FROM attendance

                    WHERE employee_id = ?
                      AND att_date BETWEEN ? AND ?
                `)
                .get(
                    employeeId,
                    start,
                    end
                ) as
                any;


        const prayer =
            getDb()
                .prepare(`
                    SELECT
                        COUNT(*) AS prayer_count,

                        COALESCE(
                            SUM(
                                bonus_amount
                            ),
                            0
                        ) AS prayer_bonus

                    FROM employee_prayer_logs

                    WHERE employee_id = ?
                      AND prayer_date BETWEEN ? AND ?
                `)
                .get(
                    employeeId,
                    start,
                    end
                ) as
                any;


        return {
            period: {
                from:
                    start,

                to:
                    end,
            },

            total_records:
                Number(
                    attendance
                        ?.total_records ??
                    0
                ),

            duty_days:
                Number(
                    attendance
                        ?.duty_days ??
                    0
                ),

            leave_days:
                Number(
                    attendance
                        ?.leave_days ??
                    0
                ),

            total_work_hours:
                Number(
                    attendance
                        ?.total_work_hours ??
                    0
                ),

            total_overtime_hours:
                Number(
                    attendance
                        ?.total_overtime_hours ??
                    0
                ),

            prayer_count:
                Number(
                    prayer
                        ?.prayer_count ??
                    0
                ),

            prayer_bonus:
                Number(
                    prayer
                        ?.prayer_bonus ??
                    0
                ),
        };
    }


    public static context(
        user:
            AuthUserLike
    ):
        any {

        const employee =
            this.resolveEmployee(
                user
            );

        if (!employee) {

            return {
                employee:
                    null,

                attendance:
                    null,

                prayer_logs:
                    [],

                month_summary:
                    null,
            };
        }


        const prayerLogs =
            getDb()
                .prepare(`
                    SELECT
                        prayer_name,
                        prayer_time,
                        confirmed_at,
                        bonus_amount

                    FROM employee_prayer_logs

                    WHERE employee_id = ?
                      AND prayer_date = ?

                    ORDER BY id
                `)
                .all(
                    employee.id,
                    this.dateKey()
                );


        return {
            employee,

            attendance:
                this.todayAttendance(
                    employee.id
                ),

            prayer_logs:
                prayerLogs,

            month_summary:
                this.monthSummary(
                    employee.id
                ),
        };
    }


    public static clockIn(
        user:
            AuthUserLike
    ):
        any {

        const employee =
            this.resolveEmployee(
                user
            );

        if (!employee) {
            throw new Error(
                "This login is not linked to an Employee profile."
            );
        }


        const db =
            getDb();

        const date =
            this.dateKey();

        const time =
            this.timeKey();


        const existing =
            this.todayAttendance(
                employee.id
            );


        if (existing) {

            if (
                existing.status ===
                "Leave"
                ||
                existing.status ===
                "Absent"
            ) {

                throw new Error(
                    `Today's attendance is already marked ${existing.status}.`
                );
            }


            if (
                existing.check_out
            ) {

                throw new Error(
                    "Duty has already ended for today."
                );
            }


            if (
                !existing.check_in
            ) {

                db.prepare(`
                    UPDATE attendance
                    SET
                        check_in = ?,
                        status = 'Present'
                    WHERE id = ?
                `).run(
                    time,
                    existing.id
                );
            }
        }
        else {

            db.prepare(`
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
                    ?,
                    NULL,
                    0,
                    0,
                    0,
                    'Present',
                    NULL
                )
            `).run(
                employee.id,
                date,
                time
            );
        }


        return this.context(
            user
        );
    }


    public static clockOut(
        user:
            AuthUserLike
    ):
        any {

        const employee =
            this.resolveEmployee(
                user
            );

        if (!employee) {
            throw new Error(
                "This login is not linked to an Employee profile."
            );
        }


        const attendance =
            this.todayAttendance(
                employee.id
            );


        if (
            !attendance
            ||
            !attendance.check_in
        ) {

            throw new Error(
                "Start Work first."
            );
        }


        if (
            attendance.check_out
        ) {
            return this.context(
                user
            );
        }


        const now =
            new Date();

        const checkOut =
            this.timeKey(
                now
            );

        const startSeconds =
            this.clockSeconds(
                attendance.check_in
            );

        const endSeconds =
            this.clockSeconds(
                checkOut
            );


        if (
            endSeconds <
            startSeconds
        ) {

            throw new Error(
                "Invalid duty time range."
            );
        }


        const hours =
            Number(
                (
                    (
                        endSeconds
                        -
                        startSeconds
                    )
                    /
                    3600
                ).toFixed(
                    4
                )
            );


        getDb()
            .prepare(`
                UPDATE attendance

                SET
                    check_out = ?,
                    working_hours = ?

                WHERE id = ?
            `)
            .run(
                checkOut,
                hours,
                attendance.id
            );


        return this.context(
            user
        );
    }


    public static async confirmPrayer(
        user:
            AuthUserLike,

        prayerName:
            PrayerName
    ):
        Promise<any> {

        if (
            prayerName ===
            "Fajr"
        ) {

            throw new Error(
                "Fajr does not receive the duty prayer bonus."
            );
        }


        const allowed =
            new Set<PrayerName>([
                "Dhuhr",
                "Asr",
                "Maghrib",
                "Isha",
            ]);


        if (
            !allowed.has(
                prayerName
            )
        ) {

            throw new Error(
                "Invalid prayer."
            );
        }


        const employee =
            this.resolveEmployee(
                user
            );

        if (!employee) {
            throw new Error(
                "This login is not linked to an Employee profile."
            );
        }


        const attendance =
            this.todayAttendance(
                employee.id
            );


        if (
            !attendance
            ||
            !attendance.check_in
            ||
            attendance.check_out
        ) {

            throw new Error(
                "Prayer bonus is available only during active duty."
            );
        }


        if (
            ![
                "Present",
                "Late",
                "Half Day",
            ].includes(
                attendance.status
            )
        ) {

            throw new Error(
                "Current attendance status is not eligible for prayer bonus."
            );
        }


        const prayerData =
            await this.getToday();

        const prayerTime =
            String(
                prayerData
                    ?.timings
                    ?.[prayerName]
                ||
                ""
            );


        if (!prayerTime) {
            throw new Error(
                "Prayer time could not be verified."
            );
        }


        const nowSeconds =
            this.clockSeconds(
                this.timeKey()
            );

        const prayerSeconds =
            this.clockSeconds(
                prayerTime
            );


        if (
            nowSeconds <
            prayerSeconds
        ) {

            throw new Error(
                `${prayerName} prayer time has not started yet.`
            );
        }


        const nextPrayer:
            Partial<
                Record<
                    PrayerName,
                    PrayerName
                >
            > = {

                Dhuhr:
                    "Asr",

                Asr:
                    "Maghrib",

                Maghrib:
                    "Isha",
            };


        const next =
            nextPrayer[
                prayerName
            ];


        if (next) {

            const nextTime =
                String(
                    prayerData
                        ?.timings
                        ?.[next]
                    ||
                    ""
                );

            if (
                nextTime
                &&
                nowSeconds >=
                    this.clockSeconds(
                        nextTime
                    )
            ) {

                throw new Error(
                    `${prayerName} confirmation window has ended.`
                );
            }
        }


        const settings =
            this.getSettings();

        /* ==================================================
           SPECTRA EMPLOYEE NAMAZ BONUS PER WAQT V1
        ================================================== */

        const employeePrayerBonusRow =
            getDb()
                .prepare(`
                    SELECT
                        COALESCE(
                            bonus,
                            0
                        ) AS amount

                    FROM employees

                    WHERE id = ?
                `)
                .get(
                    employee.id
                ) as
                {
                    amount?: number;
                }
                |
                undefined;


        const prayerBonus =
            Math.max(
                0,
                Number(
                    employeePrayerBonusRow
                        ?.amount
                    ??
                    0
                )
            );


        const confirmedAt =
            `${this.dateKey()} ${this.timeKey()}`;


        try {

            getDb()
                .prepare(`
                    INSERT INTO employee_prayer_logs (
                        employee_id,
                        attendance_id,
                        prayer_date,
                        prayer_name,
                        prayer_time,
                        confirmed_at,
                        bonus_amount,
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
                        ?
                    )
                `)
                .run(
                    employee.id,
                    attendance.id,
                    this.dateKey(),
                    prayerName,
                    prayerTime,
                    confirmedAt,
                    Number(
                        prayerBonus
                    ),
                    user.id
                );
        }
        catch (
            error:
                any
        ) {

            const message =
                String(
                    error
                        ?.message
                    ||
                    ""
                );

            if (
                message.includes(
                    "UNIQUE"
                )
            ) {

                throw new Error(
                    `${prayerName} has already been recorded today.`
                );
            }

            throw error;
        }


        return this.context(
            user
        );
    }
}


export default PrayerDutyService;
