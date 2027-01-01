import {
    Box,
    Typography,
    TextField,
    InputAdornment,
    Avatar,
    IconButton,
    Badge,
} from "@mui/material";

import {
    Search,
    NotificationsNone,
    WbSunnyOutlined,
} from "@mui/icons-material";

export default function DashboardHeader() {

    const today = new Date().toLocaleDateString(
        "en-GB",
        {
            weekday: "long",
            day: "2-digit",
            month: "long",
            year: "numeric",
        }
    );

    return (

        <Box
            sx={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 3,
                mb: 1,
            }}
        >

            <Box>

                <Typography
                    sx={{
                        color: "text.primary",
                        fontSize: 34,
                        fontWeight: 800,
                        lineHeight: 1,
                    }}
                >
                    Dashboard
                </Typography>

                <Typography
                    sx={{
                        mt: .8,
                        color: "text.secondary",
                        fontSize: 15,
                    }}
                >
                    {today}
                </Typography>

            </Box>


            <Box
                sx={{
                    display: "flex",
                    alignItems: "center",
                    gap: 2,
                }}
            >

                <TextField
                    placeholder="Search..."
                    size="small"
                    sx={{
                        width: 320,

                        "& .MuiOutlinedInput-root": {

                            borderRadius: "16px",

                            backgroundColor: "background.paper",

                            color: "text.primary",

                            "& fieldset": {
                                borderColor: "rgba(255,255,255,.08)",
                            },

                            "&:hover fieldset": {
                                borderColor: "primary.main",
                            },

                            "&.Mui-focused fieldset": {
                                borderColor: "primary.main",
                            },

                        },

                        input: {
                            color: "text.primary",
                        },

                    }}

                    InputProps={{
                        startAdornment: (
                            <InputAdornment position="start">

                                <Search
                                    sx={{
                                        color: "text.secondary",
                                    }}
                                />

                            </InputAdornment>
                        ),
                    }}

                />


                <IconButton
                    sx={{
                        color: "text.primary",
                    }}
                >
                    <WbSunnyOutlined />
                </IconButton>


                <IconButton
                    sx={{
                        color: "text.primary",
                    }}
                >

                    <Badge
                        badgeContent={5}
                        color="warning"
                    >

                        <NotificationsNone />

                    </Badge>

                </IconButton>


                <Avatar
                    sx={{
                        width: 44,
                        height: 44,
                        bgcolor: "primary.main",
                        fontWeight: 700,
                    }}
                >
                    S
                </Avatar>


            </Box>

        </Box>

    );

}
