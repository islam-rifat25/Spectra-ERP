import {
    Avatar,
    Box,
    Button,
    Typography,
} from "@mui/material";
import CloudUploadOutlined
    from "@mui/icons-material/CloudUploadOutlined";
import {
    useEffect,
    useState,
} from "react";

import "../../styles/spectra-profile-photo.css";


export default function PersonPhotoField({
    label,
    file,
    existingUrl,
    disabled = false,
    onSelect,
}: {
    label: string;
    file: File | null;
    existingUrl?: string | null;
    disabled?: boolean;
    onSelect: (file: File | null) => void;
}) {
    const [preview, setPreview] =
        useState(existingUrl ?? "");

    useEffect(() => {
        setPreview(existingUrl ?? "");
    }, [existingUrl]);

    useEffect(() => {
        if (!file) {
            return;
        }

        const url = URL.createObjectURL(file);
        setPreview(url);

        return () => URL.revokeObjectURL(url);
    }, [file]);

    return (
        <Box className="spectra-person-photo-field">
            <Avatar
                src={preview || undefined}
                className="spectra-person-photo-avatar"
            >
                {label.charAt(0).toUpperCase()}
            </Avatar>
            <Box>
                <Typography className="spectra-person-photo-title">
                    {label}
                </Typography>
                <Typography className="spectra-person-photo-help">
                    PNG, JPG or WEBP · maximum 2 MB
                </Typography>
                {!disabled && (
                    <Button
                        component="label"
                        size="small"
                        startIcon={<CloudUploadOutlined />}
                        className="spectra-person-photo-button"
                    >
                        {preview ? "Replace Photo" : "Upload Photo"}
                        <input
                            hidden
                            type="file"
                            accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp"
                            onChange={event => {
                                const next =
                                    event.target.files?.[0] ?? null;

                                if (next && next.size > 2 * 1024 * 1024) {
                                    onSelect(null);
                                    event.target.value = "";
                                    return;
                                }

                                onSelect(next);
                                event.target.value = "";
                            }}
                        />
                    </Button>
                )}
            </Box>
        </Box>
    );
}
