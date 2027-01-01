import {
    Box,
    Chip,
    Paper,
    Typography,
} from "@mui/material";

import DashboardLayout
    from "../../components/layout/DashboardLayout";

import DashboardHeader
    from "../dashboard/DashboardHeader";

import DashboardSidebar
    from "../dashboard/DashboardSidebar";


interface ActiveModulePageProps {

    title:
        string;

    eyebrow?:
        string;

    description?:
        string;
}


export default function ActiveModulePage(
    {
        title,
        eyebrow = "SPECTRA ERP MODULE",
        description,
    }:
        ActiveModulePageProps
) {

    return (

        <DashboardLayout
            sidebar={
                <DashboardSidebar />
            }

            header={
                <DashboardHeader />
            }
        >

            <Box
                sx={{
                    pt:
                        1,

                    pb:
                        6,

                    fontFamily:
                        "var(--spectra-font)",
                }}
            >

                <Typography
                    sx={{
                        color:
                            "#FF6A00",

                        fontSize:
                            10,

                        fontWeight:
                            700,

                        lineHeight:
                            1.2,

                        letterSpacing:
                            0.7,

                        textTransform:
                            "uppercase",
                    }}
                >
                    {eyebrow}
                </Typography>


                <Typography
                    sx={{
                        mt:
                            0.8,

                        color:
                            "#F5F7FA",

                        fontSize:
                            28,

                        fontWeight:
                            700,

                        lineHeight:
                            1.15,

                        letterSpacing:
                            -0.4,
                    }}
                >
                    {title}
                </Typography>


                <Typography
                    sx={{
                        mt:
                            0.7,

                        color:
                            "#8C97A5",

                        fontSize:
                            12.5,

                        fontWeight:
                            400,
                    }}
                >
                    {
                        description
                        ||
                        `${title} module is active and ready for development.`
                    }
                </Typography>


                <Paper
                    elevation={
                        0
                    }

                    sx={{
                        mt:
                            3,

                        minHeight:
                            190,

                        p:
                            3,

                        border:
                            "1px solid rgba(148,163,184,0.16)",

                        borderRadius:
                            "16px",

                        background:
                            "linear-gradient(145deg, #141C26 0%, #101720 100%)",

                        boxShadow:
                            "0 14px 34px rgba(0,0,0,0.18)",
                    }}
                >

                    <Chip
                        label="Active"
                        size="small"

                        sx={{
                            height:
                                24,

                            color:
                                "#34D399",

                            border:
                                "1px solid rgba(52,211,153,0.28)",

                            background:
                                "rgba(52,211,153,0.09)",

                            fontSize:
                                10,

                            fontWeight:
                                700,
                        }}
                    />


                    <Typography
                        sx={{
                            mt:
                                2,

                            color:
                                "#F1F5F9",

                            fontSize:
                                15,

                            fontWeight:
                                650,
                        }}
                    >
                        Module foundation is ready
                    </Typography>


                    <Typography
                        sx={{
                            mt:
                                0.8,

                            maxWidth:
                                720,

                            color:
                                "#8F9BA8",

                            fontSize:
                                12.5,

                            lineHeight:
                                1.65,
                        }}
                    >
                        Sidebar navigation and routing are enabled.
                        We can now build this module step by step
                        without changing the main ERP navigation
                        structure.
                    </Typography>

                </Paper>

            </Box>

        </DashboardLayout>
    );
}
