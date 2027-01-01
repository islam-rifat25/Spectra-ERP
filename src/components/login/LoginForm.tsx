import {
    useState,
} from "react";

import type {
    FormEvent,
} from "react";

import {
    Box,
    Button,
    Checkbox,
    CircularProgress,
    FormControlLabel,
    IconButton,
    InputAdornment,
    Link,
    TextField,
} from "@mui/material";

import {
    PersonOutline,
    LockOutlined,
    Visibility,
    VisibilityOff,
    PersonAddAltOutlined,
} from "@mui/icons-material";

import {
    useNavigate,
} from "react-router-dom";

import toast from "react-hot-toast";

import {
    useAuth,
} from "../../auth/AuthContext";


export default function LoginForm() {

    const navigate =
        useNavigate();

    const { login } =
        useAuth();

    const [
        username,
        setUsername,
    ] = useState("");

    const [
        password,
        setPassword,
    ] = useState("");

    const [
        loading,
        setLoading,
    ] = useState(false);

    const [
        showPassword,
        setShowPassword,
    ] = useState(false);


    const handleLogin =
        async () => {

            if (
                !username.trim() ||
                !password.trim()
            ) {

                toast.error(
                    "Username and Password are required."
                );

                return;
            }


            try {

                setLoading(true);

                const result =
                    await login(
                        username,
                        password
                    );


                if (result.success) {

                    toast.success(
                        "Login Successful"
                    );

                    navigate("/");

                } else {

                    toast.error(
                        result.message ||
                        "Login Failed"
                    );
                }


            } catch (err: any) {

                console.error(err);

                toast.error(
                    err?.message ||
                    "Login Failed"
                );

            } finally {

                setLoading(false);
            }
        };


    const handleSubmit = (
        event:
            FormEvent<HTMLFormElement>
    ) => {

        event.preventDefault();

        if (!loading) {

            void handleLogin();
        }
    };


    return (

        <Box
            component="form"
            className="spectra-login-form"
            onSubmit={handleSubmit}
        >

            <TextField
                fullWidth
                autoFocus
                autoComplete="username"
                placeholder="Username"
                value={username}
                onChange={(event) =>
                    setUsername(
                        event.target.value
                    )
                }
                className="spectra-login-input"
                InputProps={{
                    startAdornment: (
                        <InputAdornment position="start">
                            <PersonOutline className="spectra-login-input-icon" />
                        </InputAdornment>
                    ),
                }}
            />


            <TextField
                fullWidth
                autoComplete="current-password"
                placeholder="Password"
                type={
                    showPassword
                        ? "text"
                        : "password"
                }
                value={password}
                onChange={(event) =>
                    setPassword(
                        event.target.value
                    )
                }
                className="spectra-login-input"
                InputProps={{

                    startAdornment: (
                        <InputAdornment position="start">
                            <LockOutlined className="spectra-login-input-icon" />
                        </InputAdornment>
                    ),

                    endAdornment: (
                        <InputAdornment position="end">

                            <IconButton
                                type="button"
                                onClick={() =>
                                    setShowPassword(
                                        (current) =>
                                            !current
                                    )
                                }
                                className="spectra-password-toggle"
                            >
                                {
                                    showPassword
                                        ? <VisibilityOff />
                                        : <Visibility />
                                }
                            </IconButton>

                        </InputAdornment>
                    ),
                }}
            />


            <Box className="spectra-login-options">

                <FormControlLabel
                    className="spectra-remember"
                    control={
                        <Checkbox className="spectra-login-checkbox" />
                    }
                    label="Remember me"
                />


                <Link
                    component="button"
                    type="button"
                    underline="none"
                    className="spectra-forgot-password"
                >
                    Forgot Password?
                </Link>

            </Box>


            <Button
                fullWidth
                type="submit"
                variant="contained"
                disabled={loading}
                className="spectra-login-button"
            >
                {
                    loading
                        ? (
                            <CircularProgress
                                size={23}
                                className="spectra-login-loader"
                            />
                        )
                        : "LOGIN"
                }
            </Button>


            <Button
                fullWidth
                type="button"
                variant="outlined"
                startIcon={
                    <PersonAddAltOutlined />
                }
                className="spectra-signup-button"
                onClick={() =>
                    navigate("/signup")
                }
            >
                SIGN UP
            </Button>

        </Box>
    );
}