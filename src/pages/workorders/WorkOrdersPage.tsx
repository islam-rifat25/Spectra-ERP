import "../../styles/payments.css";
import {
    useCallback,
    useEffect,
    useMemo,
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
    AssignmentOutlined,
    AutorenewRounded,
    CheckCircleOutlineRounded,
    EngineeringOutlined,
    EditOutlined,
    DeleteOutlineRounded,
    LocalShippingOutlined,
    PendingActionsOutlined,
    SearchRounded,
} from "@mui/icons-material";

import DashboardLayout from "../../components/layout/DashboardLayout";

import DashboardHeader from "../dashboard/DashboardHeader";
import DashboardSidebar from "../dashboard/DashboardSidebar";

import {
    WorkOrderService,
    type WorkOrderInput,
    type WorkOrderPriority,
    type WorkOrderStatus,
    type WorkOrderRow,
    type WorkOrderSummary,
} from "../../services/WorkOrderService";

import "../../styles/workorders.css";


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

    is_active:
        number;
}


interface LoadedInvoiceItem {

    id: number;

    product_name:
        string;

    description?:
        string | null;

    material_type?:
        string | null;

    service_type?:
        string | null;

    design_image_path?:
        string | null;

    quantity:
        number;

    unit?:
        string | null;

    unit_price:
        number;

    amount:
        number;
}


interface LoadedInvoice {

    id: number;

    invoice_number:
        string;

    customer_id:
        number;

    customer_name:
        string;

    customer_mobile?:
        string | null;

    invoice_date?:
        string | null;

    status?:
        string | null;

    total:
        number;

    items:
        LoadedInvoiceItem[];
}


type WorkOrderProductionStatus =
    | "Pending"
    | "Running"
    | "Ready"
    | "Delivered";


interface WorkOrderProductionItem {

    id:
        number;

    job_id:
        number;

    invoice_item_id?:
        number | null;

    product_name:
        string;

    description?:
        string | null;

    material_type?:
        string | null;

    service_type?:
        string | null;

    design_image_path?:
        string | null;

    quantity?:
        number;

    unit?:
        string | null;

    production_status:
        WorkOrderProductionStatus;

    remarks?:
        string | null;

    created_at?:
        string | null;

    updated_at?:
        string | null;

    ready_at?:
        string | null;

    delivered_at?:
        string | null;
}


const designImageSrc =
    (
        path:
            string | null | undefined
    ) => {

        const value =
            String(
                path ||
                ""
            ).trim();

        if (!value) {
            return "";
        }

        return encodeURI(
            `file:///${value.replace(
                /\\/g,
                "/"
            )}`
        );
    };


const emptySummary:
    WorkOrderSummary = {

        total_orders: 0,
        draft: 0,
        pending: 0,
        approved: 0,
        running: 0,
        completed: 0,
        delivered: 0,
        cancelled: 0,
    };


const today =
    () => {

        const now =
            new Date();

        const year =
            now.getFullYear();

        const month =
            String(
                now.getMonth() + 1
            ).padStart(
                2,
                "0"
            );

        const day =
            String(
                now.getDate()
            ).padStart(
                2,
                "0"
            );

        return `${year}-${month}-${day}`;
    };



const storageDateToDisplay =
    (
        value:
            string | null | undefined
    ) => {

        const raw =
            String(
                value || ""
            ).trim();

        if (!raw) {
            return "";
        }

        const match =
            raw.match(
                /^(\d{4})-(\d{2})-(\d{2})/
            );

        if (!match) {
            return raw;
        }

        return (
            `${match[3]}-${match[2]}-${match[1]}`
        );
    };


const displayDateToStorage =
    (
        value:
            string | null | undefined
    ) => {

        const raw =
            String(
                value || ""
            ).trim();

        if (!raw) {
            return "";
        }

        const match =
            raw.match(
                /^(\d{2})-(\d{2})-(\d{4})$/
            );

        if (!match) {
            return raw;
        }

        return (
            `${match[3]}-${match[2]}-${match[1]}`
        );
    };


const formatDateInput =
    (
        value:
            string
    ) => {

        const digits =
            value
                .replace(
                    /\D/g,
                    ""
                )
                .slice(
                    0,
                    8
                );

        if (
            digits.length <= 2
        ) {
            return digits;
        }

        if (
            digits.length <= 4
        ) {
            return (
                `${digits.slice(0, 2)}-${digits.slice(2)}`
            );
        }

        return (
            `${digits.slice(0, 2)}-${digits.slice(2, 4)}-${digits.slice(4)}`
        );
    };


const isValidDisplayDate =
    (
        value:
            string
    ) => {

        const raw =
            value.trim();

        if (!raw) {
            return true;
        }

        const match =
            raw.match(
                /^(\d{2})-(\d{2})-(\d{4})$/
            );

        if (!match) {
            return false;
        }

        const day =
            Number(
                match[1]
            );

        const month =
            Number(
                match[2]
            );

        const year =
            Number(
                match[3]
            );

        const date =
            new Date(
                year,
                month - 1,
                day
            );

        return (
            date.getFullYear() === year
            &&
            date.getMonth() ===
                month - 1
            &&
            date.getDate() === day
        );
    };


const createInitialForm =
    (): WorkOrderInput => ({

        customer_id:
            null,
order_date:
            today(),

        priority:
            "Medium",

        delivery_date:
            "",

        description:
            "",

        remarks:
            "",
    });


function statusClass(
    status:
        string
) {

    return (
        "spectra-wo-status " +
        status
            .toLowerCase()
            .replace(
                /\s+/g,
                "-"
            )
    );
}


