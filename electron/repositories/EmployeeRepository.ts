import { BaseRepository } from "./BaseRepository";

import {
    Employee,
    CreateEmployeeDto,
    UpdateEmployeeDto,
    EmployeeSearchFilters,
} from "../types/Employee";


/* ============================================================
   SPECTRA EMPLOYEE REPOSITORY MODERN V1
============================================================ */

export class EmployeeRepository extends BaseRepository {


    create(
        employee: CreateEmployeeDto
    ): number {

        const result =
            this.execute(
                `
                INSERT INTO employees
                (
                    employee_code,
                    first_name,
                    last_name,
                    full_name,
                    father_name,
                    mother_name,
                    gender,
                    marital_status,
                    date_of_birth,
                    mobile,
                    email,
                    nid,
                    emergency_contact_name,
                    emergency_contact_number,
                    document_name,
                    document_path,
                    department,
                    designation,
                    employment_type,
                    joining_date,
                    resign_date,
                    basic_salary,
                    overtime_rate,
                    allowance,
                    bonus,
                    advance_balance,
                    is_active,
                    created_by,
                    updated_by
                )
                VALUES
                (
                    ?,?,?,?,?,?,?,
                    ?,?,?,?,?,?,?,
                    ?,?,?,?,?,?,?,
                    ?,?,?,?,?,?,?,
                    ?
                )
                `,
                [
                    employee.employee_code,
                    employee.first_name,
                    employee.last_name ?? null,
                    employee.full_name,
                    employee.father_name ?? null,
                    employee.mother_name ?? null,

                    employee.gender,
                    employee.marital_status,
                    employee.date_of_birth ?? null,
                    employee.mobile,
                    employee.email ?? null,
                    employee.nid ?? null,

                    employee.emergency_contact_name ?? null,
                    employee.emergency_contact_number ?? null,
                    employee.document_name ?? null,
                    employee.document_path ?? null,

                    employee.department,
                    employee.designation,
                    employee.employment_type,
                    employee.joining_date,
                    employee.resign_date ?? null,
                    Number(employee.basic_salary ?? 0),
                    Number(employee.overtime_rate ?? 0),

                    Number(employee.allowance ?? 0),
                    Number(employee.bonus ?? 0),
                    Number(employee.advance_balance ?? 0),
                    employee.is_active === false ? 0 : 1,

                    employee.created_by ?? null,
                    employee.updated_by ?? null,
                ]
            );;


        return Number(
            result.lastInsertRowid
        );
    }


    update(
        id: number,
        employee: UpdateEmployeeDto
    ): boolean {

        const source =
            employee as Record<
                string,
                unknown
            >;


        const allowedFields = [
            "employee_code",
            "first_name",
            "last_name",
            "full_name",
            "father_name",
            "mother_name",
            "gender",
            "marital_status",
            "date_of_birth",
            "mobile",
            "email",
            "nid",
            "emergency_contact_name",
            "emergency_contact_number",
            "document_name",
            "document_path",
            "department",
            "designation",
            "employment_type",
            "joining_date",
            "resign_date",
            "basic_salary",
            "overtime_rate",
            "allowance",
            "bonus",
            "advance_balance",
            "is_active",
            "updated_by",
        ];


        const assignments: string[] =
            [];

        const values: unknown[] =
            [];


        for (
            const field
            of allowedFields
        ) {

            if (
                !Object.prototype
                    .hasOwnProperty
                    .call(
                        source,
                        field
                    )
            ) {

                continue;
            }


            let value =
                source[field];


            if (
                value ===
                undefined
            ) {

                continue;
            }


            if (
                field ===
                "is_active"
            ) {

                value =
                    value
                        ? 1
                        : 0;
            }


            assignments.push(
                `${field} = ?`
            );

            values.push(
                value
            );
        }


        if (
            assignments.length ===
            0
        ) {

            return false;
        }


        assignments.push(
            "updated_at = datetime('now')"
        );

        values.push(
            id
        );


        const result =
            this.execute(
                `
                UPDATE employees
                SET
                    ${assignments.join(",\n                    ")}
                WHERE id = ?
                `,
                values
            );


        return result.changes >
            0;
    }


    delete(
        id: number
    ): boolean {

        const result =
            this.execute(
                `
                UPDATE employees
                SET
                    is_active = 0,
                    updated_at = datetime('now')
                WHERE id = ?
                `,
                [
                    id,
                ]
            );


        return result.changes >
            0;
    }


    findById(
        id: number
    ): Employee | undefined {

        return (
            this.queryOne<Employee>(
                `
                SELECT *
                FROM employees
                WHERE id = ?
                `,
                [
                    id,
                ]
            )
            ||
            undefined
        );
    }


    findAll(): Employee[] {

        return this.queryAll<Employee>(
            `
            SELECT *
            FROM employees
            ORDER BY id DESC
            `
        );
    }


    findActive(): Employee[] {

        return this.queryAll<Employee>(
            `
            SELECT *
            FROM employees
            WHERE is_active = 1
            ORDER BY id DESC
            `
        );
    }


