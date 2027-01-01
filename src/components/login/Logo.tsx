import {
    Box,
} from "@mui/material";

import SpectraLogo from "../common/SpectraLogo";


/* SPECTRA PREMIUM LOGIN LOGO */

export default function Logo() {

    return (

        <Box
            className="spectra-login-logo"
            sx={{
                display:
                    "flex",

                alignItems:
                    "center",

                justifyContent:
                    "center",

                width:
                    "100%",

                marginBottom:
                    "16px",

                position:
                    "relative",

                isolation:
                    "isolate",

                "&::before":
                {
                    content:
                        '""',

                    position:
                        "absolute",

                    width:
                        "72%",

                    height:
                        "58%",

                    borderRadius:
                        "999px",

                    background:
                        "radial-gradient(circle, rgba(255,106,0,0.18) 0%, rgba(255,106,0,0.055) 48%, transparent 74%)",

                    filter:
                        "blur(22px)",

                    opacity:
                        0.80,

                    zIndex:
                        0,

                    pointerEvents:
                        "none",
                },

                "&:hover img":
                {
                    transform:
                        "translateY(-1px) scale(1.012)",

                    filter:
                        "drop-shadow(0 9px 22px rgba(0,0,0,0.42)) drop-shadow(0 0 12px rgba(255,106,0,0.20))",
                },
            }}
        >

            <SpectraLogo
                theme="dark"
                width="270px"
                sx={{
                    position:
                        "relative",

                    zIndex:
                        1,

                    transition:
                        "transform 180ms ease, filter 180ms ease",
                }}
            />

        </Box>
    );
}
