import CustomerFormDialog from "../../components/customer/CustomerFormDialog";
import { TakaSymbol, TakaText } from "../../components/common/TakaSymbol";

import SpectraLogo from "../../components/common/SpectraLogo";


import { toJpeg } from "html-to-image";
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
    Dialog,
    DialogActions,
    DialogContent,
    DialogTitle,
    IconButton,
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
    Tooltip,
    Typography,
} from "@mui/material";

import {
    AddRounded,
    DeleteOutlineRounded,
    EditOutlined,
    Inventory2Outlined,
    PaymentsOutlined,
    ReceiptLongOutlined,
    SearchRounded,
    VisibilityOutlined,
    WalletOutlined,
    LocationOnOutlined,
    PhoneOutlined
} from "@mui/icons-material";

import DashboardLayout
    from "../../components/layout/DashboardLayout";

import DashboardHeader
    from "../dashboard/DashboardHeader";

import DashboardSidebar
    from "../dashboard/DashboardSidebar";

import {
    InvoiceService,
    type InvoiceProductInput,
    type InvoiceRow,
    type InvoiceStatus,
} from "../../services/InvoiceService";

import "../../styles/payments.css";
import "../../styles/invoices.css";
/* INVOICE_LOGO_BUNDLED_ASSET_V1 */
import invoiceLogoOnDark from "../../assets/logo/Logo-Design-Woodworks-02-Dark-BG.png";
import invoiceLogoOnLight from "../../assets/logo/Logo-Design-Woodworks-01-Light-BG.png";


interface CustomerOption {

    id: number;

    customer_code?:
        string | null;

    name:
        string;

    company_name?:
        string | null;

    mobile?:
        string | null;

    is_active?:
        number;
}


interface InvoiceItemForm {

    key:
        string;

    product_name:
        string;

    material_type:
        string;

    service_type:
        string;

    quantity:
        string;

    unit:
        string;

    unit_price:
        string;

    discount:
        string;
}


interface InvoiceForm {

    sold_by:
        string;

    customer_id:
        string;

    invoice_date:
        string;

    due_date:
        string;

    discount_type:
        "Fixed" | "Percentage";

    discount:
        string;

    tax_rate:
        string;

    service_charge:
        string;

    notes:
        string;

    terms:
        string;
}


function localDate() {

    const date =
        new Date();

    const adjusted =
        new Date(
            date.getTime()
            -
            date.getTimezoneOffset()
            *
            60000
        );

    return adjusted
        .toISOString()
        .slice(
            0,
            10
        );
}


function createItem():
    InvoiceItemForm {

    return {

        key:
            `${Date.now()}-${Math.random()}`,

        product_name:
            "",

        material_type:
            "",

        service_type:
            "",

        quantity:
            "1",

        unit:
            "Pcs",

        unit_price:
            "0.00",

        discount:
            "0.00",
    };
}


function createForm():
    InvoiceForm {

    return {

        customer_id:
            "",

        sold_by:
            "",

        invoice_date:
            localDate(),

        due_date:
            "",

        discount_type:
            "Fixed",

        discount:
            "0",

        tax_rate:
            "0",

        service_charge:
            "0",

        notes:
            "",

        terms:
            "",
    };
}


function money(
    value:
        unknown
) {

    return Number(
        value
        ||
        0
    ).toLocaleString(
        "en-US",
        {
            minimumFractionDigits:
                2,

            maximumFractionDigits:
                2,
        }
    );
}



function integerToWords(
    value:
        number
): string {

    const ones = [
        "",
        "One",
        "Two",
        "Three",
        "Four",
        "Five",
        "Six",
        "Seven",
        "Eight",
        "Nine",
        "Ten",
        "Eleven",
        "Twelve",
        "Thirteen",
        "Fourteen",
        "Fifteen",
        "Sixteen",
        "Seventeen",
        "Eighteen",
        "Nineteen",
    ];


    const tens = [
        "",
        "",
        "Twenty",
        "Thirty",
        "Forty",
        "Fifty",
        "Sixty",
        "Seventy",
        "Eighty",
        "Ninety",
    ];


    const number =
        Math.floor(
            Math.max(
                0,
                value
            )
        );


    if (number === 0) {
        return "Zero";
    }


    const underHundred =
        (
            amount:
                number
        ) => {

            if (amount < 20) {
                return ones[amount];
            }


            const ten =
                Math.floor(
                    amount /
                    10
                );


            const one =
                amount %
                10;


            return (
                tens[ten]
                +
                (
                    one
                        ? ` ${ones[one]}`
                        : ""
                )
            );
        };


    const underThousand =
        (
            amount:
                number
        ) => {

            if (amount < 100) {
                return underHundred(
                    amount
                );
            }


            const hundred =
                Math.floor(
                    amount /
                    100
                );


            const rest =
                amount %
                100;


            return (
                `${ones[hundred]} Hundred`
                +
                (
                    rest
                        ? ` ${underHundred(rest)}`
                        : ""
                )
            );
        };


    let remaining =
        number;

    const parts:
        string[] =
        [];


    const crore =
        Math.floor(
            remaining /
            10000000
        );


    if (crore > 0) {

        parts.push(
            `${integerToWords(crore)} Crore`
        );

        remaining %=
            10000000;
    }


    const lakh =
        Math.floor(
            remaining /
            100000
        );


    if (lakh > 0) {

        parts.push(
            `${underThousand(lakh)} Lakh`
        );

        remaining %=
            100000;
    }


    const thousand =
        Math.floor(
            remaining /
            1000
        );


    if (thousand > 0) {

        parts.push(
            `${underThousand(thousand)} Thousand`
        );

        remaining %=
            1000;
    }


    if (remaining > 0) {

        parts.push(
            underThousand(
                remaining
            )
        );
    }


    return parts.join(
        " "
    );
}


function amountInWords(
    value:
        number
): string {

    const numericAmount =
        Number(
            value
            ||
            0
        );


    const negative =
        Number.isFinite(
            numericAmount
        )
        &&
        numericAmount < 0;


    const amount =
        Math.abs(
            Number.isFinite(
                numericAmount
            )
                ? numericAmount
                : 0
        );


    const taka =
        Math.floor(
            amount
        );


    const paisa =
        Math.round(
            (
                amount -
                taka
            )
            *
            100
        );


    let result =
        `${integerToWords(taka)} Taka`;


    if (paisa > 0) {

        result +=
            ` and ${integerToWords(paisa)} Paisa`;
    }


    return (
        (
            negative
                ? "Minus "
                : ""
        )
        +
        result
        +
        " Only"
    );
}


function itemAmount(
    item:
        InvoiceItemForm
) {

    const quantity =
        Number(
            item.quantity
            ||
            0
        );

    const rate =
        Number(
            item.unit_price
            ||
            0
        );

    const discount =
        Number(
            item.discount
            ||
            0
        );


    return Math.max(
        0,
        quantity
        *
        rate
        -
        discount
    );
}


function statusClass(
    status:
        string
) {

    return (
        "spectra-inv-status "
        +
        String(
            status
        )
            .toLowerCase()
            .replace(
                /\s+/g,
                "-"
            )
    );
}