    search(
        filters: EmployeeSearchFilters
    ): Employee[] {

        let sql =
            `
            SELECT *
            FROM employees
            WHERE 1 = 1
            `;


        const params: unknown[] =
            [];


        if (
            filters.keyword
        ) {

            const key =
                `%${filters.keyword}%`;


            sql +=
                `
                AND (
                    full_name LIKE ?
                    OR first_name LIKE ?
                    OR COALESCE(last_name, '') LIKE ?
                    OR mobile LIKE ?
                    OR employee_code LIKE ?
                    OR COALESCE(email, '') LIKE ?
                    OR COALESCE(nid, '') LIKE ?
                    OR department LIKE ?
                    OR designation LIKE ?
                )
                `;


            params.push(
                key,
                key,
                key,
                key,
                key,
                key,
                key,
                key,
                key
            );
        }


        if (
            filters.department
        ) {

            sql +=
                ` AND department = ? `;

            params.push(
                filters.department
            );
        }


        if (
            filters.designation
        ) {

            sql +=
                ` AND designation = ? `;

            params.push(
                filters.designation
            );
        }


        if (
            filters.employment_type
        ) {

            sql +=
                ` AND employment_type = ? `;

            params.push(
                filters.employment_type
            );
        }


        if (
            filters.is_active !==
            undefined
        ) {

            sql +=
                ` AND is_active = ? `;

            params.push(
                filters.is_active
                    ? 1
                    : 0
            );
        }


        sql +=
            ` ORDER BY id DESC `;


        return this.queryAll<Employee>(
            sql,
            params
        );
    }


    findByCode(
        code: string
    ): Employee | undefined {

        return (
            this.queryOne<Employee>(
                `
                SELECT *
                FROM employees
                WHERE employee_code = ?
                `,
                [
                    code,
                ]
            )
            ||
            undefined
        );
    }


    findByEmail(
        email: string
    ): Employee | undefined {

        return (
            this.queryOne<Employee>(
                `
                SELECT *
                FROM employees
                WHERE email = ?
                `,
                [
                    email,
                ]
            )
            ||
            undefined
        );
    }


    findByMobile(
        mobile: string
    ): Employee | undefined {

        return (
            this.queryOne<Employee>(
                `
                SELECT *
                FROM employees
                WHERE mobile = ?
                `,
                [
                    mobile,
                ]
            )
            ||
            undefined
        );
    }


    findByNid(
        nid: string
    ): Employee | undefined {

        return (
            this.queryOne<Employee>(
                `
                SELECT *
                FROM employees
                WHERE nid = ?
                `,
                [
                    nid,
                ]
            )
            ||
            undefined
        );
    }


    salaryLedger(
        id: number
    ) {

        return this.queryAll(
            `
            SELECT *
            FROM employee_payments
            WHERE employee_id = ?
            ORDER BY id DESC
            `,
            [
                id,
            ]
        );
    }



    /* ============================================================
       EMPLOYEE SALARY PAYMENT LEDGER V1
    ============================================================ */


    createSalaryPayment(
        employeeId:number,
        amount:number,
        type:string,
        method:string,
        note:string|null,
        createdBy:number|null
    ) {

        const result =
            this.execute(
                `
                INSERT INTO employee_salary_transactions
                (
                    employee_id,
                    amount,
                    transaction_type,
                    payment_method,
                    note,
                    transaction_date,
                    created_by
                )
                VALUES
                (
                    ?,?,?,?,?,date('now'),?
                )
                `,
                [
                    employeeId,
                    amount,
                    type,
                    method,
                    note,
                    createdBy,
                ]
            );


        return Number(
            result.lastInsertRowid
        );

    }


    salaryPaymentHistory(
        employeeId:number
    ) {

        return this.queryAll(
            `
            SELECT *
            FROM employee_salary_transactions

            WHERE employee_id = ?

            ORDER BY id DESC
            `,
            [
                employeeId,
            ]
        );

    }


    salaryAdvanceBalance(
        employeeId:number
    ) {

        const row =
            this.queryOne<{
                balance:number;
            }>(
                `
                SELECT

                COALESCE(
                    SUM(
                        amount
                    ),
                    0
                ) AS balance

                FROM employee_salary_transactions

                WHERE employee_id = ?

                AND transaction_type = 'ADVANCE'

                `,
                [
                    employeeId,
                ]
            );


        return Number(
            row?.balance
            ??
            0
        );

    }

    attendance(
        id: number
    ) {

        return this.queryAll(
            `
            SELECT *
            FROM attendance
            WHERE employee_id = ?
            ORDER BY id DESC
            `,
            [
                id,
            ]
        );
    }


    summary(
        id: number
    ) {

        const row =
            this.queryOne<{
                total_paid: number;
            }>(
                `
                SELECT
                    COALESCE(
                        SUM(amount),
                        0
                    ) AS total_paid
                FROM employee_payments
                WHERE employee_id = ?
                `,
                [
                    id,
                ]
            );


        return {
            total_salary:
                0,

            total_paid:
                Number(
                    row?.total_paid
                    ??
                    0
                ),

            total_due:
                0,
        };
    }


    getTotalDue(): number {

        return 0;
    }


    exists(
        id: number
    ): boolean {

        const row =
            this.queryOne<{
                id: number;
            }>(
                `
                SELECT id
                FROM employees
                WHERE id = ?
                `,
                [
                    id,
                ]
            );


        return Boolean(
            row
        );
    }


    getActiveEmployees(): Employee[] {

        return this.findActive();
    }


    getTotalSalary(): number {

        const row =
            this.queryOne<{
                total: number;
            }>(
                `
                SELECT
                    COALESCE(
                        SUM(basic_salary),
                        0
                    ) AS total
                FROM employees
                WHERE is_active = 1
                `
            );


        return Number(
            row?.total
            ??
            0
        );
    }

}
