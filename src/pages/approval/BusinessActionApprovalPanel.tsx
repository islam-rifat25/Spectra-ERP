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
    Dialog,
    DialogActions,
    DialogContent,
    DialogTitle,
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
    RefreshRounded,
    UnpublishedOutlined,
} from "@mui/icons-material";


interface BusinessActionRequest {
    id: number;
    request_no: string;
    module: string;
    action: string;
    entity_type: string | null;
    entity_id: string | null;
    summary: string;
    status: string;
    requested_at: string;
    requester_name?: string | null;
    requester_username?: string | null;
}


export default function BusinessActionApprovalPanel() {
    const [requests, setRequests] =
        useState<BusinessActionRequest[]>([]);
    const [loading, setLoading] =
        useState(false);
    const [error, setError] =
        useState("");
    const [success, setSuccess] =
        useState("");
    const [rejecting, setRejecting] =
        useState<BusinessActionRequest | null>(null);
    const [reason, setReason] =
        useState("");


    const load = useCallback(async () => {
        setLoading(true);
        setError("");

        try {
            const result = await window.api.governance
                .pendingActions();

            setRequests(
                Array.isArray(result?.requests)
                    ? result.requests
                    : []
            );
        }
        catch (loadError: any) {
            setError(
                loadError?.message
                || "Unable to load business approvals."
            );
        }
        finally {
            setLoading(false);
        }
    }, []);


    useEffect(() => {
        void load();
    }, [load]);


    const approve = async (
        request: BusinessActionRequest
    ) => {
        if (!window.confirm(
            `Approve and execute ${request.request_no}?`
        )) {
            return;
        }

        setLoading(true);
        setError("");
        setSuccess("");

        try {
            const result = await window.api.governance
                .approveAction({
                    requestId: request.id,
                });

            setSuccess(
                result?.message
                || `${request.request_no} approved.`
            );
            await load();
        }
        catch (approveError: any) {
            setError(
                approveError?.message
                || "Approval failed."
            );
            setLoading(false);
        }
    };


    const reject = async () => {
        if (!rejecting) {
            return;
        }

        if (reason.trim().length < 3) {
            setError("Please enter a rejection reason.");
            return;
        }

        setLoading(true);
        setError("");
        setSuccess("");

        try {
            const result = await window.api.governance
                .rejectAction({
                    requestId: rejecting.id,
                    reason: reason.trim(),
                });

            setSuccess(
                result?.message
                || `${rejecting.request_no} rejected.`
            );
            setRejecting(null);
            setReason("");
            await load();
        }
        catch (rejectError: any) {
            setError(
                rejectError?.message
                || "Rejection failed."
            );
            setLoading(false);
        }
    };


    return (
        <Box className="spectra-business-approval-section">
            <Box className="spectra-customer-approval-heading">
                <Box>
                    <Typography className="spectra-customer-approval-kicker">
                        CONTROLLED BUSINESS CHANGES
                    </Typography>

                    <Typography className="spectra-customer-approval-title">
                        Business Action Approvals
                    </Typography>

                    <Typography className="spectra-customer-approval-copy">
                        Non-Super Admin data changes remain pending until
                        an authorised Super Admin approves and executes them.
                    </Typography>
                </Box>

                <Button
                    startIcon={<RefreshRounded />}
                    className="spectra-approval-refresh"
                    disabled={loading}
                    onClick={() => void load()}
                >
                    Refresh
                </Button>
            </Box>

            {error && <Alert severity="error">{error}</Alert>}
            {success && <Alert severity="success">{success}</Alert>}

            <Box className="spectra-business-approval-summary">
                <FactCheckOutlined />
                <Box>
                    <small>Pending business actions</small>
                    <strong>{requests.length}</strong>
                </Box>
            </Box>

            <Paper
                elevation={0}
                className="spectra-approval-panel"
            >
                <TableContainer>
                    <Table>
                        <TableHead>
                            <TableRow>
                                <TableCell>Request</TableCell>
                                <TableCell>Requested By</TableCell>
                                <TableCell>Module / Action</TableCell>
                                <TableCell>Summary</TableCell>
                                <TableCell>Requested</TableCell>
                                <TableCell>Status</TableCell>
                                <TableCell align="right">Action</TableCell>
                            </TableRow>
                        </TableHead>

                        <TableBody>
                            {requests.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={7}>
                                        <Box className="spectra-approval-empty">
                                            <CheckCircleOutlineRounded />
                                            <Typography>
                                                No pending business actions.
                                            </Typography>
                                        </Box>
                                    </TableCell>
                                </TableRow>
                            ) : requests.map((request) => (
                                <TableRow key={request.id}>
                                    <TableCell>
                                        <Typography className="spectra-approval-name">
                                            {request.request_no}
                                        </Typography>
                                        <Typography className="spectra-approval-username">
                                            {request.entity_type || "Record"}
                                            {request.entity_id
                                                ? ` #${request.entity_id}`
                                                : ""}
                                        </Typography>
                                    </TableCell>

                                    <TableCell>
                                        <Typography className="spectra-approval-name">
                                            {request.requester_name
                                                || request.requester_username
                                                || "User"}
                                        </Typography>
                                        <Typography className="spectra-approval-username">
                                            @{request.requester_username || "unknown"}
                                        </Typography>
                                    </TableCell>

                                    <TableCell>
                                        <Typography className="spectra-approval-name">
                                            {request.module}
                                        </Typography>
                                        <Typography className="spectra-approval-username">
                                            {request.action}
                                        </Typography>
                                    </TableCell>

                                    <TableCell>{request.summary}</TableCell>
                                    <TableCell>{request.requested_at}</TableCell>

                                    <TableCell>
                                        <Chip
                                            label={request.status}
                                            size="small"
                                            className="spectra-approval-pending"
                                        />
                                    </TableCell>

                                    <TableCell align="right">
                                        <Box className="spectra-approval-actions">
                                            <Button
                                                size="small"
                                                startIcon={<CheckCircleOutlineRounded />}
                                                className="spectra-approval-approve"
                                                disabled={loading}
                                                onClick={() => void approve(request)}
                                            >
                                                Approve
                                            </Button>

                                            <Button
                                                size="small"
                                                startIcon={<UnpublishedOutlined />}
                                                className="spectra-approval-reject"
                                                disabled={loading}
                                                onClick={() => {
                                                    setRejecting(request);
                                                    setReason("");
                                                }}
                                            >
                                                Reject
                                            </Button>
                                        </Box>
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </TableContainer>
            </Paper>

            <Dialog
                open={Boolean(rejecting)}
                onClose={() => setRejecting(null)}
                fullWidth
                maxWidth="sm"
            >
                <DialogTitle>Reject business action</DialogTitle>
                <DialogContent>
                    <TextField
                        autoFocus
                        fullWidth
                        multiline
                        minRows={3}
                        margin="dense"
                        label="Rejection reason"
                        value={reason}
                        onChange={(event) => setReason(event.target.value)}
                    />
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setRejecting(null)}>
                        Cancel
                    </Button>
                    <Button
                        color="error"
                        variant="contained"
                        onClick={() => void reject()}
                    >
                        Reject
                    </Button>
                </DialogActions>
            </Dialog>
        </Box>
    );
}
