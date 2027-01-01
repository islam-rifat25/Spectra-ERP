import { BaseRepository } from "./BaseRepository";

import {
    Job,
    JobSummary,
    CreateJobDto,
    UpdateJobDto,
    JobItem,
    CreateJobItemDto,
    JobAssignment,
    CreateJobAssignmentDto,
    JobMaterial,
    CreateJobMaterialDto,
    JobAttachment,
    CreateJobAttachmentDto,
    JobProgress,
    CreateJobProgressDto
} from "../types/WorkOrder";

export class WorkOrderRepository extends BaseRepository {

    /* ==========================================================
       CREATE JOB
    ========================================================== */
public create(job: CreateJobDto): number {

    const sql = `
        INSERT INTO jobs (
            job_number,
            invoice_id,
            customer_id,
            order_by_name,
            order_by_mobile,
            order_date,
            delivery_date,
            completed_at,
            priority,
            status,
            remarks,
            created_by,
            created_at,
            updated_at
        )
        VALUES (
            ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?,
            datetime('now'),
            datetime('now')
        )
    `;

    const result = this.execute(sql, [
        job.job_number,
        job.invoice_id,
        job.customer_id,
        job.order_by_name ?? null,
        job.order_by_mobile ?? null,
        job.order_date,
        job.delivery_date ?? null,
        job.completed_at ?? null,
        job.priority,
        job.status,
        job.remarks ?? null,
        job.created_by ?? null
    ]);

    return Number(result.lastInsertRowid);
}
    /* ==========================================================
       UPDATE JOB
    ========================================================== */

    public update(
    id: number,
    job: UpdateJobDto
): boolean {

    const fields: string[] = [];
    const values: any[] = [];

    if (job.invoice_id !== undefined) {
        fields.push("invoice_id = ?");
        values.push(job.invoice_id);
    }

    if (job.customer_id !== undefined) {
        fields.push("customer_id = ?");
        values.push(job.customer_id);
    }

    if (job.order_by_name !== undefined) {
        fields.push("order_by_name = ?");
        values.push(job.order_by_name);
    }

    if (job.order_by_mobile !== undefined) {
        fields.push("order_by_mobile = ?");
        values.push(job.order_by_mobile);
    }

    if (job.order_date !== undefined) {
        fields.push("order_date = ?");
        values.push(job.order_date);
    }

    if (job.delivery_date !== undefined) {
        fields.push("delivery_date = ?");
        values.push(job.delivery_date);
    }

    if (job.completed_at !== undefined) {
        fields.push("completed_at = ?");
        values.push(job.completed_at);
    }

    if (job.priority !== undefined) {
        fields.push("priority = ?");
        values.push(job.priority);
    }

    if (job.status !== undefined) {
        fields.push("status = ?");
        values.push(job.status);
    }

    if (job.remarks !== undefined) {
        fields.push("remarks = ?");
        values.push(job.remarks);
    }

    if (fields.length === 0) {
        return false;
    }

    fields.push("updated_at = datetime('now')");

    values.push(id);

    const sql = `UPDATE jobs SET ${fields.join(", ")} WHERE id = ?`;

    const result = this.execute(sql, values);

    return result.changes > 0;
}
    /* ==========================================================
       DELETE JOB
    ========================================================== */

    public delete(
        id: number
    ): boolean {

        const result = this.execute(
            "DELETE FROM jobs WHERE id = ?",
            [id]
        );

        return result.changes > 0;

    }

    /* ==========================================================
       FIND BY ID
    ========================================================== */

    public findById(
        id: number
    ): Job | undefined {

        return this.queryOne<Job>(
            "SELECT * FROM jobs WHERE id = ? LIMIT 1",
            [id]
        );

    }

    /* ==========================================================
       FIND ALL
    ========================================================== */

    public findAll(): Job[] {

        return this.queryAll<Job>(
            "SELECT * FROM jobs ORDER BY created_at DESC"
        );

    }

    /* ==========================================================
       FIND BY JOB NUMBER
    ========================================================== */

