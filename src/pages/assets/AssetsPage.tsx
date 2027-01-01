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

import AddRounded from "@mui/icons-material/AddRounded";
import ArchiveOutlined from "@mui/icons-material/ArchiveOutlined";
import CategoryOutlined from "@mui/icons-material/CategoryOutlined";
import CloseRounded from "@mui/icons-material/CloseRounded";
import EditOutlined from "@mui/icons-material/EditOutlined";
import Inventory2Outlined from "@mui/icons-material/Inventory2Outlined";
import LocationOnOutlined from "@mui/icons-material/LocationOnOutlined";
import PaidOutlined from "@mui/icons-material/PaidOutlined";
import RefreshRounded from "@mui/icons-material/RefreshRounded";
import SaveRounded from "@mui/icons-material/SaveRounded";
import SearchRounded from "@mui/icons-material/SearchRounded";
import TrendingDownRounded from "@mui/icons-material/TrendingDownRounded";
import VisibilityOutlined from "@mui/icons-material/VisibilityOutlined";

import {
    useEffect,
    useMemo,
    useState,
} from "react";

import DashboardLayout
    from "../../components/layout/DashboardLayout";
import DashboardHeader
    from "../dashboard/DashboardHeader";
import DashboardSidebar
    from "../dashboard/DashboardSidebar";

import "../../styles/assets.css";


type AssetStatus =
    | "Active"
    | "Inactive"
    | "Disposed";

type DepreciationMethod =
    | "Straight Line"
    | "Declining Balance";


interface AssetCategory {
    id: number;
    name: string;
    description?: string | null;
}


interface Asset {
    id: number;
    asset_code: string;
    asset_name: string;
    category_id?: number | null;
    category_name?: string | null;
    purchase_date: string;
    purchase_cost: number;
    salvage_value: number;
    useful_life_years: number;
    depreciation_method: DepreciationMethod;
    accumulated_depreciation: number;
    current_value: number;
    location?: string | null;
    serial_number?: string | null;
    assigned_to?: string | null;
    warranty_expiry?: string | null;
    notes?: string | null;
    disposed_date?: string | null;
    disposal_value?: number | null;
    status: AssetStatus;
    created_at?: string;
    updated_at?: string;
    calculated_as_of?: string;
}


interface AssetSummary {
    total_assets: number;
    active_assets: number;
    inactive_assets: number;
    disposed_assets: number;
    total_purchase_cost: number;
    total_current_value: number;
    total_accumulated_depreciation: number;
}


interface AssetForm {
    asset_code: string;
    asset_name: string;
    category_id: string;
    purchase_date: string;
    purchase_cost: string;
    salvage_value: string;
    useful_life_years: string;
    depreciation_method: DepreciationMethod;
    location: string;
    serial_number: string;
    assigned_to: string;
    warranty_expiry: string;
    notes: string;
    status: "Active" | "Inactive";
}


const today = () =>
    new Date().toISOString().slice(0, 10);


const emptySummary: AssetSummary = {
    total_assets: 0,
    active_assets: 0,
    inactive_assets: 0,
    disposed_assets: 0,
    total_purchase_cost: 0,
    total_current_value: 0,
    total_accumulated_depreciation: 0,
};


const blankForm = (): AssetForm => ({
    asset_code: "",
    asset_name: "",
    category_id: "",
    purchase_date: today(),
    purchase_cost: "0",
    salvage_value: "0",
    useful_life_years: "5",
    depreciation_method: "Straight Line",
    location: "",
    serial_number: "",
    assigned_to: "",
    warranty_expiry: "",
    notes: "",
    status: "Active",
});


const money = (value: unknown) =>
    `৳ ${Number(value ?? 0).toLocaleString("en-BD", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    })}`;


const readableDate = (value?: string | null) => {

    if (!value) {
        return "—";
    }

    const parsed = new Date(`${value.slice(0, 10)}T00:00:00`);

    if (Number.isNaN(parsed.getTime())) {
        return value;
    }

    return parsed.toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
    });
};


const errorText = (error: unknown) =>
    error instanceof Error
        ? error.message
        : String(error || "Something went wrong.");


