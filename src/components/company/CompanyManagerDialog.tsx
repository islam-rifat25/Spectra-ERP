import {
    useCallback,
    useEffect,
    useState,
} from "react";

import {
    AddBusinessOutlined,
    BusinessOutlined,
    CheckCircleRounded,
    CloseRounded,
    StorageRounded,
    SwapHorizRounded,
} from "@mui/icons-material";

import {
    Alert,
    Box,
    Button,
    CircularProgress,
    Dialog,
    DialogActions,
    DialogContent,
    DialogTitle,
    Divider,
    IconButton,
    Stack,
    TextField,
    Typography,
} from "@mui/material";

/* SPECTRA MULTI COMPANY MANAGER V2 */
/* SPECTRA NEW COMPANY PROFILE UI V2 */

interface CompanySummary {
    id: string;
    name: string;
    slug: string;
    is_active: number;
    created_at: string;
}

interface CompanyManagerDialogProps {
    open: boolean;
    onClose: () => void;
}

const fieldSx = {
    "& .MuiOutlinedInput-root": {
        color: "#f8fafc",
        background: "#0b1420",
        borderRadius: "10px",

        "& fieldset": {
            borderColor: "rgba(148,163,184,.22)",
        },

        "&:hover fieldset": {
            borderColor: "rgba(255,122,18,.48)",
        },

        "&.Mui-focused fieldset": {
            borderColor: "#ff7a12",
        },
    },

    "& .MuiInputLabel-root": {
        color: "#94a3b8",
    },

    "& .MuiInputLabel-root.Mui-focused": {
        color: "#ff9a4d",
    },
};

