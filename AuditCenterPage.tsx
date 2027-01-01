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
} from "@mui/material";

import {
    AdminPanelSettingsOutlined,
    ErrorOutlineRounded,
    FactCheckOutlined,
    LoginRounded,
    PersonRounded,
    RefreshRounded,
    SearchRounded,
} from "@mui/icons-material";

import DashboardLayout from "../../components/layout/DashboardLayout";
import DashboardHeader from "../dashboard/DashboardHeader";
import DashboardSidebar from "../dashboard/DashboardSidebar";
import { useAuth } from "../../auth/AuthContext";

import "./AuditCenterPage.css";


interface AuditUser {
    id:number;
    username:string;
    full_name:string | null;
    role_name:string | null;
}



interface AuditRow {
    id: number;
    event_uuid: string;
    user_id: number | null;
    session_id: number | null;
    username: string | null;
    role_name: string | null;
    module: string;
    action: string;
    entity_type: string | null;
    entity_id: string | null;
    outcome: string;
    details: string | null;
    occurred_at: string;
    login_time: string | null;
    logout_time: string | null;
    logout_reason: string | null;
    session_active: number | null;
}


const MODULES = [
    "All",
    "AUTH",
    "CUSTOMERS",
    "SUPPLIERS",
    "WORKORDERS",
    "INVOICES",
    "PAYMENT",
    "PAYMENTS",
    "EXPENSES",
    "FINANCE",
    "PARTNERS",
    "ASSETS",
    "LIABILITIES",
    "EMPLOYEES",
    "ATTENDANCE",
    "SETTINGS",
    "REPORTS",
    "GOVERNANCE",
];


function readableDate(value?: string | null) {
    if (!value) {
        return "—";
    }

    const normalized = value.includes("T")
        ? value
        : `${value.replace(" ", "T")}Z`;
    const date = new Date(normalized);

    if (Number.isNaN(date.getTime())) {
        return value;
    }

    return new Intl.DateTimeFormat("en-BD", {
        dateStyle: "medium",
        timeStyle: "medium",
    }).format(date);
}


