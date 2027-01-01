import {
    Alert,
    Box,
    Button,
    Dialog,
    DialogActions,
    DialogContent,
    DialogTitle,
    TextField,
    Typography,
} from "@mui/material";
import ChatRounded from "@mui/icons-material/ChatRounded";
import OpenInNewRounded from "@mui/icons-material/OpenInNewRounded";
import { useState } from "react";


export default function WhatsAppClickToSend() {
    const [open, setOpen] = useState(false);
    const [phone, setPhone] = useState("");
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);

    const launch = async () => {
        setBusy(true);
        setError("");

        try {
            await (window as any).api.settings.openWhatsApp({
                phone,
                message,
            });
            setOpen(false);
        }
        catch (cause) {
            setError(
                cause instanceof Error
                    ? cause.message
                    : "WhatsApp could not be opened."
            );
        }
        finally {
            setBusy(false);
        }
    };

    return (
        <>
            <Button
                className="spectra-target-action-button"
                startIcon={<ChatRounded />}
                onClick={() => setOpen(true)}
            >
                WhatsApp
            </Button>
            <Dialog
                open={open}
                onClose={() => !busy && setOpen(false)}
                fullWidth
                maxWidth="sm"
            >
                <DialogTitle>Free WhatsApp Click-to-Send</DialogTitle>
                <DialogContent dividers>
                    <Box sx={{ display: "grid", gap: 1.5 }}>
                        <Alert severity="info">
                            ERP prepares the message and opens WhatsApp. Your logged-in WhatsApp Business account is the sender; you press Send yourself. No paid API is used.
                        </Alert>
                        {error && <Alert severity="error">{error}</Alert>}
                        <TextField
                            label="Recipient WhatsApp Number"
                            placeholder="017... or 88017..."
                            value={phone}
                            onChange={event => setPhone(event.target.value)}
                        />
                        <TextField
                            label="Message"
                            multiline
                            minRows={6}
                            value={message}
                            onChange={event => setMessage(event.target.value)}
                            inputProps={{ maxLength: 4000 }}
                        />
                        <Typography variant="caption" color="text.secondary">
                            This is click-to-send, not unattended bulk messaging.
                        </Typography>
                    </Box>
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setOpen(false)}>
                        Cancel
                    </Button>
                    <Button
                        variant="contained"
                        startIcon={<OpenInNewRounded />}
                        disabled={busy || !phone.trim() || !message.trim()}
                        onClick={() => void launch()}
                    >
                        Open WhatsApp
                    </Button>
                </DialogActions>
            </Dialog>
        </>
    );
}

