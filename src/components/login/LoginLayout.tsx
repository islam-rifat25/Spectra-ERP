/* SPECTRA LOGIN VIDEO PLAYLIST V3 */
import LoginVideoPlaylist from "./LoginVideoPlaylist";
import { Box } from "@mui/material";
import type { ReactNode } from "react";

type Props = {
    children: ReactNode;
};

export default function LoginLayout({ children }: Props) {
    return (
        <Box className="spectra-login-page">
            {/* SPECTRA LOGIN VIDEO PLAYLIST V3 */}

            <LoginVideoPlaylist />

            <Box className="spectra-login-grid-overlay" />

            <Box className="spectra-login-glow spectra-login-glow-left" />

            <Box className="spectra-login-glow spectra-login-glow-right" />

            <Box className="spectra-login-frame">
                {children}
            </Box>
        </Box>
    );
}