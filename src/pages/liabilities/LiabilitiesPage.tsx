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
    CircularProgress,
    Dialog,
    DialogActions,
    DialogContent,
    DialogTitle,
    IconButton,
    InputAdornment,
    MenuItem,
    Paper,
    Stack,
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
    AddCircleOutlineRounded,
    AddRounded,
    EditOutlined,
    LockOutlined,
    PaymentsOutlined,
    RefreshRounded,
    SearchRounded,
    VisibilityOutlined,
} from "@mui/icons-material";

import DashboardLayout
    from "../../components/layout/DashboardLayout";

import DashboardHeader
    from "../dashboard/DashboardHeader";

import DashboardSidebar
    from "../dashboard/DashboardSidebar";

import LiabilityService
    from "../../services/LiabilityService";

import "../../styles/expenses-kpi.css";
import "../../styles/liabilities-register.css";

import LiabilityCreateDialog from "./components/LiabilityCreateDialog";

import LiabilityActionDialog, {
    type LiabilityActionMode,
} from "./components/LiabilityActionDialog";


type LiabilityRow = {
    id: number;
    liability_number: string;
    title: string;
    liability_type: string;
    creditor_name?: string | null;
    creditor_company?: string | null;
    creditor_mobile?: string | null;
    creditor_address?: string | null;
    reference_number?: string | null;
    start_date: string;
    due_date?: string | null;
    interest_rate: number;
    opening_amount: number;
    status: string;
    total_added: number;
    principal_paid: number;
    interest_paid: number;
    outstanding: number;
    transaction_count: number;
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


const emptySummary = {
    total_liabilities: 0,
    active_liabilities: 0,
    paid_liabilities: 0,
    total_added: 0,
    principal_paid: 0,
    interest_paid: 0,
    outstanding: 0,
};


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


function formatDate(value: any): string {

    const text =
        String(value ?? "").trim();

    if (!text) {
        return "—";
    }

    const date =
        new Date(
            text.includes("T")
                ? text
                : `${text}T00:00:00`
        );

    if (
        Number.isNaN(
            date.getTime()
        )
    ) {
        return text;
    }

    return date.toLocaleDateString(
        "en-CA"
    );
}


function errorText(error: any): string {

    return String(
        error?.message
        ??
        error?.error
        ??
        error
        ??
        "Unable to load liabilities."
    );
}


function statusStyle(status: string) {

    if (status === "Active") {
        return {
            color: "#f97316",
            borderColor: "rgba(249,115,22,0.42)",
            backgroundColor: "rgba(249,115,22,0.09)",
        };
    }

    if (status === "Paid") {
        return {
            color: "#22c55e",
            borderColor: "rgba(34,197,94,0.4)",
            backgroundColor: "rgba(34,197,94,0.09)",
        };
    }

    return {
        color: "#94a3b8",
        borderColor: "rgba(148,163,184,0.32)",
        backgroundColor: "rgba(148,163,184,0.08)",
    };
}


const fieldSx = {
    "& .MuiOutlinedInput-root": {
        height: 42,
        color: "#f8fafc",
        backgroundColor: "#0b121b",
        borderRadius: "16px",

        "& fieldset": {
            borderColor: "#263445",
        },

        "&:hover fieldset": {
            borderColor: "#39495d",
        },

        "&.Mui-focused fieldset": {
            borderColor: "#f97316",
        },
    },

    "& .MuiInputLabel-root": {
        color: "#9aa7b8",
    },

    "& .MuiInputLabel-root.Mui-focused": {
        color: "#f97316",
    },

    "& input::placeholder": {
        color: "#6f7d90",
        opacity: 1,
    },

    "& .MuiSvgIcon-root": {
        color: "#a7b2c1",
    },
};


export default function LiabilitiesPage() {

    const [
        rows,
        setRows,
    ] =
        useState<LiabilityRow[]>([]);

    const [
        summary,
        setSummary,
    ] =
        useState<any>(emptySummary);

    const [
        loading,
        setLoading,
    ] =
        useState(true);

    const [
        error,
        setError,
    ] =
        useState("");

    const [
        search,
        setSearch,
    ] =
        useState("");

    const [
        status,
        setStatus,
    ] =
        useState("All");

    const [
        liabilityType,
        setLiabilityType,
    ] =
        useState("All");

    const [
        actionOpen,
        setActionOpen,
    ] =
        useState(false);


    const [
        actionMode,
        setActionMode,
    ] =
        useState<
            LiabilityActionMode |
            null
        >(null);


    const [
        actionRow,
        setActionRow,
    ] =
        useState<
            LiabilityRow |
            null
        >(null);

    const [
        createOpen,
        setCreateOpen,
    ] =
        useState(false);


    const [
        detailOpen,
        setDetailOpen,
    ] =
        useState(false);

    const [
        detailLoading,
        setDetailLoading,
    ] =
        useState(false);

    const [
        detail,
        setDetail,
    ] =
        useState<any>(null);


    const loadSummary =
        useCallback(
            async () => {

                const result =
                    await LiabilityService
                        .summary();

                setSummary(
                    unwrap(result)
                    ??
                    emptySummary
                );
            },
            []
        );


    const loadRows =
        useCallback(
            async () => {

                setLoading(true);

                try {

                    const result =
                        await LiabilityService
                            .list({
                                search,
                                status,
                                liability_type:
                                    liabilityType,
                            });

                    const data =
                        unwrap(result);

                    if (Array.isArray(data)) {
                        setRows(data);
                    }
                    else if (
                        Array.isArray(
                            data?.items
                        )
                    ) {
                        setRows(data.items);
                    }
                    else {
                        setRows([]);
                    }

                    setError("");

                }
                catch (loadError) {

                    setRows([]);

                    setError(
                        errorText(loadError)
                    );

                }
                finally {

                    setLoading(false);
                }
            },
            [
                search,
                status,
                liabilityType,
            ]
        );


    const refresh =
        useCallback(
            async () => {

                try {

                    await Promise.all([
                        loadSummary(),
                        loadRows(),
                    ]);

                }
                catch (refreshError) {

                    setError(
                        errorText(refreshError)
                    );
                }
            },
            [
                loadSummary,
                loadRows,
            ]
        );


    useEffect(
        () => {

            void loadSummary();

        },
        [loadSummary]
    );


    useEffect(
        () => {

            const timer =
                window.setTimeout(
                    () => {
                        void loadRows();
                    },
                    180
                );

            return () =>
                window.clearTimeout(timer);

        },
        [loadRows]
    );


    const openDetail =
        async (
            row: LiabilityRow
        ) => {

            setDetailOpen(true);
            setDetailLoading(true);
            setDetail(null);
            setError("");

            try {

                const result =
                    await LiabilityService
                        .detail(row.id);

                setDetail(
                    unwrap(result)
                );

            }
            catch (detailError) {

                setError(
                    errorText(detailError)
                );

                setDetailOpen(false);

            }
            finally {

                setDetailLoading(false);
            }
        };


    const openAction =
        (
            mode:
                LiabilityActionMode,

            row:
                LiabilityRow
        ) => {

            setActionRow(
                row
            );

            setActionMode(
                mode
            );

            setActionOpen(
                true
            );
        };

    const cards =
        useMemo(
            () => [

                {
                    key:
                        "today",

                    label:
                        "Total Liabilities",

                    value:
                        String(
                            Number(
                                summary
                                    ?.total_liabilities
                                ??
                                0
                            )
                        ),
                },

                {
                    key:
                        "week",

                    label:
                        "Total Added",

                    value:
                        money(
                            summary
                                ?.total_added
                        ),
                },

                {
                    key:
                        "month",

                    label:
                        "Principal Paid",

                    value:
                        money(
                            summary
                                ?.principal_paid
                        ),
                },

                {
                    key:
                        "year",

                    label:
                        "Interest Paid",

                    value:
                        money(
                            summary
                                ?.interest_paid
                        ),
                },

                {
                    key:
                        "total",

                    label:
                        "Outstanding",

                    value:
                        money(
                            summary
                                ?.outstanding
                        ),
                },

            ],
            [
                summary,
            ]
        );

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
                className="spectra-liabilities-page"
                sx={{
                    minHeight:
                        "100%",
                    p: {
                        xs: 1.5,
                        lg: 2,
                    },
                    background:
                        "linear-gradient(180deg, #0b1118 0%, #0b1118 55%, #0d1117 100%)",
                    color:
                        "#f8fafc",
                }}
            >

                {/* HEADER */}

                <Stack
                    direction={{
                        xs:
                            "column",
                        md:
                            "row",
                    }}
                    justifyContent="space-between"
                    alignItems={{
                        xs:
                            "stretch",
                        md:
                            "center",
                    }}
                    spacing={2}
                    sx={{
                        mb:
                            2,
                    }}
                >

                    <Box>

                        <Typography
                            sx={{
                                fontSize:
                                    11,
                                fontWeight:
                                    800,
                                color:
                                    "#f97316",
                                letterSpacing:
                                    "0.08em",
                            }}
                        >
                            LIABILITY MANAGEMENT
                        </Typography>

                        <Typography
                            sx={{
                                mt:
                                    0.2,
                                fontSize:
                                    25,
                                lineHeight:
                                    1.2,
                                fontWeight:
                                    800,
                                color:
                                    "#f8fafc",
                            }}
                        >
                            Liabilities
                        </Typography>

                        <Typography
                            sx={{
                                mt:
                                    0.5,
                                fontSize:
                                    12,
                                color:
                                    "#8e9bad",
                            }}
                        >
                            Track liabilities, repayments,
                            interest and outstanding balances.
                        </Typography>

                    </Box>


                    <Stack
                        className="spectra-liability-header-actions"
                        direction="row"
                        spacing={1}
                        alignItems="center"
                    >
                    <Button
                        variant="contained"
                        startIcon={
                            <AddRounded />
                        }
                        onClick={
                            () =>
                                setCreateOpen(
                                    true
                                )
                        }
                        sx={{
                            height:
                                38,
                            px:
                                2,
                            color:
                                "#111827",
                            backgroundColor:
                                "#ff7a18",
                            borderRadius:
                                "18px",
                            textTransform:
                                "none",
                            fontSize:
                                12,
                            fontWeight:
                                800,

                            "&:hover": {
                                backgroundColor:
                                    "#ff8b36",
                            },
                        }}
                    >
                        New Liability
                    </Button>

                    <Button
                        variant="outlined"
                        startIcon={
                            <RefreshRounded />
                        }
                        onClick={
                            () =>
                                void refresh()
                        }
                        sx={{
                            height:
                                38,
                            px:
                                2,
                            color:
                                "#f97316",
                            borderColor:
                                "#f97316",
                            borderRadius:
                                "18px",
                            textTransform:
                                "none",
                            fontSize:
                                12,
                            fontWeight:
                                800,

                            "&:hover": {
                                borderColor:
                                    "#fb923c",
                                backgroundColor:
                                    "rgba(249,115,22,0.08)",
                            },
                        }}
                    >
                        Refresh
                    </Button>
                    </Stack>

                </Stack>


                {
                    error
                    &&
                    <Alert
                        severity="error"
                        onClose={
                            () =>
                                setError("")
                        }
                        sx={{
                            mb:
                                1.5,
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


                {/* KPI CARDS - EXACT EXPENSE KPI SYSTEM */}

                <Box
                    className="spectra-expense-kpis"
                >

                    {
                        cards.map(
                            card => (

                                <Paper
                                    key={
                                        card.key
                                    }
                                    elevation={0}
                                    className={
                                        `spectra-expense-kpi spectra-expense-kpi-${card.key}`
                                    }
                                >

                                    <Typography>
                                        {card.label}
                                    </Typography>

                                    <Typography>
                                        {card.value}
                                    </Typography>

                                </Paper>
                            )
                        )
                    }

                </Box>

                {/* REGISTER */}

                <Paper
                    elevation={0}
                    className="spectra-liability-register"
                    sx={{
                        backgroundColor:
                            "#0d151f",
                        border:
                            "1px solid #223041",
                        borderRadius:
                            "14px",
                        overflow:
                            "hidden",
                        boxShadow:
                            "0 14px 40px rgba(0,0,0,0.14)",
                    }}
                >

                    {/* REGISTER TITLE + FILTERS */}

                    <Box
                        className="spectra-liability-register-toolbar"
                        sx={{
                            minHeight:
                                67,
                            px:
                                1.8,
                            py:
                                1.25,
                            display:
                                "flex",
                            alignItems:
                                "center",
                            justifyContent:
                                "space-between",
                            gap:
                                2,
                            borderBottom:
                                "1px solid #202c3a",
                        }}
                    >

                        <Box
                            sx={{
                                minWidth:
                                    190,
                            }}
                        >

                            <Typography
                                sx={{
                                    fontSize:
                                        14,
                                    fontWeight:
                                        800,
                                    color:
                                        "#f8fafc",
                                }}
                            >
                                Liability Register
                            </Typography>

                            <Typography
                                sx={{
                                    mt:
                                        0.25,
                                    fontSize:
                                        10.5,
                                    color:
                                        "#7f8da0",
                                }}
                            >
                                {rows.length} record{rows.length === 1 ? "" : "s"}
                            </Typography>

                        </Box>


                        <Stack
                            className="spectra-liability-filter-row"
                            direction="row"
                            spacing={1}
                            sx={{
                                width:
                                    "min(780px, 70%)",
                            }}
                        >

                            <TextField
                                fullWidth
                                size="small"
                                placeholder="Search liabilities..."
                                value={search}
                                onChange={
                                    event =>
                                        setSearch(
                                            event.target.value
                                        )
                                }
                                InputProps={{
                                    startAdornment: (
                                        <InputAdornment position="start">
                                            <SearchRounded
                                                sx={{
                                                    fontSize:
                                                        19,
                                                    color:
                                                        "#a7b2c1",
                                                }}
                                            />
                                        </InputAdornment>
                                    ),
                                }}
                                sx={{
                                    ...fieldSx,
                                    flex:
                                        1,
                                }}
                            />


                            <TextField
                                select
                                size="small"
                                value={status}
                                onChange={
                                    event =>
                                        setStatus(
                                            event.target.value
                                        )
                                }
                                sx={{
                                    ...fieldSx,
                                    width:
                                        170,
                                }}
                            >

                                <MenuItem value="All">
                                    All Status
                                </MenuItem>

                                <MenuItem value="Active">
                                    Active
                                </MenuItem>

                                <MenuItem value="Paid">
                                    Paid
                                </MenuItem>

                                <MenuItem value="Closed">
                                    Closed
                                </MenuItem>

                            </TextField>


                            <TextField
                                select
                                size="small"
                                value={
                                    liabilityType
                                }
                                onChange={
                                    event =>
                                        setLiabilityType(
                                            event.target.value
                                        )
                                }
                                sx={{
                                    ...fieldSx,
                                    width:
                                        225,
                                }}
                            >

                                <MenuItem value="All">
                                    All Types
                                </MenuItem>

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

                        </Stack>

                    </Box>


                    {/* TABLE */}

                    <TableContainer>

                        <Table
                            className="spectra-liability-table"
                            size="small"
                            sx={{
                                minWidth:
                                    1260,

                                "& .MuiTableCell-root": {
                                    borderColor:
                                        "#202c3a",
                                },
                            }}
                        >

                            <TableHead>

                                <TableRow
                                    sx={{
                                        backgroundColor:
                                            "#151e29",
                                    }}
                                >

                                    {
                                        [
                                            "Liability",
                                            "Type",
                                            "Creditor",
                                            "Start",
                                            "Due",
                                            "Total Added",
                                            "Principal Paid",
                                            "Interest Paid",
                                            "Outstanding",
                                            "Status",
                                            "Actions",
                                        ].map(
                                            heading => (

                                                <TableCell
                                                    key={
                                                        heading
                                                    }
                                                    align={
                                                        [
                                                            "Total Added",
                                                            "Principal Paid",
                                                            "Interest Paid",
                                                            "Outstanding",
                                                        ].includes(
                                                            heading
                                                        )
                                                            ? "right"
                                                            : heading ===
                                                              "Actions"
                                                                ? "center"
                                                                : "left"
                                                    }
                                                    sx={{
                                                        py:
                                                            1.05,
                                                        px:
                                                            1.8,
                                                        color:
                                                            "#97a4b6",
                                                        fontSize:
                                                            10.5,
                                                        fontWeight:
                                                            700,
                                                        whiteSpace:
                                                            "nowrap",
                                                    }}
                                                >
                                                    {heading}
                                                </TableCell>
                                            )
                                        )
                                    }

                                </TableRow>

                            </TableHead>


                            <TableBody>

                                {
                                    loading
                                    &&
                                    <TableRow>

                                        <TableCell
                                            colSpan={11}
                                            align="center"
                                            sx={{
                                                height:
                                                    110,
                                                color:
                                                    "#8d9aad",
                                            }}
                                        >
                                            <CircularProgress
                                                size={26}
                                                sx={{
                                                    color:
                                                        "#f97316",
                                                }}
                                            />
                                        </TableCell>

                                    </TableRow>
                                }


                                {
                                    !loading
                                    &&
                                    rows.length === 0
                                    &&
                                    <TableRow>

                                        <TableCell
                                            colSpan={11}
                                            align="center"
                                            sx={{
                                                height:
                                                    115,
                                                color:
                                                    "#7f8da0",
                                                fontSize:
                                                    11.5,
                                                backgroundColor:
                                                    "#0c141d",
                                            }}
                                        >
                                            No liabilities found.
                                        </TableCell>

                                    </TableRow>
                                }


                                {
                                    !loading
                                    &&
                                    rows.map(
                                        row => (

                                            <TableRow
                                                key={row.id}
                                                hover
                                                sx={{
                                                    backgroundColor:
                                                        "#0d151f",

                                                    "&:nth-of-type(even)": {
                                                        backgroundColor:
                                                            "#0f1822",
                                                    },

                                                    "&:hover": {
                                                        backgroundColor:
                                                            "#131e2b !important",
                                                    },
                                                }}
                                            >

                                                <TableCell
                                                    sx={{
                                                        px:
                                                            1.8,
                                                        py:
                                                            1.15,
                                                    }}
                                                >

                                                    <Typography
                                                        sx={{
                                                            fontSize:
                                                                11.5,
                                                            fontWeight:
                                                                800,
                                                            color:
                                                                "#f8fafc",
                                                        }}
                                                    >
                                                        {
                                                            row
                                                                .liability_number
                                                        }
                                                    </Typography>

                                                    <Typography
                                                        sx={{
                                                            mt:
                                                                0.2,
                                                            fontSize:
                                                                10,
                                                            color:
                                                                "#7f8da0",
                                                        }}
                                                    >
                                                        {row.title}
                                                    </Typography>

                                                </TableCell>


                                                <TableCell
                                                    sx={{
                                                        color:
                                                            "#d8dee8",
                                                        fontSize:
                                                            11,
                                                    }}
                                                >
                                                    {
                                                        row
                                                            .liability_type
                                                    }
                                                </TableCell>


                                                <TableCell>

                                                    <Typography
                                                        sx={{
                                                            fontSize:
                                                                11,
                                                            fontWeight:
                                                                700,
                                                            color:
                                                                "#f1f5f9",
                                                        }}
                                                    >
                                                        {
                                                            row
                                                                .creditor_name
                                                            ||
                                                            row
                                                                .creditor_company
                                                            ||
                                                            "—"
                                                        }
                                                    </Typography>

                                                    {
                                                        row.creditor_name
                                                        &&
                                                        row.creditor_company
                                                        &&
                                                        <Typography
                                                            sx={{
                                                                mt:
                                                                    0.1,
                                                                fontSize:
                                                                    9.5,
                                                                color:
                                                                    "#748196",
                                                            }}
                                                        >
                                                            {
                                                                row
                                                                    .creditor_company
                                                            }
                                                        </Typography>
                                                    }

                                                </TableCell>


                                                <TableCell
                                                    sx={{
                                                        color:
                                                            "#d8dee8",
                                                        fontSize:
                                                            11,
                                                        whiteSpace:
                                                            "nowrap",
                                                    }}
                                                >
                                                    {
                                                        formatDate(
                                                            row.start_date
                                                        )
                                                    }
                                                </TableCell>


                                                <TableCell
                                                    sx={{
                                                        color:
                                                            "#d8dee8",
                                                        fontSize:
                                                            11,
                                                        whiteSpace:
                                                            "nowrap",
                                                    }}
                                                >
                                                    {
                                                        formatDate(
                                                            row.due_date
                                                        )
                                                    }
                                                </TableCell>


                                                <TableCell
                                                    align="right"
                                                    sx={{
                                                        color:
                                                            "#f8fafc",
                                                        fontSize:
                                                            11,
                                                        fontWeight:
                                                            700,
                                                        whiteSpace:
                                                            "nowrap",
                                                        fontFamily:
                                                            '"Nirmala UI","Segoe UI",sans-serif',
                                                    }}
                                                >
                                                    {
                                                        money(
                                                            row.total_added
                                                        )
                                                    }
                                                </TableCell>


                                                <TableCell
                                                    align="right"
                                                    sx={{
                                                        color:
                                                            "#22c55e",
                                                        fontSize:
                                                            11,
                                                        fontWeight:
                                                            700,
                                                        whiteSpace:
                                                            "nowrap",
                                                        fontFamily:
                                                            '"Nirmala UI","Segoe UI",sans-serif',
                                                    }}
                                                >
                                                    {
                                                        money(
                                                            row.principal_paid
                                                        )
                                                    }
                                                </TableCell>


                                                <TableCell
                                                    align="right"
                                                    sx={{
                                                        color:
                                                            "#a855f7",
                                                        fontSize:
                                                            11,
                                                        fontWeight:
                                                            700,
                                                        whiteSpace:
                                                            "nowrap",
                                                        fontFamily:
                                                            '"Nirmala UI","Segoe UI",sans-serif',
                                                    }}
                                                >
                                                    {
                                                        money(
                                                            row.interest_paid
                                                        )
                                                    }
                                                </TableCell>


                                                <TableCell
                                                    align="right"
                                                    sx={{
                                                        color:
                                                            Number(
                                                                row.outstanding
                                                                ??
                                                                0
                                                            )
                                                            >
                                                            0
                                                                ? "#f97316"
                                                                : "#22c55e",
                                                        fontSize:
                                                            11,
                                                        fontWeight:
                                                            800,
                                                        whiteSpace:
                                                            "nowrap",
                                                        fontFamily:
                                                            '"Nirmala UI","Segoe UI",sans-serif',
                                                    }}
                                                >
                                                    {
                                                        money(
                                                            row.outstanding
                                                        )
                                                    }
                                                </TableCell>


                                                <TableCell>

                                                    <Chip
                                                        size="small"
                                                        label={
                                                            row.status
                                                        }
                                                        variant="outlined"
                                                        sx={{
                                                            height:
                                                                22,
                                                            fontSize:
                                                                9.5,
                                                            fontWeight:
                                                                700,
                                                            ...statusStyle(
                                                                row.status
                                                            ),
                                                        }}
                                                    />

                                                </TableCell>


                                                <TableCell
                                                    align="center"
                                                >

                                                    <Stack
                                                        direction="row"
                                                        spacing={0.45}
                                                        justifyContent="center"
                                                        alignItems="center"
                                                    >

                                                        <Tooltip title="View Details">
                                                            <IconButton
                                                                size="small"
                                                                onClick={
                                                                    () =>
                                                                        void openDetail(
                                                                            row
                                                                        )
                                                                }
                                                                sx={{
                                                                    color:
                                                                        "#ff7a18",
                                                                    border:
                                                                        "1px solid rgba(255,122,24,0.45)",
                                                                    borderRadius:
                                                                        "8px",
                                                                }}
                                                            >
                                                                <VisibilityOutlined
                                                                    sx={{
                                                                        fontSize:
                                                                            16,
                                                                    }}
                                                                />
                                                            </IconButton>
                                                        </Tooltip>


                                                        <Tooltip title="Edit Liability">
                                                            <span>
                                                                <IconButton
                                                                    size="small"
                                                                    disabled={
                                                                        row.status ===
                                                                        "Closed"
                                                                    }
                                                                    onClick={
                                                                        () =>
                                                                            openAction(
                                                                                "edit",
                                                                                row
                                                                            )
                                                                    }
                                                                    sx={{
                                                                        color:
                                                                            "#3b82f6",
                                                                        border:
                                                                            "1px solid rgba(59,130,246,0.45)",
                                                                        borderRadius:
                                                                            "8px",
                                                                    }}
                                                                >
                                                                    <EditOutlined
                                                                        sx={{
                                                                            fontSize:
                                                                                16,
                                                                        }}
                                                                    />
                                                                </IconButton>
                                                            </span>
                                                        </Tooltip>


                                                        <Tooltip title="Add Liability">
                                                            <span>
                                                                <IconButton
                                                                    size="small"
                                                                    disabled={
                                                                        row.status ===
                                                                        "Closed"
                                                                    }
                                                                    onClick={
                                                                        () =>
                                                                            openAction(
                                                                                "add",
                                                                                row
                                                                            )
                                                                    }
                                                                    sx={{
                                                                        color:
                                                                            "#06b6d4",
                                                                        border:
                                                                            "1px solid rgba(6,182,212,0.45)",
                                                                        borderRadius:
                                                                            "8px",
                                                                    }}
                                                                >
                                                                    <AddCircleOutlineRounded
                                                                        sx={{
                                                                            fontSize:
                                                                                16,
                                                                        }}
                                                                    />
                                                                </IconButton>
                                                            </span>
                                                        </Tooltip>


                                                        <Tooltip title="Repayment">
                                                            <span>
                                                                <IconButton
                                                                    size="small"
                                                                    disabled={
                                                                        row.status ===
                                                                        "Closed"
                                                                    }
                                                                    onClick={
                                                                        () =>
                                                                            openAction(
                                                                                "repay",
                                                                                row
                                                                            )
                                                                    }
                                                                    sx={{
                                                                        color:
                                                                            "#22c55e",
                                                                        border:
                                                                            "1px solid rgba(34,197,94,0.45)",
                                                                        borderRadius:
                                                                            "8px",
                                                                    }}
                                                                >
                                                                    <PaymentsOutlined
                                                                        sx={{
                                                                            fontSize:
                                                                                16,
                                                                        }}
                                                                    />
                                                                </IconButton>
                                                            </span>
                                                        </Tooltip>


                                                        <Tooltip
                                                            title={
                                                                Math.abs(
                                                                    Number(
                                                                        row.outstanding
                                                                        ??
                                                                        0
                                                                    )
                                                                )
                                                                >
                                                                0.0001
                                                                    ? "Outstanding must be zero before Closing"
                                                                    : "Close Liability"
                                                            }
                                                        >
                                                            <span>
                                                                <IconButton
                                                                    size="small"
                                                                    disabled={
                                                                        row.status ===
                                                                        "Closed"
                                                                        ||
                                                                        Math.abs(
                                                                            Number(
                                                                                row.outstanding
                                                                                ??
                                                                                0
                                                                            )
                                                                        )
                                                                        >
                                                                        0.0001
                                                                    }
                                                                    onClick={
                                                                        () =>
                                                                            openAction(
                                                                                "close",
                                                                                row
                                                                            )
                                                                    }
                                                                    sx={{
                                                                        color:
                                                                            "#ef4444",
                                                                        border:
                                                                            "1px solid rgba(239,68,68,0.45)",
                                                                        borderRadius:
                                                                            "8px",
                                                                    }}
                                                                >
                                                                    <LockOutlined
                                                                        sx={{
                                                                            fontSize:
                                                                                16,
                                                                        }}
                                                                    />
                                                                </IconButton>
                                                            </span>
                                                        </Tooltip>

                                                    </Stack>

                                                </TableCell>

                                            </TableRow>
                                        )
                                    )
                                }

                            </TableBody>

                        </Table>

                    </TableContainer>

                </Paper>

            </Box>


            <LiabilityActionDialog
                open={
                    actionOpen
                }
                mode={
                    actionMode
                }
                liability={
                    actionRow
                }
                onClose={
                    () => {

                        setActionOpen(
                            false
                        );

                        setActionMode(
                            null
                        );

                        setActionRow(
                            null
                        );
                    }
                }
                onCompleted={
                    async () => {

                        await refresh();
                    }
                }
            />

            <LiabilityCreateDialog
                open={
                    createOpen
                }
                onClose={
                    () =>
                        setCreateOpen(
                            false
                        )
                }
                onCreated={
                    async () => {

                        await refresh();
                    }
                }
            />

            {/* DETAIL DIALOG */}

            <Dialog
                open={detailOpen}
                onClose={
                    () =>
                        setDetailOpen(false)
                }
                fullWidth
                maxWidth="lg"
                PaperProps={{
                    sx: {
                        backgroundColor:
                            "#0d151f",
                        color:
                            "#f8fafc",
                        border:
                            "1px solid #263445",
                        borderRadius:
                            "14px",
                    },
                }}
            >

                <DialogTitle
                    sx={{
                        fontSize:
                            17,
                        fontWeight:
                            800,
                        borderBottom:
                            "1px solid #202c3a",
                    }}
                >
                    Liability Details
                </DialogTitle>


                <DialogContent
                    sx={{
                        pt:
                            "20px !important",
                    }}
                >

                    {
                        detailLoading
                        &&
                        <Box
                            sx={{
                                py:
                                    8,
                                textAlign:
                                    "center",
                            }}
                        >
                            <CircularProgress
                                sx={{
                                    color:
                                        "#f97316",
                                }}
                            />
                        </Box>
                    }


                    {
                        !detailLoading
                        &&
                        detail
                        &&
                        <Stack spacing={2}>

                            <Box
                                sx={{
                                    display:
                                        "grid",
                                    gridTemplateColumns: {
                                        xs:
                                            "1fr",
                                        sm:
                                            "repeat(2,1fr)",
                                        lg:
                                            "repeat(4,1fr)",
                                    },
                                    gap:
                                        1,
                                }}
                            >

                                {
                                    [
                                        [
                                            "Liability Number",
                                            detail.liability_number ?? "—",
                                        ],
                                        [
                                            "Title",
                                            detail.title ?? "—",
                                        ],
                                        [
                                            "Type",
                                            detail.liability_type ?? "—",
                                        ],
                                        [
                                            "Status",
                                            detail.status ?? "—",
                                        ],
                                        [
                                            "Creditor",
                                            detail.creditor_name
                                            ||
                                            detail.creditor_company
                                            ||
                                            "—",
                                        ],
                                        [
                                            "Creditor Mobile",
                                            detail.creditor_mobile
                                            ||
                                            "—",
                                        ],
                                        [
                                            "Creditor Address",
                                            detail.creditor_address
                                            ||
                                            "—",
                                        ],
                                        [
                                            "Start Date",
                                            formatDate(
                                                detail.start_date
                                            ),
                                        ],
                                        [
                                            "Due Date",
                                            formatDate(
                                                detail.due_date
                                            ),
                                        ],
                                        [
                                            "Outstanding",
                                            money(
                                                detail.outstanding
                                            ),
                                        ],
                                    ].map(
                                        item => (

                                            <Paper
                                                key={
                                                    String(item[0])
                                                }
                                                elevation={0}
                                                sx={{
                                                    p:
                                                        1.4,
                                                    backgroundColor:
                                                        "#111b26",
                                                    border:
                                                        "1px solid #263445",
                                                    borderRadius:
                                                        "10px",
                                                }}
                                            >

                                                <Typography
                                                    sx={{
                                                        fontSize:
                                                            9.5,
                                                        fontWeight:
                                                            800,
                                                        color:
                                                            "#748196",
                                                        textTransform:
                                                            "uppercase",
                                                    }}
                                                >
                                                    {item[0]}
                                                </Typography>

                                                <Typography
                                                    sx={{
                                                        mt:
                                                            0.45,
                                                        fontSize:
                                                            12.5,
                                                        fontWeight:
                                                            700,
                                                        color:
                                                            "#f8fafc",
                                                        fontFamily:
                                                            item[0] ===
                                                            "Outstanding"
                                                                ? '"Nirmala UI","Segoe UI",sans-serif'
                                                                : undefined,
                                                    }}
                                                >
                                                    {item[1]}
                                                </Typography>

                                            </Paper>
                                        )
                                    )
                                }

                            </Box>


                            <Typography
                                sx={{
                                    fontSize:
                                        14,
                                    fontWeight:
                                        800,
                                }}
                            >
                                Transaction History
                            </Typography>


                            <Paper
                                elevation={0}
                                sx={{
                                    backgroundColor:
                                        "#0b121b",
                                    border:
                                        "1px solid #263445",
                                    borderRadius:
                                        "10px",
                                    overflow:
                                        "hidden",
                                }}
                            >

                                <TableContainer>

                                    <Table
                                        size="small"
                                        sx={{
                                            minWidth:
                                                900,

                                            "& .MuiTableCell-root": {
                                                borderColor:
                                                    "#202c3a",
                                            },
                                        }}
                                    >

                                        <TableHead>

                                            <TableRow
                                                sx={{
                                                    backgroundColor:
                                                        "#151e29",
                                                }}
                                            >

                                                {
                                                    [
                                                        "Transaction",
                                                        "Date",
                                                        "Type",
                                                        "Principal",
                                                        "Interest",
                                                        "Amount",
                                                        "Finance",
                                                        "Reference",
                                                    ].map(
                                                        heading => (

                                                            <TableCell
                                                                key={
                                                                    heading
                                                                }
                                                                align={
                                                                    [
                                                                        "Principal",
                                                                        "Interest",
                                                                        "Amount",
                                                                    ].includes(
                                                                        heading
                                                                    )
                                                                        ? "right"
                                                                        : "left"
                                                                }
                                                                sx={{
                                                                    color:
                                                                        "#97a4b6",
                                                                    fontSize:
                                                                        10,
                                                                    fontWeight:
                                                                        700,
                                                                }}
                                                            >
                                                                {heading}
                                                            </TableCell>
                                                        )
                                                    )
                                                }

                                            </TableRow>

                                        </TableHead>


                                        <TableBody>

                                            {
                                                Array.isArray(
                                                    detail.transactions
                                                )
                                                &&
                                                detail.transactions.map(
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
                                                                        "#f8fafc",
                                                                    fontSize:
                                                                        10.5,
                                                                    fontWeight:
                                                                        700,
                                                                }}
                                                            >
                                                                {
                                                                    transaction
                                                                        .transaction_number
                                                                }
                                                            </TableCell>

                                                            <TableCell
                                                                sx={{
                                                                    color:
                                                                        "#d6dde7",
                                                                    fontSize:
                                                                        10.5,
                                                                }}
                                                            >
                                                                {
                                                                    formatDate(
                                                                        transaction
                                                                            .transaction_date
                                                                    )
                                                                }
                                                            </TableCell>

                                                            <TableCell
                                                                sx={{
                                                                    color:
                                                                        "#d6dde7",
                                                                    fontSize:
                                                                        10.5,
                                                                }}
                                                            >
                                                                {
                                                                    transaction
                                                                        .transaction_type
                                                                }
                                                            </TableCell>

                                                            <TableCell
                                                                align="right"
                                                                sx={{
                                                                    color:
                                                                        "#d6dde7",
                                                                    fontSize:
                                                                        10.5,
                                                                }}
                                                            >
                                                                {
                                                                    money(
                                                                        transaction
                                                                            .principal_amount
                                                                    )
                                                                }
                                                            </TableCell>

                                                            <TableCell
                                                                align="right"
                                                                sx={{
                                                                    color:
                                                                        "#a855f7",
                                                                    fontSize:
                                                                        10.5,
                                                                }}
                                                            >
                                                                {
                                                                    money(
                                                                        transaction
                                                                            .interest_amount
                                                                    )
                                                                }
                                                            </TableCell>

                                                            <TableCell
                                                                align="right"
                                                                sx={{
                                                                    color:
                                                                        "#f8fafc",
                                                                    fontSize:
                                                                        10.5,
                                                                    fontWeight:
                                                                        700,
                                                                }}
                                                            >
                                                                {
                                                                    money(
                                                                        transaction
                                                                            .amount
                                                                    )
                                                                }
                                                            </TableCell>

                                                            <TableCell
                                                                sx={{
                                                                    color:
                                                                        "#d6dde7",
                                                                    fontSize:
                                                                        10.5,
                                                                }}
                                                            >
                                                                {
                                                                    transaction
                                                                        .finance_account_type
                                                                    ||
                                                                    "—"
                                                                }
                                                            </TableCell>

                                                            <TableCell
                                                                sx={{
                                                                    color:
                                                                        "#d6dde7",
                                                                    fontSize:
                                                                        10.5,
                                                                }}
                                                            >
                                                                {
                                                                    transaction
                                                                        .reference
                                                                    ||
                                                                    "—"
                                                                }
                                                            </TableCell>

                                                        </TableRow>
                                                    )
                                                )
                                            }


                                            {
                                                (
                                                    !Array.isArray(
                                                        detail.transactions
                                                    )
                                                    ||
                                                    detail.transactions.length ===
                                                    0
                                                )
                                                &&
                                                <TableRow>

                                                    <TableCell
                                                        colSpan={8}
                                                        align="center"
                                                        sx={{
                                                            py:
                                                                4,
                                                            color:
                                                                "#748196",
                                                        }}
                                                    >
                                                        No transactions found.
                                                    </TableCell>

                                                </TableRow>
                                            }

                                        </TableBody>

                                    </Table>

                                </TableContainer>

                            </Paper>

                        </Stack>
                    }

                </DialogContent>


                <DialogActions
                    sx={{
                        borderTop:
                            "1px solid #202c3a",
                    }}
                >

                    <Button
                        onClick={
                            () =>
                                setDetailOpen(false)
                        }
                        sx={{
                            color:
                                "#f97316",
                            textTransform:
                                "none",
                            fontWeight:
                                700,
                        }}
                    >
                        Close
                    </Button>

                </DialogActions>

            </Dialog>

        </DashboardLayout>
    );
}