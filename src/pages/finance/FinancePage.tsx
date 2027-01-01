import "../../styles/payments.css";
import {
    useCallback,
    useEffect,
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
    MenuItem,
    Paper,
    TextField,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    Typography,
    IconButton,
} from "@mui/material";

import {
    AccountBalanceOutlined,
    AccountBalanceWalletOutlined,
    AddRounded,
    PaymentsOutlined,
    PhoneAndroidOutlined,
    ReceiptLongOutlined,
    RefreshRounded,
    SaveRounded,
    SouthWestRounded,
    SwapHorizRounded,
} from "@mui/icons-material";

/* SPECTRA FINANCE KPI CLASS LEAK FIX V1
   Payment-style KPI class was removed from Finance account containers.
   Accounts layout intentionally uses its original Finance presentation.
*/
import DashboardLayout
    from "../../components/layout/DashboardLayout";

import DashboardHeader
    from "../dashboard/DashboardHeader";

import DashboardSidebar
    from "../dashboard/DashboardSidebar";

import FinanceService
    from "../../services/FinanceService";


import {
    useAuth,
} from "../../auth/AuthContext";
import VisibilityOutlined from "@mui/icons-material/VisibilityOutlined";


const EMPTY_SUMMARY = {

    cash_balance:
        0,

    bank_balance:
        0,

    mobile_banking_balance:
        0,

    cheque_in_hand:
        0,

    cheque_deposited_pending:
        0,

    total_available:
        0,
};


const EMPTY_ACCOUNTS = {

    cash: {
        type:
            "Cash",

        balance:
            0,
    },

    banks:
        [],

    mobile_banking:
        [],
};


