import { Paper } from "@mui/material";
import { ReactNode } from "react";

interface GlassCardProps {
    children: ReactNode;
}

export default function GlassCard({
    children,
}: GlassCardProps) {

    return (

        <Paper
            elevation={0}
            sx={{

                position: "relative",

                width: 520,

                maxWidth: "92vw",

                overflow: "hidden",

                borderRadius: "28px",

                px: 5,

                py: 5,

                backdropFilter: "blur(24px)",

                WebkitBackdropFilter: "blur(24px)",

                background:
                    "linear-gradient(180deg, rgba(36,39,47,.96), rgba(20,22,28,.96))",

                border:
                    "1px solid rgba(255,255,255,.08)",

                boxShadow:
                    "0 30px 90px rgba(0,0,0,.65)",

                "&::before": {

                    content: '""',

                    position: "absolute",

                    width: 260,

                    height: 260,

                    borderRadius: "50%",

                    top: -120,

                    right: -100,

                    background:
                        "rgba(255,152,0,.12)",

                    filter: "blur(35px)",

                },

                "&::after": {

                    content: '""',

                    position: "absolute",

                    width: 180,

                    height: 180,

                    borderRadius: "50%",

                    left: -70,

                    bottom: -70,

                    background:
                        "rgba(255,255,255,.04)",

                    filter: "blur(30px)",

                },

            }}
        >

            {children}

        </Paper>

    );

}