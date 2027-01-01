import {
    useState,
} from "react";

import {
    Alert,
    Box,
    Button,
    Card,
    CardContent,
    CircularProgress,
    IconButton,
    InputAdornment,
    TextField,
    Typography,
} from "@mui/material";

import {
    ArrowBackRounded,
    EmailOutlined,
    LockOutlined,
    PersonOutline,
    PhoneOutlined,
    Visibility,
    VisibilityOff,
} from "@mui/icons-material";

import {
    useNavigate,
} from "react-router-dom";

import Logo from "../../components/login/Logo";

import "../../styles/login.css";
import "../../styles/signup.css";


export default function SignupPage() {

    const navigate =
        useNavigate();

    const [fullName, setFullName] =
        useState("");

    const [username, setUsername] =
        useState("");

    const [email, setEmail] =
        useState("");

    const [phone, setPhone] =
        useState("");

    const [password, setPassword] =
        useState("");

    const [
        confirmPassword,
        setConfirmPassword,
    ] = useState("");

    const [
        showPassword,
        setShowPassword,
    ] = useState(false);

    const [loading, setLoading] =
        useState(false);

    const [error, setError] =
        useState("");

    const [success, setSuccess] =
        useState("");


    const handleSignup =
        async () => {

            setError("");
            setSuccess("");


            if (
                !fullName.trim() ||
                !username.trim() ||
                !password
            ) {

                setError(
                    "Full Name, Username and Password are required."
                );

                return;
            }


            if (
                password !==
                confirmPassword
            ) {

                setError(
                    "Password and Confirm Password do not match."
                );

                return;
            }


            if (
                password.length < 8
            ) {

                setError(
                    "Password must be at least 8 characters."
                );

                return;
            }


            try {

                setLoading(true);


                const result =
                    await window.api.auth.signup({

                        full_name:
                            fullName.trim(),

                        username:
                            username.trim(),

                        email:
                            email.trim() ||
                            undefined,

                        phone:
                            phone.trim() ||
                            undefined,

                        password,
                    });


                if (!result?.success) {

                    setError(
                        result?.message ||
                        "Account could not be created."
                    );

                    return;
                }


                setSuccess(
                    result.message ||
                    "Account created. Please wait for Super Admin approval."
                );

                setPassword("");
                setConfirmPassword("");


            } catch (err: any) {

                console.error(err);

                setError(
                    err?.message ||
                    "Account could not be created."
                );

            } finally {

                setLoading(false);
            }
        };


    return (

        <Box className="spectra-signup-page">

            <Card
                elevation={0}
                className="spectra-signup-card"
            >

                <CardContent className="spectra-signup-content">

                    <Logo />


                    <Box className="spectra-signup-header">

                        <Typography className="spectra-signup-title">
                            Create New Account
                        </Typography>

                        <Typography className="spectra-signup-subtitle">
                            Create your Spectra ERP ID. Role and Designation will be assigned after the approval.
                        </Typography>

                    </Box>


                    {error && (
                        <Alert severity="error">
                            {error}
                        </Alert>
                    )}


                    {success && (
                        <Alert severity="success">
                            {success}
                        </Alert>
                    )}


                    <Box className="spectra-signup-grid">

                        <TextField
                            fullWidth
                            placeholder="Full Name"
                            value={fullName}
                            onChange={(event) =>
                                setFullName(
                                    event.target.value
                                )
                            }
                            className="spectra-login-input"
                            InputProps={{
                                startAdornment: (
                                    <InputAdornment position="start">
                                        <PersonOutline />
                                    </InputAdornment>
                                ),
                            }}
                        />


                        <TextField
                            fullWidth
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
                                        <PersonOutline />
                                    </InputAdornment>
                                ),
                            }}
                        />


                        <TextField
                            fullWidth
                            type="email"
                            placeholder="Email"
                            value={email}
                            onChange={(event) =>
                                setEmail(
                                    event.target.value
                                )
                            }
                            className="spectra-login-input"
                            InputProps={{
                                startAdornment: (
                                    <InputAdornment position="start">
                                        <EmailOutlined />
                                    </InputAdornment>
                                ),
                            }}
                        />


                        <TextField
                            fullWidth
                            placeholder="Mobile"
                            value={phone}
                            onChange={(event) =>
                                setPhone(
                                    event.target.value
                                )
                            }
                            className="spectra-login-input"
                            InputProps={{
                                startAdornment: (
                                    <InputAdornment position="start">
                                        <PhoneOutlined />
                                    </InputAdornment>
                                ),
                            }}
                        />


                        <TextField
                            fullWidth
                            type={
                                showPassword
                                    ? "text"
                                    : "password"
                            }
                            placeholder="Password"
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
                                        <LockOutlined />
                                    </InputAdornment>
                                ),

                                endAdornment: (
                                    <InputAdornment position="end">
                                        <IconButton
                                            type="button"
                                            onClick={() =>
                                                setShowPassword(
                                                    (value) =>
                                                        !value
                                                )
                                            }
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


                        <TextField
                            fullWidth
                            type={
                                showPassword
                                    ? "text"
                                    : "password"
                            }
                            placeholder="Confirm Password"
                            value={confirmPassword}
                            onChange={(event) =>
                                setConfirmPassword(
                                    event.target.value
                                )
                            }
                            className="spectra-login-input"
                            InputProps={{
                                startAdornment: (
                                    <InputAdornment position="start">
                                        <LockOutlined />
                                    </InputAdornment>
                                ),
                            }}
                        />

                    </Box>


                    <Button
                        fullWidth
                        variant="contained"
                        className="spectra-signup-submit"
                        disabled={loading}
                        onClick={
                            handleSignup
                        }
                    >

                        {
                            loading
                                ? (
                                    <CircularProgress
                                        size={22}
                                    />
                                )
                                : "SUBMIT FOR APPROVAL"
                        }

                    </Button>


                    <Button
                        fullWidth
                        variant="text"
                        startIcon={
                            <ArrowBackRounded />
                        }
                        className="spectra-signup-back"
                        onClick={() =>
                            navigate("/login")
                        }
                    >
                        Back to Login
                    </Button>


                    <Typography className="spectra-signup-security">
                        First account on a new installation is activated as Super Admin.
                        Later accounts require Super Admin approval.
                    </Typography>


                    <Typography className="spectra-signup-copyright">
                        Spectra ERP 2026, All Right Reserved
                    </Typography>

                </CardContent>

            </Card>

        </Box>
    );
}
