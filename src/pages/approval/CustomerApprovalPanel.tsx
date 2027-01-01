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
    Paper,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    Typography,
} from "@mui/material";

import {
    AddCircleOutlineRounded,
    CheckCircleOutlineRounded,
    DeleteOutlineRounded,
    EditOutlined,
    RefreshRounded,
    UnpublishedOutlined,
} from "@mui/icons-material";


interface CustomerChangeRequest {

    id: number;

    action:
        | "ADD"
        | "EDIT"
        | "DELETE";

    customer_id:
        number | null;

    status: string;

    requested_by: number;

    requested_at: string;

    requested_by_username?:
        string | null;

    requested_by_name?:
        string | null;

    current_customer_code?:
        string | null;

    current_customer_name?:
        string | null;

    payload?:
        Record<string, any>;
}


const labelMap:
    Record<string, string> = {

        name:
            "Name",

        company_name:
            "Company",

        contact_person:
            "Contact Person",

        mobile:
            "Mobile",

        alternate_mobile:
            "Alternate Mobile",

        email:
            "Email",

        website:
            "Website",

        billing_address:
            "Billing Address",

        delivery_address:
            "Delivery Address",

        district:
            "District",

        area:
            "Area",

        postal_code:
            "Postal Code",

        customer_type:
            "Customer Type",

        opening_balance:
            "Opening Balance",

        opening_balance_type:
            "Balance Type",

        credit_limit:
            "Credit Limit",

        default_discount:
            "Default Discount",

        preferred_payment_method:
            "Payment Method",

        assigned_sales_person:
            "Sales Person",

        tags:
            "Tags",

        notes:
            "Notes",
    };


function actionIcon(
    action:
        CustomerChangeRequest["action"]
) {

    if (action === "ADD") {
        return (
            <AddCircleOutlineRounded />
        );
    }


    if (action === "EDIT") {
        return (
            <EditOutlined />
        );
    }


    return (
        <DeleteOutlineRounded />
    );
}


function requestTitle(
    request:
        CustomerChangeRequest
) {

    if (
        request.action ===
        "ADD"
    ) {

        return (
            request.payload?.name ||
            "New Customer"
        );
    }


    return (
        request.current_customer_name ||
        request.payload?.name ||
        `Customer #${request.customer_id}`
    );
}


function requestCode(
    request:
        CustomerChangeRequest
) {

    if (
        request.action ===
        "ADD"
    ) {

        return "ID generated after approval";
    }


    return (
        request.current_customer_code ||
        `Customer #${request.customer_id}`
    );
}


function stringifyValue(
    value: any
) {

    if (
        value === null ||
        value === undefined ||
        value === ""
    ) {
        return "-";
    }


    if (
        typeof value ===
        "boolean"
    ) {

        return value
            ? "Yes"
            : "No";
    }


    return String(value);
}


