import SpectraLogo from "../../components/common/SpectraLogo";
import {
    Box,
    Button,
    List,
    ListItemButton,
    ListItemIcon,
    ListItemText,
    Typography,
} from "@mui/material";

import {
    AccountBalanceOutlined,
    AccessTimeOutlined,
    AssessmentOutlined,
    AssignmentOutlined,
    BusinessOutlined,
    DashboardOutlined,
    EngineeringOutlined,
    GroupsOutlined,
    HistoryOutlined,
    Inventory2Outlined,
    KeyboardArrowRightRounded,
    PaymentsOutlined,
    ReceiptLongOutlined,
    SettingsOutlined,
    SmartToyOutlined,
    WalletOutlined,
} from "@mui/icons-material";

import {
    useLocation,
    useNavigate,
} from "react-router-dom";

import {
    useAuth,
} from "../../auth/AuthContext";


import {
    hasPermission,
} from "../../auth/permission";

import {
    useEffect,
    useState,
} from "react";


/* SPECTRA SIMPLE SIDEBAR V2 R2 - PROFESSIONAL GROUPING */
const sidebarGroupTitles: Record<number, string> = {
    0: "OVERVIEW",
    1: "SALES & OPERATIONS",
    4: "PURCHASE & INVENTORY",
    6: "FINANCE & ACCOUNTS",
    12: "HR & PAYROLL",
    15: "REPORTING",
    16: "ADMINISTRATION",
};

const menuItems = [

    {
        label: "Dashboard",
        icon: <DashboardOutlined />,
        path: "/",
        permission: "dashboard.view",
    },

    {
        label: "CUSTOMER RELATIONSHIP MANAGEMENT",
        icon: <GroupsOutlined />,
        path: "/crm",
        expandable: true,
        permission: "customer.view",
    },

    {
        label: "Work Orders",
        icon: <AssignmentOutlined />,
        path: "/work-orders",
        expandable: true,
        permission: "job.view",
    },

    {
        label: "Invoices",
        icon: <ReceiptLongOutlined />,
        path: "/invoices",
        permission: "invoice.view",
    },

    {
        label: "Purchases",
        icon: <ReceiptLongOutlined />,
        path: "/purchases",
        permission: "purchase.view",
    },

    {
        label: "Stock Ledger",
        icon: <ReceiptLongOutlined />,
        path: "/inventory-stock-ledger",
        permission: "inventory.view",
    },

    {
        label: "Payments",
        icon: <PaymentsOutlined />,
        path: "/payments",
        permission: "payment.view",
    },

    {
        label: "Expenses",
        icon: <WalletOutlined />,
        path: "/expenses",
        permission: "expense.view",
    },

    {
        label: "Finance",
        path: "/finance",
        icon: <AccountBalanceOutlined />,
        expandable: true,
        permission: "cashbook.view",
    },

    {
        label: "Partners",
        path: "/partners",
        icon: <GroupsOutlined />,
        permission: "partner.manage",
    },

    {
        label: "Assets",
        path: "/assets",
        icon: <Inventory2Outlined />,
        permission: "asset.view",
    },

    {
        label: "Liabilities",
        path: "/liabilities",
        icon: <AccountBalanceOutlined />,
        permission: "liability.view",
    },

    {
        label: "Employees",
        path: "/employees",
        icon: <EngineeringOutlined />,
        permission: "employee.view",
    },

    {
        label: "Attendance",
        path: "/attendance",
        icon: <AccessTimeOutlined />,
        permission: "attendance.manage",
    },

    {
        label: "Payroll",
        path: "/payroll",
        icon: <AssessmentOutlined />,
    },
    {
        label: "Reports",
        icon: <AssessmentOutlined />,
        path: "/reports",
        permission: "reports.view",
    },

    {
        label: "Login & Activity Audit",
        icon: <HistoryOutlined />,
        path: "/audit-center",
        superAdminOnly: true,
        permission: "audit.view",
    },

    {
        label: "Settings",
        path: "/settings",
        icon: <SettingsOutlined />,
        expandable: true,
        permission: "settings.manage",
    },
];


