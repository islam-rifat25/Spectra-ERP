export interface Employee {

    id:number;

    employee_code:string;

    first_name:string;

    last_name:string | null;

    full_name:string;

    father_name:string | null;

    mother_name:string | null;

    gender:
    | "Male"
    | "Female"
    | "Other";


    marital_status:
    | "Single"
    | "Married"
    | "Divorced"
    | "Widowed";

    date_of_birth:string | null;


    mobile:string;

    email:string | null;

    nid:string | null;

    emergency_contact_name:string | null;

    emergency_contact_number:string | null;

    document_name:string | null;

    document_path:string | null;


    department:string;

    designation:string;

    employment_type:string;


    joining_date:string;

    resign_date:string | null;


    basic_salary:number;

    overtime_rate:number;

    allowance:number;

    bonus:number;

    advance_balance:number;


    is_active:boolean;


    created_by:number | null;

    updated_by:number | null;


    created_at:string;

    updated_at:string;

}



export type CreateEmployeeDto =
Omit<
Employee,
"id" |
"created_at" |
"updated_at"
>;



export type UpdateEmployeeDto =
Partial<CreateEmployeeDto>;



export interface EmployeeSearchFilters {

    keyword?:string;

    department?:string;

    designation?:string;

    employment_type?:string;

    is_active?:boolean;

}

export interface EmployeeSalarySummary {

    total_salary:number;

    total_paid:number;

    total_due:number;

}


export interface EmployeeLedger {

    salaries:unknown[];

    attendance:unknown[];

    summary:EmployeeSalarySummary;

}
