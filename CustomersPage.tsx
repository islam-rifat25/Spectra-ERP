import "../../styles/payments.css";
import { TakaText } from "../../components/common/TakaSymbol";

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
    DialogContentText,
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
    Drawer,
    Divider,
} from "@mui/material";

import {
    AddRounded,
    BusinessCenterOutlined,
    DeleteOutlineRounded,
    EditOutlined,
    GroupsOutlined,
    PersonAddAltOutlined,
    SearchRounded,
    TrendingUpRounded,
    WarningAmberRounded,
    VisibilityRounded,
} from "@mui/icons-material";

import DashboardLayout from "../../components/layout/DashboardLayout";

import DashboardHeader from "../dashboard/DashboardHeader";
import DashboardSidebar from "../dashboard/DashboardSidebar";

import {
    useAuth,
} from "../../auth/AuthContext";

import CustomerService from "../../services/CustomerService";

import type {
    CustomerListItem,
} from "../../services/CustomerService";

import "../../styles/crm.css";


interface CustomerFormState {

    name: string;

    company_name: string;

    contact_person: string;

    mobile: string;

    email: string;

    billing_address: string;

    customer_type: string;

    opening_balance: string;

    opening_balance_type: string;

    credit_limit: string;

    notes: string;
}


const emptyForm: CustomerFormState = {

    name: "",

    company_name: "",

    contact_person: "",

    mobile: "",

    email: "",

    billing_address: "",

    customer_type: "Factory",

    opening_balance: "0",

    opening_balance_type: "Due",

    credit_limit: "0",

    notes: "",
};