export default function DashboardSidebar() {

    const { user } =
        useAuth();

    const navigate =
        useNavigate();

    const location =
        useLocation();

    const [
        activeCompany,
        setActiveCompany,
    ] = useState("Spectra");


    useEffect(() => {
        let mounted = true;

        const loadActiveCompany = async () => {
            try {
                const result = await (window as any).api
                    ?.settings
                    ?.getAll();
                const companyName = String(
                    result?.settings?.["company.name"] ?? ""
                ).trim();

                if (mounted) {
                    setActiveCompany(
                        companyName || "Spectra"
                    );
                }
            }
            catch (error) {
                console.error(
                    "ACTIVE COMPANY LOAD ERROR",
                    error
                );
            }
        };

        const handleCompanyUpdated = () => {
            void loadActiveCompany();
        };

        void loadActiveCompany();
        window.addEventListener(
            "spectra:company-settings-updated",
            handleCompanyUpdated
        );

        return () => {
            mounted = false;
            window.removeEventListener(
                "spectra:company-settings-updated",
                handleCompanyUpdated
            );
        };
    }, []);

    const visibleMenuItems =
        menuItems.filter(
            (item) => {

                if(
                    item.permission
                    &&
                    !hasPermission(
                        user?.permissions,
                        item.permission
                    )
                ){
                    return false;
                }


                if(
                    item.superAdminOnly
                    &&
                    Number(user?.role_id) !== 1
                ){
                    return false;
                }


                return true;

            }
        );


    return (

        <Box className="spectra-target-sidebar">


            {/* SPECTRA PREMIUM SIDEBAR LOGO */}

            <Box
                className="spectra-target-sidebar-brand"
                sx={{
                    display:
                        "flex",

                    alignItems:
                        "center",

                    justifyContent:
                        "center",

                    padding:
                        "9px 12px 7px",

                    position:
                        "relative",

                    isolation:
                        "isolate",

                    "&::before":
                    {
                        content:
                            '""',

                        position:
                            "absolute",

                        left:
                            "18%",

                        right:
                            "18%",

                        top:
                            "24%",

                        bottom:
                            "18%",

                        borderRadius:
                            "999px",

                        background:
                            "radial-gradient(circle, rgba(255,106,0,0.16) 0%, rgba(255,106,0,0.05) 44%, transparent 72%)",

                        filter:
                            "blur(13px)",

                        opacity:
                            0.72,

                        zIndex:
                            0,

                        pointerEvents:
                            "none",
                    },

                    "&:hover img":
                    {
                        transform:
                            "translateY(-1px) scale(1.015)",

                        filter:
                            "drop-shadow(0 5px 12px rgba(0,0,0,0.36)) drop-shadow(0 0 9px rgba(255,106,0,0.18))",
                    },
                }}
            >

                <SpectraLogo
                    theme="dark"
                    width="145px"
                />

            </Box>


            <Typography className="spectra-target-workspace-label">
                WORKSPACE
            </Typography>


            <List
                disablePadding
                className="spectra-target-sidebar-menu"
            >

                {visibleMenuItems.map((item, index) => {

                        const active =
                            item.path === "/"
                                ? location.pathname === "/"
                                : item.path
                                    ? location.pathname.startsWith(
                                        item.path
                                    )
                                    : false;

                        return (
                    <>
                        {sidebarGroupTitles[index] ? (
                            <div
                                className="spectra-sidebar-group-title"
                                style={{
                                    margin: index === 0
                                        ? "2px 14px 6px"
                                        : "15px 14px 6px",
                                    paddingTop: "2px",
                                    color: "#6F8192",
                                    fontSize: "9px",
                                    fontWeight: 800,
                                    lineHeight: 1.35,
                                    letterSpacing: "1.05px",
                                    textTransform: "uppercase",
                                    userSelect: "none",
                                }}
                            >
                                {sidebarGroupTitles[index]}
                            </div>
                        ) : null}


                            <ListItemButton
                                key={item.label}
                                className={
                                    active
                                        ? "spectra-target-nav-item active"
                                        : "spectra-target-nav-item"
                                }
                                onClick={() => {

                                    if (item.path) {
                                        navigate(
                                            item.path
                                        );
                                    }
                                }}
                            >

                                <ListItemIcon className="spectra-target-nav-icon">
                                    {item.icon}
                                </ListItemIcon>


                                <ListItemText
                                    primary={
                                        item.label
                                    }
                                    primaryTypographyProps={{
                                        className:
                                            "spectra-target-nav-text",
                                    }}
                                />


                                {item.expandable && (

                                    <KeyboardArrowRightRounded
                                        className="spectra-target-nav-arrow"
                                    />

                                )}

                            </ListItemButton>

                        
                    </>
);
                    }
                )}

            </List>


            <Box className="spectra-target-company-card">

                <Typography className="spectra-target-company-card-label">
                    Active Company
                </Typography>

                <Typography className="spectra-sidebar-company-brand">
                    {activeCompany.split(/\s+/)[0] || "Spectra"}
                </Typography>

                {activeCompany.split(/\s+/).slice(1).length > 0 && (
                    <Typography className="spectra-sidebar-company-tagline">
                        {activeCompany.split(/\s+/).slice(1).join(" ")}
                    </Typography>
                )}

                <Box className="spectra-target-company-active">

                    <Box className="spectra-target-active-dot" />

                    Active

                </Box>


                <Button
                    fullWidth
                    startIcon={
                        <BusinessOutlined />
                    }
                    className="spectra-target-switch-company"
                    onClick={() =>
                        window.dispatchEvent(
                            new CustomEvent(
                                "spectra:open-company-manager"
                            )
                        )
                    }
                    aria-label="Manage companies"
                >
                    Switch Company
                </Button>

            </Box>

        </Box>
    );
}

