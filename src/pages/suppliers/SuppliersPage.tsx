/* SPECTRA SUPPLIER MANAGEMENT V1 */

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
    ArrowBackRounded,
    BusinessRounded,
    DeleteOutlineRounded,
    EditOutlined,
    LocalShippingOutlined,
    RefreshRounded,
    SearchRounded,
} from "@mui/icons-material";

import DashboardLayout
    from "../../components/layout/DashboardLayout";

import DashboardHeader
    from "../dashboard/DashboardHeader";

import DashboardSidebar
    from "../dashboard/DashboardSidebar";

import SupplierService
    from "../../services/SupplierService";

import type {
    SupplierInput,
    SupplierListItem,
} from "../../services/SupplierService";

import "../../styles/suppliers.css";


interface SupplierFormState {

    name:
        string;

    company_name:
        string;

    contact_person:
        string;

    mobile:
        string;

    alternate_mobile:
        string;

    email:
        string;

    website:
        string;

    billing_address:
        string;

    pickup_address:
        string;

    area:
        string;

    district:
        string;

    postal_code:
        string;

    supplier_type:
        string;

    trade_license:
        string;

    tin_no:
        string;

    vat_no:
        string;

    nid:
        string;

    opening_balance:
        string;

    opening_balance_type:
        string;

    credit_limit:
        string;

    preferred_payment_method:
        string;

    bank_name:
        string;

    bank_account_name:
        string;

    bank_account_number:
        string;

    bank_branch:
        string;

    notes:
        string;

    tags:
        string;
}


const emptyForm:
    SupplierFormState = {

    name:
        "",

    company_name:
        "",

    contact_person:
        "",

    mobile:
        "",

    alternate_mobile:
        "",

    email:
        "",

    website:
        "",

    billing_address:
        "",

    pickup_address:
        "",

    area:
        "",

    district:
        "",

    postal_code:
        "",

    supplier_type:
        "Local Supplier",

    trade_license:
        "",

    tin_no:
        "",

    vat_no:
        "",

    nid:
        "",

    opening_balance:
        "0",

    opening_balance_type:
        "Payable",

    credit_limit:
        "0",

    preferred_payment_method:
        "Cash",

    bank_name:
        "",

    bank_account_name:
        "",

    bank_account_number:
        "",

    bank_branch:
        "",

    notes:
        "",

    tags:
        "",
};


function money(
    value:
        unknown
) {

    const amount =
        Number(
            value ??
            0
        );


    return (
        "৳"
        +
        (
            Number.isFinite(
                amount
            )
                ? amount
                : 0
        ).toLocaleString(
            "en-US",
            {
                minimumFractionDigits:
                    2,

                maximumFractionDigits:
                    2,
            }
        )
    );
}


function formFromSupplier(
    row:
        SupplierListItem
): SupplierFormState {

    return {

        name:
            row.name ??
            "",

        company_name:
            row.company_name ??
            "",

        contact_person:
            row.contact_person ??
            "",

        mobile:
            row.mobile ??
            "",

        alternate_mobile:
            row.alternate_mobile ??
            "",

        email:
            row.email ??
            "",

        website:
            row.website ??
            "",

        billing_address:
            row.billing_address ??
            "",

        pickup_address:
            row.pickup_address ??
            "",

        area:
            row.area ??
            "",

        district:
            row.district ??
            "",

        postal_code:
            row.postal_code ??
            "",

        supplier_type:
            row.supplier_type ??
            "Local Supplier",

        trade_license:
            row.trade_license ??
            "",

        tin_no:
            row.tin_no ??
            "",

        vat_no:
            row.vat_no ??
            "",

        nid:
            row.nid ??
            "",

        opening_balance:
            String(
                Number(
                    row.opening_balance ??
                    0
                )
            ),

        opening_balance_type:
            row.opening_balance_type ??
            "Payable",

        credit_limit:
            String(
                Number(
                    row.credit_limit ??
                    0
                )
            ),

        preferred_payment_method:
            row.preferred_payment_method ??
            "Cash",

        bank_name:
            row.bank_name ??
            "",

        bank_account_name:
            row.bank_account_name ??
            "",

        bank_account_number:
            row.bank_account_number ??
            "",

        bank_branch:
            row.bank_branch ??
            "",

        notes:
            row.notes ??
            "",

        tags:
            row.tags ??
            "",
    };
}


