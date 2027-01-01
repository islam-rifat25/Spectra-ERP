import {
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react";

import "@fontsource/raleway/500.css";
import "@fontsource/raleway/700.css";

import {
    Avatar,
    Badge,
    Box,
    Button,
    ButtonBase,
    Chip,
    Divider,
    IconButton,
    InputBase,
    Paper,
    Popover,
    Typography,
} from "@mui/material";

import {
    AddRounded,
    BadgeOutlined,
    BusinessOutlined,
    CalculateOutlined,
    CalendarMonthOutlined,
    ChevronLeftRounded,
    ChevronRightRounded,
    FactCheckOutlined,
    ForestOutlined,
    KeyboardArrowDownRounded,
    LogoutRounded,
    MenuRounded,
    NotificationsNoneOutlined,
    PersonAddAltOutlined,
    ReceiptLongOutlined,
    SearchRounded,
    WorkOutlineRounded,
} from "@mui/icons-material";

import {
    useLocation,
    useNavigate,
} from "react-router-dom";

import {
    useAuth,
} from "../../auth/AuthContext";

import CalculatorDialog from "./widgets/CalculatorDialog";

import WoodCalculatorDialog
    from "./widgets/WoodCalculatorDialog";

import "../../styles/dashboard-interactions.css";


type SearchCategory =
    | "All"
    | "Invoice"
    | "Customer"
    | "Work Order";


interface SearchResult {
    id: string;
    type: Exclude<SearchCategory, "All">;
    title: string;
    subtitle: string;
    meta?: string;
}



export default function DashboardHeader() {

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


    useEffect(() => {

        document.body.classList.toggle(
            "spectra-sidebar-collapsed",
            sidebarCollapsed
        );

        return () => {

            document.body.classList.remove(
                "spectra-sidebar-collapsed"
            );
        };

    }, [sidebarCollapsed]);


    const toggleSidebar = () => {

        const next =
            !sidebarCollapsed;

        setSidebarCollapsed(
            next
        );

        window.localStorage.setItem(
            "spectra-sidebar-collapsed",
            next ? "1" : "0"
        );

        window.dispatchEvent(
            new CustomEvent(
                "spectra:sidebar-toggle",
                {
                    detail: {
                        collapsed:
                            next,
                    },
                }
            )
        );
    };


    const { user, logout } =
        useAuth();

    const navigate =
        useNavigate();

    const location =
        useLocation();


    const searchRef =
        useRef<HTMLDivElement | null>(
            null
        );

    const searchInputRef =
        useRef<HTMLInputElement | null>(
            null
        );


    const [
        searchValue,
        setSearchValue,
    ] = useState("");


    const [
        searchCategory,
        setSearchCategory,
    ] =
        useState<SearchCategory>(
            "All"
        );


    const [
        searchOpen,
        setSearchOpen,
    ] =
        useState(false);


    const [
        searching,
        setSearching,
    ] =
        useState(false);


    const [
        searchResults,
        setSearchResults,
    ] =
        useState<SearchResult[]>([]);


    const [
        approvalCount,
        setApprovalCount,
    ] =
        useState(0);


    const [
        pendingApprovals,
        setPendingApprovals,
    ] =
        useState<any[]>([]);


    /* SPECTRA HEADER APPROVAL NOTIFICATION FIX V1 */

    const [
        readNotificationKeys,
        setReadNotificationKeys,
    ] =
        useState<string[]>([]);



    const [
        calculatorOpen,
        setCalculatorOpen,
    ] =
        useState(false);


    const [
        woodCalculatorOpen,
        setWoodCalculatorOpen,
    ] =
        useState(false);


    const [
        notificationAnchor,
        setNotificationAnchor,
    ] =
        useState<HTMLElement | null>(
            null
        );


    const [
        approvalAnchor,
        setApprovalAnchor,
    ] =
        useState<HTMLElement | null>(
            null
        );


    const [
        quickAnchor,
        setQuickAnchor,
    ] =
        useState<HTMLElement | null>(
            null
        );


    const [
        calendarAnchor,
        setCalendarAnchor,
    ] =
        useState<HTMLElement | null>(
            null
        );


    const [
        profileAnchor,
        setProfileAnchor,
    ] =
        useState<HTMLElement | null>(
            null
        );


    const today =
        useMemo(
            () => new Date(),
            []
        );


    const [
        calendarDate,
        setCalendarDate,
    ] =
        useState(
            new Date(
                today.getFullYear(),
                today.getMonth(),
                1
            )
        );


    const displayName =
        user?.full_name?.trim() ||
        user?.username ||
        "User";


    const subtitle =
        user?.designation?.trim() ||
        user?.role_name?.trim() ||
        "User";


    const initials =
        displayName
            .split(/\s+/)
            .filter(Boolean)
            .slice(0, 2)
            .map(
                (part) =>
                    part
                        .charAt(0)
                        .toUpperCase()
            )
            .join("");


    const isSuperAdmin =
        Number(
            user?.role_id
        ) === 1;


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


    const notificationStorageKey =
        useMemo(
            () =>
                `spectra-header-read-notifications:${Number(
                    user?.id
                    ??
                    0
                )}`,
            [
                user?.id,
            ]
        );


    useEffect(
        () => {

            try {

                const stored =
                    window.localStorage
                        .getItem(
                            notificationStorageKey
                        );

                if (!stored) {

                    setReadNotificationKeys(
                        []
                    );

                    return;
                }

                const parsed =
                    JSON.parse(
                        stored
                    );

                setReadNotificationKeys(
                    Array.isArray(parsed)
                        ? parsed.map(
                            (
                                item
                            ) =>
                                String(item)
                        )
                        : []
                );

            } catch (
                error
            ) {

                console.error(
                    "HEADER NOTIFICATION READ STATE ERROR",
                    error
                );

                setReadNotificationKeys(
                    []
                );
            }

        },
        [
            notificationStorageKey,
        ]
    );


    const unreadNotifications =
        useMemo(
            () => {

                const readKeys =
                    new Set(
                        readNotificationKeys
                    );

                return pendingApprovals
                    .filter(
                        (
                            row
                        ) =>
                            !readKeys.has(
                                String(
                                    row.notification_key
                                    ||
                                    ""
                                )
                            )
                    );

            },
            [
                pendingApprovals,
                readNotificationKeys,
            ]
        );


    const markAllHeaderNotificationsRead =
        useCallback(
            () => {

                const currentKeys =
                    pendingApprovals
                        .map(
                            (
                                row
                            ) =>
                                String(
                                    row.notification_key
                                    ||
                                    ""
                                )
                        )
                        .filter(
                            Boolean
                        );

                const merged =
                    Array.from(
                        new Set([
                            ...readNotificationKeys,
                            ...currentKeys,
                        ])
                    );

                setReadNotificationKeys(
                    merged
                );

                try {

                    window.localStorage
                        .setItem(
                            notificationStorageKey,
                            JSON.stringify(
                                merged
                            )
                        );

                } catch (
                    error
                ) {

                    console.error(
                        "HEADER NOTIFICATION SAVE ERROR",
                        error
                    );
                }

            },
            [
                pendingApprovals,
                readNotificationKeys,
                notificationStorageKey,
            ]
        );


    const loadApprovals =
        useCallback(
            async () => {

                if (!isSuperAdmin) {

                    setApprovalCount(
                        0
                    );

                    setPendingApprovals(
                        []
                    );

                    return;
                }

                try {

                    const [
                        signupResult,
                        customerResult,
                    ] =
                        await Promise.all([
                            window.api.auth
                                .pendingSignups(),

                            window.api.customer
                                .pendingChanges(),
                        ]);


                    const signupRows =
                        Array.isArray(
                            signupResult
                        )
                            ? signupResult
                            : Array.isArray(
                                signupResult
                                    ?.requests
                            )
                                ? signupResult
                                    .requests
                                : [];


                    const customerRows =
                        Array.isArray(
                            customerResult
                        )
                            ? customerResult
                            : Array.isArray(
                                customerResult
                                    ?.requests
                            )
                                ? customerResult
                                    .requests
                                : [];


                    const normalizedSignups =
                        signupRows.map(
                            (
                                row:
                                    any
                            ) => ({

                                ...row,

                                approval_source:
                                    "signup",

                                approval_type:
                                    "User Signup",

                                notification_key:
                                    `signup:${row.id}`,

                                approval_title:
                                    row.full_name
                                    ||
                                    row.username
                                    ||
                                    "New user",

                                approval_detail:
                                    row.email
                                    ||
                                    row.username
                                    ||
                                    "Pending user signup",

                                requested_at:
                                    row.requested_at
                                    ??
                                    row.created_at
                                    ??
                                    null,
                            })
                        );


                    const normalizedCustomers =
                        customerRows.map(
                            (
                                row:
                                    any
                            ) => {

                                const payload =
                                    row?.payload
                                    ||
                                    {};

                                const action =
                                    String(
                                        row?.action
                                        ||
                                        "CHANGE"
                                    ).toUpperCase();

                                const customerName =
                                    payload?.name
                                    ||
                                    row
                                        ?.current_customer_name
                                    ||
                                    `Customer Request #${row.id}`;

                                return {

                                    ...row,

                                    approval_source:
                                        "customer",

                                    approval_type:
                                        `Customer ${action}`,

                                    notification_key:
                                        `customer:${row.id}`,

                                    approval_title:
                                        customerName,

                                    approval_detail:
                                        row
                                            ?.requested_by_name
                                        ||
                                        row
                                            ?.requested_by_username
                                        ||
                                        payload?.mobile
                                        ||
                                        "Pending customer change",

                                    /*
                                     * Compatibility values for
                                     * any older header rendering.
                                     */
                                    full_name:
                                        customerName,

                                    username:
                                        row
                                            ?.requested_by_name
                                        ||
                                        row
                                            ?.requested_by_username
                                        ||
                                        `Customer ${action}`,

                                    email:
                                        payload?.email
                                        ||
                                        "-",

                                    requested_at:
                                        row?.requested_at
                                        ??
                                        null,
                                };
                            }
                        );


                    const unified =
                        [
                            ...normalizedSignups,
                            ...normalizedCustomers,
                        ].sort(
                            (
                                a:
                                    any,
                                b:
                                    any
                            ) => {

                                const aTime =
                                    String(
                                        a.requested_at
                                        ||
                                        ""
                                    );

                                const bTime =
                                    String(
                                        b.requested_at
                                        ||
                                        ""
                                    );

                                return aTime
                                    .localeCompare(
                                        bTime
                                    );
                            }
                        );


                    /*
                     * Count and popup list now share
                     * exactly the same source.
                     */
                    setPendingApprovals(
                        unified
                    );

                    setApprovalCount(
                        unified.length
                    );

                } catch (
                    error
                ) {

                    console.error(
                        "HEADER APPROVAL LOAD ERROR",
                        error
                    );

                    setApprovalCount(
                        0
                    );

                    setPendingApprovals(
                        []
                    );
                }
            },
            [
                isSuperAdmin,
            ]
        );


    useEffect(() => {

        void loadApprovals();

        const timer =
            window.setInterval(
                () => {
                    void loadApprovals();
                },
                10000
            );

        return () =>
            window.clearInterval(timer);

    }, [
        loadApprovals,
        location.pathname,
    ]);


    useEffect(() => {

        const handleKeyDown =
            (
                event:
                    KeyboardEvent
            ) => {

                if (
                    event.ctrlKey &&
                    event.key.toLowerCase() === "k"
                ) {

                    event.preventDefault();

                    searchInputRef.current
                        ?.focus();

                    setSearchOpen(true);
                }
            };


        window.addEventListener(
            "keydown",
            handleKeyDown
        );


        return () => {

            window.removeEventListener(
                "keydown",
                handleKeyDown
            );
        };

    }, []);


    useEffect(() => {

        const query =
            searchValue.trim();


        if (!searchOpen) {
            return;
        }


        if (!query) {

            setSearchResults([]);

            return;
        }


        let active =
            true;


        const timer =
            window.setTimeout(
                async () => {

                    setSearching(true);


                    try {

                        const responses =
                            await Promise.allSettled([

                                window.api.customer.list({
                                    search: query,
                                }),

                                window.api.invoices
                                    .search(query),

                                window.api.workorders
                                    .search(query),
                            ]);


                        if (!active) {
                            return;
                        }


                        const next:
                            SearchResult[] =
                            [];


                        const customerResponse =
                            responses[0];


                        if (
                            customerResponse.status ===
                            "fulfilled"
                        ) {

                            const rows =
                                Array.isArray(
                                    customerResponse.value
                                )
                                    ? customerResponse.value
                                    : [];


                            rows
                                .slice(0, 5)
                                .forEach(
                                    (row: any) => {

                                        next.push({

                                            id:
                                                `customer-${row.id}`,

                                            type:
                                                "Customer",

                                            title:
                                                row.name ||
                                                "Customer",

                                            subtitle:
                                                row.customer_code ||
                                                row.company_name ||
                                                "Customer",

                                            meta:
                                                row.mobile ||
                                                "",
                                        });
                                    }
                                );
                        }


                        const invoiceResponse =
                            responses[1];


                        if (
                            invoiceResponse.status ===
                            "fulfilled"
                        ) {

                            const value =
                                invoiceResponse.value;


                            const rows =
                                Array.isArray(value)
                                    ? value
                                    : Array.isArray(
                                        value?.rows
                                    )
                                        ? value.rows
                                        : [];


                            rows
                                .slice(0, 5)
                                .forEach(
                                    (row: any) => {

                                        next.push({

                                            id:
                                                `invoice-${row.id}`,

                                            type:
                                                "Invoice",

                                            title:
                                                row.invoice_number ||
                                                `Invoice #${row.id}`,

                                            subtitle:
                                                row.customer_name ||
                                                row.status ||
                                                "Invoice",

                                            meta:
                                                row.invoice_date ||
                                                "",
                                        });
                                    }
                                );
                        }


                        const workResponse =
                            responses[2];


                        if (
                            workResponse.status ===
                            "fulfilled"
                        ) {

                            const value =
                                workResponse.value;


                            const rows =
                                Array.isArray(value)
                                    ? value
                                    : Array.isArray(
                                        value?.rows
                                    )
                                        ? value.rows
                                        : [];


                            rows
                                .slice(0, 5)
                                .forEach(
                                    (row: any) => {

                                        next.push({

                                            id:
                                                `work-${row.id}`,

                                            type:
                                                "Work Order",

                                            title:
                                                row.job_number ||
                                                `Work Order #${row.id}`,

                                            subtitle:
                                                row.customer_name ||
                                                row.order_by_name ||
                                                row.status ||
                                                "Work Order",

                                            meta:
                                                row.order_date ||
                                                "",
                                        });
                                    }
                                );
                        }


                        setSearchResults(
                            next.slice(0, 12)
                        );

                    } catch (error) {

                        console.error(
                            "GLOBAL SEARCH ERROR",
                            error
                        );

                        setSearchResults([]);

                    } finally {

                        if (active) {
                            setSearching(false);
                        }
                    }

                },
                220
            );


        return () => {

            active = false;

            window.clearTimeout(timer);
        };

    }, [
        searchValue,
        searchOpen,
    ]);


    const filteredResults =
        useMemo(
            () =>
                searchCategory === "All"
                    ? searchResults
                    : searchResults.filter(
                        (item) =>
                            item.type ===
                            searchCategory
                    ),
            [
                searchResults,
                searchCategory,
            ]
        );


    const handleSearchResult =
        (
            result:
                SearchResult
        ) => {

            setSearchValue(
                result.title
            );

            setSearchOpen(false);


            if (
                result.type ===
                "Customer"
            ) {
                navigate("/crm");
            }
        };


    const handleRejectApproval =
        async (
            row: any
        ) => {

            const reason =
                window.prompt(
                    "Reason for rejection:",
                    ""
                );


            if (reason === null) {
                return;
            }


            try {

                await window.api.auth
                    .rejectSignup({
                        userId:
                            Number(row.id),

                        reason:
                            reason.trim() ||
                            undefined,
                    });


                await loadApprovals();

            } catch (error) {

                console.error(
                    "APPROVAL REJECT ERROR",
                    error
                );
            }
        };


    const handleLogout =
        async () => {

            setProfileAnchor(null);

            try {

                await logout();

            } catch (error) {

                console.error(
                    "LOGOUT ERROR",
                    error
                );
            }
        };


    const daysInMonth =
        new Date(
            calendarDate.getFullYear(),
            calendarDate.getMonth() + 1,
            0
        ).getDate();


    const firstDay =
        new Date(
            calendarDate.getFullYear(),
            calendarDate.getMonth(),
            1
        ).getDay();


    const calendarCells =
        Array.from(
            {
                length:
                    firstDay +
                    daysInMonth,
            },
            (_, index) => {

                if (index < firstDay) {
                    return null;
                }

                return (
                    index -
                    firstDay +
                    1
                );
            }
        );


    const monthTitle =
        calendarDate
            .toLocaleDateString(
                "en-US",
                {
                    month: "long",
                    year: "numeric",
                }
            );


    const quickActions = [
        {
            label:
                "New Customer",

            icon:
                <PersonAddAltOutlined />,

            path:
                "/crm",

            enabled:
                true,
        },
        {
            label:
                "New Work Order",

            icon:
                <WorkOutlineRounded />,

            path:
                "/work-orders",

            enabled:
                true,
        },
        {
            label:
                "New Invoice",

            icon:
                <ReceiptLongOutlined />,

            path:
                "/invoices",

            enabled:
                true,
        },
        {
            label:
                "New Expense",

            icon:
                <BusinessOutlined />,

            path:
                "/expenses?new=1",

            enabled:
                true,
        },
        {
            label:
                "New Employee",

            icon:
                <BadgeOutlined />,

            path:
                "/employees?new=1",

            enabled:
                true,
        },
    ];


    return (
        <>

            <Paper
                elevation={0}
                className="spectra-target-topbar"
            >

                <Box className="spectra-target-topbar-inner">


                    <IconButton
                            className={
                                sidebarCollapsed
                                    ? "spectra-target-menu-button active"
                                    : "spectra-target-menu-button"
                            }
                            onClick={toggleSidebar}
                            aria-label={
                                sidebarCollapsed
                                    ? "Show sidebar"
                                    : "Hide sidebar"
                            }
                            aria-pressed={sidebarCollapsed}
                        >
                        <MenuRounded />
                    </IconButton>


                    <Button
                        disableRipple
                        className="spectra-target-company-switcher"
                        onClick={() =>
                            window.dispatchEvent(
                                new CustomEvent(
                                    "spectra:open-company-manager"
                                )
                            )
                        }
                        aria-label="Manage companies"
                        startIcon={
                            <BusinessOutlined />
                        }
                        endIcon={
                            <KeyboardArrowDownRounded />
                        }
                    >

                        <Box className="spectra-target-company-copy">

                            <Typography className="spectra-target-company-small">
                                ACTIVE COMPANY
                            </Typography>

                            <Typography className="spectra-active-company-brand">
                                {activeCompany.split(/\s+/)[0] || "Spectra"}
                            </Typography>

                            {activeCompany.split(/\s+/).slice(1).length > 0 && (
                                <Typography className="spectra-active-company-tagline">
                                    {activeCompany.split(/\s+/).slice(1).join(" ")}
                                </Typography>
                            )}

                        </Box>

                    </Button>


                    <Box
                        ref={searchRef}
                        className="spectra-target-search"
                        onClick={() =>
                            setSearchOpen(true)
                        }
                    >

                        <SearchRounded />

                        <InputBase
                            inputRef={
                                searchInputRef
                            }
                            value={
                                searchValue
                            }
                            onChange={(event) => {

                                setSearchValue(
                                    event.target.value
                                );

                                setSearchOpen(
                                    true
                                );
                            }}
                            onFocus={() =>
                                setSearchOpen(true)
                            }
                            placeholder="Search anything... (Ctrl + K)"
                            className="spectra-target-search-input"
                            fullWidth
                        />

                        <Box className="spectra-target-keyboard-key">
                            Ctrl + K
                        </Box>

                    </Box>


                    <Box className="spectra-target-header-actions">





                        <Button
                            className="spectra-target-action-button"
                            startIcon={
                                <CalculateOutlined />
                            }
                            onClick={() =>
                                setCalculatorOpen(true)
                            }
                        >
                            Calculator
                        </Button>


                        <Button
                            className="spectra-target-action-button"
                            startIcon={
                                <ForestOutlined />
                            }
                            onClick={() =>
                                setWoodCalculatorOpen(true)
                            }
                        >
                            Wood Calculator
                        </Button>


                        <Button
                            className="spectra-target-action-button spectra-target-approval"
                            disabled={
                                !isSuperAdmin
                            }
                            onClick={(event) => {

                                setApprovalAnchor(
                                    event.currentTarget
                                );

                                void loadApprovals();
                            }}
                            startIcon={

                                <Badge
                                    badgeContent={
                                        approvalCount
                                    }
                                    color="warning"
                                >
                                    <FactCheckOutlined />
                                </Badge>
                            }
                        >
                            Approval Center
                        </Button>


                        <IconButton
                            className="spectra-target-square-button spectra-quick-trigger"
                            onClick={(event) =>
                                setQuickAnchor(
                                    event.currentTarget
                                )
                            }
                        >
                            <AddRounded />
                        </IconButton>


                        <IconButton
                            className="spectra-target-square-button"
                            onClick={(event) =>
                                setCalendarAnchor(
                                    event.currentTarget
                                )
                            }
                        >
                            <CalendarMonthOutlined />
                        </IconButton>


                        <IconButton
                            className="spectra-target-square-button"
                            onClick={(event) => {

                                setNotificationAnchor(
                                    event.currentTarget
                                );

                                void loadApprovals();
                            }}
                        >

                            <Badge
                                badgeContent={
                                    unreadNotifications.length
                                }
                                color="warning"
                            >
                                <NotificationsNoneOutlined />
                            </Badge>

                        </IconButton>


                        <ButtonBase
                            className="spectra-target-profile"
                            onClick={(event) =>
                                setProfileAnchor(
                                    event.currentTarget
                                )
                            }
                        >

                            <Avatar
                                className="spectra-target-profile-avatar"
                                src={user?.profile_photo || undefined}
                            >
                                {initials || "U"}
                            </Avatar>


                            <Box className="spectra-target-profile-copy">

                                <Typography className="spectra-target-profile-name">
                                    {displayName}
                                </Typography>

                                <Typography className="spectra-target-profile-role">
                                    {subtitle}
                                </Typography>

                            </Box>


                            <KeyboardArrowDownRounded />

                        </ButtonBase>

                    </Box>

                </Box>

            </Paper>


            {/* GLOBAL SEARCH */}

            <Popover
                open={
                    searchOpen &&
                    Boolean(
                        searchRef.current
                    )
                }
                anchorEl={
                    searchRef.current
                }
                onClose={() =>
                    setSearchOpen(false)
                }
                disableAutoFocus
                disableEnforceFocus
                anchorOrigin={{
                    vertical: "bottom",
                    horizontal: "left",
                }}
                transformOrigin={{
                    vertical: "top",
                    horizontal: "left",
                }}
                slotProps={{
                    paper: {
                        className:
                            "spectra-search-popup",
                    },
                }}
            >

                <Box className="spectra-search-popup-inner">


                    <Box className="spectra-popup-search-box">

                        <SearchRounded />

                        <Typography>
                            {
                                searchValue ||
                                "Search Spectra ERP"
                            }
                        </Typography>

                        <Button
                            onClick={() => {

                                setSearchValue("");
                                setSearchResults([]);
                            }}
                        >
                            Clear
                        </Button>

                    </Box>


                    <Box className="spectra-search-tabs">

                        {[
                            "All",
                            "Invoice",
                            "Customer",
                            "Work Order",
                        ].map((item) => (

                            <Button
                                key={item}
                                className={
                                    searchCategory ===
                                    item
                                        ? "active"
                                        : ""
                                }
                                onClick={() =>
                                    setSearchCategory(
                                        item as SearchCategory
                                    )
                                }
                            >
                                {item}
                            </Button>

                        ))}

                    </Box>


                    <Typography className="spectra-popup-section-title">
                        Results
                    </Typography>


                    <Box className="spectra-search-results">

                        {searching && (

                            <Typography className="spectra-popup-empty">
                                Searching...
                            </Typography>

                        )}


                        {!searching &&
                         !searchValue.trim() && (

                            <Typography className="spectra-popup-empty">
                                Start typing to search invoices,
                                customers and work orders.
                            </Typography>

                        )}


                        {!searching &&
                         searchValue.trim() &&
                         filteredResults.length === 0 && (

                            <Typography className="spectra-popup-empty">
                                No matching records found.
                            </Typography>

                        )}


                        {filteredResults.map(
                            (result) => (

                                <ButtonBase
                                    key={
                                        result.id
                                    }
                                    className="spectra-search-result"
                                    onClick={() =>
                                        handleSearchResult(
                                            result
                                        )
                                    }
                                >

                                    <Box>

                                        <Typography className="spectra-search-result-type">
                                            {result.type}
                                        </Typography>

                                        <Typography className="spectra-search-result-title">
                                            {result.title}
                                        </Typography>

                                        <Typography className="spectra-search-result-subtitle">
                                            {result.subtitle}
                                        </Typography>

                                    </Box>


                                    <Typography className="spectra-search-result-meta">
                                        {result.meta}
                                    </Typography>

                                </ButtonBase>

                            )
                        )}

                    </Box>

                </Box>

            </Popover>


            {/* NOTIFICATIONS */}

            <Popover
                open={
                    Boolean(
                        notificationAnchor
                    )
                }
                anchorEl={
                    notificationAnchor
                }
                onClose={() =>
                    setNotificationAnchor(
                        null
                    )
                }
                anchorOrigin={{
                    vertical:
                        "bottom",
                    horizontal:
                        "right",
                }}
                transformOrigin={{
                    vertical:
                        "top",
                    horizontal:
                        "right",
                }}
                slotProps={{
                    paper: {
                        className:
                            "spectra-notification-popup",
                    },
                }}
            >

                <Box className="spectra-notification-panel">

                    <Box className="spectra-popup-heading">

                        <Typography>
                            Notifications
                        </Typography>

                        <Button
                            disabled={
                                unreadNotifications.length ===
                                0
                            }
                            onClick={
                                markAllHeaderNotificationsRead
                            }
                        >
                            Mark all as read
                        </Button>

                    </Box>


                    <Divider />


                    {
                        unreadNotifications.length ===
                        0
                            ? (

                                <Box className="spectra-popup-empty-state">

                                    <NotificationsNoneOutlined />

                                    <Typography>
                                        No new notifications
                                    </Typography>

                                </Box>

                            )
                            : unreadNotifications
                                .slice(
                                    0,
                                    5
                                )
                                .map(
                                    (
                                        row:
                                            any
                                    ) => (

                                        <Box
                                            key={
                                                row.notification_key
                                            }
                                            className="spectra-notification-row"
                                            onClick={() => {

                                                setNotificationAnchor(
                                                    null
                                                );

                                                navigate(
                                                    "/approvals"
                                                );
                                            }}
                                            sx={{
                                                cursor:
                                                    "pointer",
                                            }}
                                        >

                                            <Box className="spectra-notification-icon">
                                                <FactCheckOutlined />
                                            </Box>


                                            <Box className="spectra-notification-copy">

                                                <Typography>
                                                    {
                                                        row.approval_type
                                                        ||
                                                        "Approval Request"
                                                    }
                                                </Typography>

                                                <Typography>
                                                    {
                                                        row.approval_title
                                                        ||
                                                        row.full_name
                                                        ||
                                                        row.username
                                                        ||
                                                        "Pending request"
                                                    }
                                                </Typography>

                                            </Box>


                                            <Typography className="spectra-notification-time">
                                                Pending
                                            </Typography>

                                        </Box>
                                    )
                                )
                    }


                    <Button
                        fullWidth
                        className="spectra-popup-footer-button"
                        disabled={
                            !isSuperAdmin
                        }
                        onClick={() => {

                            setNotificationAnchor(
                                null
                            );

                            navigate(
                                "/approvals"
                            );
                        }}
                    >
                        View all notifications
                    </Button>

                </Box>

            </Popover>


            {/* APPROVAL POPUP */}

            <Popover
                open={
                    Boolean(
                        approvalAnchor
                    )
                }
                anchorEl={
                    approvalAnchor
                }
                onClose={() =>
                    setApprovalAnchor(
                        null
                    )
                }
                anchorOrigin={{
                    vertical:
                        "bottom",
                    horizontal:
                        "right",
                }}
                transformOrigin={{
                    vertical:
                        "top",
                    horizontal:
                        "right",
                }}
                slotProps={{
                    paper: {
                        className:
                            "spectra-approval-popup",
                    },
                }}
            >

                <Box className="spectra-approval-panel">

                    <Box className="spectra-popup-heading">

                        <Typography>
                            Approve Request
                        </Typography>

                        <Typography className="spectra-approval-count">
                            {
                                pendingApprovals.length
                            } pending
                        </Typography>

                    </Box>


                    {
                        pendingApprovals.length ===
                        0
                            ? (

                                <Box className="spectra-popup-empty-state">

                                    <FactCheckOutlined />

                                    <Typography>
                                        No approval requests
                                    </Typography>

                                </Box>

                            )
                            : (

                                <Box
                                    sx={{
                                        display:
                                            "grid",
                                        gap:
                                            "10px",
                                    }}
                                >

                                    {
                                        pendingApprovals
                                            .slice(
                                                0,
                                                5
                                            )
                                            .map(
                                                (
                                                    row:
                                                        any
                                                ) => (

                                                    <Box
                                                        key={
                                                            row.notification_key
                                                        }
                                                        className="spectra-approval-request"
                                                    >

                                                        <Typography className="spectra-approval-request-type">
                                                            {
                                                                row.approval_type
                                                                ||
                                                                "Approval Request"
                                                            }
                                                        </Typography>


                                                        <Typography className="spectra-approval-request-name">
                                                            {
                                                                row.approval_title
                                                                ||
                                                                row.full_name
                                                                ||
                                                                row.username
                                                                ||
                                                                "Pending request"
                                                            }
                                                        </Typography>


                                                        <Typography
                                                            sx={{
                                                                opacity:
                                                                    0.72,
                                                                fontSize:
                                                                    "12px",
                                                                marginTop:
                                                                    "4px",
                                                            }}
                                                        >
                                                            {
                                                                row.approval_detail
                                                                ||
                                                                "Waiting for Super Admin approval"
                                                            }
                                                        </Typography>

                                                    </Box>
                                                )
                                            )
                                    }


                                    <Button
                                        fullWidth
                                        variant="contained"
                                        className="spectra-popup-footer-button"
                                        onClick={() => {

                                            setApprovalAnchor(
                                                null
                                            );

                                            navigate(
                                                "/approvals"
                                            );
                                        }}
                                    >
                                        Open Approval Center
                                    </Button>

                                </Box>
                            )
                    }

                </Box>

            </Popover>


            {/* QUICK ACTION MENU */}

            <Popover
                open={
                    Boolean(
                        quickAnchor
                    )
                }
                anchorEl={
                    quickAnchor
                }
                onClose={() =>
                    setQuickAnchor(
                        null
                    )
                }
                anchorOrigin={{
                    vertical: "bottom",
                    horizontal: "right",
                }}
                transformOrigin={{
                    vertical: "top",
                    horizontal: "right",
                }}
                slotProps={{
                    paper: {
                        className:
                            "spectra-quick-popup",
                    },
                }}
            >

                <Box className="spectra-quick-panel">

                    <Typography className="spectra-quick-title">
                        Quick Actions
                    </Typography>


                    {quickActions.map(
                        (action) => (

                            <ButtonBase
                                key={
                                    action.label
                                }
                                disabled={
                                    !action.enabled
                                }
                                className="spectra-quick-action"
                                onClick={() => {

                                    setQuickAnchor(
                                        null
                                    );

                                    navigate(
                                        action.path
                                    );
                                }}
                            >

                                {action.icon}

                                <Typography>
                                    {action.label}
                                </Typography>


                                {!action.enabled && (

                                    <Chip
                                        size="small"
                                        label="Soon"
                                    />

                                )}

                            </ButtonBase>

                        )
                    )}

                </Box>

            </Popover>


            {/* CALENDAR */}

            <Popover
                open={
                    Boolean(
                        calendarAnchor
                    )
                }
                anchorEl={
                    calendarAnchor
                }
                onClose={() =>
                    setCalendarAnchor(
                        null
                    )
                }
                anchorOrigin={{
                    vertical: "bottom",
                    horizontal: "right",
                }}
                transformOrigin={{
                    vertical: "top",
                    horizontal: "right",
                }}
                slotProps={{
                    paper: {
                        className:
                            "spectra-calendar-popup",
                    },
                }}
            >

                <Box className="spectra-calendar-panel">

                    <Box className="spectra-calendar-heading">

                        <IconButton
                            onClick={() =>
                                setCalendarDate(
                                    new Date(
                                        calendarDate.getFullYear(),
                                        calendarDate.getMonth() - 1,
                                        1
                                    )
                                )
                            }
                        >
                            <ChevronLeftRounded />
                        </IconButton>


                        <Typography>
                            {monthTitle}
                        </Typography>


                        <IconButton
                            onClick={() =>
                                setCalendarDate(
                                    new Date(
                                        calendarDate.getFullYear(),
                                        calendarDate.getMonth() + 1,
                                        1
                                    )
                                )
                            }
                        >
                            <ChevronRightRounded />
                        </IconButton>

                    </Box>


                    <Box className="spectra-calendar-weekdays">

                        {[
                            "Su",
                            "Mo",
                            "Tu",
                            "We",
                            "Th",
                            "Fr",
                            "Sa",
                        ].map(
                            (day) => (

                                <Typography key={day}>
                                    {day}
                                </Typography>

                            )
                        )}

                    </Box>


                    <Box className="spectra-calendar-grid">

                        {calendarCells.map(
                            (
                                day,
                                index
                            ) => {

                                const isToday =
                                    day ===
                                        today.getDate() &&
                                    calendarDate
                                        .getMonth() ===
                                        today.getMonth() &&
                                    calendarDate
                                        .getFullYear() ===
                                        today.getFullYear();


                                return (

                                    <Box
                                        key={
                                            `${index}-${day}`
                                        }
                                        className={
                                            isToday
                                                ? "spectra-calendar-day today"
                                                : "spectra-calendar-day"
                                        }
                                    >
                                        {day}
                                    </Box>

                                );
                            }
                        )}

                    </Box>

                </Box>

            </Popover>


            {/* PROFILE + LOGOUT */}

            <Popover
                open={
                    Boolean(
                        profileAnchor
                    )
                }
                anchorEl={
                    profileAnchor
                }
                onClose={() =>
                    setProfileAnchor(
                        null
                    )
                }
                anchorOrigin={{
                    vertical: "bottom",
                    horizontal: "right",
                }}
                transformOrigin={{
                    vertical: "top",
                    horizontal: "right",
                }}
                slotProps={{
                    paper: {
                        className:
                            "spectra-profile-popup",
                    },
                }}
            >

                <Box className="spectra-profile-panel">

                    <Box className="spectra-profile-popup-user">

                        <Avatar src={user?.profile_photo || undefined}>
                            {initials || "U"}
                        </Avatar>

                        <Box>

                            <Typography>
                                {displayName}
                            </Typography>

                            <Typography>
                                {subtitle}
                            </Typography>

                        </Box>

                    </Box>


                    <Divider />


                    <Button
                        fullWidth
                        startIcon={
                            <LogoutRounded />
                        }
                        className="spectra-profile-logout"
                        onClick={() =>
                            void handleLogout()
                        }
                    >
                        Logout
                    </Button>

                </Box>

            </Popover>


            <CalculatorDialog
                open={
                    calculatorOpen
                }
                onClose={() =>
                    setCalculatorOpen(
                        false
                    )
                }
            />


            <WoodCalculatorDialog
                open={
                    woodCalculatorOpen
                }
                onClose={() =>
                    setWoodCalculatorOpen(
                        false
                    )
                }
            />

        </>
    );
}
