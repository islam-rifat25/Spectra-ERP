import "../../styles/expenses-kpi.css";
import {
    useCallback,
    useEffect,
    useRef,
    useState,
} from "react";

import { toJpeg } from "html-to-image";

import {
    Alert,
    Box,
    Button,
    Checkbox,
    Chip,
    CircularProgress,
    Dialog,
    DialogActions,
    DialogContent,
    DialogTitle,
    FormControlLabel,
    IconButton,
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
    ReceiptLongOutlined,
    RefreshRounded,
    SearchRounded,
    WalletOutlined,
    VisibilityOutlined,
} from "@mui/icons-material";

import {
    useSearchParams,
} from "react-router-dom";

import DashboardLayout
    from "../../components/layout/DashboardLayout";

import DashboardHeader
    from "../dashboard/DashboardHeader";

import DashboardSidebar from "../dashboard/DashboardSidebar";

import SpectraLogo from "../../components/common/SpectraLogo";
import receiptLogoDark from "../../assets/Logo Design & Woodworks-Dark.png";
/* SPECTRA PAYMENT RECEIPT WHITE PAPER V1 */

import ExpenseService
    from "../../services/ExpenseService";

import {
    EmployeeService,
} from "../../services/EmployeeService";
import {
    useAuth,
} from "../../auth/AuthContext";


type ExpenseForm = {

    expense_category_id:
        string;

    expense_date:
        string;

    amount:
        string;

    payee_name:
        string;

    payee_company_name:
        string;

    payee_mobile:
        string;

    payee_address:
        string;

    payment_method:
        string;

    bank_account_id:
        string;

    mobile_banking_account_id:
        string;

    reference:
        string;

    cheque_bank_name:
        string;

    cheque_number:
        string;

    cheque_date:
        string;

    notes:
        string;

    is_recurring:
        boolean;
};


