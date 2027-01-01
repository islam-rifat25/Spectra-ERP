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


interface ModulePlaceholderPageProps {

    title:
        string;

    subtitle?:
        string;
}


export default function ModulePlaceholderPage(
    {
        title,
        subtitle,
    }:
        ModulePlaceholderPageProps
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
                        0.5,

                    pb:
                        5,

                    fontFamily:
                        'var(--spectra-font, "Segoe UI Variable", "Segoe UI", Arial, sans-serif)',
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

                        letterSpacing:
                            0.8,

                        textTransform:
                            "uppercase",
                    }}
                >
                    SPECTRA ERP MODULE
                </Typography>


                <Typography
                    sx={{
                        mt:
                            0.6,

                        color:
                            "#F5F7FA",

                        fontSize:
                            27,

                        fontWeight:
                            700,

                        lineHeight:
                            1.15,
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
                    }}
                >
                    {
                        subtitle
                        ||
                        `${title} module is active and ready for implementation.`
                    }
                </Typography>


                <Paper
                    elevation={
                        0
                    }

                    sx={{
                        mt:
                            2.5,

                        minHeight:
                            170,

                        p:
                            3,

                        border:
                            "1px solid rgba(255,255,255,0.08)",

                        borderRadius:
                            "16px",

                        background:
                            "#11161D",
                    }}
                >

                    <Chip
                        label="Active"
                        size="small"

                        sx={{
                            height:
                                24,

                            color:
                                "#3DDC84",

                            border:
                                "1px solid rgba(61,220,132,0.30)",

                            background:
                                "rgba(61,220,132,0.08)",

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
                                "#F5F7FA",

                            fontSize:
                                15,

                            fontWeight:
                                650,
                        }}
                    >
                        Module foundation is active
                    </Typography>


                    <Typography
                        sx={{
                            mt:
                                0.7,

                            maxWidth:
                                700,

                            color:
                                "#8C97A5",

                            fontSize:
                                12.5,

                            lineHeight:
                                1.6,
                        }}
                    >
                        Navigation is ready. We will build
                        this module step by step without
                        changing the main ERP structure.
                    </Typography>

                </Paper>

            </Box>

        </DashboardLayout>
    );
}
