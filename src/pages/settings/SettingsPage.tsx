import AccountAccessInfoPanel from "./AccountAccessInfoPanel";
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
    Divider,
    FormControlLabel,
    MenuItem,
    Paper,
    Switch,
    TextField,
    Tooltip,
    Typography,
} from "@mui/material";

import AccountBalanceWalletRounded
    from "@mui/icons-material/AccountBalanceWalletRounded";
import BackupRounded
    from "@mui/icons-material/BackupRounded";
import BusinessRounded
    from "@mui/icons-material/BusinessRounded";
import CloudDoneRounded
    from "@mui/icons-material/CloudDoneRounded";
import DescriptionRounded
    from "@mui/icons-material/DescriptionRounded";
import FolderOpenRounded
    from "@mui/icons-material/FolderOpenRounded";
import InfoOutlined
    from "@mui/icons-material/InfoOutlined";
import LockResetRounded
    from "@mui/icons-material/LockResetRounded";
import PersonRounded
    from "@mui/icons-material/PersonRounded";
import PublicRounded
    from "@mui/icons-material/PublicRounded";
import RefreshRounded
    from "@mui/icons-material/RefreshRounded";
import SaveRounded
    from "@mui/icons-material/SaveRounded";
import SecurityRounded
    from "@mui/icons-material/SecurityRounded";
import SettingsRounded
    from "@mui/icons-material/SettingsRounded";
import StorageRounded
    from "@mui/icons-material/StorageRounded";

import {
    useEffect,
    useMemo,
    useState,
    type ReactNode,
} from "react";
import {
    useSearchParams,
} from "react-router-dom";

import DashboardLayout
    from "../../components/layout/DashboardLayout";
import { useAuth }
    from "../../auth/AuthContext";
import DashboardHeader
    from "../dashboard/DashboardHeader";
import DashboardSidebar
    from "../dashboard/DashboardSidebar";
import AccountPhotoPanel
    from "./AccountPhotoPanel";
import BusinessDocumentsPanel
    from "./BusinessDocumentsPanel";

import RolePermissionMatrixPanel
    from "./RolePermissionMatrixPanel";

import "../../styles/settings.css";


type SettingsGroup =
    | "company"
    | "regional"
    | "finance"
    | "documents"
    | "backup";

type TabKey =
    | SettingsGroup
    | "account"
    | "system"
    | "rolePermission";


interface Profile {
    id: number;
    username: string;
    full_name?: string | null;
    email?: string | null;
    phone?: string | null;
    role_id?: number | null;
    role_name?: string | null;
    designation?: string | null;
}


interface BackupFile {
    name: string;
    path: string;
    size_bytes: number;
    created_at: string;
}


interface BackupStatus {
    directory: string;
    database_path: string;
    database_size_bytes: number;
    backup_count: number;
    last_backup: BackupFile | null;
}


interface SystemInfo {
    application_version: string;
    electron_version?: string;
    chrome_version?: string;
    node_version?: string;
    platform: string;
    user_data_path: string;
    database_path: string;
}


interface SettingsResponse {
    success: boolean;
    settings: Record<string, string>;
    backup: BackupStatus;
    system: SystemInfo;
    profile: Profile;
    permissions: {
        can_manage_system: boolean;
    };
}


const tabs: Array<{
    key: TabKey;
    label: string;
    hint: string;
    icon: ReactNode;
}> = [
    {
        key: "company",
        label: "Company",
        hint: "Identity & contact",
        icon: <BusinessRounded />,
    },
    {
        key: "regional",
        label: "Regional",
        hint: "Language & formats",
        icon: <PublicRounded />,
    },
    {
        key: "finance",
        label: "Finance",
        hint: "Tax & defaults",
        icon: <AccountBalanceWalletRounded />,
    },
    {
        key: "documents",
        label: "Documents",
        hint: "Compliance & numbering",
        icon: <DescriptionRounded />,
    },
    {
        key: "backup",
        label: "Backup",
        hint: "Database protection",
        icon: <BackupRounded />,
    },
    {
        key: "account",
        label: "My Account",
        hint: "Profile & password",
        icon: <PersonRounded />,
    },
    {
        key: "system",
        label: "System",
        hint: "Runtime information",
        icon: <InfoOutlined />,
    },
    {
        key: "rolePermission",
        label: "Role Permission",
        hint: "Manage access control",
        icon: <SecurityRounded />,
    },
];


const groupKeys: Record<SettingsGroup, string[]> = {
    company: [
        "company.name",
        "company.address",
        "company.phone",
        "company.email",
        "company.website",
        "company.tin",
        "company.vat_no",
    ],
    regional: [
        "currency.code",
        "currency.symbol",
        "currency.decimals",
        "locale.language",
        "locale.timezone",
        "locale.date_format",
    ],
    finance: [
        "default.vat_percent",
        "default.service_charge",
        "fiscal.year_start_month",
        "low.stock.warning",
    ],
    documents: [
        "invoice.prefix",
        "quotation.prefix",
        "job.prefix",
    ],
    backup: [
        "backup.enabled",
        "backup.frequency_days",
        "backup.retention_count",
    ],
};


