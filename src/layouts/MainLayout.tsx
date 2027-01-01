import {
    Outlet
} from "react-router-dom";

import {
    Box,
    Button,
    Typography
} from "@mui/material";

import {
    useAuth
} from "../auth/AuthContext";


export default function MainLayout() {

    const {
        user,
        logout
    } = useAuth();

    return (

        <Box
            sx={{
                minHeight: "100vh",
                background: "#17191B",
                color: "#fff"
            }}
        >

            <Box
                sx={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    px: 3,
                    py: 2,
                    borderBottom:
                        "1px solid #333"
                }}
            >

                <Box>

                    <Typography
                        variant="h6"
                        fontWeight={700}
                    >
                        Spectra ERP
                    </Typography>

                    <Typography
                        variant="body2"
                        sx={{
                            color: "#aaa"
                        }}
                    >
                        {user?.full_name ||
                            user?.username}
                    </Typography>

                </Box>

                <Button
                    variant="outlined"
                    color="inherit"
                    onClick={logout}
                >
                    Logout
                </Button>

            </Box>

            <Box
                sx={{
                    p: 3
                }}
            >

                <Outlet />

            </Box>

        </Box>

    );

}