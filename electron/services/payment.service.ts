import { PaymentRepository } from "../repositories/PaymentRepository";
import {
    Payment,
    PaymentMethod,
    CreatePaymentDto,
    UpdatePaymentDto,
    CreatePaymentMethodDto,
    UpdatePaymentMethodDto,
    PaymentSummary
} from "../types/Payment";

/* ===========================================================
   PAYMENT SERVICE
   Business logic layer for payment operations
=========================================================== */

export class PaymentService {
    private paymentRepo: PaymentRepository;

    constructor() {
        this.paymentRepo = new PaymentRepository();
    }

    /* ==========================================================
       PAYMENT METHODS
    ========================================================== */

    public createPaymentMethod(method: CreatePaymentMethodDto): number {
        return this.paymentRepo.createPaymentMethod(method);
    }

    public updatePaymentMethod(id: number, method: UpdatePaymentMethodDto): boolean {
        return this.paymentRepo.updatePaymentMethod(id, method);
    }

    public deletePaymentMethod(id: number): boolean {
        return this.paymentRepo.deletePaymentMethod(id);
    }

    public getPaymentMethodById(id: number): PaymentMethod | undefined {
        return this.paymentRepo.findPaymentMethodById(id);
    }

    public getAllPaymentMethods(): PaymentMethod[] {
        return this.paymentRepo.findAllPaymentMethods();
    }

    public getActivePaymentMethods(): PaymentMethod[] {
        return this.paymentRepo.findActivePaymentMethods();
    }

    /* ==========================================================
       PAYMENTS
    ========================================================== */

    public createPayment(payment: CreatePaymentDto): number {
        return this.paymentRepo.create(payment);
    }

    public updatePayment(id: number, payment: UpdatePaymentDto): boolean {
        return this.paymentRepo.update(id, payment);
    }

    public deletePayment(id: number): boolean {
        return this.paymentRepo.delete(id);
    }

    public getPaymentById(id: number): Payment | undefined {
        return this.paymentRepo.findById(id);
    }

    public getPaymentByIdWithEntity(id: number): any {
        return this.paymentRepo.findByIdWithEntity(id);
    }

    public getAllPayments(): Payment[] {
        return this.paymentRepo.findAll();
    }

    public getPaymentByNumber(paymentNumber: string): Payment | undefined {
        return this.paymentRepo.findByNumber(paymentNumber);
    }

    public getPaymentsByEntity(entityId: number, paymentType: "Customer" | "Supplier"): Payment[] {
        return this.paymentRepo.findByEntity(entityId, paymentType);
    }

    public getPaymentsByInvoice(invoiceId: number): Payment[] {
        return this.paymentRepo.findByInvoice(invoiceId);
    }

    public getPaymentsByStatus(status: string): Payment[] {
        return this.paymentRepo.findByStatus(status);
    }

    public getPaymentsByDateRange(fromDate: string, toDate: string): Payment[] {
        return this.paymentRepo.findByDateRange(fromDate, toDate);
    }

    public searchPayments(keyword: string): Payment[] {
        return this.paymentRepo.search(keyword);
    }

    public paymentExists(id: number): boolean {
        return this.paymentRepo.checkExists(id);
    }

    public updatePaymentStatus(id: number, status: string): boolean {
        return this.paymentRepo.updateStatus(id, status);
    }

    public getPaymentSummary(): PaymentSummary {
        return this.paymentRepo.getSummary();
    }


    public getCustomerPaymentPosition(
        customerId:number
    ) {

        return this.paymentRepo
            .getCustomerPaymentPosition(
                customerId
            );

    }

    public getNextPaymentNumber(): string {
        return this.paymentRepo.nextNumber();
    }
}

export default new PaymentService();