    public findByJobNumber(
        jobNumber: string
    ): Job | undefined {

        return this.queryOne<Job>(
            "SELECT * FROM jobs WHERE job_number = ? LIMIT 1",
            [jobNumber]
        );

    }

    /* ==========================================================
       FIND BY CUSTOMER
    ========================================================== */

    public findByCustomer(
        customerId: number
    ): Job[] {

        return this.queryAll<Job>(
            "SELECT * FROM jobs WHERE customer_id = ? ORDER BY created_at DESC",
            [customerId]
        );

    }

    /* ==========================================================
       FIND BY STATUS
    ========================================================== */

    public findByStatus(
        status: Job["status"]
    ): Job[] {

        return this.queryAll<Job>(
            "SELECT * FROM jobs WHERE status = ? ORDER BY created_at DESC",
            [status]
        );

    }

    /* ==========================================================
       FIND BY ASSIGNED TO (DESIGNER OR OPERATOR)
    ========================================================== */

    public findByAssignedTo(employeeId: number): Job[] {

    return this.queryAll<Job>(
        `
        SELECT DISTINCT j.*
        FROM jobs j
        INNER JOIN job_assignments ja
            ON ja.job_id = j.id
        WHERE ja.employee_id = ?
        ORDER BY j.created_at DESC
        `,
        [employeeId]
    );

}

    /* ==========================================================
       SEARCH
    ========================================================== */

  public search(
    keyword: string
): Job[] {

    const value = `%${keyword}%`;

    return this.queryAll<Job>(
        `
        SELECT *
        FROM jobs
        WHERE job_number LIKE ?
           OR order_by_name LIKE ?
           OR order_by_mobile LIKE ?
           OR remarks LIKE ?
        ORDER BY created_at DESC
        `,
        [
            value,
            value,
            value,
            value
        ]
    );

}

    /* ==========================================================
       CHECK EXISTS
    ========================================================== */

    public existsById(
        id: number
    ): boolean {

        return super.existsQuery(
            "SELECT id FROM jobs WHERE id = ?",
            [id]
        );

    }

    /* ==========================================================
       GET SUMMARY
    ========================================================== */

  public getSummary(): JobSummary {

    const result = this.queryOne<JobSummary>(
        `
        SELECT
            COUNT(*) AS total_orders,
            SUM(CASE WHEN status = 'Pending' THEN 1 ELSE 0 END) AS pending,
            SUM(CASE WHEN status = 'Running' THEN 1 ELSE 0 END) AS running,
            SUM(CASE WHEN status = 'Completed' THEN 1 ELSE 0 END) AS completed,
            SUM(CASE WHEN status = 'Delivered' THEN 1 ELSE 0 END) AS delivered,
            SUM(CASE WHEN status = 'Cancelled' THEN 1 ELSE 0 END) AS cancelled
        FROM jobs
        `
    );

    return {
        total_orders: result?.total_orders ?? 0,
        pending: result?.pending ?? 0,
        running: result?.running ?? 0,
        completed: result?.completed ?? 0,
        delivered: result?.delivered ?? 0,
        cancelled: result?.cancelled ?? 0
    };

}

    /* ==========================================================
       JOB ITEMS
    ========================================================== */

    public addJobItem(item: CreateJobItemDto): number {
        const sql = `
            INSERT INTO job_items (
                job_id, description, quantity, unit, unit_price, discount, amount, remarks, created_at
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
        `;
        const result = this.execute(sql, [
            item.job_id,
            item.description,
            item.quantity ?? 1,
            item.unit ?? null,
            item.unit_price ?? 0,
            item.discount ?? 0,
            item.amount ?? 0,
            item.remarks ?? null
        ]);
        return Number(result.lastInsertRowid);
    }

    public getJobItems(jobId: number): JobItem[] {
        return this.queryAll<JobItem>(
            "SELECT * FROM job_items WHERE job_id = ? ORDER BY id",
            [jobId]
        );
    }

