import {
    useEffect,
    useMemo,
    useState,
} from "react";

import {
    Alert,
    Box,
    Button,
    CircularProgress,
    Dialog,
    DialogActions,
    DialogContent,
    DialogTitle,
    MenuItem,
    Paper,
    Stack,
    TextField,
    Typography,
} from "@mui/material";

import {
    AddCircleOutlineRounded,
    EditOutlined,
    LockOutlined,
    PaymentsOutlined,
} from "@mui/icons-material";

import LiabilityService
    from "../../../services/LiabilityService";


export type LiabilityActionMode =
    | "add"
    | "repay"
    | "edit"
    | "close";


type Props = {
    open: boolean;

    mode:
        LiabilityActionMode |
        null;

    liability:
        any |
        null;

    onClose:
        () => void;

    onCompleted:
        () =>
            void |
            Promise<void>;
};


type FinanceAccount = {
    key: string;

    account_type: string;

    account_id:
        number |
        null;

    label: string;

    balance?:
        number;
};


const liabilityTypes = [
    "Bank Loan",
    "Personal Loan",
    "Owner/Director Loan",
    "Supplier/Trade Payable",
    "Tax/VAT Payable",
    "Accrued Expense",
    "Rent Dues",
    "Other",
];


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


function unwrap(value: any): any {

    if (
        value
        &&
        typeof value === "object"
        &&
        "data" in value
    ) {
        return value.data;
    }

    if (
        value
        &&
        typeof value === "object"
        &&
        "result" in value
    ) {
        return value.result;
    }

    return value;
}


function money(value: any): string {

    const number =
        Number(value ?? 0);

    const safe =
        Number.isFinite(number)
            ? number
            : 0;

    return `\u09F3 ${safe.toLocaleString(
        "en-BD",
        {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
        }
    )}`;
}


function errorText(error: any): string {

    return String(
        error?.message
        ??
        error?.error
        ??
        error
        ??
        "Unable to complete Liability action."
    );
}


function detectFinanceType(
    value: any
): string {

    const text =
        String(
            value ?? ""
        )
            .trim()
            .toLowerCase();


    if (
        text.includes("mobile")
        ||
        text.includes("bkash")
        ||
        text.includes("nagad")
        ||
        text.includes("rocket")
    ) {
        return "Mobile Banking";
    }


    if (text.includes("bank")) {
        return "Bank";
    }


    if (text.includes("cash")) {
        return "Cash";
    }


    return "";
}


