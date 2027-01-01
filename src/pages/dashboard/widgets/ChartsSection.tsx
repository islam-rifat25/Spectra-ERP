import {
    Box,
    Paper,
    Typography,
} from "@mui/material";

import {
    BarChart,
} from "@mui/icons-material";

export default function ChartsSection() {

    return (

        <Paper
            elevation={0}
            sx={{

                p: 3,

                minHeight: 340,

                borderRadius: "30px",

                overflow: "hidden",

                background: "rgba(18,22,30,.72)",

                backdropFilter: "blur(30px)",

                WebkitBackdropFilter: "blur(30px)",

                border: "1px solid rgba(255,255,255,.06)",

                boxShadow: `
                    0 18px 45px rgba(0,0,0,.45),
                    inset 0 1px 0 rgba(255,255,255,.04)
                `,

            }}
        >

            <Box
                sx={{

                    display: "flex",

                    alignItems: "center",

                    justifyContent: "space-between",

                    mb: 3,

                }}
            >

                <Typography
                    sx={{

                        color: "#FFFFFF",

                        fontSize: 22,

                        fontWeight: 800,

                        letterSpacing: ".2px",

                    }}
                >
                    Business Analytics
                </Typography>

                <Box
                    sx={{

                        width: 52,

                        height: 52,

                        borderRadius: "18px",

                        display: "flex",

                        alignItems: "center",

                        justifyContent: "center",

                        color: "#FF6A00",

                        background: "rgba(255,106,0,.10)",

                        border: "1px solid rgba(255,106,0,.25)",

                    }}
                >
                    <BarChart />
                </Box>

            </Box>

            <Box
                sx={{

                    height: 230,

                    borderRadius: "22px",

                    display: "flex",

                    alignItems: "center",

                    justifyContent: "center",

                    background: "rgba(255,255,255,.02)",

                    border: "1px dashed rgba(255,255,255,.08)",

                }}
            >

                <Typography
                    sx={{

                        color: "#7E8794",

                        fontSize: 15,

                    }}
                >
                    Sales & Revenue Charts will appear here
                </Typography>

            </Box>

        </Paper>

    );

}