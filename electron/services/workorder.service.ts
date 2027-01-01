import { WorkOrderRepository } from "../repositories/WorkOrderRepository";
import {
    Job,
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
    CreateJobProgressDto,
    JobSummary
} from "../types/WorkOrder";

/* ===========================================================
    WORK ORDER SERVICE  (Backend)
    All business logic for jobs/work orders.
    Called only from workorder.ipc.ts.
=========================================================== */

export interface JobFilters {
    search?:    string;
    status?:    string;
    priority?:  string;
    from?:      string;
    to?:        string;
}

export class WorkOrderService {

    private static repo = new WorkOrderRepository();

    /* ----------------------------------------------------------
        NEXT JOB NUMBER  e.g. JOB-0042
    ---------------------------------------------------------- */
    static nextNumber(): string {
        const jobs = this.repo.findAll();
        const count = jobs.length;
        return `JOB-${String(count + 1).padStart(4, "0")}`;
    }

    /* ----------------------------------------------------------
        CREATE
    ---------------------------------------------------------- */
    static create(job: CreateJobDto): number {
        return this.repo.create(job);
    }

    /* ----------------------------------------------------------
        LIST  (with customer + employee joins)
    ---------------------------------------------------------- */
    static list(filters?: JobFilters) {
        let jobs = this.repo.findAll();

        if (filters?.search) {
            const keyword = filters.search.toLowerCase();
            jobs = jobs.filter(j =>
    j.job_number.toLowerCase().includes(keyword) ||
    (j.order_by_name ?? "").toLowerCase().includes(keyword) ||
    (j.order_by_mobile ?? "").toLowerCase().includes(keyword) ||
    (j.remarks ?? "").toLowerCase().includes(keyword)
);
        }

        if (filters?.status) {
            jobs = jobs.filter(j => j.status === filters.status);
        }

        if (filters?.priority) {
            jobs = jobs.filter(j => j.priority === filters.priority);
        }

       if (filters) {

    const from = filters.from;
    const to = filters.to;

    if (from) {
        jobs = jobs.filter(
            j => j.order_date >= from
        );
    }

    if (to) {
        jobs = jobs.filter(
            j => j.order_date <= to
        );
    }

}

        return jobs;
    }

    /* ----------------------------------------------------------
        GET ONE
    ---------------------------------------------------------- */
    static getById(id: number): Job | null {
        return this.repo.findById(id) ?? null;
    }

    /* ----------------------------------------------------------
        GET BY ID WITH ITEMS
    ---------------------------------------------------------- */
    static getByIdWithItems(id: number): {
        job: Job | null;
        items: JobItem[];
        assignments: JobAssignment[];
        materials: JobMaterial[];
        attachments: JobAttachment[];
        progress: JobProgress[];
    } {
        const job = this.repo.findById(id);
        return {
            job: job ?? null,
            items: this.repo.getJobItems(id),
            assignments: this.repo.getJobAssignments(id),
            materials: this.repo.getJobMaterials(id),
            attachments: this.repo.getJobAttachments(id),
            progress: this.repo.getJobProgress(id)
        };
    }

    /* ----------------------------------------------------------
        UPDATE
    ---------------------------------------------------------- */
    static update(id: number, job: UpdateJobDto): boolean {
        return this.repo.update(id, job);
    }

    /* ----------------------------------------------------------
        UPDATE STATUS ONLY
    ---------------------------------------------------------- */
    static updateStatus(id: number, status: Job["status"]): boolean {
        const extra: Partial<UpdateJobDto> = {};

        // auto-set completed_at when marking Completed
        if (status === "Completed") {
            extra.completed_at = new Date().toISOString().slice(0, 10);
        }

        return this.repo.update(id, { status, ...extra });
    }

    /* ----------------------------------------------------------
        DELETE
    ---------------------------------------------------------- */
    static delete(id: number): boolean {
        return this.repo.delete(id);
    }

    /* ----------------------------------------------------------
        SUMMARY STATS  (for page header cards)
    ---------------------------------------------------------- */
    static getSummary(): JobSummary {
        return this.repo.getSummary();
    }

    /* ----------------------------------------------------------
        FIND BY CUSTOMER
    ---------------------------------------------------------- */
    static findByCustomer(customerId: number): Job[] {
        return this.repo.findByCustomer(customerId);
    }

    /* ----------------------------------------------------------
        FIND BY STATUS
    ---------------------------------------------------------- */
    static findByStatus(status: Job["status"]): Job[] {
        return this.repo.findByStatus(status);
    }

    /* ----------------------------------------------------------
        FIND BY ASSIGNED TO
    ---------------------------------------------------------- */
    static findByAssignedTo(employeeId: number): Job[] {
        return this.repo.findByAssignedTo(employeeId);
    }

    /* ----------------------------------------------------------
        SEARCH
    ---------------------------------------------------------- */
    static search(keyword: string): Job[] {
        return this.repo.search(keyword);
    }

    /* ----------------------------------------------------------
        JOB ITEMS
    ---------------------------------------------------------- */
    static addJobItem(item: CreateJobItemDto): number {
        return this.repo.addJobItem(item);
    }

    static getJobItems(jobId: number): JobItem[] {
        return this.repo.getJobItems(jobId);
    }

    static deleteJobItem(id: number): boolean {
        return this.repo.deleteJobItem(id);
    }

    /* ----------------------------------------------------------
        JOB ASSIGNMENTS
    ---------------------------------------------------------- */
    static addJobAssignment(assignment: CreateJobAssignmentDto): number {
        return this.repo.addJobAssignment(assignment);
    }

    static getJobAssignments(jobId: number): JobAssignment[] {
        return this.repo.getJobAssignments(jobId);
    }

    static updateJobAssignment(id: number, data: Partial<CreateJobAssignmentDto>): boolean {
        return this.repo.updateJobAssignment(id, data);
    }

    static deleteJobAssignment(id: number): boolean {
        return this.repo.deleteJobAssignment(id);
    }

    /* ----------------------------------------------------------
        JOB MATERIALS
    ---------------------------------------------------------- */
    static addJobMaterial(material: CreateJobMaterialDto): number {
        return this.repo.addJobMaterial(material);
    }

    static getJobMaterials(jobId: number): JobMaterial[] {
        return this.repo.getJobMaterials(jobId);
    }

    static updateJobMaterial(id: number, data: Partial<CreateJobMaterialDto>): boolean {
        return this.repo.updateJobMaterial(id, data);
    }

    static deleteJobMaterial(id: number): boolean {
        return this.repo.deleteJobMaterial(id);
    }

    /* ----------------------------------------------------------
        JOB ATTACHMENTS
    ---------------------------------------------------------- */
    static addJobAttachment(attachment: CreateJobAttachmentDto): number {
        return this.repo.addJobAttachment(attachment);
    }

    static getJobAttachments(jobId: number): JobAttachment[] {
        return this.repo.getJobAttachments(jobId);
    }

    static deleteJobAttachment(id: number): boolean {
        return this.repo.deleteJobAttachment(id);
    }

    /* ----------------------------------------------------------
        JOB PROGRESS
    ---------------------------------------------------------- */
    static addJobProgress(progress: CreateJobProgressDto): number {
        return this.repo.addJobProgress(progress);
    }

    static getJobProgress(jobId: number): JobProgress[] {
        return this.repo.getJobProgress(jobId);
    }

    static updateJobProgress(id: number, data: Partial<CreateJobProgressDto>): boolean {
        return this.repo.updateJobProgress(id, data);
    }

    static deleteJobProgress(id: number): boolean {
        return this.repo.deleteJobProgress(id);
    }

}