export default function SuppliersPage() {

    const [
        suppliers,
        setSuppliers,
    ] =
        useState<SupplierListItem[]>(
            []
        );


    const [
        search,
        setSearch,
    ] =
        useState(
            ""
        );


    const [
        supplierType,
        setSupplierType,
    ] =
        useState(
            ""
        );


    const [
        status,
        setStatus,
    ] =
        useState(
            "1"
        );


    const [
        loading,
        setLoading,
    ] =
        useState(
            false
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
        form,
        setForm,
    ] =
        useState<SupplierFormState>(
            emptyForm
        );


    const [
        saving,
        setSaving,
    ] =
        useState(
            false
        );


    const [
        deactivateTarget,
        setDeactivateTarget,
    ] =
        useState<SupplierListItem | null>(
            null
        );


    const [
        deactivating,
        setDeactivating,
    ] =
        useState(
            false
        );


    const loadSuppliers =
        useCallback(
            async () => {

                setLoading(
                    true
                );

                setError(
                    ""
                );


                try {

                    const rows =
                        await SupplierService
                            .list({

                                search:
                                    search.trim()
                                    ||
                                    undefined,

                                supplier_type:
                                    supplierType
                                    ||
                                    undefined,

                                is_active:
                                    status ===
                                    ""
                                        ? undefined
                                        : Number(
                                            status
                                        ),
                            });


                    setSuppliers(
                        rows
                    );

                }
                catch (
                    loadError:
                        any
                ) {

                    setError(
                        loadError?.message
                        ??
                        "Suppliers could not be loaded."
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
                supplierType,
                status,
            ]
        );


    useEffect(
        () => {

            const timer =
                window.setTimeout(
                    () => {

                        void loadSuppliers();
                    },
                    180
                );


            return () =>
                window.clearTimeout(
                    timer
                );

        },
        [
            loadSuppliers,
        ]
    );


    const summary =
        useMemo(
            () => {

                let active =
                    0;

                let payable =
                    0;

                let advance =
                    0;


                for (
                    const row
                    of suppliers
                ) {

                    if (
                        Number(
                            row.is_active
                        ) ===
                        1
                    ) {

                        active +=
                            1;
                    }


                    const opening =
                        Math.max(
                            0,
                            Number(
                                row.opening_balance ??
                                0
                            )
                        );


                    if (
                        row.opening_balance_type ===
                        "Advance"
                    ) {

                        advance +=
                            opening;
                    }
                    else {

                        payable +=
                            opening;
                    }
                }


                return {

                    count:
                        suppliers.length,

                    active,

                    payable,

                    advance,
                };

            },
            [
                suppliers,
            ]
        );


    const setField =
        (
            field:
                keyof SupplierFormState,
            value:
                string
        ) => {

            setForm(
                current => ({
                    ...current,
                    [field]:
                        value,
                })
            );
        };


    const openCreate =
        () => {

            setEditingId(
                null
            );

            setForm(
                emptyForm
            );

            setError(
                ""
            );

            setSuccess(
                ""
            );

            setDialogOpen(
                true
            );
        };


    const openEdit =
        (
            row:
                SupplierListItem
        ) => {

            setEditingId(
                row.id
            );

            setForm(
                formFromSupplier(
                    row
                )
            );

            setError(
                ""
            );

            setSuccess(
                ""
            );

            setDialogOpen(
                true
            );
        };


    const saveSupplier =
        async () => {

            const name =
                form.name.trim();


            if (!name) {

                setError(
                    "Supplier name is required."
                );

                return;
            }


            setSaving(
                true
            );

            setError(
                ""
            );

            setSuccess(
                ""
            );


            const payload:
                SupplierInput = {

                name,

                company_name:
                    form.company_name.trim()
                    ||
                    null,

                contact_person:
                    form.contact_person.trim()
                    ||
                    null,

                mobile:
                    form.mobile.trim()
                    ||
                    null,

                alternate_mobile:
                    form.alternate_mobile.trim()
                    ||
                    null,

                email:
                    form.email.trim()
                    ||
                    null,

                website:
                    form.website.trim()
                    ||
                    null,

                billing_address:
                    form.billing_address.trim()
                    ||
                    null,

                pickup_address:
                    form.pickup_address.trim()
                    ||
                    null,

                area:
                    form.area.trim()
                    ||
                    null,

                district:
                    form.district.trim()
                    ||
                    null,

                postal_code:
                    form.postal_code.trim()
                    ||
                    null,

                supplier_type:
                    form.supplier_type,

                trade_license:
                    form.trade_license.trim()
                    ||
                    null,

                tin_no:
                    form.tin_no.trim()
                    ||
                    null,

                vat_no:
                    form.vat_no.trim()
                    ||
                    null,

                nid:
                    form.nid.trim()
                    ||
                    null,

                opening_balance:
                    Math.max(
                        0,
                        Number(
                            form.opening_balance
                            ||
                            0
                        )
                    ),

                opening_balance_type:
                    form.opening_balance_type,

                credit_limit:
                    Math.max(
                        0,
                        Number(
                            form.credit_limit
                            ||
                            0
                        )
                    ),

                preferred_payment_method:
                    form.preferred_payment_method,

                bank_name:
                    form.bank_name.trim()
                    ||
                    null,

                bank_account_name:
                    form.bank_account_name.trim()
                    ||
                    null,

                bank_account_number:
                    form.bank_account_number.trim()
                    ||
                    null,

                bank_branch:
                    form.bank_branch.trim()
                    ||
                    null,

                notes:
                    form.notes.trim()
                    ||
                    null,

                tags:
                    form.tags.trim()
                    ||
                    null,
            };


            try {

                const result =
                    editingId
                        ? await SupplierService
                            .update(
                                editingId,
                                payload
                            )
                        : await SupplierService
                            .create(
                                payload
                            );


                if (
                    result?.success ===
                    false
                ) {

                    throw new Error(
                        result?.message
                        ??
                        "Supplier could not be saved."
                    );
                }


                setDialogOpen(
                    false
                );


                setSuccess(
                    result?.message
                    ??
                    (
                        editingId
                            ? "Supplier updated successfully."
                            : "Supplier created successfully."
                    )
                );


                await loadSuppliers();

            }
            catch (
                saveError:
                    any
            ) {

                setError(
                    saveError?.message
                    ??
                    "Supplier could not be saved."
                );
            }
            finally {

                setSaving(
                    false
                );
            }
        };


    const deactivate =
        async () => {

            if (!deactivateTarget) {

                return;
            }


            setDeactivating(
                true
            );

            setError(
                ""
            );


            try {

                const result =
                    await SupplierService
                        .deactivate(
                            deactivateTarget.id
                        );


                if (
                    result?.success ===
                    false
                ) {

                    throw new Error(
                        result?.message
                        ??
                        "Supplier could not be deactivated."
                    );
                }


                setDeactivateTarget(
                    null
                );


                setSuccess(
                    result?.message
                    ??
                    "Supplier deactivated successfully."
                );


                await loadSuppliers();

            }
            catch (
                deleteError:
                    any
            ) {

                setError(
                    deleteError?.message
                    ??
                    "Supplier could not be deactivated."
                );
            }
            finally {

                setDeactivating(
                    false
                );
            }
        };


    const reactivate =
        async (
            row:
                SupplierListItem
        ) => {

            setError(
                ""
            );


            try {

                const result =
                    await SupplierService
                        .reactivate(
                            row.id
                        );


                if (
                    result?.success ===
                    false
                ) {

                    throw new Error(
                        result?.message
                        ??
                        "Supplier could not be activated."
                    );
                }


                setSuccess(
                    result?.message
                    ??
                    "Supplier activated successfully."
                );


                await loadSuppliers();

            }
            catch (
                activateError:
                    any
            ) {

                setError(
                    activateError?.message
                    ??
                    "Supplier could not be activated."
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

            <Box className="spectra-suppliers-v1">

                <Box className="spectra-suppliers-head-v1">

                    <Box>

                        <Typography className="spectra-suppliers-eyebrow-v1">
                            PROCUREMENT & SUPPLY CHAIN
                        </Typography>

                        <Typography className="spectra-suppliers-title-v1">
                            Supplier Management
                        </Typography>

                        <Typography className="spectra-suppliers-subtitle-v1">
                            Supplier master records, opening positions, credit limits and banking details
                        </Typography>

                    </Box>


                    <Box className="spectra-suppliers-head-actions-v1">

                        <Button
                            variant="outlined"
                            startIcon={
                                <ArrowBackRounded />
                            }
                            onClick={
                                () =>
                                    window.location.assign(
                                        "/crm"
                                    )
                            }
                        >
                            Customers
                        </Button>


                        <Button
                            variant="outlined"
                            startIcon={
                                <RefreshRounded />
                            }
                            disabled={
                                loading
                            }
                            onClick={
                                () =>
                                    void loadSuppliers()
                            }
                        >
                            Refresh
                        </Button>


                        <Button
                            variant="contained"
                            startIcon={
                                <AddRounded />
                            }
                            onClick={
                                openCreate
                            }
                        >
                            Add Supplier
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


                {
                    success
                        ? (
                            <Alert
                                severity="success"
                                sx={{
                                    mt:
                                        2,
                                }}
                                onClose={
                                    () =>
                                        setSuccess(
                                            ""
                                        )
                                }
                            >
                                {success}
                            </Alert>
                        )
                        : null
                }


                <Box className="spectra-suppliers-kpis-v1">

                    <Paper elevation={0}>

                        <BusinessRounded />

                        <Box>
                            <span>SUPPLIERS</span>
                            <strong>
                                {summary.count}
                            </strong>
                        </Box>

                    </Paper>


                    <Paper elevation={0}>

                        <LocalShippingOutlined />

                        <Box>
                            <span>ACTIVE</span>
                            <strong>
                                {summary.active}
                            </strong>
                        </Box>

                    </Paper>


                    <Paper elevation={0}>

                        <Box className="spectra-supplier-kpi-symbol-v1">
                            ৳
                        </Box>

                        <Box>
                            <span>OPENING PAYABLE</span>
                            <strong>
                                {
                                    money(
                                        summary.payable
                                    )
                                }
                            </strong>
                        </Box>

                    </Paper>


                    <Paper elevation={0}>

                        <Box className="spectra-supplier-kpi-symbol-v1">
                            ↙
                        </Box>

                        <Box>
                            <span>OPENING ADVANCE</span>
                            <strong>
                                {
                                    money(
                                        summary.advance
                                    )
                                }
                            </strong>
                        </Box>

                    </Paper>

                </Box>


                <Paper
                    elevation={0}
                    className="spectra-suppliers-filter-v1"
                >

                    <TextField
                        size="small"
                        label="Search Supplier"
                        value={
                            search
                        }
                        onChange={
                            event =>
                                setSearch(
                                    event.target.value
                                )
                        }
                        InputProps={{
                            startAdornment: (
                                <SearchRounded
                                    sx={{
                                        mr:
                                            1,
                                        fontSize:
                                            18,
                                        opacity:
                                            .55,
                                    }}
                                />
                            ),
                        }}
                    />


                    <TextField
                        select
                        size="small"
                        label="Supplier Type"
                        value={
                            supplierType
                        }
                        onChange={
                            event =>
                                setSupplierType(
                                    event.target.value
                                )
                        }
                    >

                        <MenuItem value="">
                            All Types
                        </MenuItem>

                        {
                            [
                                "Manufacturer",
                                "Wholesaler",
                                "Distributor",
                                "Importer",
                                "Local Supplier",
                                "Service Provider",
                            ].map(
                                value => (
                                    <MenuItem
                                        key={
                                            value
                                        }
                                        value={
                                            value
                                        }
                                    >
                                        {value}
                                    </MenuItem>
                                )
                            )
                        }

                    </TextField>


                    <TextField
                        select
                        size="small"
                        label="Status"
                        value={
                            status
                        }
                        onChange={
                            event =>
                                setStatus(
                                    event.target.value
                                )
                        }
                    >

                        <MenuItem value="">
                            All
                        </MenuItem>

                        <MenuItem value="1">
                            Active
                        </MenuItem>

                        <MenuItem value="0">
                            Inactive
                        </MenuItem>

                    </TextField>

                </Paper>


                <TableContainer
                    component={Paper}
                    elevation={0}
                    className="spectra-suppliers-table-v1"
                >

                    <Table
                        size="small"
                        stickyHeader
                    >

                        <TableHead>

                            <TableRow>

                                <TableCell>
                                    Supplier
                                </TableCell>

                                <TableCell>
                                    Type
                                </TableCell>

                                <TableCell>
                                    Contact
                                </TableCell>

                                <TableCell align="right">
                                    Opening Position
                                </TableCell>

                                <TableCell align="right">
                                    Credit Limit
                                </TableCell>

                                <TableCell>
                                    Bank
                                </TableCell>

                                <TableCell>
                                    Status
                                </TableCell>

                                <TableCell align="right">
                                    Actions
                                </TableCell>

                            </TableRow>

                        </TableHead>


                        <TableBody>

                            {
                                !loading
                                &&
                                suppliers.length ===
                                    0
                                    ? (

                                        <TableRow>

                                            <TableCell
                                                colSpan={8}
                                                align="center"
                                            >

                                                <Typography className="spectra-suppliers-empty-v1">
                                                    No suppliers found.
                                                </Typography>

                                            </TableCell>

                                        </TableRow>

                                    )
                                    : suppliers.map(
                                        row => (

                                            <TableRow
                                                key={
                                                    row.id
                                                }
                                                hover
                                            >

                                                <TableCell>

                                                    <Typography className="spectra-supplier-name-v1">
                                                        {
                                                            row.company_name
                                                            ||
                                                            row.name
                                                        }
                                                    </Typography>

                                                    <Typography className="spectra-supplier-code-v1">
                                                        {
                                                            row.supplier_code
                                                        }
                                                        {
                                                            row.company_name
                                                                ? ` • ${row.name}`
                                                                : ""
                                                        }
                                                    </Typography>

                                                </TableCell>


                                                <TableCell>
                                                    {
                                                        row.supplier_type
                                                    }
                                                </TableCell>


                                                <TableCell>

                                                    <Typography className="spectra-supplier-contact-v1">
                                                        {
                                                            row.contact_person
                                                            ||
                                                            "-"
                                                        }
                                                    </Typography>

                                                    <Typography className="spectra-supplier-code-v1">
                                                        {
                                                            row.mobile
                                                            ||
                                                            row.email
                                                            ||
                                                            "-"
                                                        }
                                                    </Typography>

                                                </TableCell>


                                                <TableCell align="right">

                                                    <span
                                                        className={
                                                            row.opening_balance_type ===
                                                            "Advance"
                                                                ? "spectra-supplier-advance-v1"
                                                                : "spectra-supplier-payable-v1"
                                                        }
                                                    >
                                                        {
                                                            row.opening_balance_type
                                                        }
                                                        {" "}
                                                        {
                                                            money(
                                                                row.opening_balance
                                                            )
                                                        }
                                                    </span>

                                                </TableCell>


                                                <TableCell align="right">
                                                    {
                                                        money(
                                                            row.credit_limit
                                                        )
                                                    }
                                                </TableCell>


                                                <TableCell>

                                                    <Typography className="spectra-supplier-contact-v1">
                                                        {
                                                            row.bank_name
                                                            ||
                                                            "-"
                                                        }
                                                    </Typography>

                                                    <Typography className="spectra-supplier-code-v1">
                                                        {
                                                            row.bank_account_number
                                                            ||
                                                            row.preferred_payment_method
                                                            ||
                                                            "-"
                                                        }
                                                    </Typography>

                                                </TableCell>


                                                <TableCell>

                                                    <Chip
                                                        size="small"
                                                        label={
                                                            Number(
                                                                row.is_active
                                                            ) ===
                                                            1
                                                                ? "Active"
                                                                : "Inactive"
                                                        }
                                                        className={
                                                            Number(
                                                                row.is_active
                                                            ) ===
                                                            1
                                                                ? "spectra-supplier-active-v1"
                                                                : "spectra-supplier-inactive-v1"
                                                        }
                                                    />

                                                </TableCell>


                                                <TableCell align="right">

                                                    <Tooltip title="Edit supplier">

                                                        <IconButton
                                                            size="small"
                                                            onClick={
                                                                () =>
                                                                    openEdit(
                                                                        row
                                                                    )
                                                            }
                                                        >
                                                            <EditOutlined fontSize="small" />
                                                        </IconButton>

                                                    </Tooltip>


                                                    {
                                                        Number(
                                                            row.is_active
                                                        ) ===
                                                        1
                                                            ? (

                                                                <Tooltip title="Deactivate supplier">

                                                                    <IconButton
                                                                        size="small"
                                                                        onClick={
                                                                            () =>
                                                                                setDeactivateTarget(
                                                                                    row
                                                                                )
                                                                        }
                                                                    >
                                                                        <DeleteOutlineRounded fontSize="small" />
                                                                    </IconButton>

                                                                </Tooltip>

                                                            )
                                                            : (

                                                                <Button
                                                                    size="small"
                                                                    onClick={
                                                                        () =>
                                                                            void reactivate(
                                                                                row
                                                                            )
                                                                    }
                                                                >
                                                                    Activate
                                                                </Button>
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

                        {
                            editingId
                                ? "Edit Supplier"
                                : "Add Supplier"
                        }

                    </DialogTitle>


                    <DialogContent>

                        <Box className="spectra-supplier-form-grid-v1">

                            <TextField
                                label="Supplier Name"
                                value={
                                    form.name
                                }
                                required
                                onChange={
                                    event =>
                                        setField(
                                            "name",
                                            event.target.value
                                        )
                                }
                            />


                            <TextField
                                label="Company Name"
                                value={
                                    form.company_name
                                }
                                onChange={
                                    event =>
                                        setField(
                                            "company_name",
                                            event.target.value
                                        )
                                }
                            />


                            <TextField
                                label="Contact Person"
                                value={
                                    form.contact_person
                                }
                                onChange={
                                    event =>
                                        setField(
                                            "contact_person",
                                            event.target.value
                                        )
                                }
                            />


                            <TextField
                                select
                                label="Supplier Type"
                                value={
                                    form.supplier_type
                                }
                                onChange={
                                    event =>
                                        setField(
                                            "supplier_type",
                                            event.target.value
                                        )
                                }
                            >

                                {
                                    [
                                        "Manufacturer",
                                        "Wholesaler",
                                        "Distributor",
                                        "Importer",
                                        "Local Supplier",
                                        "Service Provider",
                                    ].map(
                                        value => (
                                            <MenuItem
                                                key={
                                                    value
                                                }
                                                value={
                                                    value
                                                }
                                            >
                                                {value}
                                            </MenuItem>
                                        )
                                    )
                                }

                            </TextField>


                            <TextField
                                label="Mobile"
                                value={
                                    form.mobile
                                }
                                onChange={
                                    event =>
                                        setField(
                                            "mobile",
                                            event.target.value
                                        )
                                }
                            />


                            <TextField
                                label="Alternate Mobile"
                                value={
                                    form.alternate_mobile
                                }
                                onChange={
                                    event =>
                                        setField(
                                            "alternate_mobile",
                                            event.target.value
                                        )
                                }
                            />


                            <TextField
                                label="Email"
                                value={
                                    form.email
                                }
                                onChange={
                                    event =>
                                        setField(
                                            "email",
                                            event.target.value
                                        )
                                }
                            />


                            <TextField
                                label="Website"
                                value={
                                    form.website
                                }
                                onChange={
                                    event =>
                                        setField(
                                            "website",
                                            event.target.value
                                        )
                                }
                            />


                            <TextField
                                label="Opening Balance"
                                type="number"
                                value={
                                    form.opening_balance
                                }
                                onChange={
                                    event =>
                                        setField(
                                            "opening_balance",
                                            event.target.value
                                        )
                                }
                            />


                            <TextField
                                select
                                label="Opening Type"
                                value={
                                    form.opening_balance_type
                                }
                                onChange={
                                    event =>
                                        setField(
                                            "opening_balance_type",
                                            event.target.value
                                        )
                                }
                            >

                                <MenuItem value="Payable">
                                    Payable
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
                                onChange={
                                    event =>
                                        setField(
                                            "credit_limit",
                                            event.target.value
                                        )
                                }
                            />


                            <TextField
                                select
                                label="Preferred Payment"
                                value={
                                    form.preferred_payment_method
                                }
                                onChange={
                                    event =>
                                        setField(
                                            "preferred_payment_method",
                                            event.target.value
                                        )
                                }
                            >

                                <MenuItem value="Cash">
                                    Cash
                                </MenuItem>

                                <MenuItem value="Bank">
                                    Bank
                                </MenuItem>

                                <MenuItem value="Mobile Banking">
                                    Mobile Banking
                                </MenuItem>

                                <MenuItem value="Cheque">
                                    Cheque
                                </MenuItem>

                            </TextField>


                            <TextField
                                label="Bank Name"
                                value={
                                    form.bank_name
                                }
                                onChange={
                                    event =>
                                        setField(
                                            "bank_name",
                                            event.target.value
                                        )
                                }
                            />


                            <TextField
                                label="Bank Account Name"
                                value={
                                    form.bank_account_name
                                }
                                onChange={
                                    event =>
                                        setField(
                                            "bank_account_name",
                                            event.target.value
                                        )
                                }
                            />


                            <TextField
                                label="Bank Account Number"
                                value={
                                    form.bank_account_number
                                }
                                onChange={
                                    event =>
                                        setField(
                                            "bank_account_number",
                                            event.target.value
                                        )
                                }
                            />


                            <TextField
                                label="Bank Branch"
                                value={
                                    form.bank_branch
                                }
                                onChange={
                                    event =>
                                        setField(
                                            "bank_branch",
                                            event.target.value
                                        )
                                }
                            />


                            <TextField
                                label="Trade License"
                                value={
                                    form.trade_license
                                }
                                onChange={
                                    event =>
                                        setField(
                                            "trade_license",
                                            event.target.value
                                        )
                                }
                            />


                            <TextField
                                label="TIN"
                                value={
                                    form.tin_no
                                }
                                onChange={
                                    event =>
                                        setField(
                                            "tin_no",
                                            event.target.value
                                        )
                                }
                            />


                            <TextField
                                label="VAT"
                                value={
                                    form.vat_no
                                }
                                onChange={
                                    event =>
                                        setField(
                                            "vat_no",
                                            event.target.value
                                        )
                                }
                            />


                            <TextField
                                label="NID"
                                value={
                                    form.nid
                                }
                                onChange={
                                    event =>
                                        setField(
                                            "nid",
                                            event.target.value
                                        )
                                }
                            />


                            <TextField
                                label="Area"
                                value={
                                    form.area
                                }
                                onChange={
                                    event =>
                                        setField(
                                            "area",
                                            event.target.value
                                        )
                                }
                            />


                            <TextField
                                label="District"
                                value={
                                    form.district
                                }
                                onChange={
                                    event =>
                                        setField(
                                            "district",
                                            event.target.value
                                        )
                                }
                            />


                            <TextField
                                label="Postal Code"
                                value={
                                    form.postal_code
                                }
                                onChange={
                                    event =>
                                        setField(
                                            "postal_code",
                                            event.target.value
                                        )
                                }
                            />


                            <TextField
                                label="Tags"
                                value={
                                    form.tags
                                }
                                onChange={
                                    event =>
                                        setField(
                                            "tags",
                                            event.target.value
                                        )
                                }
                            />


                            <TextField
                                label="Billing Address"
                                value={
                                    form.billing_address
                                }
                                multiline
                                minRows={2}
                                onChange={
                                    event =>
                                        setField(
                                            "billing_address",
                                            event.target.value
                                        )
                                }
                            />


                            <TextField
                                label="Pickup Address"
                                value={
                                    form.pickup_address
                                }
                                multiline
                                minRows={2}
                                onChange={
                                    event =>
                                        setField(
                                            "pickup_address",
                                            event.target.value
                                        )
                                }
                            />


                            <TextField
                                className="spectra-supplier-form-wide-v1"
                                label="Notes"
                                value={
                                    form.notes
                                }
                                multiline
                                minRows={3}
                                onChange={
                                    event =>
                                        setField(
                                            "notes",
                                            event.target.value
                                        )
                                }
                            />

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
                                () =>
                                    void saveSupplier()
                            }
                        >
                            {
                                saving
                                    ? "Saving..."
                                    : editingId
                                        ? "Save Changes"
                                        : "Create Supplier"
                            }
                        </Button>

                    </DialogActions>

                </Dialog>


                <Dialog
                    open={
                        Boolean(
                            deactivateTarget
                        )
                    }
                    onClose={
                        deactivating
                            ? undefined
                            : () =>
                                setDeactivateTarget(
                                    null
                                )
                    }
                >

                    <DialogTitle>
                        Deactivate Supplier
                    </DialogTitle>


                    <DialogContent>

                        <DialogContentText>
                            Deactivate
                            {" "}
                            <strong>
                                {
                                    deactivateTarget
                                        ?.company_name
                                    ||
                                    deactivateTarget
                                        ?.name
                                }
                            </strong>
                            ?
                            The supplier record will remain in the database and can be activated again.
                        </DialogContentText>

                    </DialogContent>


                    <DialogActions>

                        <Button
                            disabled={
                                deactivating
                            }
                            onClick={
                                () =>
                                    setDeactivateTarget(
                                        null
                                    )
                            }
                        >
                            Cancel
                        </Button>


                        <Button
                            color="error"
                            variant="contained"
                            disabled={
                                deactivating
                            }
                            onClick={
                                () =>
                                    void deactivate()
                            }
                        >
                            {
                                deactivating
                                    ? "Deactivating..."
                                    : "Deactivate"
                            }
                        </Button>

                    </DialogActions>

                </Dialog>

            </Box>

        </DashboardLayout>
    );
}