    public deleteJobItem(id: number): boolean {
        const result = this.execute("DELETE FROM job_items WHERE id = ?", [id]);
        return result.changes > 0;
    }

    /* ==========================================================
       JOB ASSIGNMENTS
    ========================================================== */

    public addJobAssignment(assignment: CreateJobAssignmentDto): number {
        const sql = `
            INSERT INTO job_assignments (
                job_id, employee_id, role, assigned_date, start_time, end_time, hours_worked, status, notes, created_at
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
        `;
        const result = this.execute(sql, [
            assignment.job_id,
            assignment.employee_id,
            assignment.role ?? "Operator",
            assignment.assigned_date,
            assignment.start_time ?? null,
            assignment.end_time ?? null,
            assignment.hours_worked ?? 0,
            assignment.status ?? "Assigned",
            assignment.notes ?? null
        ]);
        return Number(result.lastInsertRowid);
    }

    public getJobAssignments(jobId: number): JobAssignment[] {
        return this.queryAll<JobAssignment>(
            "SELECT * FROM job_assignments WHERE job_id = ? ORDER BY assigned_date DESC",
            [jobId]
        );
    }

    public updateJobAssignment(id: number, data: Partial<CreateJobAssignmentDto>): boolean {
        const fields: string[] = [];
        const values: any[] = [];

        if (data.employee_id !== undefined) { fields.push("employee_id = ?"); values.push(data.employee_id); }
        if (data.role !== undefined) { fields.push("role = ?"); values.push(data.role); }
        if (data.start_time !== undefined) { fields.push("start_time = ?"); values.push(data.start_time); }
        if (data.end_time !== undefined) { fields.push("end_time = ?"); values.push(data.end_time); }
        if (data.hours_worked !== undefined) { fields.push("hours_worked = ?"); values.push(data.hours_worked); }
        if (data.status !== undefined) { fields.push("status = ?"); values.push(data.status); }
        if (data.notes !== undefined) { fields.push("notes = ?"); values.push(data.notes); }

        if (fields.length === 0) return false;

        values.push(id);

        const sql = `UPDATE job_assignments SET ${fields.join(", ")} WHERE id = ?`;
        const result = this.execute(sql, values);
        return result.changes > 0;
    }

    public deleteJobAssignment(id: number): boolean {
        const result = this.execute("DELETE FROM job_assignments WHERE id = ?", [id]);
        return result.changes > 0;
    }

    /* ==========================================================
       JOB MATERIALS
    ========================================================== */

    public addJobMaterial(material: CreateJobMaterialDto): number {
        const sql = `
            INSERT INTO job_materials (
                job_id, material_name, material_type, quantity_required, quantity_used, unit, unit_cost, total_cost, source, status, notes, created_at
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
        `;
        const result = this.execute(sql, [
            material.job_id,
            material.material_name,
            material.material_type ?? null,
            material.quantity_required ?? 0,
            material.quantity_used ?? 0,
            material.unit ?? null,
            material.unit_cost ?? 0,
            material.total_cost ?? 0,
            material.source ?? null,
            material.status ?? "Pending",
            material.notes ?? null
        ]);
        return Number(result.lastInsertRowid);
    }

    public getJobMaterials(jobId: number): JobMaterial[] {
        return this.queryAll<JobMaterial>(
            "SELECT * FROM job_materials WHERE job_id = ? ORDER BY id",
            [jobId]
        );
    }

