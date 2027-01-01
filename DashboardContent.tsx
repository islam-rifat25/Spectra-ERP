import DailyQuranVerseCard from "./widgets/DailyQuranVerseCard";
import DashboardInsights from "./widgets/DashboardInsights";
import {
    useEffect,
    useMemo,
    useState,
    type ReactNode,
} from "react";

import {
    ArrowForwardRounded,
    AutoAwesomeRounded,
    CheckCircleRounded,
    RuleRounded,
    SettingsRounded,
    SpaceDashboardRounded,
} from "@mui/icons-material";

import {
    Avatar,
    Box,
    Button,
    Chip,
    Divider,
    Paper,
    Stack,
    Typography,
} from "@mui/material";

import {
    useNavigate,
} from "react-router-dom";

import {
    useAuth,
} from "../../auth/AuthContext";

import DashboardKpiStrip
    from "./widgets/DashboardKpiStrip";

import ExecutiveDateTimePanel
    from "./widgets/ExecutiveDateTimePanel";

import QuickActionsPanel
    from "./widgets/QuickActionsPanel";


import CustomerPerformanceCard
    from "./widgets/CustomerPerformanceCard";

import CustomerComplaintCard
    from "./widgets/CustomerComplaintCard";

import {
    canShowDashboardWidget,
} from "./dashboard-widget-config";


const glass: any = {

    border:
        "1px solid rgba(148,163,184,.14)",

    borderRadius:
        "16px",

    background:
        "linear-gradient(145deg,rgba(12,22,34,.98),rgba(5,12,20,.99))",

    boxShadow:
        "0 18px 44px rgba(0,0,0,.22)",

    overflow:
        "hidden",
};


