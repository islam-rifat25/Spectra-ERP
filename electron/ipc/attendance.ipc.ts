import {
    app,
    dialog,
    ipcMain,
} from "electron";
import fs from "fs";
import path from "path";

import { AttendanceService } from "../services/AttendanceService";
import { AttendanceV2Service } from "../services/AttendanceV2Service";

import { getDb } from "../db/database";

const attendanceService = new AttendanceService();
const attendanceV2Service = new AttendanceV2Service();

/* ===========================================================
   SPECTRA ATTENDANCE NAMAZ CHECKBOX V1
=========================================================== */

type AttendancePrayerName =
    | "Dhuhr"
    | "Asr"
    | "Maghrib"
    | "Isha";


const attendancePrayerNames =
    new Set<AttendancePrayerName>([
        "Dhuhr",
        "Asr",
        "Maghrib",
        "Isha",
    ]);


function pad2(
    value: number
): string {

    return String(
        value
    ).padStart(
        2,
        "0"
    );
}


function localClockTime(): string {

    const now =
        new Date();


    return (
        `${pad2(now.getHours())}:`
        +
        `${pad2(now.getMinutes())}`
    );
}


function localDateTimeStamp(): string {

    const now =
        new Date();


    return (
        `${now.getFullYear()}-`
        +
        `${pad2(now.getMonth() + 1)}-`
        +
        `${pad2(now.getDate())} `
        +
        `${pad2(now.getHours())}:`
        +
        `${pad2(now.getMinutes())}:`
        +
        `${pad2(now.getSeconds())}`
    );
}


/* ===========================================================
   ATTENDANCE IPC
=========================================================== */