function flattenFinanceAccounts(
    response: any
): FinanceAccount[] {

    const root =
        unwrap(response);

    const result:
        FinanceAccount[] =
        [];

    const seen =
        new Set<string>();


    const addAccount =
        (
            accountType: string,
            accountId: number | null,
            label: string,
            balance?: number
        ) => {

            if (!accountType) {
                return;
            }


            const normalizedId =
                accountType === "Cash"
                    ? null
                    : Number(accountId);


            if (
                accountType !== "Cash"
                &&
                (
                    !Number.isInteger(
                        normalizedId
                    )
                    ||
                    Number(normalizedId) <= 0
                )
            ) {
                return;
            }


            const key =
                accountType === "Cash"
                    ? "Cash:main"
                    : `${accountType}:${normalizedId}`;


            if (seen.has(key)) {
                return;
            }


            seen.add(key);


            result.push({
                key,

                account_type:
                    accountType,

                account_id:
                    accountType === "Cash"
                        ? null
                        : Number(normalizedId),

                label:
                    String(
                        label ?? ""
                    ).trim()
                    ||
                    (
                        accountType === "Cash"
                            ? "Main Cash"
                            : `${accountType} #${normalizedId}`
                    ),

                balance:
                    Number.isFinite(
                        Number(balance)
                    )
                        ? Number(balance)
                        : undefined,
            });
        };


    const walk =
        (
            node: any,
            typeHint = ""
        ) => {

            if (
                node === null
                ||
                node === undefined
            ) {
                return;
            }


            if (Array.isArray(node)) {

                node.forEach(
                    item =>
                        walk(
                            item,
                            typeHint
                        )
                );

                return;
            }


            if (
                typeof node !== "object"
            ) {

                const primitiveType =
                    detectFinanceType(
                        typeHint
                    );


                if (
                    primitiveType === "Cash"
                    &&
                    Number.isFinite(
                        Number(node)
                    )
                ) {

                    addAccount(
                        "Cash",
                        null,
                        "Main Cash",
                        Number(node)
                    );
                }

                return;
            }


            const accountType =
                detectFinanceType(
                    node.account_type
                    ??
                    node.finance_account_type
                    ??
                    node.type
                    ??
                    node.category
                    ??
                    typeHint
                );


            const rawAccountId =
                node.account_id
                ??
                node.id
                ??
                node.bank_account_id
                ??
                node.mobile_banking_account_id
                ??
                null;


            const accountId =
                rawAccountId === null
                    ? null
                    : Number(rawAccountId);


            const names =
                [
                    node.account_name,
                    node.name,
                    node.title,
                    node.label,
                    node.display_name,
                    node.bank_name,
                    node.provider_name,
                    node.wallet_name,
                    node.account_number,
                    node.mobile_number,
                ]
                    .map(
                        value =>
                            String(
                                value ?? ""
                            ).trim()
                    )
                    .filter(Boolean);


            const balance =
                Number(
                    node.current_balance
                    ??
                    node.balance
                    ??
                    node.available_balance
                    ??
                    node.total_balance
                );


            if (accountType) {

                addAccount(
                    accountType,

                    accountType === "Cash"
                        ? null
                        : accountId,

                    names.length > 0
                        ? Array.from(
                            new Set(names)
                        ).join(" · ")
                        : (
                            accountType === "Cash"
                                ? "Main Cash"
                                : ""
                        ),

                    balance
                );
            }


            Object.entries(node)
                .forEach(
                    (
                        [
                            key,
                            value,
                        ]
                    ) => {

                        const keyType =
                            detectFinanceType(
                                key
                            );


                        if (
                            keyType === "Cash"
                            &&
                            value !== null
                            &&
                            typeof value !== "object"
                            &&
                            Number.isFinite(
                                Number(value)
                            )
                        ) {

                            addAccount(
                                "Cash",
                                null,
                                "Main Cash",
                                Number(value)
                            );

                            return;
                        }


                        if (
                            value
                            &&
                            typeof value === "object"
                        ) {

                            walk(
                                value,

                                keyType
                                ||
                                accountType
                                ||
                                typeHint
                            );
                        }
                    }
                );
        };


    walk(root);


    const accountOrder:
        Record<string, number> =
        {
            Cash: 0,
            Bank: 1,
            "Mobile Banking": 2,
        };


    return result.sort(
        (
            a,
            b
        ) => {

            const typeCompare =
                (
                    accountOrder[
                        a.account_type
                    ]
                    ??
                    99
                )
                -
                (
                    accountOrder[
                        b.account_type
                    ]
                    ??
                    99
                );


            if (typeCompare !== 0) {
                return typeCompare;
            }


            return a.label.localeCompare(
                b.label
            );
        }
    );
}


const fieldSx = {

    "& .MuiInputLabel-root": {
        color:
            "#8795a8",
    },

    "& .MuiInputLabel-root.Mui-focused": {
        color:
            "#ff7a18",
    },

    "& .MuiOutlinedInput-root": {
        color:
            "#f1f5f9",

        backgroundColor:
            "#0b121b",

        borderRadius:
            "10px",

        "& fieldset": {
            borderColor:
                "#29384a",
        },

        "&:hover fieldset": {
            borderColor:
                "#42536a",
        },

        "&.Mui-focused fieldset": {
            borderColor:
                "#ff7a18",
        },
    },


    /*
     * SPECTRA NUMBER INPUT SPINNER FIX
     * Remove native browser up/down arrows.
     */

    '& input[type="number"]': {
        MozAppearance:
            "textfield",
    },

    '& input[type="number"]::-webkit-outer-spin-button, & input[type="number"]::-webkit-inner-spin-button': {
        WebkitAppearance:
            "none",

        margin:
            0,
    },
    "& .MuiSelect-icon": {
        color:
            "#aab4c2",
    },
};


