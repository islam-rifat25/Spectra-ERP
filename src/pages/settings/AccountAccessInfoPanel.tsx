import { useState } from "react";
import {
    Box,
    Typography,
} from "@mui/material";

import {
    useAuth,
} from "../../auth/AuthContext";


function formatAccountDate(
    value: unknown
): string {

    const raw =
        String(
            value ?? ""
        ).trim();

    if (!raw) {
        return "\u2014";
    }

    const normalized =
        raw.includes("T")
            ? raw
            : raw.replace(
                " ",
                "T"
            );

    const date =
        new Date(
            normalized
        );

    if (
        Number.isNaN(
            date.getTime()
        )
    ) {
        return raw;
    }

    return new Intl.DateTimeFormat(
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
        date
    );
}


export default function AccountAccessInfoPanel() {

    const {
        user,
    } =
        useAuth();

    const account =
        user as any;


    const roleName =
        String(
            account?.role_name
            ??
            ""
        ).trim();


    const accessRole =
        roleName
        ||
        (
            Number(
                account?.role_id
                ??
                0
            ) === 1
                ? "Super Admin"
                : "User"
        );


    const designation =
        String(
            account?.designation
            ??
            ""
        ).trim()
        ||
        "Not assigned";


    const userId =
        account?.id !== undefined
        &&
        account?.id !== null
            ? String(
                account.id
            )
            : "\u2014";


    const isActive =
        Number(
            account?.is_active
            ??
            0
        ) === 1;


    const accountStatus =
        isActive
            ? "Active"
            : "Inactive";


    const createdAt =
        formatAccountDate(
            account?.created_at
        );


    const rows =
        [
            {
                label:
                    "Designation",

                value:
                    designation,

                type:
                    "text",
            },

            {
                label:
                    "Access Role",

                value:
                    accessRole,

                type:
                    "role",
            },

            {
                label:
                    "User ID",

                value:
                    userId,

                type:
                    "text",
            },

            {
                label:
                    "Account Status",

                value:
                    accountStatus,

                type:
                    "status",
            },

            {
                label:
                    "Account Created",

                value:
                    createdAt,

                type:
                    "text",
            },
        ];


    return (

        <Box
            className="spectra-account-access-info"
            sx={{
                mt:
                    2.25,

                width:
                    "100%",

                borderRadius:
                    "16px",

                border:
                    "1px solid rgba(148,163,184,.14)",

                background:
                    "linear-gradient(135deg,rgba(255,255,255,.025),rgba(255,122,26,.015))",

                overflow:
                    "hidden",

                boxShadow:
                    "inset 0 1px 0 rgba(255,255,255,.025)",
            }}
        >

            {/* SPECTRA_ACCOUNT_ACCESS_INFO_V1 */}

            <Box
                sx={{
                    px:
                        {
                            xs:
                                1.5,

                            md:
                                2,
                        },

                    py:
                        1.45,

                    borderBottom:
                        "1px solid rgba(148,163,184,.11)",

                    background:
                        "rgba(255,255,255,.018)",
                }}
            >

                <Typography
                    sx={{
                        color:
                            "#F8FAFC",

                        fontSize:
                            14,

                        lineHeight:
                            1.25,

                        fontWeight:
                            900,

                        letterSpacing:
                            .1,
                    }}
                >
                    Account & Access Information
                </Typography>


                <Typography
                    sx={{
                        mt:
                            .38,

                        color:
                            "#7F92A6",

                        fontSize:
                            9.7,

                        lineHeight:
                            1.45,

                        fontWeight:
                            650,
                    }}
                >
                    System-managed identity, role and account status information.
                </Typography>

            </Box>


            <Box>

                {
                    rows.map(
                        (
                            row,
                            index
                        ) => (

                            <Box
                                key={
                                    row.label
                                }
                                sx={{
                                    display:
                                        "grid",

                                    gridTemplateColumns:
                                        {
                                            xs:
                                                "1fr",

                                            sm:
                                                "210px minmax(0,1fr)",
                                        },

                                    alignItems:
                                        "center",

                                    minHeight:
                                        52,

                                    borderTop:
                                        index === 0
                                            ? "none"
                                            : "1px solid rgba(148,163,184,.09)",

                                    transition:
                                        "background .15s ease",

                                    "&:hover":
                                        {
                                            background:
                                                "rgba(255,255,255,.018)",
                                        },
                                }}
                            >

                                <Box
                                    sx={{
                                        px:
                                            {
                                                xs:
                                                    1.5,

                                                md:
                                                    2,
                                            },

                                        py:
                                            {
                                                xs:
                                                    .75,

                                                sm:
                                                    1,
                                            },

                                        height:
                                            "100%",

                                        display:
                                            "flex",

                                        alignItems:
                                            "center",

                                        borderRight:
                                            {
                                                xs:
                                                    "none",

                                                sm:
                                                    "1px solid rgba(148,163,184,.09)",
                                            },

                                        background:
                                            "rgba(255,255,255,.008)",
                                    }}
                                >

                                    <Typography
                                        sx={{
                                            color:
                                                "#8295A9",

                                            fontSize:
                                                10,

                                            fontWeight:
                                                800,

                                            letterSpacing:
                                                .15,
                                        }}
                                    >
                                        {
                                            row.label
                                        }
                                    </Typography>

                                </Box>


                                <Box
                                    sx={{
                                        px:
                                            {
                                                xs:
                                                    1.5,

                                                md:
                                                    2,
                                            },

                                        py:
                                            {
                                                xs:
                                                    .25,

                                                sm:
                                                    1,
                                            },

                                        minWidth:
                                            0,
                                    }}
                                >

                                    {
                                        row.type ===
                                        "role"
                                            ? (

                                                <Box
                                                    component="span"
                                                    sx={{
                                                        display:
                                                            "inline-flex",

                                                        alignItems:
                                                            "center",

                                                        minHeight:
                                                            27,

                                                        px:
                                                            1.05,

                                                        borderRadius:
                                                            "999px",

                                                        color:
                                                            "#FFB37D",

                                                        fontSize:
                                                            10.2,

                                                        lineHeight:
                                                            1,

                                                        fontWeight:
                                                            900,

                                                        letterSpacing:
                                                            .25,

                                                        border:
                                                            "1px solid rgba(255,122,26,.30)",

                                                        background:
                                                            "rgba(255,122,26,.085)",
                                                    }}
                                                >
                                                    {
                                                        row.value
                                                    }
                                                </Box>

                                            )

                                            : row.type ===
                                              "status"
                                                ? (

                                                    <Box
                                                        component="span"
                                                        sx={{
                                                            display:
                                                                "inline-flex",

                                                            alignItems:
                                                                "center",

                                                            gap:
                                                                .65,

                                                            minHeight:
                                                                27,

                                                            px:
                                                                1,

                                                            borderRadius:
                                                                "999px",

                                                            color:
                                                                isActive
                                                                    ? "#A7F3D0"
                                                                    : "#FCA5A5",

                                                            fontSize:
                                                                10.2,

                                                            fontWeight:
                                                                900,

                                                            border:
                                                                isActive
                                                                    ? "1px solid rgba(52,211,153,.25)"
                                                                    : "1px solid rgba(248,113,113,.25)",

                                                            background:
                                                                isActive
                                                                    ? "rgba(52,211,153,.07)"
                                                                    : "rgba(248,113,113,.07)",
                                                        }}
                                                    >

                                                        <Box
                                                            component="span"
                                                            sx={{
                                                                width:
                                                                    6,

                                                                height:
                                                                    6,

                                                                borderRadius:
                                                                    "50%",

                                                                background:
                                                                    isActive
                                                                        ? "#34D399"
                                                                        : "#F87171",

                                                                boxShadow:
                                                                    isActive
                                                                        ? "0 0 8px rgba(52,211,153,.45)"
                                                                        : "0 0 8px rgba(248,113,113,.35)",
                                                            }}
                                                        />

                                                        {
                                                            row.value
                                                        }

                                                    </Box>

                                                )

                                                : (

                                                    <Typography
                                                        sx={{
                                                            color:
                                                                row.value ===
                                                                "Not assigned"
                                                                    ? "#8FA1B3"
                                                                    : "#E7EDF3",

                                                            fontSize:
                                                                11.3,

                                                            lineHeight:
                                                                1.35,

                                                            fontWeight:
                                                                850,

                                                            overflow:
                                                                "hidden",

                                                            textOverflow:
                                                                "ellipsis",

                                                            whiteSpace:
                                                                "nowrap",
                                                        }}
                                                    >
                                                        {
                                                            row.value
                                                        }
                                                    </Typography>

                                                )
                                    }

                                </Box>

                            </Box>

                        )
                    )
                }

            </Box>

        </Box>
    );
}
