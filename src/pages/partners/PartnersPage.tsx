import {
    useCallback,
    useEffect,
    useState,
} from "react";

import type {
    ReactNode,
} from "react";

import {
    AddRounded,
    CloudUploadOutlined,
    DescriptionOutlined,
    EditRounded,
    FolderOpenOutlined,
    GroupsOutlined,
    RefreshRounded,
    VisibilityOutlined,
} from "@mui/icons-material";

import {
    Alert,
    Box,
    Button,
    Checkbox,
    Chip,
    CircularProgress,
    Dialog,
    DialogActions,
    DialogContent,
    DialogTitle,
    Divider,
    FormControlLabel,
    IconButton,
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

import DashboardLayout
    from "../../components/layout/DashboardLayout";

import DashboardHeader
    from "../dashboard/DashboardHeader";
import PersonPhotoField
    from "../../components/common/PersonPhotoField";

import DashboardSidebar
    from "../dashboard/DashboardSidebar";

import PartnerService
    from "../../services/PartnerService";

import type {
    Partner,
    PartnerDocumentKind,
    PartnerInput,
} from "../../services/PartnerService";


type PartnerForm = {
    name: string;
    father_name: string;
    mother_name: string;
    spouse_name: string;
    gender: string;
    marital_status: string;
    nationality: string;
    religion: string;
    nid_no: string;
    tin_no: string;
    passport_no: string;
    phone: string;
    alternate_phone: string;
    email: string;
    present_address: string;
    permanent_address: string;
    designation: string;
    ownership_percent: string;
    profit_share_percent: string;
    loss_share_percent: string;
    initial_investment: string;
    joined_date: string;
    date_of_birth: string;
    deed_no: string;
    deed_date: string;
    nominee_name: string;
    nominee_relation: string;
    nominee_phone: string;
    nominee_nid: string;
    bank_name: string;
    bank_account_name: string;
    bank_account_number: string;
    bank_branch: string;
    bank_routing_number: string;
    notes: string;
    is_active: boolean;
};


type PartnerFiles =
    Record<PartnerDocumentKind, File | null>;


function localDate(): string {

    const date =
        new Date();


    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}


const emptyForm =
    (): PartnerForm => ({
        name: "",
        father_name: "",
        mother_name: "",
        spouse_name: "",
        gender: "",
        marital_status: "",
        nationality: "Bangladeshi",
        religion: "",
        nid_no: "",
        tin_no: "",
        passport_no: "",
        phone: "",
        alternate_phone: "",
        email: "",
        present_address: "",
        permanent_address: "",
        designation: "",
        ownership_percent: "0",
        profit_share_percent: "0",
        loss_share_percent: "0",
        initial_investment: "0",
        joined_date: localDate(),
        date_of_birth: "",
        deed_no: "",
        deed_date: "",
        nominee_name: "",
        nominee_relation: "",
        nominee_phone: "",
        nominee_nid: "",
        bank_name: "",
        bank_account_name: "",
        bank_account_number: "",
        bank_branch: "",
        bank_routing_number: "",
        notes: "",
        is_active: true,
    });


const emptyFiles =
    (): PartnerFiles => ({
        nid: null,
        deed: null,
        other: null,
    });


const fieldSx = {
    "& .MuiOutlinedInput-root": {
        color: "#E2E8F0",
        background: "rgba(15,23,42,0.66)",
        "& fieldset": {
            borderColor: "rgba(148,163,184,0.22)",
        },
        "&:hover fieldset": {
            borderColor: "rgba(56,232,255,0.44)",
        },
        "&.Mui-focused fieldset": {
            borderColor: "#38E8FF",
        },
    },
    "& .MuiInputLabel-root": {
        color: "#94A3B8",
    },
    "& .MuiFormHelperText-root": {
        color: "#718096",
    },
};


const money =
    (value: unknown) =>
        Number(value ?? 0).toLocaleString(
            "en-US",
            {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
            }
        );


const optional =
    (value: string): string | null =>
        value.trim() || null;


const dateValue =
    (value: unknown): string =>
        String(value ?? "").slice(0, 10);


function Section({
    title,
    color,
    children,
}: {
    title: string;
    color: string;
    children: ReactNode;
}) {

    return (
        <Box>
            <Typography
                sx={{
                    color,
                    fontSize: 11,
                    fontWeight: 900,
                    letterSpacing: 1.1,
                    mb: 1.2,
                }}
            >
                {title}
            </Typography>
            <Box
                sx={{
                    display: "grid",
                    gridTemplateColumns: {
                        xs: "1fr",
                        md: "repeat(2,minmax(0,1fr))",
                        lg: "repeat(3,minmax(0,1fr))",
                    },
                    gap: 1.35,
                }}
            >
                {children}
            </Box>
        </Box>
    );
}


function DetailSection({
    title,
    items,
}: {
    title: string;
    items: Array<[string, unknown]>;
}) {

    return (
        <Box>
            <Typography
                sx={{
                    color: "#38E8FF",
                    fontWeight: 900,
                    fontSize: 11,
                    letterSpacing: 1,
                    mb: 1,
                }}
            >
                {title}
            </Typography>
            <Box
                sx={{
                    display: "grid",
                    gridTemplateColumns: {
                        xs: "1fr",
                        sm: "repeat(2,minmax(0,1fr))",
                        md: "repeat(3,minmax(0,1fr))",
                    },
                    gap: 1,
                }}
            >
                {items.map(([label, value]) => (
                    <Box
                        key={label}
                        sx={{
                            p: 1.2,
                            minWidth: 0,
                            border: "1px solid rgba(148,163,184,0.14)",
                            borderRadius: 2,
                            background: "rgba(15,23,42,0.48)",
                        }}
                    >
                        <Typography
                            sx={{
                                color: "#718096",
                                fontSize: 10,
                                mb: 0.35,
                            }}
                        >
                            {label}
                        </Typography>
                        <Typography
                            sx={{
                                color: "#E2E8F0",
                                fontSize: 12,
                                fontWeight: 700,
                                overflowWrap: "anywhere",
                                whiteSpace: "pre-wrap",
                            }}
                        >
                            {String(value ?? "").trim() || "—"}
                        </Typography>
                    </Box>
                ))}
            </Box>
        </Box>
    );
}


function UploadField({
    label,
    file,
    existingName,
    onSelect,
    onOpen,
}: {
    label: string;
    file: File | null;
    existingName: string | null;
    onSelect: (file: File | null) => void;
    onOpen?: () => void;
}) {

    return (
        <Paper
            variant="outlined"
            sx={{
                p: 1.25,
                borderColor: "rgba(148,163,184,0.18)",
                background: "rgba(15,23,42,0.5)",
            }}
        >
            <Typography
                sx={{
                    color: "#CBD5E1",
                    fontSize: 11,
                    fontWeight: 800,
                    mb: 0.9,
                }}
            >
                {label}
            </Typography>
            <Stack direction="row" spacing={0.8}>
                <Button
                    component="label"
                    variant="outlined"
                    size="small"
                    startIcon={<CloudUploadOutlined />}
                    sx={{
                        flex: 1,
                        textTransform: "none",
                        color: "#F97316",
                        borderColor: "rgba(249,115,22,0.5)",
                    }}
                >
                    Choose file
                    <input
                        hidden
                        type="file"
                        accept=".pdf,.png,.jpg,.jpeg,.webp,.doc,.docx,.xls,.xlsx"
                        onChange={event => {
                            onSelect(event.target.files?.[0] ?? null);
                            event.target.value = "";
                        }}
                    />
                </Button>
                {existingName && onOpen ? (
                    <Tooltip title="Open saved document">
                        <IconButton
                            size="small"
                            onClick={onOpen}
                            sx={{ color: "#38E8FF" }}
                        >
                            <FolderOpenOutlined />
                        </IconButton>
                    </Tooltip>
                ) : null}
            </Stack>
            <Typography
                title={file?.name || existingName || ""}
                sx={{
                    color: file ? "#34D399" : "#718096",
                    fontSize: 10,
                    mt: 0.65,
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                }}
            >
                {file?.name || existingName || "No document selected"}
            </Typography>
        </Paper>
    );
}


function documentName(
    partner: Partner,
    kind: PartnerDocumentKind
): string | null {

    if (kind === "nid") {
        return partner.nid_document_name;
    }

    if (kind === "deed") {
        return partner.deed_document_name;
    }


    return partner.other_document_name;
}


export default function PartnersPage() {

    const [rows, setRows] =
        useState<Partner[]>([]);

    const [loading, setLoading] =
        useState(true);

    const [saving, setSaving] =
        useState(false);

    const [error, setError] =
        useState("");

    const [success, setSuccess] =
        useState("");

    const [open, setOpen] =
        useState(false);

    const [editing, setEditing] =
        useState<Partner | null>(null);

    const [viewing, setViewing] =
        useState<Partner | null>(null);

    const [form, setForm] =
        useState<PartnerForm>(emptyForm);

    const [files, setFiles] =
        useState<PartnerFiles>(emptyFiles);

    const [photoFile, setPhotoFile] =
        useState<File | null>(null);

    const [photoPreview, setPhotoPreview] =
        useState("");


    const load =
        useCallback(
            async () => {
                setLoading(true);
                setError("");

                try {
                    setRows(
                        await PartnerService.list()
                    );
                }
                catch (loadError) {
                    setError(
                        loadError instanceof Error
                            ? loadError.message
                            : "Unable to load partners."
                    );
                }
                finally {
                    setLoading(false);
                }
            },
            []
        );


    useEffect(
        () => {
            void load();
        },
        [load]
    );


    const setValue =
        (
            field: keyof PartnerForm,
            value: string | boolean
        ) => {
            setForm(previous => ({
                ...previous,
                [field]: value,
            } as PartnerForm));
        };


    const openCreate =
        () => {
            setEditing(null);
            setForm(emptyForm());
            setFiles(emptyFiles());
            setPhotoFile(null);
            setPhotoPreview("");
            setError("");
            setOpen(true);
        };


    const openEdit =
        (partner: Partner) => {
            setEditing(partner);
            setForm({
                name: partner.name ?? "",
                father_name: partner.father_name ?? "",
                mother_name: partner.mother_name ?? "",
                spouse_name: partner.spouse_name ?? "",
                gender: partner.gender ?? "",
                marital_status: partner.marital_status ?? "",
                nationality: partner.nationality ?? "Bangladeshi",
                religion: partner.religion ?? "",
                nid_no: partner.nid_no ?? "",
                tin_no: partner.tin_no ?? "",
                passport_no: partner.passport_no ?? "",
                phone: partner.phone ?? "",
                alternate_phone: partner.alternate_phone ?? "",
                email: partner.email ?? "",
                present_address: partner.present_address ?? "",
                permanent_address: partner.permanent_address ?? "",
                designation: partner.designation ?? "",
                ownership_percent: String(partner.ownership_percent ?? 0),
                profit_share_percent: String(partner.profit_share_percent ?? 0),
                loss_share_percent: String(partner.loss_share_percent ?? 0),
                initial_investment: String(partner.initial_investment ?? 0),
                joined_date: dateValue(partner.joined_date),
                date_of_birth: dateValue(partner.date_of_birth),
                deed_no: partner.deed_no ?? "",
                deed_date: dateValue(partner.deed_date),
                nominee_name: partner.nominee_name ?? "",
                nominee_relation: partner.nominee_relation ?? "",
                nominee_phone: partner.nominee_phone ?? "",
                nominee_nid: partner.nominee_nid ?? "",
                bank_name: partner.bank_name ?? "",
                bank_account_name: partner.bank_account_name ?? "",
                bank_account_number: partner.bank_account_number ?? "",
                bank_branch: partner.bank_branch ?? "",
                bank_routing_number: partner.bank_routing_number ?? "",
                notes: partner.notes ?? "",
                is_active: Boolean(Number(partner.is_active)),
            });
            setFiles(emptyFiles());
            setPhotoFile(null);
            setPhotoPreview("");
            void PartnerService.readPhoto(partner.id)
                .then(result => setPhotoPreview(
                    result?.data_url ?? ""
                ))
                .catch(() => setPhotoPreview(""));
            setError("");
            setOpen(true);
        };


    const openStoredDocument =
        async (
            partner: Partner,
            kind: PartnerDocumentKind
        ) => {
            setError("");

            try {
                await PartnerService.openDocument(
                    partner.id,
                    kind
                );
            }
            catch (openError) {
                setError(
                    openError instanceof Error
                        ? openError.message
                        : "Document could not be opened."
                );
            }
        };


    const save =
        async () => {
            const name =
                form.name.trim();


            if (!name) {
                setError("Partner name is required.");
                return;
            }


            const payload: PartnerInput = {
                name,
                father_name: optional(form.father_name),
                mother_name: optional(form.mother_name),
                spouse_name: optional(form.spouse_name),
                gender: optional(form.gender),
                marital_status: optional(form.marital_status),
                nationality: optional(form.nationality),
                religion: optional(form.religion),
                nid_no: optional(form.nid_no),
                tin_no: optional(form.tin_no),
                passport_no: optional(form.passport_no),
                phone: optional(form.phone),
                alternate_phone: optional(form.alternate_phone),
                email: optional(form.email),
                present_address: optional(form.present_address),
                permanent_address: optional(form.permanent_address),
                designation: optional(form.designation),
                ownership_percent: Number(form.ownership_percent || 0),
                profit_share_percent: Number(form.profit_share_percent || 0),
                loss_share_percent: Number(form.loss_share_percent || 0),
                initial_investment: Number(form.initial_investment || 0),
                joined_date: optional(form.joined_date),
                date_of_birth: optional(form.date_of_birth),
                deed_no: optional(form.deed_no),
                deed_date: optional(form.deed_date),
                nominee_name: optional(form.nominee_name),
                nominee_relation: optional(form.nominee_relation),
                nominee_phone: optional(form.nominee_phone),
                nominee_nid: optional(form.nominee_nid),
                bank_name: optional(form.bank_name),
                bank_account_name: optional(form.bank_account_name),
                bank_account_number: optional(form.bank_account_number),
                bank_branch: optional(form.bank_branch),
                bank_routing_number: optional(form.bank_routing_number),
                notes: optional(form.notes),
                is_active: form.is_active,
            };


            setSaving(true);
            setError("");

            let recordSaved =
                false;


            try {
                const partnerId =
                    editing
                        ? editing.id
                        : await PartnerService.create(payload);


                if (editing) {
                    await PartnerService.update(
                        editing.id,
                        payload
                    );
                }


                recordSaved =
                    true;


                for (const kind of ["nid", "deed", "other"] as PartnerDocumentKind[]) {
                    const file =
                        files[kind];


                    if (file) {
                        await PartnerService.uploadDocument(
                            partnerId,
                            kind,
                            file
                        );
                    }
                }

                if (photoFile) {
                    await PartnerService.uploadPhoto(
                        partnerId,
                        photoFile
                    );
                }


                setOpen(false);
                setSuccess(
                    editing
                        ? "Partner profile updated successfully."
                        : "Partner profile created successfully."
                );
                await load();
            }
            catch (saveError) {
                const message =
                    saveError instanceof Error
                        ? saveError.message
                        : "Partner could not be saved.";


                if (recordSaved) {
                    setOpen(false);
                    setError(
                        `Partner information was saved, but a document failed: ${message}. Edit the partner to retry.`
                    );
                    await load();
                }
                else {
                    setError(message);
                }
            }
            finally {
                setSaving(false);
            }
        };


    const input =
        (
            field: keyof PartnerForm,
            label: string,
            options?: {
                type?: string;
                required?: boolean;
                helperText?: string;
                multiline?: boolean;
                rows?: number;
                min?: number | string;
                max?: number | string;
            }
        ) => (
            <TextField
                key={field}
                label={label}
                value={String(form[field] ?? "")}
                onChange={event => setValue(field, event.target.value)}
                type={options?.type}
                required={options?.required}
                helperText={options?.helperText}
                multiline={options?.multiline}
                rows={options?.rows}
                inputProps={{
                    min: options?.min,
                    max: options?.max,
                }}
                InputLabelProps={
                    options?.type === "date"
                        ? { shrink: true }
                        : undefined
                }
                size="small"
                sx={fieldSx}
            />
        );


    return (
        <DashboardLayout
            sidebar={<DashboardSidebar />}
            header={<DashboardHeader />}
        >
            <Box className="spectra-partners-page spectra-module-page" sx={{ p: 2.5, pb: 7 }}>
                <Box
                    sx={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: 2,
                        mb: 2,
                    }}
                >
                    <Box>
                        <Typography
                            sx={{
                                color: "#F97316",
                                fontSize: 11,
                                fontWeight: 850,
                                letterSpacing: 1.2,
                            }}
                        >
                            BUSINESS OWNERSHIP
                        </Typography>
                        <Typography
                            variant="h5"
                            sx={{ color: "#F8FAFC", fontWeight: 850 }}
                        >
                            Partners
                        </Typography>
                        <Typography sx={{ color: "#8290A4", fontSize: 12 }}>
                            Identity, ownership, nominee, banking and secure documents
                        </Typography>
                    </Box>

                    <Box
                        sx={{
                            display: "flex",
                            alignItems: "center",
                            gap: 1.1,
                            flexShrink: 0,
                        }}
                    >
                        <Button
                            variant="outlined"
                            startIcon={<RefreshRounded />}
                            disabled={loading}
                            onClick={() => void load()}
                            sx={{
                                minWidth: 108,
                                minHeight: 40,
                                px: 1.75,
                                py: 0.75,
                                border: "1px solid #19BDF2",
                                borderRadius: "999px",
                                color: "#27C7FF",
                                fontSize: 12.5,
                                lineHeight: 1.2,
                                fontWeight: 850,
                                textTransform: "none",
                                outline: "none",
                                background: "rgba(4,18,31,0.38)",
                                boxShadow: "none",
                                transition:
                                    "transform 160ms ease, border-color 160ms ease, color 160ms ease, background 160ms ease",
                                "&:hover": {
                                    color: "#7DE8FF",
                                    borderColor: "#55D9FF",
                                    background: "rgba(25,189,242,0.11)",
                                    transform: "translateY(-1px)",
                                },
                                "&:focus, &:focus-visible": {
                                    outline: "none",
                                    borderColor: "#55D9FF",
                                    boxShadow: "0 0 0 3px rgba(25,189,242,0.14)",
                                },
                                "&.Mui-disabled": {
                                    color: "#526071",
                                    borderColor: "rgba(148,163,184,0.16)",
                                },
                                "& .MuiButton-startIcon": {
                                    marginLeft: 0,
                                    marginRight: 0.7,
                                },
                                "& .MuiSvgIcon-root": {
                                    fontSize: 18,
                                },
                            }}
                        >
                            Refresh
                        </Button>
                        <Button
                            variant="contained"
                            startIcon={<AddRounded />}
                            onClick={openCreate}
                            sx={{
                                minWidth: 154,
                                minHeight: 40,
                                px: 2.15,
                                py: 0.75,
                                border: "1px solid #FF7417",
                                borderRadius: "999px",
                                color: "#121212",
                                fontSize: 13,
                                lineHeight: 1.2,
                                fontWeight: 900,
                                letterSpacing: 0.1,
                                textTransform: "none",
                                outline: "none",
                                background: "linear-gradient(135deg,#FF841F,#FF6512)",
                                boxShadow:
                                    "0 8px 20px rgba(255,101,18,0.2), inset 0 1px 0 rgba(255,255,255,0.24)",
                                transition:
                                    "transform 160ms ease, box-shadow 160ms ease, filter 160ms ease",
                                "&:hover": {
                                    borderColor: "#FF9A45",
                                    background: "linear-gradient(135deg,#FF963D,#FF711D)",
                                    boxShadow:
                                        "0 11px 25px rgba(255,101,18,0.28), inset 0 1px 0 rgba(255,255,255,0.28)",
                                    transform: "translateY(-1px)",
                                },
                                "&:focus, &:focus-visible": {
                                    outline: "none",
                                    borderColor: "#FFAB62",
                                    boxShadow:
                                        "0 0 0 3px rgba(255,116,23,0.16), 0 9px 22px rgba(255,101,18,0.23)",
                                },
                                "& .MuiButton-startIcon": {
                                    marginLeft: 0,
                                    marginRight: 0.75,
                                },
                                "& .MuiSvgIcon-root": {
                                    fontSize: 19,
                                },
                            }}
                        >
                            Add Partner
                        </Button>
                    </Box>
                </Box>

                {error && !open ? (
                    <Alert
                        severity="error"
                        onClose={() => setError("")}
                        sx={{ mb: 2 }}
                    >
                        {error}
                    </Alert>
                ) : null}

                {success ? (
                    <Alert
                        severity="success"
                        onClose={() => setSuccess("")}
                        sx={{ mb: 2 }}
                    >
                        {success}
                    </Alert>
                ) : null}

                <Paper
                    elevation={0}
                    sx={{
                        overflow: "hidden",
                        isolation: "isolate",
                        border: "1px solid rgba(148,163,184,0.18)",
                        borderRadius: "18px",
                        backgroundClip: "padding-box",
                        background:
                            "linear-gradient(145deg,rgba(20,29,42,0.97),rgba(7,14,25,0.98))",
                        boxShadow:
                            "0 16px 40px rgba(0,0,0,0.2), inset 0 1px 0 rgba(255,255,255,0.025)",
                    }}
                >
                    {loading ? (
                        <Box sx={{ display: "grid", minHeight: 260, placeItems: "center" }}>
                            <CircularProgress size={30} />
                        </Box>
                    ) : (
                        <TableContainer
                            sx={{
                                width: "100%",
                                overflowX: "auto",
                                borderRadius: "17px",
                            }}
                        >
                            <Table
                                sx={{
                                    minWidth: 980,
                                    borderCollapse: "separate",
                                    borderSpacing: 0,
                                }}
                            >
                                <TableHead>
                                    <TableRow
                                        sx={{
                                            "& .MuiTableCell-root": {
                                                py: 1.45,
                                                color: "#AAB6C8",
                                                fontSize: 11,
                                                lineHeight: 1.2,
                                                fontWeight: 850,
                                                borderBottom:
                                                    "1px solid rgba(148,163,184,0.16)",
                                                background:
                                                    "linear-gradient(180deg,rgba(31,41,55,0.92),rgba(20,29,42,0.88))",
                                            },
                                            "& .MuiTableCell-root:first-of-type": {
                                                borderTopLeftRadius: "17px",
                                            },
                                            "& .MuiTableCell-root:last-of-type": {
                                                borderTopRightRadius: "17px",
                                            },
                                        }}
                                    >
                                        <TableCell>Partner</TableCell>
                                        <TableCell>Contact</TableCell>
                                        <TableCell>Identity</TableCell>
                                        <TableCell>Ownership</TableCell>
                                        <TableCell>Documents</TableCell>
                                        <TableCell>Status</TableCell>
                                        <TableCell align="right">Action</TableCell>
                                    </TableRow>
                                </TableHead>
                                <TableBody>
                                    {rows.length ? rows.map(partner => {
                                        const documentCount = [
                                            partner.nid_document_name,
                                            partner.deed_document_name,
                                            partner.other_document_name,
                                        ].filter(Boolean).length;


                                        return (
                                            <TableRow key={partner.id} hover>
                                                <TableCell>
                                                    <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                                                        <GroupsOutlined sx={{ color: "#38E8FF", fontSize: 20 }} />
                                                        <Box>
                                                            <Typography sx={{ color: "#E2E8F0", fontSize: 13, fontWeight: 800 }}>
                                                                {partner.name}
                                                            </Typography>
                                                            <Typography sx={{ color: "#718096", fontSize: 10 }}>
                                                                {partner.partner_code || "—"} · {partner.designation || "Partner"}
                                                            </Typography>
                                                        </Box>
                                                    </Box>
                                                </TableCell>
                                                <TableCell>
                                                    <Typography sx={{ color: "#CBD5E1", fontSize: 12 }}>
                                                        {partner.phone || "—"}
                                                    </Typography>
                                                    <Typography sx={{ color: "#718096", fontSize: 10 }}>
                                                        {partner.email || "—"}
                                                    </Typography>
                                                </TableCell>
                                                <TableCell>
                                                    <Typography sx={{ color: "#CBD5E1", fontSize: 12 }}>
                                                        NID {partner.nid_no ? `••••${partner.nid_no.slice(-4)}` : "—"}
                                                    </Typography>
                                                    <Typography sx={{ color: "#718096", fontSize: 10 }}>
                                                        DOB {partner.date_of_birth || "—"}
                                                    </Typography>
                                                </TableCell>
                                                <TableCell>
                                                    <Typography sx={{ color: "#CBD5E1", fontSize: 12 }}>
                                                        {Number(partner.ownership_percent || 0)}% ownership
                                                    </Typography>
                                                    <Typography sx={{ color: "#718096", fontSize: 10 }}>
                                                        ৳ {money(partner.initial_investment)} invested
                                                    </Typography>
                                                </TableCell>
                                                <TableCell>
                                                    <Chip
                                                        size="small"
                                                        icon={<DescriptionOutlined />}
                                                        label={`${documentCount}/3 uploaded`}
                                                        variant="outlined"
                                                        color={documentCount === 3 ? "success" : "default"}
                                                    />
                                                </TableCell>
                                                <TableCell>
                                                    <Chip
                                                        size="small"
                                                        label={Number(partner.is_active) ? "Active" : "Inactive"}
                                                        color={Number(partner.is_active) ? "success" : "default"}
                                                        variant="outlined"
                                                    />
                                                </TableCell>
                                                <TableCell align="right">
                                                    <Tooltip title="View full profile">
                                                        <IconButton
                                                            size="small"
                                                            onClick={() => setViewing(partner)}
                                                            sx={{ color: "#38E8FF" }}
                                                        >
                                                            <VisibilityOutlined />
                                                        </IconButton>
                                                    </Tooltip>
                                                    <Tooltip title="Edit partner">
                                                        <IconButton
                                                            size="small"
                                                            onClick={() => openEdit(partner)}
                                                            sx={{ color: "#F97316" }}
                                                        >
                                                            <EditRounded />
                                                        </IconButton>
                                                    </Tooltip>
                                                </TableCell>
                                            </TableRow>
                                        );
                                    }) : (
                                        <TableRow>
                                            <TableCell
                                                colSpan={7}
                                                align="center"
                                                sx={{ py: 8, color: "#718096" }}
                                            >
                                                No partners found. Add the first complete partner profile.
                                            </TableCell>
                                        </TableRow>
                                    )}
                                </TableBody>
                            </Table>
                        </TableContainer>
                    )}
                </Paper>
            </Box>

            <Dialog
                open={open}
                onClose={saving ? undefined : () => setOpen(false)}
                fullWidth
                maxWidth="lg"
                PaperProps={{
                    sx: {
                        maxHeight: "92vh",
                        border: "1px solid rgba(56,232,255,0.2)",
                        background: "linear-gradient(145deg,#121D2B,#07101E)",
                    },
                }}
            >
                <DialogTitle sx={{ color: "#F8FAFC", fontWeight: 850 }}>
                    {editing ? "Edit Partner Profile" : "Add Partner Profile"}
                    {editing?.partner_code ? (
                        <Typography sx={{ color: "#F97316", fontSize: 11, fontWeight: 800 }}>
                            {editing.partner_code}
                        </Typography>
                    ) : null}
                </DialogTitle>
                <DialogContent dividers>
                    {error ? (
                        <Alert severity="error" sx={{ mb: 2 }}>
                            {error}
                        </Alert>
                    ) : null}

                    <PersonPhotoField
                        label="Partner Photo"
                        file={photoFile}
                        existingUrl={photoPreview}
                        disabled={saving}
                        onSelect={setPhotoFile}
                    />

                    <Stack spacing={2.3}>
                        <Section title="PERSONAL & FAMILY INFORMATION" color="#F97316">
                            {input("name", "Partner Name", { required: true })}
                            {input("father_name", "Father's Name")}
                            {input("mother_name", "Mother's Name")}
                            {input("spouse_name", "Spouse Name")}
                            <TextField
                                select
                                label="Gender"
                                value={form.gender}
                                onChange={event => setValue("gender", event.target.value)}
                                size="small"
                                sx={fieldSx}
                            >
                                <MenuItem value="">Not specified</MenuItem>
                                <MenuItem value="Male">Male</MenuItem>
                                <MenuItem value="Female">Female</MenuItem>
                                <MenuItem value="Other">Other</MenuItem>
                            </TextField>
                            <TextField
                                select
                                label="Marital Status"
                                value={form.marital_status}
                                onChange={event => setValue("marital_status", event.target.value)}
                                size="small"
                                sx={fieldSx}
                            >
                                <MenuItem value="">Not specified</MenuItem>
                                <MenuItem value="Single">Single</MenuItem>
                                <MenuItem value="Married">Married</MenuItem>
                                <MenuItem value="Divorced">Divorced</MenuItem>
                                <MenuItem value="Widowed">Widowed</MenuItem>
                            </TextField>
                            {input("date_of_birth", "Date of Birth", {
                                type: "date",
                                max: localDate(),
                                helperText: "Used by Spectra Nova for birthday wishes",
                            })}
                            {input("nationality", "Nationality")}
                            {input("religion", "Religion")}
                        </Section>

                        <Divider sx={{ borderColor: "rgba(148,163,184,0.12)" }} />

                        <Section title="CONTACT & IDENTITY" color="#38E8FF">
                            {input("phone", "Primary Phone")}
                            {input("alternate_phone", "Alternate Phone")}
                            {input("email", "Email", { type: "email" })}
                            {input("nid_no", "NID Number", {
                                helperText: "10, 13 or 17 digits",
                            })}
                            {input("tin_no", "e-TIN Number")}
                            {input("passport_no", "Passport Number")}
                            {input("present_address", "Present Address", { multiline: true, rows: 2 })}
                            {input("permanent_address", "Permanent Address", { multiline: true, rows: 2 })}
                        </Section>

                        <Divider sx={{ borderColor: "rgba(148,163,184,0.12)" }} />

                        <Section title="OWNERSHIP & PARTNERSHIP DEED" color="#A78BFA">
                            {input("designation", "Business Role / Designation")}
                            {input("ownership_percent", "Ownership Percent", { type: "number", min: 0, max: 100 })}
                            {input("initial_investment", "Initial Investment", { type: "number", min: 0 })}
                            {input("profit_share_percent", "Profit Share Percent", { type: "number", min: 0, max: 100 })}
                            {input("loss_share_percent", "Loss Share Percent", { type: "number", min: 0, max: 100 })}
                            {input("joined_date", "Joined Date", { type: "date" })}
                            {input("deed_no", "Partnership Deed Number")}
                            {input("deed_date", "Deed Date", { type: "date", max: localDate() })}
                        </Section>

                        <Divider sx={{ borderColor: "rgba(148,163,184,0.12)" }} />

                        <Section title="NOMINEE INFORMATION" color="#34D399">
                            {input("nominee_name", "Nominee Name")}
                            {input("nominee_relation", "Relationship")}
                            {input("nominee_phone", "Nominee Phone")}
                            {input("nominee_nid", "Nominee NID", {
                                helperText: "10, 13 or 17 digits",
                            })}
                        </Section>

                        <Divider sx={{ borderColor: "rgba(148,163,184,0.12)" }} />

                        <Section title="BANK ACCOUNT" color="#60A5FA">
                            {input("bank_name", "Bank Name")}
                            {input("bank_account_name", "Account Name")}
                            {input("bank_account_number", "Account Number")}
                            {input("bank_branch", "Branch")}
                            {input("bank_routing_number", "Routing Number")}
                        </Section>

                        <Divider sx={{ borderColor: "rgba(148,163,184,0.12)" }} />

                        <Section title="SECURE DOCUMENTS · MAX 10 MB EACH" color="#FBBF24">
                            <UploadField
                                label="NID Copy"
                                file={files.nid}
                                existingName={editing?.nid_document_name ?? null}
                                onSelect={file => setFiles(previous => ({ ...previous, nid: file }))}
                                onOpen={editing?.nid_document_name
                                    ? () => void openStoredDocument(editing, "nid")
                                    : undefined}
                            />
                            <UploadField
                                label="Partnership Deed"
                                file={files.deed}
                                existingName={editing?.deed_document_name ?? null}
                                onSelect={file => setFiles(previous => ({ ...previous, deed: file }))}
                                onOpen={editing?.deed_document_name
                                    ? () => void openStoredDocument(editing, "deed")
                                    : undefined}
                            />
                            <UploadField
                                label="Other Supporting Document"
                                file={files.other}
                                existingName={editing?.other_document_name ?? null}
                                onSelect={file => setFiles(previous => ({ ...previous, other: file }))}
                                onOpen={editing?.other_document_name
                                    ? () => void openStoredDocument(editing, "other")
                                    : undefined}
                            />
                        </Section>

                        <Divider sx={{ borderColor: "rgba(148,163,184,0.12)" }} />

                        <Section title="NOTES & STATUS" color="#FB7185">
                            {input("notes", "Internal Notes", { multiline: true, rows: 3 })}
                            <FormControlLabel
                                control={
                                    <Checkbox
                                        checked={form.is_active}
                                        onChange={event => setValue("is_active", event.target.checked)}
                                    />
                                }
                                label="Active Partner"
                                sx={{ color: "#CBD5E1" }}
                            />
                        </Section>
                    </Stack>
                </DialogContent>
                <DialogActions sx={{ px: 3, py: 2 }}>
                    <Button
                        onClick={() => setOpen(false)}
                        disabled={saving}
                    >
                        Cancel
                    </Button>
                    <Button
                        variant="contained"
                        onClick={() => void save()}
                        disabled={saving}
                        sx={{ fontWeight: 850 }}
                    >
                        {saving ? "Saving…" : "Save Partner"}
                    </Button>
                </DialogActions>
            </Dialog>

            <Dialog
                open={Boolean(viewing)}
                onClose={() => setViewing(null)}
                fullWidth
                maxWidth="md"
                PaperProps={{
                    sx: {
                        maxHeight: "90vh",
                        border: "1px solid rgba(56,232,255,0.2)",
                        background: "linear-gradient(145deg,#121D2B,#07101E)",
                    },
                }}
            >
                {viewing ? (
                    <>
                        <DialogTitle sx={{ color: "#F8FAFC", fontWeight: 850 }}>
                            {viewing.name}
                            <Typography sx={{ color: "#F97316", fontSize: 11, fontWeight: 800 }}>
                                {viewing.partner_code || "Partner Profile"}
                            </Typography>
                        </DialogTitle>
                        <DialogContent dividers>
                            <Stack spacing={2.2}>
                                <DetailSection
                                    title="PERSONAL & FAMILY"
                                    items={[
                                        ["Father", viewing.father_name],
                                        ["Mother", viewing.mother_name],
                                        ["Spouse", viewing.spouse_name],
                                        ["Gender", viewing.gender],
                                        ["Marital Status", viewing.marital_status],
                                        ["Date of Birth", viewing.date_of_birth],
                                        ["Nationality", viewing.nationality],
                                        ["Religion", viewing.religion],
                                    ]}
                                />
                                <DetailSection
                                    title="CONTACT & IDENTITY"
                                    items={[
                                        ["Primary Phone", viewing.phone],
                                        ["Alternate Phone", viewing.alternate_phone],
                                        ["Email", viewing.email],
                                        ["NID", viewing.nid_no],
                                        ["e-TIN", viewing.tin_no],
                                        ["Passport", viewing.passport_no],
                                        ["Present Address", viewing.present_address],
                                        ["Permanent Address", viewing.permanent_address],
                                    ]}
                                />
                                <DetailSection
                                    title="OWNERSHIP & DEED"
                                    items={[
                                        ["Role", viewing.designation],
                                        ["Ownership", `${Number(viewing.ownership_percent || 0)}%`],
                                        ["Profit Share", `${Number(viewing.profit_share_percent || 0)}%`],
                                        ["Loss Share", `${Number(viewing.loss_share_percent || 0)}%`],
                                        ["Initial Investment", `৳ ${money(viewing.initial_investment)}`],
                                        ["Joined Date", viewing.joined_date],
                                        ["Deed Number", viewing.deed_no],
                                        ["Deed Date", viewing.deed_date],
                                    ]}
                                />
                                <DetailSection
                                    title="NOMINEE"
                                    items={[
                                        ["Nominee Name", viewing.nominee_name],
                                        ["Relationship", viewing.nominee_relation],
                                        ["Phone", viewing.nominee_phone],
                                        ["NID", viewing.nominee_nid],
                                    ]}
                                />
                                <DetailSection
                                    title="BANK ACCOUNT"
                                    items={[
                                        ["Bank", viewing.bank_name],
                                        ["Account Name", viewing.bank_account_name],
                                        ["Account Number", viewing.bank_account_number],
                                        ["Branch", viewing.bank_branch],
                                        ["Routing Number", viewing.bank_routing_number],
                                    ]}
                                />
                                <Box>
                                    <Typography sx={{ color: "#FBBF24", fontWeight: 900, fontSize: 11, letterSpacing: 1, mb: 1 }}>
                                        DOCUMENTS
                                    </Typography>
                                    <Stack direction={{ xs: "column", sm: "row" }} spacing={1}>
                                        {(["nid", "deed", "other"] as PartnerDocumentKind[]).map(kind => {
                                            const name = documentName(viewing, kind);


                                            return (
                                                <Button
                                                    key={kind}
                                                    variant="outlined"
                                                    startIcon={<FolderOpenOutlined />}
                                                    disabled={!name}
                                                    onClick={() => void openStoredDocument(viewing, kind)}
                                                    sx={{ textTransform: "none" }}
                                                >
                                                    {kind === "nid" ? "NID" : kind === "deed" ? "Deed" : "Other"}: {name || "Not uploaded"}
                                                </Button>
                                            );
                                        })}
                                    </Stack>
                                </Box>
                                <DetailSection
                                    title="NOTES & STATUS"
                                    items={[
                                        ["Notes", viewing.notes],
                                        ["Status", Number(viewing.is_active) ? "Active" : "Inactive"],
                                        ["Created", viewing.created_at],
                                        ["Last Updated", viewing.updated_at],
                                    ]}
                                />
                            </Stack>
                        </DialogContent>
                        <DialogActions sx={{ px: 3, py: 2 }}>
                            <Button onClick={() => setViewing(null)}>
                                Close
                            </Button>
                            <Button
                                variant="contained"
                                startIcon={<EditRounded />}
                                onClick={() => {
                                    const partner = viewing;
                                    setViewing(null);
                                    openEdit(partner);
                                }}
                            >
                                Edit Partner
                            </Button>
                        </DialogActions>
                    </>
                ) : null}
            </Dialog>
        </DashboardLayout>
    );
}