export default function CustomerApprovalPanel() {

    const [
        requests,
        setRequests,
    ] =
        useState<
            CustomerChangeRequest[]
        >([]);


    const [
        loading,
        setLoading,
    ] =
        useState(false);


    const [
        processingId,
        setProcessingId,
    ] =
        useState<number | null>(
            null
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


    const load =
        useCallback(
            async () => {

                setLoading(true);
                setError("");


                try {

                    const result =
                        await window.api
                            .customer
                            .pendingChanges();


                    if (
                        !result?.success
                    ) {

                        throw new Error(
                            result?.message ||
                            "Unable to load customer approval requests."
                        );
                    }


                    setRequests(
                        result.requests ||
                        []
                    );


                } catch (err: any) {

                    setError(
                        err?.message ||
                        "Unable to load customer approval requests."
                    );

                } finally {

                    setLoading(false);
                }
            },
            []
        );


    useEffect(() => {

        void load();

    }, [load]);


    const counts =
        useMemo(
            () => ({

                add:
                    requests.filter(
                        (item) =>
                            item.action ===
                            "ADD"
                    ).length,

                edit:
                    requests.filter(
                        (item) =>
                            item.action ===
                            "EDIT"
                    ).length,

                delete:
                    requests.filter(
                        (item) =>
                            item.action ===
                            "DELETE"
                    ).length,
            }),
            [requests]
        );


    const approve =
        async (
            request:
                CustomerChangeRequest
        ) => {

            setProcessingId(
                request.id
            );

            setError("");
            setSuccess("");


            try {

                const result =
                    await window.api
                        .customer
                        .approveChange(
                            request.id
                        );


                if (
                    !result?.success
                ) {

                    setError(
                        result?.message ||
                        "Customer approval failed."
                    );

                    return;
                }


                const extra =
                    result?.customerCode
                        ? ` ${result.customerCode}`
                        : "";


                setSuccess(
                    `Customer ${request.action} request approved.${extra}`
                );


                await load();


            } catch (err: any) {

                setError(
                    err?.message ||
                    "Customer approval failed."
                );

            } finally {

                setProcessingId(
                    null
                );
            }
        };


    const reject =
        async (
            request:
                CustomerChangeRequest
        ) => {

            const reason =
                window.prompt(
                    "Reason for rejection:",
                    "Rejected by Super Admin"
                );


            if (
                reason === null
            ) {
                return;
            }


            setProcessingId(
                request.id
            );

            setError("");
            setSuccess("");


            try {

                const result =
                    await window.api
                        .customer
                        .rejectChange({

                            requestId:
                                request.id,

                            reason,
                        });


                if (
                    !result?.success
                ) {

                    setError(
                        result?.message ||
                        "Customer request rejection failed."
                    );

                    return;
                }


                setSuccess(
                    `Customer ${request.action} request rejected.`
                );


                await load();


            } catch (err: any) {

                setError(
                    err?.message ||
                    "Customer request rejection failed."
                );

            } finally {

                setProcessingId(
                    null
                );
            }
        };


    return (

        <Box className="spectra-customer-approval-section">

            <Box className="spectra-customer-approval-heading">

                <Box>

                    <Typography className="spectra-customer-approval-kicker">
                        CUSTOMER CONTROL
                    </Typography>

                    <Typography className="spectra-customer-approval-title">
                        Customer Change Requests
                    </Typography>

                    <Typography className="spectra-customer-approval-copy">
                        Customer Add, Edit and Delete actions
                        become effective only after Super Admin approval.
                    </Typography>

                </Box>


                <Button
                    startIcon={
                        <RefreshRounded />
                    }
                    className="spectra-approval-refresh"
                    disabled={loading}
                    onClick={() =>
                        void load()
                    }
                >
                    Refresh
                </Button>

            </Box>


            {error && (

                <Alert
                    severity="error"
                    className="spectra-crm-alert"
                >
                    {error}
                </Alert>

            )}


            {success && (

                <Alert
                    severity="success"
                    className="spectra-crm-alert"
                >
                    {success}
                </Alert>

            )}


            <Box className="spectra-customer-approval-stats">

                <Paper
                    elevation={0}
                    className="spectra-customer-approval-stat"
                >
                    <AddCircleOutlineRounded />

                    <Box>
                        <span>
                            Add
                        </span>

                        <strong>
                            {counts.add}
                        </strong>
                    </Box>
                </Paper>


                <Paper
                    elevation={0}
                    className="spectra-customer-approval-stat"
                >
                    <EditOutlined />

                    <Box>
                        <span>
                            Edit
                        </span>

                        <strong>
                            {counts.edit}
                        </strong>
                    </Box>
                </Paper>


                <Paper
                    elevation={0}
                    className="spectra-customer-approval-stat danger"
                >
                    <DeleteOutlineRounded />

                    <Box>
                        <span>
                            Delete
                        </span>

                        <strong>
                            {counts.delete}
                        </strong>
                    </Box>
                </Paper>

            </Box>


            <Paper
                elevation={0}
                className="spectra-customer-approval-panel"
            >

                <TableContainer>

                    <Table>

                        <TableHead>

                            <TableRow>

                                <TableCell>
                                    Request
                                </TableCell>

                                <TableCell>
                                    Customer
                                </TableCell>

                                <TableCell>
                                    Requested By
                                </TableCell>

                                <TableCell>
                                    Requested At
                                </TableCell>

                                <TableCell>
                                    Proposed Data
                                </TableCell>

                                <TableCell align="right">
                                    Action
                                </TableCell>

                            </TableRow>

                        </TableHead>


                        <TableBody>

                            {
                                requests.length ===
                                0
                                    ? (

                                        <TableRow>

                                            <TableCell
                                                colSpan={6}
                                            >

                                                <Box className="spectra-approval-empty">

                                                    <CheckCircleOutlineRounded />

                                                    <Typography>
                                                        No pending customer approvals.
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

                                                    <Chip
                                                        icon={
                                                            actionIcon(
                                                                request.action
                                                            )
                                                        }
                                                        label={
                                                            request.action
                                                        }
                                                        size="small"
                                                        className={
                                                            `spectra-customer-request-chip ${request.action.toLowerCase()}`
                                                        }
                                                    />

                                                    <Typography className="spectra-customer-request-id">
                                                        Request #{request.id}
                                                    </Typography>

                                                </TableCell>


                                                <TableCell>

                                                    <Typography className="spectra-approval-name">
                                                        {
                                                            requestTitle(
                                                                request
                                                            )
                                                        }
                                                    </Typography>

                                                    <Typography className="spectra-approval-username">
                                                        {
                                                            requestCode(
                                                                request
                                                            )
                                                        }
                                                    </Typography>

                                                </TableCell>


                                                <TableCell>

                                                    <Typography className="spectra-approval-name">
                                                        {
                                                            request.requested_by_name ||
                                                            request.requested_by_username ||
                                                            `User #${request.requested_by}`
                                                        }
                                                    </Typography>

                                                    {
                                                        request.requested_by_username &&
                                                        request.requested_by_name
                                                            ? (
                                                                <Typography className="spectra-approval-username">
                                                                    @{request.requested_by_username}
                                                                </Typography>
                                                            )
                                                            : null
                                                    }

                                                </TableCell>


                                                <TableCell>
                                                    {
                                                        request.requested_at
                                                    }
                                                </TableCell>


                                                <TableCell>

                                                    <Box className="spectra-customer-change-preview">

                                                        {
                                                            Object.entries(
                                                                request.payload ||
                                                                {}
                                                            )
                                                            .slice(
                                                                0,
                                                                7
                                                            )
                                                            .map(
                                                                ([
                                                                    key,
                                                                    value,
                                                                ]) => (

                                                                    <Box
                                                                        key={
                                                                            key
                                                                        }
                                                                        className="spectra-customer-change-line"
                                                                    >

                                                                        <span>
                                                                            {
                                                                                labelMap[
                                                                                    key
                                                                                ] ||
                                                                                key
                                                                            }
                                                                        </span>

                                                                        <strong>
                                                                            {
                                                                                stringifyValue(
                                                                                    value
                                                                                )
                                                                            }
                                                                        </strong>

                                                                    </Box>

                                                                )
                                                            )
                                                        }

                                                        {
                                                            Object.keys(
                                                                request.payload ||
                                                                {}
                                                            ).length > 7
                                                                ? (
                                                                    <Typography className="spectra-customer-change-more">
                                                                        + more fields
                                                                    </Typography>
                                                                )
                                                                : null
                                                        }

                                                    </Box>

                                                </TableCell>


                                                <TableCell align="right">

                                                    <Box className="spectra-approval-actions">

                                                        <Button
                                                            size="small"
                                                            startIcon={
                                                                <CheckCircleOutlineRounded />
                                                            }
                                                            className="spectra-approval-approve"
                                                            disabled={
                                                                processingId ===
                                                                request.id
                                                            }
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
                                                            disabled={
                                                                processingId ===
                                                                request.id
                                                            }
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

        </Box>
    );
}