function depreciationPreview(form: AssetForm) {

    const cost = Math.max(0, Number(form.purchase_cost) || 0);
    const salvage = Math.min(
        cost,
        Math.max(0, Number(form.salvage_value) || 0)
    );
    const life = Math.min(
        100,
        Math.max(1, Number(form.useful_life_years) || 1)
    );

    const start = new Date(`${form.purchase_date || today()}T00:00:00`);
    const age = Math.max(
        0,
        (Date.now() - start.getTime()) / 31_557_600_000
    );

    let currentValue = cost;

    if (form.depreciation_method === "Declining Balance") {

        const rate = Math.min(1, 2 / life);

        currentValue = Math.max(
            salvage,
            cost * Math.pow(Math.max(0, 1 - rate), age)
        );
    }
    else {

        const annual = (cost - salvage) / life;

        currentValue = Math.max(
            salvage,
            cost - annual * Math.min(age, life)
        );
    }

    return {
        currentValue,
        accumulated: Math.max(0, cost - currentValue),
    };
}


export default function AssetsPage() {

    const assetApi = (window as any).api?.assets;

    const [assets, setAssets] = useState<Asset[]>([]);
    const [categories, setCategories] = useState<AssetCategory[]>([]);
    const [summary, setSummary] =
        useState<AssetSummary>(emptySummary);

    const [keyword, setKeyword] = useState("");
    const [statusFilter, setStatusFilter] = useState("All");
    const [categoryFilter, setCategoryFilter] = useState("All");

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");

    const [formOpen, setFormOpen] = useState(false);
    const [editing, setEditing] = useState<Asset | null>(null);
    const [form, setForm] = useState<AssetForm>(blankForm());

    const [viewing, setViewing] = useState<Asset | null>(null);

    const [categoryOpen, setCategoryOpen] = useState(false);
    const [categoryName, setCategoryName] = useState("");
    const [categoryDescription, setCategoryDescription] = useState("");

    const [disposing, setDisposing] = useState<Asset | null>(null);
    const [disposedDate, setDisposedDate] = useState(today());
    const [disposalValue, setDisposalValue] = useState("0");
    const [disposalNote, setDisposalNote] = useState("");


    const loadData = async (quiet = false) => {

        if (!assetApi) {
            setError(
                "Asset API is unavailable. Restart Spectra ERP after installation."
            );
            setLoading(false);
            return;
        }

        if (!quiet) {
            setLoading(true);
        }

        setError("");

        try {

            const [listResult, categoryResult, summaryResult] =
                await Promise.all([
                    assetApi.list({
                        keyword: keyword.trim(),
                        status: statusFilter,
                        category_id:
                            categoryFilter === "All"
                                ? undefined
                                : Number(categoryFilter),
                    }),
                    assetApi.categories(),
                    assetApi.summary(),
                ]);

            setAssets(listResult?.assets ?? []);
            setCategories(categoryResult?.categories ?? []);
            setSummary(summaryResult?.summary ?? emptySummary);
        }
        catch (loadError) {
            setError(errorText(loadError));
        }
        finally {
            setLoading(false);
        }
    };


    useEffect(() => {

        const timer = window.setTimeout(
            () => {
                void loadData();
            },
            keyword ? 250 : 0
        );

        return () => window.clearTimeout(timer);

    }, [keyword, statusFilter, categoryFilter]);


    const preview = useMemo(
        () => depreciationPreview(form),
        [form]
    );


    const setField = <K extends keyof AssetForm>(
        field: K,
        value: AssetForm[K]
    ) => {
        setForm(current => ({
            ...current,
            [field]: value,
        }));
    };


    const openCreate = async () => {

        setError("");
        setNotice("");

        const next = blankForm();

        try {
            const result = await assetApi?.nextCode();
            next.asset_code = result?.code ?? "";
        }
        catch (nextCodeError) {
            setError(errorText(nextCodeError));
            return;
        }

        if (categories.length === 1) {
            next.category_id = String(categories[0].id);
        }

        setEditing(null);
        setForm(next);
        setFormOpen(true);
    };


    const openEdit = (asset: Asset) => {

        setEditing(asset);
        setForm({
            asset_code: asset.asset_code,
            asset_name: asset.asset_name,
            category_id: String(asset.category_id ?? ""),
            purchase_date: asset.purchase_date,
            purchase_cost: String(asset.purchase_cost ?? 0),
            salvage_value: String(asset.salvage_value ?? 0),
            useful_life_years: String(asset.useful_life_years ?? 5),
            depreciation_method: asset.depreciation_method,
            location: asset.location ?? "",
            serial_number: asset.serial_number ?? "",
            assigned_to: asset.assigned_to ?? "",
            warranty_expiry: asset.warranty_expiry ?? "",
            notes: asset.notes ?? "",
            status:
                asset.status === "Inactive"
                    ? "Inactive"
                    : "Active",
        });
        setFormOpen(true);
    };


    const saveAsset = async () => {

        if (!form.asset_name.trim()) {
            setError("Asset name is required.");
            return;
        }

        if (!Number(form.category_id)) {
            setError("Select an asset category.");
            return;
        }

        setSaving(true);
        setError("");
        setNotice("");

        const payload = {
            ...form,
            category_id: Number(form.category_id),
            purchase_cost: Number(form.purchase_cost),
            salvage_value: Number(form.salvage_value),
            useful_life_years: Number(form.useful_life_years),
        };

        try {

            if (editing) {
                await assetApi.update(editing.id, payload);
                setNotice(`Asset ${form.asset_code} updated successfully.`);
            }
            else {
                await assetApi.create(payload);
                setNotice(`Asset ${form.asset_code} added successfully.`);
            }

            setFormOpen(false);
            setEditing(null);
            await loadData(true);
        }
        catch (saveError) {
            setError(errorText(saveError));
        }
        finally {
            setSaving(false);
        }
    };


    const addCategory = async () => {

        if (!categoryName.trim()) {
            setError("Category name is required.");
            return;
        }

        setSaving(true);
        setError("");

        try {

            const result = await assetApi.createCategory({
                name: categoryName,
                description: categoryDescription,
            });

            setCategories(result?.categories ?? []);
            setCategoryName("");
            setCategoryDescription("");
            setNotice("Asset category saved successfully.");
        }
        catch (categoryError) {
            setError(errorText(categoryError));
        }
        finally {
            setSaving(false);
        }
    };


    const openDispose = (asset: Asset) => {
        setDisposing(asset);
        setDisposedDate(today());
        setDisposalValue(String(asset.current_value ?? 0));
        setDisposalNote("");
    };


    const confirmDispose = async () => {

        if (!disposing) {
            return;
        }

        setSaving(true);
        setError("");

        try {

            await assetApi.dispose({
                id: disposing.id,
                disposed_date: disposedDate,
                disposal_value: Number(disposalValue),
                note: disposalNote,
            });

            setDisposing(null);
            setNotice(
                `Asset ${disposing.asset_code} marked as disposed.`
            );
            await loadData(true);
        }
        catch (disposeError) {
            setError(errorText(disposeError));
        }
        finally {
            setSaving(false);
        }
    };


    const kpis = [
        {
            label: "Total Assets",
            value: summary.total_assets.toLocaleString("en-BD"),
            hint: `${summary.active_assets} active · ${summary.inactive_assets} inactive`,
            icon: <Inventory2Outlined />,
            tone: "cyan",
        },
        {
            label: "Purchase Cost",
            value: money(summary.total_purchase_cost),
            hint: "Non-disposed acquisition cost",
            icon: <PaidOutlined />,
            tone: "orange",
        },
        {
            label: "Current Book Value",
            value: money(summary.total_current_value),
            hint: "Calculated as of today",
            icon: <PaidOutlined />,
            tone: "green",
        },
        {
            label: "Accumulated Depreciation",
            value: money(summary.total_accumulated_depreciation),
            hint: `${summary.disposed_assets} disposed record(s)`,
            icon: <TrendingDownRounded />,
            tone: "violet",
        },
    ];


    return (
        <DashboardLayout
            sidebar={<DashboardSidebar />}
            header={<DashboardHeader />}
        >
            <Box className="spectra-assets-page">

                <Box className="spectra-assets-heading">
                    <Box>
                        <Typography className="spectra-assets-eyebrow">
                            ASSET MANAGEMENT
                        </Typography>
                        <Typography variant="h4" className="spectra-assets-title">
                            Assets Register
                        </Typography>
                        <Typography className="spectra-assets-subtitle">
                            Track acquisition, assignment, depreciation and disposal from one verified register.
                        </Typography>
                    </Box>

                    <Box className="spectra-assets-heading-actions">
                        <Button
                            className="spectra-assets-refresh"
                            startIcon={<RefreshRounded />}
                            onClick={() => void loadData()}
                        >
                            Refresh
                        </Button>
                        <Button
                            className="spectra-assets-category-button"
                            startIcon={<CategoryOutlined />}
                            onClick={() => setCategoryOpen(true)}
                        >
                            Categories
                        </Button>
                        <Button
                            className="spectra-assets-add"
                            startIcon={<AddRounded />}
                            onClick={() => void openCreate()}
                        >
                            Add Asset
                        </Button>
                    </Box>
                </Box>

                {error && (
                    <Alert
                        severity="error"
                        className="spectra-assets-alert"
                        onClose={() => setError("")}
                    >
                        {error}
                    </Alert>
                )}

                {notice && (
                    <Alert
                        severity="success"
                        className="spectra-assets-alert"
                        onClose={() => setNotice("")}
                    >
                        {notice}
                    </Alert>
                )}

                <Box className="spectra-assets-kpis">
                    {kpis.map(item => (
                        <Paper
                            key={item.label}
                            className={`spectra-assets-kpi is-${item.tone}`}
                            elevation={0}
                        >
                            <Box className="spectra-assets-kpi-icon">
                                {item.icon}
                            </Box>
                            <Box>
                                <Typography className="spectra-assets-kpi-label">
                                    {item.label}
                                </Typography>
                                <Typography className="spectra-assets-kpi-value">
                                    {item.value}
                                </Typography>
                                <Typography className="spectra-assets-kpi-hint">
                                    {item.hint}
                                </Typography>
                            </Box>
                        </Paper>
                    ))}
                </Box>

                <Paper className="spectra-assets-register" elevation={0}>

                    <Box className="spectra-assets-toolbar">
                        <Box>
                            <Typography className="spectra-assets-section-title">
                                Fixed Asset Register
                            </Typography>
                            <Typography className="spectra-assets-section-hint">
                                {assets.length} matching record(s) · no hard delete
                            </Typography>
                        </Box>

                        <Box className="spectra-assets-filters">
                            <TextField
                                size="small"
                                value={keyword}
                                onChange={event => setKeyword(event.target.value)}
                                placeholder="Search code, name, serial or location"
                                className="spectra-assets-search"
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
                                label="Status"
                                value={statusFilter}
                                onChange={event => setStatusFilter(event.target.value)}
                                className="spectra-assets-filter"
                            >
                                {["All", "Active", "Inactive", "Disposed"].map(value => (
                                    <MenuItem key={value} value={value}>
                                        {value}
                                    </MenuItem>
                                ))}
                            </TextField>

                            <TextField
                                select
                                size="small"
                                label="Category"
                                value={categoryFilter}
                                onChange={event => setCategoryFilter(event.target.value)}
                                className="spectra-assets-filter category"
                            >
                                <MenuItem value="All">All Categories</MenuItem>
                                {categories.map(category => (
                                    <MenuItem
                                        key={category.id}
                                        value={String(category.id)}
                                    >
                                        {category.name}
                                    </MenuItem>
                                ))}
                            </TextField>
                        </Box>
                    </Box>

                    <TableContainer className="spectra-assets-table-wrap">
                        <Table stickyHeader>
                            <TableHead>
                                <TableRow>
                                    <TableCell>Asset</TableCell>
                                    <TableCell>Category</TableCell>
                                    <TableCell>Acquisition</TableCell>
                                    <TableCell align="right">Purchase Cost</TableCell>
                                    <TableCell align="right">Book Value</TableCell>
                                    <TableCell align="right">Depreciation</TableCell>
                                    <TableCell>Assignment</TableCell>
                                    <TableCell>Status</TableCell>
                                    <TableCell align="right">Action</TableCell>
                                </TableRow>
                            </TableHead>

                            <TableBody>
                                {loading ? (
                                    <TableRow>
                                        <TableCell colSpan={9}>
                                            <Box className="spectra-assets-empty">
                                                <CircularProgress size={28} />
                                                <span>Loading asset register…</span>
                                            </Box>
                                        </TableCell>
                                    </TableRow>
                                ) : assets.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={9}>
                                            <Box className="spectra-assets-empty">
                                                <Inventory2Outlined />
                                                <strong>No matching assets found</strong>
                                                <span>Add the first asset or change the filters.</span>
                                            </Box>
                                        </TableCell>
                                    </TableRow>
                                ) : assets.map(asset => (
                                    <TableRow key={asset.id} hover>
                                        <TableCell>
                                            <Box className="spectra-assets-name-cell">
                                                <Box className="spectra-assets-mini-icon">
                                                    <Inventory2Outlined />
                                                </Box>
                                                <Box>
                                                    <strong>{asset.asset_name}</strong>
                                                    <span>{asset.asset_code}</span>
                                                    {asset.serial_number && (
                                                        <small>SN: {asset.serial_number}</small>
                                                    )}
                                                </Box>
                                            </Box>
                                        </TableCell>
                                        <TableCell>
                                            {asset.category_name || "Uncategorised"}
                                        </TableCell>
                                        <TableCell>
                                            <strong>{readableDate(asset.purchase_date)}</strong>
                                            <span className="spectra-assets-cell-subtext">
                                                {asset.useful_life_years} yr · {asset.depreciation_method}
                                            </span>
                                        </TableCell>
                                        <TableCell align="right">
                                            <strong>{money(asset.purchase_cost)}</strong>
                                        </TableCell>
                                        <TableCell align="right">
                                            <strong className="spectra-assets-book-value">
                                                {money(asset.current_value)}
                                            </strong>
                                        </TableCell>
                                        <TableCell align="right">
                                            {money(asset.accumulated_depreciation)}
                                        </TableCell>
                                        <TableCell>
                                            <Box className="spectra-assets-assignment">
                                                <LocationOnOutlined />
                                                <span>
                                                    {asset.location || "No location"}
                                                    <small>{asset.assigned_to || "Unassigned"}</small>
                                                </span>
                                            </Box>
                                        </TableCell>
                                        <TableCell>
                                            <Chip
                                                size="small"
                                                label={asset.status}
                                                className={`spectra-assets-status is-${asset.status.toLowerCase()}`}
                                            />
                                        </TableCell>
                                        <TableCell align="right">
                                            <Box className="spectra-assets-row-actions">
                                                <Tooltip title="View details">
                                                    <IconButton onClick={() => setViewing(asset)}>
                                                        <VisibilityOutlined />
                                                    </IconButton>
                                                </Tooltip>
                                                {asset.status !== "Disposed" && (
                                                    <>
                                                        <Tooltip title="Edit asset">
                                                            <IconButton onClick={() => openEdit(asset)}>
                                                                <EditOutlined />
                                                            </IconButton>
                                                        </Tooltip>
                                                        <Tooltip title="Dispose asset">
                                                            <IconButton
                                                                className="danger"
                                                                onClick={() => openDispose(asset)}
                                                            >
                                                                <ArchiveOutlined />
                                                            </IconButton>
                                                        </Tooltip>
                                                    </>
                                                )}
                                            </Box>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </TableContainer>
                </Paper>
            </Box>


            <Dialog
                open={formOpen}
                onClose={() => !saving && setFormOpen(false)}
                maxWidth="lg"
                fullWidth
                className="spectra-assets-dialog"
            >
                <DialogTitle>
                    <Box>
                        <Typography variant="h6">
                            {editing ? "Edit Asset" : "Add Asset"}
                        </Typography>
                        <span>
                            {editing
                                ? `Update ${editing.asset_code} without losing its history.`
                                : "Create a controlled fixed-asset record."}
                        </span>
                    </Box>
                    <IconButton onClick={() => setFormOpen(false)} disabled={saving}>
                        <CloseRounded />
                    </IconButton>
                </DialogTitle>

                <DialogContent>
                    <Box className="spectra-assets-form-grid">
                        <Typography className="spectra-assets-form-section">
                            IDENTITY & ACQUISITION
                        </Typography>

                        <TextField
                            label="Asset Code"
                            value={form.asset_code}
                            InputProps={{ readOnly: !editing }}
                            onChange={event => setField("asset_code", event.target.value)}
                        />
                        <TextField
                            required
                            label="Asset Name"
                            value={form.asset_name}
                            onChange={event => setField("asset_name", event.target.value)}
                        />
                        <TextField
                            required
                            select
                            label="Category"
                            value={form.category_id}
                            onChange={event => setField("category_id", event.target.value)}
                        >
                            {categories.map(category => (
                                <MenuItem key={category.id} value={String(category.id)}>
                                    {category.name}
                                </MenuItem>
                            ))}
                        </TextField>
                        <TextField
                            required
                            type="date"
                            label="Purchase Date"
                            value={form.purchase_date}
                            InputLabelProps={{ shrink: true }}
                            onChange={event => setField("purchase_date", event.target.value)}
                        />
                        <TextField
                            type="number"
                            label="Purchase Cost"
                            value={form.purchase_cost}
                            inputProps={{ min: 0, step: 0.01 }}
                            onChange={event => setField("purchase_cost", event.target.value)}
                        />
                        <TextField
                            type="number"
                            label="Salvage Value"
                            value={form.salvage_value}
                            inputProps={{ min: 0, step: 0.01 }}
                            onChange={event => setField("salvage_value", event.target.value)}
                        />

                        <Typography className="spectra-assets-form-section">
                            DEPRECIATION & CONTROL
                        </Typography>

                        <TextField
                            type="number"
                            label="Useful Life (Years)"
                            value={form.useful_life_years}
                            inputProps={{ min: 1, max: 100, step: 1 }}
                            onChange={event => setField("useful_life_years", event.target.value)}
                        />
                        <TextField
                            select
                            label="Depreciation Method"
                            value={form.depreciation_method}
                            onChange={event => setField(
                                "depreciation_method",
                                event.target.value as DepreciationMethod
                            )}
                        >
                            <MenuItem value="Straight Line">Straight Line</MenuItem>
                            <MenuItem value="Declining Balance">Double Declining Balance</MenuItem>
                        </TextField>
                        <TextField
                            select
                            label="Status"
                            value={form.status}
                            onChange={event => setField(
                                "status",
                                event.target.value as "Active" | "Inactive"
                            )}
                        >
                            <MenuItem value="Active">Active</MenuItem>
                            <MenuItem value="Inactive">Inactive</MenuItem>
                        </TextField>

                        <Paper className="spectra-assets-preview" elevation={0}>
                            <span>Live book-value preview</span>
                            <strong>{money(preview.currentValue)}</strong>
                            <small>
                                Accumulated depreciation: {money(preview.accumulated)}
                            </small>
                        </Paper>

                        <Typography className="spectra-assets-form-section">
                            LOCATION, ASSIGNMENT & WARRANTY
                        </Typography>

                        <TextField
                            label="Serial / Registration Number"
                            value={form.serial_number}
                            onChange={event => setField("serial_number", event.target.value)}
                        />
                        <TextField
                            label="Location"
                            value={form.location}
                            onChange={event => setField("location", event.target.value)}
                        />
                        <TextField
                            label="Assigned To"
                            value={form.assigned_to}
                            onChange={event => setField("assigned_to", event.target.value)}
                        />
                        <TextField
                            type="date"
                            label="Warranty Expiry"
                            value={form.warranty_expiry}
                            InputLabelProps={{ shrink: true }}
                            onChange={event => setField("warranty_expiry", event.target.value)}
                        />
                        <TextField
                            multiline
                            minRows={3}
                            label="Notes"
                            value={form.notes}
                            onChange={event => setField("notes", event.target.value)}
                            className="spectra-assets-form-wide"
                        />
                    </Box>
                </DialogContent>

                <DialogActions>
                    <Button onClick={() => setFormOpen(false)} disabled={saving}>
                        Cancel
                    </Button>
                    <Button
                        className="spectra-assets-dialog-save"
                        startIcon={saving ? <CircularProgress size={16} /> : <SaveRounded />}
                        onClick={() => void saveAsset()}
                        disabled={saving}
                    >
                        {editing ? "Save Changes" : "Add Asset"}
                    </Button>
                </DialogActions>
            </Dialog>


            <Dialog
                open={categoryOpen}
                onClose={() => setCategoryOpen(false)}
                maxWidth="sm"
                fullWidth
                className="spectra-assets-dialog"
            >
                <DialogTitle>
                    <Box>
                        <Typography variant="h6">Asset Categories</Typography>
                        <span>Create reusable classifications for the register.</span>
                    </Box>
                    <IconButton onClick={() => setCategoryOpen(false)}>
                        <CloseRounded />
                    </IconButton>
                </DialogTitle>
                <DialogContent>
                    <Box className="spectra-assets-category-list">
                        {categories.map(category => (
                            <Box key={category.id}>
                                <CategoryOutlined />
                                <span>
                                    <strong>{category.name}</strong>
                                    <small>{category.description || "No description"}</small>
                                </span>
                            </Box>
                        ))}
                    </Box>
                    <Box className="spectra-assets-category-form">
                        <TextField
                            label="New Category Name"
                            value={categoryName}
                            onChange={event => setCategoryName(event.target.value)}
                        />
                        <TextField
                            label="Description"
                            value={categoryDescription}
                            onChange={event => setCategoryDescription(event.target.value)}
                        />
                    </Box>
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setCategoryOpen(false)}>Done</Button>
                    <Button
                        className="spectra-assets-dialog-save"
                        startIcon={<AddRounded />}
                        onClick={() => void addCategory()}
                        disabled={saving}
                    >
                        Add Category
                    </Button>
                </DialogActions>
            </Dialog>


            <Dialog
                open={Boolean(viewing)}
                onClose={() => setViewing(null)}
                maxWidth="md"
                fullWidth
                className="spectra-assets-dialog"
            >
                <DialogTitle>
                    <Box>
                        <Typography variant="h6">Asset Details</Typography>
                        <span>{viewing?.asset_code}</span>
                    </Box>
                    <IconButton onClick={() => setViewing(null)}>
                        <CloseRounded />
                    </IconButton>
                </DialogTitle>
                <DialogContent>
                    {viewing && (
                        <Box className="spectra-assets-detail-grid">
                            {[
                                ["Asset Name", viewing.asset_name],
                                ["Category", viewing.category_name || "Uncategorised"],
                                ["Status", viewing.status],
                                ["Purchase Date", readableDate(viewing.purchase_date)],
                                ["Purchase Cost", money(viewing.purchase_cost)],
                                ["Current Book Value", money(viewing.current_value)],
                                ["Accumulated Depreciation", money(viewing.accumulated_depreciation)],
                                ["Salvage Value", money(viewing.salvage_value)],
                                ["Useful Life", `${viewing.useful_life_years} year(s)`],
                                ["Method", viewing.depreciation_method],
                                ["Serial / Registration", viewing.serial_number || "—"],
                                ["Location", viewing.location || "—"],
                                ["Assigned To", viewing.assigned_to || "—"],
                                ["Warranty Expiry", readableDate(viewing.warranty_expiry)],
                                ["Disposed Date", readableDate(viewing.disposed_date)],
                                ["Disposal Value", viewing.disposed_date ? money(viewing.disposal_value) : "—"],
                            ].map(([label, value]) => (
                                <Box key={label}>
                                    <span>{label}</span>
                                    <strong>{value}</strong>
                                </Box>
                            ))}
                            <Box className="spectra-assets-detail-wide">
                                <span>Notes</span>
                                <strong>{viewing.notes || "—"}</strong>
                            </Box>
                        </Box>
                    )}
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setViewing(null)}>Close</Button>
                </DialogActions>
            </Dialog>


            <Dialog
                open={Boolean(disposing)}
                onClose={() => !saving && setDisposing(null)}
                maxWidth="sm"
                fullWidth
                className="spectra-assets-dialog spectra-assets-dispose-dialog"
            >
                <DialogTitle>
                    <Box>
                        <Typography variant="h6">Confirm Asset Disposal</Typography>
                        <span>{disposing?.asset_code} · {disposing?.asset_name}</span>
                    </Box>
                    <IconButton onClick={() => setDisposing(null)} disabled={saving}>
                        <CloseRounded />
                    </IconButton>
                </DialogTitle>
                <DialogContent>
                    <Alert severity="warning">
                        This closes the asset lifecycle and preserves its audit history. The record will not be deleted.
                    </Alert>
                    <Box className="spectra-assets-dispose-form">
                        <TextField
                            type="date"
                            label="Disposal Date"
                            value={disposedDate}
                            InputLabelProps={{ shrink: true }}
                            onChange={event => setDisposedDate(event.target.value)}
                        />
                        <TextField
                            type="number"
                            label="Disposal / Sale Value"
                            value={disposalValue}
                            inputProps={{ min: 0, step: 0.01 }}
                            onChange={event => setDisposalValue(event.target.value)}
                        />
                        <TextField
                            multiline
                            minRows={3}
                            label="Disposal Note / Reference"
                            value={disposalNote}
                            onChange={event => setDisposalNote(event.target.value)}
                        />
                    </Box>
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setDisposing(null)} disabled={saving}>
                        Keep Asset
                    </Button>
                    <Button
                        className="spectra-assets-dispose-confirm"
                        startIcon={<ArchiveOutlined />}
                        onClick={() => void confirmDispose()}
                        disabled={saving}
                    >
                        Confirm Disposal
                    </Button>
                </DialogActions>
            </Dialog>
        </DashboardLayout>
    );
}
