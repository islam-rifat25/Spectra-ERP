import "../../../styles/spectra-payment-kpi-unified.css";
import "../../../styles/dashboard-asset-kpis.css";
import {
    useEffect,
    useState,
} from "react";

import { Box } from "@mui/material";

import {
    AccountBalanceOutlined,
    AssignmentTurnedInOutlined,
    GroupsOutlined,
    InventoryOutlined,
    LocalShippingOutlined,
    PendingActionsOutlined,
    ReceiptLongOutlined,
    SavingsOutlined,
    ShoppingCartOutlined,
    ShieldOutlined,
    TrendingUpOutlined,
    AccessTimeOutlined,
} from "@mui/icons-material";

import DashboardService from "../../../services/DashboardService";
import KPICard from "./KPICard";

interface SalesKpiState {
    todaySales: number;
    monthSales: number;
}

const initialState: SalesKpiState = {
    todaySales: 0,
    monthSales: 0,
};

export default function KPISection() {
    const [sales, setSales] =
        useState<SalesKpiState>(initialState);

    useEffect(() => {
        let mounted = true;

        const load = async () => {
            try {
                const result =
                    await DashboardService.getKPI();

                if (!mounted) {
                    return;
                }

                setSales({
                    todaySales:
                        Number(result?.todaySales?.total) || 0,

                    monthSales:
                        Number(result?.monthSales?.total) || 0,
                });

            } catch (error) {
                console.error(
                    "DASHBOARD KPI LOAD ERROR",
                    error
                );
            }
        };

        load();

        return () => {
            mounted = false;
        };
    }, []);

    const taka = "\u09F3";

    const money = (value: number) =>
        `${taka} ${value.toLocaleString("en-US")}`;

    const cards = [
        {
            title: "Today's Sales",
            value: money(sales.todaySales),
            subtitle: "Live invoice data",
            icon: <ShoppingCartOutlined />,
            tone: "orange" as const,
            valueTone: "income" as const,
        },
        {
            title: "This Month Sales",
            value: money(sales.monthSales),
            subtitle: "Live invoice data",
            icon: <TrendingUpOutlined />,
            tone: "purple" as const,
            valueTone: "income" as const,
        },
        {
            title: "Cash Balance",
            value: money(0),
            subtitle: "Not connected yet",
            icon: <SavingsOutlined />,
            tone: "green" as const,
            valueTone: "income" as const,
        },
        {
            title: "Bank Balance",
            value: money(0),
            subtitle: "Not connected yet",
            icon: <AccountBalanceOutlined />,
            tone: "blue" as const,
            valueTone: "income" as const,
        },
        {
            title: "Receivable (Due)",
            value: money(0),
            subtitle: "Not connected yet",
            icon: <GroupsOutlined />,
            tone: "orange" as const,
            valueTone: "neutral" as const,
        },
        {
            title: "Pending Invoices",
            value: "0",
            subtitle: "Not connected yet",
            icon: <ReceiptLongOutlined />,
            tone: "red" as const,
            valueTone: "neutral" as const,
        },
        {
            title: "Pending Work Orders",
            value: "0",
            subtitle: "Not connected yet",
            icon: <AssignmentTurnedInOutlined />,
            tone: "blue" as const,
            valueTone: "neutral" as const,
        },
        {
            title: "Running Production",
            value: "0",
            subtitle: "Not connected yet",
            icon: <InventoryOutlined />,
            tone: "yellow" as const,
            valueTone: "neutral" as const,
        },
        {
            title: "Ready for Delivery",
            value: "0",
            subtitle: "Not connected yet",
            icon: <LocalShippingOutlined />,
            tone: "purple" as const,
            valueTone: "neutral" as const,
        },
        {
            title: "Overdue Jobs",
            value: "0",
            subtitle: "Not connected yet",
            icon: <PendingActionsOutlined />,
            tone: "red" as const,
            valueTone: "neutral" as const,
        },
        {
            title: "Pending Approvals",
            value: "0",
            subtitle: "Approval engine pending",
            icon: <ShieldOutlined />,
            tone: "orange" as const,
            valueTone: "neutral" as const,
        },
        {
            title: "Today's Attendance",
            value: "0",
            subtitle: "Not connected yet",
            icon: <AccessTimeOutlined />,
            tone: "green" as const,
            valueTone: "neutral" as const,
        },
    ];

    return (
        <Box className="spectra-target-kpi-grid">
            {cards.map((card) => (
                <KPICard
                    key={card.title}
                    title={card.title}
                    value={card.value}
                    subtitle={card.subtitle}
                    icon={card.icon}
                    tone={card.tone}
                    valueTone={card.valueTone}
                />
            ))}
        </Box>
    );
}
