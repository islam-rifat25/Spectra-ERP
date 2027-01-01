import {
    Card,
    CardContent,
    Typography,
    Box,
} from "@mui/material";

interface Props {

    title: string;

}

export default function ChartCard({

    title,

}: Props) {

    return (

        <Card
            elevation={0}
            sx={{
                height: 340,

                borderRadius: 4,

                bgcolor: "#171B23",

                border: "1px solid rgba(255,255,255,.08)",
            }}
        >

            <CardContent>

                <Typography
                    sx={{
                        color: "#FFF",
                        fontWeight: 700,
                        fontSize: 18,
                        mb: 3,
                    }}
                >
                    {title}
                </Typography>

                <Box
                    sx={{
                        height: 240,

                        borderRadius: 3,

                        display: "flex",

                        alignItems: "center",

                        justifyContent: "center",

                        bgcolor: "#11151C",

                        color: "#8B949E",

                        border: "1px dashed rgba(255,255,255,.08)",
                    }}
                >
                    Chart Coming Soon
                </Box>

            </CardContent>

        </Card>

    );

}