export default function CustomersPage() {

    const { user } =
        useAuth();


    const [
        customers,
        setCustomers,
    ] =
        useState<CustomerListItem[]>([]);


    const [search, setSearch] =
        useState("");


    const [
        customerType,
        setCustomerType,
    ] =
        useState("");


    const [status, setStatus] =
        useState("");


    const [loading, setLoading] =
        useState(false);


    const [error, setError] =
        useState("");


    const [success, setSuccess] =
        useState("");


    const [dialogOpen, setDialogOpen] =
        useState(false);


    const [editingId, setEditingId] =
        useState<number | null>(
            null
        );


    const [deleteTarget, setDeleteTarget] =
        useState<CustomerListItem | null>(
            null
        );

    /* CUSTOMER_360_DRAWER_V1 */

    const [viewCustomer, setViewCustomer] =
        useState<any | null>(null);

    const [viewLoading, setViewLoading] =
        useState(false);


    const [saving, setSaving] =
        useState(false);


    const [deleting, setDeleting] =
        useState(false);


    const [form, setForm] =
        useState<CustomerFormState>(
            emptyForm
        );


    const roleName =
        user?.role_name?.trim() ||
        "";


    const isAdministrator =
        Number(user?.role_id) === 1 ||
        /admin/i.test(roleName);


    const openCustomerDetails = async (
        customer: CustomerListItem
    ) => {

        setViewLoading(true);

        try {

            const details =
                await CustomerService.getById(
                    customer.id
                );

            setViewCustomer(details);

        } finally {

            setViewLoading(false);

        }

    };


    const loadCustomers =
        useCallback(
            async () => {

                setLoading(true);

                try {

                    const rows =
                        await CustomerService
                            .list({

                                search:
                                    search.trim() ||
                                    undefined,

                                customer_type:
                                    customerType ||
                                    undefined,

                                is_active:
                                    status === ""
                                        ? undefined
                                        : Number(
                                            status
                                        ),
                            });


                    setCustomers(rows);

                } catch (err) {

                    console.error(
                        "CRM CUSTOMER LOAD ERROR",
                        err
                    );

                    setError(
                        "Unable to load customer data."
                    );

                } finally {

                    setLoading(false);
                }
            },
            [
                search,
                customerType,
                status,
            ]
        );


    useEffect(() => {

        const timer =
            window.setTimeout(
                () => {
                    void loadCustomers();
                },
                220
            );


        return () => {

            window.clearTimeout(
                timer
            );
        };

    }, [loadCustomers]);


    const statistics =
        useMemo(
            () => {

                const active =
                    customers.filter(
                        (customer) =>
                            Number(
                                customer.is_active
                            ) === 1
                    ).length;


                const receivable =
                    customers.reduce(
                        (
                            total,
                            customer
                        ) =>
                            total +
                            Number(
                                customer.total_due ||
                                0
                            ),
                        0
                    );


                const business =
                    customers.reduce(
                        (
                            total,
                            customer
                        ) =>
                            total +
                            Number(
                                customer.total_billed ||
                                0
                            ),
                        0
                    );


                const currentMonth =
                    new Date()
                        .toISOString()
                        .slice(0, 7);


                const newThisMonth =
                    customers.filter(
                        (customer) =>
                            customer.created_at
                                ?.slice(0, 7) ===
                            currentMonth
                    ).length;


                return {
                    active,
                    receivable,
                    business,
                    newThisMonth,
                };

            },
            [customers]
        );


    const taka =
        "\u09F3";


    const money =
        (
            value: number
        ) =>
            `${taka} ${Number(value || 0)
                .toLocaleString("en-US")}`;


    const resetForm =
        () => {

            setForm(
                emptyForm
            );

            setEditingId(
                null
            );
        };


    const openCreate =
        () => {

            setError("");
            setSuccess("");

            resetForm();

            setDialogOpen(
                true
            );
        };


    const openEdit =
        async (
            customer:
                CustomerListItem
        ) => {

            setError("");
            setSuccess("");
            setSaving(true);


            try {

                const details =
                    await CustomerService
                        .getById(
                            customer.id
                        );


                if (!details) {

                    setError(
                        "Customer could not be found."
                    );

                    return;
                }


                setEditingId(
                    customer.id
                );


                setForm({

                    name:
                        details.name || "",

                    company_name:
                        details.company_name || "",

                    contact_person:
                        details.contact_person || "",

                    mobile:
                        details.mobile || "",

                    email:
                        details.email || "",

                    billing_address:
                        details.billing_address || "",

                    customer_type:
                        details.customer_type ||
                        "Factory",

                    opening_balance:
                        String(
                            details.opening_balance ??
                            0
                        ),

                    opening_balance_type:
                        details.opening_balance_type ||
                        "Due",

                    credit_limit:
                        String(
                            details.credit_limit ??
                            0
                        ),

                    notes:
                        details.notes || "",
                });


                setDialogOpen(
                    true
                );

            } catch (err) {

                console.error(
                    "CRM CUSTOMER EDIT LOAD ERROR",
                    err
                );

                setError(
                    "Customer details could not be loaded."
                );

            } finally {

                setSaving(false);
            }
        };


    const buildPayload =
        () => ({

            name:
                form.name.trim(),

            company_name:
                form.company_name.trim() ||
                null,

            contact_person:
                form.contact_person.trim() ||
                null,

            mobile:
                form.mobile.trim() ||
                null,

            email:
                form.email.trim() ||
                null,

            billing_address:
                form.billing_address.trim() ||
                null,

            customer_type:
                form.customer_type,

            opening_balance:
                Number(
                    form.opening_balance ||
                    0
                ),

            opening_balance_type:
                form.opening_balance_type,

            credit_limit:
                Number(
                    form.credit_limit ||
                    0
                ),

            notes:
                form.notes.trim() ||
                null,

            is_active:
                1,
        });


    const handleSave =
        async () => {

            if (!form.name.trim()) {

                setError(
                    "Customer name is required."
                );

                return;
            }


            setSaving(true);
            setError("");
            setSuccess("");


            try {

                const payload =
                    buildPayload();


                if (editingId) {

                    await CustomerService
                        .update(
                            editingId,
                            {
                                ...payload,

                                updated_by:
                                    user?.id ??
                                    null,
                            }
                        );


                    setSuccess(
                        "Customer updated successfully."
                    );

                } else {

                    await CustomerService
                        .create({
                            ...payload,

                            created_by:
                                user?.id ??
                                null,
                        });


                    setSuccess(
                        "Customer created successfully."
                    );
                }


                setDialogOpen(
                    false
                );

                resetForm();

                await loadCustomers();

            } catch (err) {

                console.error(
                    "CRM CUSTOMER SAVE ERROR",
                    err
                );


                setError(
                    editingId
                        ? "Customer could not be updated."
                        : "Customer could not be created."
                );

            } finally {

                setSaving(false);
            }
        };


    const handleDelete =
        async () => {

            if (!deleteTarget) {
                return;
            }


            setDeleting(true);
            setError("");
            setSuccess("");


            try {

                const result =
                    await CustomerService
                        .delete(
                            deleteTarget.id
                        );


                if (
                    result === false ||
                    result?.success === false
                ) {

                    throw new Error(
                        "Customer could not be deleted."
                    );
                }


                setDeleteTarget(
                    null
                );


                setSuccess(
                    "Customer deleted successfully."
                );


                await loadCustomers();

            } catch (err) {

                console.error(
                    "CRM CUSTOMER DELETE ERROR",
                    err
                );


                const message =
                    err instanceof Error
                        ? err.message
                        : "";


                if (
                    /linked invoices|work orders|deactivate/i
                        .test(message)
                ) {

                    setError(
                        "This customer has linked invoices or work orders. Deactivate the customer instead of deleting it."
                    );

                } else {

                    setError(
                        "Customer could not be deleted."
                    );
                }

            } finally {

                setDeleting(false);
            }
        };


    const stats = [

        {
            label:
                "Total Customers",

            value:
                String(
                    customers.length
                ),

            icon:
                <GroupsOutlined />,

            className:
                "neutral",
        },

        {
            label:
                "Active Customers",

            value:
                String(
                    statistics.active
                ),

            icon:
                <BusinessCenterOutlined />,

            className:
                "success",
        },

        {
            label:
                "Total Business",

            value:
                money(
                    statistics.business
                ),

            icon:
                <TrendingUpRounded />,

            className:
                "success",
        },

        {
            label:
                "Total Receivable",

            value:
                money(
                    statistics.receivable
                ),

            icon:
                <WarningAmberRounded />,

            className:
                "danger",
        },

        {
            label:
                "New This Month",

            value:
                String(
                    statistics.newThisMonth
                ),

            icon:
                <PersonAddAltOutlined />,

            className:
                "orange",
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

            <Box className="spectra-crm">


                <Box className="spectra-crm-heading">

                    <Box>

                                                {/* SPECTRA SUPPLIER MANAGEMENT V1 */}

                        <Button
                            size="small"
                            variant="text"
                            startIcon={
                                <BusinessCenterOutlined />
                            }
                            onClick={
                                () =>
                                    window.location.assign(
                                        "/suppliers"
                                    )
                            }
                            sx={{
                                mb:
                                    .5,
                                px:
                                    0,
                                minWidth:
                                    0,
                                justifyContent:
                                    "flex-start",
                                color:
                                    "rgba(155,140,255,.9)",
                                fontSize:
                                    "9px",
                                fontWeight:
                                    900,
                                letterSpacing:
                                    ".5px",
                                textTransform:
                                    "none",
                            }}
                        >
                            Supplier Management
                        </Button>

<Typography className="spectra-crm-eyebrow">
                            CUSTOMER RELATIONSHIP MANAGEMENT
                        </Typography>

                        <Typography className="spectra-crm-title">
                            Customers
                        </Typography>

                        <Typography className="spectra-crm-subtitle">
                            Manage customer relationships,
                            balances and account activity.
                        </Typography>

                    </Box>


                    <Button
                        variant="contained"
                        startIcon={
                            <AddRounded />
                        }
                        className="spectra-crm-add-button"
                        disabled={
                            !isAdministrator
                        }
                        onClick={
                            openCreate
                        }
                    >
                        Add Customer
                    </Button>

                </Box>


                {error && (

                    <Alert
                        severity="error"
                        className="spectra-crm-alert"
                        onClose={() =>
                            setError("")
                        }
                    >
                        {error}
                    </Alert>

                )}


                {success && (

                    <Alert
                        severity="success"
                        className="spectra-crm-alert"
                        onClose={() =>
                            setSuccess("")
                        }
                    >
                        {success}
                    </Alert>

                )}


                <Box className="spectra-payment-kpis">

                    {stats.map(
                        (item, index) => (

                            <Paper
                                key={item.label}
                                elevation={0}
                                className={
                                    `spectra-payment-kpi ${
                                        [
                                            "spectra-payment-kpi-total",
                                            "spectra-payment-kpi-today",
                                            "spectra-payment-kpi-week",
                                            "spectra-payment-kpi-month",
                                            "spectra-payment-kpi-transactions",
                                        ][index]
                                    }`
                                }
                            >

                                <Box className="spectra-payment-kpi-icon">
                                    {item.icon}
                                </Box>

                                <Box className="spectra-payment-kpi-copy">

                                    <Typography>
                                        {item.label}
                                    </Typography>

                                    <strong>
                                        {item.value}
                                    </strong>

                                </Box>

                            </Paper>

                        )
                    )}

                </Box>

                {/* SPECTRA CRM EXACT PAYMENT KPI V8 */}

                <Paper
                    elevation={0}
                    className="spectra-crm-panel"
                >

                    <Box className="spectra-crm-toolbar">

                        <TextField
                            value={search}
                            onChange={(event) =>
                                setSearch(
                                    event.target.value
                                )
                            }
                            placeholder="Search customer, mobile, company..."
                            size="small"
                            className="spectra-crm-search"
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
                            label="Customer Type"
                            value={
                                customerType
                            }
                            onChange={(event) =>
                                setCustomerType(
                                    event.target.value
                                )
                            }
                            className="spectra-crm-filter"
                        >

                            <MenuItem value="">
                                All Types
                            </MenuItem>

                            <MenuItem value="Factory">
                                Factory
                            </MenuItem>

                            <MenuItem value="Corporate">
                                Corporate
                            </MenuItem>

                            <MenuItem value="Retail">
                                Retail
                            </MenuItem>

                            <MenuItem value="Individual">
                                Individual
                            </MenuItem>

                        </TextField>


                        <TextField
                            select
                            size="small"
                            label="Status"
                            value={status}
                            onChange={(event) =>
                                setStatus(
                                    event.target.value
                                )
                            }
                            className="spectra-crm-filter"
                        >

                            <MenuItem value="">
                                All Status
                            </MenuItem>

                            <MenuItem value="1">
                                Active
                            </MenuItem>

                            <MenuItem value="0">
                                Inactive
                            </MenuItem>

                        </TextField>


                        <Typography className="spectra-crm-result-count">
                            {
                                loading
                                    ? "Loading..."
                                    : `${customers.length} customer(s)`
                            }
                        </Typography>

                    </Box>


                    <TableContainer className="spectra-crm-table-container">

                        <Table
                            stickyHeader
                            className="spectra-crm-table"
                        >

                            <TableHead>

                                <TableRow>

                                    <TableCell>
                                        Customer
                                    </TableCell>

                                    <TableCell>
                                        Company
                                    </TableCell>

                                    <TableCell>
                                        Mobile
                                    </TableCell>

                                    <TableCell>
                                        Type
                                    </TableCell>

                                    <TableCell align="right">
                                        Total Business
                                    </TableCell>

                                    <TableCell align="right">
                                        Due
                                    </TableCell>

                                    <TableCell align="center">
                                        Status
                                    </TableCell>

                                                                        <TableCell>
                                        Created By
                                    </TableCell>

                                    <TableCell>
                                        Updated By
                                    </TableCell>


<TableCell align="center">
                                        Action
                                    </TableCell>

                                </TableRow>

                            </TableHead>


                            <TableBody>

                                {!loading &&
                                 customers.length === 0 && (

                                    <TableRow>

                                        <TableCell
                                            colSpan={10}
                                            className="spectra-crm-empty-cell"
                                        >

                                            <Box className="spectra-crm-empty">

                                                <GroupsOutlined />

                                                <Typography className="spectra-crm-empty-title">
                                                    No customers yet
                                                </Typography>

                                                <Typography className="spectra-crm-empty-copy">
                                                    Add the first customer
                                                    to begin building the
                                                    CRM database.
                                                </Typography>

                                            </Box>

                                        </TableCell>

                                    </TableRow>
                                )}


                                {customers.map(
                                    (customer) => (

                                        <TableRow
                                            key={
                                                customer.id
                                            }
                                            hover
                                        >

                                            <TableCell>

                                                <Box className="spectra-crm-customer">

                                                    <Box className="spectra-crm-customer-avatar">
                                                        {
                                                            customer.name
                                                                .charAt(0)
                                                                .toUpperCase()
                                                        }
                                                    </Box>

                                                    <Box>

                                                        <Typography className="spectra-crm-customer-name">
                                                            {customer.name}
                                                        </Typography>

                                                        <Typography className="spectra-crm-customer-code">
                                                            {
                                                                customer.customer_code ||
                                                                `CUS-${String(
                                                                    customer.id
                                                                ).padStart(
                                                                    5,
                                                                    "0"
                                                                )}`
                                                            }
                                                        </Typography>

                                                    </Box>

                                                </Box>

                                            </TableCell>


                                            <TableCell>
                                                {
                                                    customer.company_name ||
                                                    "-"
                                                }
                                            </TableCell>


                                            <TableCell>
                                                {
                                                    customer.mobile ||
                                                    "-"
                                                }
                                            </TableCell>


                                            <TableCell>
                                                {
                                                    customer.customer_type ||
                                                    "-"
                                                }
                                            </TableCell>


                                            <TableCell
                                                align="right"
                                                className="spectra-crm-income"
                                            >
                                                {
                                                    <TakaText text={money(
                                                        customer.total_billed
                                                    )} />
                                                }
                                            </TableCell>


                                            <TableCell
                                                align="right"
                                                className="spectra-crm-due"
                                            >
                                                {
                                                    <TakaText text={money(
                                                        customer.total_due
                                                    )} />
                                                }
                                            </TableCell>


                                            <TableCell align="center">

                                                <Chip
                                                    size="small"
                                                    label={
                                                        Number(
                                                            customer.is_active
                                                        ) === 1
                                                            ? "Active"
                                                            : "Inactive"
                                                    }
                                                    className={
                                                        Number(
                                                            customer.is_active
                                                        ) === 1
                                                            ? "spectra-crm-status active"
                                                            : "spectra-crm-status inactive"
                                                    }
                                                />

                                            </TableCell>


                                                                                        <TableCell className="spectra-crm-audit-user">
                                                {
                                                    customer.created_by_name ||
                                                    (
                                                        customer.created_by
                                                            ? `User #${customer.created_by}`
                                                            : "-"
                                                    )
                                                }
                                            </TableCell>


                                            <TableCell className="spectra-crm-audit-user">
                                                {
                                                    customer.updated_by_name ||
                                                    (
                                                        customer.updated_by
                                                            ? `User #${customer.updated_by}`
                                                            : "-"
                                                    )
                                                }
                                            </TableCell>


<TableCell align="center">

                                                <Box className="spectra-crm-actions">

                                                    <Tooltip title="Edit Customer">

                                                        <span>

                                                            <IconButton
                                                                className="spectra-crm-action edit"
                                                                disabled={
                                                                    !isAdministrator
                                                                }
                                                                onClick={() =>
                                                                    void openEdit(
                                                                        customer
                                                                    )
                                                                }
                                                            >
                                                                <EditOutlined className="spectra-crm-edit-icon" />
                                                            </IconButton>

                                                        </span>

                                                    </Tooltip>


                                                    <Tooltip title="Delete Customer">

                                                        <span>

                                                            <IconButton
                                                                className="spectra-crm-action delete"
                                                                disabled={
                                                                    !isAdministrator
                                                                }
                                                                onClick={() => {

                                                                    setError("");
                                                                    setSuccess("");

                                                                    setDeleteTarget(
                                                                        customer
                                                                    );
                                                                }}
                                                            >
                                                                <DeleteOutlineRounded className="spectra-crm-delete-icon" />
                                                            </IconButton>

                                                        </span>

                                                    </Tooltip>

                                                </Box>

                                            </TableCell>

                                        </TableRow>

                                    )
                                )}

                            </TableBody>

                        </Table>

                    </TableContainer>

                </Paper>


                <Dialog
                    open={
                        dialogOpen
                    }
                    onClose={() => {

                        if (!saving) {

                            setDialogOpen(
                                false
                            );

                            resetForm();
                        }
                    }}
                    fullWidth
                    maxWidth="md"
                    className="spectra-crm-dialog"
                >

                    <DialogTitle>
                        {
                            editingId
                                ? "Edit Customer"
                                : "Add Customer"
                        }
                    </DialogTitle>


                    <DialogContent>

                        <Box className="spectra-crm-form-grid">

                            <TextField
                                label="Customer Name"
                                value={form.name}
                                required
                                onChange={(event) =>
                                    setForm({
                                        ...form,

                                        name:
                                            event.target.value,
                                    })
                                }
                            />


                            <TextField
                                label="Company Name"
                                value={
                                    form.company_name
                                }
                                onChange={(event) =>
                                    setForm({
                                        ...form,

                                        company_name:
                                            event.target.value,
                                    })
                                }
                            />


                            <TextField
                                label="Contact Person"
                                value={
                                    form.contact_person
                                }
                                onChange={(event) =>
                                    setForm({
                                        ...form,

                                        contact_person:
                                            event.target.value,
                                    })
                                }
                            />


                            <TextField
                                label="Mobile"
                                value={
                                    form.mobile
                                }
                                onChange={(event) =>
                                    setForm({
                                        ...form,

                                        mobile:
                                            event.target.value,
                                    })
                                }
                            />


                            <TextField
                                label="Email"
                                value={
                                    form.email
                                }
                                onChange={(event) =>
                                    setForm({
                                        ...form,

                                        email:
                                            event.target.value,
                                    })
                                }
                            />


                            <TextField
                                select
                                label="Customer Type"
                                value={
                                    form.customer_type
                                }
                                onChange={(event) =>
                                    setForm({
                                        ...form,

                                        customer_type:
                                            event.target.value,
                                    })
                                }
                            >

                                <MenuItem value="Factory">
                                    Factory
                                </MenuItem>

                                <MenuItem value="Corporate">
                                    Corporate
                                </MenuItem>

                                <MenuItem value="Retail">
                                    Retail
                                </MenuItem>

                                <MenuItem value="Individual">
                                    Individual
                                </MenuItem>

                            </TextField>


                            <TextField
                                label="Opening Balance"
                                type="number"
                                value={
                                    form.opening_balance
                                }
                                onChange={(event) =>
                                    setForm({
                                        ...form,

                                        opening_balance:
                                            event.target.value,
                                    })
                                }
                            />


                            <TextField
                                select
                                label="Opening Balance Type"
                                value={
                                    form.opening_balance_type
                                }
                                onChange={(event) =>
                                    setForm({
                                        ...form,

                                        opening_balance_type:
                                            event.target.value,
                                    })
                                }
                            >

                                <MenuItem value="Due">
                                    Due
                                </MenuItem>

                                <MenuItem value="Advance">
                                    Advance
                                </MenuItem>

                            </TextField>


                            <TextField
                                label="Credit Limit"
                                type="number"
                                value={
                                    form.credit_limit
                                }
                                onChange={(event) =>
                                    setForm({
                                        ...form,

                                        credit_limit:
                                            event.target.value,
                                    })
                                }
                            />


                            <TextField
                                label="Billing Address"
                                value={
                                    form.billing_address
                                }
                                multiline
                                minRows={2}
                                className="spectra-crm-form-wide"
                                onChange={(event) =>
                                    setForm({
                                        ...form,

                                        billing_address:
                                            event.target.value,
                                    })
                                }
                            />


                            <TextField
                                label="Notes"
                                value={
                                    form.notes
                                }
                                multiline
                                minRows={2}
                                className="spectra-crm-form-wide"
                                onChange={(event) =>
                                    setForm({
                                        ...form,

                                        notes:
                                            event.target.value,
                                    })
                                }
                            />

                        </Box>

                    </DialogContent>


                    <DialogActions>

                        <Button
                            onClick={() => {

                                setDialogOpen(
                                    false
                                );

                                resetForm();
                            }}
                            disabled={
                                saving
                            }
                        >
                            Cancel
                        </Button>


                        <Button
                            variant="contained"
                            disabled={
                                saving ||
                                !form.name.trim()
                            }
                            onClick={() =>
                                void handleSave()
                            }
                        >
                            {
                                saving
                                    ? "Saving..."
                                    : editingId
                                        ? "Update Customer"
                                        : "Create Customer"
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

                        if (!deleting) {

                            setDeleteTarget(
                                null
                            );
                        }
                    }}
                    className="spectra-crm-dialog spectra-crm-delete-dialog"
                >

                    <DialogTitle>
                        Delete Customer?
                    </DialogTitle>


                    <DialogContent>

                        <DialogContentText>
                            {
                                deleteTarget
                                    ? `Are you sure you want to permanently delete "${deleteTarget.name}"?`
                                    : ""
                            }
                        </DialogContentText>


                        <Alert
                            severity="warning"
                            className="spectra-crm-delete-warning"
                        >
                            Customers with linked invoices or work orders cannot be permanently deleted.
                        </Alert>

                    </DialogContent>


                    <DialogActions>

                        <Button
                            disabled={
                                deleting
                            }
                            onClick={() =>
                                setDeleteTarget(
                                    null
                                )
                            }
                        >
                            Cancel
                        </Button>


                        <Button
                            variant="contained"
                            color="error"
                            disabled={
                                deleting
                            }
                            startIcon={
                                <DeleteOutlineRounded />
                            }
                            onClick={() =>
                                void handleDelete()
                            }
                        >
                            {
                                deleting
                                    ? "Deleting..."
                                    : "Delete Permanently"
                            }
                        </Button>

                    </DialogActions>

                </Dialog>

            </Box>

        </DashboardLayout>
    );



        {/* CUSTOMER_360_DRAWER_V1 */}

        <Drawer
            anchor="right"
            open={Boolean(viewCustomer) || viewLoading}
            onClose={() => setViewCustomer(null)}
        >

            <Box
                sx={{
                    width: 420,
                    p: 3,
                }}
            >

                <Typography variant="h6">
                    Customer Details
                </Typography>


                <Divider sx={{my:2}} />


                {viewCustomer && (

                    <>

                    <Typography>
                        Name: {viewCustomer.name}
                    </Typography>

                    <Typography>
                        Mobile: {viewCustomer.mobile || "-"}
                    </Typography>

                    <Typography>
                        Company: {viewCustomer.company_name || "-"}
                    </Typography>


                    <Divider sx={{my:2}} />


                    <Typography>
                        Total Sales:
                        {viewCustomer.total_billed || 0}
                    </Typography>


                    <Typography>
                        Total Paid:
                        {viewCustomer.total_paid || 0}
                    </Typography>


                    <Typography>
                        Total Due:
                        {viewCustomer.total_due || 0}
                    </Typography>


                    <Typography>
                        Credit Limit:
                        {viewCustomer.credit_limit || 0}
                    </Typography>

                    </>

                )}

            </Box>

        </Drawer>


}