const today =
    () => {

        const now =
            new Date();

        const year =
            now.getFullYear();

        const month =
            String(
                now.getMonth()
                +
                1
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

        return (
            `${year}-${month}-${day}`
        );
    };


const emptyForm =
    (): ExpenseForm => ({

        expense_category_id:
            "",

        expense_date:
            today(),

        amount:
            "",

        payee_name:
            "",

        payee_company_name:
            "",

        payee_mobile:
            "",

        payee_address:
            "",

        payment_method:
            "Cash",

        bank_account_id:
            "",

        mobile_banking_account_id:
            "",

        reference:
            "",

        cheque_bank_name:
            "",

        cheque_number:
            "",

        cheque_date:
            "",

        notes:
            "",

        is_recurring:
            false,
    });


function money(
    value:
        unknown
):
    string {

    const amount =
        Number(
            value
            ||
            0
        );


    return (
        "\u09F3 "
        +
        amount.toLocaleString(
            "en-BD",
            {
                minimumFractionDigits:
                    2,

                maximumFractionDigits:
                    2,
            }
        )
    );
}


function readImage(
    file:
        File
):
    Promise<string> {

    return new Promise(
        (
            resolve,
            reject
        ) => {

            const reader =
                new FileReader();


            reader.onload =
                () => {

                    resolve(
                        String(
                            reader.result
                            ||
                            ""
                        )
                    );
                };


            reader.onerror =
                () => {

                    reject(
                        new Error(
                            "Receipt image could not be read."
                        )
                    );
                };


            reader.readAsDataURL(
                file
            );
        }
    );
}


export default function ExpensesPage() {

    /* EXPENSE_PAYMENT_RECEIPT_OPEN_FILE_V5 */

    const [
        openingPaymentReceiptFile,
        setOpeningPaymentReceiptFile,
    ] =
        useState(
            false
        );


    const [
        showExpenseRow,
        setShowExpenseRow,
    ] =
        useState<any | null>(
            null
        );


    const {
        user,
    } =
        useAuth();


    const [
        searchParams,
    ] =
        useSearchParams();


    const autoOpened =
        useRef(
            false
        );


    const [
        rows,
        setRows,
    ] =
        useState<any[]>(
            []
        );


    const [
        categories,
        setCategories,
    ] =
        useState<any[]>(
            []
        );


    const [
        bankAccounts,
        setBankAccounts,
    ] =
        useState<any[]>(
            []
        );


    const [
        mobileAccounts,
        setMobileAccounts,
    ] =
        useState<any[]>(
            []
        );


    const [
        summary,
        setSummary,
    ] =
        useState<any>({
            total_count:
                0,

            total_expenses:
                0,

            today_expenses:
                0,

            month_expenses:
                0,

            recurring_expenses:
                0,
        });


    const [
        loading,
        setLoading,
    ] =
        useState(
            true
        );


    const [
        saving,
        setSaving,
    ] =
        useState(
            false
        );


    const [
        search,
        setSearch,
    ] =
        useState(
            ""
        );


    const [
        error,
        setError,
    ] =
        useState(
            ""
        );


    const [
        success,
        setSuccess,
    ] =
        useState(
            ""
        );


    const [
        dialogOpen,
        setDialogOpen,
    ] =
        useState(
            false
        );


    const [
        editingId,
        setEditingId,
    ] =
        useState<number | null>(
            null
        );


    const [
        displayNumber,
        setDisplayNumber,
    ] =
        useState(
            ""
        );


    const [
        form,
        setForm,
    ] =
        useState<ExpenseForm>(
            emptyForm()
        );
    /* SALARY MOVED TO EMPLOYEE MODULE */

    const [
        salaryEmployees_DISABLED_DISABLED,
        setSalaryEmployees_DISABLED_DISABLED,
    ] =
        useState<any[]>(
            []
        );

    const [
        salaryEmployees_DISABLED_DISABLEDLoading,
        setSalaryEmployees_DISABLED_DISABLEDLoading,
    ] =
        useState(
            false
        );

    const selectedExpenseCategory =
        categories.find(
            (
                category:
                    any
            ) =>
                String(
                    category?.id
                    ??
                    ""
                ) ===
                String(
                    form.expense_category_id
                    ??
                    ""
                )
        );

    const isSalaryExpense = false &&
        String(
            selectedExpenseCategory?.name
            ??
            ""
        )
            .trim()
            .toLowerCase()
            .includes(
                "salary"
            );

    useEffect(
        () => {

            if (!isSalaryExpense) {
                return;
            }

            let alive =
                true;

            const loadSalaryEmployees =
                async () => {

                    try {

                        setSalaryEmployees_DISABLED_DISABLEDLoading(
                            true
                        );

                        const result =
                            await EmployeeService.list();

                        const rows:
                            any[] =
                                Array.isArray(
                                    result
                                )
                                    ? result
                                    : [];

                        const activeEmployees =
                            rows
                                .filter(
                                    (
                                        employee:
                                            any
                                    ) => {

                                        const name =
                                            String(
                                                employee?.full_name
                                                ??
                                                ""
                                            )
                                                .trim();

                                        const active =
                                            Number(
                                                employee?.is_active
                                                ??
                                                1
                                            ) !==
                                            0;

                                        return (
                                            active
                                            &&
                                            name.length >
                                                0
                                        );
                                    }
                                )
                                .sort(
                                    (
                                        a:
                                            any,

                                        b:
                                            any
                                    ) =>
                                        String(
                                            a?.full_name
                                            ??
                                            ""
                                        ).localeCompare(
                                            String(
                                                b?.full_name
                                                ??
                                                ""
                                            )
                                        )
                                );

                        if (alive) {

                            setSalaryEmployees_DISABLED_DISABLED(
                                activeEmployees
                            );
                        }
                    }
                    catch (
                        employeeError
                    ) {

                        console.error(
                            "Salary employee list could not be loaded:",
                            employeeError
                        );

                        if (alive) {

                            setSalaryEmployees_DISABLED_DISABLED(
                                []
                            );
                        }
                    }
                    finally {

                        if (alive) {

                            setSalaryEmployees_DISABLED_DISABLEDLoading(
                                false
                            );
                        }
                    }
                };

            void loadSalaryEmployees();

            return () => {

                alive =
                    false;
            };
        },
        [
            isSalaryExpense,
        ]
    );


    const [
        receiptFile,
        setReceiptFile,
    ] =
        useState<File | null>(
            null
        );


    const load =
        useCallback(
            async () => {

                try {

                    setLoading(
                        true
                    );


                    const [
                        list,
                        totals,
                    ] =
                        await Promise.all([
                            ExpenseService
                                .list({
                                    search,
                                }),

                            ExpenseService
                                .summary(),
                        ]);


                    setRows(
                        Array.isArray(
                            list
                        )
                            ? list
                            : []
                    );


                    setSummary(
                        totals
                        ||
                        {}
                    );
                }
                catch (
                    loadError:
                        any
                ) {

                    console.error(
                        "EXPENSE LOAD ERROR",
                        loadError
                    );


                    setError(
                        loadError
                            ?.message
                        ||
                        "Expenses could not be loaded."
                    );
                }
                finally {

                    setLoading(
                        false
                    );
                }
            },
            [
                search,
            ]
        );


    const loadMasters =
        useCallback(
            async () => {

                try {

                    const [
                        categoryRows,
                        bankRows,
                        mobileRows,
                    ] =
                        await Promise.all([
                            ExpenseService
                                .categories(),

                            ExpenseService
                                .bankAccounts(),

                            ExpenseService
                                .mobileAccounts(),
                        ]);


                    setCategories(
                        Array.isArray(
                            categoryRows
                        )
                            ? categoryRows
                            : []
                    );


                    setBankAccounts(
                        Array.isArray(
                            bankRows
                        )
                            ? bankRows
                            : []
                    );


                    setMobileAccounts(
                        Array.isArray(
                            mobileRows
                        )
                            ? mobileRows
                            : []
                    );
                }
                catch (
                    masterError:
                        any
                ) {

                    console.error(
                        "EXPENSE MASTER LOAD ERROR",
                        masterError
                    );


                    setError(
                        masterError
                            ?.message
                        ||
                        "Expense setup data could not be loaded."
                    );
                }
            },
            []
        );


    useEffect(
        () => {

            void loadMasters();
        },
        [
            loadMasters,
        ]
    );


    useEffect(
        () => {

            const timer =
                window.setTimeout(
                    () => {

                        void load();
                    },
                    200
                );


            return () => {

                window.clearTimeout(
                    timer
                );
            };
        },
        [
            load,
        ]
    );


    const openNew =
        useCallback(
            async () => {

                try {

                    setError(
                        ""
                    );

                    setSuccess(
                        ""
                    );

                    setEditingId(
                        null
                    );

                    setReceiptFile(
                        null
                    );


                    const next =
                        await ExpenseService
                            .nextNumber();


                    setDisplayNumber(
                        String(
                            next
                        )
                    );


                    const nextForm =
                        emptyForm();


                    if (
                        categories.length >
                        0
                    ) {

                        nextForm
                            .expense_category_id =
                                String(
                                    categories[0]
                                        .id
                                );
                    }


                    setForm(
                        nextForm
                    );

                    setDialogOpen(
                        true
                    );
                }
                catch (
                    openError:
                        any
                ) {

                    setError(
                        openError
                            ?.message
                        ||
                        "New Expense could not be opened."
                    );
                }
            },
            [
                categories,
            ]
        );


    useEffect(
        () => {

            if (
                searchParams.get(
                    "new"
                )
                !==
                "1"
            ) {

                return;
            }


            if (
                autoOpened.current
            ) {

                return;
            }


            autoOpened.current =
                true;


            void openNew();
        },
        [
            searchParams,
            openNew,
        ]
    );


    const openEdit =
        (
            row:
                any
        ) => {

            setError(
                ""
            );

            setSuccess(
                ""
            );

            setEditingId(
                Number(
                    row.id
                )
            );

            setDisplayNumber(
                row.expense_number
                ||
                ""
            );

            setReceiptFile(
                null
            );


            setForm({
                expense_category_id:
                    row.expense_category_id
                        ? String(
                            row.expense_category_id
                        )
                        : "",

                expense_date:
                    String(
                        row.expense_date
                        ||
                        ""
                    ).slice(
                        0,
                        10
                    ),

                amount:
                    String(
                        row.amount
                        ??
                        ""
                    ),

                payee_name:
                    row.payee_name
                    ||
                    "",

                payee_company_name:
                    row.payee_company_name
                    ||
                    "",

                payee_mobile:
                    row.payee_mobile
                    ||
                    "",

                payee_address:
                    row.payee_address
                    ||
                    "",

                payment_method:
                    row.payment_method
                    ||
                    "Cash",

                bank_account_id:
                    row.bank_account_id
                        ? String(
                            row.bank_account_id
                        )
                        : "",

                mobile_banking_account_id:
                    row.mobile_banking_account_id
                        ? String(
                            row.mobile_banking_account_id
                        )
                        : "",

                reference:
                    row.reference
                    ||
                    "",

                cheque_bank_name:
                    row.cheque_bank_name
                    ||
                    "",

                cheque_number:
                    row.cheque_number
                    ||
                    "",

                cheque_date:
                    row.cheque_date
                    ||
                    "",

                notes:
                    row.notes
                    ||
                    "",

                is_recurring:
                    Boolean(
                        row.is_recurring
                    ),
            });


            setDialogOpen(
                true
            );
        };


    const change =
        (
            key:
                keyof ExpenseForm,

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

            setError(
                ""
            );

            setSuccess(
                ""
            );


            const amount =
                Number(
                    form.amount
                );


            if (
                !form.expense_category_id
            ) {

                setError(
                    "Expense Category is required."
                );

                return;
            }


            if (
                !Number.isFinite(
                    amount
                )
                ||
                amount <= 0
            ) {

                setError(
                    "Amount must be greater than zero."
                );

                return;
            }


            if (
                receiptFile
                &&
                receiptFile.size >
                    10 * 1024 * 1024
            ) {

                setError(
                    "Receipt image must be 10 MB or smaller."
                );

                return;
            }


            if (
                form.payment_method ===
                    "Bank"
                &&
                !form.bank_account_id
            ) {

                setError(
                    "Bank Account is required."
                );

                return;
            }


            if (
                form.payment_method ===
                    "Mobile Banking"
                &&
                !form
                    .mobile_banking_account_id
            ) {

                setError(
                    "Mobile Banking Account is required."
                );

                return;
            }


            if (
                form.payment_method ===
                    "Cheque"
                &&
                (
                    !form.cheque_bank_name
                    ||
                    !form.cheque_number
                    ||
                    !form.cheque_date
                )
            ) {

                setError(
                    "Cheque Bank, Number and Date are required."
                );

                return;
            }


            setSaving(
                true
            );


            try {

                const payload = {

                    expense_category_id:
                        Number(
                            form.expense_category_id
                        ),

                    expense_date:
                        form.expense_date,

                    amount,

                    payee_name:
                        form.payee_name.trim()
                        ||
                        null,

                    payee_company_name:
                        form.payee_company_name.trim()
                        ||
                        null,

                    payee_mobile:
                        form.payee_mobile.trim()
                        ||
                        null,

                    payee_address:
                        form.payee_address.trim()
                        ||
                        null,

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

                    reference:
                        form.reference.trim()
                        ||
                        null,

                    cheque_bank_name:
                        form.payment_method ===
                            "Cheque"
                            ? form
                                .cheque_bank_name
                                .trim()
                            : null,

                    cheque_number:
                        form.payment_method ===
                            "Cheque"
                            ? form
                                .cheque_number
                                .trim()
                            : null,

                    cheque_date:
                        form.payment_method ===
                            "Cheque"
                            ? form.cheque_date
                            : null,

                    notes:
                        form.notes.trim()
                        ||
                        null,

                    is_recurring:
                        form.is_recurring,

                    created_by:
                        user?.id
                            ? Number(
                                user.id
                            )
                            : null,

                    updated_by:
                        user?.id
                            ? Number(
                                user.id
                            )
                            : null,
                };


                const saved =
                    editingId
                        ? await ExpenseService
                            .update(
                                editingId,
                                payload
                            )
                        : await ExpenseService
                            .create(
                                payload
                            );


                const expenseId =
                    Number(
                        saved
                            ?.id
                        ||
                        editingId
                    );


                let receiptMessage =
                    "";


                if (
                    receiptFile
                    &&
                    expenseId
                ) {

                    try {

                        const dataUrl =
                            await readImage(
                                receiptFile
                            );


                        await ExpenseService
                            .saveReceipt({
                                expense_id:
                                    expenseId,

                                data_url:
                                    dataUrl,
                            });


                        receiptMessage =
                            " Receipt image saved.";
                    }
                    catch (
                        receiptError
                    ) {

                        console.error(
                            "EXPENSE RECEIPT SAVE ERROR",
                            receiptError
                        );


                        receiptMessage =
                            " Expense saved, but receipt image needs attention.";
                    }
                }


                setDialogOpen(
                    false
                );


                setSuccess(
                    editingId
                        ? `Expense ${saved?.expense_number || displayNumber} updated.${receiptMessage}`
                        : `Expense ${saved?.expense_number || displayNumber} created.${receiptMessage}`
                );


                await load();
            }
            catch (
                saveError:
                    any
            ) {

                console.error(
                    "EXPENSE SAVE ERROR",
                    saveError
                );


                setError(
                    saveError
                        ?.message
                    ||
                    "Expense could not be saved."
                );
            }
            finally {

                setSaving(
                    false
                );
            }
        };


    const remove =
        async (
            row:
                any
        ) => {

            const accepted =
                window.confirm(
                    `Remove ${row.expense_number}?`
                );


            if (!accepted) {

                return;
            }


            try {

                await ExpenseService
                    .delete(
                        Number(
                            row.id
                        ),
                        user?.id
                            ? Number(
                                user.id
                            )
                            : null
                    );


                setSuccess(
                    `${row.expense_number} removed from active expenses.`
                );


                await load();
            }
            catch (
                deleteError:
                    any
            ) {

                setError(
                    deleteError
                        ?.message
                    ||
                    "Expense could not be removed."
                );
            }
        };


    const cards = [

        {
            key:
                "today",

            label:
                "Today",

            value:
                summary.today_expenses,
        },

        {
            key:
                "week",

            label:
                "This Week",

            value:
                summary.week_expenses,
        },

        {
            key:
                "month",

            label:
                "This Month",

            value:
                summary.month_expenses,
        },

        {
            key:
                "year",

            label:
                "This Year",

            value:
                summary.year_expenses,
        },

        {
            key:
                "total",

            label:
                "Total Expenses",

            value:
                summary.total_expenses,
        },

    ];



    const openExpensePaymentReceiptFile =
        async (
            event:any
        ) => {

            if (
                !showExpenseRow
            ) {

                return;
            }


            try {

                setOpeningPaymentReceiptFile(
                    true
                );

                setError(
                    ""
                );


                const dialog =
                    event
                        ?.currentTarget
                        ?.closest(
                            '[role="dialog"]'
                        ) as HTMLElement | null;


                const paper =
                    dialog
                        ?.querySelector<HTMLElement>(
                            ".MuiDialogContent-root > .MuiBox-root"
                        )
                    ??
                    null;


                if (
                    !paper
                    ||
                    !String(
                        paper.textContent
                        ??
                        ""
                    ).includes(
                        "Computer generated Payment Receipt"
                    )
                ) {

                    throw new Error(
                        "Payment Receipt preview could not be located."
                    );
                }


                const images =
                    Array.from(
                        paper.querySelectorAll(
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


                const dataUrl =
                    await toJpeg(
                        paper,
                        {
                            quality:
                                0.94,

                            pixelRatio:
                                2,

                            backgroundColor:
                                "#FFFFFF",

                            cacheBust:
                                true,
                        }
                    );


                const saved:any =
                    await (
                        window as any
                    )
                        .api
                        .expenses
                        .saveReceipt({
                            expense_id:
                                Number(
                                    showExpenseRow.id
                                ),

                            data_url:
                                dataUrl,

                            mode:
                                "payment_receipt",
                        });


                const filePath =
                    String(
                        saved?.payment_receipt_path
                        ??
                        ""
                    )
                        .trim();


                if (
                    !filePath
                ) {

                    throw new Error(
                        "Payment Receipt file path was not returned."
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
                        "Payment Receipt file could not be opened."
                    );
                }

            }
            catch(
                openError:any
            ) {

                console.error(
                    "EXPENSE PAYMENT RECEIPT OPEN FILE ERROR",
                    openError
                );


                setError(
                    openError?.message
                    ||
                    "Payment Receipt file could not be opened."
                );

            }
            finally {

                setOpeningPaymentReceiptFile(
                    false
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
            {/* SPECTRA EXPENSE DASHBOARD SHELL FIX V1 */}


            <Box
                sx={{
                    px:
                        {
                            xs:
                                2,
                            md:
                                3,
                        },

                    pb:
                        4,
                }}
             className="spectra-expenses-page spectra-module-page">

                <Box
                    sx={{
                        display:
                            "flex",

                        alignItems:
                            {
                                xs:
                                    "flex-start",
                                md:
                                    "center",
                            },

                        justifyContent:
                            "space-between",

                        gap:
                            2,

                        flexWrap:
                            "wrap",

                        mb:
                            2.4,
                    }}
                >

                    <Box>

                        <Typography
                            sx={{
                                fontSize:
                                    24,

                                fontWeight:
                                    900,

                                color:
                                    "#F7F9FC",
                            }}
                        >
                            Expenses
                        </Typography>


                        <Typography
                            sx={{
                                mt:
                                    0.35,

                                fontSize:
                                    12,

                                color:
                                    "#84909E",
                            }}
                        >
                            Track business expenses, payment sources and receipt images.
                        </Typography>

                    </Box>


                    <Button
                        variant="contained"
                        startIcon={
                            <AddRounded />
                        }
                        onClick={
                            () => {
                                void openNew();
                            }
                        }
                        sx={{
                            textTransform:
                                "none",

                            fontWeight:
                                900,

                            background:
                                "#F97316",
                        }}
                    >
                        New Expense
                    </Button>

                </Box>


                {
                    error
                    &&
                    (
                        <Alert
                            severity="error"
                            sx={{
                                mb:
                                    2,
                            }}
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
                            sx={{
                                mb:
                                    2,
                            }}
                        >
                            {success}
                        </Alert>
                    )
                }


                <Box className="spectra-expense-kpis"
                    sx={{
                        display:
                            "grid",

                        gridTemplateColumns:
                            {
                                xs:
                                    "1fr",
                                sm:
                                    "repeat(2,1fr)",
                                lg:
                                    "repeat(4,1fr)",
                            },

                        gap:
                            1.4,

                        mb:
                            2,
                    }}
                >

                    {
                        cards.map(
                            (
                                card
                            ) => (

                                <Paper
                                    className={`spectra-expense-kpi spectra-expense-kpi-${card.key}`}
                                    key={
                                        card.label
                                    }
                                    elevation={0}
                                    sx={{
                                        p:
                                            1.6,

                                        border:
                                            "1px solid rgba(255,255,255,.07)",

                                        borderRadius:
                                            "14px",

                                        background:
                                            "linear-gradient(135deg,#111821,#151E29)",
                                    }}
                                >

                                    <Typography
                                        sx={{
                                            fontSize:
                                                11,

                                            fontWeight:
                                                700,

                                            color:
                                                "#8895A4",
                                        }}
                                    >
                                        {card.label}
                                    </Typography>


                                    <Typography
                                        sx={{
                                            mt:
                                                0.4,

                                            fontSize:
                                                20,

                                            fontWeight:
                                                900,

                                            color:
                                                "#F8FAFC",
                                        }}
                                    >
                                        {
                                            money(
                                                card.value
                                            )
                                        }
                                    </Typography>

                                </Paper>
                            )
                        )
                    }

                </Box>


                <Paper
                    elevation={0}
                    sx={{
                        p:
                            1.25,

                        mb:
                            1.5,

                        display:
                            "flex",

                        gap:
                            1,

                        alignItems:
                            "center",

                        border:
                            "1px solid rgba(255,255,255,.07)",

                        borderRadius:
                            "14px",

                        background:
                            "#111821",
                    }}
                >

                    <TextField
                        fullWidth
                        size="small"
                        placeholder="Search expense no, payee, category, reference..."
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
                        InputProps={{
                                startAdornment:
                                    <SearchRounded
                                        sx={{
                                            mr:
                                                1,

                                            fontSize:
                                                19,

                                            color:
                                                "#7D8997",
                                        }}
                                    />,
                        }}
                    />


                    <Tooltip
                        title="Refresh"
                    >
                        <IconButton
                            onClick={
                                () => {
                                    void load();
                                }
                            }
                        >
                            <RefreshRounded />
                        </IconButton>
                    </Tooltip>

                </Paper>


                <TableContainer
                    component={
                        Paper
                    }
                    sx={{
                        border:
                            "1px solid rgba(255,255,255,.07)",

                        borderRadius:
                            "14px",

                        background:
                            "#101720",
                    }}
                >

                    <Table
                        size="small"
                    >

                        <TableHead>

                            <TableRow>

                                <TableCell>
                                    Expense
                                </TableCell>

                                <TableCell>
                                    Date
                                </TableCell>

                                <TableCell>
                                    Category
                                </TableCell>

                                <TableCell>
                                    Payee
                                </TableCell>

                                <TableCell>
                                    Payment
                                </TableCell>

                                <TableCell
                                    align="right"
                                >
                                    Amount
                                </TableCell>

                                <TableCell>
                                    Receipt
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
                                                sx={{
                                                    py:
                                                        5,
                                                }}
                                            >
                                                <CircularProgress
                                                    size={26}
                                                />
                                            </TableCell>

                                        </TableRow>
                                    )
                                    :
                                    rows.length ===
                                        0
                                        ? (
                                            <TableRow>

                                                <TableCell
                                                    colSpan={8}
                                                    align="center"
                                                    sx={{
                                                        py:
                                                            6,

                                                        color:
                                                            "#7E8997",
                                                    }}
                                                >
                                                    No expenses found.
                                                </TableCell>

                                            </TableRow>
                                        )
                                        :
                                        rows.map(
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

                                                        <Typography
                                                            sx={{
                                                                fontSize:
                                                                    12,

                                                                fontWeight:
                                                                    900,

                                                                color:
                                                                    "#F4F7FA",
                                                            }}
                                                        >
                                                            {
                                                                row.expense_number
                                                            }
                                                        </Typography>

                                                        {
                                                            row.is_recurring
                                                            ? (
                                                                <Chip
                                                                    size="small"
                                                                    label="Recurring"
                                                                    sx={{
                                                                        mt:
                                                                            0.45,

                                                                        height:
                                                                            19,

                                                                        fontSize:
                                                                            9,
                                                                    }}
                                                                />
                                                            )
                                                            :
                                                            null
                                                        }

                                                    </TableCell>


                                                    <TableCell>
                                                        {
                                                            String(
                                                                row.expense_date
                                                                ||
                                                                ""
                                                            ).slice(
                                                                0,
                                                                10
                                                            )
                                                        }
                                                    </TableCell>


                                                    <TableCell>
                                                        {
                                                            row.category_name
                                                            ||
                                                            row.category
                                                        }
                                                    </TableCell>


                                                    <TableCell>
                                                        {
                                                            row.payee_name
                                                            ||
                                                            "-"
                                                        }
                                                    </TableCell>


                                                    <TableCell>
                                                        <Box
                                                            className="spectra-expense-payment-cell"
                                                        >
                                                            <Typography
                                                                className="spectra-expense-payment-method"
                                                            >
                                                                {
                                                                    row.payment_method
                                                                    ||
                                                                    "\u2014"
                                                                }
                                                            </Typography>

                                                            {
                                                                row.payment_source_label
                                                                &&
                                                                String(
                                                                    row.payment_source_label
                                                                )
                                                                    .trim()
                                                                &&
                                                                String(
                                                                    row.payment_source_label
                                                                )
                                                                    .trim()
                                                                    .toLowerCase()
                                                                !==
                                                                String(
                                                                    row.payment_method
                                                                    ||
                                                                    ""
                                                                )
                                                                    .trim()
                                                                    .toLowerCase()
                                                                &&
                                                                (
                                                                    <Typography
                                                                        className="spectra-expense-payment-source"
                                                                    >
                                                                        {
                                                                            row.payment_source_label
                                                                        }
                                                                    </Typography>
                                                                )
                                                            }
                                                        </Box>
                                                    </TableCell>


                                                    <TableCell
                                                        align="right"
                                                    >
                                                        <Typography
                                                            sx={{
                                                                fontWeight:
                                                                    900,

                                                                color:
                                                                    "#FB923C",
                                                            }}
                                                        >
                                                            {
                                                                money(
                                                                    row.amount
                                                                )
                                                            }
                                                        </Typography>
                                                    </TableCell>


                                                    <TableCell>

                                                        {
                                                            row.receipt_path
                                                            ? (
                                                                <Chip
                                                                    icon={
                                                                        <ReceiptLongOutlined />
                                                                    }
                                                                    size="small"
                                                                    label="Saved"
                                                                />
                                                            )
                                                            :
                                                            (
                                                                <Typography
                                                                    sx={{
                                                                        fontSize:
                                                                            10,

                                                                        color:
                                                                            "#6F7C89",
                                                                    }}
                                                                >
                                                                    None
                                                                </Typography>
                                                            )
                                                        }

                                                    </TableCell>


                                                    <TableCell
                                                        align="right"
                                                    >

                                                        
                                                        <IconButton
                                                            size="small"
                                                            aria-label="View Payment Receipt"
                                                            title="View Payment Receipt"
                                                            onClick={
                                                                () =>
                                                                    setShowExpenseRow(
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


                                                        <Tooltip
                                                            title="Edit Expense"
                                                        >
                                                            <IconButton aria-label="Edit Expense"
                                                                size="small"
                                                                onClick={
                                                                    () =>
                                                                        openEdit(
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
                                                                    fontSize="small"
                                                                />
                                                            </IconButton>
                                                        </Tooltip>


                                                        <Tooltip
                                                            title="Delete Expense"
                                                        >
                                                            <IconButton aria-label="Delete Expense"
                                                                size="small"
                                                                onClick={
                                                                    () => {
                                                                        void remove(
                                                                            row
                                                                        );
                                                                    }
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
                                                                <DeleteOutlineRounded
                                                                    fontSize="small"
                                                                />
                                                            </IconButton>
                                                        </Tooltip>

                                                    </TableCell>

                                                </TableRow>
                                            )
                                        )
                            }

                        </TableBody>

                    </Table>

                </TableContainer>

            </Box>



            {/* SPECTRA PAYMENT RECEIPT TEXT FIX V1 */}
            {/* SPECTRA EXPENSE PAYMENT RECEIPT DIALOG */}
            <Dialog
                open={
                    Boolean(
                        showExpenseRow
                    )
                }
                onClose={
                    () =>
                        setShowExpenseRow(
                            null
                        )
                }
                fullWidth
                maxWidth="md"
            >
                <DialogTitle
                    sx={{
                        borderBottom:
                            "1px solid #E2E8F0",
                    }}
                >
                    <Typography
                        sx={{
                            fontSize:
                                18,

                            fontWeight:
                                900,
                        }}
                    >
                        Payment Receipt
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
                        Expense payment record
                    </Typography>
                </DialogTitle>


                <DialogContent
                    sx={{
                        p:
                            3,
                    }}
                >
                    {
                        showExpenseRow
                        && (
                            <Box
                                sx={{
                                    mt:
                                        1,

                                    overflow:
                                        "hidden",

                                    border:
                                        "1px solid #E2E8F0",

                                    borderRadius:
                                        "18px",

                                    background: "#FFFFFF",
                                    color: "#111827",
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
                                        p:
                                            3,

                                        display:
                                            "flex",

                                        justifyContent:
                                            "space-between",

                                        alignItems:
                                            "flex-start",

                                        gap:
                                            3,
                                    }}
                                >
                                    <Box>
                                        <Box
                                            component="img"
                                            src={receiptLogoDark}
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
                                                    0.5,

                                                color:
                                                    "#64748B",

                                                fontSize:
                                                    12,
                                            }}
                                        >
                                            Business Expense Payment Record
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

                                                fontSize:
                                                    12,

                                                fontWeight:
                                                    950,

                                                letterSpacing:
                                                    1,
                                            }}
                                        >
                                            PAYMENT RECEIPT
                                        </Typography>

                                        <Typography
                                            sx={{
                                                mt:
                                                    0.5,

                                                fontSize:
                                                    22,

                                                fontWeight:
                                                    950,
                                            }}
                                        >
                                            {
                                                showExpenseRow.expense_number
                                                ||
                                                `Expense #${showExpenseRow.id}`
                                            }
                                        </Typography>

                                        <Typography
                                            sx={{
                                                mt:
                                                    0.3,

                                                color:
                                                    "#64748B",

                                                fontSize:
                                                    12,
                                            }}
                                        >
                                            {
                                                String(
                                                    showExpenseRow.expense_date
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
                                            "1px solid #E2E8F0",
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
                                            PAID TO
                                        </Typography>

                                        <Typography
                                            sx={{
                                                mt:
                                                    0.4,

                                                fontSize:
                                                    17,

                                                fontWeight:
                                                    900,
                                            }}
                                        >
                                            {
                                                showExpenseRow.payee_name
                                                ||
                                                "\u2014"
                                            }
                                        </Typography>

                                        {/* SPECTRA PAYEE RECEIPT DETAILS START */}

                                        <Typography
                                            sx={{
                                                mt: 0.35,
                                                color: "#475569",
                                                fontSize: 12,
                                            }}
                                        >
                                            <strong>
                                                Company:
                                            </strong>{" "}
                                            {
                                                showExpenseRow.payee_company_name
                                                ||
                                                "\u2014"
                                            }
                                        </Typography>

                                        <Typography
                                            sx={{
                                                mt: 0.25,
                                                color: "#475569",
                                                fontSize: 12,
                                            }}
                                        >
                                            <strong>
                                                Mobile:
                                            </strong>{" "}
                                            {
                                                showExpenseRow.payee_mobile
                                                ||
                                                "\u2014"
                                            }
                                        </Typography>

                                        <Typography
                                            sx={{
                                                mt: 0.25,
                                                maxWidth: 390,
                                                color: "#475569",
                                                fontSize: 12,
                                                lineHeight: 1.45,
                                                whiteSpace: "normal",
                                                overflowWrap: "anywhere",
                                            }}
                                        >
                                            <strong>
                                                Address:
                                            </strong>{" "}
                                            {
                                                showExpenseRow.payee_address
                                                ||
                                                "\u2014"
                                            }
                                        </Typography>

                                        {/* SPECTRA PAYEE RECEIPT DETAILS END */}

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
                                            AMOUNT PAID
                                        </Typography>

                                        <Typography
                                            sx={{
                                                mt:
                                                    0.3,

                                                color:
                                                    "#F97316",

                                                fontSize:
                                                    28,

                                                fontWeight:
                                                    950,
                                            }}
                                        >
                                            {"\u09F3"}{" "}
                                            {
                                                Number(
                                                    showExpenseRow.amount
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


                                    <Box
                                        sx={{
                                            gridColumn: {
                                                sm:
                                                    "1 / -1",
                                            },

                                            mt:
                                                1,

                                            p:
                                                2,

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

                                            border:
                                                "1px solid #E2E8F0",

                                            borderRadius:
                                                "14px",

                                            background: "#F8FAFC",
                                            color: "#111827",
                                        }}
                                    >
                                        <Typography>
                                            <strong>Expense:</strong>{" "}
                                            {
                                                showExpenseRow.expense_number
                                                ||
                                                `#${showExpenseRow.id}`
                                            }
                                        </Typography>


                                        <Typography>
                                            <strong>Category:</strong>{" "}
                                            {
                                                showExpenseRow.category_name
                                                ||
                                                showExpenseRow.category
                                                ||
                                                "\u2014"
                                            }
                                        </Typography>


                                        <Typography>
                                            <strong>Payment Method:</strong>{" "}
                                            {
                                                showExpenseRow.payment_method
                                                ||
                                                "\u2014"
                                            }
                                        </Typography>


                                        <Typography>
                                            <strong>Payment Source:</strong>{" "}
                                            {
                                                showExpenseRow.payment_source_label
                                                ||
                                                showExpenseRow.payment_method
                                                ||
                                                "\u2014"
                                            }
                                        </Typography>


                                        <Typography>
                                            <strong>Reference:</strong>{" "}
                                            {
                                                showExpenseRow.reference
                                                ||
                                                "\u2014"
                                            }
                                        </Typography>


                                        {
                                            showExpenseRow.payment_method ===
                                                "Cheque"
                                            && (
                                                <>
                                                    <Typography>
                                                        <strong>Cheque Bank:</strong>{" "}
                                                        {
                                                            showExpenseRow.cheque_bank_name
                                                            ||
                                                            "\u2014"
                                                        }
                                                    </Typography>

                                                    <Typography>
                                                        <strong>Cheque No:</strong>{" "}
                                                        {
                                                            showExpenseRow.cheque_number
                                                            ||
                                                            "\u2014"
                                                        }
                                                    </Typography>

                                                    <Typography>
                                                        <strong>Cheque Date:</strong>{" "}
                                                        {
                                                            showExpenseRow.cheque_date
                                                            ||
                                                            "\u2014"
                                                        }
                                                    </Typography>
                                                </>
                                            )
                                        }


                                        <Typography
                                            sx={{
                                                gridColumn: {
                                                    sm:
                                                        "1 / -1",
                                                },
                                            }}
                                        >
                                            <strong>Notes:</strong>{" "}
                                            {
                                                showExpenseRow.notes
                                                ||
                                                "\u2014"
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
                                            "1px solid #E2E8F0",
                                    }}
                                >
                                    <span>
                                        Computer generated Payment Receipt
                                    </span>

                                    <span>
                                        Spectra ERP
                                    </span>
                                </Box>
                            </Box>
                        )
                    }
                </DialogContent>


                <DialogActions>

                    <Button
                        variant="contained"
                        disabled={
                            openingPaymentReceiptFile
                        }
                        onClick={
                            (
                                event
                            ) =>
                                void openExpensePaymentReceiptFile(
                                    event
                                )
                        }
                        sx={{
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
                        {
                            openingPaymentReceiptFile
                                ? "Opening..."
                                : "Open File"
                        }
                    </Button>

                    <Button
                        onClick={
                            () =>
                                setShowExpenseRow(
                                    null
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
                </DialogActions>
            </Dialog>


            <Dialog
                open={
                    dialogOpen
                }
                onClose={
                    saving
                        ? undefined
                        : () =>
                            setDialogOpen(
                                false
                            )
                }
                fullWidth
                maxWidth="md"
            >

                <DialogTitle>

                    <Box
                        sx={{
                            display:
                                "flex",

                            alignItems:
                                "center",

                            gap:
                                1,
                        }}
                    >

                        <WalletOutlined
                            sx={{
                                color:
                                    "#F97316",
                            }}
                        />

                        <Box>

                            <Typography
                                sx={{
                                    fontSize:
                                        17,

                                    fontWeight:
                                        900,
                                }}
                            >
                                {
                                    editingId
                                        ? "Edit Expense"
                                        : "New Expense"
                                }
                            </Typography>

                            <Typography
                                sx={{
                                    fontSize:
                                        10,

                                    color:
                                        "#82909E",
                                }}
                            >
                                {displayNumber}
                            </Typography>

                        </Box>

                    </Box>

                </DialogTitle>


                <DialogContent
                    dividers
                >

                    <Box
                        sx={{
                            pt:
                                0.5,

                            display:
                                "grid",

                            gridTemplateColumns:
                                {
                                    xs:
                                        "1fr",
                                    md:
                                        "repeat(2,1fr)",
                                },

                            gap:
                                1.5,
                        }}
                    >

                        <TextField
                            select
                            label="Expense Category"
                            value={
                                form.expense_category_id
                            }
                            onChange={
                                (
                                    event
                                ) =>
                                    change(
                                        "expense_category_id",
                                        event.target.value
                                    )
                            }
                        >

                            {
                                categories.map(
                                    (
                                        category
                                    ) => (

                                        <MenuItem
                                            key={
                                                category.id
                                            }
                                            value={
                                                String(
                                                    category.id
                                                )
                                            }
                                        >
                                            {
                                                category.name
                                            }
                                        </MenuItem>
                                    )
                                )
                            }

                        </TextField>


                        <TextField
                            label="Expense Date"
                            type="date"
                                                        InputLabelProps={{
                                shrink: true,
                            }}
value={
                                form.expense_date
                            }
                            onChange={
                                (
                                    event
                                ) =>
                                    change(
                                        "expense_date",
                                        event.target.value
                                    )
                            }
                        />


                        <TextField
                            label="Amount"
                            type="number"
                            sx={{
                                "& input[type=number]": {
                                    MozAppearance: "textfield",
                                },
                                "& input[type=number]::-webkit-outer-spin-button, & input[type=number]::-webkit-inner-spin-button": {
                                    WebkitAppearance: "none",
                                    margin: 0,
                                },
                            }}
                            value={
                                form.amount
                            }
                            onChange={
                                (
                                    event
                                ) =>
                                    change(
                                        "amount",
                                        event.target.value
                                    )
                            }
                        />


                        {
                            isSalaryExpense
                                ? (
                                    <TextField
                                        select
                                        label="Payee / Paid To"
                                        fullWidth
                                        sx={{
                                            justifySelf: "stretch",
                                            width: "100%",
                                            gridColumn: {
                                                xs: "1",
                                                md: "1",
                                            },
                                            "& .MuiInputLabel-root": {
                                                textAlign: "left",
                                                left: 0,
                                            },
                                            "& .MuiInputBase-input": {
                                                textAlign: "left",
                                            },
                                        }}
                                        value={
                                            salaryEmployees_DISABLED_DISABLED.some(
                                                (
                                                    employee:
                                                        any
                                                ) =>
                                                    String(
                                                        employee?.full_name
                                                        ??
                                                        ""
                                                    ) ===
                                                    form.payee_name
                                            )
                                                ? form.payee_name
                                                : ""
                                        }
                                        onChange={
                                            (
                                                event
                                            ) => {

                                                const employee =
                                                    salaryEmployees_DISABLED_DISABLED.find(
                                                        (
                                                            row:
                                                                any
                                                        ) =>
                                                            String(
                                                                row?.full_name
                                                                ??
                                                                ""
                                                            ) ===
                                                            event.target.value
                                                    );

                                                setForm(
                                                    (
                                                        current
                                                    ) => ({
                                                        ...current,

                                                        payee_name:
                                                            event.target.value,

                                                        payee_mobile:
                                                            String(
                                                                employee?.mobile
                                                                ||
                                                                current.payee_mobile
                                                                ||
                                                                ""
                                                            ),
                                                    })
                                                );
                                            }
                                        }
                                        SelectProps={{
                                            displayEmpty:
                                                true,

                                            MenuProps: {

                                                PaperProps: {

                                                    sx: {

                                                        mt:
                                                            0.5,

                                                        maxHeight:
                                                            320,

                                                        background:
                                                            "#111821",

                                                        color:
                                                            "#F8FAFC",

                                                        border:
                                                            "1px solid rgba(249,115,22,.38)",

                                                        borderRadius:
                                                            "12px",

                                                        boxShadow:
                                                            "0 20px 50px rgba(0,0,0,.55)",

                                                        "& .MuiMenuItem-root":
                                                            {

                                                                minHeight:
                                                                    48,

                                                                borderRadius:
                                                                    "8px",

                                                                mx:
                                                                    0.6,

                                                                my:
                                                                    0.25,

                                                                "&:hover":
                                                                    {

                                                                        background:
                                                                            "rgba(249,115,22,.10)",
                                                                    },

                                                                "&.Mui-selected":
                                                                    {

                                                                        background:
                                                                            "rgba(249,115,22,.16)",
                                                                    },
                                                            },
                                                    },
                                                },
                                            },
                                        }}
                                    >

                                        <MenuItem
                                            value=""
                                            disabled
                                        >
                                            {
                                                salaryEmployees_DISABLED_DISABLEDLoading
                                                    ? "Loading employees..."
                                                    : "Select Employee"
                                            }
                                        </MenuItem>

                                        {
                                            !salaryEmployees_DISABLED_DISABLEDLoading
                                            &&
                                            salaryEmployees_DISABLED_DISABLED.length ===
                                                0
                                            &&
                                            (
                                                <MenuItem
                                                    value=""
                                                    disabled
                                                >
                                                    No active employees found
                                                </MenuItem>
                                            )
                                        }

                                        {
                                            salaryEmployees_DISABLED_DISABLED.map(
                                                (
                                                    employee:
                                                        any
                                                ) => (

                                                    <MenuItem
                                                        key={
                                                            String(
                                                                employee?.id
                                                                ??
                                                                employee?.employee_code
                                                                ??
                                                                employee?.full_name
                                                            )
                                                        }
                                                        value={
                                                            String(
                                                                employee?.full_name
                                                                ??
                                                                ""
                                                            )
                                                        }
                                                    >

                                                        <Box
                                                            sx={{
                                                                display:
                                                                    "flex",

                                                                flexDirection:
                                                                    "column",

                                                                minWidth:
                                                                    0,

                                                                py:
                                                                    0.25,
                                                            }}
                                                        >

                                                            <Typography
                                                                sx={{
                                                                    color:
                                                                        "#F8FAFC",

                                                                    fontSize:
                                                                        13,

                                                                    fontWeight:
                                                                        800,

                                                                    lineHeight:
                                                                        1.25,
                                                                }}
                                                            >
                                                                {
                                                                    employee.full_name
                                                                }
                                                            </Typography>

                                                            <Typography
                                                                sx={{
                                                                    mt:
                                                                        0.3,

                                                                    color:
                                                                        "#82909E",

                                                                    fontSize:
                                                                        10.5,

                                                                    lineHeight:
                                                                        1.25,

                                                                    overflow:
                                                                        "hidden",

                                                                    textOverflow:
                                                                        "ellipsis",

                                                                    whiteSpace:
                                                                        "nowrap",
                                                                }}
                                                            >
                                                                {
                                                                    [
                                                                        employee?.employee_code,
                                                                        employee?.designation,
                                                                        employee?.department,
                                                                    ]
                                                                        .filter(
                                                                            Boolean
                                                                        )
                                                                        .join(
                                                                            " - "
                                                                        )
                                                                }
                                                            </Typography>

                                                        </Box>

                                                    </MenuItem>
                                                )
                                            )
                                        }

                                    </TextField>
                                )
                                : (
                                    <TextField
                                        label="Payee / Paid To"
                                        fullWidth
                                        sx={{
                                            justifySelf: "stretch",
                                            width: "100%",
                                            gridColumn: {
                                                xs: "1",
                                                md: "1",
                                            },
                                            "& .MuiInputLabel-root": {
                                                textAlign: "left",
                                                left: 0,
                                            },
                                            "& .MuiInputBase-input": {
                                                textAlign: "left",
                                            },
                                        }}
                                        value={
                                            form.payee_name
                                        }
                                        onChange={
                                            (
                                                event
                                            ) =>
                                                change(
                                                    "payee_name",
                                                    event.target.value
                                                )
                                        }
                                    />
                                )
                        }

                        <TextField
                            label="Company Name"
                            value={
                                form.payee_company_name
                            }
                            onChange={
                                (
                                    event
                                ) =>
                                    change(
                                        "payee_company_name",
                                        event.target.value
                                    )
                            }
                        />


                        <TextField
                            label="Mobile Number"
                            value={
                                form.payee_mobile
                            }
                            onChange={
                                (
                                    event
                                ) =>
                                    change(
                                        "payee_mobile",
                                        event.target.value
                                    )
                            }
                            inputProps={{
                                inputMode:
                                    "tel",
                            }}
                        />


                        <TextField
                            label="Address"
                            value={
                                form.payee_address
                            }
                            onChange={
                                (
                                    event
                                ) =>
                                    change(
                                        "payee_address",
                                        event.target.value
                                    )
                            }
                            multiline
                            minRows={
                                2
                            }
                            sx={{
                                gridColumn:
                                    "1 / -1",
                            }}
                        />


                        <TextField
                            select
                            label="Payment Method"
                            value={
                                form.payment_method
                            }
                            onChange={
                                (
                                    event
                                ) =>
                                    change(
                                        "payment_method",
                                        event.target.value
                                    )
                            }
                        >

                            {
                                [
                                    "Cash",
                                    "Bank",
                                    "Mobile Banking",
                                    "Cheque",
                                ].map(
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
                                            {method}
                                        </MenuItem>
                                    )
                                )
                            }

                        </TextField>


                        {
                            form.payment_method ===
                                "Bank"
                            &&
                            (
                                <TextField
                                    select
                                    label="Bank Account"
                                    value={
                                        form.bank_account_id
                                    }
                                    onChange={
                                        (
                                            event
                                        ) =>
                                            change(
                                                "bank_account_id",
                                                event.target.value
                                            )
                                    }
                                >

                                    {
                                        bankAccounts.length ===
                                            0
                                            ? (
                                                <MenuItem
                                                    value=""
                                                    disabled
                                                >
                                                    No active Bank Account
                                                </MenuItem>
                                            )
                                            :
                                            bankAccounts.map(
                                                (
                                                    account
                                                ) => (

                                                    <MenuItem
                                                        key={
                                                            account.id
                                                        }
                                                        value={
                                                            String(
                                                                account.id
                                                            )
                                                        }
                                                    >
                                                        {
                                                            account.bank_name
                                                        }
                                                        {
                                                            account.account_number
                                                            ? ` - ${account.account_number}`
                                                            : ""
                                                        }
                                                    </MenuItem>
                                                )
                                            )
                                    }

                                </TextField>
                            )
                        }


                        {
                            form.payment_method ===
                                "Mobile Banking"
                            &&
                            (
                                <TextField
                                    select
                                    label="Mobile Banking Account"
                                    value={
                                        form.mobile_banking_account_id
                                    }
                                    onChange={
                                        (
                                            event
                                        ) =>
                                            change(
                                                "mobile_banking_account_id",
                                                event.target.value
                                            )
                                    }
                                >

                                    {
                                        mobileAccounts.length ===
                                            0
                                            ? (
                                                <MenuItem
                                                    value=""
                                                    disabled
                                                >
                                                    No active Mobile Account
                                                </MenuItem>
                                            )
                                            :
                                            mobileAccounts.map(
                                                (
                                                    account
                                                ) => (

                                                    <MenuItem
                                                        key={
                                                            account.id
                                                        }
                                                        value={
                                                            String(
                                                                account.id
                                                            )
                                                        }
                                                    >
                                                        {
                                                            account.provider
                                                        }
                                                        {
                                                            account.account_number
                                                            ? ` - ${account.account_number}`
                                                            : ""
                                                        }
                                                    </MenuItem>
                                                )
                                            )
                                    }

                                </TextField>
                            )
                        }


                        {
                            form.payment_method ===
                                "Cheque"
                            &&
                            (
                                <>
                                    <TextField
                                        label="Cheque Bank Name"
                                        value={
                                            form.cheque_bank_name
                                        }
                                        onChange={
                                            (
                                                event
                                            ) =>
                                                change(
                                                    "cheque_bank_name",
                                                    event.target.value
                                                )
                                        }
                                    />

                                    <TextField
                                        label="Cheque Number"
                                        value={
                                            form.cheque_number
                                        }
                                        onChange={
                                            (
                                                event
                                            ) =>
                                                change(
                                                    "cheque_number",
                                                    event.target.value
                                                )
                                        }
                                    />

                                    <TextField
                                        label="Cheque Date"
                                        type="date"
                                                                                InputLabelProps={{
                                            shrink: true,
                                        }}
value={
                                            form.cheque_date
                                        }
                                        onChange={
                                            (
                                                event
                                            ) =>
                                                change(
                                                    "cheque_date",
                                                    event.target.value
                                                )
                                        }
                                    />
                                </>
                            )
                        }


                        <TextField
                            label="Reference / Transaction ID"
                            value={
                                form.reference
                            }
                            onChange={
                                (
                                    event
                                ) =>
                                    change(
                                        "reference",
                                        event.target.value
                                    )
                            }
                        />


                        <TextField
                            label="Notes"
                            multiline
                            minRows={2}
                            value={
                                form.notes
                            }
                            onChange={
                                (
                                    event
                                ) =>
                                    change(
                                        "notes",
                                        event.target.value
                                    )
                            }
                            sx={{
                                gridColumn:
                                    {
                                        md:
                                            "1 / -1",
                                    },
                            }}
                        />


                        <Box
                            sx={{
                                gridColumn:
                                    {
                                        md:
                                            "1 / -1",
                                    },

                                display:
                                    "flex",

                                alignItems:
                                    "center",

                                justifyContent:
                                    "space-between",

                                gap:
                                    2,

                                flexWrap:
                                    "wrap",
                            }}
                        >

                            <FormControlLabel
                                control={
                                    <Checkbox
                                        checked={
                                            form.is_recurring
                                        }
                                        onChange={
                                            (
                                                event
                                            ) =>
                                                change(
                                                    "is_recurring",
                                                    event.target.checked
                                                )
                                        }
                                    />
                                }
                                label="Recurring Expense"
                            />


                            <Button
                                component="label"
                                variant="outlined"
                                startIcon={
                                    <ReceiptLongOutlined />
                                }
                                sx={{
                                    textTransform:
                                        "none",
                                }}
                            >
                                {
                                    receiptFile
                                        ? receiptFile.name
                                        : "Attach Receipt Image"
                                }

                                <input
                                    hidden
                                    type="file"
                                    accept="image/png,image/jpeg,image/webp"
                                    onChange={
                                        (
                                            event
                                        ) => {

                                            const file =
                                                event.target
                                                    .files
                                                    ?.[0]
                                                ||
                                                null;

                                            setReceiptFile(
                                                file
                                            );
                                        }
                                    }
                                />

                            </Button>

                        </Box>

                    </Box>

                </DialogContent>


                <DialogActions>

                    <Button
                        disabled={
                            saving
                        }
                        onClick={
                            () =>
                                setDialogOpen(
                                    false
                                )
                        }
                    >
                        Cancel
                    </Button>


                    <Button
                        variant="contained"
                        disabled={
                            saving
                        }
                        onClick={
                            () => {
                                void save();
                            }
                        }
                        sx={{
                            textTransform:
                                "none",

                            fontWeight:
                                900,

                            background:
                                "#F97316",
                        }}
                    >
                        {
                            saving
                                ? "Saving..."
                                : editingId
                                    ? "Update Expense"
                                    : "Save Expense"
                        }
                    </Button>

                </DialogActions>

            </Dialog>

        </DashboardLayout>
    );
}













