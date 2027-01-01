import DashboardContent from "./DashboardContent";
import DashboardLayout from "../../components/layout/DashboardLayout";
import DashboardHeader from "./DashboardHeader";
import DashboardSidebar from "./DashboardSidebar";

import "../../styles/dashboard.css";
import "../../styles/dashboard-prayer-force.css";

export default function DashboardPage() {
    return (
        <DashboardLayout
            sidebar={<DashboardSidebar />}
            header={<DashboardHeader />}
        >
            <DashboardContent />
        </DashboardLayout>
    );
}
