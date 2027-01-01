import {
    useEffect,
    useMemo,
    useState,
} from "react";

import {
    Avatar,
    Box,
    Paper,
    Typography,
    Button,
} from "@mui/material";

import {
    LockOutlined,
} from "@mui/icons-material";

import {
    useAuth,
} from "../../../auth/AuthContext";

import "../../../styles/dashboard-user-card.css";


export default function UserWelcomeCard() {

    const { user } =
        useAuth();


    const [
        approvalCount,
        setApprovalCount,
    ] =
        useState(0);


    const displayName =
        user?.full_name?.trim() ||
        user?.username ||
        "User";


    const designation =
        user?.designation?.trim() ||
        user?.role_name?.trim() ||
        "User";


    const isSuperAdmin =
        Number(
            user?.role_id
        ) === 1;


    const initials =
        useMemo(
            () =>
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
                    .join(""),
            [displayName]
        );


    useEffect(() => {

        let mounted =
            true;


        const load =
            async () => {

                if (!isSuperAdmin) {

                    if (mounted) {
                        setApprovalCount(0);
                    }

                    return;
                }


                try {

                    const result =
                        await window.api.auth
                            .approvalCount();


                    if (!mounted) {
                        return;
                    }


                    setApprovalCount(
                        Number(
                            result?.count ??
                            0
                        )
                    );

                } catch (error) {

                    console.error(
                        "USER CARD APPROVAL LOAD ERROR",
                        error
                    );


                    if (mounted) {
                        setApprovalCount(0);
                    }
                }
            };


        void load();


        const timer =
            window.setInterval(
                () => {
                    void load();
                },
                10000
            );


        return () => {

            mounted = false;

            window.clearInterval(
                timer
            );
        };

    }, [isSuperAdmin]);


    const pendingText =
        approvalCount > 0
            ? `You have ${approvalCount} pending approval${approvalCount === 1 ? "" : "s"}`
            : "You have no pending approvals";


    return (

        <Box className="spectra-user-card-slot">

            <Paper
                elevation={0}
                className="spectra-user-card-compact"
            >

                <Box className="spectra-user-card-top">


                    <Box className="spectra-user-card-identity">

                        <Typography className="spectra-user-card-welcome">
                            Welcome Back
                        </Typography>


                        <Typography className="spectra-user-card-name">
                            {displayName}
                        </Typography>


                        <Typography className="spectra-user-card-designation">
                            {designation}
                        </Typography>

                    </Box>


                    <Avatar
                        className="spectra-user-card-avatar"
                        src={user?.profile_photo || undefined}
                    >
                        {initials || "U"}
                    </Avatar>

                </Box>


                <Box className="spectra-user-card-bottom">


                    <Typography className="spectra-user-card-pending">
                        {pendingText}
                    </Typography>


                    <Box
                        sx={{
                            display:"flex",
                            gap:1,
                            alignItems:"center",
                        }}
                    >

                        <Button
                            size="small"
                            variant="outlined"
                            sx={{
                                borderColor:"#ff7a00",
                                color:"#ff7a00",
                                fontWeight:800,
                                textTransform:"none",
                            }}
                        >
                            Dashboard
                        </Button>


                        {
                            isSuperAdmin &&
                            <Button
                                size="small"
                                variant="contained"
                                sx={{
                                    background:"#ff7a00",
                                    fontWeight:800,
                                    textTransform:"none",
                                }}
                            >
                                Approval Center
                            </Button>
                        }


                        <Box className="spectra-user-card-lock">

                            <LockOutlined />

                        </Box>

                    </Box>

                </Box>

            </Paper>

        </Box>
    );
}