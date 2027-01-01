import { app, ipcMain } from "electron";
import fs from "node:fs";
import path from "node:path";

import { EmployeeService } from "../services/employee.service";
import { AttendanceV2Service } from "../services/AttendanceV2Service";

import { EmployeePayrollService } from "../services/employee-payroll.service";
import {
    TransactionBackupService,
} from "../services/transaction-backup.service";

import ReportExportService
    from "../services/report-export.service";
import {
    getAuthenticatedUser,
    getAuthServiceInstance,
} from "./auth.ipc";
import { getDb } from "../db/database";
import {
    readProfilePhotoDataUrl,
    saveProfilePhoto,
} from "../utils/profile-photo";
const employeeService = new EmployeeService();

/* ===========================================================
   EMPLOYEE IPC
=========================================================== */

export function registerEmployeeIpc(): void {

    /* SPECTRA EMPLOYEE PAYROLL IPC V1 */

    EmployeePayrollService.ensureSchema();

    const employeeColumns = getDb()
        .prepare("PRAGMA table_info(employees)")
        .all() as Array<{ name: string }>;

    if (!employeeColumns.some(
        column => column.name === "profile_photo"
    )) {
        getDb().exec(
            "ALTER TABLE employees ADD COLUMN profile_photo TEXT"
        );
    }

    ipcMain.handle(
        "employees:uploadPhoto",
        async (
            _event,
            employeeId: number,
            fileName: string,
            data: Uint8Array
        ) => {
            const id = Number(employeeId);

            if (!employeeService.exists(id)) {
                throw new Error("Employee not found.");
            }

            const target = saveProfilePhoto(
                "employees",
                id,
                fileName,
                data
            );

            const transaction = getDb().transaction(() => {
                getDb().prepare(`
                    UPDATE employees
                    SET profile_photo = ?,
                        updated_at = datetime('now')
                    WHERE id = ?
                `).run(target, id);

                getDb().prepare(`
                    UPDATE users
                    SET profile_photo = ?,
                        updated_at = datetime('now')
                    WHERE id IN
                    (
                        SELECT user_id
                        FROM employee_user_links
                        WHERE employee_id = ?
                    )
                `).run(target, id);
            });

            transaction();
            getAuthServiceInstance().reloadCurrentUser();

            return {
                success: true,
                data_url: readProfilePhotoDataUrl(target),
            };
        }
    );

    ipcMain.handle(
        "employees:readPhoto",
        async (_event, employeeId: number) => {
            const row = getDb().prepare(`
                SELECT profile_photo
                FROM employees
                WHERE id = ?
                LIMIT 1
            `).get(Number(employeeId)) as {
                profile_photo?: string | null;
            } | undefined;

            return {
                data_url:
                    readProfilePhotoDataUrl(
                        row?.profile_photo
                    ),
            };
        }
    );

    /* =======================================================
       CREATE
    ======================================================= */

    ipcMain.handle(
        "employees:create",
        async (_event, employee) => {

            return employeeService.create(employee);

        }
    );

    /* =======================================================
       UPDATE
    ======================================================= */

    ipcMain.handle(
        "employees:update",
        async (_event, id: number, employee) => {

            return employeeService.update(
                id,
                employee
            );

        }
    );

    /* =======================================================
       DELETE
    ======================================================= */

    ipcMain.handle(
        "employees:delete",
        async (_event, id: number) => {

            return employeeService.delete(id);

        }
    );

    /* =======================================================
       GET BY ID
    ======================================================= */

    ipcMain.handle(
        "employees:getById",
        async (_event, id: number) => {

            return employeeService.getById(id);

        }
    );
        /* =======================================================
       GET ALL
    ======================================================= */

    ipcMain.handle(
        "employees:list",
        async () => {

            return employeeService.getAll();

        }
    );

    /* =======================================================
       GET ACTIVE EMPLOYEES
    ======================================================= */

    ipcMain.handle(
        "employees:active",
        async () => {

            return employeeService.getActiveEmployees();

        }
    );

    /* =======================================================
       SEARCH
    ======================================================= */

    ipcMain.handle(
        "employees:search",
        async (_event, filters) => {

            return employeeService.search(filters);

        }
    );

    /* =======================================================
       FIND BY EMPLOYEE CODE
    ======================================================= */

    ipcMain.handle(
        "employees:findByCode",
        async (_event, employeeCode: string) => {

            return employeeService.findByCode(
                employeeCode
            );

        }
    );

    /* =======================================================
       FIND BY EMAIL
    ======================================================= */

    ipcMain.handle(
        "employees:findByEmail",
        async (_event, email: string) => {

            return employeeService.findByEmail(
                email
            );

        }
    );

    /* =======================================================
       FIND BY MOBILE
    ======================================================= */

    ipcMain.handle(
        "employees:findByMobile",
        async (_event, mobile: string) => {

            return employeeService.findByMobile(
                mobile
            );

        }
    );
        /* =======================================================
       FIND BY NID
    ======================================================= */

    ipcMain.handle(
        "employees:findByNid",
        async (_event, nid: string) => {

            return employeeService.findByNid(
                nid
            );

        }
    );

    /* =======================================================
       SALARY LEDGER
    ======================================================= */

    ipcMain.handle(
        "employees:salaryLedger",
        async (_event, employeeId: number) => {

            return employeeService.salaryLedger(
                employeeId
            );

        }
    );

    /* =======================================================
       ATTENDANCE
    ======================================================= */

    ipcMain.handle(
        "employees:attendance",
        async (_event, employeeId: number) => {

            return employeeService.attendance(
                employeeId
            );

        }
    );


    /* =======================================================
       DAILY ATTENDANCE UPDATE
    ======================================================= */

    ipcMain.handle(
        "employees:updateAttendance",
        async (
            _event,
            data
        ) => {

            return AttendanceV2Service
                .prototype
                .updateDailyAttendance(
                    Number(data.employeeId),
                    String(data.date),
                    String(data.status),
                    Number(data.workingHours ?? 0),
                    Number(data.overtimeHours ?? 0),
                    data.remarks ?? null,
                    data.userId ?? null
                );

        }
    );


    /* =======================================================
       EMPLOYEE SALARY PAYMENT IPC V1
    ======================================================= */


    ipcMain.handle(
        "employees:paySalary",
        async (
            _event,
            data
        ) => {

            return employeeService.paySalary(
                Number(data.employeeId),
                Number(data.amount),
                String(data.type),
                String(data.method),
                data.note ?? null,
                data.createdBy ?? null
            );

        }
    );


    ipcMain.handle(
        "employees:salaryPaymentHistory",
        async (
            _event,
            employeeId:number
        ) => {

            return employeeService.salaryPaymentHistory(
                employeeId
            );

        }
    );


    ipcMain.handle(
        "employees:salaryAdvanceBalance",
        async (
            _event,
            employeeId:number
        ) => {

            return employeeService.salaryAdvanceBalance(
                employeeId
            );

        }
    );

    /* =======================================================
       SALARY SUMMARY
    ======================================================= */

    ipcMain.handle(
        "employees:salarySummary",
        async (_event, employeeId: number) => {

            return employeeService.salarySummary(
                employeeId
            );

        }
    );

    /* =======================================================
       EMPLOYEE LEDGER
    ======================================================= */

    ipcMain.handle(
        "employees:ledger",
        async (_event, employeeId: number) => {

            return employeeService.ledger(
                employeeId
            );

        }
    );
        /* =======================================================
       TOTAL SALARY
    ======================================================= */

    ipcMain.handle(
        "employees:totalSalary",
        async () => {

            return employeeService.getTotalSalary();

        }
    );

    /* =======================================================
       TOTAL DUE
    ======================================================= */

    ipcMain.handle(
        "employees:totalDue",
        async () => {

            return employeeService.getTotalDue();

        }
    );

    /* =======================================================
       ACTIVE EMPLOYEE COUNT
    ======================================================= */

    ipcMain.handle(
        "employees:count",
        async () => {

            return employeeService.getActiveEmployeeCount();

        }
    );

    /* =======================================================
       EXISTS
    ======================================================= */

    ipcMain.handle(
        "employees:exists",
        async (_event, employeeId: number) => {

            return employeeService.exists(
                employeeId
            );

        }
    );


    /* ==========================================================
       EMPLOYEE DOCUMENT UPLOAD V1
    ========================================================== */

    ipcMain.handle(
        "employees:uploadDocument",
        async (
            _event,
            employeeId: number,
            fileName: string,
            data: Uint8Array
        ) => {

            if (
                !employeeService.exists(
                    employeeId
                )
            ) {

                throw new Error(
                    "Employee not found."
                );
            }


            const safeName =
                path
                    .basename(
                        String(
                            fileName
                            ||
                            "document"
                        )
                    )
                    .replace(
                        /[^a-zA-Z0-9._ -]/g,
                        "_"
                    );


            const directory =
                path.join(
                    app.getPath(
                        "userData"
                    ),
                    "employee-documents",
                    String(
                        employeeId
                    )
                );


            fs.mkdirSync(
                directory,
                {
                    recursive:
                        true,
                }
            );


            const target =
                path.join(
                    directory,
                    `${Date.now()}-${safeName}`
                );


            fs.writeFileSync(
                target,
                Buffer.from(
                    data
                )
            );


            employeeService.update(
                employeeId,
                {
                    document_name:
                        safeName,

                    document_path:
                        target,
                }
            );


            return {
                name:
                    safeName,

                path:
                    target,
            };
        }
    );



    /* =======================================================
       PAYROLL PREVIEW
    ======================================================= */

    ipcMain.handle(
        "employees:payrollPreview",
        async (
            _event,
            input
        ) => {

            return EmployeePayrollService.monthlyPreview(
                input
            );

        }
    );


    /* =======================================================
       FINALIZE PAYROLL
    ======================================================= */

    /* SPECTRA PAYROLL FINALIZE SUPER ADMIN BACKEND GUARD V1 */

    ipcMain.handle(
        "employees:payrollFinalize",
        async (
            _event,
            input
        ) => {

            /*
             * Security:
             * - Never trust created_by supplied by renderer.
             * - Resolve the authenticated actor from AuthService.
             * - Payroll finalization is Super Admin only.
             */

            const actor =
                getAuthenticatedUser();


            if (
                !actor
            ) {

                throw new Error(
                    "Authenticated user required."
                );

            }


            if (
                Number(
                    actor.role_id
                ) !==
                    1
            ) {

                throw new Error(
                    "Super Admin access required to finalize payroll."
                );

            }


            const actorId =
                Number(
                    actor.id
                );


            if (
                !Number.isInteger(
                    actorId
                )
                ||
                actorId <=
                    0
            ) {

                throw new Error(
                    "Authenticated Super Admin identity is invalid."
                );

            }


            const payload =
                input
                &&
                typeof input ===
                    "object"
                    ? input
                    : {};


            const result =
                await EmployeePayrollService.finalizeMonthly({
                    ...payload,

                    created_by:
                        actorId,
                });


            TransactionBackupService.enqueue(
                "PAYROLL_FINALIZED"
            );


            return result;

        }
    );


    /* =======================================================
       BULK FINALIZE PAYROLL
    ======================================================= */

    /* SPECTRA PAYROLL BULK FINALIZE SUPER ADMIN IPC V1 */

    ipcMain.handle(
        "employees:payrollBulkFinalize",
        async (
            _event,
            input
        ) => {

            const actor =
                getAuthenticatedUser();


            if (
                !actor
            ) {

                throw new Error(
                    "Authenticated user required."
                );

            }


            if (
                Number(
                    actor.role_id
                ) !==
                    1
            ) {

                throw new Error(
                    "Super Admin access required to bulk finalize payroll."
                );

            }


            const actorId =
                Number(
                    actor.id
                );


            if (
                !Number.isInteger(
                    actorId
                )
            ) {

                throw new Error(
                    "Authenticated Super Admin identity is invalid."
                );

            }


            if (
                actorId <=
                    0
            ) {

                throw new Error(
                    "Authenticated Super Admin identity is invalid."
                );

            }


            const payload =
                input
                &&
                typeof input ===
                    "object"
                    ? input
                    : {};


            if (
                !Array.isArray(
                    payload.employee_ids
                )
            ) {

                throw new Error(
                    "Employee IDs are required."
                );

            }


            const employeeIds:
                number[] =
                Array.from(
                    new Set<number>(
                        payload.employee_ids.map(
                            (
                                value:
                                    any
                            ):
                                number =>
                                Number(
                                    value
                                )
                        )
                    )
                );

            if (
                employeeIds.length ===
                    0
            ) {

                throw new Error(
                    "Select at least one employee."
                );

            }


            if (
                employeeIds.length >
                    250
            ) {

                throw new Error(
                    "Bulk payroll is limited to 250 employees at a time."
                );

            }


            for (
                const employeeId
                of employeeIds
            ) {

                if (
                    !Number.isInteger(
                        employeeId
                    )
                ) {

                    throw new Error(
                        "Invalid employee ID in bulk payroll."
                    );

                }


                if (
                    employeeId <=
                        0
                ) {

                    throw new Error(
                        "Invalid employee ID in bulk payroll."
                    );

                }

            }


            const results:
                any[] =
                [];


            for (
                const employeeId
                of employeeIds
            ) {

                let employee:
                    any =
                    null;


                try {

                    employee =
                        employeeService.getById(
                            employeeId
                        );


                    const snapshot:
                        any =
                        EmployeePayrollService.finalizeMonthly({
                            employee_id:
                                employeeId,

                            year:
                                Number(
                                    payload.year
                                ),

                            month:
                                Number(
                                    payload.month
                                ),

                            /*
                             * Bulk mode never applies one renderer-supplied
                             * manual deduction to every employee.
                             */
                            deduction:
                                0,

                            note:
                                typeof payload.note ===
                                    "string"
                                    ? payload.note.trim()
                                    : null,

                            created_by:
                                actorId,
                        });


                    results.push({
                        employee_id:
                            employeeId,

                        employee_code:
                            employee?.employee_code
                            ??
                            "",

                        full_name:
                            employee?.full_name
                            ??
                            "",

                        ok:
                            true,

                        snapshot_id:
                            Number(
                                snapshot?.id
                                ??
                                0
                            ),

                        error:
                            null,
                    });

                }
                catch (
                    cause
                ) {

                    results.push({
                        employee_id:
                            employeeId,

                        employee_code:
                            employee?.employee_code
                            ??
                            "",

                        full_name:
                            employee?.full_name
                            ??
                            "",

                        ok:
                            false,

                        snapshot_id:
                            null,

                        error:
                            cause instanceof Error
                                ? cause.message
                                : "Payroll could not be finalized.",
                    });

                }

            }


            const finalized =
                results.filter(
                    (
                        item
                    ) =>
                        item.ok
                ).length;


            if (
                finalized > 0
            ) {

                TransactionBackupService.enqueue(
                    "PAYROLL_FINALIZED"
                );

            }


            return {
                requested:
                    employeeIds.length,

                finalized,

                failed:
                    employeeIds.length -
                    finalized,

                results,
            };

        }
    );

    /* =======================================================
       SAVE FINALIZED PAYROLL PAYSLIP
    ======================================================= */

    /* SPECTRA PAYROLL PAYSLIP SAVE IPC V1 */

    ipcMain.handle(
        "employees:savePayrollPayslip",
        async (
            _event,
            input
        ) => {

            const actor =
                getAuthenticatedUser();


            if (
                !actor
            ) {

                throw new Error(
                    "Authenticated user required."
                );

            }


            const employeeId =
                Number(
                    input?.employee_id
                );


            const snapshotId =
                Number(
                    input?.snapshot_id
                );


            if (
                !Number.isInteger(
                    employeeId
                )
                ||
                employeeId <=
                    0
            ) {

                throw new Error(
                    "A valid employee is required for the payslip."
                );

            }


            if (
                !Number.isInteger(
                    snapshotId
                )
                ||
                snapshotId <=
                    0
            ) {

                throw new Error(
                    "A valid finalized payroll snapshot is required."
                );

            }


            const employee:
                any =
                employeeService.getById(
                    employeeId
                );


            if (
                !employee
            ) {

                throw new Error(
                    "Employee was not found."
                );

            }


            const history:
                any[] =
                EmployeePayrollService
                    .payrollHistory(
                        employeeId
                    );


            const snapshot =
                (
                    Array.isArray(
                        history
                    )
                        ? history
                        : []
                ).find(
                    (
                        item:
                            any
                    ) =>
                        Number(
                            item?.id
                        ) ===
                            snapshotId
                );


            if (
                !snapshot
            ) {

                throw new Error(
                    "Payroll snapshot was not found for this employee."
                );

            }


            if (
                String(
                    snapshot.status
                    ??
                    ""
                ).toLowerCase()
                !==
                "finalized"
            ) {

                throw new Error(
                    "Only finalized payroll can generate a payslip."
                );

            }


            return ReportExportService
                .savePayrollPayslip({

                    company_name:
                        "Spectra",

                    employee,

                    snapshot,

                });

        }
    );

    /* =======================================================
       PAYROLL HISTORY
    ======================================================= */

    ipcMain.handle(
        "employees:payrollHistory",
        async (
            _event,
            employeeId: number
        ) => {

            return EmployeePayrollService.payrollHistory(
                employeeId
            );

        }
    );


    /* =======================================================
       YEARLY BONUS SUMMARY / LEDGER
    ======================================================= */

    ipcMain.handle(
        "employees:yearlyBonusSummary",
        async (
            _event,
            input
        ) => {

            return EmployeePayrollService.yearlyBonusSummary(
                input
            );

        }
    );


    /* =======================================================
       YEARLY BONUS INSTALLMENT
    ======================================================= */

    ipcMain.handle(
        "employees:yearlyBonusInstallment",
        async (
            _event,
            input
        ) => {

            return EmployeePayrollService.addYearlyBonusInstallment(
                input
            );

        }
    );


}