export default function WorkOrdersPage() {

    const [
        rows,
        setRows,
    ] =
        useState<
            WorkOrderRow[]
        >([]);


    const [
        summary,
        setSummary,
    ] =
        useState<
            WorkOrderSummary
        >(
            emptySummary
        );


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
        useState("");


    const [
        priority,
        setPriority,
    ] =
        useState("");


    const [
        dialogOpen,
        setDialogOpen,
    ] =
        useState(false);


    const [
        nextNumber,
        setNextNumber,
    ] =
        useState(
            "JOB-0001"
        );


    const [
        invoiceNumber,
        setInvoiceNumber,
    ] =
        useState(
            "INV-00001"
        );


    const [
        invoiceLookupLoading,
        setInvoiceLookupLoading,
    ] =
        useState(false);


    const [
        invoiceLookupError,
        setInvoiceLookupError,
    ] =
        useState("");


    const [
        loadedInvoice,
        setLoadedInvoice,
    ] =
        useState<
            LoadedInvoice | null
        >(null);


    /* SPECTRA ADD INVOICE PICKER V3 */

    const [
        invoicePickerOpen,
        setInvoicePickerOpen,
    ] =
        useState(false);

    const [
        invoicePickerLoading,
        setInvoicePickerLoading,
    ] =
        useState(false);

    const [
        invoicePickerError,
        setInvoicePickerError,
    ] =
        useState("");

    const [
        invoicePickerSearch,
        setInvoicePickerSearch,
    ] =
        useState("");

    const [
        invoicePickerRows,
        setInvoicePickerRows,
    ] =
        useState<any[]>([]);


    const [
        form,
        setForm,
    ] =
        useState<
            WorkOrderInput
        >(
            createInitialForm()
        );


    const [
        editingWorkOrder,
        setEditingWorkOrder,
    ] =
        useState<
            WorkOrderRow | null
        >(null);


    const [
        editForm,
        setEditForm,
    ] =
        useState({
            customer_id:
                null as number | null,

            priority:
                "Medium" as WorkOrderPriority,

            order_date:
                "",

            delivery_date:
                "",

            description:
                "",

            remarks:
                "",
        });


    const [
        deleteTarget,
        setDeleteTarget,
    ] =
        useState<
            WorkOrderRow | null
        >(null);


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


    /* SPECTRA WORK ORDER PRODUCTION CONSOLE V1 */

    const [
        productionWorkOrder,
        setProductionWorkOrder,
    ] =
        useState<
            WorkOrderRow | null
        >(
            null
        );


    const [
        productionItems,
        setProductionItems,
    ] =
        useState<
            WorkOrderProductionItem[]
        >([]);


    const [
        productionLoading,
        setProductionLoading,
    ] =
        useState(
            false
        );


    const [
        productionUpdatingId,
        setProductionUpdatingId,
    ] =
        useState<
            number | null
        >(
            null
        );


    const [
        productionError,
        setProductionError,
    ] =
        useState(
            ""
        );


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


    const activeCustomers =
        useMemo(
            () =>
                customers.filter(
                    (customer) =>
                        Number(
                            customer.is_active
                        ) === 1
                ),
            [customers]
        );


    const load =
        useCallback(
            async () => {

                setLoading(true);
                setError("");


                try {

                    const [
                        listResult,
                        summaryResult,
                        customerResult,
                    ] =
                        await Promise.all([

                            WorkOrderService
                                .list({

                                    search:
                                        search.trim() ||
                                        undefined,

                                    status:
                                        status ||
                                        undefined,

                                    priority:
                                        priority ||
                                        undefined,
                                }),

                            WorkOrderService
                                .summary(),

                            window.api
                                .customer
                                .list({}),
                        ]);


                    setRows(
                        Array.isArray(
                            listResult
                        )
                            ? listResult
                            : []
                    );


                    setSummary(
                        summaryResult ||
                        emptySummary
                    );


                    setCustomers(
                        Array.isArray(
                            customerResult
                        )
                            ? customerResult
                            : []
                    );


                } catch (err: any) {

                    console.error(
                        "WORK ORDER LOAD ERROR",
                        err
                    );

                    setError(
                        err?.message ||
                        "Unable to load Work Orders."
                    );

                } finally {

                    setLoading(false);
                }
            },
            [
                search,
                status,
                priority,
            ]
        );


    useEffect(() => {

        const timer =
            window.setTimeout(
                () => {

                    void load();
                },
                220
            );


        return () => {

            window.clearTimeout(
                timer
            );
        };

    }, [load]);


    const openCreate =
        async () => {

            setError("");
            setSuccess("");

            setInvoiceLookupError("");
            setLoadedInvoice(null);

            setInvoiceNumber("");

            setForm(
                createInitialForm()
            );


            try {

                const workOrderNumber =
                    await WorkOrderService
                        .nextNumber();


                setNextNumber(
                    workOrderNumber ||
                    "JOB-0001"
                );

            } catch {

                setNextNumber(
                    "AUTO"
                );
            }


            setDialogOpen(
                true
            );
        };


    const openInvoicePicker =
        async () => {

            setInvoicePickerOpen(
                true
            );

            setInvoicePickerLoading(
                true
            );

            setInvoicePickerError(
                ""
            );

            setInvoicePickerSearch(
                ""
            );

            try {

                const result =
                    await window.api
                        .invoices
                        .list({});

                const rows =
                    Array.isArray(result)
                        ? result
                        : Array.isArray(
                            result?.invoices
                        )
                            ? result.invoices
                            : Array.isArray(
                                result?.data
                            )
                                ? result.data
                                : [];

                setInvoicePickerRows(
                    rows
                );

                if (
                    rows.length ===
                    0
                ) {
                    setInvoicePickerError(
                        "No Invoices were found."
                    );
                }

            } catch (
                pickerError:
                    any
            ) {

                console.error(
                    "INVOICE PICKER LOAD ERROR",
                    pickerError
                );

                setInvoicePickerRows(
                    []
                );

                setInvoicePickerError(
                    pickerError?.message
                    ||
                    "Unable to load Invoices."
                );

            } finally {

                setInvoicePickerLoading(
                    false
                );
            }
        };


    const loadInvoice =
        async (
            selectedInvoiceNumber?:
                string
        ) => {

            const cleanNumber =
                String(
                    selectedInvoiceNumber
                    ??
                    invoiceNumber
                ).trim();


            if (!cleanNumber) {

                setInvoiceLookupError(
                    "Enter an Invoice Number."
                );

                setLoadedInvoice(
                    null
                );

                return;
            }


            setInvoiceLookupLoading(
                true
            );

            setInvoiceLookupError(
                ""
            );


            try {

                const result =
                    await window.api
                        .invoices
                        .getByInvoiceNumber(
                            cleanNumber
                        );


                const invoice =
                    result?.invoice
                    ??
                    result;


                if (
                    !invoice
                    ||
                    !invoice.id
                ) {

                    setLoadedInvoice(
                        null
                    );

                    change(
                        "customer_id",
                        null
                    );

                    setInvoiceLookupError(
                        "Invoice Number was not found."
                    );

                    return;
                }


                const customerId =
                    Number(
                        invoice.customer_id
                        ||
                        0
                    );


                if (
                    !Number.isInteger(
                        customerId
                    )
                    ||
                    customerId <= 0
                ) {

                    setLoadedInvoice(
                        null
                    );

                    setInvoiceLookupError(
                        "This Invoice has no valid Customer."
                    );

                    return;
                }


                const sourceItems =
                    Array.isArray(
                        result?.items
                    )
                        ? result.items
                        : [];


                const items:
                    LoadedInvoiceItem[] =
                    sourceItems.map(
                        (
                            item:
                                any,
                            index:
                                number
                        ) => ({

                            id:
                                Number(
                                    item.id
                                    ||
                                    index + 1
                                ),

                            product_name:
                                String(
                                    item.product_name
                                    ||
                                    item.description
                                    ||
                                    `Product ${index + 1}`
                                ),

                            description:
                                item.description
                                ??
                                null,

                            material_type:
                                item.material_type
                                ??
                                null,

                            service_type:
                                item.service_type
                                ??
                                null,

                            design_image_path:
                                item.design_image_path
                                ??
                                null,

                            quantity:
                                Number(
                                    item.quantity
                                    ||
                                    0
                                ),

                            unit:
                                item.unit
                                ??
                                null,

                            unit_price:
                                Number(
                                    item.unit_price
                                    ||
                                    0
                                ),

                            amount:
                                Number(
                                    item.amount
                                    ||
                                    0
                                ),
                        })
                    );


                const actualNumber =
                    String(
                        invoice.invoice_number
                        ||
                        cleanNumber
                    );


                const preview:
                    LoadedInvoice = {

                        id:
                            Number(
                                invoice.id
                            ),

                        invoice_number:
                            actualNumber,

                        customer_id:
                            customerId,

                        customer_name:
                            String(
                                result?.customer_name
                                ||
                                invoice.customer_name
                                ||
                                "Customer"
                            ),

                        customer_mobile:
                            result?.customer_mobile
                            ??
                            invoice.customer_mobile
                            ??
                            null,

                        invoice_date:
                            invoice.invoice_date
                            ??
                            null,

                        status:
                            invoice.status
                            ??
                            null,

                        total:
                            Number(
                                invoice.total_amount
                                ??
                                invoice.total
                                ??
                                0
                            ),

                        items,
                    };


                setInvoiceNumber(
                    actualNumber
                );

                setLoadedInvoice(
                    preview
                );


                change(
                    "customer_id",
                    customerId
                );


                if (
                    items.length === 0
                ) {

                    setInvoiceLookupError(
                        "Invoice loaded, but it has no Product Items."
                    );
                }

            } catch (
                loadError:
                    any
            ) {

                console.error(
                    loadError
                );

                setLoadedInvoice(
                    null
                );

                change(
                    "customer_id",
                    null
                );

                setInvoiceLookupError(
                    loadError?.message
                    ||
                    "Invoice could not be loaded."
                );

            } finally {

                setInvoiceLookupLoading(
                    false
                );
            }
        };


    const selectInvoiceFromPicker =
        (
            invoice:
                any
        ) => {

            const selectedNumber =
                String(
                    invoice?.invoice_number
                    ||
                    ""
                ).trim();

            if (!selectedNumber) {
                return;
            }

            setInvoicePickerOpen(
                false
            );

            setInvoiceNumber(
                selectedNumber
            );

            setLoadedInvoice(
                null
            );

            setInvoiceLookupError(
                ""
            );

            void loadInvoice(
                selectedNumber
            );
        };


    const change =
        (
            key:
                keyof WorkOrderInput,
            value:
                any
        ) => {

            setForm(
                (
                    current
                ) => ({

                    ...current,

                    [key]:
                        value,
                })
            );
        };


    const save =
        async () => {

            const cleanInvoiceNumber =
                invoiceNumber.trim();


            if (!cleanInvoiceNumber) {

                setInvoiceLookupError(
                    "Enter an Invoice Number and load it first."
                );

                return;
            }


            if (!loadedInvoice) {

                setInvoiceLookupError(
                    "Load the Invoice before creating the Work Order."
                );

                return;
            }


            if (
                loadedInvoice.invoice_number
                    .trim()
                    .toLowerCase()
                !==
                cleanInvoiceNumber
                    .toLowerCase()
            ) {

                setLoadedInvoice(
                    null
                );

                setInvoiceLookupError(
                    "Invoice Number changed. Load the Invoice again."
                );

                return;
            }


            if (
                loadedInvoice.items.length ===
                0
            ) {

                setInvoiceLookupError(
                    "This Invoice has no Product Items."
                );

                return;
            }


            if (!form.order_date) {

                setError(
                    "Select an Order Date."
                );

                return;
            }


            setSaving(
                true
            );

            setError("");
            setSuccess("");
            setInvoiceLookupError("");


            try {

                const result =
                    await WorkOrderService
                        .createFromInvoice({
                            invoice_number:
                                cleanInvoiceNumber,

                            order_date:
                                form.order_date,

                            delivery_date:
                                form.delivery_date
                                ||
                                null,

                            priority:
                                form.priority,

                            description:
                                form.description
                                ||
                                null,

                            remarks:
                                form.remarks
                                ||
                                null,
                        });


                if (
                    !result?.success
                ) {

                    setInvoiceLookupError(
                        result?.message
                        ||
                        "Work Order could not be created."
                    );

                    return;
                }


                setDialogOpen(
                    false
                );

                setLoadedInvoice(
                    null
                );

                setInvoiceNumber(
                    ""
                );

                setForm(
                    createInitialForm()
                );


                setSuccess(
                    `${result.job_number || "Work Order"} created from Invoice ${cleanInvoiceNumber}.`
                );


                await load();

            } catch (
                saveError:
                    any
            ) {

                console.error(
                    saveError
                );

                setInvoiceLookupError(
                    saveError?.message
                    ||
                    "Work Order could not be created."
                );

            } finally {

                setSaving(
                    false
                );
            }
        };



    const openEdit =
        (
            row:
                WorkOrderRow
        ) => {

            setError("");
            setSuccess("");


            setEditingWorkOrder(
                row
            );


            setEditForm({

                customer_id:
                    row.customer_id,

                priority:
                    row.priority ||
                    "Medium",

                order_date:
                    row.order_date ||
                    "",

                delivery_date:
                    storageDateToDisplay(
                        row.delivery_date
                    ),

                description:
                    row.description ||
                    "",

                remarks:
                    row.remarks ||
                    "",
            });
        };


    const changeEdit =
        (
            key:
                keyof typeof editForm,
            value:
                any
        ) => {

            setEditForm(
                (
                    current
                ) => ({

                    ...current,

                    [key]:
                        value,
                })
            );
        };


    const saveEdit =
        async () => {

            if (
                !editingWorkOrder
            ) {
                return;
            }


            if (
                !editForm.customer_id
            ) {

                setError(
                    "Select a Customer Name."
                );

                return;
            }


            if (
                editForm.delivery_date
                &&
                !isValidDisplayDate(
                    editForm.delivery_date
                )
            ) {

                setError(
                    "Delivery Date must be DD-MM-YYYY."
                );

                return;
            }


            setSaving(true);
            setError("");
            setSuccess("");


            try {

                const result =
                    await WorkOrderService
                        .update(
                            editingWorkOrder.id,
                            {
                                ...editForm,

                                delivery_date:
                                    displayDateToStorage(
                                        editForm.delivery_date
                                    ),
                            }
                        );


                if (
                    !result?.success
                ) {

                    setError(
                        result?.message ||
                        "Work Order could not be updated."
                    );

                    return;
                }


                setEditingWorkOrder(
                    null
                );


                setSuccess(
                    `${editingWorkOrder.job_number} updated successfully.`
                );


                await load();


            } catch (err: any) {

                console.error(
                    "WORK ORDER UPDATE ERROR",
                    err
                );

                setError(
                    err?.message ||
                    "Work Order could not be updated."
                );

            } finally {

                setSaving(
                    false
                );
            }
        };


    const confirmDelete =
        async () => {

            if (
                !deleteTarget
            ) {
                return;
            }


            setSaving(true);
            setError("");
            setSuccess("");


            try {

                const result =
                    await WorkOrderService
                        .delete(
                            deleteTarget.id
                        );


                if (
                    !result?.success
                ) {

                    setError(
                        result?.message ||
                        "Work Order could not be deleted."
                    );

                    return;
                }


                const number =
                    deleteTarget.job_number;


                setDeleteTarget(
                    null
                );


                setSuccess(
                    `${number} deleted successfully.`
                );


                await load();


            } catch (err: any) {

                console.error(
                    "WORK ORDER DELETE ERROR",
                    err
                );

                setError(
                    err?.message ||
                    "Work Order could not be deleted."
                );

            } finally {

                setSaving(
                    false
                );
            }
        };

    const loadProductionItems =
        async (
            row:
                WorkOrderRow,
            syncFirst:
                boolean
        ) => {

            setProductionLoading(
                true
            );

            setProductionError(
                ""
            );


            try {

                const api: any =
                    window.api.workorders;


                if (
                    syncFirst
                ) {

                    const syncResult =
                        await api
                            .syncInvoiceItems(
                                row.id
                            );


                    if (
                        syncResult
                        &&
                        syncResult.success ===
                            false
                    ) {

                        throw new Error(
                            syncResult.message
                            ||
                            "Invoice Products could not be synced."
                        );
                    }
                }


                const result =
                    await api
                        .listProductionItems(
                            row.id
                        );


                setProductionItems(
                    Array.isArray(
                        result
                    )
                        ? result
                        : []
                );

            } catch (
                productionLoadError:
                    any
            ) {

                console.error(
                    "WORK ORDER PRODUCTION LOAD ERROR",
                    productionLoadError
                );


                setProductionItems(
                    []
                );


                setProductionError(
                    productionLoadError?.message
                    ||
                    "Production Products could not be loaded."
                );

            } finally {

                setProductionLoading(
                    false
                );
            }
        };


    const openProduction =
        async (
            row:
                WorkOrderRow
        ) => {

            setError(
                ""
            );

            setSuccess(
                ""
            );

            setProductionError(
                ""
            );

            setProductionItems(
                []
            );

            setProductionWorkOrder(
                row
            );


            await loadProductionItems(
                row,
                true
            );
        };


    const refreshProduction =
        async () => {

            if (
                !productionWorkOrder
            ) {
                return;
            }


            await loadProductionItems(
                productionWorkOrder,
                true
            );
        };


    const changeProductionStatus =
        async (
            item:
                WorkOrderProductionItem,
            nextStatus:
                WorkOrderProductionStatus
        ) => {

            if (
                item.production_status ===
                nextStatus
            ) {
                return;
            }


            setProductionUpdatingId(
                item.id
            );

            setProductionError(
                ""
            );


            try {

                const productionApi: any =
                    window.api.workorders;


                const result =
                    await productionApi
                        .updateProductionItemStatus({
                            itemId:
                                item.id,

                            status:
                                nextStatus,
                        });


                if (
                    !result?.success
                ) {

                    throw new Error(
                        result?.message
                        ||
                        "Production Status could not be updated."
                    );
                }


                setSuccess(
                    `${item.product_name} changed to ${nextStatus}.`
                );


                if (
                    productionWorkOrder
                ) {

                    await loadProductionItems(
                        productionWorkOrder,
                        false
                    );
                }


                await load();

            } catch (
                productionStatusError:
                    any
            ) {

                console.error(
                    "WORK ORDER PRODUCT STATUS ERROR",
                    productionStatusError
                );


                setProductionError(
                    productionStatusError?.message
                    ||
                    "Production Status could not be updated."
                );

            } finally {

                setProductionUpdatingId(
                    null
                );
            }
        };




const statCards = [

        {
            label:
                "Total Work Orders",

            value:
                summary.total_orders,

            icon:
                <AssignmentOutlined />,

            className:
                "total",
        },

        {
            label:
                "Pending",

            value:
                summary.pending,

            icon:
                <PendingActionsOutlined />,

            className:
                "pending",
        },

        {
            label:
                "Running",

            value:
                summary.running,

            icon:
                <AutorenewRounded />,

            className:
                "running",
        },

        {
            label:
                "Completed",

            value:
                summary.completed,

            icon:
                <CheckCircleOutlineRounded />,

            className:
                "completed",
        },

        {
            label:
                "Delivered",

            value:
                summary.delivered,

            icon:
                <LocalShippingOutlined />,

            className:
                "delivered",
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

            <Box className="spectra-wo-page">


                <Box className="spectra-wo-heading">

                    <Box>

                        <Typography className="spectra-wo-eyebrow">
                            PRODUCTION MANAGEMENT
                        </Typography>

                        <Typography className="spectra-wo-title">
                            Work Orders
                        </Typography>

                        <Typography className="spectra-wo-subtitle">
                            Manage production orders,
                            customers, priority and delivery.
                        </Typography>

                    </Box>


                    <Button
                        startIcon={
                            <AddRounded />
                        }
                        className="spectra-wo-add"
                        onClick={() =>
                            void openCreate()
                        }
                    >
                        Add Work Order
                    </Button>

                </Box>


                {error && (

                    <Alert
                        severity="error"
                        className="spectra-wo-alert"
                    >
                        {error}
                    </Alert>

                )}


                {success && (

                    <Alert
                        severity="success"
                        className="spectra-wo-alert"
                    >
                        {success}
                    </Alert>

                )}


                <Box className="spectra-payment-kpis spectra-wo-payment-kpis">

                    {
                        statCards.map(
                            (
                                card
                            ) => (

                                <Paper
                                    elevation={0}
                                    key={
                                        card.label
                                    }
                                    className="spectra-payment-kpi spectra-wo-payment-kpi"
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
                        )
                    }

                </Box>

                {/* SPECTRA WORK ORDER EXACT PAYMENT KPI V13 */}

                <Paper
                    elevation={0}
                    className="spectra-wo-panel"
                >

                    <Box className="spectra-wo-toolbar">

                        <TextField
                            size="small"
                            placeholder="Search Work Order, customer, invoice..."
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
                            className="spectra-wo-search"
                            InputProps={{
                                    startAdornment: (
                                        <InputAdornment position="start">
                                            <SearchRounded />
                                        </InputAdornment>
                                    ),
                            }}
                        />


                        <TextField
                            select
                            size="small"
                            value={
                                status
                            }
                            onChange={(
                                event
                            ) =>
                                setStatus(
                                    event.target.value
                                )
                            }
                            SelectProps={{
                                displayEmpty:
                                    true,

                                renderValue: (
                                    selected
                                ) =>
                                    String(
                                        selected
                                        ||
                                        "Status"
                                    ),

                                MenuProps: {
                                    PaperProps: {
                                        className:
                                            "spectra-wo-filter-menu",
                                    },
                                },
                            }}
                            className="spectra-wo-filter"
                        >

                            <MenuItem value="">
                                Status
                            </MenuItem>

                            <MenuItem value="Draft">
                                Draft
                            </MenuItem>

                            <MenuItem value="Pending">
                                Pending
                            </MenuItem>

                            <MenuItem value="Approved">
                                Approved
                            </MenuItem>

                            <MenuItem value="Running">
                                Running
                            </MenuItem>

                            <MenuItem value="Completed">
                                Completed
                            </MenuItem>

                            <MenuItem value="Delivered">
                                Delivered
                            </MenuItem>

                            <MenuItem value="Cancelled">
                                Cancelled
                            </MenuItem>

                        </TextField>


                        <TextField
                            select
                            size="small"
                            value={
                                priority
                            }
                            onChange={(
                                event
                            ) =>
                                setPriority(
                                    event.target.value
                                )
                            }
                            SelectProps={{
                                displayEmpty:
                                    true,

                                renderValue: (
                                    selected
                                ) =>
                                    String(
                                        selected
                                        ||
                                        "Priority"
                                    ),

                                MenuProps: {
                                    PaperProps: {
                                        className:
                                            "spectra-wo-filter-menu",
                                    },
                                },
                            }}
                            className="spectra-wo-filter"
                        >

                            <MenuItem value="">
                                Priority
                            </MenuItem>

                            <MenuItem value="Low">
                                Low
                            </MenuItem>

                            <MenuItem value="Medium">
                                Medium
                            </MenuItem>

                            <MenuItem value="High">
                                High
                            </MenuItem>

                            <MenuItem value="Urgent">
                                Urgent
                            </MenuItem>

                        </TextField>


                        <Typography className="spectra-wo-count">
                            {
                                loading
                                    ? "Loading..."
                                    : `${rows.length} work order(s)`
                            }
                        </Typography>

                    </Box>


                    <TableContainer className="spectra-wo-table-container">

                        <Table className="spectra-wo-table">

                            <TableHead>

                                <TableRow>

                                    <TableCell>
                                        Work Order
                                    </TableCell>

                                    <TableCell>
                                        Customer
                                    </TableCell>

                                    <TableCell>
                                        Invoice Number
                                    </TableCell>

                                    <TableCell>
                                        Order Date
                                    </TableCell>

                                    <TableCell>
                                        Delivery
                                    </TableCell>

                                    

                                    <TableCell>
                                        Status
                                    </TableCell>

                                    <TableCell>
                                        Created By
                                    </TableCell>


                                    <TableCell>
                                        Updated By
                                    </TableCell>


                                    <TableCell align="right">
                                        Action
                                    </TableCell>

                                </TableRow>

                            </TableHead>


                            <TableBody>

                                {
                                    rows.length ===
                                    0
                                        ? (

                                            <TableRow>

                                                <TableCell
                                                    colSpan={9}
                                                    align="center"
                                                >

                                                    <Box className="spectra-wo-empty">

                                                        <EngineeringOutlined />

                                                        <Typography>
                                                            No Work Orders found.
                                                        </Typography>

                                                    </Box>

                                                </TableCell>

                                            </TableRow>

                                        )
                                        : rows.map(
                                            (
                                                row
                                            ) => (

                                                <TableRow
                                                    key={
                                                        row.id
                                                    }
                                                    hover
                                                >

                                                    <TableCell>

                                                        <Typography className="spectra-wo-number">
                                                            {
                                                                row.job_number
                                                            }
                                                        </Typography>

                                                        <Typography className="spectra-wo-id">
                                                            ID #{row.id}
                                                        </Typography>

                                                    </TableCell>


                                                    <TableCell>

                                                        <Typography className="spectra-wo-customer">
                                                            {
                                                                row.customer_name ||
                                                                "-"
                                                            }
                                                        </Typography>

                                                        <Typography className="spectra-wo-secondary">
                                                            {
                                                                row.customer_code ||
                                                                row.customer_mobile ||
                                                                "-"
                                                            }
                                                        </Typography>

                                                    </TableCell>


                                                    <TableCell>
                                                        {
                                                            row.invoice_number ||
                                                            "-"
                                                        }
                                                    </TableCell>


                                                    


                                                    


                                                    <TableCell>
                                                        {
                                                            row.order_date ||
                                                            "-"
                                                        }
                                                    </TableCell>


                                                    <TableCell>
                                                        {
                                                            row.delivery_date ||
                                                            "-"
                                                        }
                                                    </TableCell>


                                                    


                                                    <TableCell>

                                                        <Chip
                                                            size="small"
                                                            label={
                                                                row.status
                                                            }
                                                            className={
                                                                statusClass(
                                                                    row.status
                                                                )
                                                            }
                                                        />

                                                    </TableCell>


                                                    


                                                    <TableCell>
                                                        {
                                                            row.created_by_name ||
                                                            (
                                                                row.created_by
                                                                    ? `User #${row.created_by}`
                                                                    : "-"
                                                            )
                                                        }
                                                    </TableCell>


                                                    <TableCell>
                                                        {
                                                            row.updated_by_name ||
                                                            (
                                                                row.updated_by
                                                                    ? `User #${row.updated_by}`
                                                                    : "-"
                                                            )
                                                        }
                                                    </TableCell>


                                                    <TableCell align="right">

                                                        <Box className="spectra-wo-actions">

                                                            <Tooltip title="Production Control">

                                                                <IconButton
                                                                    size="small"
                                                                    className="spectra-wo-action-production"
                                                                    onClick={() =>
                                                                        void openProduction(
                                                                            row
                                                                        )
                                                                    }
                                                                >
                                                                    <EngineeringOutlined />
                                                                </IconButton>

                                                            </Tooltip>


                                                            <Tooltip title="Edit Work Order">

                                                                <IconButton
                                                                    size="small"
                                                                    className="spectra-wo-action-edit"
                                                                    onClick={() =>
                                                                        openEdit(
                                                                            row
                                                                        )
                                                                    }
                                                                >
                                                                    <EditOutlined />
                                                                </IconButton>

                                                            </Tooltip>


                                                            <Tooltip title="Delete Work Order">

                                                                <IconButton
                                                                    size="small"
                                                                    className="spectra-wo-action-delete"
                                                                    onClick={() =>
                                                                        setDeleteTarget(
                                                                            row
                                                                        )
                                                                    }
                                                                >
                                                                    <DeleteOutlineRounded />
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


                <Dialog
                    open={
                        Boolean(
                            productionWorkOrder
                        )
                    }
                    onClose={() => {

                        if (
                            !productionLoading
                            &&
                            productionUpdatingId ===
                                null
                        ) {

                            setProductionWorkOrder(
                                null
                            );

                            setProductionItems(
                                []
                            );

                            setProductionError(
                                ""
                            );
                        }
                    }}
                    fullWidth
                    maxWidth="lg"
                    PaperProps={{
                        className:
                            "spectra-wo-dialog spectra-wo-production-dialog",
                    }}
                >

                    <DialogTitle className="spectra-wo-dialog-title spectra-wo-production-title">

                        <Box>

                            <Typography>
                                Production Control
                            </Typography>

                            <span>
                                {
                                    productionWorkOrder
                                        ?.job_number
                                    ||
                                    ""
                                }

                                {
                                    productionWorkOrder
                                        ?.invoice_number
                                        ? ` | ${productionWorkOrder.invoice_number}`
                                        : ""
                                }
                            </span>

                        </Box>


                        <Chip
                            label={
                                `${productionItems.length} Product${productionItems.length === 1 ? "" : "s"}`
                            }
                            className="spectra-wo-number-chip"
                        />

                    </DialogTitle>


                    <DialogContent className="spectra-wo-production-content">

                        {
                            productionError
                            &&
                            (
                                <Alert
                                    severity="error"
                                    className="spectra-wo-production-alert"
                                >
                                    {
                                        productionError
                                    }
                                </Alert>
                            )
                        }


                        <Box className="spectra-wo-production-summary">

                            <Box>

                                <span>
                                    Customer
                                </span>

                                <strong>
                                    {
                                        productionWorkOrder
                                            ?.customer_name
                                        ||
                                        "-"
                                    }
                                </strong>

                            </Box>


                            <Box>

                                <span>
                                    Invoice
                                </span>

                                <strong>
                                    {
                                        productionWorkOrder
                                            ?.invoice_number
                                        ||
                                        "-"
                                    }
                                </strong>

                            </Box>


                            <Box>

                                <span>
                                    Priority
                                </span>

                                <strong>
                                    {
                                        productionWorkOrder
                                            ?.priority
                                        ||
                                        "-"
                                    }
                                </strong>

                            </Box>


                            <Box>

                                <span>
                                    Delivery
                                </span>

                                <strong>
                                    {
                                        productionWorkOrder
                                            ?.delivery_date
                                        ||
                                        "-"
                                    }
                                </strong>

                            </Box>

                        </Box>


                        {
                            productionLoading
                                ? (

                                    <Box className="spectra-wo-production-empty">

                                        <AutorenewRounded className="spectra-wo-production-spin" />

                                        <Typography>
                                            Loading production products...
                                        </Typography>

                                    </Box>

                                )
                                : productionItems.length ===
                                    0
                                    ? (

                                        <Box className="spectra-wo-production-empty">

                                            <EngineeringOutlined />

                                            <Typography>
                                                No production products found.
                                            </Typography>

                                            <span>
                                                Sync the linked Invoice to reload Product items.
                                            </span>

                                        </Box>

                                    )
                                    : (

                                        <Box className="spectra-wo-production-list">

                                            {
                                                productionItems.map(
                                                    (
                                                        item,
                                                        index
                                                    ) => (

                                                        <Paper
                                                            elevation={0}
                                                            key={
                                                                item.id
                                                            }
                                                            className="spectra-wo-production-item"
                                                        >

                                                            <Box className="spectra-wo-production-image">

                                                                {
                                                                    item.design_image_path
                                                                        ? (

                                                                            <img
                                                                                src={
                                                                                    designImageSrc(
                                                                                        item.design_image_path
                                                                                    )
                                                                                }
                                                                                alt={
                                                                                    item.product_name
                                                                                }
                                                                                onError={(
                                                                                    event
                                                                                ) => {

                                                                                    event.currentTarget.style.display =
                                                                                        "none";
                                                                                }}
                                                                            />

                                                                        )
                                                                        : (

                                                                            <span>
                                                                                IMG
                                                                            </span>

                                                                        )
                                                                }

                                                            </Box>


                                                            <Box className="spectra-wo-production-info">

                                                                <Box className="spectra-wo-production-name-row">

                                                                    <Box>

                                                                        <Typography className="spectra-wo-production-name">
                                                                            {
                                                                                item.product_name
                                                                            }
                                                                        </Typography>

                                                                        <Typography className="spectra-wo-production-index">
                                                                            Product #{index + 1}

                                                                            {
                                                                                item.invoice_item_id
                                                                                    ? ` | Invoice Item #${item.invoice_item_id}`
                                                                                    : ""
                                                                            }
                                                                        </Typography>

                                                                    </Box>


                                                                    <Chip
                                                                        size="small"
                                                                        label={
                                                                            item.production_status
                                                                        }
                                                                        className={
                                                                            `spectra-wo-production-chip ${String(
                                                                                item.production_status
                                                                            ).toLowerCase()}`
                                                                        }
                                                                    />

                                                                </Box>


                                                                {
                                                                    item.description
                                                                    &&
                                                                    item.description !==
                                                                        item.product_name
                                                                    &&
                                                                    (

                                                                        <Typography className="spectra-wo-production-description">
                                                                            {
                                                                                item.description
                                                                            }
                                                                        </Typography>

                                                                    )
                                                                }


                                                                <Box className="spectra-wo-production-meta-grid">

                                                                    <Box>
                                                                        <span>
                                                                            Material
                                                                        </span>
                                                                        <strong>
                                                                            {
                                                                                item.material_type
                                                                                ||
                                                                                "-"
                                                                            }
                                                                        </strong>
                                                                    </Box>


                                                                    <Box>
                                                                        <span>
                                                                            Service
                                                                        </span>
                                                                        <strong>
                                                                            {
                                                                                item.service_type
                                                                                ||
                                                                                "-"
                                                                            }
                                                                        </strong>
                                                                    </Box>


                                                                    <Box>
                                                                        <span>
                                                                            Quantity
                                                                        </span>
                                                                        <strong>
                                                                            {
                                                                                Number(
                                                                                    item.quantity
                                                                                    ||
                                                                                    0
                                                                                )
                                                                            }

                                                                            {
                                                                                item.unit
                                                                                    ? ` ${item.unit}`
                                                                                    : ""
                                                                            }
                                                                        </strong>
                                                                    </Box>


                                                                    <Box>
                                                                        <span>
                                                                            Updated
                                                                        </span>
                                                                        <strong>
                                                                            {
                                                                                item.updated_at
                                                                                ||
                                                                                "-"
                                                                            }
                                                                        </strong>
                                                                    </Box>

                                                                </Box>


                                                                {
                                                                    item.remarks
                                                                    &&
                                                                    (

                                                                        <Typography className="spectra-wo-production-remarks">
                                                                            {
                                                                                item.remarks
                                                                            }
                                                                        </Typography>

                                                                    )
                                                                }

                                                            </Box>


                                                            <Box className="spectra-wo-production-control">

                                                                <Typography>
                                                                    Production Status
                                                                </Typography>

                                                                <TextField
                                                                    select
                                                                    size="small"
                                                                    value={
                                                                        item.production_status
                                                                    }
                                                                    disabled={
                                                                        productionUpdatingId ===
                                                                            item.id
                                                                    }
                                                                    onChange={(
                                                                        event
                                                                    ) =>
                                                                        void changeProductionStatus(
                                                                            item,
                                                                            event.target.value as
                                                                                WorkOrderProductionStatus
                                                                        )
                                                                    }
                                                                    className="spectra-wo-production-select"
                                                                >

                                                                    {
                                                                        [
                                                                            "Pending",
                                                                            "Running",
                                                                            "Ready",
                                                                            "Delivered",
                                                                        ].map(
                                                                            (
                                                                                statusItem
                                                                            ) => (

                                                                                <MenuItem
                                                                                    key={
                                                                                        statusItem
                                                                                    }
                                                                                    value={
                                                                                        statusItem
                                                                                    }
                                                                                >
                                                                                    {
                                                                                        statusItem
                                                                                    }
                                                                                </MenuItem>

                                                                            )
                                                                        )
                                                                    }

                                                                </TextField>


                                                                {
                                                                    productionUpdatingId ===
                                                                        item.id
                                                                    &&
                                                                    (
                                                                        <span className="spectra-wo-production-saving">
                                                                            Updating...
                                                                        </span>
                                                                    )
                                                                }

                                                            </Box>

                                                        </Paper>

                                                    )
                                                )
                                            }

                                        </Box>

                                    )
                        }

                    </DialogContent>


                    <DialogActions className="spectra-wo-dialog-actions spectra-wo-production-actions">

                        <Button
                            startIcon={
                                <AutorenewRounded />
                            }
                            onClick={() =>
                                void refreshProduction()
                            }
                            disabled={
                                productionLoading
                                ||
                                productionUpdatingId !==
                                    null
                            }
                            className="spectra-wo-production-sync"
                        >
                            Sync Invoice Products
                        </Button>


                        <Button
                            onClick={() => {

                                setProductionWorkOrder(
                                    null
                                );

                                setProductionItems(
                                    []
                                );

                                setProductionError(
                                    ""
                                );
                            }}
                            disabled={
                                productionLoading
                                ||
                                productionUpdatingId !==
                                    null
                            }
                            className="spectra-wo-cancel"
                        >
                            Close
                        </Button>

                    </DialogActions>

                </Dialog>


<Dialog
                    open={
                        Boolean(
                            editingWorkOrder
                        )
                    }
                    onClose={() => {

                        if (!saving) {
                            setEditingWorkOrder(
                                null
                            );
                        }
                    }}
                    fullWidth
                    maxWidth="sm"
                    PaperProps={{
                        className:
                            "spectra-wo-dialog",
                    }}
                >

                


                    <DialogTitle className="spectra-wo-dialog-title">

                        <Box>

                            <Typography>
                                Edit Work Order
                            </Typography>

                            <span>
                                {
                                    editingWorkOrder?.job_number ||
                                    ""
                                }
                            </span>

                        </Box>

                        <Chip
                            label={
                                editingWorkOrder?.invoice_number ||
                                "No Invoice Number"
                            }
                            className="spectra-wo-number-chip"
                        />

                    </DialogTitle>


                    <DialogContent className="spectra-wo-dialog-content">

                        <Box className="spectra-wo-form-grid">


                            <TextField
                                label="Customer Name"
                                value={
                                    editingWorkOrder
                                        ?.customer_name
                                    ||
                                    ""
                                }
                                InputProps={{
                                    readOnly:
                                        true,
                                }}
                                helperText="Automatic from linked Invoice"
                                className="spectra-wo-field full"
                            />


                            <TextField
                                label="Invoice Number"
                                value={
                                    editingWorkOrder?.invoice_number ||
                                    ""
                                }
                                InputProps={{
                                    readOnly:
                                        true,
                                }}
                                className="spectra-wo-field full"
                            />


                            <TextField
                                select
                                label="Priority"
                                value={
                                    editForm.priority
                                }
                                onChange={(
                                    event
                                ) =>
                                    changeEdit(
                                        "priority",
                                        event.target.value as
                                            WorkOrderPriority
                                    )
                                }
                                className="spectra-wo-field"
                            >

                                {
                                    [
                                        "Low",
                                        "Medium",
                                        "High",
                                        "Urgent",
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


                            <TextField
                                type="date"
                                label="Order Date"
                                value={
                                    editForm.order_date
                                }
                                onChange={(
                                    event
                                ) =>
                                    changeEdit(
                                        "order_date",
                                        event.target.value
                                    )
                                }
                                InputLabelProps={{
                                    shrink:
                                        true,
                                }}
                                className="spectra-wo-field"
                            />


                            <TextField
                                label="Delivery Date"
                                value={
                                    editForm.delivery_date
                                }
                                onChange={(
                                    event
                                ) =>
                                    changeEdit(
                                        "delivery_date",
                                        formatDateInput(
                                            event.target.value
                                        )
                                    )
                                }
                                placeholder="DD-MM-YYYY"
                                inputProps={{
                                    inputMode:
                                        "numeric",

                                    maxLength:
                                        10,
                                }}
                                InputLabelProps={{
                                    shrink:
                                        true,
                                }}
                                className="spectra-wo-field full"
                            />


                            <TextField
                                label="Description"
                                value={
                                    editForm.description
                                }
                                onChange={(
                                    event
                                ) =>
                                    changeEdit(
                                        "description",
                                        event.target.value
                                    )
                                }
                                multiline
                                minRows={3}
                                className="spectra-wo-field full"
                            />


                            <TextField
                                label="Remarks"
                                value={
                                    editForm.remarks
                                }
                                onChange={(
                                    event
                                ) =>
                                    changeEdit(
                                        "remarks",
                                        event.target.value
                                    )
                                }
                                multiline
                                minRows={3}
                                className="spectra-wo-field full"
                            />

                        </Box>

                    </DialogContent>


                    <DialogActions className="spectra-wo-dialog-actions">

                        <Button
                            className="spectra-wo-cancel"
                            onClick={() =>
                                setEditingWorkOrder(
                                    null
                                )
                            }
                            disabled={
                                saving
                            }
                        >
                            Cancel
                        </Button>

                        <Button
                            variant="contained"
                            className="spectra-wo-save"
                            onClick={() =>
                                void saveEdit()
                            }
                            disabled={
                                saving
                            }
                        >
                            {
                                saving
                                    ? "Saving..."
                                    : "Save Changes"
                            }
                        </Button>

                    </DialogActions>

                </Dialog>


                <Dialog
                    open={
                        Boolean(
                            deleteTarget
                        )
                    }
                    onClose={() => {

                        if (!saving) {
                            setDeleteTarget(
                                null
                            );
                        }
                    }}
                    fullWidth
                    maxWidth="xs"
                    PaperProps={{
                        className:
                            "spectra-wo-dialog spectra-wo-delete-dialog",
                    }}
                >

                    <DialogTitle>
                        Permanent Delete
                    </DialogTitle>


                    <DialogContent>

                        <Typography className="spectra-wo-delete-text">

                            Delete{" "}

                            <strong>
                                {
                                    deleteTarget?.job_number
                                }
                            </strong>

                            ?

                        </Typography>


                        <Typography className="spectra-wo-delete-note">

                            If an Invoice is already linked,
                            permanent deletion will be blocked.

                        </Typography>

                    </DialogContent>


                    <DialogActions className="spectra-wo-dialog-actions">

                        <Button
                            className="spectra-wo-cancel"
                            onClick={() =>
                                setDeleteTarget(
                                    null
                                )
                            }
                            disabled={
                                saving
                            }
                        >
                            Cancel
                        </Button>

                        <Button
                            variant="contained"
                            className="spectra-wo-delete-confirm"
                            onClick={() =>
                                void confirmDelete()
                            }
                            disabled={
                                saving
                            }
                        >
                            {
                                saving
                                    ? "Deleting..."
                                    : "Delete"
                            }
                        </Button>

                    </DialogActions>

                </Dialog>


                <Dialog
                    open={
                        dialogOpen
                    }
                    onClose={() => {

                        if (!saving) {
                            setDialogOpen(
                                false
                            );
                        }
                    }}
                    fullWidth
                    maxWidth="md"
                    PaperProps={{
                        className:
                            "spectra-wo-dialog",
                    }}
                >

                    <DialogTitle className="spectra-wo-dialog-title">

                        <Box>

                            <Typography>
                                New Work Order
                            </Typography>

                            <span>
                                Work Order number is generated automatically.
                            </span>

                        </Box>

                        <Chip
                            label={
                                nextNumber
                            }
                            className="spectra-wo-number-chip"
                        />

                    </DialogTitle>


                    <DialogContent className="spectra-wo-dialog-content">

                        <Box className="spectra-wo-form-grid">


                            <Box className="spectra-wo-invoice-load full">

                                {/* SPECTRA ADD INVOICE CREATE FIELD FIX V1 */}
                            <Box
                                sx={{
                                    display:
                                        "grid",
                                    gridTemplateColumns:
                                        "minmax(0, 1fr) 160px",
                                    gap:
                                        "12px",
                                    alignItems:
                                        "start",
                                }}
                                className="spectra-wo-invoice-picker-create"
                            >

<TextField
                                    label="Invoice Number"
                                    value={
                                        invoiceNumber
                                    }
                                    onChange={(
                                        event
                                    ) => {

                                        setInvoiceNumber(
                                            event.target.value
                                        );

                                        setLoadedInvoice(
                                            null
                                        );

                                        change(
                                            "customer_id",
                                            null
                                        );

                                        setInvoiceLookupError(
                                            ""
                                        );
                                    }}
                                    onBlur={() => {

                                        if (
                                            invoiceNumber.trim()
                                            &&
                                            !invoiceLookupLoading
                                        ) {

                                            void loadInvoice();
                                        }
                                    }}
                                    onKeyDown={(
                                        event
                                    ) => {

                                        if (
                                            event.key ===
                                            "Enter"
                                        ) {

                                            event.preventDefault();

                                            void loadInvoice();
                                        }
                                    }}
                                    required
                                    helperText={
                                        invoiceLookupLoading
                                            ? "Loading Invoice and Customer..."
                                            : "Customer will load automatically from this Invoice"
                                    }
                                    className="spectra-wo-field spectra-wo-invoice-input"
                                />

                                <Button
                                    variant="contained"
                                    startIcon={
                                        <AddRounded />
                                    }
                                    onMouseDown={(
                                        event
                                    ) =>
                                        event.preventDefault()
                                    }
                                    onClick={() =>
                                        void openInvoicePicker()
                                    }
                                    disabled={
                                        invoicePickerLoading
                                        ||
                                        invoiceLookupLoading
                                        ||
                                        saving
                                    }
                                    className="spectra-wo-save"
                                    sx={{
                                        minWidth:
                                            "160px",
                                        height:
                                            "56px",
                                        whiteSpace:
                                            "nowrap",
                                    }}
                                >
                                    Add Invoice
                                </Button>

                            </Box>

                            </Box>


                            <TextField
                                label="Customer Name"
                                value={
                                    loadedInvoice
                                        ?.customer_name
                                    ||
                                    ""
                                }
                                InputProps={{
                                    readOnly:
                                        true,
                                }}
                                helperText={
                                    invoiceLookupLoading
                                        ? "Loading Customer..."
                                        : loadedInvoice
                                            ? "Automatic from Invoice"
                                            : "Customer Name will appear automatically"
                                }
                                className="spectra-wo-field full"
                            />


                            {
                                invoiceLookupError
                                &&
                                (
                                    <Alert
                                        severity="error"
                                        className="spectra-wo-invoice-error full"
                                    >
                                        {
                                            invoiceLookupError
                                        }
                                    </Alert>
                                )
                            }


                            {
                                loadedInvoice
                                &&
                                (
                                    <Box className="spectra-wo-invoice-preview full">

                                        <Box className="spectra-wo-invoice-preview-head">

                                            <Box>

                                                <Typography className="spectra-wo-invoice-preview-title">
                                                    Invoice Details
                                                </Typography>

                                                <Typography className="spectra-wo-invoice-preview-meta">
                                                    {
                                                        loadedInvoice.invoice_number
                                                    }
                                                    {
                                                        loadedInvoice.invoice_date
                                                            ? `  •  ${loadedInvoice.invoice_date}`
                                                            : ""
                                                    }
                                                    {
                                                        loadedInvoice.status
                                                            ? `  •  ${loadedInvoice.status}`
                                                            : ""
                                                    }
                                                </Typography>

                                            </Box>


                                            <Chip
                                                size="small"
                                                label={
                                                    `${loadedInvoice.items.length} Product${loadedInvoice.items.length === 1 ? "" : "s"}`
                                                }
                                                className="spectra-wo-product-count"
                                            />

                                        </Box>


                                        <Box className="spectra-wo-invoice-customer">

                                            <strong>
                                                {
                                                    loadedInvoice.customer_name
                                                }
                                            </strong>

                                            {
                                                loadedInvoice.customer_mobile
                                                &&
                                                (
                                                    <span>
                                                        {
                                                            loadedInvoice.customer_mobile
                                                        }
                                                    </span>
                                                )
                                            }

                                        </Box>


                                        <Box className="spectra-wo-product-preview-list">

                                            {
                                                loadedInvoice.items.map(
                                                    (
                                                        item,
                                                        index
                                                    ) => (

                                                        <Box
                                                            key={
                                                                `${item.id}-${index}`
                                                            }
                                                            className="spectra-wo-product-preview"
                                                        >

                                                            <Box className="spectra-wo-design-img">

                                                                <span>
                                                                    IMG
                                                                </span>

                                                                {
                                                                    item.design_image_path
                                                                    &&
                                                                    (
                                                                        <img
                                                                            src={
                                                                                designImageSrc(
                                                                                    item.design_image_path
                                                                                )
                                                                            }
                                                                            alt={
                                                                                item.product_name
                                                                            }
                                                                            onError={(
                                                                                event
                                                                            ) => {

                                                                                event.currentTarget.style.display =
                                                                                    "none";
                                                                            }}
                                                                        />
                                                                    )
                                                                }

                                                            </Box>


                                                            <Box className="spectra-wo-product-preview-info">

                                                                <Typography className="spectra-wo-product-name">
                                                                    {
                                                                        item.product_name
                                                                    }
                                                                </Typography>


                                                                <Typography className="spectra-wo-product-meta">

                                                                    {
                                                                        item.material_type
                                                                        ||
                                                                        "Material -"
                                                                    }

                                                                    {"  •  "}

                                                                    Qty {
                                                                        item.quantity
                                                                    }

                                                                    {
                                                                        item.unit
                                                                            ? ` ${item.unit}`
                                                                            : ""
                                                                    }

                                                                </Typography>


                                                                {
                                                                    item.service_type
                                                                    &&
                                                                    (
                                                                        <Typography className="spectra-wo-product-service">
                                                                            {
                                                                                item.service_type
                                                                            }
                                                                        </Typography>
                                                                    )
                                                                }

                                                            </Box>


                                                            <Box className="spectra-wo-product-amount">

                                                                <span>
                                                                    Amount
                                                                </span>

                                                                <strong>
                                                                    {
                                                                        item.amount.toLocaleString()
                                                                    }
                                                                </strong>

                                                            </Box>

                                                        </Box>
                                                    )
                                                )
                                            }

                                        </Box>

                                    </Box>
                                )
                            }


                            <TextField
                                select
                                label="Priority"
                                value={
                                    form.priority
                                }
                                onChange={(
                                    event
                                ) =>
                                    change(
                                        "priority",
                                        event.target.value as
                                            WorkOrderPriority
                                    )
                                }
                                className="spectra-wo-field"
                            >

                                {
                                    [
                                        "Low",
                                        "Medium",
                                        "High",
                                        "Urgent",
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


                            <TextField
                                type="date"
                                label="Order Date"
                                value={
                                    form.order_date
                                }
                                onChange={(
                                    event
                                ) =>
                                    change(
                                        "order_date",
                                        event.target.value
                                    )
                                }
                                InputLabelProps={{
                                    shrink:
                                        true,
                                }}
                                className="spectra-wo-field"
                            />


                            


                            <TextField
                                label="Description"
                                value={
                                    form.description
                                }
                                onChange={(
                                    event
                                ) =>
                                    change(
                                        "description",
                                        event.target.value
                                    )
                                }
                                multiline
                                minRows={2}
                                className="spectra-wo-field full"
                            />


                            <TextField
                                label="Remarks"
                                value={
                                    form.remarks
                                }
                                onChange={(
                                    event
                                ) =>
                                    change(
                                        "remarks",
                                        event.target.value
                                    )
                                }
                                multiline
                                minRows={2}
                                className="spectra-wo-field full"
                            />

                        </Box>

                    </DialogContent>


                    <DialogActions className="spectra-wo-dialog-actions">

                        <Button
                            onClick={() =>
                                setDialogOpen(
                                    false
                                )
                            }
                            disabled={
                                saving
                            }
                            className="spectra-wo-cancel"
                        >
                            Cancel
                        </Button>

                        <Button
                            variant="contained"
                            startIcon={
                                <AddRounded />
                            }
                            onClick={() =>
                                void save()
                            }
                            disabled={
                                saving
                            }
                            className="spectra-wo-save"
                        >
                            {
                                saving
                                    ? "Saving..."
                                    : "Create Work Order"
                            }
                        </Button>

                    </DialogActions>

                </Dialog>

            </Box>

        

            {/* INVOICE PICKER DIALOG V3 */}
            <Dialog
                open={
                    invoicePickerOpen
                }
                onClose={() =>
                    setInvoicePickerOpen(
                        false
                    )
                }
                fullWidth
                maxWidth="md"
                PaperProps={{
                    className:
                        "spectra-wo-dialog",
                }}
            >

                <DialogTitle className="spectra-wo-dialog-title">

                    <Box>

                        <Typography>
                            Select Invoice
                        </Typography>

                        <span>
                            Select an Invoice to load its Customer and Products.
                        </span>

                    </Box>

                    <Chip
                        label={
                            `${invoicePickerRows.length} Invoice${invoicePickerRows.length === 1 ? "" : "s"}`
                        }
                        className="spectra-wo-number-chip"
                    />

                </DialogTitle>


                <DialogContent className="spectra-wo-dialog-content">

                    <TextField
                        fullWidth
                        placeholder="Search Invoice Number, Customer or Status"
                        value={
                            invoicePickerSearch
                        }
                        onChange={(
                            event
                        ) =>
                            setInvoicePickerSearch(
                                event.target.value
                            )
                        }
                        InputProps={{
                            startAdornment: (
                                <InputAdornment position="start">
                                    <SearchRounded />
                                </InputAdornment>
                            ),
                        }}
                        className="spectra-wo-field"
                        sx={{
                            marginBottom:
                                "16px",
                        }}
                    />


                    {
                        invoicePickerError
                        &&
                        (
                            <Alert
                                severity="error"
                                sx={{
                                    marginBottom:
                                        "12px",
                                }}
                            >
                                {
                                    invoicePickerError
                                }
                            </Alert>
                        )
                    }


                    {
                        invoicePickerLoading
                            ? (
                                <Box
                                    sx={{
                                        minHeight:
                                            "180px",
                                        display:
                                            "flex",
                                        alignItems:
                                            "center",
                                        justifyContent:
                                            "center",
                                        gap:
                                            "10px",
                                    }}
                                >

                                    <AutorenewRounded className="spectra-wo-production-spin" />

                                    <Typography>
                                        Loading Invoices...
                                    </Typography>

                                </Box>
                            )
                            : (
                                <TableContainer
                                    component={
                                        Paper
                                    }
                                    elevation={
                                        0
                                    }
                                >

                                    <Table size="small">

                                        <TableHead>

                                            <TableRow>

                                                <TableCell>
                                                    Invoice
                                                </TableCell>

                                                <TableCell>
                                                    Customer
                                                </TableCell>

                                                <TableCell>
                                                    Date
                                                </TableCell>

                                                <TableCell>
                                                    Status
                                                </TableCell>

                                                <TableCell align="right">
                                                    Total
                                                </TableCell>

                                            </TableRow>

                                        </TableHead>


                                        <TableBody>

                                            {
                                                invoicePickerRows
                                                    .filter(
                                                        (
                                                            invoice:
                                                                any
                                                        ) => {

                                                            const keyword =
                                                                invoicePickerSearch
                                                                    .trim()
                                                                    .toLowerCase();

                                                            if (!keyword) {
                                                                return true;
                                                            }

                                                            return [
                                                                invoice?.invoice_number,
                                                                invoice?.customer_name,
                                                                invoice?.customer_mobile,
                                                                invoice?.status,
                                                            ]
                                                                .filter(
                                                                    Boolean
                                                                )
                                                                .some(
                                                                    (
                                                                        value
                                                                    ) =>
                                                                        String(
                                                                            value
                                                                        )
                                                                            .toLowerCase()
                                                                            .includes(
                                                                                keyword
                                                                            )
                                                                );
                                                        }
                                                    )
                                                    .map(
                                                        (
                                                            invoice:
                                                                any
                                                        ) => (

                                                            <TableRow
                                                                hover
                                                                key={
                                                                    invoice.id
                                                                }
                                                                onClick={() =>
                                                                    selectInvoiceFromPicker(
                                                                        invoice
                                                                    )
                                                                }
                                                                sx={{
                                                                    cursor:
                                                                        "pointer",
                                                                }}
                                                            >

                                                                <TableCell>

                                                                    <strong>
                                                                        {
                                                                            invoice.invoice_number
                                                                        }
                                                                    </strong>

                                                                </TableCell>


                                                                <TableCell>
                                                                    {
                                                                        invoice.customer_name
                                                                        ||
                                                                        "-"
                                                                    }
                                                                </TableCell>


                                                                <TableCell>
                                                                    {
                                                                        invoice.invoice_date
                                                                        ||
                                                                        "-"
                                                                    }
                                                                </TableCell>


                                                                <TableCell>
                                                                    {
                                                                        invoice.status
                                                                        ||
                                                                        "-"
                                                                    }
                                                                </TableCell>


                                                                <TableCell align="right">
                                                                    {
                                                                        Number(
                                                                            invoice.total_amount
                                                                            ??
                                                                            invoice.total
                                                                            ??
                                                                            0
                                                                        )
                                                                            .toLocaleString()
                                                                    }
                                                                </TableCell>

                                                            </TableRow>
                                                        )
                                                    )
                                            }

                                        </TableBody>

                                    </Table>

                                </TableContainer>
                            )
                    }

                </DialogContent>


                <DialogActions className="spectra-wo-dialog-actions">

                    <Button
                        onClick={() =>
                            setInvoicePickerOpen(
                                false
                            )
                        }
                        className="spectra-wo-cancel"
                    >
                        Cancel
                    </Button>

                </DialogActions>

            </Dialog>


</DashboardLayout>
    );
}