export default function DashboardContent() {

    const navigate =
        useNavigate();

    const {
        user,
    } =
        useAuth();


    const [
        company,
        setCompany,
    ] =
        useState(
            "Spectra"
        );


    const [
        now,
        setNow,
    ] =
        useState(
            new Date()
        );


    const displayName =
        user?.full_name?.trim()
        ||
        user?.username?.trim()
        ||
        "User";

    /* SPECTRA_DASHBOARD_USER_PROFILE_DATA_V3 */

    const dashboardUser =
        user as any;


    const dashboardInitials =
        displayName
            .split(/\s+/)
            .filter(Boolean)
            .slice(0, 2)
            .map(
                (part: string) =>
                    part
                        .charAt(0)
                        .toUpperCase()
            )
            .join("");


    const dashboardDesignation =
        String(
            dashboardUser?.designation
            ??
            dashboardUser?.job_title
            ??
            ""
        ).trim()
        ||
        "\u2014";


    const dashboardRoleName =
        String(
            dashboardUser?.role_name
            ??
            ""
        ).trim();


    const dashboardRoleLower =
        dashboardRoleName
            .toLowerCase();


    const dashboardRole =
        Number(
            dashboardUser?.role_id
            ??
            0
        ) === 1
            ? "Super Admin"

            : dashboardRoleLower.includes(
                "super admin"
            )
                ? "Super Admin"

                : dashboardRoleLower.includes(
                    "admin"
                )
                    ? "Admin"

                    : dashboardRoleLower.includes(
                        "manager"
                    )
                        ? "Manager"

                        : dashboardRoleLower.includes(
                            "editor"
                        )
                            ? "Editor"

                            : "User";


    const dashboardMobile =
        String(
            dashboardUser?.mobile
            ??
            dashboardUser?.mobile_number
            ??
            dashboardUser?.phone
            ??
            dashboardUser?.phone_number
            ??
            dashboardUser?.contact_number
            ??
            ""
        ).trim()
        ||
        "\u2014";


    const dashboardEmail =
        String(
            dashboardUser?.email
            ??
            dashboardUser?.email_id
            ??
            dashboardUser?.official_email
            ??
            dashboardUser?.work_email
            ??
            ""
        ).trim()
        ||
        "\u2014";


    const dashboardProfilePhoto =
        String(
            dashboardUser?.profile_photo
            ??
            dashboardUser?.photo_url
            ??
            ""
        ).trim();




    const dateText =
        useMemo(
            () =>
                new Intl.DateTimeFormat(
                    "en-BD",
                    {
                        day:
                            "2-digit",

                        month:
                            "short",

                        year:
                            "numeric",
                    }
                ).format(
                    now
                ),
            [
                now,
            ]
        );


    const timeText =
        useMemo(
            () =>
                new Intl.DateTimeFormat(
                    "en-BD",
                    {
                        hour:
                            "2-digit",

                        minute:
                            "2-digit",
                    }
                ).format(
                    now
                ),
            [
                now,
            ]
        );


    useEffect(
        () => {

            const timer =
                window.setInterval(
                    () => {

                        setNow(
                            new Date()
                        );

                    },
                    30000
                );


            return () =>
                window.clearInterval(
                    timer
                );

        },
        []
    );


    useEffect(
        () => {

            let mounted =
                true;


            const load =
                async () => {

                    try {

                        const result =
                            await (window as any)
                                .api
                                ?.settings
                                ?.getAll();


                        const name =
                            String(
                                result
                                    ?.settings
                                    ?.["company.name"]
                                ??
                                ""
                            ).trim();


                        if (
                            mounted
                        ) {

                            setCompany(
                                name
                                ||
                                "Spectra"
                            );
                        }

                    }
                    catch (
                        error
                    ) {

                        console.error(
                            "DASHBOARD COMPANY LOAD ERROR",
                            error
                        );
                    }
                };


            const refresh =
                () => {

                    void load();
                };


            void load();


            window.addEventListener(
                "spectra:company-settings-updated",
                refresh
            );


            return () => {

                mounted =
                    false;


                window.removeEventListener(
                    "spectra:company-settings-updated",
                    refresh
                );
            };

        },
        []
    );


    const controlLink =
        (
            label:
                string,

            description:
                string,

            path:
                string,

            icon:
                ReactNode
        ) => (

            <Button
                onClick={
                    () =>
                        navigate(
                            path
                        )
                }
                sx={{
                    width:
                        "100%",

                    p:
                        1,

                    borderRadius:
                        "11px",

                    border:
                        "1px solid rgba(148,163,184,.11)",

                    background:
                        "rgba(255,255,255,.018)",

                    color:
                        "#F8FAFC",

                    textTransform:
                        "none",

                    justifyContent:
                        "flex-start",

                    textAlign:
                        "left",

                    "&:hover":
                        {
                            borderColor:
                                "rgba(255,122,26,.40)",

                            background:
                                "rgba(255,122,26,.05)",
                        },
                }}
            >

                <Stack
                    direction="row"
                    spacing={
                        .9
                    }
                    alignItems="flex-start"
                    sx={{
                        width:
                            "100%",
                    }}
                >

                    <Box
                        sx={{
                            color:
                                "#FF8A38",

                            display:
                                "grid",

                            placeItems:
                                "center",

                            "& svg":
                                {
                                    fontSize:
                                        18,
                                },
                        }}
                    >
                        {icon}
                    </Box>


                    <Box
                        sx={{
                            minWidth:
                                0,

                            flex:
                                1,
                        }}
                    >

                        <Typography
                            sx={{
                                fontSize:
                                    10.5,

                                fontWeight:
                                    850,
                            }}
                        >
                            {label}
                        </Typography>


                        <Typography
                            sx={{
                                mt:
                                    .15,

                                color:
                                    "#6D8094",

                                fontSize:
                                    8.5,
                            }}
                        >
                            {description}
                        </Typography>

                    </Box>


                    <ArrowForwardRounded
                        sx={{
                            color:
                                "#526477",

                            fontSize:
                                15,
                        }}
                    />

                </Stack>

            </Button>
        );


    return (

        <Box
            sx={{
                px:
                    {
                        xs:
                            1.2,

                        md:
                            1.7,
                    },

                pt:
                    1.3,

                pb:
                    4,

                maxWidth:
                    1680,

                mx:
                    "auto",

                color:
                    "#F8FAFC",
            }}
        >


            {/* ====================================================
                WELCOME HEADER
            ==================================================== */}

            <Paper
                elevation={
                    0
                }
                sx={{
                    ...glass,

                    position:
                        "relative",

                    p:
                        {
                            xs:
                                1.6,

                            md:
                                1.9,
                        },

                    borderColor:
                        "rgba(255,122,26,.22)",

                    boxShadow:
                        "0 18px 44px rgba(0,0,0,.24),inset 0 1px 0 rgba(255,255,255,.025)",
                }}
            >

                <Box
                    sx={{
                        position:
                            "absolute",

                        width:
                            300,

                        height:
                            300,

                        right:
                            -100,

                        top:
                            -190,

                        borderRadius:
                            "50%",

                        background:
                            "radial-gradient(circle,rgba(255,122,26,.19),rgba(255,122,26,0) 72%)",

                        pointerEvents:
                            "none",
                    }}
                />


                <Stack
                    direction={{
                        xs:
                            "column",

                        md:
                            "row",
                    }}
                    justifyContent="space-between"
                    alignItems={{
                        md:
                            "center",
                    }}
                    spacing={
                        1.2
                    }
                >

                    <Box>

                        <Stack
                            direction="row"
                            spacing={
                                .7
                            }
                            alignItems="flex-start"
                        >

                            <SpaceDashboardRounded
                                sx={{
                                    color:
                                        "#FF7A1A",

                                    fontSize:
                                        18,
                                }}
                            />


                            <Typography
                                sx={{
                                    color:
                                        "#8B9CAF",

                                    fontSize:
                                        9.6,

                                    fontWeight:
                                        850,

                                    letterSpacing:
                                        .8,

                                    textTransform:
                                        "uppercase",
                                }}
                            >
                                Executive Business Workspace
                            </Typography>

                        </Stack>


                        <Typography
                            sx={{
                                mt:
                                    .45,

                                fontSize:
                                    {
                                        xs:
                                            21,

                                        md:
                                            25,
                                    },

                                lineHeight:
                                    1.12,

                                fontWeight:
                                    900,
                            }}
                        >
                            Welcome back,{" "}

                            <Box
                                component="span"
                                sx={{
                                    color:
                                        "#FF7A1A",
                                }}
                            >
                                {displayName}
                            </Box>

                        </Typography>


                        <Typography
                            sx={{
                                mt:
                                    .45,

                                color:
                                    "#73869A",

                                fontSize:
                                    9.8,
                            }}
                        >
                            Fast access to daily operations, finance and business control.
                        </Typography>

                    </Box>


                    <Stack
                        direction={{
                            xs:
                                "column",

                            sm:
                                "row",
                        }}
                        spacing={
                            .8
                        }
                        alignItems={{
                            sm:
                                "center",
                        }}
                    >

                        {/* SPECTRA_DASHBOARD_USER_PROFILE_CARD_V3 */}

                        {/* SPECTRA_DAILY_QURAN_CARD_V1 */}
                        <DailyQuranVerseCard />

<Box
                            data-company={company}
                            className="spectra-dashboard-user-profile"
                            sx={{
                                minWidth: {
                                    xs:
                                        "100%",

                                    sm:
                                        455,
                                },

                                maxWidth:
                                    560,

                                px:
                                    1.25,

                                py:
                                    .85,

                                display:
                                    "flex",

                                alignItems:
                                    "center",

                                gap:
                                    1.15,

                                borderRadius:
                                    "14px",

                                border:
                                    "1px solid rgba(148,163,184,.15)",

                                background:
                                    "linear-gradient(135deg,rgba(255,255,255,.038),rgba(255,122,26,.028))",

                                boxShadow:
                                    "inset 0 1px 0 rgba(255,255,255,.025)",
                            }}
                        >

                            <Avatar
                                src={
                                    dashboardProfilePhoto
                                    ||
                                    undefined
                                }
                                sx={{
                                    width:
                                        60,

                                    height:
                                        60,

                                    flex:
                                        "0 0 60px",

                                    color:
                                        "#FFFFFF",

                                    fontSize:
                                        17,

                                    fontWeight:
                                        900,

                                    border:
                                        "2px solid rgba(255,122,26,.52)",

                                    background:
                                        "linear-gradient(135deg,#FF7A1A,#A94300)",

                                    boxShadow:
                                        "0 0 20px rgba(255,122,26,.17)",
                                }}
                            >
                                {
                                    dashboardInitials
                                    ||
                                    "U"
                                }
                            </Avatar>


                            <Box
                                sx={{
                                    minWidth:
                                        0,

                                    flex:
                                        1,
                                }}
                            >

                                <Stack className="spectra-dashboard-profile-name-role"
                                    direction="column"
                                    spacing={.7}
                                    alignItems="flex-start"
                                    useFlexGap
                                    flexWrap="wrap"
                                >

                                    <Typography
                                        sx={{
                                            color:
                                                "#F8FAFC",

                                            fontSize:
                                                12.8,

                                            lineHeight:
                                                1.15,

                                            fontWeight:
                                                900,

                                            overflow:
                                                "hidden",

                                            textOverflow:
                                                "ellipsis",

                                            whiteSpace:
                                                "nowrap",
                                        }}
                                    >
                                        {displayName}
                                    </Typography>


                                    <Box
                                        component="span"
                                        sx={{
                                            px:
                                                .75,

                                            py:
                                                .24,

                                            borderRadius:
                                                "999px",

                                            color:
                                                "#FFAE76",

                                            fontSize:
                                                8.3,

                                            lineHeight:
                                                1.25,

                                            fontWeight:
                                                900,

                                            border:
                                                "1px solid rgba(255,122,26,.28)",

                                            background:
                                                "rgba(255,122,26,.08)",
                                        }}
                                    >
                                        {dashboardRole}
                                    </Box>

                                </Stack>


                                <Typography
                                    sx={{
                                        mt:
                                            .28,

                                        color:
                                            "#A2B0BF",

                                        fontSize:
                                            9.6,

                                        fontWeight:
                                            800,

                                        overflow:
                                            "hidden",

                                        textOverflow:
                                            "ellipsis",

                                        whiteSpace:
                                            "nowrap",
                                    }}
                                >
                                    {dashboardDesignation}
                                </Typography>


                                <Box className="spectra-dashboard-profile-contact"
                                    sx={{
                                        mt:
                                            .5,

                                        display:
                                            "grid",

                                        gridTemplateColumns:
                                            {
                                                xs:
                                                    "1fr",

                                                md:
                                                    "auto minmax(0,1fr)",
                                            },

                                        columnGap:
                                            1.35,

                                        rowGap:
                                            .15,

                                        minWidth:
                                            0,
                                    }}
                                >

                                    <Typography
                                        sx={{
                                            color:
                                                "#72869B",

                                            fontSize:
                                                8.55,

                                            fontWeight:
                                                700,

                                            whiteSpace:
                                                "nowrap",
                                        }}
                                    >
                                        Mobile Number:{" "}

                                        <Box
                                            component="span"
                                            sx={{
                                                color:
                                                    "#D2DCE6",

                                                fontWeight:
                                                    850,
                                            }}
                                        >
                                            {dashboardMobile}
                                        </Box>
                                    </Typography>


                                    <Typography
                                        sx={{
                                            minWidth:
                                                0,

                                            color:
                                                "#72869B",

                                            fontSize:
                                                8.55,

                                            fontWeight:
                                                700,

                                            overflow:
                                                "hidden",

                                            textOverflow:
                                                "ellipsis",

                                            whiteSpace:
                                                "nowrap",
                                        }}
                                    >
                                        E-mail ID:{" "}

                                        <Box
                                            component="span"
                                            sx={{
                                                color:
                                                    "#D2DCE6",

                                                fontWeight:
                                                    850,
                                            }}
                                        >
                                            {dashboardEmail}
                                        </Box>
                                    </Typography>

                                </Box>

                            </Box>

                        </Box>


                        <Box
                            sx={{display:"none",
                                px:
                                    1.25,

                                py:
                                    .72,

                                borderRadius:
                                    "10px",

                                border:
                                    "1px solid rgba(148,163,184,.13)",

                                background:
                                    "rgba(255,255,255,.025)",

                                minWidth:
                                    158,
                            }}
                        >

                            <Typography
                                sx={{
                                    fontSize:
                                        9.8,

                                    fontWeight:
                                        800,

                                    textAlign:
                                        "center",
                                }}
                            >
                                {dateText} | {timeText}
                            </Typography>

                        </Box>

                    </Stack>

                </Stack>

            </Paper>


            {/* ====================================================
                LIVE KPI CARDS
            ==================================================== */}

            {
                canShowDashboardWidget(
                    dashboardRole,
                    "datetime"
                )
                &&
                <ExecutiveDateTimePanel />
            }


            {
                canShowDashboardWidget(
                    dashboardRole,
                    "kpi"
                )
                &&
                <DashboardKpiStrip />
            }


            {/* ====================================================
                PRAYER + CLOCK + CALENDARS
            ==================================================== */}

            {
                canShowDashboardWidget(
                    dashboardRole,
                    "insights"
                )
                &&
                <DashboardInsights />
            }


            {
                canShowDashboardWidget(
                    dashboardRole,
                    "quickActions"
                )
                &&
                <QuickActionsPanel
                    role={
                        dashboardRole
                    }
                />
            }


            {
                canShowDashboardWidget(
                    dashboardRole,
                    "customerPerformance"
                )
                &&
                <CustomerPerformanceCard />
            }




            {/* ====================================================
                APPROVAL / CONTROL
            ==================================================== */}

            <Box
                sx={{
                    mt:
                        1,

                    display:
                        "grid",

                    gridTemplateColumns:
                        {
                            xs:
                                "1fr",

                            lg:
                                "minmax(0,1fr) 320px",
                        },

                    gap:
                        1,
                }}
            >

                <Paper className="spectra-approval-compact-final"
                    elevation={
                        0
                    }
                    sx={{
                        ...glass,

                        borderColor:
                            "rgba(255,122,26,.30)",

                        boxShadow:
                            "0 18px 45px rgba(0,0,0,.24),0 0 28px rgba(255,122,26,.05)",
                    }}
                >

                    <Box
                        sx={{
                            px:
                                1.6,

                            py:
                                1.2,

                            display:
                                "flex",

                            alignItems:
                                "center",

                            gap:
                                .8,

                            borderBottom:
                                "1px solid rgba(255,122,26,.14)",

                            background:
                                "linear-gradient(90deg,rgba(255,122,26,.08),rgba(255,122,26,.015))",
                        }}
                    >

                        <Box
                            sx={{
                                width:
                                    32,

                                height:
                                    32,

                                borderRadius:
                                    "10px",

                                display:
                                    "grid",

                                placeItems:
                                    "center",

                                color:
                                    "#FF8A38",

                                background:
                                    "rgba(255,122,26,.10)",

                                border:
                                    "1px solid rgba(255,122,26,.23)",
                            }}
                        >

                            <CheckCircleRounded
                                sx={{
                                    fontSize:
                                        18,
                                }}
                            />

                        </Box>


                        <Box>

                            <Typography
                                sx={{
                                    fontSize:
                                        12.4,

                                    fontWeight:
                                        900,
                                }}
                            >
                                Approval & Control
                            </Typography>


                            <Typography
                                sx={{
                                    mt:
                                        .1,

                                    color:
                                        "#7C8DA0",

                                    fontSize:
                                        8.8,
                                }}
                            >
                                Review sensitive actions and business controls
                            </Typography>

                        </Box>

                    </Box>


                    <Box
                        sx={{
                            p:
                                1.35,
                        }}
                    >

                        <Box
                            sx={{
                                p:
                                    1.2,

                                borderRadius:
                                    "13px",

                                border:
                                    "1px solid rgba(255,122,26,.18)",

                                background:
                                    "linear-gradient(145deg,rgba(255,122,26,.07),rgba(255,255,255,.015))",
                            }}
                        >

                            <Stack
                                direction="row"
                                spacing={
                                    .9
                                }
                                alignItems="flex-start"
                            >

                                <RuleRounded
                                    sx={{
                                        color:
                                            "#FF8A38",

                                        fontSize:
                                            20,
                                    }}
                                />


                                <Box>

                                    <Typography
                                        sx={{
                                            color:
                                                "#FF9A52",

                                            fontSize:
                                                9.2,

                                            fontWeight:
                                                900,

                                            textTransform:
                                                "uppercase",
                                        }}
                                    >
                                        Approval Center
                                    </Typography>


                                    <Typography
                                        sx={{
                                            mt:
                                                .2,

                                            color:
                                                "#E8EEF5",

                                            fontSize:
                                                10,
                                        }}
                                    >
                                        Use the verified approval workspace for controlled actions.
                                    </Typography>

                                </Box>

                            </Stack>


                            <Button
                                fullWidth
                                onClick={
                                    () =>
                                        navigate(
                                            "/approvals"
                                        )
                                }
                                endIcon={
                                    <ArrowForwardRounded />
                                }
                                sx={{
                                    mt:
                                        1,

                                    py:
                                        .75,

                                    borderRadius:
                                        "10px",

                                    color:
                                        "#FFF7ED",

                                    fontSize:
                                        9.5,

                                    fontWeight:
                                        900,

                                    textTransform:
                                        "none",

                                    border:
                                        "1px solid rgba(255,122,26,.28)",

                                    background:
                                        "linear-gradient(135deg,rgba(255,122,26,.17),rgba(255,122,26,.05))",
                                }}
                            >
                                Open Approval Center
                            </Button>

                        </Box>


                        <Divider
                            sx={{
                                my:
                                    1.1,

                                borderColor:
                                    "rgba(148,163,184,.10)",
                            }}
                        />


                        <Stack
                            spacing={
                                .65
                            }
                        >


                            {
                                controlLink(
                                    "Activity Audit",
                                    "Login and business activity review",
                                    "/audit-center",
                                    <RuleRounded />
                                )
                            }


                            {
                                controlLink(
                                    "Settings",
                                    "Company profile and system configuration",
                                    "/settings",
                                    <SettingsRounded />
                                )
                            }

                        </Stack>

                    </Box>

                </Paper>

</Box>


            {/* FOOTER */}

            <Paper
                elevation={
                    0
                }
                sx={{
                    ...glass,

                    mt:
                        1,

                    px:
                        1.5,

                    py:
                        1,

                    background:
                        "linear-gradient(90deg,rgba(12,22,34,.98),rgba(8,16,27,.98),rgba(255,122,26,.035))",
                }}
            >

                <Stack
                    direction={{
                        xs:
                            "column",

                        md:
                            "row",
                    }}
                    spacing={
                        .8
                    }
                    justifyContent="space-between"
                    alignItems={{
                        md:
                            "center",
                    }}
                >

                    <Stack
                        direction="row"
                        spacing={
                            .8
                        }
                        alignItems="flex-start"
                    >

                        <AutoAwesomeRounded
                            sx={{
                                color:
                                    "#FF7A1A",

                                fontSize:
                                    17,
                            }}
                        />


                        <Typography
                            sx={{
                                color:
                                    "#7F91A4",

                                fontSize:
                                    9.2,
                            }}
                        >
                            Spectra Executive Dashboard - Professional Business Workspace
                        </Typography>

                    </Stack>


                    <Stack
                        direction="row"
                        spacing={
                            .6
                        }
                    >

                        <Chip
                            size="small"
                            label="Live Business"
                            sx={{
                                height:
                                    24,

                                color:
                                    "#AAB8C6",

                                fontSize:
                                    8.5,

                                background:
                                    "rgba(255,255,255,.025)",

                                border:
                                    "1px solid rgba(148,163,184,.10)",
                            }}
                        />


                        <Chip
                            size="small"
                            label="Business Control"
                            sx={{
                                height:
                                    24,

                                color:
                                    "#FF9A52",

                                fontSize:
                                    8.5,

                                background:
                                    "rgba(255,122,26,.055)",

                                border:
                                    "1px solid rgba(255,122,26,.15)",
                            }}
                        />

                    </Stack>

                </Stack>

            </Paper>

        </Box>
    );
}