export function registerAttendanceIPC(): void {

    attendanceV2Service.ensureSchema();


    /* =======================================================
       GET ALL
    ======================================================= */

    ipcMain.handle(
        "attendance:getAll",
        async () => {
            return attendanceService.getAll();
        }
    );

    /* =======================================================
       GET BY ID
    ======================================================= */

    ipcMain.handle(
        "attendance:getById",
        async (_event, id: number) => {
            return attendanceService.getById(id);
        }
    );

    /* =======================================================
       GET BY EMPLOYEE
    ======================================================= */

    ipcMain.handle(
        "attendance:getByEmployee",
        async (_event, employeeId: number) => {
            return attendanceService.getByEmployee(employeeId);
        }
    );

    /* =======================================================
       GET BY DATE
    ======================================================= */

    ipcMain.handle(
        "attendance:getByDate",
        async (_event, date: string) => {
            return attendanceService.getByDate(date);
        }
    );

    /* =======================================================
       GET BY DATE RANGE
    ======================================================= */

    ipcMain.handle(
        "attendance:getByDateRange",
        async (_event, employeeId: number, fromDate: string, toDate: string) => {
            return attendanceService.getByDateRange(
                employeeId,
                fromDate,
                toDate
            );
        }
    );

    /* =======================================================
       CREATE
    ======================================================= */

    ipcMain.handle(
        "attendance:create",
        async (_event, attendance) => {
            return {
                id: attendanceService.create(attendance)
            };
        }
    );

    /* =======================================================
       UPDATE
    ======================================================= */

    ipcMain.handle(
        "attendance:update",
        async (_event, id: number, attendance) => {
            return {
                success: attendanceService.update(id, attendance)
            };
        }
    );

    /* =======================================================
       DELETE
    ======================================================= */

    ipcMain.handle(
        "attendance:delete",
        async (_event, id: number) => {
            return {
                success: attendanceService.delete(id)
            };
        }
    );
    /* =======================================================
       GET SUMMARY
    ======================================================= */

    ipcMain.handle(
        "attendance:getSummary",
        async (_event, employeeId: number, fromDate: string, toDate: string) => {
            return attendanceService.getSummary(
                employeeId,
                fromDate,
                toDate
            );
        }
    );

    /* =======================================================
       CHECK IN
    ======================================================= */

    ipcMain.handle(
        "attendance:checkIn",
        async (_event, employeeId: number, date: string, checkInTime: string) => {
            return {
                id: attendanceService.checkIn(
                    employeeId,
                    date,
                    checkInTime,
                    null
                )
            };
        }
    );

    /* =======================================================
       CHECK OUT
    ======================================================= */

    ipcMain.handle(
        "attendance:checkOut",
        async (
            _event,
            employeeId: number,
            date: string,
            checkOutTime: string,
            workHours: number,
            overtimeHours: number
        ) => {
            return {
                success: attendanceService.checkOut(
                    employeeId,
                    date,
                    checkOutTime,
                    workHours,
                    overtimeHours,
                    null
                )
            };
        }
    );

    /* =======================================================
       MARK ABSENT
    ======================================================= */

    ipcMain.handle(
        "attendance:markAbsent",
        async (_event, employeeId: number, date: string, notes?: string) => {
            return {
                id: attendanceService.markAbsent(
                    employeeId,
                    date,
                    notes ?? null,
                    null
                )
            };
        }
    );

    /* =======================================================
       MARK LEAVE
    ======================================================= */

    ipcMain.handle(
        "attendance:markLeave",
        async (_event, employeeId: number, date: string, notes?: string) => {
            return {
                id: attendanceService.markLeave(
                    employeeId,
                    date,
                    notes ?? null,
                    null
                )
            };
        }
    );


    /* =======================================================
       NAMAZ CHECKBOX STATE
    ======================================================= */

    ipcMain.handle(
        "attendance:getPrayerLogsByDate",
        async (
            _event,
            date: string
        ) => {

            return getDb()
                .prepare(`
                    SELECT
                        id,
                        employee_id,
                        attendance_id,
                        prayer_date,
                        prayer_name,
                        prayer_time,
                        confirmed_at,
                        bonus_amount

                    FROM employee_prayer_logs

                    WHERE prayer_date = ?

                    ORDER BY
                        employee_id,
                        id
                `)
                .all(
                    date
                );

        }
    );


    /* =======================================================
       NAMAZ CHECKBOX TOGGLE
    ======================================================= */

    ipcMain.handle(
        "attendance:setPrayer",
        async (
            _event,
            employeeId: number,
            attendanceId: number,
            date: string,
            prayerName: AttendancePrayerName,
            checked: boolean
        ) => {

            if (
                !attendancePrayerNames.has(
                    prayerName
                )
            ) {

                throw new Error(
                    "Invalid prayer."
                );

            }


            if (
                !/^\d{4}-\d{2}-\d{2}$/.test(
                    date
                )
            ) {

                throw new Error(
                    "Invalid attendance date."
                );

            }


            const attendance =
                getDb()
                    .prepare(`
                        SELECT
                            id,
                            employee_id,
                            status

                        FROM attendance

                        WHERE id = ?
                          AND employee_id = ?
                          AND att_date = ?
                    `)
                    .get(
                        attendanceId,
                        employeeId,
                        date
                    ) as {
                        id: number;
                        employee_id: number;
                        status: string;
                    }
                    |
                    undefined;


            if (
                !attendance
            ) {

                throw new Error(
                    "Attendance record not found for this employee and date."
                );

            }


            if (
                !checked
            ) {

                getDb()
                    .prepare(`
                        DELETE FROM employee_prayer_logs

                        WHERE employee_id = ?
                          AND prayer_date = ?
                          AND prayer_name = ?
                    `)
                    .run(
                        employeeId,
                        date,
                        prayerName
                    );


                return {
                    success:
                        true,

                    checked:
                        false,
                };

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
                    "Namaz confirmation is available only for Present, Late or Half Day attendance."
                );

            }


            if (
                attendanceV2Service.isPaidHoliday(
                    date
                )
            ) {

                throw new Error(
                    "Namaz bonus is not available on Friday or Paid Holiday."
                );

            }

            const employee =
                getDb()
                    .prepare(`
                        SELECT
                            COALESCE(
                                bonus,
                                0
                            ) AS prayer_bonus

                        FROM employees

                        WHERE id = ?
                    `)
                    .get(
                        employeeId
                    ) as {
                        prayer_bonus?: number;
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


            const existing =
                getDb()
                    .prepare(`
                        SELECT
                            id

                        FROM employee_prayer_logs

                        WHERE employee_id = ?
                          AND prayer_date = ?
                          AND prayer_name = ?
                    `)
                    .get(
                        employeeId,
                        date,
                        prayerName
                    ) as {
                        id: number;
                    }
                    |
                    undefined;


            if (
                !existing
            ) {

                const prayerBonus =
                    Math.max(
                        0,
                        Number(
                            employee.prayer_bonus
                            ??
                            0
                        )
                    );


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
                            NULL
                        )
                    `)
                    .run(
                        employeeId,
                        attendance.id,
                        date,
                        prayerName,
                        localClockTime(),
                        localDateTimeStamp(),
                        prayerBonus
                    );

            }


            return {
                success:
                    true,

                checked:
                    true,
            };

        }
    );


    /* =======================================================
       SPECTRA ATTENDANCE V2 FOUNDATION V1
    ======================================================= */

    ipcMain.handle(
        "attendance:v2:dayContext",
        async (
            _event,
            employeeId: number,
            date: string
        ) => {

            return attendanceV2Service
                .getDayContext(
                    employeeId,
                    date
                );

        }
    );


    ipcMain.handle(
        "attendance:v2:setHoliday",
        async (
            _event,
            date: string,
            checked: boolean,
            name?: string
        ) => {

            return attendanceV2Service
                .setHoliday(
                    date,
                    checked,
                    name ?? null,
                    null
                );

        }
    );


    ipcMain.handle(
        "attendance:v2:addBreak",
        async (
            _event,
            input
        ) => {

            return attendanceV2Service
                .addBreak(
                    input
                );

        }
    );


    ipcMain.handle(
        "attendance:v2:deleteBreak",
        async (
            _event,
            id: number
        ) => {

            return attendanceV2Service
                .deleteBreak(
                    id
                );

        }
    );


    ipcMain.handle(
        "attendance:v2:setLeave",
        async (
            _event,
            input
        ) => {

            return attendanceV2Service
                .setLeave(
                    input
                );

        }
    );


    ipcMain.handle(
        "attendance:v2:clearLeave",
        async (
            _event,
            employeeId: number,
            date: string
        ) => {

            return attendanceV2Service
                .clearLeave(
                    employeeId,
                    date
                );

        }
    );


    ipcMain.handle(
        "attendance:v2:monthSummary",
        async (
            _event,
            employeeId: number,
            year: number,
            month: number,
            throughDate?: string
        ) => {

            return attendanceV2Service
                .monthSummary(
                    employeeId,
                    year,
                    month,
                    throughDate ?? null
                );

        }
    );


    /* =======================================================
       SPECTRA ATTENDANCE V2 OPERATIONAL BRIDGE V1
    ======================================================= */

    ipcMain.handle(
        "attendance:v2:calendarDay",
        async (
            _event,
            date: string
        ) => {

            return attendanceV2Service
                .getCalendarDay(
                    date
                );

        }
    );


    ipcMain.handle(
        "attendance:v2:setAbsent",
        async (
            _event,
            employeeId: number,
            date: string,
            checked: boolean
        ) => {

            return attendanceV2Service
                .setAbsent(
                    employeeId,
                    date,
                    checked
                );

        }
    );


    ipcMain.handle(
        "attendance:v2:recalculateDay",
        async (
            _event,
            employeeId: number,
            date: string
        ) => {

            return attendanceV2Service
                .recalculateByEmployeeDate(
                    employeeId,
                    date
                );

        }
    );


    ipcMain.handle(
        "attendance:v2:uploadLeaveApplication",
        async (
            _event,
            employeeId: number,
            date: string
        ) => {

            const safeEmployeeId =
                Number(
                    employeeId
                );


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
                safeEmployeeId <= 0
            ) {

                throw new Error(
                    "Invalid Employee ID."
                );

            }


            const safeDate =
                String(
                    date
                    ??
                    ""
                ).trim();


            if (
                !/^\d{4}-\d{2}-\d{2}$/.test(
                    safeDate
                )
            ) {

                throw new Error(
                    "Invalid leave date."
                );

            }


            const result =
                await dialog.showOpenDialog({
                    title:
                        "Upload Leave Application",

                    properties: [
                        "openFile",
                    ],

                    filters: [
                        {
                            name:
                                "Leave Application",

                            extensions: [
                                "pdf",
                                "png",
                                "jpg",
                                "jpeg",
                                "doc",
                                "docx",
                            ],
                        },
                    ],
                });


            if (
                result.canceled
            ) {

                return null;

            }


            if (
                result.filePaths.length ===
                0
            ) {

                return null;

            }


            const source =
                result.filePaths[0];


            if (
                !fs.existsSync(
                    source
                )
            ) {

                throw new Error(
                    "Selected application file was not found."
                );

            }


            const originalName =
                path.basename(
                    source
                );


            const safeName =
                originalName.replace(
                    /[^a-zA-Z0-9._-]+/g,
                    "_"
                );


            const folder =
                path.join(
                    app.getPath(
                        "userData"
                    ),
                    "employee-leave-applications",
                    String(
                        safeEmployeeId
                    ),
                    safeDate
                );


            fs.mkdirSync(
                folder,
                {
                    recursive:
                        true,
                }
            );


            const destination =
                path.join(
                    folder,
                    `${Date.now()}-${safeName}`
                );


            fs.copyFileSync(
                source,
                destination
            );


            return {
                name:
                    originalName,

                path:
                    destination,
            };

        }
    );
}
