import TopCustomersCard from "./TopCustomersCard";
import type { DashboardCustomer } from "./TopCustomersCard";

export default function TopYearlyCustomers() {
    /*
     * Intentionally empty until the dashboard backend
     * provides real customer ranking data.
     *
     * Do not place demo/fake business data here.
     */
    const customers: DashboardCustomer[] = [];

    return (
        <TopCustomersCard
            title="Top 5 Yearly Customers"
            subtitle="Highest sales this year"
            customers={customers}
        />
    );
}