export default function LiabilityActionDialog({
    open,
    mode,
    liability,
    onClose,
    onCompleted,
}: Props) {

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
        accounts,
        setAccounts,
    ] =
        useState<FinanceAccount[]>([]);


    const [
        accountLoading,
        setAccountLoading,
    ] =
        useState(false);


    const [
        form,
        setForm,
    ] =
        useState({
            transaction_date:
                today(),

            amount:
                "",

            principal_amount:
                "",

            interest_amount:
                "",

            finance_key:
                "",

            reference:
                "",

            notes:
                "",

            title:
                "",

            liability_type:
                "Bank Loan",

            creditor_name:
                "",

            creditor_company:
                "",

            creditor_mobile:
                "",

            creditor_address:
                "",

            reference_number:
                "",

            due_date:
                "",

            interest_rate:
                "0",
        });


    const selectedAccount =
        useMemo(
            () =>
                accounts.find(
                    account =>
                        account.key ===
                        form.finance_key
                )
                ??
                null,
            [
                accounts,
                form.finance_key,
            ]
        );


    const outstanding =
        Number(
            liability?.outstanding
            ??
            0
        );


    const totalRepayment =
        Number(
            form.principal_amount
            ||
            0
        )
        +
        Number(
            form.interest_amount
            ||
            0
        );


    useEffect(
        () => {

            if (
                !open
                ||
                !mode
                ||
                !liability
            ) {
                return;
            }


            setError("");


            setForm({
                transaction_date:
                    today(),

                amount:
                    "",

                principal_amount:
                    "",

                interest_amount:
                    "",

                finance_key:
                    "",

                reference:
                    "",

                notes:
                    String(
                        liability.notes
                        ??
                        ""
                    ),

                title:
                    String(
                        liability.title
                        ??
                        ""
                    ),

                liability_type:
                    String(
                        liability.liability_type
                        ??
                        "Bank Loan"
                    ),

                creditor_name:
                    String(
                        liability.creditor_name
                        ??
                        ""
                    ),

                creditor_company:
                    String(
                        liability.creditor_company
                        ??
                        ""
                    ),

                creditor_mobile:
                    String(
                        liability.creditor_mobile
                        ??
                        ""
                    ),

                creditor_address:
                    String(
                        liability.creditor_address
                        ??
                        ""
                    ),

                reference_number:
                    String(
                        liability.reference_number
                        ??
                        ""
                    ),

                due_date:
                    String(
                        liability.due_date
                        ??
                        ""
                    ).slice(
                        0,
                        10
                    ),

                interest_rate:
                    String(
                        liability.interest_rate
                        ??
                        0
                    ),
            });


            if (
                mode !== "add"
                &&
                mode !== "repay"
            ) {

                setAccounts([]);

                return;
            }


            setAccountLoading(true);


            LiabilityService
                .financeAccounts()
                .then(
                    result => {

                        setAccounts(
                            flattenFinanceAccounts(
                                result
                            )
                        );
                    }
                )
                .catch(
                    loadError => {

                        setAccounts([]);

                        setError(
                            errorText(
                                loadError
                            )
                        );
                    }
                )
                .finally(
                    () => {

                        setAccountLoading(false);
                    }
                );

        },
        [
            open,
            mode,
            liability,
        ]
    );


    const financePayload =
        () => {

            if (!selectedAccount) {
                return {};
            }


            return {
                finance_account_type:
                    selectedAccount
                        .account_type,

                finance_account_id:
                    selectedAccount
                        .account_type ===
                    "Cash"
                        ? null
                        : selectedAccount
                            .account_id,
            };
        };


    const submit =
        async () => {

            if (
                !mode
                ||
                !liability
            ) {
                return;
            }


            setError("");
            setSaving(true);


            try {

                if (mode === "add") {

                    const amount =
                        Number(
                            form.amount
                        );


                    if (!form.transaction_date) {
                        throw new Error(
                            "Transaction Date is required."
                        );
                    }


                    if (
                        !Number.isFinite(amount)
                        ||
                        amount <= 0
                    ) {
                        throw new Error(
                            "Additional Liability Amount must be greater than zero."
                        );
                    }


                    await LiabilityService
                        .add({
                            liability_id:
                                Number(
                                    liability.id
                                ),

                            transaction_date:
                                form.transaction_date,

                            amount,

                            ...financePayload(),

                            reference:
                                form.reference.trim(),

                            notes:
                                form.notes.trim(),
                        });
                }


                if (mode === "repay") {

                    const principal =
                        Number(
                            form.principal_amount
                            ||
                            0
                        );

                    const interest =
                        Number(
                            form.interest_amount
                            ||
                            0
                        );


                    if (!form.transaction_date) {
                        throw new Error(
                            "Repayment Date is required."
                        );
                    }


                    if (
                        principal < 0
                        ||
                        interest < 0
                        ||
                        (
                            principal <= 0
                            &&
                            interest <= 0
                        )
                    ) {
                        throw new Error(
                            "Principal or Interest Amount must be greater than zero."
                        );
                    }


                    if (
                        principal >
                        outstanding + 0.0001
                    ) {
                        throw new Error(
                            "Principal Repayment cannot exceed Outstanding Liability."
                        );
                    }


                    if (!selectedAccount) {
                        throw new Error(
                            "Finance Account is required for Liability Repayment."
                        );
                    }


                    if (
                        selectedAccount.balance !== undefined
                        &&
                        totalRepayment >
                        selectedAccount.balance + 0.0001
                    ) {
                        throw new Error(
                            "Selected Finance Account has insufficient balance."
                        );
                    }


                    await LiabilityService
                        .repay({
                            liability_id:
                                Number(
                                    liability.id
                                ),

                            transaction_date:
                                form.transaction_date,

                            principal_amount:
                                principal,

                            interest_amount:
                                interest,

                            ...financePayload(),

                            reference:
                                form.reference.trim(),

                            notes:
                                form.notes.trim(),
                        });
                }


                if (mode === "edit") {

                    if (!form.title.trim()) {
                        throw new Error(
                            "Liability Title is required."
                        );
                    }


                    const interestRate =
                        Number(
                            form.interest_rate
                            ||
                            0
                        );


                    if (
                        !Number.isFinite(
                            interestRate
                        )
                        ||
                        interestRate < 0
                    ) {
                        throw new Error(
                            "Interest Rate cannot be negative."
                        );
                    }


                    await LiabilityService
                        .update(
                            Number(
                                liability.id
                            ),
                            {
                                title:
                                    form.title.trim(),

                                liability_type:
                                    form.liability_type,

                                creditor_name:
                                    form.creditor_name.trim(),

                                creditor_company:
                                    form.creditor_company.trim(),

                                creditor_mobile:
                                    form.creditor_mobile.trim(),

                                creditor_address:
                                    form.creditor_address.trim(),

                                reference_number:
                                    form.reference_number.trim(),

                                due_date:
                                    form.due_date,

                                interest_rate:
                                    interestRate,

                                notes:
                                    form.notes.trim(),
                            }
                        );
                }


                if (mode === "close") {

                    if (
                        Math.abs(
                            outstanding
                        )
                        >
                        0.0001
                    ) {
                        throw new Error(
                            "Outstanding Liability must be zero before Closing."
                        );
                    }


                    await LiabilityService
                        .close(
                            Number(
                                liability.id
                            )
                        );
                }


                onClose();

                await onCompleted();

            }
            catch (actionError) {

                setError(
                    errorText(
                        actionError
                    )
                );
            }
            finally {

                setSaving(false);
            }
        };


    const dialogTitle =
        mode === "add"
            ? "Add Liability"
            : mode === "repay"
                ? "Liability Repayment"
                : mode === "edit"
                    ? "Edit Liability"
                    : "Close Liability";


    const subtitle =
        mode === "add"
            ? "Increase liability outstanding and optionally receive funds."
            : mode === "repay"
                ? "Record principal and interest from a Finance account."
                : mode === "edit"
                    ? "Update liability information."
                    : "Close this fully settled liability.";


    const actionText =
        mode === "add"
            ? "Add Liability"
            : mode === "repay"
                ? "Record Repayment"
                : mode === "edit"
                    ? "Save Changes"
                    : "Close Liability";


    const actionColor =
        mode === "add"
            ? "#06b6d4"
            : mode === "repay"
                ? "#22c55e"
                : mode === "edit"
                    ? "#3b82f6"
                    : "#ef4444";


    const actionIcon =
        mode === "add"
            ? <AddCircleOutlineRounded />
            : mode === "repay"
                ? <PaymentsOutlined />
                : mode === "edit"
                    ? <EditOutlined />
                    : <LockOutlined />;


    const financeSelect =
        (
            required:
                boolean
        ) => (

            <TextField
                select
                required={required}
                disabled={accountLoading}
                label={
                    required
                        ? "Finance Account"
                        : "Finance Account (Optional)"
                }
                value={
                    form.finance_key
                }
                onChange={
                    event =>
                        setForm({
                            ...form,

                            finance_key:
                                event.target.value,
                        })
                }
                sx={fieldSx}
            >

                <MenuItem value="">

                    {
                        accountLoading
                            ? "Loading Finance Accounts..."
                            : required
                                ? "Select Finance Account"
                                : "No Finance Movement"
                    }

                </MenuItem>


                {
                    accounts.map(
                        account => (

                            <MenuItem
                                key={
                                    account.key
                                }
                                value={
                                    account.key
                                }
                            >

                                {
                                    `${account.account_type} — ${account.label}`
                                }

                                {
                                    account.balance !== undefined
                                        ? ` — ${money(account.balance)}`
                                        : ""
                                }

                            </MenuItem>
                        )
                    )
                }

            </TextField>
        );


    return (

        <Dialog
            open={
                open
                &&
                Boolean(mode)
                &&
                Boolean(liability)
            }
            onClose={
                () => {

                    if (!saving) {
                        onClose();
                    }
                }
            }
            fullWidth
            maxWidth={
                mode === "edit"
                    ? "md"
                    : "sm"
            }
            PaperProps={{
                sx: {
                    color:
                        "#f8fafc",

                    background:
                        "linear-gradient(145deg,#111923,#0b121b)",

                    border:
                        "1px solid #29384a",

                    borderRadius:
                        "14px",

                    boxShadow:
                        "0 24px 70px rgba(0,0,0,0.48)",
                },
            }}
        >

            <DialogTitle
                sx={{
                    px:
                        2.5,

                    py:
                        1.8,

                    borderBottom:
                        "1px solid #202c3a",
                }}
            >

                <Stack
                    direction="row"
                    spacing={1.4}
                    alignItems="center"
                >

                    <Box
                        sx={{
                            width:
                                39,

                            height:
                                39,

                            display:
                                "grid",

                            placeItems:
                                "center",

                            borderRadius:
                                "11px",

                            color:
                                actionColor,

                            border:
                                `1px solid ${actionColor}66`,

                            backgroundColor:
                                "#111923",
                        }}
                    >
                        {actionIcon}
                    </Box>


                    <Box>

                        <Typography
                            sx={{
                                fontSize:
                                    17,

                                fontWeight:
                                    800,

                                color:
                                    "#f8fafc",
                            }}
                        >
                            {dialogTitle}
                        </Typography>

                        <Typography
                            sx={{
                                mt:
                                    0.2,

                                fontSize:
                                    10.5,

                                color:
                                    "#7f8b99",
                            }}
                        >
                            {subtitle}
                        </Typography>

                    </Box>

                </Stack>

            </DialogTitle>


            <DialogContent
                sx={{
                    px:
                        2.5,

                    py:
                        "20px !important",
                }}
            >

                <Stack spacing={2}>

                    {
                        error
                        &&
                        <Alert severity="error">
                            {error}
                        </Alert>
                    }


                    <Paper
                        elevation={0}
                        sx={{
                            p:
                                1.4,

                            backgroundColor:
                                "#0d151f",

                            border:
                                "1px solid #263445",

                            borderRadius:
                                "10px",
                        }}
                    >

                        <Stack
                            direction="row"
                            justifyContent="space-between"
                            spacing={2}
                        >

                            <Box>

                                <Typography
                                    sx={{
                                        fontSize:
                                            12,

                                        fontWeight:
                                            800,

                                        color:
                                            "#f1f5f9",
                                    }}
                                >
                                    {
                                        liability
                                            ?.liability_number
                                        ??
                                        "—"
                                    }
                                </Typography>

                                <Typography
                                    sx={{
                                        mt:
                                            0.2,

                                        fontSize:
                                            10.5,

                                        color:
                                            "#8795a8",
                                    }}
                                >
                                    {
                                        liability
                                            ?.title
                                        ??
                                        ""
                                    }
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
                                        fontSize:
                                            9.5,

                                        color:
                                            "#8795a8",

                                        fontWeight:
                                            700,
                                    }}
                                >
                                    OUTSTANDING
                                </Typography>

                                <Typography
                                    sx={{
                                        mt:
                                            0.2,

                                        fontSize:
                                            14,

                                        fontWeight:
                                            800,

                                        color:
                                            outstanding > 0
                                                ? "#ff7a18"
                                                : "#22c55e",

                                        fontFamily:
                                            '"Nirmala UI","Segoe UI",sans-serif',
                                    }}
                                >
                                    {
                                        money(
                                            outstanding
                                        )
                                    }
                                </Typography>

                            </Box>

                        </Stack>

                    </Paper>


                    {
                        mode === "add"
                        &&
                        <Stack spacing={1.6}>

                            <TextField
                                required
                                type="date"
                                label="Transaction Date"
                                value={
                                    form.transaction_date
                                }
                                InputLabelProps={{
                                    shrink:
                                        true,
                                }}
                                onChange={
                                    event =>
                                        setForm({
                                            ...form,

                                            transaction_date:
                                                event.target.value,
                                        })
                                }
                                sx={fieldSx}
                            />


                            <TextField
                                required
                                type="number"
                                label="Additional Liability Amount"
                                value={
                                    form.amount
                                }
                                inputProps={{
                                    min:
                                        0,

                                    step:
                                        "0.01",
                                }}
                                onChange={
                                    event =>
                                        setForm({
                                            ...form,

                                            amount:
                                                event.target.value,
                                        })
                                }
                                sx={fieldSx}
                            />


                            {
                                financeSelect(
                                    false
                                )
                            }


                            <TextField
                                label="Reference"
                                value={
                                    form.reference
                                }
                                onChange={
                                    event =>
                                        setForm({
                                            ...form,

                                            reference:
                                                event.target.value,
                                        })
                                }
                                sx={fieldSx}
                            />


                            <TextField
                                multiline
                                minRows={3}
                                label="Notes"
                                value={
                                    form.notes
                                }
                                onChange={
                                    event =>
                                        setForm({
                                            ...form,

                                            notes:
                                                event.target.value,
                                        })
                                }
                                sx={fieldSx}
                            />


                            <Alert severity="info">

                                Finance Account select করলে
                                ওই account-এ amount receive হবে।
                                No Finance Movement রাখলে শুধু
                                liability outstanding বাড়বে.

                            </Alert>

                        </Stack>
                    }


                    {
                        mode === "repay"
                        &&
                        <Stack spacing={1.6}>

                            <TextField
                                required
                                type="date"
                                label="Repayment Date"
                                value={
                                    form.transaction_date
                                }
                                InputLabelProps={{
                                    shrink:
                                        true,
                                }}
                                onChange={
                                    event =>
                                        setForm({
                                            ...form,

                                            transaction_date:
                                                event.target.value,
                                        })
                                }
                                sx={fieldSx}
                            />


                            <Box
                                sx={{
                                    display:
                                        "grid",

                                    gridTemplateColumns:
                                        "1fr 1fr",

                                    gap:
                                        1.5,
                                }}
                            >

                                <TextField
                                    type="number"
                                    label="Principal Amount"
                                    value={
                                        form.principal_amount
                                    }
                                    inputProps={{
                                        min:
                                            0,

                                        step:
                                            "0.01",
                                    }}
                                    onChange={
                                        event =>
                                            setForm({
                                                ...form,

                                                principal_amount:
                                                    event.target.value,
                                            })
                                    }
                                    sx={fieldSx}
                                />


                                <TextField
                                    type="number"
                                    label="Interest Amount"
                                    value={
                                        form.interest_amount
                                    }
                                    inputProps={{
                                        min:
                                            0,

                                        step:
                                            "0.01",
                                    }}
                                    onChange={
                                        event =>
                                            setForm({
                                                ...form,

                                                interest_amount:
                                                    event.target.value,
                                            })
                                    }
                                    sx={fieldSx}
                                />

                            </Box>


                            {
                                financeSelect(
                                    true
                                )
                            }


                            <TextField
                                label="Reference"
                                value={
                                    form.reference
                                }
                                onChange={
                                    event =>
                                        setForm({
                                            ...form,

                                            reference:
                                                event.target.value,
                                        })
                                }
                                sx={fieldSx}
                            />


                            <TextField
                                multiline
                                minRows={3}
                                label="Notes"
                                value={
                                    form.notes
                                }
                                onChange={
                                    event =>
                                        setForm({
                                            ...form,

                                            notes:
                                                event.target.value,
                                        })
                                }
                                sx={fieldSx}
                            />


                            <Paper
                                elevation={0}
                                sx={{
                                    p:
                                        1.4,

                                    border:
                                        "1px solid #263445",

                                    borderRadius:
                                        "10px",

                                    backgroundColor:
                                        "#0d151f",
                                }}
                            >

                                <Stack
                                    direction="row"
                                    justifyContent="space-between"
                                >

                                    <Typography
                                        sx={{
                                            color:
                                                "#9aa6b4",

                                            fontSize:
                                                11,

                                            fontWeight:
                                                700,
                                        }}
                                    >
                                        Total Payment
                                    </Typography>

                                    <Typography
                                        sx={{
                                            color:
                                                "#22c55e",

                                            fontSize:
                                                15,

                                            fontWeight:
                                                800,

                                            fontFamily:
                                                '"Nirmala UI","Segoe UI",sans-serif',
                                        }}
                                    >
                                        {
                                            money(
                                                totalRepayment
                                            )
                                        }
                                    </Typography>

                                </Stack>


                                {
                                    selectedAccount
                                    &&
                                    selectedAccount.balance !== undefined
                                    &&
                                    <Typography
                                        sx={{
                                            mt:
                                                0.6,

                                            textAlign:
                                                "right",

                                            color:
                                                "#7f8b99",

                                            fontSize:
                                                10,
                                        }}
                                    >
                                        Available:{" "}
                                        {
                                            money(
                                                selectedAccount.balance
                                            )
                                        }
                                    </Typography>
                                }

                            </Paper>


                            <Alert severity="warning">

                                Principal outstanding কমাবে।
                                Interest principal কমাবে না এবং
                                Interest Expense হিসেবে record হবে.

                            </Alert>

                        </Stack>
                    }


                    {
                        mode === "edit"
                        &&
                        <Box
                            sx={{
                                display:
                                    "grid",

                                gridTemplateColumns: {
                                    xs:
                                        "1fr",

                                    md:
                                        "repeat(2,minmax(0,1fr))",
                                },

                                gap:
                                    1.6,
                            }}
                        >

                            <TextField
                                required
                                label="Liability Title"
                                value={
                                    form.title
                                }
                                onChange={
                                    event =>
                                        setForm({
                                            ...form,

                                            title:
                                                event.target.value,
                                        })
                                }
                                sx={fieldSx}
                            />


                            <TextField
                                select
                                required
                                label="Liability Type"
                                value={
                                    form.liability_type
                                }
                                onChange={
                                    event =>
                                        setForm({
                                            ...form,

                                            liability_type:
                                                event.target.value,
                                        })
                                }
                                sx={fieldSx}
                            >

                                {
                                    liabilityTypes.map(
                                        type => (

                                            <MenuItem
                                                key={type}
                                                value={type}
                                            >
                                                {type}
                                            </MenuItem>
                                        )
                                    )
                                }

                            </TextField>


                            <TextField
                                label="Creditor Name"
                                value={
                                    form.creditor_name
                                }
                                onChange={
                                    event =>
                                        setForm({
                                            ...form,

                                            creditor_name:
                                                event.target.value,
                                        })
                                }
                                sx={fieldSx}
                            />


                            <TextField
                                label="Creditor Company"
                                value={
                                    form.creditor_company
                                }
                                onChange={
                                    event =>
                                        setForm({
                                            ...form,

                                            creditor_company:
                                                event.target.value,
                                        })
                                }
                                sx={fieldSx}
                            />


                            <TextField
                                type="tel"
                                label="Creditor Mobile Number"
                                value={
                                    form.creditor_mobile
                                }
                                inputProps={{
                                    maxLength:
                                        30,
                                }}
                                onChange={
                                    event =>
                                        setForm({
                                            ...form,

                                            creditor_mobile:
                                                event.target.value,
                                        })
                                }
                                sx={fieldSx}
                            />


                            <TextField
                                label="Creditor Address"
                                value={
                                    form.creditor_address
                                }
                                onChange={
                                    event =>
                                        setForm({
                                            ...form,

                                            creditor_address:
                                                event.target.value,
                                        })
                                }
                                sx={fieldSx}
                            />

                            <TextField
                                label="Reference Number"
                                value={
                                    form.reference_number
                                }
                                onChange={
                                    event =>
                                        setForm({
                                            ...form,

                                            reference_number:
                                                event.target.value,
                                        })
                                }
                                sx={fieldSx}
                            />


                            <TextField
                                type="date"
                                label="Due Date"
                                value={
                                    form.due_date
                                }
                                InputLabelProps={{
                                    shrink:
                                        true,
                                }}
                                onChange={
                                    event =>
                                        setForm({
                                            ...form,

                                            due_date:
                                                event.target.value,
                                        })
                                }
                                sx={fieldSx}
                            />


                            <TextField
                                type="number"
                                label="Interest Rate (%)"
                                value={
                                    form.interest_rate
                                }
                                inputProps={{
                                    min:
                                        0,

                                    step:
                                        "0.01",
                                }}
                                onChange={
                                    event =>
                                        setForm({
                                            ...form,

                                            interest_rate:
                                                event.target.value,
                                        })
                                }
                                sx={fieldSx}
                            />


                            <TextField
                                multiline
                                minRows={3}
                                label="Notes"
                                value={
                                    form.notes
                                }
                                onChange={
                                    event =>
                                        setForm({
                                            ...form,

                                            notes:
                                                event.target.value,
                                        })
                                }
                                sx={{
                                    ...fieldSx,

                                    gridColumn: {
                                        md:
                                            "1 / -1",
                                    },
                                }}
                            />

                        </Box>
                    }


                    {
                        mode === "close"
                        &&
                        (
                            Math.abs(
                                outstanding
                            )
                            <=
                            0.0001
                                ? (
                                    <Alert severity="warning">

                                        This liability is fully settled.
                                        Closing will mark it Closed.
                                        Historical transactions remain available.

                                    </Alert>
                                )
                                : (
                                    <Alert severity="error">

                                        Outstanding Liability must be zero before Closing.

                                    </Alert>
                                )
                        )
                    }

                </Stack>

            </DialogContent>


            <DialogActions
                sx={{
                    px:
                        2.5,

                    py:
                        1.6,

                    borderTop:
                        "1px solid #202c3a",
                }}
            >

                <Button
                    onClick={onClose}
                    disabled={saving}
                    sx={{
                        color:
                            "#9aa6b4",

                        textTransform:
                            "none",

                        fontWeight:
                            700,
                    }}
                >
                    Cancel
                </Button>


                <Button
                    variant="contained"
                    disabled={
                        saving
                        ||
                        (
                            mode === "close"
                            &&
                            Math.abs(
                                outstanding
                            )
                            >
                            0.0001
                        )
                    }
                    startIcon={
                        saving
                            ? (
                                <CircularProgress
                                    size={15}
                                    color="inherit"
                                />
                            )
                            : actionIcon
                    }
                    onClick={
                        () =>
                            void submit()
                    }
                    sx={{
                        minWidth:
                            145,

                        borderRadius:
                            "10px",

                        textTransform:
                            "none",

                        fontWeight:
                            800,

                        color:
                            "#071018",

                        backgroundColor:
                            actionColor,

                        "&:hover": {
                            backgroundColor:
                                actionColor,

                            filter:
                                "brightness(1.08)",
                        },
                    }}
                >

                    {
                        saving
                            ? "Saving..."
                            : actionText
                    }

                </Button>

            </DialogActions>

        </Dialog>
    );
}