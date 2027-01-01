
import "./styles/spectra-taka-glyph.css";

import "./styles/spectra-global-ui.css";
import "./styles/typography.css";
import "./styles/ultra-premium.css";
import "./styles/spectra-module-patterns.css";
import React from "react";
import ReactDOM from "react-dom/client";

import {
    ThemeProvider
} from "@mui/material/styles";

import CssBaseline from "@mui/material/CssBaseline";

import theme from "./theme/theme";

import App from "./app/App";


ReactDOM.createRoot(
    document.getElementById("root")!
)
.render(

    <React.StrictMode>

        <ThemeProvider theme={theme}>

            <CssBaseline />

            <App />

        </ThemeProvider>

    </React.StrictMode>

);
