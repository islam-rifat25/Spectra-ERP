import TopCustomersCard from "./TopCustomersCard";
import type { DashboardCustomer } from "./TopCustomersCard";

export default function TopMonthlyCustomers() {
    /*
     * Intentionally empty until the dashboard backend
     * provides real customer ranking data.
     *
     * Do not place demo/fake business data here.
     */
    const customers: DashboardCustomer[] = [];

    return (
        <TopCustomersCard
            title="Top 5 Monthly Customers"
            subtitle="Highest sales this month"
            customers={customers}
        />
    );
}