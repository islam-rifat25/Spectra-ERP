import LoginQuranSpeaker from "./LoginQuranSpeaker";
import {
    Card,
    CardContent,
    Typography,
} from "@mui/material";

import Logo from "./Logo";
import QuoteCard from "./QuoteCard";
import LoginForm from "./LoginForm";

export default function LoginCard() {
    return (
        <Card
            elevation={0}
            className="spectra-login-card"
        >
            <CardContent className="spectra-login-card-content">
                <Logo />

                <QuoteCard />

            <LoginQuranSpeaker />

                <Typography className="spectra-login-section-title">
                    Sign in to your account
                </Typography>

                <Typography className="spectra-login-section-subtitle">
                    Enter your credentials to continue to Spectra ERP.
                </Typography>

                <LoginForm />

                <Typography className="spectra-login-security-note">
                    Secure desktop access
                </Typography>

                <div className="spectra-login-footer-copyright">
                    Spectra ERP 2026, All Right Reserved
                </div>
            </CardContent>
        </Card>
    );
}