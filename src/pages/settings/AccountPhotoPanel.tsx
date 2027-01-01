import {
    Alert,
    Box,
    Button,
    CircularProgress,
} from "@mui/material";
import SaveRounded
    from "@mui/icons-material/SaveRounded";
import { useState } from "react";

import { useAuth } from "../../auth/AuthContext";
import PersonPhotoField
    from "../../components/common/PersonPhotoField";


export default function AccountPhotoPanel() {
    const { user, refreshUser } = useAuth();
    const [file, setFile] = useState<File | null>(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");

    const upload = async () => {
        if (!file) {
            return;
        }

        setBusy(true);
        setError("");
        setNotice("");

        try {
            const data = new Uint8Array(
                await file.arrayBuffer()
            );

            await (window as any).api.settings
                .uploadProfilePhoto(file.name, data);
            await refreshUser();
            setFile(null);
            setNotice(
                "Profile photo updated. It now appears on the dashboard and account menu."
            );
        }
        catch (cause) {
            setError(
                cause instanceof Error
                    ? cause.message
                    : "Profile photo could not be uploaded."
            );
        }
        finally {
            setBusy(false);
        }
    };

    return (
        <Box className="spectra-settings-photo-panel">
            {error && <Alert severity="error">{error}</Alert>}
            {notice && <Alert severity="success">{notice}</Alert>}
            <PersonPhotoField
                label="My Profile Photo"
                file={file}
                existingUrl={user?.profile_photo}
                disabled={busy}
                onSelect={setFile}
            />
            <Button
                className="spectra-settings-save"
                startIcon={
                    busy
                        ? <CircularProgress size={17} color="inherit" />
                        : <SaveRounded />
                }
                disabled={!file || busy}
                onClick={() => void upload()}
            >
                Save Profile Photo
            </Button>
        </Box>
    );
}

