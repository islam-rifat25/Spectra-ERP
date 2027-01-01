import { Card, Typography } from "@mui/material";

export default function Dashboard(){

    return (
        <Card
            sx={{
                p:4
            }}
        >
            <Typography
                variant="h2"
            >
                Spectra ERP Dashboard
            </Typography>

            <Typography>
                Core system initialized.
            </Typography>

        </Card>
    );
}