import {
    Card,
    CardContent,
    Chip,
    Divider,
    Stack,
    Typography,
} from "@mui/material";

interface ProfitLossCardProps {

    title: string;

    sales: number;

    expenses: number;

}

export default function ProfitLossCard({

    title,

    sales,

    expenses,

}: ProfitLossCardProps) {

    const profit = sales - expenses;

    const margin =
        sales > 0
            ? (profit / sales) * 100
            : 0;

    const isProfit = profit >= 0;

    return (

        <Card
            elevation={0}
            sx={{
                borderRadius: 4,
                bgcolor: "#171B23",
                border: "1px solid rgba(255,255,255,.08)",
                height: "100%",
            }}
        >

            <CardContent>

                <Stack
                    direction="row"
                    justifyContent="space-between"
                    alignItems="center"
                    mb={2}
                >

                    <Typography
                        sx={{
                            color: "#FFF",
                            fontWeight: 700,
                            fontSize: 18,
                        }}
                    >
                        {title}
                    </Typography>

                    <Chip
                        label={
                            isProfit
                                ? "PROFIT"
                                : "LOSS"
                        }
                        color={
                            isProfit
                                ? "success"
                                : "error"
                        }
                        size="small"
                    />

                </Stack>

                <Divider sx={{ mb: 2 }} />

                <Stack spacing={2}>

                    <Stack
                        direction="row"
                        justifyContent="space-between"
                    >
                        <Typography color="#8B949E">
                            Sales
                        </Typography>

                        <Typography color="#FFFFFF">
                            ৳ {sales.toLocaleString()}
                        </Typography>

                    </Stack>

                    <Stack
                        direction="row"
                        justifyContent="space-between"
                    >
                        <Typography color="#8B949E">
                            Expenses
                        </Typography>

                        <Typography color="#FFFFFF">
                            ৳ {expenses.toLocaleString()}
                        </Typography>

                    </Stack>

                    <Divider />

                    <Stack
                        direction="row"
                        justifyContent="space-between"
                    >
                        <Typography
                            fontWeight={700}
                            color="#FFFFFF"
                        >
                            Net
                        </Typography>

                        <Typography
                            fontWeight={700}
                            color={
                                isProfit
                                    ? "#4CAF50"
                                    : "#F44336"
                            }
                        >
                            ৳ {profit.toLocaleString()}
                        </Typography>

                    </Stack>

                    <Stack
                        direction="row"
                        justifyContent="space-between"
                    >
                        <Typography color="#8B949E">
                            Margin
                        </Typography>

                        <Typography
                            color={
                                isProfit
                                    ? "#4CAF50"
                                    : "#F44336"
                            }
                        >
                            {margin.toFixed(2)}%
                        </Typography>

                    </Stack>

                </Stack>

            </CardContent>

        </Card>

    );

}