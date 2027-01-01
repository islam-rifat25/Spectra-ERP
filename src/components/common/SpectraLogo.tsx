import React from "react";

import { Box } from "@mui/material";


import logoDarkBG from "../../assets/logo/Logo-Design-Woodworks-02-Dark-BG.png";
import logoLightBG from "../../assets/logo/Logo-Design-Woodworks-01-Light-BG.png";


interface SpectraLogoProps {

    theme?:
        | "dark"
        | "light";

    width?:
        | number
        | string;

    alt?: string;

    className?: string;

    sx?: any;

}


export default function SpectraLogo({

    theme = "dark",

    width = 180,

    alt = "Spectra Design & Woodworks",

    className,

    sx = {},

}: SpectraLogoProps) {


    const logo =
        theme === "dark"
            ? logoDarkBG
            : logoLightBG;


    return (

        <Box

            component="img"

            src={
                logo
            }

            alt={
                alt
            }

            className={
                className
            }

            draggable={
                false
            }

            sx={{

                display:
                    "block",

                width,

                maxWidth:
                    "100%",

                height:
                    "auto",

                objectFit:
                    "contain",

                opacity:
                    1,

                userSelect:
                    "none",

                pointerEvents:
                    "none",

                ...sx,

            }}

        />

    );

}
