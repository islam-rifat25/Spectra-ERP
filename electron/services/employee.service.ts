import {
    Employee,
    CreateEmployeeDto,
    UpdateEmployeeDto,
    EmployeeSearchFilters,
    EmployeeLedger,
    EmployeeSalarySummary
} from "../types/Employee";

import { EmployeeRepository } from "../repositories/EmployeeRepository";

export class EmployeeService {

    private readonly repository: EmployeeRepository;

    constructor() {
        this.repository = new EmployeeRepository();
    }

    private validateDateOfBirth(
        value: unknown
    ): void {

        const text = String(value ?? "").trim();

        if (!text) {
            return;
        }

        const [year, month, day] = text.split("-").map(Number);
        const parsed = new Date(year, month - 1, day);
        const now = new Date();
        const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;

        if (
            !/^\d{4}-\d{2}-\d{2}$/.test(text)
            || Number.isNaN(parsed.getTime())
            || parsed.getFullYear() !== year
            || parsed.getMonth() !== month - 1
            || parsed.getDate() !== day
            || text > today
        ) {
            throw new Error(
                "Date of birth must be a valid, non-future date."
            );
        }
    }

    /* ==========================================================
       CREATE EMPLOYEE
    ========================================================== */

    public create(
        employee: CreateEmployeeDto
    ): number {

        this.validateDateOfBirth(employee.date_of_birth);

        return this.repository.create(employee);

    }

    /* ==========================================================
       UPDATE EMPLOYEE
    ========================================================== */

    public update(
        id: number,
        employee: UpdateEmployeeDto
    ): boolean {

        if (
            Object.prototype.hasOwnProperty.call(
                employee,
                "date_of_birth"
            )
        ) {
            this.validateDateOfBirth(employee.date_of_birth);
        }

        if (!this.repository.exists(id)) {
            throw new Error("Employee not found.");
        }

        return this.repository.update(id, employee);

    }

    /* ==========================================================
       DELETE EMPLOYEE
    ========================================================== */

    public delete(
        id: number
    ): boolean {

        if (!this.repository.exists(id)) {
            throw new Error("Employee not found.");
        }

        return this.repository.delete(id);

    }

    /* ==========================================================
       GET EMPLOYEE BY ID
    ========================================================== */

    public getById(
        id: number
    ): Employee {

        const employee = this.repository.findById(id);

        if (!employee) {
            throw new Error("Employee not found.");
        }

        return employee;

    }
        /* ==========================================================
       GET ALL EMPLOYEES
    ========================================================== */

    public getAll(): Employee[] {

        return this.repository.findAll();

    }

    /* ==========================================================
       GET ACTIVE EMPLOYEES
    ========================================================== */

    public getActiveEmployees(): Employee[] {

        return this.repository.findActive();

    }

    /* ==========================================================
       SEARCH EMPLOYEES
    ========================================================== */

    public search(
        filters: EmployeeSearchFilters
    ): Employee[] {

        if (!filters.keyword) {
            return this.repository.findAll();
        }

        return this.repository.search(filters);

    }

    /* ==========================================================
       FIND BY EMPLOYEE CODE
    ========================================================== */

    public findByCode(
        employeeCode: string
    ): Employee {

        const employee = this.repository.findByCode(employeeCode);

        if (!employee) {
            throw new Error("Employee not found.");
        }

        return employee;

    }

    /* ==========================================================
       FIND BY EMAIL
    ========================================================== */

    public findByEmail(
        email: string
    ): Employee {

        const employee = this.repository.findByEmail(email);

        if (!employee) {
            throw new Error("Employee not found.");
        }

        return employee;

    }

    /* ==========================================================
       FIND BY MOBILE
    ========================================================== */

    public findByMobile(
        mobile: string
    ): Employee {

        const employee = this.repository.findByMobile(mobile);

        if (!employee) {
            throw new Error("Employee not found.");
        }

        return employee;

    }
        /* ==========================================================
       SALARY LEDGER
    ========================================================== */