    public updateJobMaterial(id: number, data: Partial<CreateJobMaterialDto>): boolean {
        const fields: string[] = [];
        const values: any[] = [];

        if (data.material_name !== undefined) { fields.push("material_name = ?"); values.push(data.material_name); }
        if (data.material_type !== undefined) { fields.push("material_type = ?"); values.push(data.material_type); }
        if (data.quantity_required !== undefined) { fields.push("quantity_required = ?"); values.push(data.quantity_required); }
        if (data.quantity_used !== undefined) { fields.push("quantity_used = ?"); values.push(data.quantity_used); }
        if (data.unit !== undefined) { fields.push("unit = ?"); values.push(data.unit); }
        if (data.unit_cost !== undefined) { fields.push("unit_cost = ?"); values.push(data.unit_cost); }
        if (data.total_cost !== undefined) { fields.push("total_cost = ?"); values.push(data.total_cost); }
        if (data.source !== undefined) { fields.push("source = ?"); values.push(data.source); }
        if (data.status !== undefined) { fields.push("status = ?"); values.push(data.status); }
        if (data.notes !== undefined) { fields.push("notes = ?"); values.push(data.notes); }

        if (fields.length === 0) return false;

        values.push(id);

        const sql = `UPDATE job_materials SET ${fields.join(", ")} WHERE id = ?`;
        const result = this.execute(sql, values);
        return result.changes > 0;
    }

    public deleteJobMaterial(id: number): boolean {
        const result = this.execute("DELETE FROM job_materials WHERE id = ?", [id]);
        return result.changes > 0;
    }

    /* ==========================================================
       JOB ATTACHMENTS
    ========================================================== */

    public addJobAttachment(attachment: CreateJobAttachmentDto): number {
        const sql = `
            INSERT INTO job_attachments (
                job_id, file_name, file_path, file_type, file_size, uploaded_by, description, created_at
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, datetime('now'))
        `;
        const result = this.execute(sql, [
            attachment.job_id,
            attachment.file_name,
            attachment.file_path,
            attachment.file_type ?? null,
            attachment.file_size ?? 0,
            attachment.uploaded_by ?? null,
            attachment.description ?? null
        ]);
        return Number(result.lastInsertRowid);
    }

    public getJobAttachments(jobId: number): JobAttachment[] {
        return this.queryAll<JobAttachment>(
            "SELECT * FROM job_attachments WHERE job_id = ? ORDER BY created_at DESC",
            [jobId]
        );
    }

    public deleteJobAttachment(id: number): boolean {
        const result = this.execute("DELETE FROM job_attachments WHERE id = ?", [id]);
        return result.changes > 0;
    }

    /* ==========================================================
       JOB PROGRESS
    ========================================================== */

    public addJobProgress(progress: CreateJobProgressDto): number {
        const sql = `
            INSERT INTO job_progress (
                job_id, stage, status, progress_percentage, start_date, end_date, notes, created_by, created_at
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
        `;
        const result = this.execute(sql, [
            progress.job_id,
            progress.stage,
            progress.status ?? "Not Started",
            progress.progress_percentage ?? 0,
            progress.start_date ?? null,
            progress.end_date ?? null,
            progress.notes ?? null,
            progress.created_by ?? null
        ]);
        return Number(result.lastInsertRowid);
    }

    public getJobProgress(jobId: number): JobProgress[] {
        return this.queryAll<JobProgress>(
            "SELECT * FROM job_progress WHERE job_id = ? ORDER BY created_at DESC",
            [jobId]
        );
    }

    public updateJobProgress(id: number, data: Partial<CreateJobProgressDto>): boolean {
        const fields: string[] = [];
        const values: any[] = [];

        if (data.stage !== undefined) { fields.push("stage = ?"); values.push(data.stage); }
        if (data.status !== undefined) { fields.push("status = ?"); values.push(data.status); }
        if (data.progress_percentage !== undefined) { fields.push("progress_percentage = ?"); values.push(data.progress_percentage); }
        if (data.start_date !== undefined) { fields.push("start_date = ?"); values.push(data.start_date); }
        if (data.end_date !== undefined) { fields.push("end_date = ?"); values.push(data.end_date); }
        if (data.notes !== undefined) { fields.push("notes = ?"); values.push(data.notes); }

        if (fields.length === 0) return false;

        values.push(id);

        const sql = `UPDATE job_progress SET ${fields.join(", ")} WHERE id = ?`;
        const result = this.execute(sql, values);
        return result.changes > 0;
    }

    public deleteJobProgress(id: number): boolean {
        const result = this.execute("DELETE FROM job_progress WHERE id = ?", [id]);
        return result.changes > 0;
    }

}