export default function CompanyManagerDialog({
    open,
    onClose,
}: CompanyManagerDialogProps) {

    const [companies, setCompanies] =
        useState<CompanySummary[]>([]);

    const [companyName, setCompanyName] = useState("");
    const [companyPhone, setCompanyPhone] = useState("");
    const [companyEmail, setCompanyEmail] = useState("");
    const [companyAddress, setCompanyAddress] = useState("");
    const [companyWebsite, setCompanyWebsite] = useState("");
    const [companyTradeLicense, setCompanyTradeLicense] = useState("");
    const [companyTin, setCompanyTin] = useState("");
    const [companyVatNo, setCompanyVatNo] = useState("");

    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);

    const [switchingId, setSwitchingId] =
        useState<string | null>(null);

    const [pendingSwitch, setPendingSwitch] =
        useState<CompanySummary | null>(null);

    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");

    const loadCompanies = useCallback(async () => {

        setLoading(true);
        setError("");

        try {

            const result =
                await (window as any).api.companies.list();

            setCompanies(
                Array.isArray(result)
                    ? result
                    : []
            );
        }
        catch (loadError: any) {

            setError(
                String(
                    loadError?.message
                    || "Unable to load companies."
                )
            );
        }
        finally {
            setLoading(false);
        }

    }, []);

    useEffect(() => {

        if (open) {
            setNotice("");
            setError("");
            void loadCompanies();
        }

    }, [
        open,
        loadCompanies,
    ]);

    const resetCompanyForm = () => {

        setCompanyName("");
        setCompanyPhone("");
        setCompanyEmail("");
        setCompanyAddress("");
        setCompanyWebsite("");
        setCompanyTradeLicense("");
        setCompanyTin("");
        setCompanyVatNo("");
    };

    const createCompany = async () => {

        const name =
            companyName.trim();

        const email =
            companyEmail.trim();

        if (name.length < 2) {

            setError(
                "Enter a company name with at least two characters."
            );

            return;
        }

        if (
            email
            && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
        ) {

            setError(
                "Enter a valid company email address."
            );

            return;
        }

        setSaving(true);
        setError("");
        setNotice("");

        try {

            await (window as any).api.companies.create({
                name,
                phone: companyPhone.trim(),
                email,
                address: companyAddress.trim(),
                website: companyWebsite.trim(),
                tradeLicense: companyTradeLicense.trim(),
                tin: companyTin.trim(),
                vatNo: companyVatNo.trim(),
            });

            resetCompanyForm();

            setNotice(
                "Company created successfully with its own separate database and company profile."
            );

            await loadCompanies();
        }
        catch (saveError: any) {

            setError(
                String(
                    saveError?.message
                    || "Unable to create company."
                )
            );
        }
        finally {
            setSaving(false);
        }
    };

    const performSwitch = async () => {

        const company = pendingSwitch;

        if (
            !company
            || company.is_active === 1
        ) {
            setPendingSwitch(null);
            return;
        }

        setPendingSwitch(null);
        setSwitchingId(company.id);
        setError("");
        setNotice("");

        try {

            await (window as any)
                .api
                .companies
                .switchCompany({
                    companyId: company.id,
                });

            setNotice(
                "Switching company. Spectra ERP is restarting..."
            );
        }
        catch (switchError: any) {

            setSwitchingId(null);

            setError(
                String(
                    switchError?.message
                    || "Unable to switch company."
                )
            );
        }
    };

    return (
        <>
            <Dialog
                open={open}
                onClose={
                    switchingId
                        ? undefined
                        : onClose
                }
                fullWidth
                maxWidth="md"
                PaperProps={{
                    sx: {
                        border:
                            "1px solid rgba(255, 122, 18, 0.34)",
                        borderRadius: "18px",
                        color: "#f8fafc",
                        background:
                            "linear-gradient(145deg, #111923 0%, #09111c 100%)",
                        boxShadow:
                            "0 28px 90px rgba(0,0,0,.58)",
                    },
                }}
            >
                <DialogTitle
                    sx={{
                        px: 3,
                        pt: 2.5,
                        pb: 1.8,
                    }}
                >
                    <Box
                        sx={{
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                            gap: 2,
                        }}
                    >
                        <Box>
                            <Typography
                                sx={{
                                    fontFamily:
                                        "Raleway, Segoe UI, sans-serif",
                                    fontSize: 21,
                                    fontWeight: 700,
                                }}
                            >
                                Company Manager
                            </Typography>

                            <Typography
                                sx={{
                                    mt: .4,
                                    color: "#94a3b8",
                                    fontSize: 12.5,
                                }}
                            >
                                Every company uses a physically separate SQLite database.
                            </Typography>
                        </Box>

                        <IconButton
                            onClick={onClose}
                            disabled={Boolean(switchingId)}
                            aria-label="Close company manager"
                            sx={{
                                color: "#cbd5e1",
                            }}
                        >
                            <CloseRounded />
                        </IconButton>
                    </Box>
                </DialogTitle>

                <Divider
                    sx={{
                        borderColor:
                            "rgba(148,163,184,.18)",
                    }}
                />

                <DialogContent sx={{ p: 3 }}>
                    <Stack spacing={2.2}>

                        {error && (
                            <Alert severity="error">
                                {error}
                            </Alert>
                        )}

                        {notice && (
                            <Alert severity="success">
                                {notice}
                            </Alert>
                        )}

                        <Box
                            sx={{
                                p: 2.2,
                                border:
                                    "1px solid rgba(148,163,184,.18)",
                                borderRadius: "14px",
                                background:
                                    "rgba(255,255,255,.025)",
                            }}
                        >
                            <Typography
                                sx={{
                                    display: "flex",
                                    alignItems: "center",
                                    gap: 1,
                                    fontWeight: 700,
                                }}
                            >
                                <AddBusinessOutlined
                                    sx={{
                                        color: "#ff7a12",
                                    }}
                                />

                                Add New Company
                            </Typography>

                            <Typography
                                sx={{
                                    mt: .45,
                                    mb: 2,
                                    ml: 4,
                                    color: "#8293a7",
                                    fontSize: 11.5,
                                }}
                            >
                                Enter the main identity, contact and regulatory information for the new company.
                            </Typography>

                            <Stack spacing={1.35}>

                                <TextField
                                    fullWidth
                                    required
                                    size="small"
                                    label="Company Name"
                                    placeholder="Official company name"
                                    value={companyName}
                                    onChange={(event) =>
                                        setCompanyName(
                                            event.target.value
                                        )
                                    }
                                    inputProps={{
                                        maxLength: 160,
                                    }}
                                    sx={fieldSx}
                                />

                                <Stack
                                    direction={{
                                        xs: "column",
                                        sm: "row",
                                    }}
                                    spacing={1.35}
                                >
                                    <TextField
                                        fullWidth
                                        size="small"
                                        label="Phone / Mobile"
                                        placeholder="+880..."
                                        value={companyPhone}
                                        onChange={(event) =>
                                            setCompanyPhone(
                                                event.target.value
                                            )
                                        }
                                        inputProps={{
                                            maxLength: 80,
                                        }}
                                        sx={fieldSx}
                                    />

                                    <TextField
                                        fullWidth
                                        size="small"
                                        type="email"
                                        label="Company Email"
                                        placeholder="info@company.com"
                                        value={companyEmail}
                                        onChange={(event) =>
                                            setCompanyEmail(
                                                event.target.value
                                            )
                                        }
                                        inputProps={{
                                            maxLength: 160,
                                        }}
                                        sx={fieldSx}
                                    />
                                </Stack>

                                <TextField
                                    fullWidth
                                    multiline
                                    minRows={2}
                                    maxRows={3}
                                    size="small"
                                    label="Company Address"
                                    placeholder="Office / registered address"
                                    value={companyAddress}
                                    onChange={(event) =>
                                        setCompanyAddress(
                                            event.target.value
                                        )
                                    }
                                    inputProps={{
                                        maxLength: 500,
                                    }}
                                    sx={fieldSx}
                                />

                                <TextField
                                    fullWidth
                                    size="small"
                                    label="Website"
                                    placeholder="https://www.company.com"
                                    value={companyWebsite}
                                    onChange={(event) =>
                                        setCompanyWebsite(
                                            event.target.value
                                        )
                                    }
                                    inputProps={{
                                        maxLength: 220,
                                    }}
                                    sx={fieldSx}
                                />

                                <Box
                                    sx={{
                                        pt: .6,
                                    }}
                                >
                                    <Typography
                                        sx={{
                                            color: "#ff9a4d",
                                            fontSize: 11.5,
                                            fontWeight: 700,
                                            textTransform:
                                                "uppercase",
                                            letterSpacing: ".55px",
                                        }}
                                    >
                                        Regulatory Information
                                    </Typography>
                                </Box>

                                <Stack
                                    direction={{
                                        xs: "column",
                                        sm: "row",
                                    }}
                                    spacing={1.35}
                                >
                                    <TextField
                                        fullWidth
                                        size="small"
                                        label="Trade License No."
                                        value={companyTradeLicense}
                                        onChange={(event) =>
                                            setCompanyTradeLicense(
                                                event.target.value
                                            )
                                        }
                                        inputProps={{
                                            maxLength: 160,
                                        }}
                                        sx={fieldSx}
                                    />

                                    <TextField
                                        fullWidth
                                        size="small"
                                        label="TIN"
                                        value={companyTin}
                                        onChange={(event) =>
                                            setCompanyTin(
                                                event.target.value
                                            )
                                        }
                                        inputProps={{
                                            maxLength: 120,
                                        }}
                                        sx={fieldSx}
                                    />

                                    <TextField
                                        fullWidth
                                        size="small"
                                        label="BIN / VAT No."
                                        value={companyVatNo}
                                        onChange={(event) =>
                                            setCompanyVatNo(
                                                event.target.value
                                            )
                                        }
                                        inputProps={{
                                            maxLength: 120,
                                        }}
                                        sx={fieldSx}
                                    />
                                </Stack>

                                <Box
                                    sx={{
                                        display: "flex",
                                        justifyContent:
                                            "flex-end",
                                        pt: .5,
                                    }}
                                >
                                    <Button
                                        variant="contained"
                                        onClick={() =>
                                            void createCompany()
                                        }
                                        disabled={
                                            saving
                                            || Boolean(
                                                switchingId
                                            )
                                        }
                                        startIcon={
                                            saving
                                                ? (
                                                    <CircularProgress
                                                        size={15}
                                                        color="inherit"
                                                    />
                                                )
                                                : (
                                                    <AddBusinessOutlined />
                                                )
                                        }
                                        sx={{
                                            minWidth: 165,
                                            minHeight: 43,
                                            borderRadius:
                                                "11px",
                                            color: "#111827",
                                            fontWeight: 800,
                                            textTransform:
                                                "none",
                                            background:
                                                "#ff7a12",

                                            "&:hover": {
                                                background:
                                                    "#ff8d34",
                                            },
                                        }}
                                    >
                                        {saving
                                            ? "Creating..."
                                            : "Add Company"}
                                    </Button>
                                </Box>
                            </Stack>
                        </Box>

                        <Box>
                            <Typography
                                sx={{
                                    mb: 1.1,
                                    fontWeight: 700,
                                }}
                            >
                                Companies ({companies.length})
                            </Typography>

                            {loading ? (
                                <Box
                                    sx={{
                                        py: 4,
                                        textAlign: "center",
                                    }}
                                >
                                    <CircularProgress
                                        size={28}
                                        sx={{
                                            color: "#ff7a12",
                                        }}
                                    />
                                </Box>
                            ) : (
                                <Stack spacing={1}>
                                    {companies.map(
                                        (company) => (
                                            <Box
                                                key={company.id}
                                                sx={{
                                                    p: 1.5,
                                                    display:
                                                        "flex",
                                                    alignItems:
                                                        "center",
                                                    gap: 1.4,
                                                    border:
                                                        company.is_active
                                                            ? "1px solid rgba(34,197,94,.48)"
                                                            : "1px solid rgba(148,163,184,.16)",
                                                    borderRadius:
                                                        "13px",
                                                    background:
                                                        company.is_active
                                                            ? "rgba(34,197,94,.055)"
                                                            : "rgba(255,255,255,.018)",
                                                }}
                                            >
                                                <Box
                                                    sx={{
                                                        width: 39,
                                                        height: 39,
                                                        display:
                                                            "grid",
                                                        placeItems:
                                                            "center",
                                                        flex:
                                                            "0 0 auto",
                                                        borderRadius:
                                                            "11px",
                                                        color:
                                                            company.is_active
                                                                ? "#34d399"
                                                                : "#ff7a12",
                                                        background:
                                                            company.is_active
                                                                ? "rgba(34,197,94,.1)"
                                                                : "rgba(255,122,18,.1)",
                                                    }}
                                                >
                                                    <BusinessOutlined />
                                                </Box>

                                                <Box
                                                    sx={{
                                                        minWidth: 0,
                                                        flex: 1,
                                                    }}
                                                >
                                                    <Typography
                                                        sx={{
                                                            overflow:
                                                                "hidden",
                                                            fontFamily:
                                                                "Raleway, Segoe UI, sans-serif",
                                                            fontSize:
                                                                15,
                                                            fontWeight:
                                                                700,
                                                            textOverflow:
                                                                "ellipsis",
                                                            whiteSpace:
                                                                "nowrap",
                                                        }}
                                                    >
                                                        {company.name}
                                                    </Typography>

                                                    <Typography
                                                        sx={{
                                                            mt: .25,
                                                            display:
                                                                "flex",
                                                            alignItems:
                                                                "center",
                                                            gap: .65,
                                                            color:
                                                                "#8fa0b5",
                                                            fontSize:
                                                                11.5,
                                                        }}
                                                    >
                                                        <StorageRounded
                                                            sx={{
                                                                fontSize:
                                                                    14,
                                                            }}
                                                        />

                                                        Dedicated database
                                                    </Typography>
                                                </Box>

                                                {company.is_active ? (
                                                    <Box
                                                        sx={{
                                                            display:
                                                                "flex",
                                                            alignItems:
                                                                "center",
                                                            gap: .6,
                                                            color:
                                                                "#34d399",
                                                            fontSize:
                                                                12,
                                                            fontWeight:
                                                                700,
                                                        }}
                                                    >
                                                        <CheckCircleRounded
                                                            sx={{
                                                                fontSize:
                                                                    17,
                                                            }}
                                                        />

                                                        Active
                                                    </Box>
                                                ) : (
                                                    <Button
                                                        size="small"
                                                        variant="outlined"
                                                        onClick={() =>
                                                            setPendingSwitch(
                                                                company
                                                            )
                                                        }
                                                        disabled={
                                                            Boolean(
                                                                switchingId
                                                            )
                                                        }
                                                        startIcon={
                                                            switchingId
                                                            === company.id
                                                                ? (
                                                                    <CircularProgress
                                                                        size={
                                                                            14
                                                                        }
                                                                        color="inherit"
                                                                    />
                                                                )
                                                                : (
                                                                    <SwapHorizRounded />
                                                                )
                                                        }
                                                        sx={{
                                                            borderColor:
                                                                "rgba(255,122,18,.55)",
                                                            borderRadius:
                                                                "10px",
                                                            color:
                                                                "#ff9a4d",
                                                            fontWeight:
                                                                700,
                                                            textTransform:
                                                                "none",

                                                            "&:hover": {
                                                                borderColor:
                                                                    "#ff7a12",
                                                                background:
                                                                    "rgba(255,122,18,.08)",
                                                            },
                                                        }}
                                                    >
                                                        Switch
                                                    </Button>
                                                )}
                                            </Box>
                                        )
                                    )}
                                </Stack>
                            )}
                        </Box>
                    </Stack>
                </DialogContent>
            </Dialog>

            <Dialog
                open={Boolean(pendingSwitch)}
                onClose={() =>
                    setPendingSwitch(null)
                }
                fullWidth
                maxWidth="xs"
                PaperProps={{
                    sx: {
                        border:
                            "1px solid rgba(255,122,18,.42)",
                        borderRadius: "17px",
                        color: "#f8fafc",
                        background:
                            "linear-gradient(145deg, #111923 0%, #09111c 100%)",
                        boxShadow:
                            "0 28px 90px rgba(0,0,0,.68)",
                    },
                }}
            >
                <DialogTitle
                    sx={{
                        pb: 1,
                        fontFamily:
                            "Raleway, Segoe UI, sans-serif",
                        fontWeight: 800,
                    }}
                >
                    Switch Company
                </DialogTitle>

                <DialogContent>
                    <Typography
                        sx={{
                            color: "#a8b5c5",
                            fontSize: 13.5,
                            lineHeight: 1.65,
                        }}
                    >
                        Switch to{" "}
                        <Box
                            component="span"
                            sx={{
                                color: "#ffffff",
                                fontWeight: 700,
                            }}
                        >
                            {pendingSwitch?.name}
                        </Box>
                        ? Spectra ERP will restart and return to the login page.
                    </Typography>
                </DialogContent>

                <DialogActions
                    sx={{
                        px: 3,
                        pb: 2.4,
                        gap: 1,
                    }}
                >
                    <Button
                        onClick={() =>
                            setPendingSwitch(null)
                        }
                        sx={{
                            color: "#cbd5e1",
                            textTransform: "none",
                        }}
                    >
                        Cancel
                    </Button>

                    <Button
                        variant="contained"
                        onClick={() =>
                            void performSwitch()
                        }
                        startIcon={
                            <SwapHorizRounded />
                        }
                        sx={{
                            color: "#111827",
                            fontWeight: 800,
                            textTransform: "none",
                            background: "#ff7a12",

                            "&:hover": {
                                background: "#ff8d34",
                            },
                        }}
                    >
                        Switch Company
                    </Button>
                </DialogActions>
            </Dialog>
        </>
    );
}