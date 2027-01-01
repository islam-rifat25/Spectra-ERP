export interface PaymentLedgerRow {
    id: number;
    invoice_id: number;
    payment_date: string;
    amount: number;
    payment_method: string;
    reference: string | null;
    notes: string | null;
    created_by: number | null;
    created_at: string;

    /* SPECTRA_PAYMENTS_RECEIPT_OPEN_FILE_V1 */
    payment_group_id?: string | null;

    receipt_number?: string | null;
    receipt_path?: string | null;
    receipt_archive_path?: string | null;
    receipt_generated_at?: string | null;

    bank_account_id?: number | null;
    mobile_banking_account_id?: number | null;
    receiving_account_label?: string | null;

    cheque_bank_name?: string | null;
    cheque_branch_name?: string | null;
    cheque_account_name?: string | null;
    cheque_account_number?: string | null;
    cheque_number?: string | null;
    cheque_date?: string | null;

    invoice_number: string;
    customer_id: number;
    customer_name: string;
    company_name: string | null;
    customer_mobile: string | null;
    customer_address: string | null;

    invoice_total: number;
    invoice_paid: number;
    invoice_due: number;
    invoice_status: string;

    received_by_name: string | null;
}


export interface PaymentSummary {
    payment_count: number;
    total_received: number;
    today_received: number;
    
    week_received: number;
month_received: number;
    by_method: Record<string, number>;
}


export interface ReceivePaymentInput {
    /* SPECTRA_PAYMENTS_FIFO_AUTO_ALLOCATION_V1 */
    customer_id?: number;
    invoice_id?: number | null;
    // Optional in the public type only for legacy snapshot pages that are
    // incorrectly included in the project's TypeScript compilation.
    // A real payment is still rejected unless it provides a stable key.
    request_key?: string;
    payment_date: string;
    amount: number;

    payment_method:
        | "Cash"
        | "Bank"
        | "Mobile Banking"
        | "Cheque";

    reference?: string | null;
    notes?: string | null;

    bank_account_id?: number | null;
    mobile_banking_account_id?: number | null;

    cheque_bank_name?: string | null;
    cheque_branch_name?: string | null;
    cheque_account_name?: string | null;
    cheque_account_number?: string | null;
    cheque_number?: string | null;
    cheque_date?: string | null;

    created_by?: number | null;
}


export interface BankAccountOption {
    id: number;
    bank_name: string;
    account_name: string | null;
    account_number: string | null;
    branch: string | null;
    is_active: number;
}


export interface MobileBankingAccountOption {
    id: number;
    provider: string;
    account_name: string | null;
    account_number: string;
    is_active: number;
}


function api(): any {

    const payments =
        (window as any)
            ?.api
            ?.payments;

    if (!payments) {

        throw new Error(
            "Payment API is unavailable. Restart Spectra ERP."
        );
    }

    return payments;
}


const PaymentService = {

    async list():
        Promise<PaymentLedgerRow[]> {

        const result =
            await api().list();

        return Array.isArray(result)
            ? result
            : [];
    },


    async summary():
        Promise<PaymentSummary> {

        const result =
            await api().summary();

        return {
            payment_count:
                Number(
                    result?.payment_count || 0
                ),

            total_received:
                Number(
                    result?.total_received || 0
                ),

            today_received:
                Number(
                    result?.today_received || 0
                ),

            week_received:
                Number(
                    result?.week_received || 0
                ),


            month_received:
                Number(
                    result?.month_received || 0
                ),

            by_method:
                result?.by_method
                &&
                typeof result.by_method === "object"
                    ? result.by_method
                    : {},
        };
    },


    async bankAccounts():
        Promise<BankAccountOption[]> {

        const result =
            await api()
                .bankAccounts();

        return Array.isArray(
            result
        )
            ? result
            : [];
    },


    async mobileBankingAccounts():
        Promise<MobileBankingAccountOption[]> {

        const result =
            await api()
                .mobileBankingAccounts();

        return Array.isArray(
            result
        )
            ? result
            : [];
    },


    async receive(
        data: ReceivePaymentInput
    ): Promise<any> {
        // Preserve strict idempotency at the actual save boundary.
        // Do not generate a fresh key on retry: that could duplicate cash.
        if (!data.request_key || !/^[a-zA-Z0-9-]{10,120}$/.test(data.request_key.trim())) {
            throw new Error("Valid payment request key is required. Reopen Receive Payment and retry.");
        }
        return api().receive(data);
    },

    async update(
        id:
            number,

        data:
            {
                payment_date:
                    string;

                amount:
                    number;

                reference?:
                    string | null;

                notes?:
                    string | null;
            }
    ):
        Promise<any> {

        return api()
            .updateLedger(
                id,
                data
            );
    },


    async delete(
        id:
            number
    ):
        Promise<any> {

        return api()
            .deleteLedger(
                id
            );
    },
};


export default PaymentService;

