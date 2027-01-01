import {
    Box,
    Paper,
    Typography,
} from "@mui/material";

import {
    GroupsOutlined,
} from "@mui/icons-material";

export interface DashboardCustomer {
    name: string;
    amount: number;
}

interface Props {
    title: string;
    subtitle: string;
    customers: DashboardCustomer[];
}

export default function TopCustomersCard({
    title,
    subtitle,
    customers,
}: Props) {
    const taka = "\u09F3";

    return (
        <Paper
            elevation={0}
            className="spectra-premium-panel spectra-top-customers"
        >

            <Box className="spectra-panel-heading">

                <Box>
                    <Typography className="spectra-panel-title">
                        {title}
                    </Typography>

                    <Typography className="spectra-panel-subtitle">
                        {subtitle}
                    </Typography>
                </Box>

                <Box className="spectra-panel-icon">
                    <GroupsOutlined />
                </Box>

            </Box>

            {customers.length === 0 ? (

                <Box className="spectra-customer-empty">
                    <GroupsOutlined />

                    <Typography className="spectra-customer-empty-title">
                        No customer ranking data yet
                    </Typography>

                    <Typography className="spectra-customer-empty-copy">
                        Customer sales data will appear here after
                        dashboard analytics is connected.
                    </Typography>
                </Box>

            ) : (

                <Box className="spectra-customer-list">

                    {customers
                        .slice(0, 5)
                        .map((customer, index) => (

                            <Box
                                key={`${customer.name}-${index}`}
                                className="spectra-customer-row"
                            >
                                <Box className="spectra-customer-rank">
                                    {index + 1}
                                </Box>

                                <Typography className="spectra-customer-name">
                                    {customer.name}
                                </Typography>

                                <Typography className="spectra-customer-amount amount-income">
                                    {taka}{" "}
                                    {customer.amount.toLocaleString("en-US")}
                                </Typography>
                            </Box>

                        ))}

                </Box>

            )}

        </Paper>
    );
}