export default function InvoicesPage() {

    const [
        rows,
        setRows,
    ] =
        useState<
            InvoiceRow[]
        >([]);


    const [
        allRows,
        setAllRows,
    ] =
        useState<
            InvoiceRow[]
        >([]);


    const [
        customers,
        setCustomers,
    ] =
        useState<
            CustomerOption[]
        >([]);


    const [
        search,
        setSearch,
    ] =
        useState("");


    const [
        status,
        setStatus,
    ] =
        useState<
            "" |
            InvoiceStatus
        >("");


    const [
        loading,
        setLoading,
    ] =
        useState(false);


    const [
        saving,
        setSaving,
    ] =
        useState(false);


    const [
        error,
        setError,
    ] =
        useState("");


    const [
        success,
        setSuccess,
    ] =
        useState("");


    const [
        savedInvoiceFile,
        setSavedInvoiceFile,
    ] =
        useState<string | null>(null);


    const invoicePrintCaptureRef =
        useRef<HTMLDivElement | null>(null);


    const [
        captureInvoiceDetail,
        setCaptureInvoiceDetail,
    ] =
        useState<any>(null);


    const [
        createOpen,
        setCreateOpen,
    ] =
        useState(false);


    


    const [
        customerDialogOpen,
        setCustomerDialogOpen,
    ] =
        useState(false);


    const [
        nextNumber,
        setNextNumber,
    ] =
        useState(
            "INV-00001"
        );


    const [
        form,
        setForm,
    ] =
        useState<
            InvoiceForm
        >(
            createForm()
        );


    const [
        items,
        setItems,
    ] =
        useState<
            InvoiceItemForm[]
        >([
            createItem(),
        ]);


    const [
        editingInvoice,
        setEditingInvoice,
    ] =
        useState<
            InvoiceRow | null
        >(
            null
        );


    const [
        deletingInvoiceId,
        setDeletingInvoiceId,
    ] =
        useState<
            number | null
        >(
            null
        );


    const [
        detailOpen,
        setDetailOpen,
    ] =
        useState(false);


    const [
        detail,
        setDetail,
    ] =
        useState<any>(
            null
        );


    const [
        selectedCustomerDetails,
        setSelectedCustomerDetails,
    ] =
        useState<any>(
            null
        );


    const [
        customerDetailsLoading,
        setCustomerDetailsLoading,
    ] =
        useState(
            false
        );


    useEffect(
        () => {

            const customerId =
                Number(
                    form.customer_id
                );


            if (
                !Number.isInteger(
                    customerId
                )
                ||
                customerId <= 0
            ) {

                setSelectedCustomerDetails(
                    null
                );

                setCustomerDetailsLoading(
                    false
                );

                return;
            }


            let cancelled =
                false;


            setCustomerDetailsLoading(
                true
            );


            void window.api
                .customer
                .getById(
                    customerId
                )
                .then(
                    (
                        customer:
                            any
                    ) => {

                        if (
                            cancelled
                        ) {
                            return;
                        }


                        setSelectedCustomerDetails(
                            customer
                            ??
                            null
                        );
                    }
                )
                .catch(
                    (
                        customerError:
                            unknown
                    ) => {

                        console.error(
                            "INVOICE CUSTOMER DETAIL LOAD ERROR",
                            customerError
                        );


                        if (
                            cancelled
                        ) {
                            return;
                        }


                        setSelectedCustomerDetails(
                            null
                        );
                    }
                )
                .finally(
                    () => {

                        if (
                            !cancelled
                        ) {

                            setCustomerDetailsLoading(
                                false
                            );
                        }
                    }
                );


            return () => {

                cancelled =
                    true;
            };

        },
        [
            form.customer_id
        ]
    );


    const activeCustomers =
        useMemo(
            () =>
                customers.filter(
                    (
                        customer
                    ) =>
                        Number(
                            customer.is_active
                            ??
                            1
                        ) === 1
                ),
            [
                customers
            ]
        );


    const customerMap =
        useMemo(
            () => {

                const map =
                    new Map<
                        number,
                        CustomerOption
                    >();


                for (
                    const customer
                    of customers
                ) {

                    map.set(
                        Number(
                            customer.id
                        ),
                        customer
                    );
                }


                return map;
            },
            [
                customers
            ]
        );


    const load =
        useCallback(
            async () => {

                setLoading(
                    true
                );

                setError(
                    ""
                );


                try {

                    const [
                        filtered,
                        complete,
                        customerRows,
                    ] =
                        await Promise.all([

                            InvoiceService
                                .list({
                                    search:
                                        search.trim()
                                        ||
                                        undefined,

                                    status:
                                        status
                                        ||
                                        undefined,
                                }),

                            InvoiceService
                                .list({}),

                            window.api
                                .customer
                                .list({}),
                        ]);


                    setRows(
                        filtered
                    );

                    setAllRows(
                        complete
                    );

                    setCustomers(
                        Array.isArray(
                            customerRows
                        )
                            ? customerRows
                            : []
                    );

                } catch (
                    loadError
                ) {

                    console.error(
                        loadError
                    );

                    setError(
                        "Unable to load Invoice data."
                    );

                } finally {

                    setLoading(
                        false
                    );
                }
            },
            [
                search,
                status
            ]
        );


    useEffect(
        () => {

            const timer =
                window.setTimeout(
                    () => {

                        void load();
                    },
                    220
                );


            return () =>
                window.clearTimeout(
                    timer
                );
        },
        [
            load
        ]
    );


    const summary =
        useMemo(
            () => {

                return allRows.reduce(
                    (
                        result,
                        invoice
                    ) => {

                        result.totalInvoices +=
                            1;

                        result.totalBilled +=
                            Number(
                                invoice.total_amount
                                ||
                                0
                            );

                        result.totalPaid +=
                            Number(
                                invoice.paid_amount
                                ||
                                0
                            );

                        result.totalDue +=
                            Number(
                                invoice.due_amount
                                ||
                                0
                            );


                        return result;
                    },
                    {
                        totalInvoices:
                            0,

                        totalBilled:
                            0,

                        totalPaid:
                            0,

                        totalDue:
                            0,
                    }
                );
            },
            [
                allRows
            ]
        );


    const selectedCustomer =
        useMemo(
            () =>
                customerMap.get(
                    Number(
                        form.customer_id
                    )
                ),
            [
                customerMap,
                form.customer_id
            ]
        );


    const grossSubtotal =
        useMemo(
            () =>
                items.reduce(
                    (
                        total,
                        item
                    ) =>
                        total
                        +
                        (
                            Math.max(
                                0,
                                Number(
                                    item.quantity
                                    ||
                                    0
                                )
                            )
                            *
                            Math.max(
                                0,
                                Number(
                                    item.unit_price
                                    ||
                                    0
                                )
                            )
                        ),
                    0
                ),
            [
                items
            ]
        );


    const itemDiscountTotal =
        useMemo(
            () =>
                items.reduce(
                    (
                        total,
                        item
                    ) =>
                        total
                        +
                        Math.max(
                            0,
                            Number(
                                item.discount
                                ||
                                0
                            )
                        ),
                    0
                ),
            [
                items
            ]
        );


    const previousDue =
        useMemo(
            () => {

                const customerId =
                    Number(
                        form.customer_id
                    );


                if (
                    !Number.isInteger(
                        customerId
                    )
                    ||
                    customerId <= 0
                ) {

                    return 0;
                }


                return allRows.reduce(
                    (
                        total,
                        invoice
                    ) => {

                        if (
                            Number(
                                invoice.customer_id
                            ) !==
                            customerId
                        ) {

                            return total;
                        }


                        if (
                            editingInvoice
                            &&
                            Number(
                                invoice.id
                            ) ===
                            Number(
                                editingInvoice.id
                            )
                        ) {

                            return total;
                        }


                        if (
                            invoice.status ===
                            "Cancelled"
                        ) {

                            return total;
                        }


                        return (
                            total
                            +
                            Math.max(
                                0,
                                Number(
                                    invoice.due_amount
                                    ||
                                    0
                                )
                            )
                        );
                    },
                    0
                );
            },
            [
                allRows,
                form.customer_id,
                editingInvoice
            ]
        );


    const subtotal =
        useMemo(
            () =>
                items.reduce(
                    (
                        total,
                        item
                    ) =>
                        total
                        +
                        itemAmount(
                            item
                        ),
                    0
                ),
            [
                items
            ]
        );


    const headerDiscount =
        useMemo(
            () => {

                const value =
                    Math.max(
                        0,
                        Number(
                            form.discount
                            ||
                            0
                        )
                    );


                if (
                    form.discount_type ===
                    "Percentage"
                ) {

                    return (
                        subtotal
                        *
                        Math.min(
                            value,
                            100
                        )
                        /
                        100
                    );
                }


                return Math.min(
                    value,
                    subtotal
                );
            },
            [
                form.discount,
                form.discount_type,
                subtotal
            ]
        );


    const taxable =
        Math.max(
            0,
            subtotal
            -
            headerDiscount
        );


    const vatAmount =
        taxable
        *
        Math.max(
            0,
            Number(
                form.tax_rate
                ||
                0
            )
        )
        /
        100;


    const serviceCharge =
        Math.max(
            0,
            Number(
                form.service_charge
                ||
                0
            )
        );


    const grandTotal =
        Math.round(
            (
                taxable
                +
                vatAmount
                +
                serviceCharge
            )
            *
            100
        )
        /
        100;


    /* SPECTRA INITIAL PAID AMOUNT STATE */

    const [
        paidAmount,
        setPaidAmount,
    ] =
        useState(
            "0.00"
        );


    

const openCreate =
        async () => {

            setEditingInvoice(
                null
            );


            setError(
                ""
            );

            setSuccess(
                ""
            );

            setForm(
                createForm()
            );

            setItems([
                createItem(),
            ]);


            setPaidAmount(
                "0.00"
            );


            try {

                const number =
                    await InvoiceService
                        .nextNumber();


                setNextNumber(
                    number
                    ||
                    "INV-00001"
                );

            } catch {

                setNextNumber(
                    "AUTO"
                );
            }


            setCreateOpen(
                true
            );
        };


    const updateItem =
        (
            key:
                string,
            field:
                keyof InvoiceItemForm,
            value:
                string
        ) => {

            setItems(
                (
                    current
                ) =>
                    current.map(
                        (
                            item
                        ) =>
                            item.key ===
                            key
                                ? {
                                    ...item,
                                    [field]:
                                        value,
                                }
                                : item
                    )
            );
        };


    const removeItem =
        (
            key:
                string
        ) => {

            setItems(
                (
                    current
                ) => {

                    if (
                        current.length <=
                        1
                    ) {

                        return current;
                    }


                    return current.filter(
                        (
                            item
                        ) =>
                            item.key !==
                            key
                    );
                }
            );
        };


    /* SPECTRA CUSTOMER PAYABLE CALCULATION */

    const enteredPaidAmount =
        useMemo(
            () => {

                const value =
                    Number(
                        paidAmount
                        ||
                        0
                    );

                return Number.isFinite(
                    value
                )
                    ? value
                    : 0;
            },
            [
                paidAmount
            ]
        );


    const effectivePaidAmount =
        Math.max(
            0,
            enteredPaidAmount
        );


    const invoicePayableTotal =
        useMemo(
            () =>
                Math.round(
                    (
                        grandTotal
                        +
                        previousDue
                        -
                        effectivePaidAmount
                    )
                    *
                    100
                )
                /
                100,
            [
                grandTotal,
                previousDue,
                effectivePaidAmount
            ]
        );


    const detailPayableTotal =
        useMemo(
            () => {

                const invoiceTotal =
                    Number(
                        detail?.invoice?.total_amount
                        ??
                        detail?.invoice?.total
                        ??
                        0
                    );

                const detailPreviousDue =
                    Number(
                        detail?.previousDue
                        ??
                        0
                    );

                const detailPaid =
                    Number(
                        detail?.invoice?.paid_amount
                        ??
                        detail?.invoice?.paid
                        ??
                        0
                    );

                return Math.round(
                    (
                        invoiceTotal
                        +
                        detailPreviousDue
                        -
                        detailPaid
                    )
                    *
                    100
                ) / 100;
            },
            [
                detail
            ]
        );


    const save =
        async () => {

            const customerId =
                Number(
                    form.customer_id
                );


            if (
                !Number.isInteger(
                    customerId
                )
                ||
                customerId <= 0
            ) {

                setError(
                    "Select a Customer."
                );

                return;
            }


            if (
                !form.invoice_date
            ) {

                setError(
                    "Select Invoice Date."
                );

                return;
            }


            for (
                let index = 0;
                index < items.length;
                index += 1
            ) {

                const item =
                    items[index];


                if (
                    !item.product_name
                        .trim()
                ) {

                    setError(
                        `Product ${index + 1}: enter Product / Design Name.`
                    );

                    return;
                }


                if (
                    Number(
                        item.quantity
                    ) <= 0
                ) {

                    setError(
                        `Product ${index + 1}: Quantity must be greater than zero.`
                    );

                    return;
                }


                if (
                    Number(
                        item.unit_price
                    ) < 0
                ) {

                    setError(
                        `Product ${index + 1}: Rate cannot be negative.`
                    );

                    return;
                }
            }


            if (
                enteredPaidAmount < 0
            ) {

                setError(
                    "Paid Amount cannot be negative."
                );

                return;
            }


            if (
                effectivePaidAmount
                >
                grandTotal
            ) {

                setError(
                    "Paid Amount cannot be greater than the current Invoice Total."
                );

                return;
            }


            setSaving(
                true
            );

            setError(
                ""
            );

            setSuccess(
                ""
            );


            try {

                const productRows:
                    InvoiceProductInput[] =
                    items.map(
                        (
                            item
                        ) => ({

                            product_name:
                                item.product_name
                                    .trim(),

                            description:
                                item.product_name
                                    .trim(),

                            material_type:
                                item.material_type
                                    .trim()
                                ||
                                null,

                            service_type:
                                item.service_type
                                    .trim()
                                ||
                                null,

                            design_image_path:
                                null,

                            quantity:
                                Number(
                                    item.quantity
                                ),

                            unit:
                                item.unit
                                    .trim()
                                ||
                                null,

                            unit_price:
                                Number(
                                    item.unit_price
                                ),

                            discount:
                                Math.max(
                                    0,
                                    Number(
                                        item.discount
                                        ||
                                        0
                                    )
                                ),

                            tax:
                                0,

                            remarks:
                                null,
                        })
                    );


                /* SPECTRA SAVE EXISTING INVOICE */

                if (
                    editingInvoice
                ) {

                    const updated =
                        await InvoiceService
                            .update(
                                editingInvoice.id,
                                {
                                    customer_id:
                                        customerId,

                                    job_id:
                                        editingInvoice.job_id
                                        ??
                                        null,

                                    invoice_date:
                                        form.invoice_date,

                                    due_date:
                                        form.due_date
                                            .trim()
                                        ||
                                        null,

                                    status:
                                        "Unpaid",

                                    subtotal,

                                    discount:
                                        Math.max(
                                            0,
                                            Number(
                                                form.discount
                                                ||
                                                0
                                            )
                                        ),

                                    discount_type:
                                        form.discount_type,

                                    tax:
                                        vatAmount,

                                    tax_rate:
                                        Math.max(
                                            0,
                                            Number(
                                                form.tax_rate
                                                ||
                                                0
                                            )
                                        ),

                                    shipping:
                                        serviceCharge,

                                    total_amount:
                                        grandTotal,

                                    notes:
                                        form.notes
                                            .trim()
                                        ||
                                        null,

                                    terms:
                                        form.terms
                                            .trim()
                                        ||
                                        null,

                                    sold_by:
                                        form.sold_by
                                            .trim()
                                        ||
                                        null,
                                },
                                productRows
                            );


                    if (
                        !updated
                    ) {

                        throw new Error(
                            "Invoice could not be updated."
                        );
                    }


                    const updatedNumber =
                        editingInvoice
                            .invoice_number;


                    setCreateOpen(
                        false
                    );

                    setEditingInvoice(
                        null
                    );

                    setSuccess(
                        `${updatedNumber} updated successfully.`
                    );

                    await load();

                    return;
                }


                const id =
                    await InvoiceService
                        .create(
                            {
                                invoice_number:
                                    nextNumber,

                                customer_id:
                                    customerId,

                                job_id:
                                    null,

                                sold_by:
                                    form.sold_by
                                        .trim()
                                    ||
                                    null,

                                invoice_date:
                                    form.invoice_date,

                                due_date:
                                    form.due_date
                                    ||
                                    null,

                                status:
                                    "Unpaid",

                                subtotal,

                                discount:
                                    Math.max(
                                        0,
                                        Number(
                                            form.discount
                                            ||
                                            0
                                        )
                                    ),

                                discount_type:
                                    form.discount_type,

                                tax:
                                    vatAmount,

                                tax_rate:
                                    Math.max(
                                        0,
                                        Number(
                                            form.tax_rate
                                            ||
                                            0
                                        )
                                    ),

                                shipping:
                                    serviceCharge,

                                total_amount:
                                    grandTotal,

                                notes:
                                    form.notes
                                    .trim()
                                    ||
                                    null,

                                terms:
                                    form.terms
                                    .trim()
                                    ||
                                    null,
                            },
                            productRows
                        );


                if (
                    !Number.isInteger(
                        Number(
                            id
                        )
                    )
                    ||
                    Number(
                        id
                    ) <= 0
                ) {

                    throw new Error(
                        "Invoice could not be created."
                    );
                }


                /* SPECTRA INITIAL INVOICE PAYMENT START */

                if (
                    effectivePaidAmount > 0
                ) {

                    try {

                        const invoicePaymentApi =
                            window.api.invoices as any;


                        const paymentId =
                            await invoicePaymentApi
                                .addPayment({
                                    invoice_id:
                                        Number(
                                            id
                                        ),

                                    payment_date:
                                        form.invoice_date,

                                    amount:
                                        effectivePaidAmount,

                                    payment_method:
                                        "Cash",

                                    reference:
                                        `Initial payment - ${nextNumber}`,

                                    notes:
                                        "Initial payment entered during Invoice creation.",
                                });


                        if (
                            !Number.isInteger(
                                Number(
                                    paymentId
                                )
                            )
                            ||
                            Number(
                                paymentId
                            ) <= 0
                        ) {

                            throw new Error(
                                "Payment record could not be created."
                            );
                        }

                    }
                    catch (
                        paymentError
                    ) {

                        console.error(
                            "INITIAL INVOICE PAYMENT FAILED",
                            paymentError
                        );


                        let rolledBack =
                            false;


                        try {

                            const rollbackResult =
                                await window.api
                                    .invoices
                                    .delete(
                                        Number(
                                            id
                                        )
                                    );


                            rolledBack =
                                Boolean(
                                    rollbackResult
                                );

                        }
                        catch (
                            rollbackError
                        ) {

                            console.error(
                                "INVOICE ROLLBACK FAILED",
                                rollbackError
                            );
                        }


                        if (
                            rolledBack
                        ) {

                            throw new Error(
                                "Paid Amount could not be recorded. Invoice creation was rolled back."
                            );
                        }


                        throw new Error(
                            "Invoice was created, but Paid Amount could not be recorded. Please verify the Invoice before continuing."
                        );
                    }
                }

                /* SPECTRA INITIAL INVOICE PAYMENT END */


                /* INVOICE JPG AUTOMATION START */

                try {

                    const freshDetail =
                        await (
                            window as any
                        )
                            .api
                            .invoices
                            .getByIdWithItems(
                                Number(id)
                            );


                    setCaptureInvoiceDetail(
                        freshDetail
                    );


                    await new Promise<void>(
                        (
                            resolve
                        ) => {

                            window.requestAnimationFrame(
                                () => {

                                    window.requestAnimationFrame(
                                        () => resolve()
                                    );

                                }
                            );

                        }
                    );


                    const invoicePaper =
                        invoicePrintCaptureRef.current;


                    if (!invoicePaper) {
                        throw new Error(
                            "Invoice document could not be found."
                        );
                    }


                    await new Promise<void>(
                        (
                            resolve
                        ) => {

                            window.requestAnimationFrame(
                                () =>
                                    resolve()
                            );
                        }
                    );


                    /* SPECTRA INVOICE JPG CAPTURE FIX V2 START */

                    invoicePaper.classList.add(
                        "spectra-inv-jpg-capture"
                    );


                    /*
                     * Allow the fixed capture layout to complete
                     * before measuring its final height.
                     */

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


                    const captureWidth =
                        1100;


                    const captureHeight =
                        Math.ceil(
                            Math.max(
                                invoicePaper.scrollHeight,
                                invoicePaper
                                    .getBoundingClientRect()
                                    .height
                            )
                        );


                    let invoiceJpeg =
                        "";


                    try {

                        invoiceJpeg =
                            await toJpeg(
                                invoicePaper,
                                {
                                    quality:
                                        0.94,

                                    pixelRatio:
                                        2,

                                    width:
                                        captureWidth,

                                    height:
                                        captureHeight,

                                    backgroundColor:
                                        "#FFFFFF",

                                    cacheBust:
                                        true,

                                    style: {
                                        width:
                                            `${captureWidth}px`,

                                        minWidth:
                                            `${captureWidth}px`,

                                        maxWidth:
                                            `${captureWidth}px`,

                                        margin:
                                            "0",

                                        transform:
                                            "none",

                                        overflow:
                                            "visible",

                                        boxSizing:
                                            "border-box",
                                    },
                                }
                            );

                    }
                    finally {

                        invoicePaper.classList.remove(
                            "spectra-inv-jpg-capture"
                        );
                    }

                    /* SPECTRA INVOICE JPG CAPTURE FIX V2 END */


                    let savedInvoicePath:
                        string | null = null;


                    const queueResult =
                        await (
                            window as any
                        )
                            .api
                            .invoices
                            .saveJpegAndQueue(
                                {
                                    invoice_id:
                                        Number(
                                            id
                                        ),

                                    data_url:
                                        invoiceJpeg,
                                }
                            );


                    savedInvoicePath =
                        queueResult?.archive_path ||
                        queueResult?.attachment_path ||
                        null;


                    setSavedInvoiceFile(
                        queueResult?.archive_path ||
                        queueResult?.attachment_path ||
                        null
                    );


                    console.log(
                        "INVOICE JPG SAVED",
                        {
                            invoice:
                                queueResult
                                    ?.invoice_number,

                            managed:
                                queueResult
                                    ?.attachment_path,

                            archive:
                                queueResult
                                    ?.archive_path,

                            mobile:
                                queueResult
                                    ?.customer_mobile,

                            status:
                                queueResult
                                    ?.queue_status,
                        }
                    );

                }
                catch (
                    automationError
                ) {

                    console.error(
                        "INVOICE JPG AUTOMATION ERROR",
                        automationError
                    );
                }

                /* INVOICE JPG AUTOMATION END */



                setCreateOpen(
                    false
                );





                setSuccess(
                    `${nextNumber} created successfully.`
                );


                await load();

            } catch (
                saveError:
                    any
            ) {

                console.error(
                    saveError
                );

                setError(
                    saveError?.message
                    ||
                    "Invoice could not be created."
                );

            } finally {

                setSaving(
                    false
                );
            }
        };


    const openDetail =
        async (
            id:
                number
        ) => {

            setError(
                ""
            );


            try {

                const result =
                    await InvoiceService
                        .getByIdWithItems(
                            id
                        );


                setDetail(
                    result
                );

                setDetailOpen(
                    true
                );

            } catch (
                detailError
            ) {

                console.error(
                    detailError
                );

                setError(
                    "Unable to load Invoice details."
                );
            }
        };

    /* INVOICE_DETAIL_OPEN_FILE_V6 */

    const openInvoiceDetailFile =
        async (
            event:any
        ) => {

            try {

                setError(
                    ""
                );


                const currentInvoice =
                    detail?.invoice;


                if (
                    !currentInvoice
                ) {

                    throw new Error(
                        "Invoice details are unavailable."
                    );
                }


                /*
                 * Capture the Invoice currently visible
                 * inside this detail dialog.
                 */
                const dialog =
                    event
                        ?.currentTarget
                        ?.closest(
                            '[role="dialog"]'
                        ) as HTMLElement | null;


                const invoicePaper =
                    dialog
                        ?.querySelector<HTMLElement>(
                            ".spectra-invoice-print-paper"
                        )
                    ??
                    null;


                if (
                    !invoicePaper
                ) {

                    throw new Error(
                        "Invoice preview could not be located."
                    );
                }


                const images =
                    Array.from(
                        invoicePaper.querySelectorAll(
                            "img"
                        )
                    );


                await Promise.all(
                    images.map(
                        async (
                            image
                        ) => {

                            if (
                                image.complete
                                &&
                                image.naturalWidth >
                                    0
                            ) {

                                return;
                            }


                            try {

                                await image.decode();

                            }
                            catch {

                                // Continue with current rendered image.
                            }
                        }
                    )
                );


                invoicePaper.classList.add(
                    "spectra-inv-jpg-capture"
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


                const captureWidth =
                    1100;


                const captureHeight =
                    Math.ceil(
                        Math.max(
                            invoicePaper.scrollHeight,

                            invoicePaper
                                .getBoundingClientRect()
                                .height
                        )
                    );


                let invoiceJpeg =
                    "";


                try {

                    invoiceJpeg =
                        await toJpeg(
                            invoicePaper,
                            {
                                quality:
                                    0.94,

                                pixelRatio:
                                    2,

                                width:
                                    captureWidth,

                                height:
                                    captureHeight,

                                backgroundColor:
                                    "#FFFFFF",

                                cacheBust:
                                    true,

                                style: {
                                    width:
                                        `${captureWidth}px`,

                                    minWidth:
                                        `${captureWidth}px`,

                                    maxWidth:
                                        `${captureWidth}px`,

                                    margin:
                                        "0",

                                    transform:
                                        "none",

                                    overflow:
                                        "visible",

                                    boxSizing:
                                        "border-box",
                                },
                            }
                        );

                }
                finally {

                    invoicePaper.classList.remove(
                        "spectra-inv-jpg-capture"
                    );
                }


                if (
                    !invoiceJpeg.startsWith(
                        "data:image/jpeg;base64,"
                    )
                ) {

                    throw new Error(
                        "Invoice JPG generation failed."
                    );
                }


                /*
                 * Reuse the existing Invoice JPG service,
                 * but explicitly disable message/WhatsApp queue.
                 */
                const saved:any =
                    await (
                        window as any
                    )
                        .api
                        .invoices
                        .saveJpegAndQueue({
                            invoice_id:
                                Number(
                                    currentInvoice.id
                                ),

                            data_url:
                                invoiceJpeg,

                            skip_queue:
                                true,
                        });


                /*
                 * managed/attachment path follows
                 * the Invoice's own date folder.
                 */
                const filePath =
                    String(
                        saved?.attachment_path
                        ||
                        saved?.archive_path
                        ||
                        ""
                    )
                        .trim();


                if (
                    !filePath
                ) {

                    throw new Error(
                        "Generated Invoice file path was not returned."
                    );
                }


                const result =
                    await window.api
                        .files
                        .open(
                            filePath
                        );


                if (
                    !result?.success
                ) {

                    throw new Error(
                        result?.error
                        ||
                        "Generated Invoice file could not be opened."
                    );
                }

            }
            catch(
                openError:any
            ) {

                console.error(
                    "INVOICE OPEN FILE ERROR",
                    openError
                );


                setError(
                    openError?.message
                    ||
                    "Invoice file could not be opened."
                );
            }
        };








        const openEdit =
        async (
            row:
                InvoiceRow
        ) => {

            setError(
                ""
            );

            setSuccess(
                ""
            );


            try {

                const result: any =
                    await InvoiceService
                        .getByIdWithItems(
                            row.id
                        );

                const invoice =
                    result?.invoice;


                if (
                    !invoice
                ) {

                    throw new Error(
                        "Invoice details could not be loaded."
                    );
                }


                if (
                    invoice.job_id
                    ||
                    result?.job_number
                ) {

                    setError(
                        "This Invoice is linked to a Work Order and cannot be edited."
                    );

                    return;
                }


                if (
                    (
                        Array.isArray(
                            result?.payments
                        )
                        &&
                        result.payments.length >
                            0
                    )
                    ||
                    Number(
                        invoice.paid_amount
                        ||
                        0
                    ) > 0.0001
                ) {

                    setError(
                        "This Invoice has payment history and cannot be edited."
                    );

                    return;
                }


                if (
                    invoice.status ===
                    "Cancelled"
                ) {

                    setError(
                        "Cancelled Invoice cannot be edited."
                    );

                    return;
                }


                setEditingInvoice(
                    invoice
                );

                setPaidAmount(
                    "0.00"
                );

                setNextNumber(
                    invoice.invoice_number
                );


                setForm({
                    sold_by:
                        String(
                            invoice.sold_by
                            ??
                            ""
                        ),

                    customer_id:
                        String(
                            invoice.customer_id
                            ??
                            ""
                        ),

                    invoice_date:
                        String(
                            invoice.invoice_date
                            ??
                            ""
                        ).slice(
                            0,
                            10
                        ),

                    due_date:
                        invoice.due_date
                            ?
                            String(
                                invoice.due_date
                            ).slice(
                                0,
                                10
                            )
                            :
                            "",

                    discount_type:
                        invoice.discount_type ===
                        "Fixed"
                            ?
                            "Fixed"
                            :
                            "Percentage",

                    discount:
                        String(
                            invoice.discount
                            ??
                            0
                        ),

                    tax_rate:
                        String(
                            invoice.tax_rate
                            ??
                            0
                        ),

                    service_charge:
                        String(
                            invoice.shipping
                            ??
                            0
                        ),

                    notes:
                        String(
                            invoice.notes
                            ??
                            ""
                        ),

                    terms:
                        String(
                            invoice.terms
                            ??
                            ""
                        ),
                });


                const loadedItems =
                    Array.isArray(
                        result?.items
                    )
                        ?
                        result.items
                        :
                        [];


                setItems(
                    loadedItems.length >
                        0
                        ?
                        loadedItems.map(
                            (
                                item:
                                    any,
                                index:
                                    number
                            ) => ({
                                key:
                                    `edit-${item.id ?? index}-${Date.now()}`,

                                product_name:
                                    String(
                                        item.product_name
                                        ??
                                        item.description
                                        ??
                                        ""
                                    ),

                                material_type:
                                    String(
                                        item.material_type
                                        ??
                                        ""
                                    ),

                                service_type:
                                    String(
                                        item.service_type
                                        ??
                                        ""
                                    ),

                                quantity:
                                    String(
                                        item.quantity
                                        ??
                                        1
                                    ),

                                unit:
                                    String(
                                        item.unit
                                        ??
                                        "Pcs"
                                    ),

                                unit_price:
                                    String(
                                        item.unit_price
                                        ??
                                        0
                                    ),

                                discount:
                                    String(
                                        item.discount
                                        ??
                                        0
                                    ),
                            })
                        )
                        :
                        [
                            createItem()
                        ]
                );


                setCreateOpen(
                    true
                );

            } catch (
                editError:
                    any
            ) {

                console.error(
                    "INVOICE EDIT LOAD ERROR",
                    editError
                );

                setError(
                    editError?.message
                    ||
                    "Unable to open Invoice for editing."
                );
            }
        };


    const deleteInvoice =
        async (
            row:
                InvoiceRow
        ) => {

            const confirmed =
                window.confirm(
                    `Delete ${row.invoice_number}?\n\nDeletion is allowed only when the Invoice has no linked Work Order and no payment history.`
                );


            if (
                !confirmed
            ) {
                return;
            }


            setDeletingInvoiceId(
                row.id
            );

            setError(
                ""
            );

            setSuccess(
                ""
            );


            try {

                const deleted =
                    await InvoiceService
                        .delete(
                            row.id
                        );


                if (
                    !deleted
                ) {

                    throw new Error(
                        "Invoice could not be deleted."
                    );
                }


                if (
                    Number(
                        detail?.invoice?.id
                    ) ===
                    row.id
                ) {

                    setDetailOpen(
                        false
                    );

                    setDetail(
                        null
                    );
                }


                setSuccess(
                    `${row.invoice_number} deleted successfully.`
                );

                await load();

            } catch (
                deleteError:
                    any
            ) {

                console.error(
                    "INVOICE DELETE ERROR",
                    deleteError
                );

                setError(
                    deleteError?.message
                    ||
                    "Invoice could not be deleted."
                );

            } finally {

                setDeletingInvoiceId(
                    null
                );
            }
        };


const cards = [

        {
            label:
                "Total Invoices",

            value:
                summary.totalInvoices
                    .toLocaleString(
                        "en-US"
                    ),

            icon:
                <ReceiptLongOutlined />,
        },

        {
            label:
                "Total Billed",

            value:
                `৳ ${money(
                    summary.totalBilled
                )}`,

            icon:
                <WalletOutlined />,
        },

        {
            label:
                "Total Paid",

            value:
                `৳ ${money(
                    summary.totalPaid
                )}`,

            icon:
                <PaymentsOutlined />,
        },

        {
            label:
                "Total Due",

            value:
                `৳ ${money(
                    summary.totalDue
                )}`,

            icon:
                <Inventory2Outlined />,
        },
    ];


    return (

        <DashboardLayout
            sidebar={
                <DashboardSidebar />
            }
            header={
                <DashboardHeader />
            }
        >

            <Box className="spectra-inv-page">


                <Box className="spectra-inv-heading">

                    <Box>

                        <Typography className="spectra-inv-eyebrow">
                            SALES & BILLING
                        </Typography>

                        <Typography className="spectra-inv-title">
                            Invoices
                        </Typography>

                        <Typography className="spectra-inv-subtitle">
                            Manage customer billing, products, payments and production-ready invoice data.
                        </Typography>

                    </Box>


                    <Button
                        variant="contained"
                        startIcon={
                            <AddRounded />
                        }
                        className="spectra-inv-add"
                        onClick={() =>
                            void openCreate()
                        }
                    >
                        Create Invoice
                    </Button>

                </Box>


                {
                    error
                    &&
                    (
                        <Alert
                            severity="error"
                            className="spectra-inv-alert"
                        >
                            {error}
                        </Alert>
                    )
                }


                {
                    success
                    &&
                    (
                        <Alert
                            severity="success"
                            className="spectra-inv-alert"
                        >
                            {success}


                            {
                                savedInvoiceFile &&
                                <Button
                                    size="small"
                                    sx={{
                                        ml:2,
                                    }}
                                    onClick={() =>
                                        window.api.files.open(
                                            savedInvoiceFile
                                        )
                                    }
                                >
                                    Open File
                                </Button>
                            }

                        </Alert>
                    )
                }


                <Box className="spectra-payment-kpis spectra-inv-payment-kpis">

                    {cards.map(
                        (card, index) => (

                            <Paper
                                key={card.label}
                                elevation={0}
                                className={
                                    `spectra-payment-kpi ${
                                        [
                                            "spectra-payment-kpi-total",
                                            "spectra-payment-kpi-billed",
                                            "spectra-payment-kpi-paid",
                                            "spectra-payment-kpi-due"
                                        ][index]
                                    }`
                                }
                            >

                                <Box className="spectra-payment-kpi-icon">
                                    {card.icon}
                                </Box>

                                <Box className="spectra-payment-kpi-copy">

                                    <Typography>
                                        {card.label}
                                    </Typography>

                                    <strong>
                                        {card.value}
                                    </strong>

                                </Box>

                            </Paper>

                        )
                    )}

                </Box>

                {/* SPECTRA INVOICE EXACT PAYMENT KPI V1 */}

<Paper className="spectra-inv-table-panel">


                    <Box className="spectra-inv-toolbar">

                        <TextField
                            size="small"
                            value={
                                search
                            }
                            onChange={(
                                event
                            ) =>
                                setSearch(
                                    event.target.value
                                )
                            }
                            placeholder="Search Invoice Number..."
                            className="spectra-inv-search"
                            InputProps={{
                                startAdornment:
                                    (
                                        <InputAdornment position="start">
                                            <SearchRounded />
                                        </InputAdornment>
                                    ),
                            }}
                        />


                        <TextField
                            select
                            size="small"
                            label="Status"
                            value={
                                status
                            }
                            onChange={(
                                event
                            ) =>
                                setStatus(
                                    event.target.value as
                                        "" | InvoiceStatus
                                )
                            }
                            className="spectra-inv-filter"
                        >

                            <MenuItem value="">
                                All Status
                            </MenuItem>

                            {
                                [
                                    "Unpaid",
                                    "Partial",
                                    "Paid",
                                    "Cancelled",
                                ].map(
                                    (
                                        item
                                    ) => (

                                        <MenuItem
                                            key={
                                                item
                                            }
                                            value={
                                                item
                                            }
                                        >
                                            {item}
                                        </MenuItem>
                                    )
                                )
                            }

                        </TextField>

                    </Box>


                    <TableContainer>

                        <Table>

                            <TableHead>

                                <TableRow>

                                    <TableCell>
                                        INVOICE
                                    </TableCell>

                                    <TableCell>
                                        CUSTOMER
                                    </TableCell>

                                    <TableCell>
                                        DATE
                                    </TableCell>

                                    <TableCell align="right">
                                        TOTAL
                                    </TableCell>

                                    <TableCell align="right">
                                        PAID
                                    </TableCell>

                                    <TableCell align="right">
                                        DUE
                                    </TableCell>

                                    <TableCell>
                                        STATUS
                                    </TableCell>

                                    <TableCell align="center">
                                        ACTION
                                    </TableCell>

                                </TableRow>

                            </TableHead>


                            <TableBody>

                                {
                                    loading
                                    &&
                                    (
                                        <TableRow>

                                            <TableCell
                                                colSpan={
                                                    8
                                                }
                                                align="center"
                                            >
                                                Loading Invoices...
                                            </TableCell>

                                        </TableRow>
                                    )
                                }


                                {
                                    !loading
                                    &&
                                    rows.length ===
                                        0
                                    &&
                                    (
                                        <TableRow>

                                            <TableCell
                                                colSpan={
                                                    8
                                                }
                                                align="center"
                                                className="spectra-inv-empty"
                                            >
                                                No Invoices found.
                                            </TableCell>

                                        </TableRow>
                                    )
                                }


                                {
                                    !loading
                                    &&
                                    rows.map(
                                        (
                                            invoice
                                        ) => {

                                            const customer =
                                                customerMap.get(
                                                    Number(
                                                        invoice.customer_id
                                                    )
                                                );


                                            return (

                                                <TableRow
                                                    key={
                                                        invoice.id
                                                    }
                                                    hover
                                                >

                                                    <TableCell>

                                                        <strong className="spectra-inv-number">
                                                            {
                                                                invoice.invoice_number
                                                            }
                                                        </strong>

                                                    </TableCell>


                                                    <TableCell>

                                                        <Box className="spectra-inv-customer">

                                                            <strong>
                                                                {
                                                                    customer?.name
                                                                    ||
                                                                    `Customer #${invoice.customer_id}`
                                                                }
                                                            </strong>

                                                            {
                                                                customer?.company_name
                                                                &&
                                                                (
                                                                    <span>
                                                                        {
                                                                            customer.company_name
                                                                        }
                                                                    </span>
                                                                )
                                                            }

                                                        </Box>

                                                    </TableCell>


                                                    <TableCell>
                                                        {
                                                            invoice.invoice_date
                                                            ?
                                                            String(
                                                                invoice.invoice_date
                                                            ).slice(
                                                                0,
                                                                10
                                                            )
                                                            :
                                                            "-"
                                                        }
                                                    </TableCell>


                                                    <TableCell align="right">
                                                        <TakaSymbol /> {
                                                            <TakaText text={money(
                                                                invoice.total_amount
                                                            )} />
                                                        }
                                                    </TableCell>


                                                    <TableCell align="right">
                                                        <TakaSymbol /> {
                                                            <TakaText text={money(
                                                                invoice.paid_amount
                                                            )} />
                                                        }
                                                    </TableCell>


                                                    <TableCell
                                                        align="right"
                                                        className="spectra-inv-due"
                                                    >
                                                        <TakaSymbol /> {
                                                            <TakaText text={money(
                                                                invoice.due_amount
                                                            )} />
                                                        }
                                                    </TableCell>


                                                    <TableCell>

                                                        <Chip
                                                            size="small"
                                                            label={
                                                                invoice.status
                                                            }
                                                            className={
                                                                statusClass(
                                                                    invoice.status
                                                                )
                                                            }
                                                        />

                                                    </TableCell>


                                                    <TableCell align="center">

                                                        <Tooltip title="View Invoice">

                                                            <IconButton aria-label="View Invoice"
                                                                size="small"
                                                                onClick={() =>
                                                                    void openDetail(
                                                                        invoice.id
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
                                                                        "1px solid rgba(249,115,22,0.55)",

                                                                    borderRadius:
                                                                        "8px",

                                                                    color:
                                                                        "#F97316",

                                                                    "& .MuiSvgIcon-root": {
                                                                        color:
                                                                            "inherit",

                                                                        fontSize:
                                                                            18,
                                                                    },

                                                                    "&:hover": {
                                                                        borderColor:
                                                                            "#F97316",

                                                                        color:
                                                                            "#F97316",

                                                                        background:
                                                                            "rgba(249,115,22,0.10)",
                                                                    },
                                                                }}
                                                            >
                                                                <VisibilityOutlined
                                                                sx={{
                                                                    color:
                                                                        "inherit",

                                                                    fontSize:
                                                                        18,
                                                                }}
                                                            />
                                                            </IconButton>

                                                        </Tooltip>


                                                        {/* SPECTRA INVOICE ROW EDIT ACTION */}

                                                        <Tooltip title="Edit Invoice">

                                                            <IconButton aria-label="Edit Invoice"
                                                                size="small"
                                                                onClick={() =>
                                                                    void openEdit(
                                                                        invoice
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
                                                                        "1px solid rgba(249,115,22,0.55)",

                                                                    borderRadius:
                                                                        "8px",

                                                                    color:
                                                                        "#F97316",

                                                                    "& .MuiSvgIcon-root": {
                                                                        color:
                                                                            "inherit",

                                                                        fontSize:
                                                                            18,
                                                                    },

                                                                    "&:hover": {
                                                                        borderColor:
                                                                            "#F97316",

                                                                        color:
                                                                            "#F97316",

                                                                        background:
                                                                            "rgba(249,115,22,0.10)",
                                                                    },
                                                                }}
                                                            >
                                                                <EditOutlined
                                                                sx={{
                                                                    color:
                                                                        "inherit",

                                                                    fontSize:
                                                                        18,
                                                                }}
                                                            />
                                                            </IconButton>

                                                        </Tooltip>


                                                        {/* SPECTRA INVOICE ROW DELETE ACTION */}

                                                        <Tooltip title="Delete Invoice">

                                                            <span>

                                                                <IconButton aria-label="Delete Invoice"
                                                                    size="small"
                                                                    onClick={() =>
                                                                        void deleteInvoice(
                                                                            invoice
                                                                        )
                                                                    }
                                                                    disabled={
                                                                        deletingInvoiceId ===
                                                                        invoice.id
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
                                                                        "1px solid rgba(239,68,68,0.55)",

                                                                    borderRadius:
                                                                        "8px",

                                                                    color:
                                                                        "#EF4444",

                                                                    "& .MuiSvgIcon-root": {
                                                                        color:
                                                                            "inherit",

                                                                        fontSize:
                                                                            18,
                                                                    },

                                                                    "&:hover": {
                                                                        borderColor:
                                                                            "#EF4444",

                                                                        color:
                                                                            "#EF4444",

                                                                        background:
                                                                            "rgba(239,68,68,0.10)",
                                                                    },
                                                                }}
                                                                >
                                                                    <DeleteOutlineRounded />
                                                                </IconButton>

                                                            </span>

                                                        </Tooltip>


                                                    </TableCell>

                                                </TableRow>
                                            );
                                        }
                                    )
                                }

                            </TableBody>

                        </Table>

                    </TableContainer>

                </Paper>


                <Dialog
                    open={
                        createOpen
                    }
                    onClose={() => {

                        if (!saving) {
                            setCreateOpen(
                                false
                            );
                        }
                    }}
                    fullScreen
                    PaperProps={{
                        className:
                            "spectra-inv-editor-dialog",
                    }}
                >

                    <Box className="spectra-inv-editor-toolbar">

                        <Box>

                            <Typography className="spectra-inv-editor-toolbar-title">
                                {
                                    editingInvoice
                                        ? "Edit Invoice"
                                        : "Create Invoice"
                                }
                            </Typography>

                            <Typography className="spectra-inv-editor-toolbar-subtitle">
                                {
                                    editingInvoice
                                        ? "Update the Invoice and save the changes."
                                        : "Complete the editable Invoice and save when ready."
                                }
                            </Typography>

                        </Box>


                        <Box className="spectra-inv-editor-toolbar-actions">

                            <Button
                                onClick={() =>
                                    setCreateOpen(
                                        false
                                    )
                                }
                                disabled={
                                    saving
                                }
                                className="spectra-inv-editor-cancel"
                            >
                                Cancel
                            </Button>


                            <Button
                                variant="contained"
                                onClick={() =>
                                    void save()
                                }
                                disabled={
                                    saving
                                }
                                className="spectra-inv-editor-save"
                            >
                                {
                                    saving
                                        ? (
                                            editingInvoice
                                                ? "Updating..."
                                                : "Saving..."
                                        )
                                        : (
                                            editingInvoice
                                                ? "Update Invoice"
                                                : "Save Invoice"
                                        )
                                }
                            </Button>

                        </Box>

                    </Box>


                    <DialogContent className="spectra-inv-editor-content">

                        {
                            error
                            &&
                            (
                                <Alert
                                    severity="error"
                                    className="spectra-inv-editor-alert"
                                >
                                    {error}
                                </Alert>
                            )
                        }


                        <Box className="spectra-inv-paper">


                            <Box className="spectra-inv-paper-top">

                                {/* SPECTRA PREMIUM INVOICE LOGO */}

                                <Box
                                    className="spectra-inv-paper-brand"
                                    sx={{
                                        display:
                                            "flex",

                                        alignItems:
                                            "flex-start",

                                        justifyContent:
                                            "flex-start",

                                        minWidth:
                                            0,
                                    }}
                                >

                                    <Box
                                        component="img"
                                        src={invoiceLogoOnDark}
                                        alt="Spectra"
                                        sx={{
                                            width:195,
                                            height:"auto",
                                            objectFit:"contain",
                                        }}
                                    />

                                </Box>


                                <Box className="spectra-inv-paper-number">

                                    <span>
                                        NO.
                                    </span>

                                    <strong>
                                        {
                                            nextNumber
                                        }
                                    </strong>

                                </Box>

                            </Box>


                            <Typography className="spectra-inv-paper-title">
                                INVOICE
                            </Typography>


                            <Box className="spectra-inv-paper-date-row">

                                <Box className="spectra-inv-paper-date-control">

                                    <span className="spectra-inv-paper-label">
                                        Date
                                    </span>

                                    <TextField
                                        variant="standard"
                                        type="date"
                                        value={
                                            form.invoice_date
                                        }
                                        onChange={(
                                            event
                                        ) =>
                                            setForm(
                                                (
                                                    current
                                                ) => ({
                                                    ...current,
                                                    invoice_date:
                                                        event.target.value,
                                                })
                                            )
                                        }
                                        InputProps={{
                                            disableUnderline:
                                                true,
                                        }}
                                        className="spectra-inv-paper-inline-field"
                                    />

                                </Box>


                                


                            </Box>


                            <Box className="spectra-inv-party-grid spectra-inv-party-grid-single">

                                <Box className="spectra-inv-party-block spectra-inv-billed-card spectra-inv-billed-autofill">

                                    <Typography className="spectra-inv-paper-label strong spectra-inv-billed-title">
                                        Billed to
                                    </Typography>


                                    <Box className="spectra-inv-customer-autofill-grid">


                                        <TextField
                                            select
                                            label="Customer Name"
                                            value={
                                                form.customer_id
                                            }
                                            onChange={(
                                                event
                                            ) =>
                                                setForm(
                                                    (
                                                        current
                                                    ) => ({
                                                        ...current,

                                                        customer_id:
                                                            event.target.value,
                                                    })
                                                )
                                            }
                                            SelectProps={{
                                                renderValue:
                                                    (
                                                        value
                                                    ) => {

                                                        const selected =
                                                            activeCustomers.find(
                                                                (
                                                                    customer
                                                                ) =>
                                                                    Number(
                                                                        customer.id
                                                                    )
                                                                    ===
                                                                    Number(
                                                                        value
                                                                    )
                                                            );


                                                        return (
                                                            selected?.name
                                                            ||
                                                            "Select Customer"
                                                        );
                                                    },
                                            }}
                                            className="spectra-inv-customer-box spectra-inv-customer-select"
                                        >
<MenuItem value="">
                                                Select Customer
                                            </MenuItem>


                                            {
                                                activeCustomers.map(
                                                    (
                                                        customer
                                                    ) => (

                                                        <MenuItem
                                                            key={
                                                                customer.id
                                                            }
                                                            value={
                                                                customer.id
                                                            }
                                                        >

                                                            {
                                                                customer.name
                                                            }

                                                            {
                                                                customer.customer_code
                                                                    ? ` - ${customer.customer_code}`
                                                                    : ""
                                                            }

                                                        </MenuItem>
                                                    )
                                                )
                                            }

                                        </TextField>


                                        <TextField
                                            label="Company Name"
                                            value={
                                                customerDetailsLoading
                                                    ? "Loading..."
                                                    : (
                                                        selectedCustomerDetails
                                                            ?.company_name
                                                        ||
                                                        ""
                                                    )
                                            }
                                            InputProps={{
                                                readOnly:
                                                    true,
                                            }}
                                            className="spectra-inv-customer-box spectra-inv-customer-readonly"
                                        />


                                        <TextField
                                            label="Address"
                                            value={
                                                customerDetailsLoading
                                                    ? "Loading..."
                                                    : (
                                                        selectedCustomerDetails
                                                            ?.address
                                                        ||
                                                        selectedCustomerDetails
                                                            ?.billing_address
                                                        ||
                                                        selectedCustomerDetails
                                                            ?.delivery_address
                                                        ||
                                                        ""
                                                    )
                                            }
                                            InputProps={{
                                                readOnly:
                                                    true,
                                            }}
                                            className="spectra-inv-customer-box spectra-inv-customer-readonly"
                                        />


                                        <TextField
                                            label="Mobile No."
                                            value={
                                                customerDetailsLoading
                                                    ? "Loading..."
                                                    : (
                                                        selectedCustomerDetails
                                                            ?.mobile
                                                        ||
                                                        ""
                                                    )
                                            }
                                            InputProps={{
                                                readOnly:
                                                    true,
                                            }}
                                            className="spectra-inv-customer-box spectra-inv-customer-readonly"
                                        />


                                    </Box>

                                </Box>

                            </Box>


                            <Box className="spectra-inv-main-detail-grid">


                                <Box className="spectra-inv-paper-items">

                                    <Box className="spectra-inv-paper-items-header">

                                        <span>
                                            IMG
                                        </span>

                                        <span>
                                            ITEM DESCRIPTION
                                        </span>

                                        <span>
                                            QTY
                                        </span>

                                        <span>
                                            UNIT
                                        </span>

                                        <span>
                                            RATE
                                        </span>

                                        <span>
                                            DISCOUNT
                                        </span>

                                        <span>
                                            AMOUNT
                                        </span>

                                        <span />

                                    </Box>


                                    {
                                        items.map(
                                            (
                                                item,
                                                index
                                            ) => (

                                                <Box
                                                    key={
                                                        item.key
                                                    }
                                                    className="spectra-inv-paper-item-row"
                                                >

                                                    <Box className="spectra-inv-paper-img">

                                                        <strong>
                                                            IMG
                                                        </strong>

                                                        <span>
                                                            Design
                                                        </span>

                                                    </Box>


                                                    <TextField
                                                        variant="standard"
                                                        placeholder={
                                                            `Item Description ${index + 1}`
                                                        }
                                                        value={
                                                            item.product_name
                                                        }
                                                        onChange={(
                                                            event
                                                        ) =>
                                                            updateItem(
                                                                item.key,
                                                                "product_name",
                                                                event.target.value
                                                            )
                                                        }
                                                        InputProps={{
                                                            disableUnderline:
                                                                true,
                                                        }}
                                                        className="spectra-inv-paper-item-field name description"
                                                    />


                                                    <TextField
                                                        variant="standard"
                                                        type="number"
                                                        value={
                                                            item.quantity
                                                        }
                                                        onChange={(
                                                            event
                                                        ) =>
                                                            updateItem(
                                                                item.key,
                                                                "quantity",
                                                                event.target.value
                                                            )
                                                        }
                                                        inputProps={{
                                                            min:
                                                                0,
                                                            step:
                                                                "any",
                                                        }}
                                                        InputProps={{
                                                            disableUnderline:
                                                                true,
                                                        }}
                                                        className="spectra-inv-paper-item-field number"
                                                    />


                                                    <TextField
                                                        select
                                                        variant="standard"
                                                        value={
                                                            item.unit
                                                        }
                                                        onChange={(
                                                            event
                                                        ) =>
                                                            updateItem(
                                                                item.key,
                                                                "unit",
                                                                event.target.value
                                                            )
                                                        }
                                                        InputProps={{
                                                            disableUnderline:
                                                                true,
                                                        }}
                                                        SelectProps={{
                                                        MenuProps: {
                                                            PaperProps: {
                                                                className:
                                                                    "spectra-inv-unit-menu",
                                                            },
                                                        },
                                                    }}
                                                    className="spectra-inv-paper-item-field unit"
                                                    >

                                                        {
                                                            [
                                                                "Pcs",
                                                                "Set",
                                                                
                                                                
                                                                
                                                                
                                                                
                                                            ].map(
                                                                (
                                                                    unit
                                                                ) => (

                                                                    <MenuItem
                                                                        key={
                                                                            unit
                                                                        }
                                                                        value={
                                                                            unit
                                                                        }
                                                                    >
                                                                        {unit}
                                                                    </MenuItem>
                                                                )
                                                            )
                                                        }

                                                    </TextField>


                                                    <TextField
                                                        variant="standard"
                                                        type="number"
                                                        /*
                                                         * SPECTRA INVOICE RATE ZERO FOCUS V1
                                                         */
                                                        value={
                                                            item.unit_price ===
                                                                ""
                                                                ? ""
                                                                : Number(
                                                                    item.unit_price
                                                                ) === 0
                                                                    ? "0.00"
                                                                    : item.unit_price
                                                        }
                                                        onChange={(
                                                            event
                                                        ) =>
                                                            updateItem(
                                                                item.key,
                                                                "unit_price",
                                                                event.target.value
                                                            )
                                                        }

                                                        onFocus={() => {

                                                            if (
                                                                Number(
                                                                    item.unit_price
                                                                    ||
                                                                    0
                                                                ) === 0
                                                            ) {

                                                                updateItem(
                                                                    item.key,
                                                                    "unit_price",
                                                                    ""
                                                                );
                                                            }
                                                        }}

                                                        onBlur={() => {

                                                            if (
                                                                !String(
                                                                    item.unit_price
                                                                    ||
                                                                    ""
                                                                ).trim()
                                                            ) {

                                                                updateItem(
                                                                    item.key,
                                                                    "unit_price",
                                                                    "0.00"
                                                                );
                                                            }
                                                        }}

                                                        inputProps={{
                                                            min:
                                                                0,
                                                            step:
                                                                "any",
                                                        }}
                                                        InputProps={{
                                                            disableUnderline:
                                                                true,
                                                        }}
                                                        className="spectra-inv-paper-item-field number"
                                                    />


                                                    <TextField
                                                        variant="standard"
                                                        type="number"
                                                        /*
                                                         * SPECTRA INVOICE DISCOUNT ZERO FOCUS V1
                                                         */
                                                        value={
                                                            item.discount ===
                                                                ""
                                                                ? ""
                                                                : Number(
                                                                    item.discount
                                                                ) === 0
                                                                    ? "0.00"
                                                                    : item.discount
                                                        }
                                                        onChange={(
                                                            event
                                                        ) =>
                                                            updateItem(
                                                                item.key,
                                                                "discount",
                                                                event.target.value
                                                            )
                                                        }
                                                        onFocus={() => {

                                                            if (
                                                                Number(
                                                                    item.discount
                                                                    ||
                                                                    0
                                                                ) === 0
                                                            ) {

                                                                updateItem(
                                                                    item.key,
                                                                    "discount",
                                                                    ""
                                                                );
                                                            }
                                                        }}

                                                        onBlur={() => {

                                                            if (
                                                                !String(
                                                                    item.discount
                                                                    ||
                                                                    ""
                                                                ).trim()
                                                            ) {

                                                                updateItem(
                                                                    item.key,
                                                                    "discount",
                                                                    "0.00"
                                                                );
                                                            }
                                                        }}

                                                        inputProps={{
                                                            min:
                                                                0,
                                                            step:
                                                                "any",
                                                        }}
                                                        InputProps={{
                                                            disableUnderline:
                                                                true,
                                                        }}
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

                                                        className="spectra-inv-paper-item-field number"
                                                    />


                                                    <Typography className="spectra-inv-paper-item-amount">
                                                        <TakaSymbol /> {
                                                            <TakaText text={money(
                                                                itemAmount(
                                                                    item
                                                                )
                                                            )} />
                                                        }
                                                    </Typography>


                                                    <Tooltip title="Remove Product">

                                                        <span>

                                                            <IconButton
                                                                size="small"
                                                                onClick={() =>
                                                                    removeItem(
                                                                        item.key
                                                                    )
                                                                }
                                                                disabled={
                                                                    items.length <=
                                                                    1
                                                                }
                                                                className="spectra-inv-paper-remove"
                                                            >
                                                                <DeleteOutlineRounded />
                                                            </IconButton>

                                                        </span>

                                                    </Tooltip>

                                                </Box>
                                            )
                                        )
                                    }


                                    <Button
                                        startIcon={
                                            <AddRounded />
                                        }
                                        onClick={() =>
                                            setItems(
                                                (
                                                    current
                                                ) => [
                                                    ...current,
                                                    createItem(),
                                                ]
                                            )
                                        }
                                        className="spectra-inv-paper-add-item"
                                    >
                                        Add Product
                                    </Button>

                                </Box>


                                

                            </Box>


                            


                            


                            {/* SPECTRA INVOICE COMPANY FOOTER START */}

                            <Box className="spectra-inv-company-footer">

                            <Box className="spectra-inv-paper-bottom-layout">

                                <Box className="spectra-inv-paper-bottom-left">

                                    <Box
                                        className={
                                            "spectra-inv-amount-words"
                                            +
                                            (
                                                invoicePayableTotal < -0.005
                                                    ? " advance"
                                                    : ""
                                            )
                                        }
                                    >

                                                                    <Typography className="spectra-inv-paper-label strong">
                                                                        Amount in words
                                                                    </Typography>

                                                                    <Typography className="spectra-inv-amount-words-value">
                                                                        {
                                                                            amountInWords(
                                                                                Math.abs(
                                                                                    invoicePayableTotal
                                                                                )
                                                                            )
                                                                        }
                                                                    </Typography>

                                                                </Box>

                                    <Box className="spectra-inv-paper-notes spectra-inv-paper-notes-final">

                                                                    <Typography className="spectra-inv-paper-label strong">
                                                                        Notes
                                                                    </Typography>

                                                                    <TextField
                                                                        variant="standard"
                                                                        multiline
                                                                        minRows={2}
                                                                        placeholder="Write invoice notes..."
                                                                        value={
                                                                            form.notes
                                                                        }
                                                                        onChange={(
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
                                                                        InputProps={{
                                                                            disableUnderline:
                                                                                true,
                                                                        }}
                                                                    />


                                    



                                


                                                                </Box>


                                    {/* SPECTRA SELLER NAME FINAL */}

                                    <Box
                                        className="spectra-inv-seller-name-box"
                                        sx={{
                                            marginTop:
                                                "12px",

                                            width:
                                                "280px",

                                            maxWidth:
                                                "100%",

                                            padding:
                                                "12px 14px",

                                            border:
                                                "1px solid rgba(255,255,255,0.09)",

                                            borderRadius:
                                                "12px",

                                            background:
                                                "rgba(17,22,29,0.72)",
                                        }}
                                    >

                                        <Typography
                                            className="spectra-inv-paper-label strong"
                                            sx={{
                                                marginBottom:
                                                    "6px",
                                            }}
                                        >
                                            Seller Name
                                        </Typography>


                                        <TextField
                                            value={
                                                form.sold_by
                                            }
                                            onChange={(
                                                event
                                            ) =>
                                                setForm(
                                                    (
                                                        current
                                                    ) => ({
                                                        ...current,

                                                        sold_by:
                                                            event.target.value,
                                                    })
                                                )
                                            }
                                            placeholder="Enter seller name"
                                            size="small"
                                            fullWidth
                                            inputProps={{
                                                maxLength:
                                                    80,
                                            }}
                                            sx={{
                                                "& .MuiOutlinedInput-root":
                                                {
                                                    height:
                                                        "38px",

                                                    color:
                                                        "#F5F7FA",

                                                    background:
                                                        "rgba(255,255,255,0.02)",

                                                    borderRadius:
                                                        "8px",
                                                },

                                                "& .MuiOutlinedInput-notchedOutline":
                                                {
                                                    borderColor:
                                                        "rgba(255,255,255,0.13)",
                                                },

                                                "& .MuiOutlinedInput-root:hover .MuiOutlinedInput-notchedOutline":
                                                {
                                                    borderColor:
                                                        "rgba(255,127,26,0.55)",
                                                },

                                                "& .MuiOutlinedInput-root.Mui-focused .MuiOutlinedInput-notchedOutline":
                                                {
                                                    borderColor:
                                                        "#FF7F1A",
                                                },

                                                "& input":
                                                {
                                                    color:
                                                        "#F5F7FA",

                                                    fontSize:
                                                        "13px",
                                                },

                                                "& input::placeholder":
                                                {
                                                    color:
                                                        "#7E8996",

                                                    opacity:
                                                        1,
                                                },
                                            }}
                                        />

                                    </Box>


                                </Box>

                                <Box className="spectra-inv-paper-bottom-right">

                                    <Box className="spectra-inv-paper-totals">

                                                                        <Box className="spectra-inv-paper-total-row">

                                                                            <span>
                                                                                Subtotal
                                                                            </span>

                                                                            <strong>
                                                                                <TakaSymbol /> {
                                                                                    <TakaText text={money(
                                                                                        grossSubtotal
                                                                                    )} />
                                                                                }
                                                                            </strong>

                                                                        </Box>


                                                                        <Box className="spectra-inv-paper-total-row">

                                                                            <span>
                                                                                Discount
                                                                            </span>

                                                                            <strong>
                                                                                - <TakaSymbol /> {
                                                                                    <TakaText text={money(
                                                                                        itemDiscountTotal
                                                                                        +
                                                                                        headerDiscount
                                                                                    )} />
                                                                                }
                                                                            </strong>

                                                                        </Box>


                                                                        <Box className="spectra-inv-paper-total-row spectra-inv-previous-due">

                                                                            <span>
                                                                                Previous Due
                                                                            </span>

                                                                            <strong>
                                                                                <TakaSymbol /> {
                                                                                    <TakaText text={money(
                                                                                        previousDue
                                                                                    )} />
                                                                                }
                                                                            </strong>

                                                                        </Box>


                                    {/* SPECTRA INVOICE PAID AMOUNT ROW */}

                                    <Box className="spectra-inv-paper-total-row spectra-inv-paid-amount-row">

                                        <span>
                                            Paid Amount
                                        </span>

                                        <Box className="spectra-inv-paid-amount-editor">

                                            <span className="spectra-inv-paid-currency">
                                                Tk
                                            </span>

                                            <input
                                                className="spectra-inv-paid-amount-input"
                                                type="number"
                                                min="0"
                                                step="any"
                                                value={
                                                    paidAmount
                                                }
                                                onChange={(
                                                    event
                                                ) =>
                                                    setPaidAmount(
                                                        event.target.value
                                                    )
                                                }
                                                /*
                                                 * SPECTRA INVOICE PAID AMOUNT ZERO FOCUS V2
                                                 */
                                                onFocus={() => {

                                                    if (
                                                        Number(
                                                            paidAmount
                                                            ||
                                                            0
                                                        ) === 0
                                                    ) {

                                                        setPaidAmount(
                                                            ""
                                                        );
                                                    }
                                                }}

                                                onWheel={(
                                                    event
                                                ) => {

                                                    event.currentTarget
                                                        .blur();
                                                }}

                                                onBlur={() => {

                                                    const value =
                                                        Number(
                                                            paidAmount
                                                            ||
                                                            0
                                                        );

                                                    setPaidAmount(
                                                        Number.isFinite(
                                                            value
                                                        )
                                                            ? Math.max(
                                                                0,
                                                                value
                                                            ).toFixed(
                                                                2
                                                            )
                                                            : "0.00"
                                                    );
                                                }}
                                                style={{
                                                    width:
                                                        `${Math.max(
                                                            4,
                                                            paidAmount.length
                                                        )}ch`,
                                                }}
                                            />

                                        </Box>

                                    </Box>



                                                                        <Box className="spectra-inv-paper-total-row spectra-inv-grand-total-due">

                                                                            <span>
                                                                                Total
                                                                            </span>

                                                                            <strong>
                                                                                <TakaSymbol /> {
                                                                                    <TakaText text={money(
                                                                                        grandTotal
                                                                                    )} />
                                                                                }
                                                                            </strong>

                                                                        </Box>
                                                                        <Box
                                            className={



                                                "spectra-inv-paper-grand-total"
                                                +
                                                (
                                                    invoicePayableTotal < -0.005
                                                        ? " advance"
                                                        : ""
                                                )
                                            }
                                        >

                                                                            <span>
                                                                                {
                                                                                    invoicePayableTotal < -0.005
                                                                                        ? "Grand Total (Advance)"
                                                                                        : "Grand Total (Due)"
                                                                                }
                                                                            </span>

                                                                            <strong>
                                                                                <TakaSymbol /> {
                                                                                    <TakaText text={money(
                                                                                        Math.abs(
                                                                                            invoicePayableTotal
                                                                                        )
                                                                                    )} />
                                                                                }
                                                                            </strong>

                                                                        </Box>

                                                                    </Box>

                                </Box>

                            </Box>

<Box className="spectra-inv-company-footer-line" />


                                <Typography className="spectra-inv-company-footer-title">
                                    Spectra Design & Woodworks
                                </Typography>


                                <Box className="spectra-inv-company-footer-details">

                                    <Box className="spectra-inv-company-footer-row">

                                        <LocationOnOutlined className="spectra-inv-company-footer-icon" />

                                        <Typography>
                                            House#02, Road#02, Block-B, Hasnabad Housing, South Keraniganj, Dhaka-1311
                                        </Typography>

                                    </Box>


                                    <Box className="spectra-inv-company-footer-row">

                                        <PhoneOutlined className="spectra-inv-company-footer-icon" />

                                        <Typography>
                                            +8801748040775, +8801820307923, +8801746534194, +8801759477806
                                        </Typography>

                                    </Box>

                                </Box>

                            </Box>

                            {/* SPECTRA INVOICE COMPANY FOOTER END */}


                        </Box>

                    </DialogContent>

                </Dialog>


                <Dialog
                    open={
                        detailOpen
                    }
                    onClose={
                        () =>
                            setDetailOpen(
                                false
                            )
                    }
                    fullWidth
                    maxWidth="lg"
                    PaperProps={{
                        sx: {
                            background:
                                "#0D131A",

                            border:
                                "1px solid rgba(148,163,184,0.18)",

                            borderRadius:
                                "18px",

                            overflow:
                                "hidden",

                            maxHeight:
                                "94vh",
                        },
                    }}
                >
                    <DialogTitle
                        sx={{
                            display:
                                "flex",

                            alignItems:
                                "center",

                            justifyContent:
                                "space-between",

                            gap:
                                2,

                            px:
                                3,

                            py:
                                2,

                            borderBottom:
                                "1px solid rgba(148,163,184,0.12)",
                        }}
                    >
                        <Box>
                            <Typography
                                sx={{
                                    fontSize:
                                        18,

                                    fontWeight:
                                        950,
                                }}
                            >
                                Invoice
                            </Typography>

                            <Typography
                                sx={{
                                    mt:
                                        0.3,

                                    color:
                                        "#8793A1",

                                    fontSize:
                                        12,
                                }}
                            >
                                {
                                    detail?.invoice
                                        ?.invoice_number
                                    ||
                                    ""
                                }
                            </Typography>
                        </Box>


                                                <Button
                            variant="contained"
                            onClick={
                                (event) =>
                                    void openInvoiceDetailFile(event)
                            }
                            sx={{
                                mr:
                                    1,

                                background:
                                    "#F97316",

                                color:
                                    "#FFFFFF",

                                fontWeight:
                                    900,

                                "&:hover": {
                                    background:
                                        "#EA580C",
                                },
                            }}
                        >
                            Open File
                        </Button>


<Button
                            onClick={
                                () =>
                                    setDetailOpen(
                                        false
                                    )
                            }
                            sx={{
                                color:
                                    "#F97316",

                                fontWeight:
                                    800,
                            }}
                        >
                            Close
                        </Button>
                    </DialogTitle>


                    <DialogContent
                        sx={{
                            p: {
                                xs:
                                    1.5,

                                md:
                                    3,
                            },

                            background:
                                "#090E14",
                        }}
                    >
                        {
                            detail
                            &&
                            detail?.invoice
                            &&
                            (
                                <Box
                                    className="spectra-invoice-print-paper"
                                    sx={{
                                        width:
                                            "100%",

                                        maxWidth:
                                            1050,

                                        mx:
                                            "auto",

                                        my:
                                            1,

                                        /* SPECTRA INVOICE WHITE PAPER V1 */
                                        background: "#FFFFFF",

                                        color: "#111827",

                                        borderRadius:
                                            "6px",

                                        overflow:
                                            "hidden",

                                        boxShadow:
                                            "0 22px 65px rgba(0,0,0,0.58)",
                                    }}
                                >

                                    {/* ==================================
                                        INVOICE HEADER
                                    ================================== */}

                                    <Box
                                        sx={{
                                            display:
                                                "flex",

                                            justifyContent:
                                                "space-between",

                                            alignItems:
                                                "flex-start",

                                            gap:
                                                3,

                                            px: {
                                                xs:
                                                    3,

                                                md:
                                                    5,
                                            },

                                            pt:
                                                4,

                                            pb:
                                                3,

                                            borderTop:
                                                "6px solid #F97316",
                                        }}
                                    >
                                        <Box>
                                                <Box
                                                    component="img"
                                                    src={invoiceLogoOnLight}
                                                    alt="Spectra"
                                                    sx={{
                                                        width:190,
                                                        height:"auto",
                                                        objectFit:"contain",
                                                    }}
                                                />

                                            <Typography
                                                sx={{
                                                    mt:
                                                        0.8,

                                                    color:
                                                        "#1E293B",

                                                    fontSize:
                                                        12,

                                                    fontWeight:
                                                        700,
                                                }}
                                            >
                                                Furniture {"\u2022"} Interior {"\u2022"} Manufacturing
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

                                                    fontSize:
                                                        13,

                                                    letterSpacing:
                                                        2,
                                                }}
                                            >
                                                INVOICE
                                            </Typography>

                                            <Typography
                                                sx={{
                                                    mt:
                                                        0.5,

                                                    fontSize: {
                                                        xs:
                                                            22,

                                                        md:
                                                            28,
                                                    },

                                                    fontWeight:
                                                        950,

                                                    color:
                                                        "#111827",
                                                }}
                                            >
                                                {
                                                    detail?.invoice
                                                        .invoice_number
                                                    ||
                                                    "?"
                                                }
                                            </Typography>

                                            <Typography
                                                sx={{
                                                    mt:
                                                        0.8,

                                                    color:
                                                        "#1E293B",

                                                    fontSize:
                                                        12,
                                                }}
                                            >
                                                Status:{" "}
                                                <strong>
                                                    {
                                                        detail?.invoice
                                                            .status
                                                        ||
                                                        "?"
                                                    }
                                                </strong>
                                            </Typography>
                                        </Box>
                                    </Box>


                                    <Box
                                        sx={{
                                            mx: {
                                                xs:
                                                    3,

                                                md:
                                                    5,
                                            },

                                            borderTop:
                                                "1px solid #E2E8F0",
                                        }}
                                    />


                                    {/* ==================================
                                        CUSTOMER / INVOICE INFO
                                    ================================== */}

                                    <Box
                                        sx={{
                                            display:
                                                "grid",

                                            gridTemplateColumns: {
                                                xs:
                                                    "1fr",

                                                md:
                                                    "1.3fr 1fr",
                                            },

                                            gap:
                                                4,

                                            px: {
                                                xs:
                                                    3,

                                                md:
                                                    5,
                                            },

                                            py:
                                                3.5,
                                        }}
                                    >
                                        <Box>
                                            <Typography
                                                sx={{
                                                    color:
                                                        "#F97316",

                                                    fontSize:
                                                        11,

                                                    fontWeight:
                                                        900,

                                                    letterSpacing:
                                                        1.2,
                                                }}
                                            >
                                                BILL TO
                                            </Typography>

                                            <Typography
                                                sx={{
                                                    mt:
                                                        0.7,

                                                    fontSize:
                                                        18,

                                                    fontWeight:
                                                        950,

                                                    color:
                                                        "#111827",
                                                }}
                                            >
                                                {
                                                    detail.customer_name
                                                    ||
                                                    "-"
                                                }
                                            </Typography>

                                            {
                                                (
                                                    detail.company_name
                                                    ||
                                                    detail.customer_company_name
                                                )
                                                &&
                                                (
                                                    <Typography
                                                        sx={{
                                                            mt:
                                                                0.25,

                                                            color:
                                                                "#1E293B",

                                                            fontSize:
                                                                13,
                                                        }}
                                                    >
                                                        {
                                                            detail.company_name
                                                            ||
                                                            detail.customer_company_name
                                                        }
                                                    </Typography>
                                                )
                                            }

                                            {
                                                detail.customer_mobile
                                                &&
                                                (
                                                    <Typography
                                                        sx={{
                                                            mt:
                                                                0.5,

                                                            color:
                                                                "#1E293B",

                                                            fontSize:
                                                                13,
                                                        }}
                                                    >
                                                        Mobile: {
                                                            detail.customer_mobile
                                                        }
                                                    </Typography>
                                                )
                                            }

                                            <Typography
                                                sx={{
                                                    mt:
                                                        0.3,

                                                    maxWidth:
                                                        380,

                                                    color:
                                                        "#1E293B",

                                                    fontSize:
                                                        12,

                                                    lineHeight:
                                                        1.5,

                                                    whiteSpace:
                                                        "normal",

                                                    overflowWrap:
                                                        "anywhere",
                                                }}
                                            >
                                                Address:{" "}

                                                {
                                                    detail.customer_address
                                                    ||
                                                    detail.address
                                                    ||
                                                    "\u2014"
                                                }
                                            </Typography>
                                        </Box>


                                        <Box
                                            sx={{
                                                display:
                                                    "grid",

                                                gridTemplateColumns:
                                                    "1fr 1fr",

                                                gap:
                                                    1.5,

                                                alignContent:
                                                    "start",
                                            }}
                                        >
                                            <Box>
                                                <Typography
                                                    sx={{
                                                        color:
                                                            "#1E293B",

                                                        fontSize:
                                                            10,

                                                        fontWeight:
                                                            800,
                                                    }}
                                                >
                                                    INVOICE DATE
                                                </Typography>

                                                <Typography
                                                    sx={{
                                                        mt:
                                                            0.35,

                                                        fontWeight:
                                                            800,

                                                        fontSize:
                                                            13,
                                                    }}
                                                >
                                                    {
                                                        String(
                                                            detail?.invoice
                                                                .invoice_date
                                                            ||
                                                            ""
                                                        ).slice(
                                                            0,
                                                            10
                                                        )
                                                    }
                                                </Typography>
                                            </Box>


                                            <Box>
                                                <Typography
                                                    sx={{
                                                        color:
                                                            "#1E293B",

                                                        fontSize:
                                                            10,

                                                        fontWeight:
                                                            800,
                                                    }}
                                                >
                                                    DUE DATE
                                                </Typography>

                                                <Typography
                                                    sx={{
                                                        mt:
                                                            0.35,

                                                        fontWeight:
                                                            800,

                                                        fontSize:
                                                            13,
                                                    }}
                                                >
                                                    {
                                                        detail?.invoice
                                                            .due_date
                                                            ? String(
                                                                detail?.invoice
                                                                    .due_date
                                                              ).slice(
                                                                0,
                                                                10
                                                              )
                                                            : "\u2014"
                                                    }
                                                </Typography>
                                            </Box>


                                            <Box>
                                                <Typography
                                                    sx={{
                                                        color:
                                                            "#1E293B",

                                                        fontSize:
                                                            10,

                                                        fontWeight:
                                                            800,
                                                    }}
                                                >
                                                    SOLD BY
                                                </Typography>

                                                <Typography
                                                    sx={{
                                                        mt:
                                                            0.35,

                                                        fontWeight:
                                                            800,

                                                        fontSize:
                                                            13,
                                                    }}
                                                >
                                                    {
                                                        detail?.invoice
                                                            .sold_by
                                                        ||
                                                        "?"
                                                    }
                                                </Typography>
                                            </Box>


                                            <Box>
                                                <Typography
                                                    sx={{
                                                        color:
                                                            "#1E293B",

                                                        fontSize:
                                                            10,

                                                        fontWeight:
                                                            800,
                                                    }}
                                                >
                                                    STATUS
                                                </Typography>

                                                <Typography
                                                    sx={{
                                                        mt:
                                                            0.35,

                                                        color:
                                                            "#F97316",

                                                        fontWeight:
                                                            900,

                                                        fontSize:
                                                            13,
                                                    }}
                                                >
                                                    {
                                                        detail?.invoice
                                                            .status
                                                        ||
                                                        "?"
                                                    }
                                                </Typography>
                                            </Box>
                                        </Box>
                                    </Box>


                                    {/* ==================================
                                        ITEMS
                                    ================================== */}

                                    <Box
                                        sx={{
                                            px: {
                                                xs:
                                                    2,

                                                md:
                                                    5,
                                            },
                                        }}
                                    >
                                        <TableContainer
                                            sx={{
                                                border:
                                                    "1px solid #E2E8F0",

                                                borderRadius:
                                                    "8px",

                                                overflow:
                                                    "hidden",
                                            }}
                                        >
                                            <Table
                                                size="small"
                                                sx={{
                                                    "& .MuiTableCell-root": {
                                                        borderColor:
                                                            "#E2E8F0",
                                                    },

                                                    "& .MuiTableBody-root .MuiTableRow-root": {
                                                        background:
                                                            "#FFFFFF",
                                                    },

                                                    "& .MuiTableBody-root .MuiTableCell-root": {
                                                        color:
                                                            "#334155",
                                                    },
                                                }}
                                            >
                                                <TableHead>
                                                    <TableRow
                                                        sx={{
                                                            background: "#F8FAFC",
                                                        }}
                                                    >
                                                        <TableCell
                                                            sx={{
                                                                color: "#111827",

                                                                fontWeight:
                                                                    900,

                                                                width:
                                                                    44,
                                                            }}
                                                        >
                                                            #
                                                        </TableCell>

                                                        <TableCell
                                                            sx={{
                                                                color: "#111827",

                                                                fontWeight:
                                                                    900,
                                                            }}
                                                        >
                                                            Item
                                                        </TableCell>

                                                        <TableCell
                                                            align="center"
                                                            sx={{
                                                                color: "#111827",

                                                                fontWeight:
                                                                    900,
                                                            }}
                                                        >
                                                            Qty
                                                        </TableCell>

                                                        <TableCell
                                                            align="right"
                                                            sx={{
                                                                color: "#111827",

                                                                fontWeight:
                                                                    900,
                                                            }}
                                                        >
                                                            Rate
                                                        </TableCell>

                                                        <TableCell
                                                            align="right"
                                                            sx={{
                                                                color: "#111827",

                                                                fontWeight:
                                                                    900,
                                                            }}
                                                        >
                                                            Amount
                                                        </TableCell>
                                                    </TableRow>
                                                </TableHead>


                                                <TableBody>
                                                    {
                                                        Array.isArray(
                                                            detail.items
                                                        )
                                                        &&
                                                        detail.items.length >
                                                            0
                                                            ?
                                                            detail.items.map(
                                                                (
                                                                    item:
                                                                        any,

                                                                    index:
                                                                        number
                                                                ) => {

                                                                    const qty =
                                                                        Number(
                                                                            item.quantity
                                                                            ||
                                                                            0
                                                                        );

                                                                    const rate =
                                                                        Number(
                                                                            item.unit_price
                                                                            ||
                                                                            0
                                                                        );

                                                                    const itemDiscount =
                                                                        Number(
                                                                            item.discount
                                                                            ||
                                                                            0
                                                                        );

                                                                    const itemTax =
                                                                        Number(
                                                                            item.tax
                                                                            ||
                                                                            0
                                                                        );

                                                                    const amount =
                                                                        Number(
                                                                            item.amount
                                                                            ??
                                                                            item.total
                                                                            ??
                                                                            (
                                                                                qty
                                                                                *
                                                                                rate
                                                                                -
                                                                                itemDiscount
                                                                                +
                                                                                itemTax
                                                                            )
                                                                        );


                                                                    return (
                                                                        <TableRow
                                                                            key={
                                                                                item.id
                                                                                ||
                                                                                index
                                                                            }
                                                                        >
                                                                            <TableCell
                                                                                sx={{
                                                                                    color:
                                                                                        "#1E293B",
                                                                                }}
                                                                            >
                                                                                {
                                                                                    index
                                                                                    +
                                                                                    1
                                                                                }
                                                                            </TableCell>


                                                                            <TableCell>
                                                                                <Typography
                                                                                    sx={{
                                                                                        fontSize:
                                                                                            13,

                                                                                        fontWeight:
                                                                                            900,

                                                                                        color:
                                                                                            "#111827",
                                                                                    }}
                                                                                >
                                                                                    {
                                                                                        item.product_name
                                                                                        ||
                                                                                        item.description
                                                                                        ||
                                                                                        "Item"
                                                                                    }
                                                                                </Typography>

                                                                                <Typography
                                                                                    sx={{
                                                                                        mt:
                                                                                            0.25,

                                                                                        color:
                                                                                            "#1E293B",

                                                                                        fontSize:
                                                                                            11,
                                                                                    }}
                                                                                >
                                                                                    {
                                                                                        [
                                                                                            item.description,
                                                                                            item.material_type,
                                                                                            item.service_type,
                                                                                            item.remarks,
                                                                                        ]
                                                                                            .filter(
                                                                                                Boolean
                                                                                            )
                                                                                            .join(
                                                                                                " ? "
                                                                                            )
                                                                                        ||
                                                                                        "?"
                                                                                    }
                                                                                </Typography>
                                                                            </TableCell>


                                                                            <TableCell
                                                                                align="center"
                                                                            >
                                                                                {
                                                                                    qty
                                                                                }{
                                                                                    item.unit
                                                                                        ? ` ${item.unit}`
                                                                                        : ""
                                                                                }
                                                                            </TableCell>


                                                                            <TableCell
                                                                                align="right"
                                                                            >
                                                                                <TakaSymbol /> {
                                                                                    <TakaText text={money(
                                                                                        rate
                                                                                    )} />
                                                                                }
                                                                            </TableCell>


                                                                            <TableCell
                                                                                align="right"
                                                                                sx={{
                                                                                    color:
                                                                                        "#F97316",

                                                                                    fontWeight:
                                                                                        900,
                                                                                }}
                                                                            >
                                                                                <TakaSymbol /> {
                                                                                    <TakaText text={money(
                                                                                        amount
                                                                                    )} />
                                                                                }
                                                                            </TableCell>
                                                                        </TableRow>
                                                                    );
                                                                }
                                                            )
                                                            :
                                                            (
                                                                <TableRow>
                                                                    <TableCell
                                                                        colSpan={
                                                                            5
                                                                        }
                                                                        align="center"
                                                                        sx={{
                                                                            py:
                                                                                4,

                                                                            color:
                                                                                "#1E293B",
                                                                        }}
                                                                    >
                                                                        No Invoice items found.
                                                                    </TableCell>
                                                                </TableRow>
                                                            )
                                                    }
                                                </TableBody>
                                            </Table>
                                        </TableContainer>
                                    </Box>


                                    {/* ==================================
                                        NOTES + TOTALS
                                    ================================== */}

                                    <Box
                                        sx={{
                                            display:
                                                "grid",

                                            gridTemplateColumns: {
                                                xs:
                                                    "1fr",

                                                md:
                                                    "1fr 380px",
                                            },

                                            gap:
                                                4,

                                            px: {
                                                xs:
                                                    3,

                                                md:
                                                    5,
                                            },

                                            py:
                                                4,
                                        }}
                                    >
                                        <Box>
                                            <Typography
                                                sx={{
                                                    color:
                                                        "#111827",

                                                    fontSize:
                                                        12,

                                                    fontWeight:
                                                        900,
                                                }}
                                            >
                                                Notes
                                            </Typography>

                                            <Typography
                                                sx={{
                                                    mt:
                                                        0.7,

                                                    color:
                                                        "#1E293B",

                                                    fontSize:
                                                        12,

                                                    whiteSpace:
                                                        "pre-wrap",
                                                }}
                                            >
                                                {
                                                    detail?.invoice
                                                        .notes
                                                    ||
                                                    "\u2014"
                                                }
                                            </Typography>


                                            {
                                                detail?.invoice
                                                    .terms
                                                &&
                                                (
                                                    <>
                                                        <Typography
                                                            sx={{
                                                                mt:
                                                                    2.5,

                                                                color:
                                                                    "#111827",

                                                                fontSize:
                                                                    12,

                                                                fontWeight:
                                                                    900,
                                                            }}
                                                        >
                                                            Terms & Conditions
                                                        </Typography>

                                                        <Typography
                                                            sx={{
                                                                mt:
                                                                    0.7,

                                                                color:
                                                                    "#1E293B",

                                                                fontSize:
                                                                    12,

                                                                whiteSpace:
                                                                    "pre-wrap",
                                                            }}
                                                        >
                                                            {
                                                                detail?.invoice
                                                                    .terms
                                                            }
                                                        </Typography>
                                                    </>
                                                )
                                            }
                                        </Box>


                                        <Box
                                            sx={{
                                                border:
                                                    "1px solid #E2E8F0",

                                                borderRadius:
                                                    "10px",

                                                overflow:
                                                    "hidden",
                                            }}
                                        >
                                            {
                                                [
                                                    [
                                                        
/* SPECTRA SAVED INVOICE GROSS SUBTOTAL + TOTAL DISCOUNT FIX */
"Subtotal",
                                                        (
    Number(
        detail?.invoice
            .subtotal
        ||
        0
    )
    +
    (
        Array.isArray(
            detail.items
        )
            ?
            detail.items.reduce(
                (
                    total: number,
                    item: any
                ) =>
                    total
                    +
                    Math.max(
                        0,
                        Number(
                            item?.discount
                            ||
                            0
                        )
                    ),
                0
            )
            :
            0
    )
),
                                                    ],

                                                    [
                                                        "Discount",
                                                        -(
    (
        Array.isArray(
            detail.items
        )
            ?
            detail.items.reduce(
                (
                    total: number,
                    item: any
                ) =>
                    total
                    +
                    Math.max(
                        0,
                        Number(
                            item?.discount
                            ||
                            0
                        )
                    ),
                0
            )
            :
            0
    )
    +
    (
        String(
            detail?.invoice
                .discount_type
            ||
            "Fixed"
        ) ===
        "Percentage"
            ?
            (
                Number(
                    detail?.invoice
                        .subtotal
                    ||
                    0
                )
                *
                Math.min(
                    Math.max(
                        0,
                        Number(
                            detail?.invoice
                                .discount
                            ||
                            0
                        )
                    ),
                    100
                )
                /
                100
            )
            :
            Math.min(
                Math.max(
                    0,
                    Number(
                        detail?.invoice
                            .discount
                        ||
                        0
                    )
                ),
                Math.max(
                    0,
                    Number(
                        detail?.invoice
                            .subtotal
                        ||
                        0
                    )
                )
            )
    )
),
                                                    ],

                                                    

                                                    
                                                ].map(
                                                    (
                                                        entry,
                                                        index
                                                    ) => (
                                                        <Box
                                                            key={
                                                                String(
                                                                    entry[
                                                                        0
                                                                    ]
                                                                )
                                                            }
                                                            sx={{
                                                                display:
                                                                    "flex",

                                                                justifyContent:
                                                                    "space-between",

                                                                gap:
                                                                    2,

                                                                px:
                                                                    2,

                                                                py:
                                                                    1.15,

                                                                borderBottom:
                                                                    index ===
                                                                    1
                                                                        ? "none"
                                                                        : "1px solid #E2E8F0",
                                                            }}
                                                        >
                                                            <Typography
                                                                sx={{
                                                                    color:
                                                                        "#1E293B",

                                                                    fontSize:
                                                                        12,
                                                                }}
                                                            >
                                                                {
                                                                    entry[
                                                                        0
                                                                    ]
                                                                }
                                                            </Typography>

                                                            <Typography
                                                                sx={{
                                                                    fontSize:
                                                                        12,

                                                                    fontWeight:
                                                                        800,
                                                                }}
                                                            >
                                                                <TakaSymbol /> {
                                                                    <TakaText text={money(
                                                                        Number(
                                                                            entry[
                                                                                1
                                                                            ]
                                                                        )
                                                                    )} />
                                                                }
                                                            </Typography>
                                                        </Box>
                                                    )
                                                )
                                            }


                                            <Box
                                                sx={{
                                                    display:
                                                        "flex",

                                                    justifyContent:
                                                        "space-between",

                                                    px:
                                                        2,

                                                    py:
                                                        1.5,

                                                    background: "#F8FAFC",

                                                    color:
                                                        "#111827",
                                                }}
                                            >
                                                <Typography
                                                    sx={{
                                                        color:
                                                            "#111827",


                                                        fontWeight:
                                                            900,
                                                    }}
                                                >
                                                    Total
                                                </Typography>

                                                <Typography
                                                    sx={{
                                                        color: "#F97316",

                                                        fontWeight:
                                                            950,

                                                        fontSize:
                                                            18,
                                                    }}
                                                >
                                                    <TakaSymbol /> {
                                                        <TakaText text={money(
                                                            detail?.invoice
                                                                .total_amount
                                                            ??
                                                            detail?.invoice
                                                                .total
                                                            ??
                                                            0
                                                        )} />
                                                    }
                                                </Typography>
                                            </Box>


                                            <Box
                                                sx={{
                                                    display:
                                                        "flex",

                                                    justifyContent:
                                                        "space-between",

                                                    px:
                                                        2,

                                                    py:
                                                        1.2,

                                                    background:
                                                        "#FFF7ED",
                                                }}
                                            >
                                                <Typography
                                                    sx={{
                                                        color:
                                                            "#C2410C",

                                                        fontSize:
                                                            12,

                                                        fontWeight:
                                                            900,
                                                    }}
                                                >
                                                    Previous Due
                                                </Typography>

                                                <Typography
                                                    sx={{
                                                        color:
                                                            "#F97316",

                                                        fontSize:
                                                            13,

                                                        fontWeight:
                                                            900,
                                                    }}
                                                >
                                                    <TakaSymbol /> {
                                                        <TakaText text={money(
                                                            detail?.previousDue
                                                            ||
                                                            0
                                                        )} />
                                                    }
                                                </Typography>
                                            </Box>



                                            <Box
                                                sx={{
                                                    display:
                                                        "flex",

                                                    justifyContent:
                                                        "space-between",

                                                    px:
                                                        2,

                                                    py:
                                                        1.2,

                                                    background:
                                                        "#F0FDF4",
                                                }}
                                            >
                                                <Typography
                                                    sx={{
                                                        color:
                                                            "#1E293B",

                                                        fontSize:
                                                            12,
                                                    }}
                                                >
                                                    Paid
                                                </Typography>

                                                <Typography
                                                    sx={{
                                                        color:
                                                            "#059669",

                                                        fontSize:
                                                            12,

                                                        fontWeight:
                                                            900,
                                                    }}
                                                >
                                                    <TakaSymbol /> {
                                                        <TakaText text={money(
                                                            detail?.invoice
                                                                .paid_amount
                                                            ||
                                                            0
                                                        )} />
                                                    }
                                                </Typography>
                                            </Box>


                                            <Box
                                                sx={{
                                                    display:
                                                        "flex",

                                                    justifyContent:
                                                        "space-between",

                                                    px:
                                                        2,

                                                    py:
                                                        1.35,

                                                    background:
                                                        detailPayableTotal < -0.005
                                                            ? "#F0FDF4"
                                                            : "#FFF7ED",

                                                    borderTop:
                                                        "1px solid #E2E8F0",
                                                }}
                                            >
                                                <Typography
                                                    sx={{
                                                        color:
                                                            detailPayableTotal < -0.005
                                                                ? "#15803D"
                                                                : "#C2410C",

                                                        fontSize:
                                                            12,

                                                        fontWeight:
                                                            950,
                                                    }}
                                                >
                                                    {
                                                        detailPayableTotal < -0.005
                                                            ? "Grand Total (Advance)"
                                                            : "Grand Total (Due)"
                                                    }
                                                </Typography>

                                                <Typography
                                                    sx={{
                                                        color:
                                                            detailPayableTotal < -0.005
                                                                ? "#16A34A"
                                                                : "#F97316",

                                                        fontSize:
                                                            14,

                                                        fontWeight:
                                                            950,
                                                    }}
                                                >
                                                    <TakaSymbol /> {
                                                        <TakaText text={money(
                                                            Math.abs(
                                                                detailPayableTotal
                                                            )
                                                        )} />
                                                    }
                                                </Typography>
                                            </Box>


                                            



                                        </Box>
                                    </Box>


                                    {/* ==================================
                                        FOOTER
                                    ================================== */}

                                    <Box
                                        sx={{
                                            display:
                                                "flex",

                                            justifyContent:
                                                "space-between",

                                            gap:
                                                2,

                                            px: {
                                                xs:
                                                    3,

                                                md:
                                                    5,
                                            },

                                            py:
                                                2.2,

                                            background: "#F8FAFC",

                                            color:
                                                "#1E293B",
                                        }}
                                    >
                                        <Typography
                                            sx={{
                                                fontSize:
                                                    10,
                                            }}
                                        >
                                            Thank you for your business.
                                        </Typography>

                                        <Typography
                                            sx={{
                                                fontSize:
                                                    10,
                                            }}
                                        >
                                            Computer generated Invoice {"\u2022"} Spectra ERP
                                        </Typography>
                                    </Box>
                                </Box>
                            )
                        }
                    </DialogContent>
                </Dialog>








            </Box>

        
<CustomerFormDialog

open={customerDialogOpen}

onClose={()=>{
setCustomerDialogOpen(false)
}}

onSaved={()=>{
void load()
}}

/>


</DashboardLayout>
    );
}