function formatMoney(
    value:
        any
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
/* SPECTRA FINANCE TAKA V1 */

/* SPECTRA FINANCE TAKA NORMAL SIZE V14 */

/* SPECTRA FINANCE TAKA VISUAL FIX V14_2 */

function FinanceTaka({
    compact = false,
}: {
    compact?: boolean;
}) {

    return (

        <Box
            component="span"
            className={
                compact
                    ? "spectra-finance-taka spectra-finance-taka--compact"
                    : "spectra-finance-taka"
            }
        >
            {"\u09F3"}
        </Box>
    );
}

function getErrorMessage(
    error:
        any
) {

    if (
        error
        &&
        error.message
    ) {

        return String(
            error.message
        );
    }


    return String(
        error
        ||
        "Unable to load Finance data."
    );
}


function financeTodayDate() {

    const now =
        new Date();


    const offset =
        now.getTimezoneOffset();


    return new Date(
        now.getTime()
        -
        offset * 60000
    )
        .toISOString()
        .slice(
            0,
            10
        );
}


/* SPECTRA FINANCE EXACT PAYMENT KPI V14 */

function KpiCard(
    props:
        any
) {

    const toneClass =
        props.title === "Cash Balance"
            ? "spectra-finance-kpi-cash"
            : props.title === "Bank Balance"
                ? "spectra-finance-kpi-bank"
                : props.title === "Mobile Banking"
                    ? "spectra-finance-kpi-mobile"
                    : props.title === "Pending Cheques"
                        ? "spectra-finance-kpi-cheque"
                        : "spectra-finance-kpi-total";

    return (

        <Paper
            elevation={0}
            className={
                `spectra-payment-kpi spectra-finance-payment-kpi ${toneClass}`
            }
        >

            <Box className="spectra-payment-kpi-icon">
                {props.icon}
            </Box>

            <Box className="spectra-payment-kpi-copy">

                <Typography>
                    {props.title}
                </Typography>

                <strong className="spectra-finance-money-inline">
                    <FinanceTaka compact />
                    {formatMoney(props.value)}
                </strong>

                {
                    props.subtitle
                        ? (
                            <span className="spectra-finance-kpi-subtitle">
                                {props.subtitle}
                            </span>
                        )
                        : null
                }

            </Box>

        </Paper>
    );
}

export default function FinancePage() {

    const {
        user,
    } =
        useAuth();

    const [
        summary,
        setSummary,
    ] =
        useState(
            EMPTY_SUMMARY
        );


    const [
        accounts,
        setAccounts,
    ] =
        useState(
            EMPTY_ACCOUNTS
        );


    const [
        transactions,
        setTransactions,
    ] =
        useState(
            []
        );


    const [
        cheques,
        setCheques,
    ] =
        useState(
            []
        );


    const [
        loading,
        setLoading,
    ] =
        useState(
            true
        );


    const [
        error,
        setError,
    ] =
        useState(
            ""
        );


    /* SPECTRA FINANCE ACCOUNT UI STATE */

    const [
        success,
        setSuccess,
    ] =
        useState(
            ""
        );


    const [
        saving,
        setSaving,
    ] =
        useState(
            false
        );


    const [
        bankOpen,
        setBankOpen,
    ] =
        useState(
            false
        );


    /* SPECTRA BANK DIALOG ERROR STATE */

    const [
        bankDialogError,
        setBankDialogError,
    ] =
        useState(
            ""
        );


    const [
        mobileOpen,
        setMobileOpen,
    ] =
        useState(
            false
        );


    const [
        bankForm,
        setBankForm,
    ] =
        useState({
            bank_name:
                "",

            branch:
                "",

            account_name:
                "",

            account_number:
                "",

            opening_balance:
                "",
        });


    const [
        mobileForm,
        setMobileForm,
    ] =
        useState({
            provider:
                "",

            account_name:
                "",

            account_number:
                "",

            opening_balance:
                "",
        });


    /* =====================================================
       SPECTRA FINANCE ACCOUNT EDIT / DEACTIVATE UI
    ===================================================== */

    const [
        bankEditId,
        setBankEditId,
    ] =
        useState<number | null>(
            null
        );


    const [
        mobileEditId,
        setMobileEditId,
    ] =
        useState<number | null>(
            null
        );


    const [
        deactivateOpen,
        setDeactivateOpen,
    ] =
        useState(
            false
        );


    const [
        deactivateTarget,
        setDeactivateTarget,
    ] =
        useState<any>(
            null
        );


    const [
        deactivateError,
        setDeactivateError,
    ] =
        useState(
            ""
        );


    const resetBankForm =
        () => {

            setBankForm({
                bank_name:
                    "",

                branch:
                    "",

                account_name:
                    "",

                account_number:
                    "",

                opening_balance:
                    "0",
            });
        };


    const resetMobileForm =
        () => {

            setMobileForm({
                provider:
                    "",

                account_name:
                    "",

                account_number:
                    "",

                opening_balance:
                    "0",
            });
        };


    useEffect(
        () => {

            if (
                !bankOpen
            ) {

                setBankEditId(
                    null
                );

                setBankDialogError(
                    ""
                );

                resetBankForm();
            }
        },
        [
            bankOpen
        ]
    );


    useEffect(
        () => {

            if (
                !mobileOpen
            ) {

                setMobileEditId(
                    null
                );

                resetMobileForm();
            }
        },
        [
            mobileOpen
        ]
    );


    const openBankEdit =
        (
            account:
                any
        ) => {

            setError(
                ""
            );

            setSuccess(
                ""
            );

            setBankDialogError(
                ""
            );

            setBankEditId(
                Number(
                    account.id
                )
            );

            setBankForm({
                bank_name:
                    String(
                        account.bank_name
                        ||
                        ""
                    ),

                branch:
                    String(
                        account.branch
                        ||
                        ""
                    ),

                account_name:
                    String(
                        account.account_name
                        ||
                        ""
                    ),

                account_number:
                    String(
                        account.account_number
                        ||
                        ""
                    ),

                opening_balance:
                    String(
                        account.opening_balance
                        ??
                        0
                    ),
            });

            setBankOpen(
                true
            );
        };


    const openMobileEdit =
        (
            account:
                any
        ) => {

            setError(
                ""
            );

            setSuccess(
                ""
            );

            setMobileEditId(
                Number(
                    account.id
                )
            );

            setMobileForm({
                provider:
                    String(
                        account.provider
                        ||
                        ""
                    ),

                account_name:
                    String(
                        account.account_name
                        ||
                        ""
                    ),

                account_number:
                    String(
                        account.account_number
                        ||
                        ""
                    ),

                opening_balance:
                    String(
                        account.opening_balance
                        ??
                        0
                    ),
            });

            setMobileOpen(
                true
            );
        };


    const openAccountDeactivate =
        (
            type:
                "Bank"
                |
                "Mobile Banking",

            account:
                any
        ) => {

            setError(
                ""
            );

            setSuccess(
                ""
            );

            setDeactivateError(
                ""
            );

            setDeactivateTarget({
                type,
                account,
            });

            setDeactivateOpen(
                true
            );
        };


    const closeAccountDeactivate =
        () => {

            if (
                saving
            ) {
                return;
            }

            setDeactivateOpen(
                false
            );

            setDeactivateTarget(
                null
            );

            setDeactivateError(
                ""
            );
        };


    const confirmAccountDeactivate =
        async () => {

            if (
                !deactivateTarget
            ) {
                return;
            }


            const type =
                deactivateTarget.type;

            const account =
                deactivateTarget.account;

            const currentBalance =
                Number(
                    account?.balance
                    ||
                    0
                );


            if (
                Math.abs(
                    currentBalance
                )
                >
                0.0001
            ) {

                setDeactivateError(
                    `Account balance must be zero before deactivation. Current balance: ${currentBalance.toFixed(2)}`
                );

                return;
            }


            setSaving(
                true
            );

            setDeactivateError(
                ""
            );

            setError(
                ""
            );

            setSuccess(
                ""
            );


            try {

                const financeApi =
                    (window as any)
                        ?.api
                        ?.finance;


                const methodName =
                    type ===
                        "Bank"
                        ? "deactivateBankAccount"
                        : "deactivateMobileBankingAccount";


                if (
                    !financeApi
                    ||
                    typeof financeApi[
                        methodName
                    ] !==
                    "function"
                ) {

                    throw new Error(
                        "Finance Account API is not loaded in the current Electron session. Fully restart Spectra ERP."
                    );
                }


                if (
                    type ===
                    "Bank"
                ) {

                    await FinanceService
                        .deactivateBankAccount({
                            id:
                                Number(
                                    account.id
                                ),
                        });

                } else {

                    await FinanceService
                        .deactivateMobileBankingAccount({
                            id:
                                Number(
                                    account.id
                                ),
                        });
                }


                const label =
                    type ===
                        "Bank"
                        ? String(
                            account.bank_name
                            ||
                            "Bank Account"
                        )
                        : String(
                            account.provider
                            ||
                            "Mobile Banking Account"
                        );


                setDeactivateOpen(
                    false
                );

                setDeactivateTarget(
                    null
                );

                setSuccess(
                    `${label} deactivated successfully.`
                );


                await load();
            }
            catch (
                nextError:
                    any
            ) {

                setDeactivateError(
                    getErrorMessage(
                        nextError
                    )
                );
            }
            finally {

                setSaving(
                    false
                );
            }
        };


    /* =====================================================
       ACCOUNT SAVE HANDLERS
    ===================================================== */

    const saveBankAccount =
        async () => {

            setError(
                ""
            );

            setBankDialogError(
                ""
            );

            setSuccess(
                ""
            );

            setSaving(
                true
            );


            try {

                const editMode =
                    bankEditId !==
                    null;

                const financeApi =
                    (window as any)
                        ?.api
                        ?.finance;

                const methodName =
                    editMode
                        ? "updateBankAccount"
                        : "createBankAccount";


                if (
                    !financeApi
                    ||
                    typeof financeApi[
                        methodName
                    ] !==
                    "function"
                ) {

                    throw new Error(
                        "Finance Bank API is not loaded in the current Electron session. Fully restart Spectra ERP."
                    );
                }


                const payload = {

                    bank_name:
                        bankForm
                            .bank_name
                            .trim(),

                    branch:
                        bankForm
                            .branch
                            .trim(),

                    account_name:
                        bankForm
                            .account_name
                            .trim(),

                    account_number:
                        bankForm
                            .account_number
                            .trim(),
                };


                if (
                    editMode
                ) {

                    await FinanceService
                        .updateBankAccount({
                            id:
                                bankEditId,

                            ...payload,
                        });

                } else {

                    await FinanceService
                        .createBankAccount({
                            ...payload,

                            opening_balance:
                                Number(
                                    bankForm
                                        .opening_balance
                                    ||
                                    0
                                ),
                        });
                }


                setBankOpen(
                    false
                );

                setSuccess(
                    editMode
                        ? "Bank Account updated successfully."
                        : "Bank Account created successfully."
                );


                await load();
            }
            catch (
                nextError:
                    any
            ) {

                const message =
                    getErrorMessage(
                        nextError
                    );

                setError(
                    message
                );

                setBankDialogError(
                    message
                );
            }
            finally {

                setSaving(
                    false
                );
            }
        };


    const saveMobileAccount =
        async () => {

            setError(
                ""
            );

            setSuccess(
                ""
            );

            setSaving(
                true
            );


            try {

                const editMode =
                    mobileEditId !==
                    null;

                const financeApi =
                    (window as any)
                        ?.api
                        ?.finance;

                const methodName =
                    editMode
                        ? "updateMobileBankingAccount"
                        : "createMobileBankingAccount";


                if (
                    !financeApi
                    ||
                    typeof financeApi[
                        methodName
                    ] !==
                    "function"
                ) {

                    throw new Error(
                        "Finance Mobile Banking API is not loaded in the current Electron session. Fully restart Spectra ERP."
                    );
                }


                const payload = {

                    provider:
                        mobileForm
                            .provider
                            .trim(),

                    account_name:
                        mobileForm
                            .account_name
                            .trim(),

                    account_number:
                        mobileForm
                            .account_number
                            .trim(),
                };


                if (
                    editMode
                ) {

                    await FinanceService
                        .updateMobileBankingAccount({
                            id:
                                mobileEditId,

                            ...payload,
                        });

                } else {

                    await FinanceService
                        .createMobileBankingAccount({
                            ...payload,

                            opening_balance:
                                Number(
                                    mobileForm
                                        .opening_balance
                                    ||
                                    0
                                ),
                        });
                }


                setMobileOpen(
                    false
                );

                setSuccess(
                    editMode
                        ? "Mobile Banking Account updated successfully."
                        : "Mobile Banking Account created successfully."
                );


                await load();
            }
            catch (
                nextError:
                    any
            ) {

                setError(
                    getErrorMessage(
                        nextError
                    )
                );
            }
            finally {

                setSaving(
                    false
                );
            }
        };


    /* SPECTRA FINANCE MOVEMENT UI STATE */

    const [
        transferOpen,
        setTransferOpen,
    ] =
        useState(
            false
        );


    const [
        withdrawOpen,
        setWithdrawOpen,
    ] =
        useState(
            false
        );


    const [
        movementDialogError,
        setMovementDialogError,
    ] =
        useState(
            ""
        );


    const [
        transferForm,
        setTransferForm,
    ] =
        useState({
            from:
                "",

            to:
                "",

            amount:
                "",

            transaction_date:
                financeTodayDate(),

            note:
                "",
        });


    const [
        withdrawForm,
        setWithdrawForm,
    ] =
        useState({
            from:
                "",

            amount:
                "",

            transaction_date:
                financeTodayDate(),

            note:
                "",
        });


    /* ==========================================================
       SPECTRA FINANCE BOUNCE CONFIRM STATE
    ========================================================== */

    const [
        bounceDialogOpen,
        setBounceDialogOpen,
    ] =
        useState(
            false
        );


    const [
        bounceTarget,
        setBounceTarget,
    ] =
        useState<any>(
            null
        );


    const [
        bounceSaving,
        setBounceSaving,
    ] =
        useState(
            false
        );


    const [
        bounceError,
        setBounceError,
    ] =
        useState(
            ""
        );


    /* SPECTRA FINANCE CHEQUE SETTLEMENT STATE */

    const [
        chequeDialogOpen,
        setChequeDialogOpen,
    ] =
        useState(
            false
        );


    const [
        chequeTarget,
        setChequeTarget,
    ] =
        useState<any>(
            null
        );


    const [
        chequeAction,
        setChequeAction,
    ] =
        useState(
            ""
        );


    const [
        chequeBankId,
        setChequeBankId,
    ] =
        useState(
            ""
        );


    const [
        chequeDestination,
        setChequeDestination,
    ] =
        useState(
            "Bank"
        );


    const [
        chequeNote,
        setChequeNote,
    ] =
        useState(
            ""
        );


    const [
        chequeActionError,
        setChequeActionError,
    ] =
        useState(
            ""
        );


    /* SPECTRA FINANCE CHEQUE VIEW DETAILS V2 */

    const [
        chequeViewOpen,
        setChequeViewOpen,
    ] =
        useState(
            false
        );


    const [
        chequeViewTarget,
        setChequeViewTarget,
    ] =
        useState<any>(
            null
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

                    const results =
                        await Promise.all([
                            FinanceService
                                .summary(),

                            FinanceService
                                .accounts(),

                            FinanceService
                                .transactions(
                                    100
                                ),

                            FinanceService
                                .cheques(),
                        ]);


                    setSummary(
                        results[0]
                        ||
                        EMPTY_SUMMARY
                    );


                    setAccounts(
                        results[1]
                        ||
                        EMPTY_ACCOUNTS
                    );


                    setTransactions(
                        Array.isArray(
                            results[2]
                        )
                            ? results[2]
                            : []
                    );


                    setCheques(
                        Array.isArray(
                            results[3]
                        )
                            ? results[3]
                            : []
                    );
                }
                catch (
                    nextError
                ) {

                    setError(
                        getErrorMessage(
                            nextError
                        )
                    );
                }
                finally {

                    setLoading(
                        false
                    );
                }
            },
            []
        );


    useEffect(
        () => {

            void load();
        },
        [
            load,
        ]
    );


    const banks =
        Array.isArray(
            accounts.banks
        )
            ? accounts.banks
            : [];


    const mobileAccounts =
        Array.isArray(
            accounts.mobile_banking
        )
            ? accounts.mobile_banking
            : [];


    const pendingCheque =
        Number(
            summary.cheque_in_hand
            ||
            0
        )
        +
        Number(
            summary.cheque_deposited_pending
            ||
            0
        );


    /* SPECTRA FINANCE TRANSFER WITHDRAW LOGIC */

    const movementAccounts = [

        {
            key:
                "Cash",

            type:
                "Cash",

            id:
                null,

            label:
                "Cash - Main Cash",

            balance:
                Number(
                    accounts.cash
                        ?.balance
                    ||
                    0
                ),
        },


        ...banks.map(
            (
                account:
                    any
            ) => ({

                key:
                    `Bank:${account.id}`,

                type:
                    "Bank",

                id:
                    Number(
                        account.id
                    ),

                label:
                    `${
                        account.bank_name
                    } - ${
                        account.account_name
                    } (${
                        account.account_number
                    })`,

                balance:
                    Number(
                        account.balance
                        ||
                        0
                    ),
            })
        ),


        ...mobileAccounts.map(
            (
                account:
                    any
            ) => ({

                key:
                    `Mobile Banking:${account.id}`,

                type:
                    "Mobile Banking",

                id:
                    Number(
                        account.id
                    ),

                label:
                    `${
                        account.provider
                    } - ${
                        account.account_name
                    } (${
                        account.account_number
                    })`,

                balance:
                    Number(
                        account.balance
                        ||
                        0
                    ),
            })
        ),
    ];


    const withdrawalAccounts =
        movementAccounts.filter(
            (
                account:
                    any
            ) =>
                account.type !==
                "Cash"
        );


    const movementCreatedBy =
        user?.id
            ? Number(
                user.id
            )
            : null;


    const saveTransfer =
        async () => {

            setError(
                ""
            );

            setSuccess(
                ""
            );

            setMovementDialogError(
                ""
            );


            const fromAccount =
                movementAccounts.find(
                    (
                        account:
                            any
                    ) =>
                        account.key ===
                        transferForm.from
                );


            const toAccount =
                movementAccounts.find(
                    (
                        account:
                            any
                    ) =>
                        account.key ===
                        transferForm.to
                );


            if (!fromAccount) {

                setMovementDialogError(
                    "Source Account is required."
                );

                return;
            }


            if (!toAccount) {

                setMovementDialogError(
                    "Destination Account is required."
                );

                return;
            }


            if (
                fromAccount.key ===
                toAccount.key
            ) {

                setMovementDialogError(
                    "Source and Destination Account cannot be the same."
                );

                return;
            }


            const amount =
                Number(
                    transferForm.amount
                );


            if (
                !Number.isFinite(
                    amount
                )
                ||
                amount <= 0
            ) {

                setMovementDialogError(
                    "Amount must be greater than zero."
                );

                return;
            }


            if (
                Number(
                    fromAccount.balance
                )
                +
                0.0001
                <
                amount
            ) {

                setMovementDialogError(
                    "Insufficient balance in the Source Account."
                );

                return;
            }


            setSaving(
                true
            );


            try {

                await FinanceService
                    .transfer({

                        transaction_date:
                            transferForm
                                .transaction_date,

                        from_account_type:
                            fromAccount.type,

                        from_account_id:
                            fromAccount.id,

                        to_account_type:
                            toAccount.type,

                        to_account_id:
                            toAccount.id,

                        amount:
                            amount,

                        note:
                            transferForm
                                .note
                                .trim()
                            ||
                            null,

                        created_by:
                            movementCreatedBy,
                    });


                setTransferOpen(
                    false
                );


                setTransferForm({
                    from:
                        "",

                    to:
                        "",

                    amount:
                        "",

                    transaction_date:
                        financeTodayDate(),

                    note:
                        "",
                });


                setSuccess(
                    "Transfer completed successfully."
                );


                await load();
            }
            catch (
                nextError:
                    any
            ) {

                const message =
                    getErrorMessage(
                        nextError
                    );


                setError(
                    message
                );

                setMovementDialogError(
                    message
                );
            }
            finally {

                setSaving(
                    false
                );
            }
        };


    const saveWithdraw =
        async () => {

            setError(
                ""
            );

            setSuccess(
                ""
            );

            setMovementDialogError(
                ""
            );


            const fromAccount =
                withdrawalAccounts.find(
                    (
                        account:
                            any
                    ) =>
                        account.key ===
                        withdrawForm.from
                );


            if (!fromAccount) {

                setMovementDialogError(
                    "Source Account is required."
                );

                return;
            }


            const amount =
                Number(
                    withdrawForm.amount
                );


            if (
                !Number.isFinite(
                    amount
                )
                ||
                amount <= 0
            ) {

                setMovementDialogError(
                    "Amount must be greater than zero."
                );

                return;
            }


            if (
                Number(
                    fromAccount.balance
                )
                +
                0.0001
                <
                amount
            ) {

                setMovementDialogError(
                    "Insufficient balance for Withdrawal."
                );

                return;
            }


            setSaving(
                true
            );


            try {

                await FinanceService
                    .withdraw({

                        transaction_date:
                            withdrawForm
                                .transaction_date,

                        from_account_type:
                            fromAccount.type,

                        from_account_id:
                            fromAccount.id,

                        amount:
                            amount,

                        note:
                            withdrawForm
                                .note
                                .trim()
                            ||
                            null,

                        created_by:
                            movementCreatedBy,
                    });


                setWithdrawOpen(
                    false
                );


                setWithdrawForm({
                    from:
                        "",

                    amount:
                        "",

                    transaction_date:
                        financeTodayDate(),

                    note:
                        "",
                });


                setSuccess(
                    "Withdrawal completed successfully."
                );


                await load();
            }
            catch (
                nextError:
                    any
            ) {

                const message =
                    getErrorMessage(
                        nextError
                    );


                setError(
                    message
                );

                setMovementDialogError(
                    message
                );
            }
            finally {

                setSaving(
                    false
                );
            }
        };


    /* SPECTRA FINANCE CHEQUE SETTLEMENT LOGIC */

    const openBounceDialog =
        (
            cheque:
                any
        ) => {

            const status =
                String(
                    cheque
                        ?.cheque_status
                    ||
                    "Received"
                );


            if (
                status !==
                    "Received"
                &&
                status !==
                    "Deposited"
            ) {

                setError(
                    status ===
                        "Cleared"
                        ? "A cleared cheque cannot be bounced."
                        : "This cheque cannot be bounced."
                );

                return;
            }


            const paymentId =
                Number(
                    cheque?.id
                );


            if (
                !Number.isInteger(
                    paymentId
                )
                ||
                paymentId <= 0
            ) {

                setError(
                    "Invalid Cheque Payment."
                );

                return;
            }


            setError(
                ""
            );

            setSuccess(
                ""
            );

            setBounceError(
                ""
            );

            setBounceTarget(
                cheque
            );

            setBounceDialogOpen(
                true
            );
        };


    const closeBounceDialog =
        () => {

            if (
                bounceSaving
            ) {
                return;
            }


            setBounceDialogOpen(
                false
            );

            setBounceTarget(
                null
            );

            setBounceError(
                ""
            );
        };


    const confirmBounceCheque =
        async () => {

            if (
                !bounceTarget
            ) {

                setBounceError(
                    "Cheque Payment was not found."
                );

                return;
            }


            const paymentId =
                Number(
                    bounceTarget.id
                );


            if (
                !Number.isInteger(
                    paymentId
                )
                ||
                paymentId <= 0
            ) {

                setBounceError(
                    "Invalid Cheque Payment."
                );

                return;
            }


            const status =
                String(
                    bounceTarget
                        ?.cheque_status
                    ||
                    "Received"
                );


            if (
                status !==
                    "Received"
                &&
                status !==
                    "Deposited"
            ) {

                setBounceError(
                    status ===
                        "Cleared"
                        ? "A cleared cheque cannot be bounced."
                        : "This cheque cannot be bounced."
                );

                return;
            }


            setBounceSaving(
                true
            );

            setBounceError(
                ""
            );

            setError(
                ""
            );

            setSuccess(
                ""
            );


            try {

                await FinanceService
                    .chequeBounce({

                        payment_id:
                            paymentId,

                        transaction_date:
                            financeTodayDate(),

                        note:
                            "Cheque bounced from Finance register",
                    });


                const chequeLabel =
                    bounceTarget
                        ?.cheque_number
                        ? `Cheque ${bounceTarget.cheque_number}`
                        : `Cheque #${paymentId}`;


                setBounceDialogOpen(
                    false
                );

                setBounceTarget(
                    null
                );

                setBounceError(
                    ""
                );


                setSuccess(
                    `${chequeLabel} bounced successfully. Invoice balance recalculated.`
                );


                await load();

            }
            catch (
                error:
                    any
            ) {

                setBounceError(
                    String(
                        error?.message
                        ||
                        "Failed to bounce cheque."
                    )
                );
            }
            finally {

                setBounceSaving(
                    false
                );
            }
        };


    const openChequeSettlement =
        (
            cheque:
                any,

            action:
                string
        ) => {

            const status =
                String(
                    cheque.cheque_status
                    ||
                    "Received"
                );


            setError(
                ""
            );

            setSuccess(
                ""
            );

            setChequeActionError(
                ""
            );

            setChequeTarget(
                cheque
            );

            setChequeAction(
                action
            );

            setChequeNote(
                ""
            );


            if (
                action ===
                "deposit"
            ) {

                setChequeDestination(
                    "Bank"
                );


                setChequeBankId(
                    banks.length
                        ? String(
                            banks[0].id
                        )
                        : ""
                );
            }
            else {

                if (
                    status ===
                    "Deposited"
                ) {

                    setChequeDestination(
                        "Bank"
                    );


                    setChequeBankId(
                        cheque
                            .cheque_deposit_bank_account_id
                            ? String(
                                cheque
                                    .cheque_deposit_bank_account_id
                            )
                            : ""
                    );
                }
                else {

                    setChequeDestination(
                        banks.length
                            ? "Bank"
                            : "Cash"
                    );


                    setChequeBankId(
                        banks.length
                            ? String(
                                banks[0].id
                            )
                            : ""
                    );
                }
            }


            setChequeDialogOpen(
                true
            );
        };


    const closeChequeSettlement =
        () => {

            if (saving) {
                return;
            }


            setChequeDialogOpen(
                false
            );

            setChequeTarget(
                null
            );

            setChequeAction(
                ""
            );

            setChequeActionError(
                ""
            );

            setChequeNote(
                ""
            );
        };


    const saveChequeSettlement =
        async () => {

            if (!chequeTarget) {

                setChequeActionError(
                    "Cheque Payment was not found."
                );

                return;
            }


            const paymentId =
                Number(
                    chequeTarget.id
                );


            if (
                !Number.isInteger(
                    paymentId
                )
                ||
                paymentId <= 0
            ) {

                setChequeActionError(
                    "Invalid Cheque Payment."
                );

                return;
            }


            setError(
                ""
            );

            setSuccess(
                ""
            );

            setChequeActionError(
                ""
            );


            if (
                chequeAction ===
                "deposit"
            ) {

                const bankId =
                    Number(
                        chequeBankId
                    );


                if (
                    !Number.isInteger(
                        bankId
                    )
                    ||
                    bankId <= 0
                ) {

                    setChequeActionError(
                        "Select a Bank Account for Deposit."
                    );

                    return;
                }


                setSaving(
                    true
                );


                try {

                    await FinanceService
                        .chequeDeposit({

                            payment_id:
                                paymentId,

                            bank_account_id:
                                bankId,

                            note:
                                chequeNote
                                    .trim()
                                ||
                                null,
                        });


                    setChequeDialogOpen(
                        false
                    );

                    setChequeTarget(
                        null
                    );

                    setChequeAction(
                        ""
                    );

                    setChequeNote(
                        ""
                    );


                    setSuccess(
                        "Cheque deposited successfully."
                    );


                    await load();
                }
                catch (
                    nextError:
                        any
                ) {

                    const message =
                        getErrorMessage(
                            nextError
                        );


                    setError(
                        message
                    );

                    setChequeActionError(
                        message
                    );
                }
                finally {

                    setSaving(
                        false
                    );
                }


                return;
            }


            if (
                chequeAction ===
                "clear"
            ) {

                const status =
                    String(
                        chequeTarget
                            .cheque_status
                        ||
                        "Received"
                    );


                let destination =
                    chequeDestination;


                let bankId:
                    number | null =
                        null;


                if (
                    status ===
                    "Deposited"
                ) {

                    destination =
                        "Bank";
                }


                if (
                    destination ===
                    "Bank"
                ) {

                    bankId =
                        Number(
                            chequeBankId
                        );


                    if (
                        !Number.isInteger(
                            bankId
                        )
                        ||
                        bankId <= 0
                    ) {

                        setChequeActionError(
                            "Select the Bank Account where the Cheque will be cleared."
                        );

                        return;
                    }
                }


                setSaving(
                    true
                );


                try {

                    await FinanceService
                        .chequeClear({

                            payment_id:
                                paymentId,

                            transaction_date:
                                financeTodayDate(),

                            destination:
                                destination,

                            bank_account_id:
                                bankId,

                            note:
                                chequeNote
                                    .trim()
                                ||
                                null,

                            created_by:
                                movementCreatedBy,
                        });


                    setChequeDialogOpen(
                        false
                    );

                    setChequeTarget(
                        null
                    );

                    setChequeAction(
                        ""
                    );

                    setChequeNote(
                        ""
                    );


                    setSuccess(
                        destination ===
                            "Bank"
                            ? "Cheque cleared to Bank successfully."
                            : "Cheque cleared to Cash successfully."
                    );


                    await load();
                }
                catch (
                    nextError:
                        any
                ) {

                    const message =
                        getErrorMessage(
                            nextError
                        );


                    setError(
                        message
                    );

                    setChequeActionError(
                        message
                    );
                }
                finally {

                    setSaving(
                        false
                    );
                }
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
                className="spectra-finance-page"
                sx={{
                    pb:
                        6,
                }}
            >

                {/* =================================================
                    PAGE HEADER
                ================================================= */}

                <Box
                    sx={{
                        display:
                            "flex",

                        alignItems:
                            "flex-end",

                        justifyContent:
                            "space-between",

                        gap:
                            2,

                        flexWrap:
                            "wrap",
                    }}
                >

                    <Box>

                        <Typography
                            sx={{
                                color:
                                    "#F97316",

                                fontSize:
                                    10,

                                fontWeight:
                                    750,

                                letterSpacing:
                                    0.6,

                                textTransform:
                                    "uppercase",
                            }}
                        >
                            Finance Management
                        </Typography>


                        <Typography
                            component="h1"
                            sx={{
                                mt:
                                    0.6,

                                color:
                                    "#F8FAFC",

                                fontSize:
                                    28,

                                fontWeight:
                                    700,

                                lineHeight:
                                    1.1,
                            }}
                        >
                            Finance
                        </Typography>


                        <Typography
                            sx={{
                                mt:
                                    0.65,

                                color:
                                    "#8793A1",

                                fontSize:
                                    12.5,
                            }}
                        >
                            Monitor cash, bank, mobile banking,
                            cheques and internal finance movements.
                        </Typography>

                    </Box>


                    {/* SPECTRA FINANCE ACCOUNT ACTION BUTTONS */}

                    <Box
                        sx={{
                            display:
                                "flex",

                            alignItems:
                                "center",

                            gap:
                                1,

                            flexWrap:
                                "wrap",
                        }}
                    >

                        <Button
                            variant="outlined"
                            startIcon={
                                <AccountBalanceOutlined />
                            }
                            onClick={() => {

                                setError(
                                    ""
                                );

                                setSuccess(
                                    ""
                                );

                                setBankDialogError(
                                    ""
                                );

                                setBankOpen(
                                    true
                                );
                            }}
                        >
                            Add Bank
                        </Button>


                        <Button
                            variant="outlined"
                            startIcon={
                                <PhoneAndroidOutlined />
                            }
                            onClick={() => {

                                setError(
                                    ""
                                );

                                setSuccess(
                                    ""
                                );

                                setMobileOpen(
                                    true
                                );
                            }}
                        >
                            Add Mobile
                        </Button>


                        


                                                {/* SPECTRA FINANCE TRANSFER WITHDRAW BUTTONS */}

                        <Button
                            variant="contained"
                            startIcon={
                                <SwapHorizRounded />
                            }
                            disabled={
                                movementAccounts.length <
                                2
                            }
                            onClick={() => {

                                setError(
                                    ""
                                );

                                setSuccess(
                                    ""
                                );

                                setMovementDialogError(
                                    ""
                                );

                                setTransferOpen(
                                    true
                                );
                            }}
                            sx={{
                                color:
                                    "#0B1016",

                                background:
                                    "#F97316",

                                "&:hover": {
                                    background:
                                        "#FB923C",
                                },
                            }}
                        >
                            Transfer
                        </Button>


                        <Button
                            variant="outlined"
                            startIcon={
                                <SouthWestRounded />
                            }
                            disabled={
                                withdrawalAccounts.length ===
                                0
                            }
                            onClick={() => {

                                setError(
                                    ""
                                );

                                setSuccess(
                                    ""
                                );

                                setMovementDialogError(
                                    ""
                                );

                                setWithdrawOpen(
                                    true
                                );
                            }}
                        >
                            Withdraw
                        </Button>


<Button
                            variant="outlined"
                            startIcon={
                                <RefreshRounded />
                            }
                            disabled={
                                loading
                            }
                            onClick={() =>
                                void load()
                            }
                            sx={{
                                minWidth:
                                    110,
                            }}
                        >
                            Refresh
                        </Button>

                    </Box>

                </Box>


                {
                    error
                    ? (
                        <Alert
                            severity="error"
                            sx={{
                                mt:
                                    2,
                            }}
                        >
                            {error}
                        </Alert>
                    )
                    : null
                }


                {/* SPECTRA FINANCE SUCCESS ALERT */}

                {
                    success
                    ? (
                        <Alert
                            severity="success"
                            sx={{
                                mt:
                                    2,
                            }}
                        >
                            {success}
                        </Alert>
                    )
                    : null
                }


                {/* =================================================
                    KPI
                ================================================= */}

                <Box
                    sx={{
                        mt:
                            2.4,

                        display:
                            "grid",

                        gridTemplateColumns:
                            "repeat(5,minmax(0,1fr))",

                        gap:
                            1.25,

                        "@media (max-width: 1350px)": {
                            gridTemplateColumns:
                                "repeat(3,minmax(0,1fr))",
                        },

                        "@media (max-width: 900px)": {
                            gridTemplateColumns:
                                "repeat(2,minmax(0,1fr))",
                        },
                    }}
                >

                    <KpiCard
                        title="Cash Balance"
                        value={
                            summary.cash_balance
                        }
                        accent="#F97316"
                        icon={
                            <PaymentsOutlined />
                        }
                        subtitle="Live Cash"
                    />


                    <KpiCard
                        title="Bank Balance"
                        value={
                            summary.bank_balance
                        }
                        accent="#60A5FA"
                        icon={
                            <AccountBalanceOutlined />
                        }
                        subtitle={`${banks.length} account(s)`}
                    />


                    <KpiCard
                        title="Mobile Banking"
                        value={
                            summary.mobile_banking_balance
                        }
                        accent="#22D3EE"
                        icon={
                            <PhoneAndroidOutlined />
                        }
                        subtitle={`${mobileAccounts.length} account(s)`}
                    />


                    <KpiCard
                        title="Pending Cheques"
                        value={
                            pendingCheque
                        }
                        accent="#A78BFA"
                        icon={
                            <ReceiptLongOutlined />
                        }
                    />


                    <KpiCard
                        title="Total Available"
                        value={
                            summary.total_available
                        }
                        accent="#34D399"
                        icon={
                            <AccountBalanceWalletOutlined />
                        }
                        subtitle="Cash + Bank + Mobile"
                    />

                </Box>


                {
                    loading
                    ? (
                        <Box
                            sx={{
                                minHeight:
                                    280,

                                display:
                                    "grid",

                                placeItems:
                                    "center",
                            }}
                        >
                            <CircularProgress
                                size={
                                    30
                                }
                            />
                        </Box>
                    )
                    : (
                        <>

                            {/* =================================================
                                ACCOUNTS
                            ================================================= */}

                            <Paper 
                                elevation={0}
                                sx={{
                                    mt:
                                        2,

                                    p:
                                        2,

                                    border:
                                        "1px solid rgba(148,163,184,0.16)",

                                    borderRadius:
                                        "15px",

                                    background:
                                        "#111923",
                                }}
                            >

                                <Typography
                                    sx={{
                                        color:
                                            "#F1F5F9",

                                        fontSize:
                                            15,

                                        fontWeight:
                                            700,
                                    }}
                                >
                                    Accounts
                                </Typography>


                                <Typography
                                    sx={{
                                        mt:
                                            0.3,

                                        color:
                                            "#74818F",

                                        fontSize:
                                            11,
                                    }}
                                >
                                    Live account balances.
                                </Typography>


                                <Box
                                    sx={{
                                        mt:
                                            1.6,

                                        display:
                                            "grid",

                                        gridTemplateColumns:
                                            "repeat(auto-fit,minmax(230px,1fr))",

                                        gap:
                                            1.1,
                                    }}
                                >

                                    {/* CASH */}

                                    <Paper
                                        elevation={0}
                                        sx={{
                                            p:
                                                1.6,

                                            border:
                                                "1px solid rgba(249,115,22,0.30)",

                                            borderRadius:
                                                "12px",

                                            background:
                                                "#0D151E",
                                        }}
                                    >

                                        <Chip
                                            size="small"
                                            label="Cash"
                                            sx={{
                                                color:
                                                    "#F97316",

                                                border:
                                                    "1px solid rgba(249,115,22,0.35)",

                                                background:
                                                    "rgba(249,115,22,0.08)",
                                            }}
                                        />


                                        <Typography
                                            sx={{
                                                mt:
                                                    1.15,

                                                color:
                                                    "#F8FAFC",

                                                fontSize:
                                                    13.5,

                                                fontWeight:
                                                    650,
                                            }}
                                        >
                                            Main Cash
                                        </Typography>


                                        <Typography
                                            sx={{
                                                mt:
                                                    0.65,

                                                color:
                                                    "#F97316",

                                                fontSize:
                                                    19,

                                                fontWeight:
                                                    750,
                                            }}
                                        >
                                            <FinanceTaka />
                                            {
                                                formatMoney(
                                                    accounts.cash
                                                        ?.balance
                                                )
                                            }
                                        </Typography>

                                    </Paper>


                                    {/* BANK ACCOUNTS */}

                                    {
                                        banks.map(
                                            (
                                                account:
                                                    any
                                            ) => (

                                                <Paper
                                                    key={
                                                        `bank-${account.id}`
                                                    }
                                                    elevation={0}
                                                    sx={{
                                                        p:
                                                            1.6,

                                                        border:
                                                            "1px solid rgba(96,165,250,0.25)",

                                                        borderRadius:
                                                            "12px",

                                                        background:
                                                            "#0D151E",
                                                    }}
                                                >

                                                    <Chip
                                                        size="small"
                                                        label="Bank"
                                                        sx={{
                                                            color:
                                                                "#60A5FA",

                                                            border:
                                                                "1px solid rgba(96,165,250,0.30)",

                                                            background:
                                                                "rgba(96,165,250,0.07)",
                                                        }}
                                                    />


                                                    <Typography
                                                        sx={{
                                                            mt:
                                                                1.1,

                                                            color:
                                                                "#F8FAFC",

                                                            fontSize:
                                                                13.5,

                                                            fontWeight:
                                                                650,
                                                        }}
                                                    >
                                                        {
                                                            account.bank_name
                                                        }
                                                    </Typography>


                                                    <Typography
                                                        sx={{
                                                            mt:
                                                                0.25,

                                                            color:
                                                                "#8995A3",

                                                            fontSize:
                                                                10.5,
                                                        }}
                                                    >
                                                        {
                                                            account.account_name
                                                        }
                                                    </Typography>


                                                    <Typography
                                                        sx={{
                                                            mt:
                                                                0.15,

                                                            color:
                                                                "#657280",

                                                            fontSize:
                                                                10,
                                                        }}
                                                    >
                                                        {
                                                            account.account_number
                                                        }
                                                    </Typography>


                                                    <Typography
                                                        sx={{
                                                            mt:
                                                                0.7,

                                                            color:
                                                                "#60A5FA",

                                                            fontSize:
                                                                19,

                                                            fontWeight:
                                                                750,
                                                        }}
                                                    >
                                                        <FinanceTaka />
                                                        {
                                                            formatMoney(
                                                                account.balance
                                                            )
                                                        }
                                                    </Typography>


                                                    <Box
                                                        sx={{
                                                            mt:
                                                                1.15,

                                                            pt:
                                                                1,

                                                            borderTop:
                                                                "1px solid rgba(148,163,184,0.10)",

                                                            display:
                                                                "flex",

                                                            justifyContent:
                                                                "flex-end",

                                                            gap:
                                                                0.7,

                                                            flexWrap:
                                                                "wrap",
                                                        }}
                                                    >

                                                        <Button
                                                            size="small"
                                                            variant="outlined"
                                                            disabled={
                                                                saving
                                                            }
                                                            onClick={() =>
                                                                openBankEdit(
                                                                    account
                                                                )
                                                            }
                                                            sx={{
                                                                color:
                                                                    "#60A5FA",

                                                                borderColor:
                                                                    "rgba(96,165,250,0.50)",

                                                                "&:hover": {
                                                                    borderColor:
                                                                        "#60A5FA",

                                                                    background:
                                                                        "rgba(96,165,250,0.08)",
                                                                },
                                                            }}
                                                        >
                                                            Edit
                                                        </Button>


                                                        <Button
                                                            size="small"
                                                            variant="outlined"
                                                            disabled={
                                                                saving
                                                            }
                                                            onClick={() =>
                                                                openAccountDeactivate(
                                                                    "Bank",
                                                                    account
                                                                )
                                                            }
                                                            sx={{
                                                                color:
                                                                    "#F87171",

                                                                borderColor:
                                                                    "rgba(248,113,113,0.50)",

                                                                "&:hover": {
                                                                    borderColor:
                                                                        "#F87171",

                                                                    background:
                                                                        "rgba(248,113,113,0.08)",
                                                                },
                                                            }}
                                                        >
                                                            Deactivate
                                                        </Button>

                                                    </Box>


                                                </Paper>
                                            )
                                        )
                                    }


                                    {/* MOBILE */}

                                    {
                                        mobileAccounts.map(
                                            (
                                                account:
                                                    any
                                            ) => (

                                                <Paper
                                                    key={
                                                        `mobile-${account.id}`
                                                    }
                                                    elevation={0}
                                                    sx={{
                                                        p:
                                                            1.6,

                                                        border:
                                                            "1px solid rgba(34,211,238,0.25)",

                                                        borderRadius:
                                                            "12px",

                                                        background:
                                                            "#0D151E",
                                                    }}
                                                >

                                                    <Chip
                                                        size="small"
                                                        label="Mobile Banking"
                                                        sx={{
                                                            color:
                                                                "#22D3EE",

                                                            border:
                                                                "1px solid rgba(34,211,238,0.30)",

                                                            background:
                                                                "rgba(34,211,238,0.07)",
                                                        }}
                                                    />


                                                    <Typography
                                                        sx={{
                                                            mt:
                                                                1.1,

                                                            color:
                                                                "#F8FAFC",

                                                            fontSize:
                                                                13.5,

                                                            fontWeight:
                                                                650,
                                                        }}
                                                    >
                                                        {
                                                            account.provider
                                                        }
                                                    </Typography>


                                                    <Typography
                                                        sx={{
                                                            mt:
                                                                0.25,

                                                            color:
                                                                "#8995A3",

                                                            fontSize:
                                                                10.5,
                                                        }}
                                                    >
                                                        {
                                                            account.account_name
                                                        }
                                                    </Typography>


                                                    <Typography
                                                        sx={{
                                                            mt:
                                                                0.15,

                                                            color:
                                                                "#657280",

                                                            fontSize:
                                                                10,
                                                        }}
                                                    >
                                                        {
                                                            account.account_number
                                                        }
                                                    </Typography>


                                                    <Typography
                                                        sx={{
                                                            mt:
                                                                0.7,

                                                            color:
                                                                "#22D3EE",

                                                            fontSize:
                                                                19,

                                                            fontWeight:
                                                                750,
                                                        }}
                                                    >
                                                        <FinanceTaka />
                                                        {
                                                            formatMoney(
                                                                account.balance
                                                            )
                                                        }
                                                    </Typography>


                                                    <Box
                                                        sx={{
                                                            mt:
                                                                1.15,

                                                            pt:
                                                                1,

                                                            borderTop:
                                                                "1px solid rgba(148,163,184,0.10)",

                                                            display:
                                                                "flex",

                                                            justifyContent:
                                                                "flex-end",

                                                            gap:
                                                                0.7,

                                                            flexWrap:
                                                                "wrap",
                                                        }}
                                                    >

                                                        <Button
                                                            size="small"
                                                            variant="outlined"
                                                            disabled={
                                                                saving
                                                            }
                                                            onClick={() =>
                                                                openMobileEdit(
                                                                    account
                                                                )
                                                            }
                                                            sx={{
                                                                color:
                                                                    "#60A5FA",

                                                                borderColor:
                                                                    "rgba(96,165,250,0.50)",

                                                                "&:hover": {
                                                                    borderColor:
                                                                        "#60A5FA",

                                                                    background:
                                                                        "rgba(96,165,250,0.08)",
                                                                },
                                                            }}
                                                        >
                                                            Edit
                                                        </Button>


                                                        <Button
                                                            size="small"
                                                            variant="outlined"
                                                            disabled={
                                                                saving
                                                            }
                                                            onClick={() =>
                                                                openAccountDeactivate(
                                                                    "Mobile Banking",
                                                                    account
                                                                )
                                                            }
                                                            sx={{
                                                                color:
                                                                    "#F87171",

                                                                borderColor:
                                                                    "rgba(248,113,113,0.50)",

                                                                "&:hover": {
                                                                    borderColor:
                                                                        "#F87171",

                                                                    background:
                                                                        "rgba(248,113,113,0.08)",
                                                                },
                                                            }}
                                                        >
                                                            Deactivate
                                                        </Button>

                                                    </Box>


                                                </Paper>
                                            )
                                        )
                                    }

                                </Box>

                            </Paper>


                                                        {/* =================================================
                                CHEQUES
                            ================================================= */}

                            <Paper
                                elevation={0}
                                sx={{
                                    mt:
                                        2,

                                    overflow:
                                        "hidden",

                                    border:
                                        "1px solid rgba(148,163,184,0.16)",

                                    borderRadius:
                                        "15px",

                                    background:
                                        "#111923",
                                }}
                            >

                                <Box
                                    sx={{
                                        px:
                                            2,

                                        py:
                                            1.6,

                                        borderBottom:
                                            "1px solid rgba(148,163,184,0.12)",
                                    }}
                                >

                                    <Typography
                                        sx={{
                                            color:
                                                "#F1F5F9",

                                            fontSize:
                                                15,

                                            fontWeight:
                                                700,
                                        }}
                                    >
                                        Cheque Register
                                    </Typography>


                                    <Typography
                                        sx={{
                                            mt:
                                                0.25,

                                            color:
                                                "#71808E",

                                            fontSize:
                                                10.5,
                                        }}
                                    >
                                        Deposit, clear, or safely bounce cheque payments.
                                    </Typography>

                                </Box>


                                <TableContainer>

                                    <Table size="small">

                                        <TableHead>

                                            <TableRow>

                                                <TableCell>
                                                    Payment
                                                </TableCell>

                                                <TableCell>
                                                    Received
                                                </TableCell>

                                                <TableCell>
                                                    Bank
                                                </TableCell>

                                                <TableCell>
                                                    Cheque No.
                                                </TableCell>

                                                <TableCell>
                                                    Status
                                                </TableCell>

                                                <TableCell align="right">
                                                    Amount
                                                </TableCell>

                                                <TableCell align="right">
                                                    Action
                                                </TableCell>

                                            </TableRow>

                                        </TableHead>


                                        <TableBody>

                                            {
                                                cheques.length ===
                                                    0
                                                ? (
                                                    <TableRow>

                                                        <TableCell
                                                            colSpan={
                                                                7
                                                            }
                                                            align="center"
                                                            sx={{
                                                                py:
                                                                    3.5,

                                                                color:
                                                                    "#667482",
                                                            }}
                                                        >
                                                            No cheque payments yet.
                                                        </TableCell>

                                                    </TableRow>
                                                )
                                                : cheques.map(
                                                    (
                                                        cheque:
                                                            any
                                                    ) => {

                                                        const status =
                                                            String(
                                                                cheque
                                                                    .cheque_status
                                                                ||
                                                                "Received"
                                                            );


                                                        const canDeposit =
                                                            status ===
                                                            "Received";


                                                        const canClear =
                                                            status ===
                                                                "Received"
                                                            ||
                                                            status ===
                                                                "Deposited";


                                                        return (

                                                            <TableRow
                                                                key={
                                                                    cheque.id
                                                                }
                                                            >

                                                                <TableCell>
                                                                    {
                                                                        `#${cheque.id}`
                                                                    }
                                                                </TableCell>


                                                                <TableCell>
                                                                    {
                                                                        cheque.payment_date
                                                                        ||
                                                                        "?"
                                                                    }
                                                                </TableCell>


                                                                <TableCell>
                                                                    {
                                                                        cheque.cheque_bank_name
                                                                        ||
                                                                        "?"
                                                                    }
                                                                </TableCell>


                                                                <TableCell>
                                                                    {
                                                                        cheque.cheque_number
                                                                        ||
                                                                        "?"
                                                                    }
                                                                </TableCell>


                                                                <TableCell>

                                                                    <Chip
                                                                        size="small"
                                                                        label={
                                                                            status
                                                                        }
                                                                        sx={{
                                                                            color:
                                                                                status ===
                                                                                    "Cleared"
                                                                                    ? "#34D399"
                                                                                    : status ===
                                                                                        "Deposited"
                                                                                        ? "#60A5FA"
                                                                                        : status ===
                                                                                            "Bounced"
                                                                                            ? "#F87171"
                                                                                            : "#C4B5FD",

                                                                            border:
                                                                                "1px solid rgba(148,163,184,0.22)",

                                                                            background:
                                                                                "rgba(148,163,184,0.07)",
                                                                        }}
                                                                    />

                                                                </TableCell>


                                                                <TableCell
                                                                    align="right"
                                                                    sx={{
                                                                        fontWeight:
                                                                            650,
                                                                    }}
                                                                >
                                                                    {"\u09F3"}{" "}{
                                                                        formatMoney(
                                                                            cheque.amount
                                                                        )
                                                                    }
                                                                </TableCell>


                                                                <TableCell align="right">

                                                                    {
                                                                        canClear
                                                                        ? (
                                                                            <Box
                                                                                sx={{
                                                                                    display:
                                                                                        "flex",

                                                                                    justifyContent:
                                                                                        "flex-end",

                                                                                    alignItems:
                                                                                        "center",

                                                                                    flexWrap:
                                                                                        "wrap",

                                                                                    gap:
                                                                                        0.75,
                                                                                }}
                                                                            >

                                                                                {
                                                                                    canDeposit
                                                                                    ? (
                                                                                        <Button
                                                                                            size="small"
                                                                                            variant="outlined"
                                                                                            disabled={
                                                                                                banks.length ===
                                                                                                0
                                                                                            }
                                                                                            onClick={() =>
                                                                                                openChequeSettlement(
                                                                                                    cheque,
                                                                                                    "deposit"
                                                                                                )
                                                                                            }
                                                                                            sx={{
                                                                                                minWidth:
                                                                                                    68,

                                                                                                color:
                                                                                                    "#60A5FA",

                                                                                                borderColor:
                                                                                                    "rgba(96,165,250,0.55)",

                                                                                                "&:hover": {
                                                                                                    borderColor:
                                                                                                        "#60A5FA",

                                                                                                    background:
                                                                                                        "rgba(96,165,250,0.08)",
                                                                                                },
                                                                                            }}
                                                                                        >
                                                                                            Deposit
                                                                                        </Button>
                                                                                    )
                                                                                    : null
                                                                                }


                                                                                <Button
                                                                                    size="small"
                                                                                    variant="outlined"
                                                                                    onClick={() =>
                                                                                        openChequeSettlement(
                                                                                            cheque,
                                                                                            "clear"
                                                                                        )
                                                                                    }
                                                                                    sx={{
                                                                                        minWidth:
                                                                                            62,

                                                                                        color:
                                                                                            "#34D399",

                                                                                        borderColor:
                                                                                            "rgba(52,211,153,0.55)",

                                                                                        "&:hover": {
                                                                                            borderColor:
                                                                                                "#34D399",

                                                                                            background:
                                                                                                "rgba(52,211,153,0.08)",
                                                                                        },
                                                                                    }}
                                                                                >
                                                                                    Clear
                                                                                </Button>


                                                                                <Button
                                                                                    size="small"
                                                                                    variant="outlined"
                                                                                    disabled={
                                                                                        saving
                                                                                    }
                                                                                    onClick={() =>
                                                                                        openBounceDialog(cheque)
                                                                                    }
                                                                                    sx={{
                                                                                        minWidth:
                                                                                            68,

                                                                                        color:
                                                                                            "#F87171",

                                                                                        borderColor:
                                                                                            "rgba(248,113,113,0.58)",

                                                                                        "&:hover": {
                                                                                            borderColor:
                                                                                                "#F87171",

                                                                                            background:
                                                                                                "rgba(248,113,113,0.09)",
                                                                                        },
                                                                                    }}
                                                                                >
                                                                                    Bounce
                                                                                </Button>

                                                                            </Box>
                                                                        )
                                                                        : (
                                                                            <IconButton
                                                                                size="small"
                                                                                title="View Cheque Details"
                                                                                aria-label="View Cheque Details"
                                                                                onClick={() => {

                                                                                    setChequeViewTarget(
                                                                                        cheque
                                                                                    );

                                                                                    setChequeViewOpen(
                                                                                        true
                                                                                    );
                                                                                }}
                                                                                sx={{
                                                                                    width:
                                                                                        32,

                                                                                    height:
                                                                                        30,

                                                                                    color:
                                                                                        "#F97316",

                                                                                    border:
                                                                                        "1px solid rgba(249,115,22,0.58)",

                                                                                    borderRadius:
                                                                                        "8px",

                                                                                    background:
                                                                                        "rgba(249,115,22,0.035)",

                                                                                    "&:hover": {
                                                                                        color:
                                                                                            "#FB923C",

                                                                                        borderColor:
                                                                                            "#F97316",

                                                                                        background:
                                                                                            "rgba(249,115,22,0.11)",
                                                                                    },
                                                                                }}
                                                                            >
                                                                                <VisibilityOutlined
                                                                                    sx={{
                                                                                        fontSize:
                                                                                            17,
                                                                                    }}
                                                                                />
                                                                            </IconButton>
                                                                        )
                                                                    }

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


{/* =================================================
                                FINANCE MOVEMENTS
                            ================================================= */}

                            <Paper
                                elevation={0}
                                sx={{
                                    mt:
                                        2,

                                    overflow:
                                        "hidden",

                                    border:
                                        "1px solid rgba(148,163,184,0.16)",

                                    borderRadius:
                                        "15px",

                                    background:
                                        "#111923",
                                }}
                            >

                                <Box
                                    sx={{
                                        px:
                                            2,

                                        py:
                                            1.6,

                                        display:
                                            "flex",

                                        alignItems:
                                            "center",

                                        gap:
                                            1,

                                        borderBottom:
                                            "1px solid rgba(148,163,184,0.12)",
                                    }}
                                >

                                    <SwapHorizRounded
                                        sx={{
                                            color:
                                                "#F97316",
                                        }}
                                    />


                                    <Box>

                                        <Typography
                                            sx={{
                                                color:
                                                    "#F1F5F9",

                                                fontSize:
                                                    15,

                                                fontWeight:
                                                    700,
                                            }}
                                        >
                                            Finance Movements
                                        </Typography>


                                        <Typography
                                            sx={{
                                                mt:
                                                    0.2,

                                                color:
                                                    "#71808E",

                                                fontSize:
                                                    10.5,
                                            }}
                                        >
                                            Transfers, withdrawals and cheque settlements.
                                        </Typography>

                                    </Box>

                                </Box>


                                <TableContainer>

                                    <Table size="small">

                                        <TableHead>

                                            <TableRow>

                                                <TableCell>
                                                    Transaction
                                                </TableCell>

                                                <TableCell>
                                                    Date
                                                </TableCell>

                                                <TableCell>
                                                    Type
                                                </TableCell>

                                                <TableCell>
                                                    From
                                                </TableCell>

                                                <TableCell>
                                                    To
                                                </TableCell>

                                                <TableCell>
                                                    Note / Reference
                                                </TableCell>

                                                <TableCell align="right">
                                                    Amount
                                                </TableCell>

                                            </TableRow>

                                        </TableHead>


                                        <TableBody>

                                            {
                                                transactions.length ===
                                                    0
                                                ? (
                                                    <TableRow>

                                                        <TableCell
                                                            colSpan={
                                                                7
                                                            }
                                                            align="center"
                                                            sx={{
                                                                py:
                                                                    3.5,

                                                                color:
                                                                    "#667482",
                                                            }}
                                                        >
                                                            No Finance movements yet.
                                                        </TableCell>

                                                    </TableRow>
                                                )
                                                : transactions.map(
                                                    (
                                                        transaction:
                                                            any
                                                    ) => (

                                                        <TableRow
                                                            key={
                                                                transaction.id
                                                            }
                                                        >

                                                            <TableCell
                                                                sx={{
                                                                    color:
                                                                        "#F1F5F9",

                                                                    fontWeight:
                                                                        650,
                                                                }}
                                                            >
                                                                {
                                                                    transaction.transaction_number
                                                                    ||
                                                                    `FT-${transaction.id}`
                                                                }
                                                            </TableCell>

                                                            <TableCell>
                                                                {
                                                                    transaction.transaction_date
                                                                }
                                                            </TableCell>

                                                            <TableCell>

                                                                <Chip
                                                                    size="small"
                                                                    label={
                                                                        transaction.transaction_type
                                                                    }
                                                                />

                                                            </TableCell>

                                                            <TableCell>
                                                                {
                                                                    transaction.from_account_label
                                                                    ||
                                                                    transaction.from_account_type
                                                                    ||
                                                                    "-"
                                                                }
                                                            </TableCell>

                                                            <TableCell>
                                                                {
                                                                    transaction.to_account_label
                                                                    ||
                                                                    transaction.to_account_type
                                                                    ||
                                                                    "-"
                                                                }
                                                            </TableCell>

                                                            <TableCell>
                                                                {
                                                                    transaction.reference_number
                                                                    ||
                                                                    transaction.note
                                                                    ||
                                                                    "—"
                                                                }
                                                            </TableCell>

                                                            <TableCell
                                                                align="right"
                                                                sx={{
                                                                    color:
                                                                        "#F97316",

                                                                    fontWeight:
                                                                        700,
                                                                }}
                                                            >
                                                                <FinanceTaka />
                                                                {
                                                                    formatMoney(
                                                                        transaction.amount
                                                                    )
                                                                }
                                                            </TableCell>

                                                        </TableRow>
                                                    )
                                                )
                                            }

                                        </TableBody>

                                    </Table>

                                </TableContainer>

                            </Paper>

                        </>
                    )
                }

                {/* =================================================
                    SPECTRA FINANCE ACCOUNT DEACTIVATE DIALOG
                ================================================= */}

                <Dialog
                    open={
                        deactivateOpen
                    }
                    onClose={
                        saving
                            ? undefined
                            : closeAccountDeactivate
                    }
                    fullWidth
                    maxWidth="sm"
                    PaperProps={{
                        sx: {
                            borderRadius:
                                "15px",

                            border:
                                "1px solid rgba(248,113,113,0.25)",

                            background:
                                "#101923",
                        },
                    }}
                >

                    <DialogTitle>
                        Deactivate Account
                    </DialogTitle>


                    <DialogContent>

                        {
                            deactivateError
                            ? (
                                <Alert
                                    severity="error"
                                    sx={{
                                        mt:
                                            1,

                                        mb:
                                            1.5,
                                    }}
                                >
                                    {deactivateError}
                                </Alert>
                            )
                            : null
                        }


                        <Box
                            sx={{
                                mt:
                                    1,

                                p:
                                    1.5,

                                border:
                                    "1px solid rgba(148,163,184,0.15)",

                                borderRadius:
                                    "11px",

                                background:
                                    "rgba(148,163,184,0.04)",
                            }}
                        >

                            <Typography
                                sx={{
                                    color:
                                        "#F8FAFC",

                                    fontSize:
                                        14,

                                    fontWeight:
                                        700,
                                }}
                            >
                                {
                                    deactivateTarget
                                        ?.type ===
                                        "Bank"
                                        ? (
                                            `${deactivateTarget?.account?.bank_name || "Bank"} - ${deactivateTarget?.account?.account_name || ""}`
                                        )
                                        : (
                                            `${deactivateTarget?.account?.provider || "Mobile Banking"} - ${deactivateTarget?.account?.account_name || ""}`
                                        )
                                }
                            </Typography>


                            <Typography
                                sx={{
                                    mt:
                                        0.7,

                                    color:
                                        "#94A3B8",

                                    fontSize:
                                        11,
                                }}
                            >
                                Current Balance
                            </Typography>


                            <Typography
                                sx={{
                                    mt:
                                        0.2,

                                    color:
                                        "#F8FAFC",

                                    fontSize:
                                        19,

                                    fontWeight:
                                        750,
                                }}
                            >
                                <FinanceTaka />
                                {
                                    formatMoney(
                                        deactivateTarget
                                            ?.account
                                            ?.balance
                                    )
                                }
                            </Typography>

                        </Box>


                        {
                            Math.abs(
                                Number(
                                    deactivateTarget
                                        ?.account
                                        ?.balance
                                    ||
                                    0
                                )
                            ) >
                            0.0001
                            ? (
                                <Alert
                                    severity="warning"
                                    sx={{
                                        mt:
                                            1.5,
                                    }}
                                >
                                    Balance must be <FinanceTaka compact />0.00 before deactivation.
                                    Move or withdraw the remaining balance first.
                                </Alert>
                            )
                            : (
                                <Alert
                                    severity="info"
                                    sx={{
                                        mt:
                                            1.5,
                                    }}
                                >
                                    This account will no longer appear in new Transfer or Withdraw selections.
                                </Alert>
                            )
                        }


                        <Typography
                            sx={{
                                mt:
                                    1.5,

                                color:
                                    "#94A3B8",

                                fontSize:
                                    11.5,

                                lineHeight:
                                    1.6,
                            }}
                        >
                            This does not delete the account or any historical finance transactions.
                        </Typography>

                    </DialogContent>


                    <DialogActions>

                        <Button
                            variant="outlined"
                            disabled={
                                saving
                            }
                            onClick={
                                closeAccountDeactivate
                            }
                        >
                            Cancel
                        </Button>


                        <Button
                            variant="contained"
                            disabled={
                                saving
                                ||
                                !deactivateTarget
                                ||
                                Math.abs(
                                    Number(
                                        deactivateTarget
                                            ?.account
                                            ?.balance
                                        ||
                                        0
                                    )
                                ) >
                                0.0001
                            }
                            onClick={() =>
                                void confirmAccountDeactivate()
                            }
                            sx={{
                                background:
                                    "#DC2626",

                                color:
                                    "#FFFFFF",

                                "&:hover": {
                                    background:
                                        "#B91C1C",
                                },

                                "&.Mui-disabled": {
                                    background:
                                        "rgba(220,38,38,0.25)",
                                },
                            }}
                        >
                            {
                                saving
                                    ? "Deactivating..."
                                    : "Deactivate"
                            }
                        </Button>

                    </DialogActions>

                </Dialog>


                {/* =================================================
                    SPECTRA FINANCE ACCOUNT DIALOGS
                ================================================= */}

                <Dialog
                    open={
                        bankOpen
                    }
                    onClose={() => {

                        if (!saving) {

                            setBankOpen(
                                false
                            );
                        }
                    }}
                    fullWidth
                    maxWidth="sm"
                >

                    <DialogTitle>
                        {
                            bankEditId !== null
                                ? "Edit Bank Account"
                                : "Add Bank Account"
                        }
                    </DialogTitle>


                    <DialogContent>

                        {
                            bankDialogError
                            ? (
                                <Alert
                                    severity="error"
                                    sx={{
                                        mt:
                                            1,

                                        mb:
                                            1.5,
                                    }}
                                >
                                    {bankDialogError}
                                </Alert>
                            )
                            : null
                        }


                        <Box
                            sx={{
                                pt:
                                    1,

                                display:
                                    "grid",

                                gridTemplateColumns:
                                    "1fr 1fr",

                                gap:
                                    1.4,
                            }}
                        >

                            <TextField
                                label="Bank Name"
                                value={
                                    bankForm.bank_name
                                }
                                onChange={
                                    event =>
                                        setBankForm(
                                            current => ({
                                                ...current,

                                                bank_name:
                                                    event.target.value,
                                            })
                                        )
                                }
                            />


                            <TextField
                                label="Branch"
                                value={
                                    bankForm.branch
                                }
                                onChange={
                                    event =>
                                        setBankForm(
                                            current => ({
                                                ...current,

                                                branch:
                                                    event.target.value,
                                            })
                                        )
                                }
                            />


                            <TextField
                                label="Account Name"
                                value={
                                    bankForm.account_name
                                }
                                onChange={
                                    event =>
                                        setBankForm(
                                            current => ({
                                                ...current,

                                                account_name:
                                                    event.target.value,
                                            })
                                        )
                                }
                            />


                            <TextField
                                label="Account Number"
                                value={
                                    bankForm.account_number
                                }
                                onChange={
                                    event =>
                                        setBankForm(
                                            current => ({
                                                ...current,

                                                account_number:
                                                    event.target.value,
                                            })
                                        )
                                }
                            />


                            <TextField
                                placeholder="Opening Balance"
                                disabled={
                                    bankEditId !== null
                                }
                                helperText={
                                    bankEditId !== null
                                        ? "Opening Balance is locked in Edit mode."
                                        : "Initial account balance"
                                }
                                type="text"
                                value={
                                    bankForm.opening_balance
                                }
                                onChange={
                                    event =>
                                        setBankForm(
                                            current => ({
                                                ...current,

                                                opening_balance:
                                                    event.target.value,
                                            })
                                        )
                                }
                                inputProps={{
                                    inputMode:
                                        "decimal",
                                }}
                                sx={{
                                    gridColumn:
                                        "1 / -1",
                                }}
                            />

                        </Box>

                    </DialogContent>


                    <DialogActions>

                        <Button
                            disabled={
                                saving
                            }
                            onClick={() =>
                                setBankOpen(
                                    false
                                )
                            }
                        >
                            Cancel
                        </Button>


                        <Button
                            variant="contained"
                            startIcon={
                                bankEditId !== null
                                    ? <SaveRounded />
                                    : <AddRounded />
                            }
                            disabled={
                                saving
                            }
                            onClick={() =>
                                void saveBankAccount()
                            }
                            sx={{
                                background:
                                    "#F97316",

                                "&:hover": {
                                    background:
                                        "#EA580C",
                                },
                            }}
                        >
                            {
                                saving
                                    ? "Saving..."
                                    : bankEditId !== null
                                        ? "Save Changes"
                                        : "Add Bank Account"
                            }
                        </Button>

                    </DialogActions>

                </Dialog>


                <Dialog
                    open={
                        mobileOpen
                    }
                    onClose={() => {

                        if (!saving) {

                            setMobileOpen(
                                false
                            );
                        }
                    }}
                    fullWidth
                    maxWidth="sm"
                >

                    <DialogTitle>
                        {
                            mobileEditId !== null
                                ? "Edit Mobile Banking Account"
                                : "Add Mobile Banking Account"
                        }
                    </DialogTitle>


                    <DialogContent>

                        <Box
                            sx={{
                                pt:
                                    1,

                                display:
                                    "grid",

                                gridTemplateColumns:
                                    "1fr 1fr",

                                gap:
                                    1.4,
                            }}
                        >

                            <TextField
                                select
                                label="Provider"
                                value={
                                    mobileForm.provider
                                }
                                onChange={
                                    event =>
                                        setMobileForm(
                                            current => ({
                                                ...current,

                                                provider:
                                                    event.target.value,
                                            })
                                        )
                                }
                            >

                                <MenuItem value="bKash">
                                    bKash
                                </MenuItem>

                                <MenuItem value="Nagad">
                                    Nagad
                                </MenuItem>

                                <MenuItem value="Rocket">
                                    Rocket
                                </MenuItem>

                                <MenuItem value="Upay">
                                    Upay
                                </MenuItem>

                                <MenuItem value="Other">
                                    Other
                                </MenuItem>

                            </TextField>


                            <TextField
                                label="Account Name"
                                value={
                                    mobileForm.account_name
                                }
                                onChange={
                                    event =>
                                        setMobileForm(
                                            current => ({
                                                ...current,

                                                account_name:
                                                    event.target.value,
                                            })
                                        )
                                }
                            />


                            <TextField
                                label="Account Number"
                                value={
                                    mobileForm.account_number
                                }
                                onChange={
                                    event =>
                                        setMobileForm(
                                            current => ({
                                                ...current,

                                                account_number:
                                                    event.target.value,
                                            })
                                        )
                                }
                            />


                            <TextField
                                placeholder="Opening Balance"
                                disabled={
                                    mobileEditId !== null
                                }
                                helperText={
                                    mobileEditId !== null
                                        ? "Opening Balance is locked in Edit mode."
                                        : "Initial account balance"
                                }
                                type="text"
                                value={
                                    mobileForm.opening_balance
                                }
                                onChange={
                                    event =>
                                        setMobileForm(
                                            current => ({
                                                ...current,

                                                opening_balance:
                                                    event.target.value,
                                            })
                                        )
                                }
                                inputProps={{
                                    inputMode:
                                        "decimal",
                                }}
                            />

                        </Box>

                    </DialogContent>


                    <DialogActions>

                        <Button
                            disabled={
                                saving
                            }
                            onClick={() =>
                                setMobileOpen(
                                    false
                                )
                            }
                        >
                            Cancel
                        </Button>


                        <Button
                            variant="contained"
                            startIcon={
                                mobileEditId !== null
                                    ? <SaveRounded />
                                    : <AddRounded />
                            }
                            disabled={
                                saving
                            }
                            onClick={() =>
                                void saveMobileAccount()
                            }
                            sx={{
                                background:
                                    "#F97316",

                                "&:hover": {
                                    background:
                                        "#EA580C",
                                },
                            }}
                        >
                            {
                                saving
                                    ? "Saving..."
                                    : mobileEditId !== null
                                        ? "Save Changes"
                                        : "Add Mobile Account"
                            }
                        </Button>

                    </DialogActions>

                </Dialog>


                {/* =================================================
                    SPECTRA FINANCE TRANSFER WITHDRAW DIALOGS
                ================================================= */}

                <Dialog
                    open={
                        transferOpen
                    }
                    onClose={() => {

                        if (!saving) {

                            setTransferOpen(
                                false
                            );
                        }
                    }}
                    fullWidth
                    maxWidth="sm"
                >

                    <DialogTitle>
                        Transfer Funds
                    </DialogTitle>


                    <DialogContent>

                        {
                            movementDialogError
                            ? (
                                <Alert
                                    severity="error"
                                    sx={{
                                        mt:
                                            1,

                                        mb:
                                            1.5,
                                    }}
                                >
                                    {movementDialogError}
                                </Alert>
                            )
                            : null
                        }


                        <Box
                            sx={{
                                pt:
                                    1,

                                display:
                                    "grid",

                                gridTemplateColumns:
                                    "1fr 1fr",

                                gap:
                                    1.4,
                            }}
                        >

                            <TextField
                                select
                                label="From Account"
                                value={
                                    transferForm.from
                                }
                                onChange={
                                    event =>
                                        setTransferForm(
                                            current => ({
                                                ...current,

                                                from:
                                                    event.target.value,
                                            })
                                        )
                                }
                            >

                                {
                                    movementAccounts.map(
                                        (
                                            account:
                                                any
                                        ) => (

                                            <MenuItem
                                                key={
                                                    account.key
                                                }
                                                value={
                                                    account.key
                                                }
                                            >
                                                {
                                                    account.label
                                                }
                                                {" | "}<FinanceTaka compact />
                                                {
                                                    formatMoney(
                                                        account.balance
                                                    )
                                                }
                                            </MenuItem>
                                        )
                                    )
                                }

                            </TextField>


                            <TextField
                                select
                                label="To Account"
                                value={
                                    transferForm.to
                                }
                                onChange={
                                    event =>
                                        setTransferForm(
                                            current => ({
                                                ...current,

                                                to:
                                                    event.target.value,
                                            })
                                        )
                                }
                            >

                                {
                                    movementAccounts.map(
                                        (
                                            account:
                                                any
                                        ) => (

                                            <MenuItem
                                                key={
                                                    account.key
                                                }
                                                value={
                                                    account.key
                                                }
                                                disabled={
                                                    account.key ===
                                                    transferForm.from
                                                }
                                            >
                                                {
                                                    account.label
                                                }
                                            </MenuItem>
                                        )
                                    )
                                }

                            </TextField>


                            <TextField
                                placeholder="Amount"
                                type="text"
                                value={
                                    transferForm.amount
                                }
                                onChange={
                                    event =>
                                        setTransferForm(
                                            current => ({
                                                ...current,

                                                amount:
                                                    event.target.value,
                                            })
                                        )
                                }
                                inputProps={{
                                    inputMode:
                                        "decimal",
                                }}
                            />


                            <TextField
                                label="Transaction Date"
                                type="date"
                                value={
                                    transferForm
                                        .transaction_date
                                }
                                onChange={
                                    event =>
                                        setTransferForm(
                                            current => ({
                                                ...current,

                                                transaction_date:
                                                    event.target.value,
                                            })
                                        )
                                }
                                InputLabelProps={{
                                    shrink:
                                        true,
                                }}
                            />


                            <TextField
                                label="Note / Reference"
                                value={
                                    transferForm.note
                                }
                                onChange={
                                    event =>
                                        setTransferForm(
                                            current => ({
                                                ...current,

                                                note:
                                                    event.target.value,
                                            })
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

                        </Box>

                    </DialogContent>


                    <DialogActions>

                        <Button
                            disabled={
                                saving
                            }
                            onClick={() =>
                                setTransferOpen(
                                    false
                                )
                            }
                        >
                            Cancel
                        </Button>


                        <Button
                            variant="contained"
                            startIcon={
                                <SwapHorizRounded />
                            }
                            disabled={
                                saving
                            }
                            onClick={() =>
                                void saveTransfer()
                            }
                            sx={{
                                background:
                                    "#F97316",

                                "&:hover": {
                                    background:
                                        "#EA580C",
                                },
                            }}
                        >
                            {
                                saving
                                    ? "Transferring..."
                                    : "Transfer Funds"
                            }
                        </Button>

                    </DialogActions>

                </Dialog>


                <Dialog
                    open={
                        withdrawOpen
                    }
                    onClose={() => {

                        if (!saving) {

                            setWithdrawOpen(
                                false
                            );
                        }
                    }}
                    fullWidth
                    maxWidth="sm"
                >

                    <DialogTitle>
                        Withdraw to Cash
                    </DialogTitle>


                    <DialogContent>

                        {
                            movementDialogError
                            ? (
                                <Alert
                                    severity="error"
                                    sx={{
                                        mt:
                                            1,

                                        mb:
                                            1.5,
                                    }}
                                >
                                    {movementDialogError}
                                </Alert>
                            )
                            : null
                        }


                        <Alert
                            severity="info"
                            sx={{
                                mt:
                                    1,

                                mb:
                                    1.5,
                            }}
                        >
                            Withdrawal decreases the selected Bank or Mobile Banking balance and increases Main Cash.
                        </Alert>


                        <Box
                            sx={{
                                display:
                                    "grid",

                                gridTemplateColumns:
                                    "1fr 1fr",

                                gap:
                                    1.4,
                            }}
                        >

                            <TextField
                                select
                                label="Source Account"
                                value={
                                    withdrawForm.from
                                }
                                onChange={
                                    event =>
                                        setWithdrawForm(
                                            current => ({
                                                ...current,

                                                from:
                                                    event.target.value,
                                            })
                                        )
                                }
                                sx={{
                                    gridColumn:
                                        "1 / -1",
                                }}
                            >

                                {
                                    withdrawalAccounts.map(
                                        (
                                            account:
                                                any
                                        ) => (

                                            <MenuItem
                                                key={
                                                    account.key
                                                }
                                                value={
                                                    account.key
                                                }
                                            >
                                                {
                                                    account.label
                                                }
                                                {" | "}<FinanceTaka compact />
                                                {
                                                    formatMoney(
                                                        account.balance
                                                    )
                                                }
                                            </MenuItem>
                                        )
                                    )
                                }

                            </TextField>


                            <TextField
                                placeholder="Amount"
                                type="text"
                                value={
                                    withdrawForm.amount
                                }
                                onChange={
                                    event =>
                                        setWithdrawForm(
                                            current => ({
                                                ...current,

                                                amount:
                                                    event.target.value,
                                            })
                                        )
                                }
                                inputProps={{
                                    inputMode:
                                        "decimal",
                                }}
                            />


                            <TextField
                                label="Transaction Date"
                                type="date"
                                value={
                                    withdrawForm
                                        .transaction_date
                                }
                                onChange={
                                    event =>
                                        setWithdrawForm(
                                            current => ({
                                                ...current,

                                                transaction_date:
                                                    event.target.value,
                                            })
                                        )
                                }
                                InputLabelProps={{
                                    shrink:
                                        true,
                                }}
                            />


                            <TextField
                                label="Note / Reference"
                                value={
                                    withdrawForm.note
                                }
                                onChange={
                                    event =>
                                        setWithdrawForm(
                                            current => ({
                                                ...current,

                                                note:
                                                    event.target.value,
                                            })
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

                        </Box>

                    </DialogContent>


                    <DialogActions>

                        <Button
                            disabled={
                                saving
                            }
                            onClick={() =>
                                setWithdrawOpen(
                                    false
                                )
                            }
                        >
                            Cancel
                        </Button>


                        <Button
                            variant="contained"
                            startIcon={
                                <SouthWestRounded />
                            }
                            disabled={
                                saving
                            }
                            onClick={() =>
                                void saveWithdraw()
                            }
                            sx={{
                                background:
                                    "#F97316",

                                "&:hover": {
                                    background:
                                        "#EA580C",
                                },
                            }}
                        >
                            {
                                saving
                                    ? "Withdrawing..."
                                    : "Withdraw to Cash"
                            }
                        </Button>

                    </DialogActions>

                </Dialog>


                {/* =================================================
                    SPECTRA FINANCE BOUNCE CONFIRM DIALOG
                ================================================= */}

                <Dialog
                    open={
                        bounceDialogOpen
                    }
                    onClose={
                        bounceSaving
                            ? undefined
                            : closeBounceDialog
                    }
                    fullWidth
                    maxWidth="sm"
                    PaperProps={{
                        sx: {
                            borderRadius:
                                "16px",

                            border:
                                "1px solid rgba(248,113,113,0.24)",

                            background:
                                "linear-gradient(145deg, #111C29 0%, #0B131D 100%)",

                            boxShadow:
                                "0 28px 90px rgba(0,0,0,0.62)",

                            overflow:
                                "hidden",
                        },
                    }}
                    BackdropProps={{
                        sx: {
                            backgroundColor:
                                "rgba(2,8,15,0.78)",

                            backdropFilter:
                                "blur(3px)",
                        },
                    }}
                >

                    <DialogTitle
                        sx={{
                            px:
                                2.5,

                            py:
                                2,

                            borderBottom:
                                "1px solid rgba(148,163,184,0.12)",
                        }}
                    >

                        <Box
                            sx={{
                                display:
                                    "flex",

                                alignItems:
                                    "center",

                                justifyContent:
                                    "space-between",

                                gap:
                                    2,
                            }}
                        >

                            <Box
                                sx={{
                                    display:
                                        "flex",

                                    alignItems:
                                        "center",

                                    gap:
                                        1.35,
                                }}
                            >

                                <Box
                                    sx={{
                                        width:
                                            36,

                                        height:
                                            36,

                                        borderRadius:
                                            "50%",

                                        display:
                                            "flex",

                                        alignItems:
                                            "center",

                                        justifyContent:
                                            "center",

                                        color:
                                            "#F97316",

                                        border:
                                            "2px solid #F97316",

                                        background:
                                            "rgba(249,115,22,0.08)",

                                        fontSize:
                                            22,

                                        fontWeight:
                                            800,

                                        lineHeight:
                                            1,
                                    }}
                                >
                                    !
                                </Box>


                                <Box>

                                    <Typography
                                        sx={{
                                            color:
                                                "#F8FAFC",

                                            fontSize:
                                                18,

                                            fontWeight:
                                                750,

                                            lineHeight:
                                                1.2,
                                        }}
                                    >
                                        Bounce Cheque
                                    </Typography>


                                    <Typography
                                        sx={{
                                            mt:
                                                0.35,

                                            color:
                                                "#7F8B99",

                                            fontSize:
                                                10.5,
                                        }}
                                    >
                                        Confirm cheque settlement reversal
                                    </Typography>

                                </Box>

                            </Box>


                            <Button
                                disabled={
                                    bounceSaving
                                }
                                onClick={
                                    closeBounceDialog
                                }
                                sx={{
                                    minWidth:
                                        34,

                                    width:
                                        34,

                                    height:
                                        34,

                                    p:
                                        0,

                                    borderRadius:
                                        "9px",

                                    color:
                                        "#94A3B8",

                                    fontSize:
                                        23,

                                    lineHeight:
                                        1,

                                    "&:hover": {
                                        color:
                                            "#F8FAFC",

                                        background:
                                            "rgba(148,163,184,0.08)",
                                    },
                                }}
                            >
                                {"\u00D7"}
                            </Button>

                        </Box>

                    </DialogTitle>


                    <DialogContent
                        sx={{
                            px:
                                2.5,

                            pt:
                                "22px !important",

                            pb:
                                2.2,
                        }}
                    >

                        {
                            bounceError
                            ? (
                                <Alert
                                    severity="error"
                                    sx={{
                                        mb:
                                            1.75,

                                        border:
                                            "1px solid rgba(248,113,113,0.25)",

                                        background:
                                            "rgba(127,29,29,0.18)",

                                        color:
                                            "#FECACA",
                                    }}
                                >
                                    {bounceError}
                                </Alert>
                            )
                            : null
                        }


                        <Paper
                            elevation={0}
                            sx={{
                                p:
                                    1.6,

                                mb:
                                    2,

                                borderRadius:
                                    "11px",

                                border:
                                    "1px solid rgba(249,115,22,0.20)",

                                background:
                                    "rgba(249,115,22,0.055)",
                            }}
                        >

                            <Typography
                                sx={{
                                    color:
                                        "#8B98A8",

                                    fontSize:
                                        10,

                                    fontWeight:
                                        650,

                                    textTransform:
                                        "uppercase",

                                    letterSpacing:
                                        "0.06em",
                                }}
                            >
                                Cheque
                            </Typography>


                            <Typography
                                sx={{
                                    mt:
                                        0.45,

                                    color:
                                        "#F8FAFC",

                                    fontSize:
                                        16,

                                    fontWeight:
                                        700,
                                }}
                            >
                                {
                                    bounceTarget
                                        ?.cheque_number
                                    ||
                                    (
                                        bounceTarget
                                            ?.id
                                        ? `#${bounceTarget.id}`
                                        : "-"
                                    )
                                }
                            </Typography>

                        </Paper>


                        <Typography
                            sx={{
                                color:
                                    "#DCE4EC",

                                fontSize:
                                    13.5,

                                lineHeight:
                                    1.75,
                            }}
                        >
                            This will mark the cheque as{" "}

                            <Box
                                component="span"
                                sx={{
                                    color:
                                        "#F87171",

                                    fontWeight:
                                        750,
                                }}
                            >
                                Bounced
                            </Box>

                            {" "}and recalculate the linked invoice balance and status.
                        </Typography>


                        <Box
                            sx={{
                                mt:
                                    2,

                                p:
                                    1.35,

                                borderRadius:
                                    "10px",

                                border:
                                    "1px solid rgba(245,158,11,0.20)",

                                background:
                                    "rgba(245,158,11,0.055)",
                            }}
                        >

                            <Typography
                                sx={{
                                    color:
                                        "#CBD5E1",

                                    fontSize:
                                        11.5,

                                    lineHeight:
                                        1.55,
                                }}
                            >

                                <Box
                                    component="span"
                                    sx={{
                                        color:
                                            "#F59E0B",

                                        fontWeight:
                                            750,
                                    }}
                                >
                                    Note:
                                </Box>

                                {" "}A cleared cheque cannot be bounced.

                            </Typography>

                        </Box>

                    </DialogContent>


                    <DialogActions
                        sx={{
                            px:
                                2.5,

                            py:
                                1.8,

                            gap:
                                1,

                            borderTop:
                                "1px solid rgba(148,163,184,0.12)",
                        }}
                    >

                        <Button
                            variant="outlined"
                            disabled={
                                bounceSaving
                            }
                            onClick={
                                closeBounceDialog
                            }
                            sx={{
                                minWidth:
                                    94,

                                color:
                                    "#CBD5E1",

                                borderColor:
                                    "rgba(148,163,184,0.32)",

                                "&:hover": {
                                    borderColor:
                                        "#94A3B8",

                                    background:
                                        "rgba(148,163,184,0.06)",
                                },
                            }}
                        >
                            Cancel
                        </Button>


                        <Button
                            variant="contained"
                            disabled={
                                bounceSaving
                                ||
                                !bounceTarget
                            }
                            onClick={() =>
                                void confirmBounceCheque()
                            }
                            sx={{
                                minWidth:
                                    142,

                                background:
                                    "#DC2626",

                                color:
                                    "#FFFFFF",

                                fontWeight:
                                    700,

                                boxShadow:
                                    "0 8px 24px rgba(220,38,38,0.20)",

                                "&:hover": {
                                    background:
                                        "#B91C1C",
                                },

                                "&.Mui-disabled": {
                                    color:
                                        "rgba(255,255,255,0.42)",

                                    background:
                                        "rgba(220,38,38,0.24)",
                                },
                            }}
                        >

                            {
                                bounceSaving
                                ? (
                                    <Box
                                        sx={{
                                            display:
                                                "flex",

                                            alignItems:
                                                "center",

                                            gap:
                                                0.8,
                                        }}
                                    >

                                        <CircularProgress
                                            size={
                                                15
                                            }
                                            thickness={
                                                5
                                            }
                                            sx={{
                                                color:
                                                    "#FFFFFF",
                                            }}
                                        />

                                        Processing...

                                    </Box>
                                )
                                : "Confirm Bounce"
                            }

                        </Button>

                    </DialogActions>

                </Dialog>


                                {/* =================================================
                    SPECTRA FINANCE CHEQUE VIEW DETAILS DIALOG V2
                ================================================= */}

                <Dialog
                    open={
                        chequeViewOpen
                    }
                    onClose={() => {

                        setChequeViewOpen(
                            false
                        );

                        setChequeViewTarget(
                            null
                        );
                    }}
                    fullWidth
                    maxWidth="sm"
                >

                    <DialogTitle
                        sx={{
                            fontWeight:
                                800,
                        }}
                    >
                        Cheque Details
                    </DialogTitle>


                    <DialogContent>

                        {
                            chequeViewTarget
                            ? (
                                <Box
                                    sx={{
                                        mt:
                                            1,

                                        display:
                                            "grid",

                                        gridTemplateColumns: {
                                            xs:
                                                "1fr",

                                            sm:
                                                "1fr 1fr",
                                        },

                                        gap:
                                            1.2,
                                    }}
                                >

                                    <Paper
                                        elevation={0}
                                        sx={{
                                            p:
                                                1.4,

                                            border:
                                                "1px solid rgba(148,163,184,0.16)",

                                            borderRadius:
                                                "11px",

                                            background:
                                                "rgba(255,255,255,0.025)",
                                        }}
                                    >
                                        <Typography
                                            sx={{
                                                color:
                                                    "#7F8A98",

                                                fontSize:
                                                    10,

                                                fontWeight:
                                                    750,
                                            }}
                                        >
                                            Payment
                                        </Typography>

                                        <Typography
                                            sx={{
                                                mt:
                                                    0.35,

                                                color:
                                                    "#F8FAFC",

                                                fontWeight:
                                                    750,
                                            }}
                                        >
                                            #{chequeViewTarget.id}
                                        </Typography>
                                    </Paper>


                                    <Paper
                                        elevation={0}
                                        sx={{
                                            p:
                                                1.4,

                                            border:
                                                "1px solid rgba(148,163,184,0.16)",

                                            borderRadius:
                                                "11px",

                                            background:
                                                "rgba(255,255,255,0.025)",
                                        }}
                                    >
                                        <Typography
                                            sx={{
                                                color:
                                                    "#7F8A98",

                                                fontSize:
                                                    10,

                                                fontWeight:
                                                    750,
                                            }}
                                        >
                                            Cheque No.
                                        </Typography>

                                        <Typography
                                            sx={{
                                                mt:
                                                    0.35,

                                                color:
                                                    "#F8FAFC",

                                                fontWeight:
                                                    750,
                                            }}
                                        >
                                            {
                                                chequeViewTarget.cheque_number
                                                ||
                                                "—"
                                            }
                                        </Typography>
                                    </Paper>


                                    <Paper
                                        elevation={0}
                                        sx={{
                                            p:
                                                1.4,

                                            border:
                                                "1px solid rgba(148,163,184,0.16)",

                                            borderRadius:
                                                "11px",

                                            background:
                                                "rgba(255,255,255,0.025)",
                                        }}
                                    >
                                        <Typography
                                            sx={{
                                                color:
                                                    "#7F8A98",

                                                fontSize:
                                                    10,

                                                fontWeight:
                                                    750,
                                            }}
                                        >
                                            Bank
                                        </Typography>

                                        <Typography
                                            sx={{
                                                mt:
                                                    0.35,

                                                color:
                                                    "#F8FAFC",

                                                fontWeight:
                                                    750,
                                            }}
                                        >
                                            {
                                                chequeViewTarget.cheque_bank_name
                                                ||
                                                "Bank not specified"
                                            }
                                        </Typography>
                                    </Paper>


                                    <Paper
                                        elevation={0}
                                        sx={{
                                            p:
                                                1.4,

                                            border:
                                                "1px solid rgba(148,163,184,0.16)",

                                            borderRadius:
                                                "11px",

                                            background:
                                                "rgba(255,255,255,0.025)",
                                        }}
                                    >
                                        <Typography
                                            sx={{
                                                color:
                                                    "#7F8A98",

                                                fontSize:
                                                    10,

                                                fontWeight:
                                                    750,
                                            }}
                                        >
                                            Received
                                        </Typography>

                                        <Typography
                                            sx={{
                                                mt:
                                                    0.35,

                                                color:
                                                    "#F8FAFC",

                                                fontWeight:
                                                    750,
                                            }}
                                        >
                                            {
                                                chequeViewTarget.received_date
                                                ||
                                                chequeViewTarget.payment_date
                                                ||
                                                chequeViewTarget.date
                                                ||
                                                "—"
                                            }
                                        </Typography>
                                    </Paper>


                                    <Paper
                                        elevation={0}
                                        sx={{
                                            p:
                                                1.4,

                                            border:
                                                "1px solid rgba(148,163,184,0.16)",

                                            borderRadius:
                                                "11px",

                                            background:
                                                "rgba(255,255,255,0.025)",
                                        }}
                                    >
                                        <Typography
                                            sx={{
                                                color:
                                                    "#7F8A98",

                                                fontSize:
                                                    10,

                                                fontWeight:
                                                    750,
                                            }}
                                        >
                                            Status
                                        </Typography>

                                        <Chip
                                            size="small"
                                            label={
                                                chequeViewTarget.cheque_status
                                                ||
                                                "Received"
                                            }
                                            sx={{
                                                mt:
                                                    0.55,

                                                color:
                                                    String(
                                                        chequeViewTarget.cheque_status
                                                        ||
                                                        ""
                                                    ) ===
                                                    "Bounced"
                                                        ? "#F87171"
                                                        : "#34D399",

                                                border:
                                                    String(
                                                        chequeViewTarget.cheque_status
                                                        ||
                                                        ""
                                                    ) ===
                                                    "Bounced"
                                                        ? "1px solid rgba(248,113,113,0.45)"
                                                        : "1px solid rgba(52,211,153,0.42)",

                                                background:
                                                    "rgba(255,255,255,0.025)",
                                            }}
                                        />
                                    </Paper>


                                    <Paper
                                        elevation={0}
                                        sx={{
                                            p:
                                                1.4,

                                            border:
                                                "1px solid rgba(249,115,22,0.28)",

                                            borderRadius:
                                                "11px",

                                            background:
                                                "rgba(249,115,22,0.045)",
                                        }}
                                    >
                                        <Typography
                                            sx={{
                                                color:
                                                    "#7F8A98",

                                                fontSize:
                                                    10,

                                                fontWeight:
                                                    750,
                                            }}
                                        >
                                            Amount
                                        </Typography>

                                        <Typography
                                            sx={{
                                                mt:
                                                    0.35,

                                                color:
                                                    "#F97316",

                                                fontSize:
                                                    17,

                                                fontWeight:
                                                    750,

                                                fontVariantNumeric:
                                                    "tabular-nums",
                                            }}
                                        >
                                            {"\u09F3"}{" "}
                                            {
                                                formatMoney(
                                                    chequeViewTarget.amount
                                                )
                                            }
                                        </Typography>
                                    </Paper>

                                </Box>
                            )
                            : null
                        }

                    </DialogContent>


                    <DialogActions>

                        <Button
                            variant="outlined"
                            onClick={() => {

                                setChequeViewOpen(
                                    false
                                );

                                setChequeViewTarget(
                                    null
                                );
                            }}
                            sx={{
                                color:
                                    "#F97316",

                                borderColor:
                                    "rgba(249,115,22,0.55)",

                                "&:hover": {
                                    borderColor:
                                        "#F97316",

                                    background:
                                        "rgba(249,115,22,0.08)",
                                },
                            }}
                        >
                            Close
                        </Button>

                    </DialogActions>

                </Dialog>


{/* =================================================
                    SPECTRA FINANCE CHEQUE SETTLEMENT DIALOG
                ================================================= */}

                <Dialog
                    open={
                        chequeDialogOpen
                    }
                    onClose={
                        closeChequeSettlement
                    }
                    fullWidth
                    maxWidth="sm"
                >

                    <DialogTitle>
                        {
                            chequeAction ===
                                "deposit"
                                ? "Deposit Cheque"
                                : "Clear Cheque"
                        }
                    </DialogTitle>


                    <DialogContent>

                        {
                            chequeActionError
                            ? (
                                <Alert
                                    severity="error"
                                    sx={{
                                        mt:
                                            1,

                                        mb:
                                            1.5,
                                    }}
                                >
                                    {chequeActionError}
                                </Alert>
                            )
                            : null
                        }


                        {
                            chequeTarget
                            ? (
                                <Paper
                                    elevation={0}
                                    sx={{
                                        mt:
                                            1,

                                        mb:
                                            1.5,

                                        p:
                                            1.4,

                                        border:
                                            "1px solid rgba(148,163,184,0.16)",

                                        borderRadius:
                                            "11px",

                                        background:
                                            "#0D151E",
                                    }}
                                >

                                    <Typography
                                        sx={{
                                            color:
                                                "#F8FAFC",

                                            fontSize:
                                                13,

                                            fontWeight:
                                                650,
                                        }}
                                    >
                                        Cheque {
                                            chequeTarget.cheque_number
                                            ||
                                            `#${chequeTarget.id}`
                                        }
                                    </Typography>


                                    <Typography
                                        sx={{
                                            mt:
                                                0.35,

                                            color:
                                                "#8995A3",

                                            fontSize:
                                                10.5,
                                        }}
                                    >
                                        {
                                            chequeTarget.cheque_bank_name
                                            ||
                                            "Bank not specified"
                                        }
                                    </Typography>


                                    <Typography
                                        sx={{
                                            mt:
                                                0.65,

                                            color:
                                                "#C4B5FD",

                                            fontSize:
                                                17,

                                            fontWeight:
                                                700,
                                        }}
                                    >
                                        <FinanceTaka />
                                        {
                                            formatMoney(
                                                chequeTarget.amount
                                            )
                                        }
                                    </Typography>

                                </Paper>
                            )
                            : null
                        }


                        <Box
                            sx={{
                                display:
                                    "grid",

                                gridTemplateColumns:
                                    "1fr",

                                gap:
                                    1.4,
                            }}
                        >

                            {
                                chequeAction ===
                                    "deposit"
                                ? (
                                    <TextField
                                        select
                                        label="Deposit Bank Account"
                                        value={
                                            chequeBankId
                                        }
                                        onChange={
                                            event =>
                                                setChequeBankId(
                                                    event.target.value
                                                )
                                        }
                                        sx={{
                                            gridColumn:
                                                "1 / -1",
                                        }}
                                    >

                                        {
                                            banks.map(
                                                (
                                                    account:
                                                        any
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
                                                        {" - "}
                                                        {
                                                            account.account_name
                                                        }
                                                        {" ("}
                                                        {
                                                            account.account_number
                                                        }
                                                        {")"}
                                                    </MenuItem>
                                                )
                                            )
                                        }

                                    </TextField>
                                )
                                : (
                                    <>

                                        <TextField
                                            select
                                            label="Clear To"
                                            value={
                                                chequeDestination
                                            }
                                            disabled={
                                                String(
                                                    chequeTarget
                                                        ?.cheque_status
                                                    ||
                                                    ""
                                                ) ===
                                                "Deposited"
                                            }
                                            onChange={
                                                event => {

                                                    const value =
                                                        event.target.value;


                                                    setChequeDestination(
                                                        value
                                                    );


                                                    if (
                                                        value ===
                                                            "Bank"
                                                        &&
                                                        !chequeBankId
                                                        &&
                                                        banks.length
                                                    ) {

                                                        setChequeBankId(
                                                            String(
                                                                banks[0].id
                                                            )
                                                        );
                                                    }
                                                }
                                            }
                                        >

                                            <MenuItem value="Cash">
                                                Cash - Main Cash
                                            </MenuItem>

                                            <MenuItem value="Bank">
                                                Bank Account
                                            </MenuItem>

                                        </TextField>


                                        {
                                            chequeDestination ===
                                                "Bank"
                                            ? (
                                                <TextField
                                                    select
                                                    label="Bank Account"
                                                    value={
                                                        chequeBankId
                                                    }
                                                    disabled={
                                                        String(
                                                            chequeTarget
                                                                ?.cheque_status
                                                            ||
                                                            ""
                                                        ) ===
                                                        "Deposited"
                                                    }
                                                    onChange={
                                                        event =>
                                                            setChequeBankId(
                                                                event.target.value
                                                            )
                                                    }
                                                >

                                                    {
                                                        banks.map(
                                                            (
                                                                account:
                                                                    any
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
                                                                    {" - "}
                                                                    {
                                                                        account.account_name
                                                                    }
                                                                </MenuItem>
                                                            )
                                                        )
                                                    }

                                                </TextField>
                                            )
                                            : (
                                                <TextField
                                                    value="Main Cash"
                                                    label="Destination"
                                                    disabled
                                                />
                                            )
                                        }

                                    </>
                                )
                            }


                            <TextField
                                label="Settlement Note"
                                value={
                                    chequeNote
                                }
                                onChange={
                                    event =>
                                        setChequeNote(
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

                        </Box>

                    </DialogContent>


                    <DialogActions>

                        <Button
                            disabled={
                                saving
                            }
                            onClick={
                                closeChequeSettlement
                            }
                        >
                            Cancel
                        </Button>


                        <Button
                            variant="contained"
                            disabled={
                                saving
                            }
                            onClick={() =>
                                void saveChequeSettlement()
                            }
                            sx={{
                                background:
                                    chequeAction ===
                                        "deposit"
                                        ? "#3B82F6"
                                        : "#10B981",

                                "&:hover": {
                                    background:
                                        chequeAction ===
                                            "deposit"
                                            ? "#2563EB"
                                            : "#059669",
                                },
                            }}
                        >
                            {
                                saving
                                    ? "Processing..."
                                    : chequeAction ===
                                        "deposit"
                                        ? "Deposit Cheque"
                                        : "Clear Cheque"
                            }
                        </Button>

                    </DialogActions>

                </Dialog>


            </Box>

        </DashboardLayout>
    );
}
