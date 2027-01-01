import { useEffect, useState, type ReactNode } from "react";
import { Box } from "@mui/material";

/* SPECTRA FLOATING AI ASSISTANT V1 */

import CompanyManagerDialog from "../company/CompanyManagerDialog";
interface DashboardLayoutProps {
    sidebar: ReactNode;
    header: ReactNode;
    children: ReactNode;
}

export default function DashboardLayout({
    sidebar,
    header,
    children,
}: DashboardLayoutProps) {

    const [
        sidebarCollapsed,
        setSidebarCollapsed,
    ] = useState<boolean>(() => {

        return (
            window.localStorage.getItem(
                "spectra-sidebar-collapsed"
            ) === "1"
        );
    });

    const [
        companyManagerOpen,
        setCompanyManagerOpen,
    ] = useState(false);


    useEffect(() => {

        const handleToggle =
            (
                event: Event
            ) => {

                const customEvent =
                    event as CustomEvent<{
                        collapsed: boolean;
                    }>;

                setSidebarCollapsed(
                    Boolean(
                        customEvent.detail
                            ?.collapsed
                    )
                );
            };


        window.addEventListener(
            "spectra:sidebar-toggle",
            handleToggle
        );


        return () => {

            window.removeEventListener(
                "spectra:sidebar-toggle",
                handleToggle
            );
        };

    }, []);

    useEffect(() => {
        const openCompanyManager = () => {
            setCompanyManagerOpen(true);
        };

        window.addEventListener(
            "spectra:open-company-manager",
            openCompanyManager
        );

        return () => {
            window.removeEventListener(
                "spectra:open-company-manager",
                openCompanyManager
            );
        };
    }, []);


return (
        <Box className="spectra-dashboard">
            {
                !sidebarCollapsed
                &&
                (
                    <Box
                        className="spectra-dashboard-sidebar-shell"
                        data-sidebar-fix="SPECTRA SIDEBAR SINGLE SHELL V2"
                    >
                        {sidebar}
                    </Box>
                )
            }

            <Box className="spectra-dashboard-main">
                <Box className="spectra-dashboard-header-shell">
                    {header}
                </Box>

                <Box className="spectra-dashboard-scroll">
                    {children}
                </Box>
            </Box>
            {/* SPECTRA FLOATING AI ASSISTANT V1 */}
            
            <CompanyManagerDialog
                open={companyManagerOpen}
                onClose={() => setCompanyManagerOpen(false)}
            />

        </Box>
    );
}