export default function AuditCenterPage() {
    const { user } = useAuth();
    const isSuperAdmin = Number(user?.role_id) === 1;

    const [rows, setRows] = useState<AuditRow[]>([]);
    const [summary, setSummary] = useState<any>({});
    const [search, setSearch] = useState("");
    const [moduleName, setModuleName] = useState("All");
    const [outcome, setOutcome] = useState("All");

    const [auditUsers, setAuditUsers] =
        useState<AuditUser[]>([]);

    const [userId, setUserId] =
        useState<number | "">("");

    const [dateFrom, setDateFrom] =
        useState("");

    const [dateTo, setDateTo] =
        useState("");
    const [loading, setLoading] = useState(false);

    const [exporting, setExporting] =
        useState(false);
    const [error, setError] = useState("");

    const filter = useMemo(() => ({
        search: search.trim(),
        module: moduleName,
        outcome,
        userId,
        dateFrom,
        dateTo,
        limit: 250,
        offset: 0,
    }), [
        search,
        moduleName,
        outcome,
        userId,
        dateFrom,
        dateTo,
    ]);



    const exportPayload = () => ({

        report_name:
            "Audit Report",

        columns:[
            {
                key:"occurred_at",
                header:"Time",
            },
            {
                key:"username",
                header:"User",
            },
            {
                key:"role_name",
                header:"Role",
            },
            {
                key:"module",
                header:"Module",
            },
            {
                key:"action",
                header:"Action",
            },
            {
                key:"entity_type",
                header:"Record",
            },
            {
                key:"outcome",
                header:"Outcome",
            },
            {
                key:"details",
                header:"Details",
            },
        ],

        rows,

    });


    const exportAuditCsv = async () => {

        setExporting(true);

        try{

            await window.api
                .reports
                .exportCsv(
                    exportPayload()
                );

        }
        finally{

            setExporting(false);

        }

    };


    const exportAuditPdf = async () => {

        setExporting(true);

        try{

            await window.api
                .reports
                .exportPdf(
                    exportPayload()
                );

        }
        finally{

            setExporting(false);

        }

    };



    const load = useCallback(async () => {
        if (!isSuperAdmin) {
            return;
        }

        setLoading(true);
        setError("");

        try {
            const [
                auditResult,
                summaryResult,
                usersResult,
            ] = await Promise.all([
                window.api.governance.auditList(filter),

                window.api.governance.auditSummary(),

                window.api.governance.getAuditUsers(),
            ]);

            setRows(
                Array.isArray(auditResult?.rows)
                    ? auditResult.rows
                    : []
            );
            setSummary(summaryResult || {});


            setAuditUsers(
                Array.isArray(usersResult)
                    ? usersResult
                    : []
            );
        }
        catch (loadError: any) {
            setError(
                loadError?.message
                || "Unable to load audit history."
            );
        }
        finally {
            setLoading(false);
        }
    }, [filter, isSuperAdmin]);


    useEffect(() => {
        const timer = window.setTimeout(() => {
            void load();
        }, 180);

        return () => window.clearTimeout(timer);
    }, [load]);


    const summaryCards = [
        {
            label: "Today's Logins",
            value: Number(summary.todayLogins || 0),
            copy: `${Number(summary.activeSessions || 0)} active session(s)`,
            tone: "cyan",
            icon: <LoginRounded />,
        },
        {
            label: "Today's Events",
            value: Number(summary.todayEvents || 0),
            copy: "Verified business activity",
            tone: "orange",
            icon: <FactCheckOutlined />,
        },
        {
            label: "Failed Actions",
            value: Number(summary.failedEvents || 0),
            copy: "Includes rejected sign-in attempts",
            tone: "red",
            icon: <ErrorOutlineRounded />,
        },
        {
            label: "Total Audit Events",
            value: Number(summary.totalEvents || 0),
            copy: "Append-only history",
            tone: "violet",
            icon: <AdminPanelSettingsOutlined />,
        },


        {
            label: "RBAC Changes",
            value: Number(summary.rbacChanges || 0),
            copy: "Permission updates",
            tone: "violet",
            icon: <AdminPanelSettingsOutlined />,
        },


        {
            label: "Username Changes",
            value: Number(summary.usernameChanges || 0),
            copy: "Account identity updates",
            tone: "orange",
            icon: <PersonRounded />,
        },


        {
            label: "Active Sessions",
            value: Number(summary.activeSessions || 0),
            copy: "Currently active users",
            tone: "cyan",
            icon: <LoginRounded />,
        },

    ];


    return (
        <DashboardLayout
            sidebar={<DashboardSidebar />}
            header={<DashboardHeader />}
        >
            <Box className="spectra-audit-page">
                <Box className="spectra-audit-heading">
                    <Box>
                        <Typography className="spectra-audit-eyebrow">
                            SUPER ADMIN GOVERNANCE
                        </Typography>
                        <Typography className="spectra-audit-title">
                            Login & Activity Audit
                        </Typography>
                        <Typography className="spectra-audit-subtitle">
                            Track sign-in, sign-out and important data-changing
                            actions from one immutable audit history.
                        </Typography>
                    </Box>

                    <Button
                        variant="outlined"
                        disabled={exporting || !isSuperAdmin}
                        onClick={() => void exportAuditCsv()}
                    >
                        Export CSV
                    </Button>


                    <Button
                        variant="outlined"
                        disabled={exporting || !isSuperAdmin}
                        onClick={() => void exportAuditPdf()}
                    >
                        Export PDF
                    </Button>


                    <Button
                        startIcon={<RefreshRounded />}
                        className="spectra-audit-refresh"
                        disabled={loading || !isSuperAdmin}
                        onClick={() => void load()}
                    >
                        Refresh
                    </Button>
                </Box>

                {!isSuperAdmin && (
                    <Alert severity="error">
                        Super Admin access required.
                    </Alert>
                )}
                {error && <Alert severity="error">{error}</Alert>}

                {isSuperAdmin && (
                    <>
                        <Box className="spectra-audit-kpis">
                            {summaryCards.map((card) => (
                                <Paper
                                    elevation={0}
                                    key={card.label}
                                    className={`spectra-audit-kpi ${card.tone}`}
                                >
                                    <span className="spectra-audit-kpi-icon">
                                        {card.icon}
                                    </span>
                                    <Box>
                                        <small>{card.label}</small>
                                        <strong>{card.value}</strong>
                                        <em>{card.copy}</em>
                                    </Box>
                                </Paper>
                            ))}
                        </Box>

                        <Paper
                            elevation={0}
                            className="spectra-audit-register"
                        >
                            <Box className="spectra-audit-toolbar">
                                <Box>
                                    <Typography>Verified Audit Register</Typography>
                                    <small>{rows.length} loaded event(s)</small>
                                </Box>

                                <Box className="spectra-audit-filters">
                                    <TextField
                                        size="small"
                                        placeholder="Search user, module or action"
                                        value={search}
                                        onChange={(event) => setSearch(event.target.value)}
                                        InputProps={{
                                            startAdornment: <SearchRounded fontSize="small" />,
                                        }}
                                    />

                                    <TextField
                                        select
                                        size="small"
                                        label="Module"
                                        value={moduleName}
                                        onChange={(event) => setModuleName(event.target.value)}
                                    >
                                        {MODULES.map((item) => (
                                            <MenuItem key={item} value={item}>
                                                {item}
                                            </MenuItem>
                                        ))}
                                    </TextField>

                                    <TextField
                                        select
                                        size="small"
                                        label="Outcome"
                                        value={outcome}
                                        onChange={(event) => setOutcome(event.target.value)}
                                    >
                                        {[
                                            "All",
                                            "SUCCESS",
                                            "PENDING",
                                            "FAILED",
                                            "DENIED",
                                        ].map((item) => (
                                            <MenuItem key={item} value={item}>
                                                {item}
                                            </MenuItem>
                                        ))}
                                    </TextField>


                                    <TextField
                                        select
                                        size="small"
                                        label="User"
                                        value={userId}
                                        onChange={
                                            (event) =>
                                                setUserId(
                                                    Number(
                                                        event.target.value
                                                    )
                                                    ||
                                                    ""
                                                )
                                        }
                                    >

                                        <MenuItem value="">
                                            All Users
                                        </MenuItem>


                                        {
                                            auditUsers.map(
                                                user =>
                                                (
                                                    <MenuItem
                                                        key={user.id}
                                                        value={user.id}
                                                    >
                                                        {
                                                            user.full_name
                                                            ||
                                                            user.username
                                                        }

                                                        {
                                                            user.role_name
                                                            &&
                                                            ` (${user.role_name})`
                                                        }
                                                    </MenuItem>
                                                )
                                            )
                                        }

                                    </TextField>

                                </Box>
                            </Box>


                            <Paper
                                elevation={0}
                                sx={{
                                    mt:2,
                                    p:2,
                                }}
                            >

                                <Typography
                                    variant="h6"
                                    fontWeight={700}
                                    sx={{
                                        mb:1,
                                    }}
                                >
                                    Top Active Users
                                </Typography>


                                {
                                    Array.isArray(summary.topUsers)
                                    &&
                                    summary.topUsers.length > 0
                                    ?

                                    summary.topUsers.map(
                                        (
                                            item:any,
                                            index:number
                                        ) =>
                                        (
                                            <Box
                                                key={index}
                                                sx={{
                                                    display:"flex",
                                                    justifyContent:"space-between",
                                                    py:0.5,
                                                }}
                                            >

                                                <Box>

                                                    <strong>
                                                        {
                                                            item.username
                                                        }
                                                    </strong>


                                                    <Typography
                                                        variant="body2"
                                                    >
                                                        {
                                                            item.role
                                                        }
                                                    </Typography>

                                                </Box>


                                                <Typography>
                                                    {
                                                        item.events
                                                    }
                                                    {" "}
                                                    events
                                                </Typography>


                                            </Box>
                                        )
                                    )

                                    :

                                    <Typography>
                                        No user activity data.
                                    </Typography>
                                }

                            </Paper>



                            <TableContainer>
                                <Table stickyHeader>
                                    <TableHead>
                                        <TableRow>
                                            <TableCell>Time</TableCell>
                                            <TableCell>User</TableCell>
                                            <TableCell>Session</TableCell>
                                            <TableCell>Module</TableCell>
                                            <TableCell>Action</TableCell>
                                            <TableCell>Record</TableCell>
                                            <TableCell>Outcome</TableCell>
                                            <TableCell>Details</TableCell>
                                        </TableRow>
                                    </TableHead>

                                    <TableBody>
                                        {rows.length === 0 ? (
                                            <TableRow>
                                                <TableCell colSpan={8} align="center">
                                                    No matching audit event found.
                                                </TableCell>
                                            </TableRow>
                                        ) : rows.map((row) => (
                                            <TableRow key={row.id} hover>
                                                <TableCell>
                                                    <strong className="spectra-audit-time">
                                                        {readableDate(row.occurred_at)}
                                                    </strong>
                                                </TableCell>
                                                <TableCell>
                                                    <strong>{row.username || "Unknown"}</strong>
                                                    <small>{row.role_name || "—"}</small>
                                                </TableCell>
                                                <TableCell>
                                                    <span>#{row.session_id || "—"}</span>
                                                    <small>
                                                        {row.action === "LOGOUT"
                                                            ? readableDate(row.logout_time)
                                                            : row.session_active
                                                                ? "Active"
                                                                : "Closed"}
                                                    </small>
                                                </TableCell>
                                                <TableCell>

                                                    {
                                                        row.module
                                                    }


                                                    {
                                                        row.module === "RBAC"
                                                        &&
                                                        row.action === "UPDATE_ROLE_PERMISSION"
                                                        &&
                                                        (
                                                            <Chip
                                                                size="small"
                                                                label="Permission Change"
                                                                sx={{
                                                                    ml:1,
                                                                }}
                                                            />
                                                        )
                                                    }

                                                </TableCell>


                                                <TableCell>
                                                    {row.action}
                                                </TableCell>
                                                <TableCell>
                                                    {row.entity_type || "—"}
                                                    <small>{row.entity_id || ""}</small>
                                                </TableCell>
                                                <TableCell>
                                                    <Chip
                                                        size="small"
                                                        label={row.outcome}
                                                        className={`spectra-audit-outcome ${row.outcome.toLowerCase()}`}
                                                    />
                                                </TableCell>
                                                <TableCell>{row.details || "—"}</TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            </TableContainer>
                        </Paper>
                    </>
                )}
            </Box>
        </DashboardLayout>
    );
}
