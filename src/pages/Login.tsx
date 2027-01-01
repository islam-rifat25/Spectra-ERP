import {
    FormEvent,
    useState
} from "react";

import {
    Alert,
    Box,
    Button,
    Paper,
    TextField,
    Typography
} from "@mui/material";

import {
    useAuth
} from "../auth/AuthContext";

export default function Login() {

    const {
        login
    } = useAuth();

    const [username, setUsername] =
        useState("");

    const [password, setPassword] =
        useState("");

    const [loading, setLoading] =
        useState(false);

    const [error, setError] =
        useState("");

    const handleSubmit = async (
        event: FormEvent<HTMLFormElement>
    ) => {

        event.preventDefault();

        setError("");
        setLoading(true);

        try {

            const result =
                await login(
                    username.trim(),
                    password
                );

            if (!result.success) {

                setError(
                    result.message ||
                    "Invalid username or password."
                );

            }

        } catch (error) {

            console.error(
                "LOGIN ERROR",
                error
            );

            setError(
                "Unable to login. Please try again."
            );

        } finally {

            setLoading(false);

        }

    };

    return (
        <Box
            sx={{
                minHeight: "100vh",
                background: "#17191B",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                p: 3
            }}
        >

            <Paper
                elevation={10}
                sx={{
                    width: "100%",
                    maxWidth: 420,
                    p: 4,
                    background: "#24272A",
                    color: "#fff",
                    borderRadius: 3
                }}
            >

                <Typography
                    variant="h4"
                    fontWeight={700}
                    mb={1}
                >
                    Spectra ERP
                </Typography>

                <Typography
                    variant="body2"
                    sx={{
                        color: "#aaa",
                        mb: 3
                    }}
                >
                    Sign in to continue
                </Typography>

                {error && (
                    <Alert
                        severity="error"
                        sx={{ mb: 2 }}
                    >
                        {error}
                    </Alert>
                )}

                <Box
                    component="form"
                    onSubmit={handleSubmit}
                >

                    <TextField
                        fullWidth
                        label="Username"
                        value={username}
                        onChange={(event) =>
                            setUsername(
                                event.target.value
                            )
                        }
                        margin="normal"
                        autoComplete="username"
                        autoFocus
                    />

                    <TextField
                        fullWidth
                        label="Password"
                        type="password"
                        value={password}
                        onChange={(event) =>
                            setPassword(
                                event.target.value
                            )
                        }
                        margin="normal"
                        autoComplete="current-password"
                    />

                    <Button
                        fullWidth
                        type="submit"
                        variant="contained"
                        size="large"
                        disabled={
                            loading ||
                            !username.trim() ||
                            !password
                        }
                        sx={{
                            mt: 3,
                            py: 1.4
                        }}
                    >
                        {loading
                            ? "Signing in..."
                            : "Sign In"}
                    </Button>

                </Box>

            </Paper>

        </Box>
    );

}