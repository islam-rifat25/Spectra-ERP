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
    CheckCircleOutlineRounded,
    FactCheckOutlined,
    PersonAddAltOutlined,
    RefreshRounded,
    UnpublishedOutlined,
} from "@mui/icons-material";

import DashboardLayout from "../../components/layout/DashboardLayout";

import DashboardHeader from "../dashboard/DashboardHeader";
import DashboardSidebar from "../dashboard/DashboardSidebar";

import {
    useAuth,
} from "../../auth/AuthContext";

import CustomerApprovalPanel from "./CustomerApprovalPanel";
import BusinessActionApprovalPanel from "./BusinessActionApprovalPanel";

import "../../styles/approvals.css";


interface SignupRequest {

    id: number;

    username: string;

    full_name: string | null;

    email: string | null;

    phone: string | null;

    approval_status: string;

    created_at: string;
}


interface Role {

    id: number;

    name: string;
}


export default function ApprovalCenterPage() {

    const { user } =
        useAuth();

    const isSuperAdmin =
        Number(
            user?.role_id
        ) === 1;


    const [
        requests,
        setRequests,
    ] = useState<SignupRequest[]>([]);


    const [
        roles,
        setRoles,
    ] = useState<Role[]>([]);


    const [
        roleSelections,
        setRoleSelections,
    ] = useState<
        Record<number, number>
    >({});


    const [
        designationSelections,
        setDesignationSelections,
    ] = useState<
        Record<number, string>
    >({});


    const [error, setError] =
        useState("");

    const [success, setSuccess] =
        useState("");

    const [loading, setLoading] =
        useState(false);


    const loadData =
        useCallback(
            async () => {

                if (!isSuperAdmin) {
                    return;
                }


                setLoading(true);
                setError("");


                try {

                    const [
                        requestResult,
                        roleResult,
                    ] =
                        await Promise.all([

                            window.api.auth
                                .pendingSignups(),

                            window.api.auth
                                .assignableRoles(),
                        ]);


                    if (
                        !requestResult?.success
                    ) {

                        throw new Error(
                            requestResult?.message ||
                            "Unable to load approval requests."
                        );
                    }


                    setRequests(
                        requestResult.requests ||
                        []
                    );


                    setRoles(
                        roleResult?.roles ||
                        []
                    );


                } catch (err: any) {

                    setError(
                        err?.message ||
                        "Unable to load Approval Center."
                    );

                } finally {

                    setLoading(false);
                }
            },
            [isSuperAdmin]
        );


    useEffect(() => {

        void loadData();

    }, [loadData]);


    const approve =
        async (
            request:
                SignupRequest
        ) => {

            const roleId =
                roleSelections[
                    request.id
                ];


            const designation =
                designationSelections[
                    request.id
                ]?.trim() ||
                "";


            if (!roleId) {

                setError(
                    "Select a Role before approval."
                );

                return;
            }


            if (!designation) {

                setError(
                    "Enter a Designation before approval."
                );

                return;
            }


            setError("");
            setSuccess("");


            try {

                const result =
                    await window.api.auth
                        .approveSignup({

                            userId:
                                request.id,

                            roleId,

                            designation,
                        });


                if (!result?.success) {

                    setError(
                        result?.message ||
                        "Approval failed."
                    );

                    return;
                }


                setSuccess(
                    `${request.username} approved as ${designation}.`
                );


                setRoleSelections(
                    (current) => {

                        const next = {
                            ...current,
                        };

                        delete next[
                            request.id
                        ];

                        return next;
                    }
                );


                setDesignationSelections(
                    (current) => {

                        const next = {
                            ...current,
                        };

                        delete next[
                            request.id
                        ];

                        return next;
                    }
                );


                await loadData();


            } catch (err: any) {

                setError(
                    err?.message ||
                    "Approval failed."
                );
            }
        };


    const reject =
        async (
            request:
                SignupRequest
        ) => {

            const reason =
                window.prompt(
                    "Reason for rejection:",
                    "Rejected by Super Admin"
                );


            if (reason === null) {
                return;
            }


            setError("");
            setSuccess("");


            try {

                const result =
                    await window.api.auth
                        .rejectSignup({

                            userId:
                                request.id,

                            reason,
                        });


                if (!result?.success) {

                    setError(
                        result?.message ||
                        "Rejection failed."
                    );

                    return;
                }


                setSuccess(
                    `${request.username} rejected.`
                );


                await loadData();


            } catch (err: any) {

                setError(
                    err?.message ||
                    "Rejection failed."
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

            <Box className="spectra-approval-page">


                <Box className="spectra-approval-heading">

                    <Box>

                        <Typography className="spectra-approval-eyebrow">
                            SUPER ADMIN CONTROL
                        </Typography>

                        <Typography className="spectra-approval-title">
                            Approval Center
                        </Typography>

                        <Typography className="spectra-approval-subtitle">
                            Approve new accounts and assign
                            their Role and Designation.
                        </Typography>

                    </Box>


                    <Button
                        startIcon={
                            <RefreshRounded />
                        }
                        className="spectra-approval-refresh"
                        onClick={() =>
                            void loadData()
                        }
                        disabled={
                            loading ||
                            !isSuperAdmin
                        }
                    >
                        Refresh
                    </Button>

                </Box>


                {!isSuperAdmin && (

                    <Alert severity="error">
                        Super Admin access required.
                    </Alert>

                )}


                {error && (

                    <Alert severity="error">
                        {error}
                    </Alert>

                )}


                {success && (

                    <Alert severity="success">
                        {success}
                    </Alert>

                )}


                {isSuperAdmin && (

                    <>

                        <Box className="spectra-approval-stats">

                            <Paper
                                elevation={0}
                                className="spectra-approval-stat"
                            >

                                <FactCheckOutlined />

                                <Box>

                                    <Typography>
                                        Pending Approvals
                                    </Typography>

                                    <strong>
                                        {
                                            requests.length
                                        }
                                    </strong>

                                </Box>

                            </Paper>


                            <Paper
                                elevation={0}
                                className="spectra-approval-stat"
                            >

                                <PersonAddAltOutlined />

                                <Box>

                                    <Typography>
                                        Account Requests
                                    </Typography>

                                    <strong>
                                        {
                                            requests.length
                                        }
                                    </strong>

                                </Box>

                            </Paper>

                        </Box>


                        <Paper
                            elevation={0}
                            className="spectra-approval-panel"
                        >

                            <TableContainer>

                                <Table>

                                    <TableHead>

                                        <TableRow>

                                            <TableCell>
                                                User
                                            </TableCell>

                                            <TableCell>
                                                Contact
                                            </TableCell>

                                            <TableCell>
                                                Requested
                                            </TableCell>

                                            <TableCell>
                                                Status
                                            </TableCell>

                                            <TableCell>
                                                Role
                                            </TableCell>

                                            <TableCell>
                                                Designation
                                            </TableCell>

                                            <TableCell align="right">
                                                Action
                                            </TableCell>

                                        </TableRow>

                                    </TableHead>


                                    <TableBody>

                                        {
                                            requests.length === 0
                                                ? (

                                                    <TableRow>

                                                        <TableCell
                                                            colSpan={7}
                                                        >

                                                            <Box className="spectra-approval-empty">

                                                                <CheckCircleOutlineRounded />

                                                                <Typography>
                                                                    No pending account approvals.
                                                                </Typography>

                                                            </Box>

                                                        </TableCell>

                                                    </TableRow>

                                                )
                                                : requests.map(
                                                    (
                                                        request
                                                    ) => (

                                                        <TableRow
                                                            key={
                                                                request.id
                                                            }
                                                        >

                                                            <TableCell>

                                                                <Typography className="spectra-approval-name">
                                                                    {
                                                                        request.full_name ||
                                                                        request.username
                                                                    }
                                                                </Typography>

                                                                <Typography className="spectra-approval-username">
                                                                    @{
                                                                        request.username
                                                                    }
                                                                </Typography>

                                                            </TableCell>


                                                            <TableCell>

                                                                <Typography className="spectra-approval-contact">
                                                                    {
                                                                        request.email ||
                                                                        "-"
                                                                    }
                                                                </Typography>

                                                                <Typography className="spectra-approval-contact">
                                                                    {
                                                                        request.phone ||
                                                                        "-"
                                                                    }
                                                                </Typography>

                                                            </TableCell>


                                                            <TableCell>
                                                                {
                                                                    request.created_at
                                                                }
                                                            </TableCell>


                                                            <TableCell>

                                                                <Chip
                                                                    label="Pending"
                                                                    size="small"
                                                                    className="spectra-approval-pending"
                                                                />

                                                            </TableCell>


                                                            <TableCell>

                                                                <TextField
                                                                    select
                                                                    size="small"
                                                                    value={
                                                                        roleSelections[
                                                                            request.id
                                                                        ] ||
                                                                        ""
                                                                    }
                                                                    onChange={(
                                                                        event
                                                                    ) =>
                                                                        setRoleSelections(
                                                                            {
                                                                                ...roleSelections,

                                                                                [request.id]:
                                                                                    Number(
                                                                                        event.target.value
                                                                                    ),
                                                                            }
                                                                        )
                                                                    }
                                                                    className="spectra-approval-role"
                                                                >

                                                                    <MenuItem value="">
                                                                        Select Role
                                                                    </MenuItem>

                                                                    {
                                                                        roles.map(
                                                                            (
                                                                                role
                                                                            ) => (

                                                                                <MenuItem
                                                                                    key={
                                                                                        role.id
                                                                                    }
                                                                                    value={
                                                                                        role.id
                                                                                    }
                                                                                >
                                                                                    {
                                                                                        role.name
                                                                                    }
                                                                                </MenuItem>

                                                                            )
                                                                        )
                                                                    }

                                                                </TextField>

                                                            </TableCell>


                                                            <TableCell>

                                                                <TextField
                                                                    size="small"
                                                                    placeholder="e.g. Senior Designer"
                                                                    value={
                                                                        designationSelections[
                                                                            request.id
                                                                        ] ||
                                                                        ""
                                                                    }
                                                                    onChange={(
                                                                        event
                                                                    ) =>
                                                                        setDesignationSelections(
                                                                            {
                                                                                ...designationSelections,

                                                                                [request.id]:
                                                                                    event.target.value,
                                                                            }
                                                                        )
                                                                    }
                                                                    className="spectra-approval-designation"
                                                                />

                                                            </TableCell>


                                                            <TableCell align="right">

                                                                <Box className="spectra-approval-actions">

                                                                    <Button
                                                                        size="small"
                                                                        startIcon={
                                                                            <CheckCircleOutlineRounded />
                                                                        }
                                                                        className="spectra-approval-approve"
                                                                        onClick={() =>
                                                                            void approve(
                                                                                request
                                                                            )
                                                                        }
                                                                    >
                                                                        Approve
                                                                    </Button>


                                                                    <Button
                                                                        size="small"
                                                                        startIcon={
                                                                            <UnpublishedOutlined />
                                                                        }
                                                                        className="spectra-approval-reject"
                                                                        onClick={() =>
                                                                            void reject(
                                                                                request
                                                                            )
                                                                        }
                                                                    >
                                                                        Reject
                                                                    </Button>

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

                    </>

                )}


                {isSuperAdmin && (
                    <CustomerApprovalPanel />
                )}

                {isSuperAdmin && (
                    <BusinessActionApprovalPanel />
                )}
            </Box>

        </DashboardLayout>
    );
}
