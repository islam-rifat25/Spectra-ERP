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
import CloudUploadRounded
    from "@mui/icons-material/CloudUploadRounded";
import FolderOpenRounded
    from "@mui/icons-material/FolderOpenRounded";
import { useEffect, useState } from "react";


interface BusinessDocumentRow {
    requirement_key: string;
    title: string;
    applicability: string;
    requirement: "Required" | "Conditional";
    uploaded: number;
    file_name?: string | null;
    document_number?: string | null;
    issue_date?: string | null;
    expiry_date?: string | null;
}


export default function BusinessDocumentsPanel({
    canManage,
}: {
    canManage: boolean;
}) {
    const api = (window as any).api.settings;
    const [rows, setRows] = useState<BusinessDocumentRow[]>([]);
    const [selected, setSelected] =
        useState<BusinessDocumentRow | null>(null);
    const [file, setFile] = useState<File | null>(null);
    const [number, setNumber] = useState("");
    const [issueDate, setIssueDate] = useState("");
    const [expiryDate, setExpiryDate] = useState("");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");

    const load = async () => {
        try {
            const result = await api.listBusinessDocuments();
            setRows(Array.isArray(result) ? result : []);
        }
        catch (cause) {
            setError(
                cause instanceof Error
                    ? cause.message
                    : "Business documents could not be loaded."
            );
        }
    };

    useEffect(() => {
        void load();
    }, []);

    const choose = (row: BusinessDocumentRow) => {
        setSelected(row);
        setFile(null);
        setNumber(row.document_number ?? "");
        setIssueDate(row.issue_date ?? "");
        setExpiryDate(row.expiry_date ?? "");
        setError("");
    };

    const upload = async () => {
        if (!selected || !file) {
            return;
        }

        setBusy(true);
        setError("");

        try {
            const data = new Uint8Array(
                await file.arrayBuffer()
            );

            await api.uploadBusinessDocument({
                key: selected.requirement_key,
                fileName: file.name,
                data,
                document_number: number,
                issue_date: issueDate,
                expiry_date: expiryDate,
            });

            setSelected(null);
            await load();
        }
        catch (cause) {
            setError(
                cause instanceof Error
                    ? cause.message
                    : "Business document could not be uploaded."
            );
        }
        finally {
            setBusy(false);
        }
    };

    return (
        <Box className="spectra-business-documents">
            <Alert severity="info">
                Required items are the common baseline. Conditional licences depend on legal form, turnover and business activity; confirm the final list with the relevant authority.
            </Alert>
            {error && (
                <Alert severity="error" onClose={() => setError("")}>
                    {error}
                </Alert>
            )}
            <TableContainer component={Paper}>
                <Table size="small">
                    <TableHead>
                        <TableRow>
                            <TableCell>Business Document</TableCell>
                            <TableCell>Applicability</TableCell>
                            <TableCell>Requirement</TableCell>
                            <TableCell>Status</TableCell>
                            <TableCell>Number / Expiry</TableCell>
                            <TableCell align="right">Action</TableCell>
                        </TableRow>
                    </TableHead>
                    <TableBody>
                        {rows.map(row => (
                            <TableRow key={row.requirement_key}>
                                <TableCell>
                                    <strong>{row.title}</strong>
                                </TableCell>
                                <TableCell>{row.applicability}</TableCell>
                                <TableCell>
                                    <Chip
                                        size="small"
                                        label={row.requirement}
                                        color={
                                            row.requirement === "Required"
                                                ? "warning"
                                                : "info"
                                        }
                                        variant="outlined"
                                    />
                                </TableCell>
                                <TableCell>
                                    <Chip
                                        size="small"
                                        label={row.uploaded ? "Uploaded" : "Missing"}
                                        color={row.uploaded ? "success" : "default"}
                                        variant="outlined"
                                    />
                                </TableCell>
                                <TableCell>
                                    <Typography>{row.document_number || "—"}</Typography>
                                    <small>{row.expiry_date ? `Expires ${row.expiry_date}` : "No expiry recorded"}</small>
                                </TableCell>
                                <TableCell align="right">
                                    {row.uploaded && (
                                        <Button
                                            size="small"
                                            startIcon={<FolderOpenRounded />}
                                            onClick={() => void api.openBusinessDocument(row.requirement_key)}
                                        >
                                            Open
                                        </Button>
                                    )}
                                    {canManage && (
                                        <Button
                                            size="small"
                                            startIcon={<CloudUploadRounded />}
                                            onClick={() => choose(row)}
                                        >
                                            {row.uploaded ? "Replace" : "Upload"}
                                        </Button>
                                    )}
                                </TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </TableContainer>

            <Dialog
                open={Boolean(selected)}
                onClose={() => !busy && setSelected(null)}
                fullWidth
                maxWidth="sm"
            >
                <DialogTitle>
                    Upload {selected?.title}
                </DialogTitle>
                <DialogContent dividers>
                    <Box className="spectra-business-document-form">
                        <Button
                            component="label"
                            variant="outlined"
                            startIcon={<CloudUploadRounded />}
                        >
                            {file?.name || "Choose Document"}
                            <input
                                hidden
                                type="file"
                                accept=".pdf,.png,.jpg,.jpeg,.webp,.doc,.docx,.xls,.xlsx"
                                onChange={event => {
                                    setFile(event.target.files?.[0] ?? null);
                                    event.target.value = "";
                                }}
                            />
                        </Button>
                        <TextField
                            label="Document Number"
                            value={number}
                            onChange={event => setNumber(event.target.value)}
                        />
                        <TextField
                            label="Issue Date"
                            type="date"
                            value={issueDate}
                            onChange={event => setIssueDate(event.target.value)}
                            InputLabelProps={{ shrink: true }}
                        />
                        <TextField
                            label="Expiry Date"
                            type="date"
                            value={expiryDate}
                            onChange={event => setExpiryDate(event.target.value)}
                            InputLabelProps={{ shrink: true }}
                        />
                    </Box>
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setSelected(null)}>
                        Cancel
                    </Button>
                    <Button
                        variant="contained"
                        disabled={!file || busy}
                        onClick={() => void upload()}
                    >
                        Upload Document
                    </Button>
                </DialogActions>
            </Dialog>
        </Box>
    );
}

