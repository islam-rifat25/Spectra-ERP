import { TakaSymbol, TakaText } from "../../components/common/TakaSymbol";

import { toJpeg } from "html-to-image";
/* SPECTRA_PAYMENTS_RECEIPT_MOBILE_LOGO_V1 */
import receiptLogoPrint from "../../assets/logo/invoice-company-logo.png";
import {
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react";

import {
    Alert,
    Box,
    Button,
    Chip,
    CircularProgress,
    Dialog,
    DialogActions,
    DialogContent,
    DialogTitle,
    InputAdornment,
    MenuItem,
    Paper,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    TextField,
    Typography,
    IconButton,
    Tooltip,
} from "@mui/material";

import {
    AccessTimeOutlined,
    AddRounded,
    CalendarMonthOutlined,
    DateRangeOutlined,
    PaymentsOutlined,
    ReceiptLongOutlined,
    SearchRounded,
    VisibilityOutlined,
    EditOutlined,
    DeleteOutlineOutlined,
} from "@mui/icons-material";

import DashboardLayout
    from "../../components/layout/DashboardLayout";

import DashboardHeader
    from "../dashboard/DashboardHeader";

import DashboardSidebar
    from "../dashboard/DashboardSidebar";

import {
    useAuth,
} from "../../auth/AuthContext";

import CustomerService
    from "../../services/CustomerService";

import {
    InvoiceService,
} from "../../services/InvoiceService";

import PaymentService, {
    type PaymentLedgerRow,
    type PaymentSummary,
} from "../../services/PaymentService";

import "../../styles/payments.css";


type PaymentMethod =
    | "Cash"
    | "Bank"
    | "Mobile Banking"
    | "Cheque";


interface CustomerOption {
    id: number;
    name: string;
    company_name: string | null;
}


interface InvoiceOption {
    id: number;
    invoice_number: string;
    customer_id: number;
    total_amount: number;
    paid_amount: number;
    due_amount: number;
    status: string;
}


interface ReceiveForm {
    customer_id: string;
    invoice_id: string;
    payment_date: string;
    payment_method: PaymentMethod;

    bank_account_id: string;
    mobile_banking_account_id: string;

    cheque_bank_name: string;
    cheque_branch_name: string;
    cheque_account_name: string;
    cheque_account_number: string;
    cheque_number: string;
    cheque_date: string;

    amount: string;
    reference: string;
    notes: string;
}


const methods: PaymentMethod[] = [
    "Cash",
    "Bank",
    "Mobile Banking",
    "Cheque",
];


const emptySummary: PaymentSummary = {
    payment_count: 0,
    total_received: 0,
    today_received: 0,
    
    week_received: 0,
month_received: 0,
    by_method: {},
};


function today(): string {

    const date =
        new Date();

    const year =
        date.getFullYear();

    const month =
        String(
            date.getMonth() + 1
        ).padStart(
            2,
            "0"
        );

    const day =
        String(
            date.getDate()
        ).padStart(
            2,
            "0"
        );

    return `${year}-${month}-${day}`;
}


function newForm(): ReceiveForm {

    return {
        customer_id: "",
        invoice_id: "",
        payment_date: today(),
        payment_method: "Cash",

        bank_account_id: "",
        mobile_banking_account_id: "",

        cheque_bank_name: "",
        cheque_branch_name: "",
        cheque_account_name: "",
        cheque_account_number: "",
        cheque_number: "",
        cheque_date: today(),

        amount: "",
        reference: "",
        notes: "",
    };
}


function toPaymentMethod(
    value: string
): PaymentMethod {

    switch (value) {

        case "Bank":
            return "Bank";

        case "Mobile Banking":
            return "Mobile Banking";

        case "Cheque":
            return "Cheque";

        default:
            return "Cash";
    }
}


function money(
    value: unknown
): string {

    return (
        "৳ "
        +
        Number(
            value || 0
        ).toLocaleString(
            "en-US",
            {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
            }
        )
    );
}


function paymentError(
    error: unknown
): string {

    if (
        error instanceof Error
    ) {
        return error.message;
    }

    return "Unable to complete payment operation.";
}


function methodClass(
    method: string
): string {

    return (
        "spectra-payment-method "
        +
        "spectra-payment-method-"
        +
        method
            .toLowerCase()
            .replace(
                /\s+/g,
                "-"
            )
    );
}


export default function PaymentsPage() {
    const [
        showPaymentRow,
        setShowPaymentRow,
    ] =
        useState<PaymentLedgerRow | null>(
            null
        );


    /*
     * SPECTRA_PAYMENTS_GROUP_PREVIEW_OPEN_V2
     *
     * Customer-level Due used by grouped Money Receipt preview.
     */
    const [
        showPaymentRemainingDue,
        setShowPaymentRemainingDue,
    ] =
        useState<number | null>(
            null
        );


    const { user } =
        useAuth();


    const [rows, setRows] =
        useState<PaymentLedgerRow[]>([]);

    const [summary, setSummary] =
        useState<PaymentSummary>(
            emptySummary
        );

    const [customers, setCustomers] =
        useState<CustomerOption[]>([]);

    const [invoices, setInvoices] =
        useState<InvoiceOption[]>([]);


    const [
        paymentPosition,
        setPaymentPosition,
    ] =
        useState<{
            due_amount:number;
            advance_amount:number;
            invoices:Array<{
                invoice_id:number;
                invoice_number:string;
                invoice_date:string;
                total_amount:number;
                paid_amount:number;
                due_amount:number;
                status:string;
            }>;
        } | null>(
            null
        );

    const [loading, setLoading] =
        useState(true);

    const [saving, setSaving] =
        useState(false);

    const [dialogOpen, setDialogOpen] =
        useState(false);

    const [search, setSearch] =
        useState("");

    const [methodFilter, setMethodFilter] =
        useState("");

    const [error, setError] =
        useState("");

    const [success, setSuccess] =
        useState("");


    const [
        savedPaymentFile,
        setSavedPaymentFile,
    ] =
        useState<string | null>(null);

    const [form, setForm] =
        useState<ReceiveForm>(
            newForm
        );


    /* SPECTRA PAYMENT RECEIVING ACCOUNT V1 */

    const [
        bankAccounts,
        setBankAccounts,
    ] =
        useState<any[]>([]);


    const [
        mobileBankingAccounts,
        setMobileBankingAccounts,
    ] =
        useState<any[]>([]);



    const load =
        useCallback(
            async () => {

                setLoading(true);
                setError("");


                try {

                    /*
                     * SPECTRA PAYMENT CORE DATA LOAD FIX V1
                     *
                     * Customer / Invoice / Ledger are core
                     * Payment data. They must continue loading
                     * even if an optional receiving-account
                     * master API is temporarily unavailable.
                     */
                    const [
                        paymentRows,
                        paymentSummary,
                        customerRows,
                        invoiceRows,
                    ] =
                        await Promise.all([
                            PaymentService.list(),
                            PaymentService.summary(),
                            CustomerService.list({}),
                            InvoiceService.list({}),
                        ]);


                    setRows(
                        paymentRows
                    );

                    setSummary(
                        paymentSummary
                    );


                    setCustomers(
                        Array.isArray(
                            customerRows
                        )
                            ? customerRows.map(
                                (
                                    item: any
                                ) => ({
                                    id:
                                        Number(
                                            item.id
                                        ),

                                    name:
                                        String(
                                            item.name || ""
                                        ),

                                    company_name:
                                        item.company_name
                                        ??
                                        null,
                                })
                            )
                            : []
                    );


                    setInvoices(
                        Array.isArray(
                            invoiceRows
                        )
                            ? invoiceRows.map(
                                (
                                    item: any
                                ) => ({
                                    id:
                                        Number(
                                            item.id
                                        ),

                                    invoice_number:
                                        String(
                                            item.invoice_number
                                            ||
                                            ""
                                        ),

                                    customer_id:
                                        Number(
                                            item.customer_id
                                        ),

                                    total_amount:
                                        Number(
                                            item.total_amount
                                            ||
                                            0
                                        ),

                                    paid_amount:
                                        Number(
                                            item.paid_amount
                                            ||
                                            0
                                        ),

                                    due_amount:
                                        Number(
                                            item.due_amount
                                            ||
                                            0
                                        ),

                                    status:
                                        String(
                                            item.status
                                            ||
                                            ""
                                        ),
                                })
                            )
                            : []
                    );



                    /*
                     * Receiving-account masters are optional
                     * supporting data. Load them independently.
                     */
                    const accountResults =
                        await Promise.allSettled([
                            PaymentService.bankAccounts(),
                            PaymentService.mobileBankingAccounts(),
                        ]);


                    const bankResult =
                        accountResults[0];


                    if (
                        bankResult.status ===
                        "fulfilled"
                    ) {

                        setBankAccounts(
                            Array.isArray(
                                bankResult.value
                            )
                                ? bankResult.value
                                : []
                        );

                    }
                    else {

                        console.error(
                            "BANK ACCOUNT LOAD ERROR",
                            bankResult.reason
                        );

                        setBankAccounts(
                            []
                        );
                    }


                    const mobileResult =
                        accountResults[1];


                    if (
                        mobileResult.status ===
                        "fulfilled"
                    ) {

                        setMobileBankingAccounts(
                            Array.isArray(
                                mobileResult.value
                            )
                                ? mobileResult.value
                                : []
                        );

                    }
                    else {

                        console.error(
                            "MOBILE BANKING ACCOUNT LOAD ERROR",
                            mobileResult.reason
                        );

                        setMobileBankingAccounts(
                            []
                        );
                    }

                }
                catch (
                    loadError
                ) {

                    console.error(
                        "PAYMENT LOAD ERROR",
                        loadError
                    );

                    setError(
                        paymentError(
                            loadError
                        )
                    );
                }
                finally {

                    setLoading(false);
                }

            },
            []
        );


    useEffect(
        () => {

            void load();

        },
        [
            load
        ]
    );


    const customerId =
        Number(
            form.customer_id || 0
        );


    const invoiceId =
        Number(
            form.invoice_id || 0
        );


    /*
     * SPECTRA_PAYMENTS_FIFO_UI_SYNC_V2
     *
     * The Customer Payment Position is the canonical source
     * for Receive Payment invoice selection.
     *
     * Backend already returns:
     * - only this Customer's outstanding invoices
     * - Cancelled/Canceled excluded
     * - oldest Invoice first
     */
    const availableInvoices =
        useMemo(
            () => {

                if (
                    !customerId
                    ||
                    !paymentPosition
                ) {

                    return [];
                }


                return (
                    paymentPosition
                        .invoices
                        ||
                        []
                )
                    .map(
                        (
                            item
                        ): InvoiceOption => ({

                            id:
                                Number(
                                    item.invoice_id
                                ),

                            invoice_number:
                                String(
                                    item.invoice_number
                                    ||
                                    ""
                                ),

                            customer_id:
                                customerId,

                            total_amount:
                                Number(
                                    item.total_amount
                                    ||
                                    0
                                ),

                            paid_amount:
                                Number(
                                    item.paid_amount
                                    ||
                                    0
                                ),

                            due_amount:
                                Number(
                                    item.due_amount
                                    ||
                                    0
                                ),

                            status:
                                String(
                                    item.status
                                    ||
                                    ""
                                ),
                        })
                    );

            },
            [
                paymentPosition,
                customerId,
            ]
        );


    const selectedInvoice =
        useMemo(
            () => {

                return availableInvoices
                    .find(
                        (
                            invoice
                        ) =>
                            invoice.id
                            ===
                            invoiceId
                    );

            },
            [
                availableInvoices,
                invoiceId,
            ]
        );


    const customerOutstandingDueForPreview = Number(paymentPosition?.due_amount ?? 0);
    const amount =
        Number(
            form.amount || 0
        );


    const remainingDue =
        Math.max(
            0,
            Number(
                paymentPosition
                    ?.due_amount
                ??
                selectedInvoice
                    ?.due_amount
                ??
                0
            )
            -
            (
                Number.isFinite(amount)
                    ? amount
                    : 0
            )
        );


    const visibleRows =
        useMemo(
            () => {

                const keyword =
                    search
                        .trim()
                        .toLowerCase();


                return rows.filter(
                    (
                        row
                    ) => {

                        if (
                            methodFilter
                            &&
                            row.payment_method
                            !==
                            methodFilter
                        ) {
                            return false;
                        }


                        if (!keyword) {
                            return true;
                        }


                        return [
                            row.customer_name,
                            row.company_name,
                            row.invoice_number,
                            row.payment_method,
                            row.reference,
                            row.received_by_name,
                        ]
                            .filter(Boolean)
                            .join(" ")
                            .toLowerCase()
                            .includes(
                                keyword
                            );
                    }
                );

            },
            [
                rows,
                search,
                methodFilter
            ]
        );


    /*
     * SPECTRA_PAYMENTS_GROUP_PREVIEW_OPEN_V2
     *
     * A FIFO payment can occupy multiple invoice_payments rows,
     * but it is ONE Customer Payment / Money Receipt.
     */
    const receiptPreviewRows =
        useMemo(
            () => {

                if (
                    !showPaymentRow
                ) {

                    return [];
                }


                const groupId =
                    String(
                        showPaymentRow
                            .payment_group_id
                        ||
                        ""
                    )
                        .trim();


                if (!groupId) {

                    return [
                        showPaymentRow,
                    ];
                }


                const grouped =
                    rows
                        .filter(
                            (
                                item
                            ) =>
                                String(
                                    item
                                        .payment_group_id
                                    ||
                                    ""
                                )
                                    .trim()
                                ===
                                groupId
                        )
                        .slice()
                        .sort(
                            (
                                left,
                                right
                            ) =>
                                Number(
                                    left.id
                                )
                                -
                                Number(
                                    right.id
                                )
                        );


                return (
                    grouped.length > 0
                        ? grouped
                        : [
                            showPaymentRow,
                        ]
                );
            },
            [
                rows,
                showPaymentRow,
            ]
        );


    const receiptPreviewLeadRow =
        receiptPreviewRows[0]
        ||
        showPaymentRow;


    const receiptPreviewAmount =
        receiptPreviewRows
            .reduce(
                (
                    total,
                    item
                ) =>
                    total
                    +
                    Number(
                        item.amount
                        ||
                        0
                    ),
                0
            );


    const receiptPreviewRemainingDue =
        Math.max(
            0,
            Number(
                showPaymentRemainingDue
                ||
                0
            )
        );


    const receiptPreviewPreviousDue =
        Math.max(
            0,
            Number(
                (
                    receiptPreviewRemainingDue
                    +
                    receiptPreviewAmount
                )
                    .toFixed(
                        2
                    )
            )
        );


    const receiptPreviewFilePath =
        String(
            receiptPreviewLeadRow
                ?.receipt_archive_path
            ||
            receiptPreviewLeadRow
                ?.receipt_path
            ||
            showPaymentRow
                ?.receipt_archive_path
            ||
            showPaymentRow
                ?.receipt_path
            ||
            ""
        )
            .trim();


    const requestKeyRef = useRef<string>('');
    const openReceive =
        () => {
            requestKeyRef.current = crypto.randomUUID();

            setForm(
                newForm()
            );

            setError("");
            setSuccess("");
            setDialogOpen(true);
        };


    const closeReceive =
        () => {

            if (!saving) {
                setDialogOpen(false);
            }
        };


    const receivePayment =
        async () => {

            setError("");
            setSuccess("");


            const selectedCustomerId =
                Number(
                    form.customer_id
                );

            const selectedInvoiceId =
                Number(
                    form.invoice_id
                );

            const paymentAmount =
                Number(
                    form.amount
                );


            if (
                !Number.isInteger(
                    selectedCustomerId
                )
                ||
                selectedCustomerId <= 0
            ) {

                setError(
                    "Select a Customer."
                );

                return;
            }


            // Customer-only receipt: invoice selection is automatic, not mandatory.
            const invoice = availableInvoices.find(
                (item) => item.id === selectedInvoiceId
            ) || availableInvoices[0] || null;

            if (
                !Number.isFinite(
                    paymentAmount
                )
                ||
                paymentAmount <= 0
            ) {

                setError(
                    "Payment Amount must be greater than zero."
                );

                return;
            }


            if (
                form.payment_method ===
                    "Bank"
                &&
                !Number.isInteger(
                    Number(
                        form.bank_account_id
                    )
                )
            ) {

                setError(
                    bankAccounts.length === 0
                        ? "No active Bank Accounts are configured."
                        : "Select the Bank Account where the payment was received."
                );

                return;
            }


            if (
                form.payment_method ===
                    "Mobile Banking"
                &&
                !Number.isInteger(
                    Number(
                        form.mobile_banking_account_id
                    )
                )
            ) {

                setError(
                    mobileBankingAccounts.length === 0
                        ? "No active Mobile Banking Accounts are configured."
                        : "Select the Mobile Banking Account where the payment was received."
                );

                return;
            }


            if (
                form.payment_method ===
                    "Cheque"
            ) {

                if (
                    !form.cheque_bank_name
                        .trim()
                ) {

                    setError(
                        "Cheque Bank Name is required."
                    );

                    return;
                }


                if (
                    !form.cheque_branch_name
                        .trim()
                ) {

                    setError(
                        "Cheque Branch Name is required."
                    );

                    return;
                }


                if (
                    !form.cheque_account_name
                        .trim()
                ) {

                    setError(
                        "Cheque Account Name is required."
                    );

                    return;
                }


                if (
                    !form.cheque_account_number
                        .trim()
                ) {

                    setError(
                        "Cheque Account Number is required."
                    );

                    return;
                }


                if (
                    !form.cheque_number
                        .trim()
                ) {

                    setError(
                        "Cheque Number is required."
                    );

                    return;
                }


                if (
                    !form.cheque_date
                ) {

                    setError(
                        "Cheque Date is required."
                    );

                    return;
                }
            }


            if (
                !form.payment_date
            ) {

                setError(
                    "Payment Date is required."
                );

                return;
            }


            setSaving(true);


            try {

                const allocationResult =
                    await PaymentService.receive({

                    customer_id:
                        selectedCustomerId,

                    request_key: requestKeyRef.current,
                    invoice_id:
                        invoice?.id ?? null,

                    payment_date:
                        form.payment_date,

                    amount:
                        paymentAmount,

                    payment_method:
                        form.payment_method,

                    bank_account_id:
                        form.payment_method ===
                            "Bank"
                            ? Number(
                                form.bank_account_id
                            )
                            : null,

                    mobile_banking_account_id:
                        form.payment_method ===
                            "Mobile Banking"
                            ? Number(
                                form.mobile_banking_account_id
                            )
                            : null,

                    cheque_bank_name:
                        form.payment_method ===
                            "Cheque"
                            ? form.cheque_bank_name
                                .trim()
                            : null,

                    cheque_branch_name:
                        form.payment_method ===
                            "Cheque"
                            ? form.cheque_branch_name
                                .trim()
                            : null,

                    cheque_account_name:
                        form.payment_method ===
                            "Cheque"
                            ? form.cheque_account_name
                                .trim()
                            : null,

                    cheque_account_number:
                        form.payment_method ===
                            "Cheque"
                            ? form.cheque_account_number
                                .trim()
                            : null,

                    cheque_number:
                        form.payment_method ===
                            "Cheque"
                            ? form.cheque_number
                                .trim()
                            : null,

                    cheque_date:
                        form.payment_method ===
                            "Cheque"
                            ? form.cheque_date
                            : null,

                    reference:
                        form.reference.trim()
                        ||
                        null,

                    notes:
                        form.notes.trim()
                        ||
                        null,

                    created_by:
                        user?.id
                            ? Number(
                                user.id
                            )
                            : null,
                });


                const allocationRows =
                    Array.isArray(
                        allocationResult
                            ?.allocations
                    )
                        ? allocationResult
                            .allocations
                        : [];


                const advanceSaved = Number(allocationResult?.advance_amount ?? 0);
                const advanceId = Number(allocationResult?.advance_id ?? 0);
                if (allocationRows.length === 0 && (!advanceId || advanceSaved <= 0)) {
                    throw new Error('Payment was not allocated and no advance was recorded.');
                }
                // Synthetic visual row for an advance-only MONEY RECEIPT.
                const receiptRows: any[] = allocationRows.length
                  ? allocationRows : [{
                      payment_id: -advanceId,
                      invoice_id: 0,
                      invoice_number: 'Customer Advance',
                      amount: advanceSaved,
                  }];

                /*
                 * SPECTRA_PAYMENTS_RECEIPT_MOBILE_LOGO_V1
                 *
                 * Read the newly committed canonical Payment Ledger rows.
                 * These rows carry customer_mobile/customer_address directly
                 * from the Customer record.
                 */
                let receiptLedgerRows:
                    any[] =
                    [];


                try {

                    receiptLedgerRows =
                        await PaymentService
                            .list();

                }
                catch (
                    receiptLedgerError
                ) {

                    console.error(
                        "MONEY RECEIPT LEDGER CONTACT LOOKUP FAILED",
                        receiptLedgerError
                    );
                }


                /*
                 * SPECTRA MONEY RECEIPT AUTOMATION V2
                 *
                 * Payment has already been committed here.
                 * Receipt failure must never roll back or
                 * misreport the successful payment.
                 */
                let receiptStatusMessage =
                    "";


                for (
                    const allocation
                    of receiptRows
                ) {

                    /*
                     * SPECTRA_PAYMENTS_GROUP_MONEY_RECEIPT_V1
                     *
                     * FIFO allocations are internal ledger rows.
                     * The customer receives ONE receipt for the
                     * full original Payment.
                     */
                    if (
                        allocation
                        !==
                        receiptRows[0]
                    ) {

                        continue;
                    }

                    const paymentId =
                        Number(
                            allocation
                                ?.payment_id
                        );


                    const receiptInvoice = availableInvoices.find(
                        (item) => Number(item.id) === Number(allocation?.invoice_id)
                    ) || invoice || { invoice_number: 'Customer Advance' };


                    const allocationAmount =
                        Number(
                            allocation
                                ?.amount
                            ||
                            0
                        );


                    if (
                        !receiptInvoice
                        ||
                        !Number.isInteger(
                            paymentId
                        )
                        ||
                        paymentId === 0
                        ||
                        !Number.isFinite(
                            allocationAmount
                        )
                        ||
                        allocationAmount <= 0
                    ) {

                        receiptStatusMessage +=
                            " One allocated Money Receipt needs attention.";

                        continue;
                    }


                    let receiptNode:
                        HTMLDivElement |
                        null =
                        null;


                try {

                    const receiptPaymentId =
                        Number(
                            paymentId
                        );


                    if (
                        !Number.isInteger(
                            receiptPaymentId
                        )
                        ||
                        receiptPaymentId === 0
                    ) {

                        throw new Error(
                            "Payment was saved without a valid Payment ID."
                        );
                    }


                    const receiptNumber = String(allocationResult?.receipt_number || (
                        receiptPaymentId > 0
                            ? `MR-${String(receiptPaymentId).padStart(5, '0')}`
                            : `MRA-${String(-receiptPaymentId).padStart(5, '0')}`
                    ));

                    const receiptCustomer =
                        customers.find(
                            (
                                customer:
                                    any
                            ) =>
                                Number(
                                    customer.id
                                ) ===
                                selectedCustomerId
                        ) as any;


                    const receiptLedgerRow =
                        receiptLedgerRows
                            .find(
                                (
                                    row:
                                        any
                                ) =>
                                    Number(
                                        row?.id
                                    )
                                    ===
                                    receiptPaymentId
                            ) as any;


                    const receiptMobile =
                        String(
                            receiptLedgerRow
                                ?.customer_mobile
                            ||
                            receiptCustomer
                                ?.mobile
                            ||
                            ""
                        )
                            .trim();


                    const receiptAddress =
                        String(
                            receiptLedgerRow
                                ?.customer_address
                            ||
                            receiptCustomer
                                ?.address
                            ||
                            ""
                        )
                            .trim();


                    const receiptPreviousDue =
                        Math.max(
                            0,

                            availableInvoices
                                .reduce(
                                    (
                                        total,
                                        item
                                    ) =>
                                        total
                                        +
                                        Number(
                                            item.due_amount
                                            ||
                                            0
                                        ),

                                    0
                                )
                        );


                    const receiptRemainingDue =
                        Math.max(
                            0,

                            Number(
                                (
                                    receiptPreviousDue
                                    -
                                    paymentAmount
                                ).toFixed(
                                    2
                                )
                            )
                        );


                    const escapeHtml =
                        (
                            value:
                                any
                        ) =>
                            String(
                                value ??
                                ""
                            )
                                .replace(
                                    /&/g,
                                    "&amp;"
                                )
                                .replace(
                                    /</g,
                                    "&lt;"
                                )
                                .replace(
                                    />/g,
                                    "&gt;"
                                )
                                .replace(
                                    /"/g,
                                    "&quot;"
                                )
                                .replace(
                                    /'/g,
                                    "&#039;"
                                );


                    const receiptAllocationHtml =
                        allocationRows
                            .map(
                                (
                                    row:
                                        any
                                ) => {

                                    const invoiceNumber =
                                        String(
                                            row?.invoice_number
                                            ||
                                            "Invoice"
                                        )
                                            .trim();


                                    const allocatedAmount =
                                        Number(
                                            row?.amount
                                            ||
                                            0
                                        );


                                    return `
                                        <div style="
                                            display:flex;
                                            justify-content:space-between;
                                            gap:14px;
                                            margin-top:7px;
                                        ">
                                            <strong>
                                                ${escapeHtml(
                                                    invoiceNumber
                                                )}
                                            </strong>

                                            <span>
                                                ${escapeHtml(
                                                    money(
                                                        allocatedAmount
                                                    )
                                                )}
                                            </span>
                                        </div>
                                    `;
                                }
                            )
                            .join("") + (advanceSaved > 0 ? `
                              <div style="display:flex;justify-content:space-between;margin-top:8px;color:#ea580c;font-weight:700;">
                                <span>Customer Advance</span><span>${escapeHtml(money(advanceSaved))}</span>
                              </div>` : "");

                    const selectedBank =
                        bankAccounts.find(
                            (
                                account:
                                    any
                            ) =>
                                Number(
                                    account.id
                                ) ===
                                Number(
                                    form.bank_account_id
                                )
                        ) as any;


                    const selectedMobile =
                        mobileBankingAccounts.find(
                            (
                                account:
                                    any
                            ) =>
                                Number(
                                    account.id
                                ) ===
                                Number(
                                    form.mobile_banking_account_id
                                )
                        ) as any;


                    let receivingDetails =
                        "-";


                    if (
                        form.payment_method ===
                        "Bank"
                    ) {

                        receivingDetails =
                            [
                                selectedBank
                                    ?.bank_name,

                                selectedBank
                                    ?.account_name,

                                selectedBank
                                    ?.branch,

                                selectedBank
                                    ?.account_number
                                    ? `A/C ${selectedBank.account_number}`
                                    : "",
                            ]
                                .filter(
                                    Boolean
                                )
                                .join(
                                    " | "
                                )
                            ||
                            "-";
                    }
                    else if (
                        form.payment_method ===
                        "Mobile Banking"
                    ) {

                        receivingDetails =
                            [
                                selectedMobile
                                    ?.provider,

                                selectedMobile
                                    ?.account_name,

                                selectedMobile
                                    ?.account_number,
                            ]
                                .filter(
                                    Boolean
                                )
                                .join(
                                    " | "
                                )
                            ||
                            "-";
                    }
                    else if (
                        form.payment_method ===
                        "Cheque"
                    ) {

                        receivingDetails =
                            [
                                form.cheque_bank_name,
                                form.cheque_branch_name,
                                form.cheque_account_name,

                                form.cheque_account_number
                                    ? `A/C ${form.cheque_account_number}`
                                    : "",

                                form.cheque_number
                                    ? `Cheque ${form.cheque_number}`
                                    : "",

                                form.cheque_date
                                    ? `Date ${form.cheque_date}`
                                    : "",
                            ]
                                .filter(
                                    Boolean
                                )
                                .join(
                                    " | "
                                )
                            ||
                            "-";
                    }


                    receiptNode =
                        document.createElement(
                            "div"
                        );


                    receiptNode.style.position =
                        "fixed";

                    receiptNode.style.left =
                        "-12000px";

                    receiptNode.style.top =
                        "0";

                    receiptNode.style.width =
                        "900px";

                    receiptNode.style.padding =
                        "40px";

                    receiptNode.style.boxSizing =
                        "border-box";

                    receiptNode.style.background = "#ffffff";

                    receiptNode.style.color = "#111827";

                    receiptNode.style.fontFamily =
                        "Arial, sans-serif";

                    receiptNode.style.zIndex =
                        "2147483647";


                    receiptNode.innerHTML = `
                        <div style="
                            border:1px solid #ff6b00;
                            border-radius:18px;
                            overflow:hidden;
                            background:#ffffff;
                        ">

                            <div style="
                                padding:28px 32px;
                                display:flex;
                                justify-content:space-between;
                                border-bottom:1px solid #e2e8f0;
                            ">

                                <div>
                                    <img
                                        src="${escapeHtml(
                                            receiptLogoPrint
                                        )}"
                                        alt="Spectra Design &amp; Woodworks"
                                        style="
                                            display:block;
                                            width:190px;
                                            max-width:100%;
                                            height:auto;
                                            max-height:78px;
                                            object-fit:contain;
                                            object-position:left center;
                                        "
                                    />

                                    <div style="
                                        color:#a4adba;
                                        margin-top:6px;
                                    ">
                                        Payment Acknowledgement
                                    </div>
                                </div>

                                <div style="
                                    text-align:right;
                                ">
                                    <div style="
                                        color:#ff6b00;
                                        font-weight:800;
                                        letter-spacing:1px;
                                    ">
                                        MONEY RECEIPT
                                    </div>

                                    <div style="
                                        font-size:25px;
                                        font-weight:800;
                                        margin-top:6px;
                                    ">
                                        ${escapeHtml(receiptNumber)}
                                    </div>

                                    <div style="
                                        color:#a4adba;
                                        margin-top:5px;
                                    ">
                                        ${escapeHtml(form.payment_date)}
                                    </div>
                                </div>

                            </div>


                            <div style="
                                padding:24px 32px;
                            ">

                                <div style="
                                    display:grid;
                                    grid-template-columns:1fr 1fr;
                                    gap:16px;
                                ">

                                    <div style="
                                        padding:16px;
                                        background:#f8fafc;
                                        border-radius:12px;
                                    ">
                                        <div style="
                                            color:#64748b;
                                            font-size:11px;
                                            font-weight:700;
                                        ">
                                            RECEIVED FROM
                                        </div>

                                        <div style="
                                            margin-top:7px;
                                            font-size:19px;
                                            font-weight:800;
                                        ">
                                            ${escapeHtml(
                                                receiptCustomer?.name
                                                ||
                                                "Customer"
                                            )}
                                        </div>

                                        <div style="
                                            margin-top:5px;
                                            color:#475569;
                                        ">
                                            ${escapeHtml(
                                                receiptCustomer?.company_name
                                                ||
                                                ""
                                            )}
                                        </div>

                                        <div style="
                                            margin-top:5px;
                                            color:#475569;
                                        ">
                                            Mobile:
                                            ${escapeHtml(
                                                receiptMobile
                                                ||
                                                "-"
                                            )}
                                        </div>

                                        ${
                                            receiptAddress
                                                ? `
                                                    <div style="
                                                        margin-top:5px;
                                                        color:#475569;
                                                        line-height:1.45;
                                                    ">
                                                        Address:
                                                        ${escapeHtml(
                                                            receiptAddress
                                                        )}
                                                    </div>
                                                `
                                                : ""
                                        }
                                    </div>


                                    <div style="
                                        padding:16px;
                                        background:#f8fafc;
                                        border-radius:12px;
                                    ">
                                        <div style="
                                            color:#64748b;
                                            font-size:11px;
                                            font-weight:700;
                                        ">
                                            APPLIED TO
                                        </div>

                                        <div style="
                                            margin-top:4px;
                                            color:#111827;
                                        ">
                                            ${receiptAllocationHtml}
                                        </div>

                                        <div style="
                                            margin-top:9px;
                                            color:#475569;
                                        ">
                                            ${
                                                allocationRows.length
                                            }
                                            Invoice${
                                                allocationRows.length === 1
                                                    ? ""
                                                    : "s"
                                            }
                                            ? Total:
                                            ${escapeHtml(
                                                money(
                                                    paymentAmount
                                                )
                                            )}
                                        </div>
                                    </div>

                                </div>


                                <div style="
                                    margin-top:18px;
                                    border:1px solid #e2e8f0;
                                    border-radius:12px;
                                    overflow:hidden;
                                ">

                                    <div style="
                                        display:flex;
                                        justify-content:space-between;
                                        padding:14px 17px;
                                        border-bottom:1px solid #e2e8f0;
                                    ">
                                        <span style="color:#64748b;">
                                            Previous Due
                                        </span>

                                        <strong>
                                            ${escapeHtml(
                                                money(
                                                    receiptPreviousDue
                                                )
                                            )}
                                        </strong>
                                    </div>


                                    <div style="
                                        display:flex;
                                        justify-content:space-between;
                                        padding:18px 17px;
                                        border-bottom:1px solid #e2e8f0;
                                        background:#fff7ed;
                                    ">
                                        <strong style="
                                            color:#ff8a3d;
                                        ">
                                            Amount Received
                                        </strong>

                                        <strong style="
                                            color:#ff6b00;
                                            font-size:24px;
                                        ">
                                            ${escapeHtml(
                                                money(
                                                    paymentAmount
                                                )
                                            )}
                                        </strong>
                                    </div>


                                    <div style="
                                        display:flex;
                                        justify-content:space-between;
                                        padding:14px 17px;
                                    ">
                                        <span style="color:#64748b;">
                                            Remaining Due
                                        </span>

                                        <strong>
                                            ${escapeHtml(
                                                money(
                                                    receiptRemainingDue
                                                )
                                            )}
                                        </strong>
                                    </div>

                                </div>


                                <div style="
                                    margin-top:20px;
                                    display:grid;
                                    grid-template-columns:1fr 1fr;
                                    gap:16px;
                                ">

                                    <div>
                                        <div style="
                                            color:#64748b;
                                            font-size:11px;
                                            font-weight:700;
                                        ">
                                            PAYMENT METHOD
                                        </div>

                                        <div style="
                                            margin-top:5px;
                                            font-weight:700;
                                        ">
                                            ${escapeHtml(
                                                form.payment_method
                                            )}
                                        </div>
                                    </div>


                                    <div>
                                        <div style="
                                            color:#64748b;
                                            font-size:11px;
                                            font-weight:700;
                                        ">
                                            REFERENCE / TRANSACTION
                                        </div>

                                        <div style="
                                            margin-top:5px;
                                            font-weight:700;
                                        ">
                                            ${escapeHtml(
                                                form.reference
                                                ||
                                                "-"
                                            )}
                                        </div>
                                    </div>


                                    <div style="
                                        grid-column:1 / -1;
                                    ">
                                        <div style="
                                            color:#64748b;
                                            font-size:11px;
                                            font-weight:700;
                                        ">
                                            PAYMENT DETAILS
                                        </div>

                                        <div style="
                                            margin-top:5px;
                                            line-height:1.5;
                                        ">
                                            ${escapeHtml(
                                                receivingDetails
                                            )}
                                        </div>
                                    </div>


                                    <div style="
                                        grid-column:1 / -1;
                                    ">
                                        <div style="
                                            color:#64748b;
                                            font-size:11px;
                                            font-weight:700;
                                        ">
                                            NOTES
                                        </div>

                                        <div style="
                                            margin-top:5px;
                                        ">
                                            ${escapeHtml(
                                                form.notes
                                                ||
                                                "-"
                                            )}
                                        </div>
                                    </div>

                                </div>


                                <div style="
                                    margin-top:28px;
                                    padding-top:17px;
                                    border-top:1px solid #e2e8f0;
                                    display:flex;
                                    justify-content:space-between;
                                ">

                                    <div>
                                        <div style="
                                            color:#64748b;
                                            font-size:11px;
                                        ">
                                            RECEIVED BY
                                        </div>

                                        <strong>
                                            ${escapeHtml(
                                                (user as any)?.full_name
                                                ||
                                                (user as any)?.username
                                                ||
                                                "System Administrator"
                                            )}
                                        </strong>
                                    </div>


                                    <div style="
                                        text-align:right;
                                        color:#64748b;
                                    ">
                                        Thank you for your payment.
                                    </div>

                                </div>

                            </div>

                        </div>
                    `;


                    document.body.appendChild(
                        receiptNode
                    );


                    /*
                     * Ensure imported receipt logo is fully decoded before
                     * html-to-image clones the receipt DOM.
                     */
                    const receiptImages =
                        Array.from(
                            receiptNode.querySelectorAll(
                                "img"
                            )
                        );


                    await Promise.all(
                        receiptImages.map(
                            async (
                                image
                            ) => {

                                if (
                                    image.complete
                                ) {

                                    try {

                                        await image.decode();

                                    }
                                    catch {
                                    }

                                    return;
                                }


                                await new Promise<void>(
                                    (
                                        resolve
                                    ) => {

                                        const done =
                                            () =>
                                                resolve();


                                        image.addEventListener(
                                            "load",
                                            done,
                                            {
                                                once:
                                                    true,
                                            }
                                        );


                                        image.addEventListener(
                                            "error",
                                            done,
                                            {
                                                once:
                                                    true,
                                            }
                                        );
                                    }
                                );
                            }
                        )
                    );


                    await new Promise<void>(
                        (
                            resolve
                        ) => {

                            window.requestAnimationFrame(
                                () => {

                                    window.requestAnimationFrame(
                                        () =>
                                            resolve()
                                    );
                                }
                            );
                        }
                    );


                    const receiptJpeg =
                        await toJpeg(
                            receiptNode,
                            {
                                quality:
                                    0.95,

                                pixelRatio:
                                    2,

                                /*
                                 * SPECTRA_PAYMENTS_MONEY_RECEIPT_RENDER_CLEANUP_V1
                                 *
                                 * receiptNode itself is mounted far off-screen.
                                 * Override the CLONED root style so html-to-image
                                 * renders the actual receipt inside its viewport.
                                 */
                                backgroundColor:
                                    "#ffffff",

                                style: {
                                    position:
                                        "static",

                                    left:
                                        "0",

                                    top:
                                        "0",
                                },

                                cacheBust:
                                    true,
                            }
                        );


                    let savedPaymentPath:
                        string | null = null;


                    const receiptResult =
                        await (
                            window as any
                        )
                            .api
                            .payments
                            .saveReceiptAndQueue({
                                payment_id:
                                    receiptPaymentId,

                                data_url:
                                    receiptJpeg,
                            });


                    savedPaymentPath =
                        receiptResult?.archive_path ||
                        receiptResult?.managed_path ||
                        null;


                    setSavedPaymentFile(
                        receiptResult?.archive_path ||
                        receiptResult?.managed_path ||
                        null
                    );


                    console.log(
                        "MONEY RECEIPT AUTOMATION OK",
                        receiptResult
                    );


                    receiptStatusMessage +=
                        ` Money Receipt ${
                            receiptResult?.receipt_number
                            ||
                            receiptNumber
                        } generated and queued.`;

                }
                catch (
                    receiptError
                ) {

                    console.error(
                        "MONEY RECEIPT AUTOMATION ERROR",
                        receiptError
                    );


                    receiptStatusMessage +=
                        " Payment saved, but Money Receipt automation needs attention.";
                }
                finally {

                    if (
                        receiptNode
                    ) {

                        receiptNode.remove();
                    }
                }


                }


                setDialogOpen(false);





                const allocationSuccessMessage = advanceSaved > 0
                    ? `Payment received. Invoice allocation ${money(paymentAmount - advanceSaved)}, customer advance ${money(advanceSaved)}.`
                    : allocationRows.length > 1
                        ? `Payment auto-allocated across ${allocationRows.length} Invoices.`
                        : `Payment received for ${invoice?.invoice_number || 'Customer'}.`;


                setSuccess(
                    `${allocationSuccessMessage}${receiptStatusMessage}`
                );


                await load();

            }
            catch (
                saveError
            ) {

                console.error(
                    "RECEIVE PAYMENT ERROR",
                    saveError
                );

                setError(
                    paymentError(
                        saveError
                    )
                );
            }
            finally {

                setSaving(false);
            }
        };


    const refreshPaymentLedger =
        async () => {

            const [
                nextRows,
                nextSummary,
            ] =
                await Promise.all([
                    PaymentService.list(),
                    PaymentService.summary(),
                ]);


            setRows(
                nextRows
            );

            setSummary(
                nextSummary
            );
        };


    /* SPECTRA_PAYMENTS_GROUP_PREVIEW_OPEN_V2 */
    const openReceiptFile =
        async (
            row:
                PaymentLedgerRow
        ) => {

            const groupId =
                String(
                    row.payment_group_id
                    ||
                    ""
                )
                    .trim();


            const groupRows =
                (
                    groupId
                        ? rows
                            .filter(
                                (
                                    item
                                ) =>
                                    String(
                                        item.payment_group_id
                                        ||
                                        ""
                                    )
                                        .trim()
                                    ===
                                    groupId
                            )
                        : [
                            row,
                        ]
                )
                    .slice()
                    .sort(
                        (
                            left,
                            right
                        ) =>
                            Number(
                                left.id
                            )
                            -
                            Number(
                                right.id
                            )
                    );


            const leadRow =
                groupRows[0]
                ||
                row;


            let filePath =
                String(
                    leadRow
                        ?.receipt_archive_path
                    ||
                    leadRow
                        ?.receipt_path
                    ||
                    row.receipt_archive_path
                    ||
                    row.receipt_path
                    ||
                    ""
                )
                    .trim();


            try {

                const api =
                    (
                        window as any
                    )
                        ?.api;


                const openFile =
                    api
                        ?.files
                        ?.open;


                if (
                    typeof openFile
                    !==
                    "function"
                ) {

                    throw new Error(
                        "File Open service is unavailable. Restart Spectra ERP."
                    );
                }


                /*
                 * Missing file:
                 * generate it directly from the visible,
                 * group-aware Money Receipt preview.
                 */
                if (!filePath) {

                    if (
                        groupRows.length > 1
                        &&
                        showPaymentRemainingDue ===
                            null
                    ) {

                        const customerId =
                            Number(
                                row.customer_id
                                ||
                                0
                            );


                        if (
                            customerId > 0
                            &&
                            typeof api
                                ?.payments
                                ?.getCustomerPosition
                                ===
                                "function"
                        ) {

                            const position =
                                await api
                                    .payments
                                    .getCustomerPosition(
                                        customerId
                                    );


                            setShowPaymentRemainingDue(
                                Math.max(
                                    0,
                                    Number(
                                        position
                                            ?.due_amount
                                        ||
                                        0
                                    )
                                )
                            );


                            await new Promise<void>(
                                (
                                    resolve
                                ) => {

                                    window
                                        .requestAnimationFrame(
                                            () => {

                                                window
                                                    .requestAnimationFrame(
                                                        () =>
                                                            resolve()
                                                    );
                                            }
                                        );
                                }
                            );
                        }
                    }


                    const preview =
                        document
                            .getElementById(
                                "spectra-money-receipt-preview-paper"
                            );


                    if (!preview) {

                        throw new Error(
                            "Money Receipt preview is not available."
                        );
                    }


                    const jpeg =
                        await toJpeg(
                            preview as HTMLElement,
                            {
                                quality:
                                    0.95,

                                pixelRatio:
                                    2,

                                backgroundColor:
                                    "#ffffff",

                                cacheBust:
                                    true,
                            }
                        );


                    const saveReceipt =
                        api
                            ?.payments
                            ?.saveReceiptAndQueue;


                    if (
                        typeof saveReceipt
                        !==
                        "function"
                    ) {

                        throw new Error(
                            "Money Receipt save service is unavailable. Restart Spectra ERP."
                        );
                    }


                    const receiptResult =
                        await saveReceipt({
                            payment_id:
                                Number(
                                    leadRow.id
                                ),

                            data_url:
                                jpeg,
                        });


                    filePath =
                        String(
                            receiptResult
                                ?.archive_path
                            ||
                            receiptResult
                                ?.managed_path
                            ||
                            ""
                        )
                            .trim();


                    if (!filePath) {

                        throw new Error(
                            "Money Receipt was generated but no saved file path was returned."
                        );
                    }


                    setSavedPaymentFile(
                        filePath
                    );


                    await refreshPaymentLedger();
                }


                const result =
                    await openFile(
                        filePath
                    );


                if (
                    !result
                    ||
                    result.success
                    !==
                    true
                ) {

                    throw new Error(
                        result?.error
                        ||
                        "Money Receipt file could not be opened."
                    );
                }

            }
            catch (
                openError:
                    any
            ) {

                console.error(
                    "MONEY RECEIPT GENERATE/OPEN ERROR",
                    openError
                );


                window.alert(
                    openError?.message
                    ||
                    "Money Receipt file could not be generated or opened."
                );
            }
        };


    const handleShowPayment =
        (
            row:
                PaymentLedgerRow
        ) => {

            setShowPaymentRow(
                row
            );


            setShowPaymentRemainingDue(
                null
            );


            const groupId =
                String(
                    row.payment_group_id
                    ||
                    ""
                )
                    .trim();


            const customerId =
                Number(
                    row.customer_id
                    ||
                    0
                );


            if (
                groupId
                &&
                customerId > 0
            ) {

                const getPosition =
                    (
                        window as any
                    )
                        ?.api
                        ?.payments
                        ?.getCustomerPosition;


                if (
                    typeof getPosition
                    ===
                    "function"
                ) {

                    void getPosition(
                        customerId
                    )
                        .then(
                            (
                                position:
                                    any
                            ) => {

                                setShowPaymentRemainingDue(
                                    Math.max(
                                        0,
                                        Number(
                                            position
                                                ?.due_amount
                                            ||
                                            0
                                        )
                                    )
                                );
                            }
                        )
                        .catch(
                            (
                                positionError:
                                    any
                            ) => {

                                console.error(
                                    "MONEY RECEIPT CUSTOMER DUE LOOKUP ERROR",
                                    positionError
                                );
                            }
                        );
                }
            }
        };


    const handleEditPayment =
        async (
            row:
                any
        ) => {

            const amountText =
                window.prompt(
                    "Payment Amount",
                    String(
                        row.amount
                        ||
                        ""
                    )
                );


            if (
                amountText ===
                null
            ) {

                return;
            }


            const amount =
                Number(
                    amountText
                );


            if (
                !Number.isFinite(
                    amount
                )
                ||
                amount <= 0
            ) {

                window.alert(
                    "Payment Amount must be greater than zero."
                );

                return;
            }


            const paymentDate =
                window.prompt(
                    "Payment Date (YYYY-MM-DD)",
                    String(
                        row.payment_date
                        ||
                        ""
                    ).slice(
                        0,
                        10
                    )
                );


            if (
                paymentDate ===
                null
            ) {

                return;
            }


            if (
                !/^\d{4}-\d{2}-\d{2}$/
                    .test(
                        paymentDate.trim()
                    )
            ) {

                window.alert(
                    "Use Payment Date format YYYY-MM-DD."
                );

                return;
            }


            const reference =
                window.prompt(
                    "Reference",
                    row.reference
                    ||
                    ""
                );


            if (
                reference ===
                null
            ) {

                return;
            }


            const notes =
                window.prompt(
                    "Notes",
                    row.notes
                    ||
                    ""
                );


            if (
                notes ===
                null
            ) {

                return;
            }


            try {

                await PaymentService
                    .update(
                        Number(
                            row.id
                        ),
                        {
                            payment_date:
                                paymentDate.trim(),

                            amount,

                            reference:
                                reference.trim()
                                ||
                                null,

                            notes:
                                notes.trim()
                                ||
                                null,
                        }
                    );


                await refreshPaymentLedger();


                window.alert(
                    "Payment updated successfully."
                );
            }
            catch (
                error:
                    any
            ) {

                console.error(
                    "PAYMENT UPDATE ERROR",
                    error
                );


                window.alert(
                    error?.message
                    ||
                    "Payment could not be updated."
                );
            }
        };


    const handleDeletePayment =
        async (
            row:
                any
        ) => {

            const confirmed =
                window.confirm(
                    `Delete payment ৳ ${Number(
                        row.amount
                        ||
                        0
                    ).toLocaleString()} for ${row.invoice_number || "this Invoice"}?`
                );


            if (!confirmed) {

                return;
            }


            try {

                await PaymentService
                    .delete(
                        Number(
                            row.id
                        )
                    );


                await refreshPaymentLedger();


                window.alert(
                    "Payment deleted successfully."
                );
            }
            catch (
                error:
                    any
            ) {

                console.error(
                    "PAYMENT DELETE ERROR",
                    error
                );


                window.alert(
                    error?.message
                    ||
                    "Payment could not be deleted."
                );
            }
        };

    return (

        <DashboardLayout
            sidebar={
                <DashboardSidebar />
            }
            header={
                <DashboardHeader />
            }
        >

            <Box
                className="spectra-payments-page"
            >

                <Box
                    className="spectra-payments-header"
                >

                    <Box>

                        <Typography
                            className="spectra-payments-title"
                        >
                            Payment Management
                        </Typography>

                        <Typography
                            className="spectra-payments-subtitle"
                        >
                            Receive and monitor customer invoice payments.
                        </Typography>

                    </Box>


                    <Button
                        variant="contained"
                        startIcon={
                            <AddRounded />
                        }
                        onClick={
                            openReceive
                        }
                        className="spectra-payment-primary"
                    >
                        Receive Payment
                    </Button>

                </Box>


                {
                    success
                    && (
                        <Alert
                            severity="success"
                        >
                            {success}


                            {
                                savedPaymentFile &&
                                <Button
                                    size="small"
                                    sx={{
                                        ml:2,
                                    }}
                                    onClick={() =>
                                        window.api.files.open(
                                            savedPaymentFile
                                        )
                                    }
                                >
                                    Open File
                                </Button>
                            }

                        </Alert>
                    )
                }


                {
                    error
                    &&
                    !dialogOpen
                    && (
                        <Alert
                            severity="error"
                        >
                            {error}
                        </Alert>
                    )
                }


                <Box
                    className="spectra-payment-kpis"
                >

                    <Paper
                        elevation={0}
                        className="spectra-payment-kpi spectra-payment-kpi-total"
                    >
                        <Box className="spectra-payment-kpi-icon">
                            <PaymentsOutlined />
                        </Box>

                        <Box className="spectra-payment-kpi-copy">
                            <Typography>
                                Total Received
                            </Typography>

                            <strong>
                                {
                                    <TakaText text={money(
                                        summary.total_received
                                    )} />
                                }
                            </strong>
                        </Box>
                    </Paper>


                    <Paper
                        elevation={0}
                        className="spectra-payment-kpi spectra-payment-kpi-today"
                    >
                        <Box className="spectra-payment-kpi-icon">
                            <AccessTimeOutlined />
                        </Box>

                        <Box className="spectra-payment-kpi-copy">
                            <Typography>
                                Today
                            </Typography>

                            <strong>
                                {
                                    <TakaText text={money(
                                        summary.today_received
                                    )} />
                                }
                            </strong>
                        </Box>
                    </Paper>


                    <Paper
                        elevation={0}
                        className="spectra-payment-kpi spectra-payment-kpi-week"
                    >
                        <Box className="spectra-payment-kpi-icon">
                            <DateRangeOutlined />
                        </Box>

                        <Box className="spectra-payment-kpi-copy">
                            <Typography>
                                This Week
                            </Typography>

                            <strong>
                                {
                                    <TakaText text={money(
                                        summary.week_received
                                    )} />
                                }
                            </strong>
                        </Box>
                    </Paper>


                    <Paper
                        elevation={0}
                        className="spectra-payment-kpi spectra-payment-kpi-month"
                    >
                        <Box className="spectra-payment-kpi-icon">
                            <CalendarMonthOutlined />
                        </Box>

                        <Box className="spectra-payment-kpi-copy">
                            <Typography>
                                This Month
                            </Typography>

                            <strong>
                                {
                                    <TakaText text={money(
                                        summary.month_received
                                    )} />
                                }
                            </strong>
                        </Box>
                    </Paper>


                    <Paper
                        elevation={0}
                        className="spectra-payment-kpi spectra-payment-kpi-transactions"
                    >
                        <Box className="spectra-payment-kpi-icon">
                            <ReceiptLongOutlined />
                        </Box>

                        <Box className="spectra-payment-kpi-copy">
                            <Typography>
                                Transactions
                            </Typography>

                            <strong>
                                {
                                    summary.payment_count
                                }
                            </strong>
                        </Box>
                    </Paper>

                </Box>


                <Paper
                    elevation={0}
                    className="spectra-payment-ledger"
                >

                    <Box
                        className="spectra-payment-toolbar"
                    >

                        <Box>
                            <Typography
                                className="spectra-payment-panel-title"
                            >
                                Payment History
                            </Typography>

                            <Typography
                                className="spectra-payment-panel-subtitle"
                            >
                                Invoice payment ledger
                            </Typography>
                        </Box>


                        <Box
                            className="spectra-payment-filters"
                        >

                            <TextField
                                size="small"
                                value={
                                    search
                                }
                                onChange={
                                    (
                                        event
                                    ) =>
                                        setSearch(
                                            event.target.value
                                        )
                                }
                                placeholder="Search payments..."
                                InputProps={{
                                    startAdornment: (
                                        <InputAdornment
                                            position="start"
                                        >
                                            <SearchRounded
                                                fontSize="small"
                                            />
                                        </InputAdornment>
                                    ),
                                }}
                            />


                            <TextField
                                select
                                size="small"
                                value={
                                    methodFilter
                                }
                                onChange={
                                    (
                                        event
                                    ) =>
                                        setMethodFilter(
                                            event.target.value
                                        )
                                }
                            >
                                <MenuItem
                                    value=""
                                >
                                    All Methods
                                </MenuItem>

                                {
                                    methods.map(
                                        (
                                            method
                                        ) => (
                                            <MenuItem
                                                key={
                                                    method
                                                }
                                                value={
                                                    method
                                                }
                                            >
                                                {
                                                    method
                                                }
                                            </MenuItem>
                                        )
                                    )
                                }
                            </TextField>

                        </Box>

                    </Box>


                    <TableContainer>

                        <Table
                            size="small"
                        >

                            <TableHead>

                                <TableRow>
                                    <TableCell>
                                        Date
                                    </TableCell>

                                    <TableCell>
                                        Customer
                                    </TableCell>

                                    <TableCell>
                                        Invoice
                                    </TableCell>

                                    <TableCell>
                                        Method
                                    </TableCell>

                                    <TableCell>
                                        Reference
                                    </TableCell>

                                    <TableCell
                                        align="right"
                                    >
                                        Amount
                                    </TableCell>

                                    <TableCell>
                                        Received By
                                    </TableCell>

                                    <TableCell
                                        align="right"
                                    >
                                        Actions
                                    </TableCell>
                                </TableRow>

                            </TableHead>


                            <TableBody>

                                {
                                    loading
                                    ? (
                                        <TableRow>

                                            <TableCell
                                                colSpan={8}
                                                align="center"
                                                className="spectra-payment-empty"
                                            >
                                                <CircularProgress
                                                    size={24}
                                                />
                                            </TableCell>

                                        </TableRow>
                                    )
                                    :
                                    visibleRows.length
                                    ===
                                    0
                                    ? (
                                        <TableRow>

                                            <TableCell
                                                colSpan={8}
                                                align="center"
                                                className="spectra-payment-empty"
                                            >
                                                No payment transactions found.
                                            </TableCell>

                                        </TableRow>
                                    )
                                    :
                                    visibleRows.map(
                                        (
                                            row
                                        ) => (

                                            <TableRow
                                                key={
                                                    row.id
                                                }
                                            >

                                                <TableCell>
                                                    {
                                                        String(
                                                            row.payment_date
                                                        ).slice(
                                                            0,
                                                            10
                                                        )
                                                    }
                                                </TableCell>


                                                <TableCell>
                                                    <Typography
                                                        className="spectra-payment-customer"
                                                    >
                                                        {
                                                            row.customer_name
                                                        }
                                                    </Typography>

                                                    {
                                                        row.company_name
                                                        && (
                                                            <Typography
                                                                className="spectra-payment-company"
                                                            >
                                                                {
                                                                    row.company_name
                                                                }
                                                            </Typography>
                                                        )
                                                    }
                                                </TableCell>


                                                <TableCell>
                                                    {
                                                        row.invoice_number
                                                    }
                                                </TableCell>


                                                <TableCell>

                                                    <Chip
                                                        size="small"
                                                        label={
                                                            row.payment_method
                                                        }
                                                        className={
                                                            methodClass(
                                                                row.payment_method
                                                            )
                                                        }
                                                    />

                                                </TableCell>


                                                <TableCell>
                                                    {
                                                        row.reference
                                                        ||
                                                        "—"
                                                    }
                                                </TableCell>


                                                <TableCell
                                                    align="right"
                                                    className="spectra-payment-amount"
                                                >
                                                    {
                                                        <TakaText text={money(
                                                            row.amount
                                                        )} />
                                                    }
                                                </TableCell>


                                                
                                                <TableCell>
                                                    {
                                                        row.received_by_name
                                                        ||
                                                        "—"
                                                    }
                                                </TableCell>

                                                <TableCell
                                                    align="right"
                                                >
                                                    <Box
                                                        sx={{
                                                            display:
                                                                "flex",

                                                            justifyContent:
                                                                "flex-end",

                                                            gap:
                                                                0.75,

                                                            whiteSpace:
                                                                "nowrap",
                                                        }}
                                                    >
                                                        <Tooltip
                                                            title="Show Money Receipt"
                                                        >
                                                            <IconButton
                                                                size="small"
                                                                aria-label="Show Money Receipt"
                                                                onClick={
                                                                    () =>
                                                                        handleShowPayment(
                                                                            row
                                                                        )
                                                                }
                                                                sx={{
                                                                    width:
                                                                        30,

                                                                    height:
                                                                        30,

                                                                    p:
                                                                        0,

                                                                    mx:
                                                                        0.375,

                                                                    border:
                                                                        "1px solid rgba(249,115,22,0.45)",

                                                                    borderRadius:
                                                                        "8px",

                                                                    color:
                                                                        "#F97316",

                                                                    "&:hover": {
                                                                        borderColor:
                                                                            "#F97316",

                                                                        background:
                                                                            "rgba(249,115,22,0.10)",
                                                                    },
                                                                }}
                                                            >
                                                                <VisibilityOutlined
                                                                    sx={{
                                                                        fontSize:
                                                                            18,
                                                                    }}
                                                                />
                                                            </IconButton>
                                                        </Tooltip>

                                                        <Tooltip
                                                            title="Edit Payment"
                                                        >
                                                            <IconButton
                                                                size="small"
                                                                aria-label="Edit Payment"
                                                                onClick={
                                                                    () =>
                                                                        handleEditPayment(
                                                                            row
                                                                        )
                                                                }
                                                                sx={{
                                                                    width:
                                                                        30,

                                                                    height:
                                                                        30,

                                                                    p:
                                                                        0,

                                                                    mx:
                                                                        0.375,

                                                                    border:
                                                                        "1px solid rgba(249,115,22,0.45)",

                                                                    borderRadius:
                                                                        "8px",

                                                                    color:
                                                                        "#F97316",

                                                                    "&:hover": {
                                                                        borderColor:
                                                                            "#F97316",

                                                                        background:
                                                                            "rgba(249,115,22,0.10)",
                                                                    },
                                                                }}
                                                            >
                                                                <EditOutlined
                                                                    sx={{
                                                                        fontSize:
                                                                            18,
                                                                    }}
                                                                />
                                                            </IconButton>
                                                        </Tooltip>

                                                        <Tooltip
                                                            title="Delete Payment"
                                                        >
                                                            <IconButton
                                                                size="small"
                                                                aria-label="Delete Payment"
                                                                onClick={
                                                                    () =>
                                                                        handleDeletePayment(
                                                                            row
                                                                        )
                                                                }
                                                                sx={{
                                                                    width:
                                                                        30,

                                                                    height:
                                                                        30,

                                                                    p:
                                                                        0,

                                                                    mx:
                                                                        0.375,

                                                                    border:
                                                                        "1px solid rgba(239,68,68,0.45)",

                                                                    borderRadius:
                                                                        "8px",

                                                                    color:
                                                                        "#EF4444",

                                                                    "&:hover": {
                                                                        borderColor:
                                                                            "#EF4444",

                                                                        background:
                                                                            "rgba(239,68,68,0.10)",
                                                                    },
                                                                }}
                                                            >
                                                                <DeleteOutlineOutlined
                                                                    sx={{
                                                                        fontSize:
                                                                            18,
                                                                    }}
                                                                />
                                                            </IconButton>
                                                        </Tooltip>
                                                    </Box>
                                                </TableCell>

                                            </TableRow>
                                        )
                                    )
                                }

                            </TableBody>

                        </Table>

                    </TableContainer>

                </Paper>


                                {/* SPECTRA MONEY RECEIPT WHITE PAPER V1 */}
{/* SPECTRA MONEY RECEIPT PREVIEW */}
                <Dialog
                    open={
                        Boolean(
                            showPaymentRow
                        )
                    }
                    onClose={
                        () =>
                            setShowPaymentRow(
                                null
                            )
                    }
                    fullWidth
                    maxWidth="md"
                >
                    <DialogTitle
                        sx={{
                            borderBottom:
                                "1px solid rgba(148,163,184,0.14)",
                        }}
                    >
                        <Typography
                            sx={{
                                fontWeight:
                                    900,

                                fontSize:
                                    18,
                            }}
                        >
                            Money Receipt
                        </Typography>

                        <Typography
                            sx={{
                                mt:
                                    0.35,

                                color:
                                    "#84909E",

                                fontSize:
                                    12,
                            }}
                        >
                            Customer payment receipt
                        </Typography>
                    </DialogTitle>


                    <DialogContent
                        sx={{
                            p:
                                3,
                        }}
                    >
                        {
                            showPaymentRow
                            && (
                                <Box
                                    id="spectra-money-receipt-preview-paper"
                                    sx={{
                                        mt:
                                            1,

                                        overflow:
                                            "hidden",

                                        border:
                                            "1px solid rgba(148,163,184,0.18)",

                                        borderRadius:
                                            "18px",

                                        background:
                                            "#FFFFFF",
                                        color:
                                            "#111827",
                                    }}
                                >
                                    <Box
                                        sx={{
                                            height:
                                                5,

                                            background:
                                                "#F97316",
                                        }}
                                    />


                                    <Box
                                        sx={{
                                            display:
                                                "flex",

                                            alignItems:
                                                "flex-start",

                                            justifyContent:
                                                "space-between",

                                            gap:
                                                3,

                                            p:
                                                3,
                                        }}
                                    >
                                        
<Box>
                                            <Box
                                                component="img"
                                                src={
                                                    receiptLogoPrint
                                                }
                                                alt="Spectra"
                                                sx={{
                                                    display:
                                                        "block",

                                                    width:
                                                        165,

                                                    maxWidth:
                                                        "100%",

                                                    height:
                                                        "auto",

                                                    maxHeight:
                                                        72,

                                                    objectFit:
                                                        "contain",

                                                    objectPosition:
                                                        "left center",
                                                }}
                                            />

                                            <Typography
                                                sx={{
                                                    mt:
                                                        0.8,

                                                    color:
                                                        "#64748B",

                                                    fontSize:
                                                        12,
                                                }}
                                            >
                                                Official Customer Payment Record
                                            </Typography>
                                        </Box>



                                        <Box
                                            sx={{
                                                textAlign:
                                                    "right",
                                            }}
                                        >
                                            <Typography
                                                sx={{
                                                    color:
                                                        "#F97316",

                                                    fontWeight:
                                                        950,

                                                    letterSpacing:
                                                        1.2,

                                                    fontSize:
                                                        13,
                                                }}
                                            >
                                                MONEY RECEIPT
                                            </Typography>

                                            <Typography
                                                sx={{
                                                    mt:
                                                        0.5,

                                                    fontWeight:
                                                        900,

                                                    fontSize:
                                                        22,
                                                }}
                                            >
                                                Payment #
                                                {
                                                    String(
                                                        receiptPreviewLeadRow?.id
                                                        ||
                                                        showPaymentRow.id
                                                    ).padStart(
                                                        6,
                                                        "0"
                                                    )
                                                }
                                            </Typography>

                                            <Typography
                                                sx={{
                                                    mt:
                                                        0.35,

                                                    color:
                                                        "#64748B",

                                                    fontSize:
                                                        12,
                                                }}
                                            >
                                                {
                                                    String(
                                                        showPaymentRow.payment_date
                                                        ||
                                                        ""
                                                    ).slice(
                                                        0,
                                                        10
                                                    )
                                                }
                                            </Typography>
                                        </Box>
                                    </Box>


                                    <Box
                                        sx={{
                                            mx:
                                                3,

                                            borderTop:
                                                "1px solid rgba(148,163,184,0.14)",
                                        }}
                                    />


                                    <Box
                                        sx={{
                                            p:
                                                3,

                                            display:
                                                "grid",

                                            gridTemplateColumns: {
                                                xs:
                                                    "1fr",

                                                sm:
                                                    "repeat(2, minmax(0,1fr))",
                                            },

                                            gap:
                                                2.2,
                                        }}
                                    >
                                        <Box>
                                            <Typography
                                                sx={{
                                                    color:
                                                        "#64748B",

                                                    fontSize:
                                                        11,

                                                    fontWeight:
                                                        800,
                                                }}
                                            >
                                                RECEIVED FROM
                                            </Typography>

                                            <Typography
                                                sx={{
                                                    mt:
                                                        0.45,

                                                    fontWeight:
                                                        900,

                                                    fontSize:
                                                        16,
                                                }}
                                            >
                                                {
                                                    showPaymentRow.customer_name
                                                    ||
                                                    "—"
                                                }
                                            </Typography>

                                            {
                                                showPaymentRow.company_name
                                                && (
                                                    <Typography
                                                        sx={{
                                                            mt:
                                                                0.25,

                                                            color:
                                                                "#475569",

                                                            fontSize:
                                                                12,
                                                        }}
                                                    >
                                                        {
                                                            showPaymentRow.company_name
                                                        }
                                                    </Typography>
                                                )
                                            }
                                        

                                            {
                                                showPaymentRow.customer_mobile
                                                && (
                                                    <Typography
                                                        sx={{
                                                            mt:
                                                                0.55,

                                                            color:
                                                                "#475569",

                                                            fontSize:
                                                                12,

                                                            lineHeight:
                                                                1.45,
                                                        }}
                                                    >
                                                        <strong>
                                                            Mobile:
                                                        </strong>{" "}
                                                        {
                                                            showPaymentRow.customer_mobile
                                                        }
                                                    </Typography>
                                                )
                                            }


                                            {
                                                showPaymentRow.customer_address
                                                && (
                                                    <Typography
                                                        sx={{
                                                            mt:
                                                                0.3,

                                                            maxWidth:
                                                                360,

                                                            color:
                                                                "#475569",

                                                            fontSize:
                                                                12,

                                                            lineHeight:
                                                                1.45,

                                                            whiteSpace:
                                                                "pre-wrap",
                                                        }}
                                                    >
                                                        <strong>
                                                            Address:
                                                        </strong>{" "}
                                                        {
                                                            showPaymentRow.customer_address
                                                        }
                                                    </Typography>
                                                )
                                            }

                                        </Box>


                                        <Box
                                            sx={{
                                                textAlign: {
                                                    xs:
                                                        "left",

                                                    sm:
                                                        "right",
                                                },
                                            }}
                                        >
                                            <Typography
                                                sx={{
                                                    color:
                                                        "#64748B",

                                                    fontSize:
                                                        11,

                                                    fontWeight:
                                                        800,
                                                }}
                                            >
                                                AMOUNT RECEIVED
                                            </Typography>

                                            <Typography
                                                sx={{
                                                    mt:
                                                        0.35,

                                                    color:
                                                        "#F97316",

                                                    fontWeight:
                                                        950,

                                                    fontSize:
                                                        27,
                                                }}
                                            >
                                                <TakaSymbol /> {
                                                    Number(
                                                        receiptPreviewAmount
                                                        ||
                                                        0
                                                    ).toLocaleString(
                                                        undefined,
                                                        {
                                                            minimumFractionDigits:
                                                                2,

                                                            maximumFractionDigits:
                                                                2,
                                                        }
                                                    )
                                                }
                                            </Typography>
                                        </Box>


                                        {
                                            receiptPreviewRows.length > 1
                                            && (
                                                <Box
                                                    sx={{
                                                        gridColumn:
                                                            "1 / -1",

                                                        mt:
                                                            1,

                                                        p:
                                                            2,

                                                        border:
                                                            "1px solid rgba(148,163,184,0.13)",

                                                        borderRadius:
                                                            "14px",

                                                        background:
                                                            "#F8FAFC",
                                                    }}
                                                >
                                                    <Typography
                                                        sx={{
                                                            color:
                                                                "#64748B",

                                                            fontSize:
                                                                11,

                                                            fontWeight:
                                                                900,

                                                            mb:
                                                                1,
                                                        }}
                                                    >
                                                        APPLIED TO
                                                    </Typography>


                                                    {
                                                        receiptPreviewRows
                                                            .map(
                                                                (
                                                                    item
                                                                ) => (
                                                                    <Box
                                                                        key={
                                                                            item.id
                                                                        }
                                                                        sx={{
                                                                            display:
                                                                                "flex",

                                                                            justifyContent:
                                                                                "space-between",

                                                                            gap:
                                                                                2,

                                                                            py:
                                                                                0.45,
                                                                        }}
                                                                    >
                                                                        <Typography
                                                                            sx={{
                                                                                fontWeight:
                                                                                    800,
                                                                            }}
                                                                        >
                                                                            {
                                                                                item.invoice_number
                                                                            }
                                                                        </Typography>

                                                                        <Typography
                                                                            sx={{
                                                                                fontWeight:
                                                                                    800,
                                                                            }}
                                                                        >
                                                                            <TakaSymbol />{" "}
                                                                            {
                                                                                Number(
                                                                                    item.amount
                                                                                    ||
                                                                                    0
                                                                                )
                                                                                    .toLocaleString(
                                                                                        undefined,
                                                                                        {
                                                                                            minimumFractionDigits:
                                                                                                2,

                                                                                            maximumFractionDigits:
                                                                                                2,
                                                                                        }
                                                                                    )
                                                                            }
                                                                        </Typography>
                                                                    </Box>
                                                                )
                                                            )
                                                    }


                                                    <Box
                                                        sx={{
                                                            mt:
                                                                1.25,

                                                            pt:
                                                                1.25,

                                                            borderTop:
                                                                "1px solid rgba(148,163,184,0.16)",

                                                            display:
                                                                "grid",

                                                            gridTemplateColumns: {
                                                                xs:
                                                                    "1fr",

                                                                sm:
                                                                    "repeat(2,minmax(0,1fr))",
                                                            },

                                                            gap:
                                                                1,
                                                        }}
                                                    >
                                                        <Box>
                                                            <Typography
                                                                sx={{
                                                                    color:
                                                                        "#64748B",

                                                                    fontSize:
                                                                        11,

                                                                    fontWeight:
                                                                        800,
                                                                }}
                                                            >
                                                                PREVIOUS DUE
                                                            </Typography>

                                                            <Typography
                                                                sx={{
                                                                    mt:
                                                                        0.3,

                                                                    fontWeight:
                                                                        900,
                                                                }}
                                                            >
                                                                {
                                                                    showPaymentRemainingDue ===
                                                                        null
                                                                        ? "Loading..."
                                                                        : (
                                                                            <>
                                                                                <TakaSymbol />{" "}
                                                                                {
                                                                                    receiptPreviewPreviousDue
                                                                                        .toLocaleString(
                                                                                            undefined,
                                                                                            {
                                                                                                minimumFractionDigits:
                                                                                                    2,

                                                                                                maximumFractionDigits:
                                                                                                    2,
                                                                                            }
                                                                                        )
                                                                                }
                                                                            </>
                                                                        )
                                                                }
                                                            </Typography>
                                                        </Box>


                                                        <Box>
                                                            <Typography
                                                                sx={{
                                                                    color:
                                                                        "#64748B",

                                                                    fontSize:
                                                                        11,

                                                                    fontWeight:
                                                                        800,
                                                                }}
                                                            >
                                                                REMAINING DUE
                                                            </Typography>

                                                            <Typography
                                                                sx={{
                                                                    mt:
                                                                        0.3,

                                                                    color:
                                                                        "#F97316",

                                                                    fontWeight:
                                                                        950,
                                                                }}
                                                            >
                                                                {
                                                                    showPaymentRemainingDue ===
                                                                        null
                                                                        ? "Loading..."
                                                                        : (
                                                                            <>
                                                                                <TakaSymbol />{" "}
                                                                                {
                                                                                    receiptPreviewRemainingDue
                                                                                        .toLocaleString(
                                                                                            undefined,
                                                                                            {
                                                                                                minimumFractionDigits:
                                                                                                    2,

                                                                                                maximumFractionDigits:
                                                                                                    2,
                                                                                            }
                                                                                        )
                                                                                }
                                                                            </>
                                                                        )
                                                                }
                                                            </Typography>
                                                        </Box>
                                                    </Box>

                                                </Box>
                                            )
                                        }


                                        <Box
                                            sx={{
                                                gridColumn: {
                                                    sm:
                                                        "1 / -1",
                                                },

                                                display:
                                                    "grid",

                                                gridTemplateColumns: {
                                                    xs:
                                                        "1fr",

                                                    sm:
                                                        "repeat(2, minmax(0,1fr))",
                                                },

                                                gap:
                                                    1.5,

                                                mt:
                                                    1,

                                                p:
                                                    2,

                                                border:
                                                    "1px solid rgba(148,163,184,0.13)",

                                                borderRadius:
                                                    "14px",

                                                background:
                                                    "#F8FAFC",
                                            }}
                                        >
                                            <Typography>
                                                <strong>Selected Allocation:</strong>{" "}
                                                {
                                                    showPaymentRow.invoice_number
                                                    ||
                                                    "—"
                                                }
                                            </Typography>

                                            <Typography>
                                                <strong>Method:</strong>{" "}
                                                {
                                                    showPaymentRow.payment_method
                                                    ||
                                                    "—"
                                                }
                                            </Typography>

                                            <Typography>
                                                <strong>Receiving Account:</strong>{" "}
                                                {
                                                    showPaymentRow.receiving_account_label
                                                    ||
                                                    showPaymentRow.payment_method
                                                    ||
                                                    "—"
                                                }
                                            </Typography>

                                            <Typography>
                                                <strong>Reference:</strong>{" "}
                                                {
                                                    showPaymentRow.reference
                                                    ||
                                                    "—"
                                                }
                                            </Typography>

                                            {
                                                showPaymentRow.payment_method ===
                                                    "Cheque"
                                                && (
                                                    <>
                                                        <Typography>
                                                            <strong>Cheque Bank:</strong>{" "}
                                                            {
                                                                showPaymentRow.cheque_bank_name
                                                                ||
                                                                "—"
                                                            }
                                                        </Typography>

                                                        <Typography>
                                                            <strong>Cheque No:</strong>{" "}
                                                            {
                                                                showPaymentRow.cheque_number
                                                                ||
                                                                "—"
                                                            }
                                                        </Typography>
                                                    </>
                                                )
                                            }

                                            <Typography>
                                                <strong>Received By:</strong>{" "}
                                                {
                                                    showPaymentRow.received_by_name
                                                    ||
                                                    "System Administrator"
                                                }
                                            </Typography>

                                            <Typography>
                                                <strong>Notes:</strong>{" "}
                                                {
                                                    showPaymentRow.notes
                                                    ||
                                                    "—"
                                                }
                                            </Typography>
                                        </Box>
                                    </Box>


                                    <Box
                                        sx={{
                                            px:
                                                3,

                                            py:
                                                2,

                                            display:
                                                "flex",

                                            justifyContent:
                                                "space-between",

                                            gap:
                                                2,

                                            color:
                                                "#64748B",

                                            fontSize:
                                                11,

                                            borderTop:
                                                "1px solid rgba(148,163,184,0.12)",
                                        }}
                                    >
                                        <span>
                                            Computer generated Money Receipt
                                        </span>

                                        <span>
                                            Thank you for your payment.
                                        </span>
                                    </Box>
                                </Box>
                            )
                        }
                    </DialogContent>


                    <DialogActions>

                        <Button
                            variant="contained"
                            onClick={
                                () => {

                                    if (
                                        showPaymentRow
                                    ) {

                                        void openReceiptFile(
                                            showPaymentRow
                                        );
                                    }
                                }
                            }
                            sx={{
                                background:
                                    "#F97316",

                                color:
                                    "#FFFFFF",

                                fontWeight:
                                    800,

                                "&:hover": {
                                    background:
                                        "#EA580C",
                                },
                            }}
                        >
                            {
                                receiptPreviewFilePath
                                    ? "Open File"
                                    : "Generate & Open File"
                            }
                        </Button>


                        <Button
                            onClick={
                                () =>
                                    setShowPaymentRow(
                                        null
                                    )
                            }
                        >
                            Close
                        </Button>

                    </DialogActions>
                </Dialog>

                <Dialog
                    open={
                        dialogOpen
                    }
                    onClose={
                        closeReceive
                    }
                    fullWidth
                    maxWidth="md"
                >

                    <DialogTitle>

                        <Typography
                            className="spectra-payment-dialog-title"
                        >
                            Receive Payment
                        </Typography>

                        <Typography
                            className="spectra-payment-dialog-subtitle"
                        >
                            Apply payment to an outstanding customer Invoice.
                        </Typography>

                    </DialogTitle>


                    <DialogContent>

                        {
                            error
                            && (
                                <Alert
                                    severity="error"
                                    className="spectra-payment-dialog-error"
                                >
                                    {error}
                                </Alert>
                            )
                        }


                        <Box
                            className="spectra-payment-form"
                        >

                            <TextField
                                select
                                label="Customer"
                                value={
                                    form.customer_id
                                }
                                onChange={
                                    (
                                        event
                                    ) => {

                                        setForm(
                                            (
                                                current
                                            ) => ({
                                                ...current,
                                                customer_id:
                                                    event.target.value,
                                                invoice_id:
                                                    "",
                                                amount:
                                                    "",
                                            })
                                        );

                                        const selectedCustomerId =
                                            Number(
                                                event.target.value
                                            );

                                        if(selectedCustomerId > 0){

                                            window.api.payments
                                                .getCustomerPosition(
                                                    selectedCustomerId
                                                )
                                                .then(
                                                    position => {

                                                        setPaymentPosition(
                                                            position
                                                        );


                                                        /*
                                                         * SPECTRA_PAYMENTS_FIFO_AUTO_ALLOCATION_V1
                                                         * Backend returns outstanding invoices
                                                         * oldest first.
                                                         */
                                                        const oldestInvoiceId =
                                                            Number(
                                                                position
                                                                    ?.invoices
                                                                    ?.[0]
                                                                    ?.invoice_id
                                                                ||
                                                                0
                                                            );


                                                        setForm(
                                                            (
                                                                current
                                                            ) => {

                                                                if (
                                                                    Number(
                                                                        current.customer_id
                                                                    )
                                                                    !==
                                                                    selectedCustomerId
                                                                ) {
                                                                    return current;
                                                                }


                                                                return {
                                                                    ...current,

                                                                    invoice_id:
                                                                        oldestInvoiceId > 0
                                                                            ? String(
                                                                                oldestInvoiceId
                                                                            )
                                                                            : "",

                                                                    amount:
                                                                        "",
                                                                };
                                                            }
                                                        );
                                                    }
                                                )
                                                .catch(
                                                    (
                                                        positionError:
                                                            any
                                                    ) => {

                                                        setPaymentPosition(
                                                            null
                                                        );

                                                        setError(
                                                            paymentError(
                                                                positionError
                                                            )
                                                        );
                                                    }
                                                );

                                        }
                                        else{

                                            setPaymentPosition(null);

                                        }
                                    }
                                }
                                fullWidth
                            >

                                <MenuItem
                                    value=""
                                >
                                    Select Customer
                                </MenuItem>


                                {
                                    customers.map(
                                        (
                                            customer
                                        ) => (

                                            <MenuItem
                                                key={
                                                    customer.id
                                                }
                                                value={
                                                    String(
                                                        customer.id
                                                    )
                                                }
                                            >
                                                {
                                                    customer.name
                                                }

                                                {
                                                    customer.company_name
                                                        ? ` — ${customer.company_name}`
                                                        : ""
                                                }
                                            </MenuItem>
                                        )
                                    )
                                }

                            </TextField>


                            <TextField
                                label="Invoice Allocation"
                                value={availableInvoices.length
                                  ? `Automatic FIFO (${availableInvoices.length} unpaid invoices)`
                                  : 'No due - full receipt goes to Customer Advance'}
                                disabled
                                fullWidth
                            />

                            <Box
                                className="spectra-payment-amount-box"
                            >

                                <TextField
                                    type="number"
                                    label="Payment Amount"
                                    value={
                                        form.amount
                                    }
                                    disabled={
                                        !customerId
                                    }
                                    onChange={
                                        (
                                            event
                                        ) =>
                                            setForm(
                                                (
                                                    current
                                                ) => ({
                                                    ...current,
                                                    amount:
                                                        event.target.value,
                                                })
                                            )
                                    }
                                    inputProps={{
                                        min:
                                            0,

                                        step:
                                            "0.01",
                                    }}
                                    /*
                                     * SPECTRA PAYMENT AMOUNT NO SPINNER V1
                                     */
                                    sx={{
                                        "& input[type=number]": {
                                            MozAppearance:
                                                "textfield",
                                        },

                                        "& input[type=number]::-webkit-outer-spin-button, & input[type=number]::-webkit-inner-spin-button": {
                                            WebkitAppearance:
                                                "none",

                                            margin:
                                                0,
                                        },
                                    }}
                                    fullWidth
                                />


                                <Button
                                    disabled={
                                        !customerId
                                    }
                                    onClick={
                                        () => {

                                            if (!customerId) return;

                                            setForm(
                                                (
                                                    current
                                                ) => ({
                                                    ...current,
                                                    amount:
                                                        String(
                                                            Number(
                                                                paymentPosition
                                                                    ?.due_amount
                                                                ||
                                                                0
                                                                ||
                                                                0
                                                            )
                                                        ),
                                                })
                                            );
                                        }
                                    }
                                    className="spectra-payment-full-due"
                                >
                                    Full Due
                                </Button>

                            </Box>


                            <Box sx={{ gridColumn:'1 / -1', color:'#f97316',fontWeight:700,fontSize:13 }}>
                              Customer Due: {money(customerOutstandingDueForPreview ?? 0)} | Expected Advance: {money(Math.max(0, amount - (customerOutstandingDueForPreview ?? 0)))}
                            </Box>

                            <TextField
                                label="Reference / Transaction No."
                                value={
                                    form.reference
                                }
                                onChange={
                                    (
                                        event
                                    ) =>
                                        setForm(
                                            (
                                                current
                                            ) => ({
                                                ...current,
                                                reference:
                                                    event.target.value,
                                            })
                                        )
                                }
                                fullWidth
                            />

                        </Box>


                        {
                            selectedInvoice
                            && (
                                <Box
                                    className="spectra-payment-invoice-summary"
                                >

                                    <Box>
                                        <span>
                                            Invoice Total
                                        </span>

                                        <strong>
                                            {
                                                <TakaText text={money(
                                                    selectedInvoice.total_amount
                                                )} />
                                            }
                                        </strong>
                                    </Box>


                                    <Box>
                                        <span>
                                            Already Paid
                                        </span>

                                        <strong>
                                            {
                                                <TakaText text={money(
                                                    selectedInvoice.paid_amount
                                                )} />
                                            }
                                        </strong>
                                    </Box>


                                    <Box>
                                        <span>
                                            Current Due
                                        </span>

                                        <strong>
                                            {
                                                <TakaText text={money(
                                                    selectedInvoice.due_amount
                                                )} />
                                            }
                                        </strong>
                                    </Box>


                                    <Box>
                                        <span>
                                            Remaining Due
                                        </span>

                                        <strong
                                            className="spectra-payment-orange"
                                        >
                                            {
                                                <TakaText text={money(
                                                    remainingDue
                                                )} />
                                            }
                                        </strong>
                                    </Box>

                                </Box>
                            )
                        }


                        <TextField
                            label="Notes"
                            value={
                                form.notes
                            }
                            onChange={
                                (
                                    event
                                ) =>
                                    setForm(
                                        (
                                            current
                                        ) => ({
                                            ...current,
                                            notes:
                                                event.target.value,
                                        })
                                    )
                            }
                            multiline
                            minRows={3}
                            fullWidth
                            className="spectra-payment-notes"
                        />

                    </DialogContent>


                    <DialogActions
                        className="spectra-payment-dialog-actions"
                    >

                        <Button
                            onClick={
                                closeReceive
                            }
                            disabled={
                                saving
                            }
                        >
                            Cancel
                        </Button>


                        <Button
                            variant="contained"
                            onClick={
                                receivePayment
                            }
                            disabled={
                                saving
                            }
                            startIcon={
                                saving
                                    ? (
                                        <CircularProgress
                                            size={16}
                                            color="inherit"
                                        />
                                    )
                                    : (
                                        <PaymentsOutlined />
                                    )
                            }
                            className="spectra-payment-primary"
                        >
                            {
                                saving
                                    ? "Receiving..."
                                    : "Receive Payment"
                            }
                        </Button>

                    </DialogActions>

                </Dialog>

            </Box>

        </DashboardLayout>
    );
}