    public salaryLedger(
        employeeId: number
    ): unknown[] {

        if (!this.repository.exists(employeeId)) {
            throw new Error("Employee not found.");
        }

        return this.repository.salaryLedger(employeeId);

    }


    /* ========================================================
       EMPLOYEE SALARY PAYMENT SERVICE V1
    ======================================================== */


    public paySalary(
        employeeId:number,
        amount:number,
        type:string,
        method:string,
        note:string|null,
        createdBy:number|null
    ) {

        if (
            !this.repository.exists(
                employeeId
            )
        ) {

            throw new Error(
                "Employee not found."
            );

        }


        const value =
            Number(
                amount
            );


        if (
            !Number.isFinite(value)
            ||
            value <= 0
        ) {

            throw new Error(
                "Payment amount must be greater than zero."
            );

        }


        if (
            ![
                "ADVANCE",
                "SALARY",
            ].includes(
                type
            )
        ) {

            throw new Error(
                "Invalid salary payment type."
            );

        }


        return this.repository.createSalaryPayment(
            employeeId,
            value,
            type,
            method,
            note,
            createdBy
        );

    }


    public salaryPaymentHistory(
        employeeId:number
    ) {

        if (
            !this.repository.exists(
                employeeId
            )
        ) {

            throw new Error(
                "Employee not found."
            );

        }


        return this.repository.salaryPaymentHistory(
            employeeId
        );

    }


    public salaryAdvanceBalance(
        employeeId:number
    ) {

        return this.repository.salaryAdvanceBalance(
            employeeId
        );

    }

    /* ==========================================================
       ATTENDANCE
    ========================================================== */

    public attendance(
        employeeId: number
    ): unknown[] {

        if (!this.repository.exists(employeeId)) {
            throw new Error("Employee not found.");
        }

        return this.repository.attendance(employeeId);

    }

    /* ==========================================================
       SALARY SUMMARY
    ========================================================== */

    public salarySummary(
        employeeId: number
    ): EmployeeSalarySummary {

        if (!this.repository.exists(employeeId)) {
            throw new Error("Employee not found.");
        }

        const summary =
            this.repository.summary(employeeId);

        return {

            total_salary:
                Number(summary?.total_salary ?? 0),

            total_paid:
                Number(summary?.total_paid ?? 0),

            total_due:
                Number(summary?.total_due ?? 0)

        };

    }

    /* ==========================================================
       EMPLOYEE LEDGER
    ========================================================== */

    public ledger(
        employeeId: number
    ): EmployeeLedger {

        if (!this.repository.exists(employeeId)) {
            throw new Error("Employee not found.");
        }

        return {

            salaries:
                this.repository.salaryLedger(employeeId),

            attendance:
                this.repository.attendance(employeeId),

            summary:
                this.salarySummary(employeeId)

        };

    }
        /* ==========================================================
       TOTAL SALARY
    ========================================================== */

    public getTotalSalary(): number {

        return this.repository.getTotalSalary();

    }

    /* ==========================================================
       TOTAL DUE SALARY
    ========================================================== */

    public getTotalDue(): number {

        return this.repository.getTotalDue();

    }

    /* ==========================================================
       ACTIVE EMPLOYEE COUNT
    ========================================================== */

    public getActiveEmployeeCount(): number {

        return this.repository.getActiveEmployees().length;

    }

    /* ==========================================================
       EMPLOYEE EXISTS
    ========================================================== */

    public exists(
        employeeId: number
    ): boolean {

        return this.repository.exists(employeeId);

    }

    /* ==========================================================
       FIND BY NID
    ========================================================== */

    public findByNid(
        nid: string
    ): Employee {

        const employee = this.repository.findByNid(nid);

        if (!employee) {
            throw new Error("Employee not found.");
        }

        return employee;

    }


}
