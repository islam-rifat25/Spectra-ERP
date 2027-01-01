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
    AccountBalanceOutlined,
    AddRounded,
} from "@mui/icons-material";

import LiabilityService
    from "../../../services/LiabilityService";


type Props = {
    open: boolean;

    onClose:
        () => void;

    onCreated:
        () =>
            void |
            Promise<void>;
};


type FinanceAccount = {
    key: string;
    account_type: string;
    account_id: number | null;
    label: string;
    balance?: number;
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


function errorText(error: any): string {

    return String(
        error?.message
        ??
        error?.error
        ??
        error
        ??
        "Liability could not be created."
    );
}


function money(value: any): string {

    const number =
        Number(value ?? 0);

    return `\u09F3 ${(
        Number.isFinite(number)
            ? number
            : 0
    ).toLocaleString(
        "en-BD",
        {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
        }
    )}`;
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


    if (
        text.includes("bank")
    ) {
        return "Bank";
    }


    if (
        text.includes("cash")
    ) {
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


    const walk =
        (
            node: any,
            typeHint = ""
        ) => {

            if (
                Array.isArray(node)
            ) {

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
                !node
                ||
                typeof node !==
                "object"
            ) {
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
                    typeHint
                );


            const accountId =
                Number(
                    node.account_id
                    ??
                    node.id
                    ??
                    node.bank_account_id
                    ??
                    node.mobile_banking_account_id
                    ??
                    0
                );


            if (
                accountType
                &&
                (
                    accountType === "Cash"
                    ||
                    (
                        Number.isInteger(accountId)
                        &&
                        accountId > 0
                    )
                )
            ) {

                const names =
                    [
                        node.account_name,
                        node.name,
                        node.title,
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


                const label =
                    Array.from(
                        new Set(names)
                    ).join(
                        " · "
                    )
                    ||
                    (
                        accountType === "Cash"
                            ? "Main Cash"
                            : `${accountType} #${accountId}`
                    );


                const balance =
                    Number(
                        node.current_balance
                        ??
                        node.balance
                        ??
                        node.available_balance
                    );


                const key =
                    accountType === "Cash"
                        ? "Cash:main"
                        : `${accountType}:${accountId}`;


                if (
                    !seen.has(key)
                ) {

                    seen.add(key);

                    result.push({
                        key,
                        account_type:
                            accountType,
                        account_id:
                            accountType === "Cash"
                                ? null
                                : accountId,
                        label,
                        balance:
                            Number.isFinite(balance)
                                ? balance
                                : undefined,
                    });
                }
            }


            Object.entries(
                node
            ).forEach(
                (
                    [
                        key,
                        value,
                    ]
                ) => {

                    if (
                        value
                        &&
                        typeof value ===
                        "object"
                    ) {

                        walk(
                            value,
                            detectFinanceType(key)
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

    const accountTypeOrder:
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
                    accountTypeOrder[
                        a.account_type
                    ]
                    ??
                    99
                )
                -
                (
                    accountTypeOrder[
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

    "& textarea": {
        color:
            "#f1f5f9",
    },
};


export default function LiabilityCreateDialog({
    open,
    onClose,
    onCreated,
}: Props) {

    const [
        saving,
        setSaving,
    ] =
        useState(false);


    const [
        accountLoading,
        setAccountLoading,
    ] =
        useState(false);


    const [
        accounts,
        setAccounts,
    ] =
        useState<FinanceAccount[]>(
            []
        );


    const [
        error,
        setError,
    ] =
        useState("");


    const [
        form,
        setForm,
    ] =
        useState({
            title: "",
            liability_type:
                "Bank Loan",
            creditor_name: "",
            creditor_company: "",
            creditor_mobile: "",
            creditor_address: "",
            reference_number: "",
            start_date:
                today(),
            due_date: "",
            interest_rate:
                "",
            amount: "",
            entry_type:
                "Opening",
            finance_key: "",
            notes: "",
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


    useEffect(
        () => {

            if (!open) {
                return;
            }


            setError("");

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
        ]
    );


    const reset =
        () => {

            setForm({
                title: "",
                liability_type:
                    "Bank Loan",
                creditor_name: "",
                creditor_company: "",
                creditor_mobile: "",
                creditor_address: "",
                reference_number: "",
                start_date:
                    today(),
                due_date: "",
                interest_rate:
                    "",
                amount: "",
                entry_type:
                    "Opening",
                finance_key: "",
                notes: "",
            });

            setError("");
        };


    const close =
        () => {

            if (saving) {
                return;
            }

            reset();

            onClose();
        };


    const submit =
        async () => {

            setError("");


            if (
                !form
                    .title
                    .trim()
            ) {

                setError(
                    "Liability Title is required."
                );

                return;
            }


            const amount =
                Number(
                    form.amount
                );


            if (
                !Number.isFinite(amount)
                ||
                amount <= 0
            ) {

                setError(
                    "Liability Amount must be greater than zero."
                );

                return;
            }


            if (
                !form.start_date
            ) {

                setError(
                    "Start Date is required."
                );

                return;
            }


            if (
                form.entry_type ===
                "New Liability"
                &&
                !selectedAccount
            ) {

                setError(
                    "Finance Account is required for New Liability."
                );

                return;
            }


            setSaving(true);


            try {

                const payload: any = {

                    title:
                        form
                            .title
                            .trim(),

                    liability_type:
                        form
                            .liability_type,

                    creditor_name:
                        form
                            .creditor_name
                            .trim(),

                    creditor_company:
                        form
                            .creditor_company
                            .trim(),

                    creditor_mobile:
                        form
                            .creditor_mobile
                            .trim(),

                    creditor_address:
                        form
                            .creditor_address
                            .trim(),

                    reference_number:
                        form
                            .reference_number
                            .trim(),

                    start_date:
                        form
                            .start_date,

                    due_date:
                        form
                            .due_date,

                    interest_rate:
                        Number(
                            form
                                .interest_rate
                            ||
                            0
                        ),

                    amount,

                    entry_type:
                        form
                            .entry_type,

                    notes:
                        form
                            .notes
                            .trim(),
                };


                if (
                    form.entry_type ===
                    "New Liability"
                    &&
                    selectedAccount
                ) {

                    payload.finance_account_type =
                        selectedAccount
                            .account_type;

                    payload.finance_account_id =
                        selectedAccount
                            .account_type ===
                        "Cash"
                            ? null
                            : selectedAccount
                                .account_id;
                }


                await LiabilityService
                    .create(
                        payload
                    );


                reset();

                onClose();

                await onCreated();

            }
            catch (
                createError
            ) {

                setError(
                    errorText(
                        createError
                    )
                );

            }
            finally {

                setSaving(false);
            }
        };


    return (

        <Dialog
            open={open}
            onClose={close}
            fullWidth
            maxWidth="md"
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
                                "#ff7a18",
                            backgroundColor:
                                "rgba(255,122,24,0.11)",
                            border:
                                "1px solid rgba(255,122,24,0.45)",
                        }}
                    >
                        <AccountBalanceOutlined />
                    </Box>


                    <Box>

                        <Typography
                            sx={{
                                color:
                                    "#f8fafc",
                                fontSize:
                                    17,
                                fontWeight:
                                    800,
                            }}
                        >
                            New Liability
                        </Typography>

                        <Typography
                            sx={{
                                mt:
                                    0.2,
                                color:
                                    "#7f8b99",
                                fontSize:
                                    10.5,
                            }}
                        >
                            Record an opening liability or new funds received.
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
                        <Alert
                            severity="error"
                            sx={{
                                backgroundColor:
                                    "#2a1115",
                                color:
                                    "#fecaca",
                                border:
                                    "1px solid #7f1d1d",
                            }}
                        >
                            {error}
                        </Alert>
                    }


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
                                1.7,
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
                                            event
                                                .target
                                                .value,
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
                                            event
                                                .target
                                                .value,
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
                                            event
                                                .target
                                                .value,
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
                                            event
                                                .target
                                                .value,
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
                                            event
                                                .target
                                                .value,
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
                                            event
                                                .target
                                                .value,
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
                                            event
                                                .target
                                                .value,
                                    })
                            }
                            sx={fieldSx}
                        />


                        <TextField
                            select
                            required
                            label="Entry Type"
                            value={
                                form.entry_type
                            }
                            onChange={
                                event =>
                                    setForm({
                                        ...form,
                                        entry_type:
                                            event
                                                .target
                                                .value,

                                        finance_key:
                                            "",
                                    })
                            }
                            sx={fieldSx}
                        >

                            <MenuItem value="Opening">
                                Opening Balance
                            </MenuItem>

                            <MenuItem value="New Liability">
                                New Liability / Funds Received
                            </MenuItem>

                        </TextField>


                        <TextField
                            required
                            type="date"
                            label="Start Date"
                            value={
                                form.start_date
                            }
                            InputLabelProps={{
                                shrink:
                                    true,
                            }}
                            onChange={
                                event =>
                                    setForm({
                                        ...form,
                                        start_date:
                                            event
                                                .target
                                                .value,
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
                                            event
                                                .target
                                                .value,
                                    })
                            }
                            sx={fieldSx}
                        />


                        <TextField
                            required
                            type="number"
                            label="Liability Amount"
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
                                            event
                                                .target
                                                .value,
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
                                            event
                                                .target
                                                .value,
                                    })
                            }
                            sx={fieldSx}
                        />


                        {
                            form.entry_type ===
                            "New Liability"
                            &&
                            <TextField
                                select
                                required
                                disabled={
                                    accountLoading
                                }
                                label="Finance Account"
                                value={
                                    form.finance_key
                                }
                                onChange={
                                    event =>
                                        setForm({
                                            ...form,
                                            finance_key:
                                                event
                                                    .target
                                                    .value,
                                        })
                                }
                                sx={{
                                    ...fieldSx,

                                    gridColumn: {
                                        md:
                                            "1 / -1",
                                    },
                                }}
                            >

                                <MenuItem value="">
                                    {
                                        accountLoading
                                            ? "Loading accounts..."
                                            : "Select Finance Account"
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
                                                    account.balance !==
                                                    undefined
                                                        ? ` — ${money(account.balance)}`
                                                        : ""
                                                }
                                            </MenuItem>
                                        )
                                    )
                                }

                            </TextField>
                        }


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
                                            event
                                                .target
                                                .value,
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


                    {
                        form.entry_type ===
                        "Opening"
                        &&
                        <Paper
                            elevation={0}
                            sx={{
                                p:
                                    1.4,
                                color:
                                    "#9aa6b4",
                                backgroundColor:
                                    "#0d151f",
                                border:
                                    "1px solid #263445",
                                borderRadius:
                                    "10px",
                            }}
                        >

                            <Typography
                                sx={{
                                    fontSize:
                                        10.5,
                                    lineHeight:
                                        1.5,
                                }}
                            >
                                Opening Balance records the existing liability only.
                                It does not add money to Cash, Bank or Mobile Banking.
                            </Typography>

                        </Paper>
                    }


                    {
                        form.entry_type ===
                        "New Liability"
                        &&
                        <Paper
                            elevation={0}
                            sx={{
                                p:
                                    1.4,
                                color:
                                    "#8fd9ff",
                                backgroundColor:
                                    "rgba(6,182,212,0.06)",
                                border:
                                    "1px solid rgba(6,182,212,0.25)",
                                borderRadius:
                                    "10px",
                            }}
                        >

                            <Typography
                                sx={{
                                    fontSize:
                                        10.5,
                                    lineHeight:
                                        1.5,
                                }}
                            >
                                New Liability represents funds received.
                                The selected finance account will receive the liability amount.
                            </Typography>

                        </Paper>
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
                    onClick={close}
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
                    startIcon={
                        saving
                            ? <CircularProgress
                                size={16}
                                color="inherit"
                              />
                            : <AddRounded />
                    }
                    disabled={saving}
                    onClick={
                        () =>
                            void submit()
                    }
                    sx={{
                        px:
                            2,
                        minWidth:
                            150,
                        borderRadius:
                            "10px",
                        textTransform:
                            "none",
                        fontWeight:
                            800,
                        color:
                            "#111827",
                        backgroundColor:
                            "#ff7a18",

                        "&:hover": {
                            backgroundColor:
                                "#ff8b36",
                        },
                    }}
                >
                    {
                        saving
                            ? "Creating..."
                            : "Create Liability"
                    }
                </Button>

            </DialogActions>

        </Dialog>
    );
}