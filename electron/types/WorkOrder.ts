/* ===========================================================
   WORK ORDER (Jobs)
=========================================================== */

export interface Job {

    id: number;

    job_number: string;

    invoice_id: number;

    customer_id: number;

    order_by_name: string | null;

    order_by_mobile: string | null;

    order_date: string;

    delivery_date: string | null;

    completed_at: string | null;

    priority:
        | "Low"
        | "Medium"
        | "High"
        | "Urgent";

    status:
        | "Pending"
        | "Running"
        | "Completed"
        | "Delivered"
        | "Cancelled";

    remarks: string | null;

    created_by: number | null;

    created_at: string;

    updated_at: string;

}

/* ===========================================================
   JOB ITEMS
=========================================================== */

export interface JobItem {

    id: number;

    job_id: number;

    description: string;

    quantity: number;

    unit: string | null;

    unit_price: number;

    discount: number;

    amount: number;

    remarks: string | null;

    created_at: string;

}

/* ===========================================================
   JOB ASSIGNMENTS
=========================================================== */

export interface JobAssignment {

    id: number;

    job_id: number;

    employee_id: number;

    role:
        | "Designer"
        | "Operator"
        | "Supervisor"
        | "Quality Inspector";

    assigned_date: string;

    start_time: string | null;

    end_time: string | null;

    hours_worked: number;

    status:
        | "Assigned"
        | "In Progress"
        | "Completed"
        | "Cancelled";

    notes: string | null;

    created_at: string;

}

/* ===========================================================
   JOB MATERIALS
=========================================================== */

export interface JobMaterial {

    id: number;

    job_id: number;

    material_name: string;

    material_type: string | null;

    quantity_required: number;

    quantity_used: number;

    unit: string | null;

    unit_cost: number;

    total_cost: number;

    source: string | null;

    status:
        | "Pending"
        | "Ordered"
        | "Received"
        | "In Use"
        | "Completed";

    notes: string | null;

    created_at: string;

}

/* ===========================================================
   JOB ATTACHMENTS
=========================================================== */

export interface JobAttachment {

    id: number;

    job_id: number;

    file_name: string;

    file_path: string;

    file_type: string | null;

    file_size: number;

    uploaded_by: number | null;

    description: string | null;

    created_at: string;

}

/* ===========================================================
   JOB PROGRESS
=========================================================== */

export interface JobProgress {

    id: number;

    job_id: number;

    stage: string;

    status:
        | "Not Started"
        | "In Progress"
        | "Completed"
        | "On Hold";

    progress_percentage: number;

    start_date: string | null;

    end_date: string | null;

    notes: string | null;

    created_by: number | null;

    created_at: string;

}

/* ===========================================================
   DTO
=========================================================== */

export type CreateJobDto = Omit<
    Job,
    | "id"
    | "created_at"
    | "updated_at"
>;

export type UpdateJobDto = Partial<CreateJobDto>;

export type CreateJobItemDto = Omit<
    JobItem,
    "id"
    | "created_at"
>;

export type CreateJobAssignmentDto = Omit<
    JobAssignment,
    "id"
    | "created_at"
>;

export type CreateJobMaterialDto = Omit<
    JobMaterial,
    "id"
    | "created_at"
>;

export type CreateJobAttachmentDto = Omit<
    JobAttachment,
    "id"
    | "created_at"
>;

export type CreateJobProgressDto = Omit<
    JobProgress,
    "id"
    | "created_at"
>;

/* ===========================================================
   JOB SUMMARY
=========================================================== */

export interface JobSummary {

    total_orders: number;

    pending: number;

    running: number;

    completed: number;

    delivered: number;

    cancelled: number;


}