const errorText = (error: unknown) =>
    error instanceof Error
        ? error.message
        : String(error || "-");


const bytes = (value: number) => {
    if (!Number.isFinite(value) || value <= 0) {
        return "0 KB";
    }

    if (value >= 1_073_741_824) {
        return `${(value / 1_073_741_824).toFixed(2)} GB`;
    }

    if (value >= 1_048_576) {
        return `${(value / 1_048_576).toFixed(2)} MB`;
    }

    return `${Math.max(1, Math.round(value / 1024))} KB`;
};


const dateTime = (value?: string | null) => {
    if (!value) {
        return "Never";
    }

    const parsed = new Date(value);

    return Number.isNaN(parsed.getTime())
        ? value
        : parsed.toLocaleString("en-BD", {
            dateStyle: "medium",
            timeStyle: "short",
        });
};


function SectionHeader({
    icon,
    title,
    description,
}: {
    icon: ReactNode;
    title: string;
    description: string;
}) {
    return (
        <Box className="spectra-settings-section-heading">
            <Box className="spectra-settings-section-icon">
                {icon}
            </Box>
            <Box>
                <Typography className="spectra-settings-section-title">
                    {title}
                </Typography>
                <Typography className="spectra-settings-section-description">
                    {description}
                </Typography>
            </Box>
        </Box>
    );
}


