/* ============================================================
   SPECTRA EMPLOYEE FRONTEND SERVICE V1
============================================================ */

export interface Employee {

    id: number;

    employee_code: string;

    first_name: string;
    last_name: string | null;
    full_name: string;
    advance_balance?: string | number;

    father_name: string | null;
    mother_name: string | null;

    gender:
        | "Male"
        | "Female"
        | "Other";

    marital_status:
        | "Single"
        | "Married"
        | "Divorced"
        | "Widowed";

    date_of_birth: string | null;

    mobile: string;
    email: string | null;
    nid: string | null;

    emergency_contact_name: string | null;
    emergency_contact_number: string | null;

    document_name: string | null;
    document_path: string | null;

    department: string;
    designation: string;
    employment_type: string;

    joining_date: string;
    resign_date: string | null;

    basic_salary: number;
    overtime_rate: number;
    allowance: number;
    bonus: number;

    is_active:
        | boolean
        | number;

    created_by: number | null;
    updated_by: number | null;

    created_at: string;
    updated_at: string;
}


export type EmployeeInput =
    Omit<
        Employee,
        | "id"
        | "created_at"
        | "updated_at"
    >;


function api() {

    const employeeApi =
        window.api?.employees;


    if (!employeeApi) {

        throw new Error(
            "Employee API is unavailable. Restart Spectra ERP."
        );
    }


    return employeeApi;
}


export const EmployeeService = {


    async list(): Promise<Employee[]> {

        const result =
            await api().list();


        return Array.isArray(result)
            ? result
            : [];
    },


    async active(): Promise<Employee[]> {

        const result =
            await api().active();


        return Array.isArray(result)
            ? result
            : [];
    },


    async getById(
        id: number
    ): Promise<Employee> {

        return api().getById(
            id
        );
    },


    async create(
        data: EmployeeInput
    ): Promise<number> {

        return api().create(
            data
        );
    },


    async update(
        id: number,
        data: Partial<EmployeeInput>
    ): Promise<boolean> {

        return api().update(
            id,
            data
        );
    },


    async deactivate(
        id: number
    ): Promise<boolean> {

        return api().delete(
            id
        );
    },


    async search(
        filters: {
            keyword?: string;
            department?: string;
            designation?: string;
            employment_type?: string;
            is_active?: boolean;
        }
    ): Promise<Employee[]> {

        const result =
            await api().search(
                filters
            );


        return Array.isArray(result)
            ? result
            : [];
    },


    async salarySummary(
        employeeId: number
    ) {

        return api().salarySummary(
            employeeId
        );
    },



    /* ========================================================
       SPECTRA EMPLOYEE SALARY PAYMENT FRONTEND V1
    ======================================================== */


    async paySalary(
        data:any
    ) {

        return api().paySalary(
            data.employeeId,
            data.amount,
            data.type,
            data.method,
            data.note,
            data.createdBy
        );

    },


    async salaryPaymentHistory(
        employeeId:number
    ) {

        return api().salaryPaymentHistory(
            employeeId
        );

    },


    async salaryAdvanceBalance(
        employeeId:number
    ) {

        return api().salaryAdvanceBalance(
            employeeId
        );

    },

    async ledger(
        employeeId: number
    ) {

        return api().ledger(
            employeeId
        );
    },


    async attendance(
        employeeId: number
    ) {

        return api().attendance(
            employeeId
        );
    },


    async uploadDocument(
        employeeId: number,
        file: File
    ) {

        const bytes =
            new Uint8Array(
                await file.arrayBuffer()
            );


        return api().uploadDocument(
            employeeId,
            file.name,
            bytes
        );
    },


    async uploadPhoto(
        employeeId: number,
        file: File
    ): Promise<{ data_url?: string | null }> {
        const bytes = new Uint8Array(
            await file.arrayBuffer()
        );

        return api().uploadPhoto(
            employeeId,
            file.name,
            bytes
        );
    },


    async readPhoto(
        employeeId: number
    ): Promise<{ data_url?: string | null }> {
        return api().readPhoto(employeeId);
    },


    /* SPECTRA EMPLOYEE PAYROLL FRONTEND V1 */

    async payrollPreview(
        input: {
            employee_id: number;
            year: number;
            month: number;
        }
    ) {

        return api().payrollPreview(
            input
        );
    },


    async payrollFinalize(
        input: {
            employee_id: number;
            year: number;
            month: number;
            deduction?: number;
            note?: string | null;
            created_by?: number | null;
        }
    ) {

        return api().payrollFinalize(
            input
        );
    },


    /* SPECTRA PAYROLL BULK FINALIZE FRONTEND V1 */

    async payrollBulkFinalize(
        input: {
            employee_ids: number[];
            year: number;
            month: number;
            note?: string | null;
        }
    ) {

        return api().payrollBulkFinalize(
            input
        );

    },

    /* SPECTRA PAYROLL PAYSLIP FRONTEND SERVICE V1 */

    async savePayrollPayslip(
        input: {
            employee_id:
                number;

            snapshot_id:
                number;
        }
    ) {

        return api()
            .savePayrollPayslip(
                input
            );

    },

    async payrollHistory(
        employeeId: number
    ) {

        return api().payrollHistory(
            employeeId
        );
    },


    async yearlyBonusSummary(
        input: {
            employee_id: number;
            year: number;
        }
    ) {

        return api().yearlyBonusSummary(
            input
        );
    },


    async yearlyBonusInstallment(
        input: {
            employee_id: number;
            year: number;
            amount: number;
            payment_date?: string;
            note?: string | null;
            created_by?: number | null;
        }
    ) {

        return api().yearlyBonusInstallment(
            input
        );
    },

};