export default function SettingsPage() {

    const api = (window as any).api?.settings;
    const { refreshUser } = useAuth();
    const [searchParams] = useSearchParams();
    const requestedTab = searchParams.get("tab");

    const [activeTab, setActiveTab] = useState<TabKey>("company");
    const [settings, setSettings] =
        useState<Record<string, string>>({});
    const [profile, setProfile] = useState<Profile | null>(null);
    const [backup, setBackup] = useState<BackupStatus | null>(null);
    const [system, setSystem] = useState<SystemInfo | null>(null);
    const [canManage, setCanManage] = useState(false);

    const [managedUsers, setManagedUsers] = useState<Array<{id:number;username:string;full_name?:string|null;role_name?:string|null}>>([]);
    const [managedUserId, setManagedUserId] = useState<number | "">("");
    const [managedNewUsername, setManagedNewUsername] = useState("");
    const [adminPassword, setAdminPassword] = useState("");
    const [profileForm, setProfileForm] = useState({
        full_name: "",
        email: "",
        phone: "",
        designation: "",
    });

    const [passwordForm, setPasswordForm] = useState({
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
    });

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [notice, setNotice] = useState("");
    const [error, setError] = useState("");
    const [backupConfirm, setBackupConfirm] = useState(false);
    const [fullBackups, setFullBackups] = useState<any[]>([]);
    const [fullBackupLoading, setFullBackupLoading] = useState(false);
    const [restoreTarget, setRestoreTarget] = useState<string | null>(null);
    const [passwordConfirm, setPasswordConfirm] = useState(false);

    useEffect(() => {
        if (requestedTab === "company") {
            setActiveTab("company");
        }
    }, [requestedTab]);


    const applyResult = (result: SettingsResponse) => {
        setSettings(result.settings ?? {});
        setBackup(result.backup ?? null);
        setSystem(result.system ?? null);
        setProfile(result.profile ?? null);
        setCanManage(
            Boolean(result.permissions?.can_manage_system)
        );

        if (result.profile) {
            setProfileForm({
                full_name: result.profile.full_name ?? "",
                email: result.profile.email ?? "",
                phone: result.profile.phone ?? "",
                designation: result.profile.designation ?? "",
            });
        }
    };


    const loadSettings = async (quiet = false) => {
        if (!api) {
            setError(
                "Settings API is unavailable. Restart Spectra ERP after installation."
            );
            setLoading(false);
            return;
        }

        if (!quiet) {
            setLoading(true);
        }

        setError("");

        try {
            const result = await api.getAll();
            applyResult(result);
        }
        catch (loadError) {
            setError(errorText(loadError));
        }
        finally {
            setLoading(false);
        }
    };


    useEffect(() => {
        void loadSettings();
        void loadFullBackups();
    }, []);


    const setValue = (key: string, value: string) => {
        setSettings(current => ({
            ...current,
            [key]: value,
        }));
    };


    const saveGroup = async (group: SettingsGroup) => {
        if (!canManage) {
            setError("Only the Super Admin can change system settings.");
            return;
        }

        setSaving(true);
        setError("");
        setNotice("");

        const values = Object.fromEntries(
            groupKeys[group].map(key => [key, settings[key] ?? ""])
        );

        try {
            await api.updateGroup(group, values);
            await loadSettings(true);

            if (group === "company") {
                window.dispatchEvent(
                    new CustomEvent(
                        "spectra:company-settings-updated"
                    )
                );
            }

            setNotice(`${tabs.find(tab => tab.key === group)?.label} settings saved successfully.`);
        }
        catch (saveError) {
            setError(errorText(saveError));
        }
        finally {
            setSaving(false);
        }
    };


    const loadManagedUsers = async () => {
        if (!api?.listUsersForUsernameEdit) return;
        try {
            const rows = await api.listUsersForUsernameEdit();
            setManagedUsers(Array.isArray(rows) ? rows : []);
        } catch (loadError) { setError(errorText(loadError)); }
    };

    const saveManagedUsername = async () => {
        if (!managedUserId || !adminPassword || !managedNewUsername.trim()) {
            setError("Select user, enter new username and your Super Admin password.");
            return;
        }
        setSaving(true);
        setError("");
        try {
            const result = await api.adminChangeUsername({
                userId: Number(managedUserId),
                newUsername: managedNewUsername.trim(),
                currentPassword: adminPassword,
            });
            if (!result?.success) throw new Error(result?.message || "Username update failed.");
            setAdminPassword("");
            setNotice(`Username updated: ${result.newUsername}`);
            await loadManagedUsers();
            if (Number(managedUserId) === Number(profile?.id)) {
                await refreshUser();
                await loadSettings(true);
            }
        } catch (saveError) { setError(errorText(saveError)); }
        finally { setSaving(false); }
    };

    useEffect(() => {
        if (canManage && activeTab === "account") void loadManagedUsers();
    }, [canManage, activeTab]);

    const updateProfile = async () => {
        setSaving(true);
        setError("");
        setNotice("");

        try {
            const result = await api.updateProfile(profileForm);

            if (!result?.success) {
                throw new Error(result?.message || "-");
            }

            await refreshUser();
            await loadSettings(true);
            setNotice("Your profile was updated successfully.");
        }
        catch (profileError) {
            setError(errorText(profileError));
        }
        finally {
            setSaving(false);
        }
    };


    const requestPasswordChange = () => {
        setError("");

        if (passwordForm.newPassword.length < 8) {
            setError("New password must contain at least 8 characters.");
            return;
        }

        if (passwordForm.newPassword !== passwordForm.confirmPassword) {
            setError("New password and confirmation do not match.");
            return;
        }

        setPasswordConfirm(true);
    };


    const changePassword = async () => {
        setPasswordConfirm(false);
        setSaving(true);
        setError("");
        setNotice("");

        try {
            const result = await api.changePassword({
                currentPassword: passwordForm.currentPassword,
                newPassword: passwordForm.newPassword,
            });

            if (!result?.success) {
                throw new Error(
                    result?.message || "-"
                );
            }

            setPasswordForm({
                currentPassword: "",
                newPassword: "",
                confirmPassword: "",
            });
            setNotice("Password changed successfully.");
        }
        catch (passwordError) {
            setError(errorText(passwordError));
        }
        finally {
            setSaving(false);
        }
    };


    const createBackup = async () => {
        setBackupConfirm(false);
        setSaving(true);
        setError("");
        setNotice("");

        try {
            const result = await api.createBackup();
            setBackup(result.backup);
            setSettings(current => ({
                ...current,
                "backup.last_success_at":
                    result.created_file?.created_at ?? "",
            }));
            setNotice(
                `Backup created: ${result.created_file?.name ?? "database backup"}`
            );
        }
        catch (backupError) {
            setError(errorText(backupError));
        }
        finally {
            setSaving(false);
        }
    };



    const loadFullBackups = async () => {

        try {

            const result =
                await api.listFullBackups();

            setFullBackups(
                result ?? []
            );

        }
        catch(error) {

            setError(
                errorText(error)
            );

        }

    };



    const createFullBackup = async () => {

        try {

            setFullBackupLoading(true);

            const result =
                await api.createFullBackup();


            await loadFullBackups();


            setNotice(
                `Full backup created: ${result?.folder ?? ""}`
            );

        }
        catch(error) {

            setError(
                errorText(error)
            );

        }
        finally {

            setFullBackupLoading(false);

        }

    };



    const restoreFullBackup = async (
        folder:string
    ) => {

        try {

            setFullBackupLoading(true);


            const result =
                await api.restoreFullBackup(
                    folder
                );


            setNotice(
                result?.restart_required
                    ? "Restore completed. Please restart ERP."
                    : "Restore completed."
            );

            setRestoreTarget(null);

        }
        catch(error) {

            setError(
                errorText(error)
            );

        }
        finally {

            setFullBackupLoading(false);

        }

    };

    const openBackupFolder = async () => {
        setError("");

        try {
            await api.openBackupFolder();
        }
        catch (openError) {
            setError(errorText(openError));
        }
    };


    const fieldProps = {
        fullWidth: true,
        size: "small" as const,
        disabled: !canManage || saving,
    };


    const saveButton = (group: SettingsGroup) => (
        <Box className="spectra-settings-panel-actions">
            {!canManage && (
                <Typography className="spectra-settings-readonly-note">
                    View only - Super Admin permission is required to edit.
                </Typography>
            )}
            <Button
                className="spectra-settings-save"
                startIcon={
                    saving
                        ? <CircularProgress size={16} color="inherit" />
                        : <SaveRounded />
                }
                disabled={!canManage || saving}
                onClick={() => void saveGroup(group)}
            >
                Save Changes
            </Button>
        </Box>
    );


    const content = useMemo(() => {
        if (activeTab === "company") {
            return (
                <>
                    <SectionHeader
                        icon={<BusinessRounded />}
                        title="Company Profile"
                        description="Official identity and contact information used throughout Spectra ERP."
                    />
                    <Box className="spectra-settings-grid two-columns">
                        <TextField
                            {...fieldProps}
                            label="Company Name"
                            value={settings["company.name"] ?? ""}
                            onChange={event => setValue("company.name", event.target.value)}
                            required
                        />
                        <TextField
                            {...fieldProps}
                            label="Phone"
                            value={settings["company.phone"] ?? ""}
                            onChange={event => setValue("company.phone", event.target.value)}
                        />
                        <TextField
                            {...fieldProps}
                            label="Email"
                            type="email"
                            value={settings["company.email"] ?? ""}
                            onChange={event => setValue("company.email", event.target.value)}
                        />
                        <TextField
                            {...fieldProps}
                            label="Website"
                            value={settings["company.website"] ?? ""}
                            onChange={event => setValue("company.website", event.target.value)}
                        />
                        <TextField
                            {...fieldProps}
                            label="TIN Number"
                            value={settings["company.tin"] ?? ""}
                            onChange={event => setValue("company.tin", event.target.value)}
                        />
                        <TextField
                            {...fieldProps}
                            label="VAT / BIN Number"
                            value={settings["company.vat_no"] ?? ""}
                            onChange={event => setValue("company.vat_no", event.target.value)}
                        />
                        <TextField
                            {...fieldProps}
                            className="spectra-settings-span-two"
                            label="Business Address"
                            value={settings["company.address"] ?? ""}
                            onChange={event => setValue("company.address", event.target.value)}
                            multiline
                            minRows={3}
                        />
                    </Box>
                    {saveButton("company")}
                </>
            );
        }

        if (activeTab === "regional") {
            return (
                <>
                    <SectionHeader
                        icon={<PublicRounded />}
                        title="Regional Preferences"
                        description="Currency, language, timezone and date display defaults."
                    />
                    <Box className="spectra-settings-grid two-columns">
                        <TextField
                            {...fieldProps}
                            label="Currency Code"
                            value={settings["currency.code"] ?? "BDT"}
                            onChange={event => setValue("currency.code", event.target.value)}
                            helperText="Three-letter ISO code, for example BDT"
                        />
                        <TextField
                            {...fieldProps}
                            label="Currency Symbol"
                            value={settings["currency.symbol"] ?? String.fromCharCode(0x09F3)}
                            onChange={event => setValue("currency.symbol", event.target.value)}
                        />
                        <TextField
                            {...fieldProps}
                            select
                            label="Decimal Places"
                            value={settings["currency.decimals"] ?? "2"}
                            onChange={event => setValue("currency.decimals", event.target.value)}
                        >
                            {[0, 1, 2, 3, 4].map(value => (
                                <MenuItem key={value} value={String(value)}>
                                    {value}
                                </MenuItem>
                            ))}
                        </TextField>
                        <TextField
                            {...fieldProps}
                            select
                            label="Application Language"
                            value={settings["locale.language"] ?? "bn-BD"}
                            onChange={event => setValue("locale.language", event.target.value)}
                        >
                            <MenuItem value="bn-BD">Bangla (Bangladesh)</MenuItem>
                            <MenuItem value="en-US">English (United States)</MenuItem>
                        </TextField>
                        <TextField
                            {...fieldProps}
                            select
                            label="Timezone"
                            value={settings["locale.timezone"] ?? "Asia/Dhaka"}
                            onChange={event => setValue("locale.timezone", event.target.value)}
                        >
                            <MenuItem value="Asia/Dhaka">Asia/Dhaka</MenuItem>
                            <MenuItem value="Asia/Kolkata">Asia/Kolkata</MenuItem>
                            <MenuItem value="Asia/Dubai">Asia/Dubai</MenuItem>
                            <MenuItem value="Europe/London">Europe/London</MenuItem>
                            <MenuItem value="America/New_York">America/New_York</MenuItem>
                        </TextField>
                        <TextField
                            {...fieldProps}
                            select
                            label="Date Format"
                            value={settings["locale.date_format"] ?? "DD-MMM-YYYY"}
                            onChange={event => setValue("locale.date_format", event.target.value)}
                        >
                            <MenuItem value="DD-MMM-YYYY">19-Aug-2026</MenuItem>
                            <MenuItem value="DD-MM-YYYY">19-08-2026</MenuItem>
                            <MenuItem value="YYYY-MM-DD">2026-08-19</MenuItem>
                            <MenuItem value="MM-DD-YYYY">08-19-2026</MenuItem>
                        </TextField>
                    </Box>
                    {saveButton("regional")}
                </>
            );
        }

        if (activeTab === "finance") {
            return (
                <>
                    <SectionHeader
                        icon={<AccountBalanceWalletRounded />}
                        title="Financial Defaults"
                        description="Default tax, charge, fiscal period and inventory warning values."
                    />
                    <Box className="spectra-settings-grid two-columns">
                        <TextField
                            {...fieldProps}
                            label="Default VAT (%)"
                            type="number"
                            value={settings["default.vat_percent"] ?? "0"}
                            onChange={event => setValue("default.vat_percent", event.target.value)}
                            inputProps={{ min: 0, max: 100, step: 0.01 }}
                        />
                        <TextField
                            {...fieldProps}
                            label="Default Service Charge (%)"
                            type="number"
                            value={settings["default.service_charge"] ?? "0"}
                            onChange={event => setValue("default.service_charge", event.target.value)}
                            inputProps={{ min: 0, max: 100, step: 0.01 }}
                        />
                        <TextField
                            {...fieldProps}
                            select
                            label="Fiscal Year Starts"
                            value={settings["fiscal.year_start_month"] ?? "7"}
                            onChange={event => setValue("fiscal.year_start_month", event.target.value)}
                        >
                            {[
                                "January", "February", "March", "April",
                                "May", "June", "July", "August",
                                "September", "October", "November", "December",
                            ].map((month, index) => (
                                <MenuItem key={month} value={String(index + 1)}>
                                    {month}
                                </MenuItem>
                            ))}
                        </TextField>
                        <TextField
                            {...fieldProps}
                            label="Low Stock Warning Level"
                            type="number"
                            value={settings["low.stock.warning"] ?? "5"}
                            onChange={event => setValue("low.stock.warning", event.target.value)}
                            inputProps={{ min: 0, step: 1 }}
                            helperText="Default threshold; item-level overrides may still apply"
                        />
                    </Box>
                    {saveButton("finance")}
                </>
            );
        }

        if (activeTab === "documents") {
            const prefixes = [
                ["invoice.prefix", "Invoice Prefix", "000001"],
                ["quotation.prefix", "Quotation Prefix", "000001"],
                ["job.prefix", "Job / Work Order Prefix", "000001"],
            ];

            return (
                <>
                    <SectionHeader
                        icon={<SecurityRounded />}
                        title="Business Compliance Documents"
                        description="Track common and business-specific documents in one verified register."
                    />
                    <BusinessDocumentsPanel
                        canManage={canManage}
                    />
                    <Divider className="spectra-settings-section-divider" />
                    <SectionHeader
                        icon={<DescriptionRounded />}
                        title="Document Numbering"
                        description="Control new document prefixes without changing existing records."
                    />
                    <Box className="spectra-settings-prefix-list">
                        {prefixes.map(([key, label, sequence]) => (
                            <Paper key={key} className="spectra-settings-prefix-row">
                                <TextField
                                    {...fieldProps}
                                    label={label}
                                    value={settings[key] ?? ""}
                                    onChange={event => setValue(key, event.target.value)}
                                    helperText="Letters, numbers and hyphens; maximum 12 characters"
                                />
                                <Box className="spectra-settings-preview">
                                    <Typography>Preview</Typography>
                                    <strong>{(settings[key] || "-").toUpperCase()}-{sequence}</strong>
                                </Box>
                            </Paper>
                        ))}
                    </Box>
                    {saveButton("documents")}
                </>
            );
        }

        if (activeTab === "backup") {
            return (
                <>
                    <SectionHeader
                        icon={<BackupRounded />}
                        title="Database Backup"
                        description="Create recoverable SQLite copies and configure automatic startup backups."
                    />

                    <Box className="spectra-settings-backup-cards">
                        <Paper className="spectra-settings-status-card is-green">
                            <CloudDoneRounded />
                            <Box>
                                <Typography>Last successful backup</Typography>
                                <strong>{dateTime(backup?.last_backup?.created_at)}</strong>
                            </Box>
                        </Paper>

                        <Paper className="spectra-settings-status-card is-cyan">
                            <StorageRounded />
                            <Box>
                                <Typography>Database size</Typography>
                                <strong>{bytes(backup?.database_size_bytes ?? 0)}</strong>
                            </Box>
                        </Paper>

                        <Paper className="spectra-settings-status-card is-violet">
                            <BackupRounded />
                            <Box>
                                <Typography>Retained backups</Typography>
                                <strong>{backup?.backup_count ?? 0}</strong>
                            </Box>
                        </Paper>
                    </Box>


                    <Box className="spectra-settings-panel-actions split">
                        <Button
                            className="spectra-settings-secondary"
                            startIcon={<FolderOpenRounded />}
                            disabled={!canManage || saving}
                            onClick={() => void openBackupFolder()}
                        >
                            Open Backup Folder
                        </Button>

                        <Button
                            className="spectra-settings-backup-now"
                            startIcon={<BackupRounded />}
                            disabled={!canManage || saving}
                            onClick={() => setBackupConfirm(true)}
                        >
                            Create Backup Now
                        </Button>

                        <Button
                            className="spectra-settings-save"
                            startIcon={<SaveRounded />}
                            disabled={!canManage || saving}
                            onClick={() => void saveGroup("backup")}
                        >
                            Save Backup Policy
                        </Button>
                    </Box>


                    <Paper className="spectra-settings-backup-config">

                        <SectionHeader
                            icon={<BackupRounded />}
                            title="Full ERP Backup"
                            description="Backup database, company registry and restore points."
                        />


                        <Button
                            className="spectra-settings-backup-now"
                            startIcon={<BackupRounded />}
                            disabled={!canManage || fullBackupLoading}
                            onClick={() => void createFullBackup()}
                        >
                            {fullBackupLoading
                                ? "Creating Backup..."
                                : "Create Full Backup"}
                        </Button>


                        <Typography className="spectra-settings-subheading">
                            Backup History
                        </Typography>


                        {fullBackups.length === 0 ? (
                            <Typography>
                                No full backup available.
                            </Typography>
                        ) : (
                            <Box>
                                {fullBackups.map((item:any) => (
                                    <Paper
                                        key={item.folder}
                                        className="spectra-settings-status-card"
                                    >

                                        <Typography>
                                            {dateTime(item.manifest?.created_at)}
                                        </Typography>

                                        <Button
                                            size="small"
                                            className="spectra-settings-secondary"
                                            disabled={
                                                !canManage ||
                                                fullBackupLoading
                                            }
                                            onClick={() =>
                                                setRestoreTarget(item.folder)
                                            }
                                        >
                                            Restore
                                        </Button>

                                    </Paper>
                                ))}
                            </Box>
                        )}

                    </Paper>

                </>
            );
        }

        if (activeTab === "account") {
            return (
                <>
                    <SectionHeader
                        icon={<PersonRounded />}
                        title="My Account"
                        description="Update your own profile and protect your sign-in credentials."
                    />

                    <Box className="spectra-settings-account-grid">
                        <Box>
                            <AccountPhotoPanel />
                            <Typography className="spectra-settings-subheading">
                                Profile Information
                            </Typography>
                            <Box className="spectra-settings-grid one-column">
                                <TextField
                                    fullWidth
                                    size="small"
                                    label="Username"
                                    value={profile?.username ?? ""}
                                    disabled
                                />
                                <TextField
                                    fullWidth
                                    size="small"
                                    label="Full Name"
                                    value={profileForm.full_name}
                                    disabled={saving}
                                    onChange={event => setProfileForm(current => ({
                                        ...current,
                                        full_name: event.target.value,
                                    }))}
                                />
                                <TextField
                                    fullWidth
                                    size="small"
                                    label="Email"
                                    type="email"
                                    value={profileForm.email}
                                    disabled={saving}
                                    onChange={event => setProfileForm(current => ({
                                        ...current,
                                        email: event.target.value,
                                    }))}
                                />
                                <TextField
                                    fullWidth
                                    size="small"
                                    label="Phone"
                                    value={profileForm.phone}
                                    disabled={saving}
                                    onChange={event => setProfileForm(current => ({
                                        ...current,
                                        phone: event.target.value,
                                    }))}
                                />

                                {/* SPECTRA_PROFILE_DESIGNATION_FIELD_V1 */}
                                <TextField
                                    fullWidth
                                    size="small"
                                    label="Designation"
                                    placeholder="Write your designation"
                                    value={profileForm.designation}
                                    disabled={saving}
                                    inputProps={{
                                        maxLength: 80,
                                    }}
                                    onChange={event => setProfileForm(current => ({
                                        ...current,
                                        designation: event.target.value,
                                    }))}
                                />
                            </Box>
                            <Button
                                className="spectra-settings-save"
                                startIcon={<SaveRounded />}
                                disabled={saving}
                                onClick={() => void updateProfile()}
                            >
                                Update Profile
                            </Button>
                        </Box>

                            {/* SPECTRA_ACCOUNT_ACCESS_PANEL_INSERT_V1 */}

                            {canManage && (
                                <Paper sx={{ p: 2, mb: 2 }}>
                                    <Typography variant="h6" fontWeight={700} mb={1}>Super Admin: Edit Usernames</Typography>
                                    <TextField select fullWidth size="small" label="Select User"
                                        value={managedUserId} onChange={event => {
                                            const id = Number(event.target.value);
                                            setManagedUserId(id);
                                            setManagedNewUsername(managedUsers.find(u => u.id === id)?.username ?? "");
                                        }} sx={{ mb: 2 }}>
                                        {managedUsers.map(u => <MenuItem key={u.id} value={u.id}>
                                            {u.full_name || u.username} ({u.username})</MenuItem>)}
                                    </TextField>
                                    <TextField fullWidth size="small" label="New Username" value={managedNewUsername}
                                        helperText="3-32 lowercase letters, numbers, dot, underscore or hyphen"
                                        onChange={event => setManagedNewUsername(event.target.value)} sx={{ mb: 2 }} />
                                    <TextField fullWidth size="small" type="password" label="Your Super Admin Password"
                                        autoComplete="current-password" value={adminPassword}
                                        onChange={event => setAdminPassword(event.target.value)} sx={{ mb: 2 }} />
                                    <Button disabled={saving || !managedUserId || !adminPassword} onClick={() => void saveManagedUsername()}>
                                        Change Selected User's Username
                                    </Button>
                                </Paper>
                            )}

                            <AccountAccessInfoPanel />



                        <Box className="spectra-settings-password-side">
                            <Typography className="spectra-settings-subheading">
                                Change Password
                            </Typography>
                            <Box className="spectra-settings-grid one-column">
                                <TextField
                                    fullWidth
                                    size="small"
                                    label="Current Password"
                                    type="password"
                                    autoComplete="current-password"
                                    value={passwordForm.currentPassword}
                                    disabled={saving}
                                    onChange={event => setPasswordForm(current => ({
                                        ...current,
                                        currentPassword: event.target.value,
                                    }))}
                                />
                                <TextField
                                    fullWidth
                                    size="small"
                                    label="New Password"
                                    type="password"
                                    autoComplete="new-password"
                                    value={passwordForm.newPassword}
                                    disabled={saving}
                                    onChange={event => setPasswordForm(current => ({
                                        ...current,
                                        newPassword: event.target.value,
                                    }))}
                                    helperText="Use at least 8 characters"
                                />
                                <TextField
                                    fullWidth
                                    size="small"
                                    label="Confirm New Password"
                                    type="password"
                                    autoComplete="new-password"
                                    value={passwordForm.confirmPassword}
                                    disabled={saving}
                                    onChange={event => setPasswordForm(current => ({
                                        ...current,
                                        confirmPassword: event.target.value,
                                    }))}
                                />
                            </Box>
                            <Button
                                className="spectra-settings-danger"
                                startIcon={<LockResetRounded />}
                                disabled={saving || !passwordForm.currentPassword}
                                onClick={requestPasswordChange}
                            >
                                Change Password
                            </Button>
                        </Box>
                    </Box>
                </>
            );
        }

        if (activeTab === "rolePermission") {

            return (
                <>
                    <SectionHeader
                        icon={<SecurityRounded />}
                        title="Role Permission Matrix"
                        description="Manage role based access control."
                    />

                    <RolePermissionMatrixPanel />

                </>
            );

        }



        const systemRows = [
            ["Application", settings["app.name"] || "-"],
            ["App Version", system?.application_version || settings["app.version"] || "-"],
            ["Electron", system?.electron_version || "-"],
            ["Chrome", system?.chrome_version || "-"],
            ["Node.js", system?.node_version || "-"],
            ["Platform", system?.platform || "-"],
            ["Database Size", bytes(backup?.database_size_bytes ?? 0)],
            ["Database Path", system?.database_path || "-"],
            ["User Data Path", system?.user_data_path || "-"],
        ];

        return (
            <>
                <SectionHeader
                    icon={<InfoOutlined />}
                    title="System Information"
                    description="Read-only diagnostics for support and maintenance."
                />
                <Box className="spectra-settings-system-list">
                    {systemRows.map(([label, value]) => (
                        <Box key={label} className="spectra-settings-system-row">
                            <Typography>{label}</Typography>
                            <Tooltip title={value} placement="top">
                                <strong>{value}</strong>
                            </Tooltip>
                        </Box>
                    ))}
                </Box>
                <Alert severity="info" className="spectra-settings-inline-alert">
                    Database restore is intentionally not available here because it can overwrite live business data.
                </Alert>
            </>
        );
    }, [
        activeTab,
        settings,
        profile,
        profileForm,
        passwordForm,
        backup,
        system,
        canManage,
        saving,
        managedUsers,
        managedUserId,
        managedNewUsername,
        adminPassword,
        fullBackups,
        fullBackupLoading,
    ]);


    return (
        <DashboardLayout
            sidebar={<DashboardSidebar />}
            header={<DashboardHeader />}
        >
            <Box className="spectra-settings-page">
                <Box className="spectra-settings-heading">
                    <Box>
                        <Typography className="spectra-settings-eyebrow">
                            SYSTEM CONFIGURATION
                        </Typography>
                        <Typography variant="h4" className="spectra-settings-title">
                            Settings Center
                        </Typography>
                        <Typography className="spectra-settings-subtitle">
                            Manage company preferences, data protection and your account from one secure workspace.
                        </Typography>
                    </Box>

                    <Box className="spectra-settings-heading-actions">
                        <Chip
                            icon={canManage ? <SecurityRounded /> : <PersonRounded />}
                            label={canManage ? "Super Admin" : "Personal access"}
                            className={canManage ? "is-admin" : "is-user"}
                        />
                        <Button
                            className="spectra-settings-refresh"
                            startIcon={<RefreshRounded />}
                            disabled={loading || saving}
                            onClick={() => void loadSettings()}
                        >
                            Refresh
                        </Button>
                    </Box>
                </Box>

                {error && (
                    <Alert
                        severity="error"
                        onClose={() => setError("")}
                        className="spectra-settings-alert"
                    >
                        {error}
                    </Alert>
                )}

                {notice && (
                    <Alert
                        severity="success"
                        onClose={() => setNotice("")}
                        className="spectra-settings-alert"
                    >
                        {notice}
                    </Alert>
                )}

                {loading ? (
                    <Paper className="spectra-settings-loading">
                        <CircularProgress size={30} />
                        <Typography>Loading verified settings...</Typography>
                    </Paper>
                ) : (
                    <Box className="spectra-settings-shell">
                        <Paper className="spectra-settings-nav">
                            <Box className="spectra-settings-nav-heading">
                                <SettingsRounded />
                                <Box>
                                    <Typography>Configuration</Typography>
                                    <span>Choose a section</span>
                                </Box>
                            </Box>
                            <Divider />
                            {tabs.map(tab => (
                                <button
                                    type="button"
                                    key={tab.key}
                                    className={
                                        activeTab === tab.key
                                            ? "spectra-settings-tab is-active"
                                            : "spectra-settings-tab"
                                    }
                                    onClick={() => {
                                        setActiveTab(tab.key);
                                        setError("");
                                        setNotice("");
                                    }}
                                >
                                    <span className="spectra-settings-tab-icon">
                                        {tab.icon}
                                    </span>
                                    <span>
                                        <strong>{tab.label}</strong>
                                        <small>{tab.hint}</small>
                                    </span>
                                </button>
                            ))}
                        </Paper>

                        <Paper className="spectra-settings-panel">
                            {content}
                        </Paper>
                    </Box>
                )}
            </Box>

            <Dialog
                open={backupConfirm}
                onClose={() => !saving && setBackupConfirm(false)}
                PaperProps={{ className: "spectra-settings-dialog" }}
            >
                <DialogTitle>Create database backup?</DialogTitle>
                <DialogContent>
                    A consistent copy of the current Spectra database will be created in the protected backup folder. Existing records will not be changed.
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setBackupConfirm(false)}>
                        Cancel
                    </Button>
                    <Button
                        className="spectra-settings-save"
                        onClick={() => void createBackup()}
                    >
                        Create Backup
                    </Button>
                </DialogActions>
            </Dialog>

            <Dialog
                open={passwordConfirm}
                onClose={() => !saving && setPasswordConfirm(false)}
                PaperProps={{ className: "spectra-settings-dialog" }}
            >
                <DialogTitle>Confirm password change</DialogTitle>
                <DialogContent>
                    Your password will change immediately. Use the new password the next time you sign in.
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setPasswordConfirm(false)}>
                        Cancel
                    </Button>
                    <Button
                        className="spectra-settings-danger"
                        onClick={() => void changePassword()}
                    >
                        Change Password
                    </Button>
                </DialogActions>
            </Dialog>
            <Dialog
                open={Boolean(restoreTarget)}
                onClose={() =>
                    !fullBackupLoading &&
                    setRestoreTarget(null)
                }
                PaperProps={{
                    className: "spectra-settings-dialog"
                }}
            >
                <DialogTitle>
                    Restore Full ERP Backup?
                </DialogTitle>

                <DialogContent>
                    <Typography>
                        A safety backup will be created before restore.
                        ERP restart is required after completion.
                    </Typography>
                </DialogContent>

                <DialogActions>

                    <Button
                        onClick={() => setRestoreTarget(null)}
                        disabled={fullBackupLoading}
                    >
                        Cancel
                    </Button>

                    <Button
                        className="spectra-settings-danger"
                        disabled={
                            fullBackupLoading ||
                            !restoreTarget
                        }
                        onClick={() =>
                            restoreTarget &&
                            void restoreFullBackup(
                                restoreTarget
                            )
                        }
                    >
                        {fullBackupLoading
                            ? "Restoring..."
                            : "Restore Now"
                        }
                    </Button>

                </DialogActions>

            </Dialog>

        </DashboardLayout>
    );
}

