import {
    useMemo,
    useState,
} from "react";

import {
    ForestOutlined,
    FunctionsRounded,
    RestartAltRounded,
    StraightenOutlined,
    WarningAmberRounded,
} from "@mui/icons-material";

import {
    Alert,
    Box,
    Button,
    Checkbox,
    Dialog,
    DialogActions,
    DialogContent,
    DialogTitle,
    Divider,
    FormControlLabel,
    Paper,
    Stack,
    TextField,
    Typography,
} from "@mui/material";


type WoodMode =
    | "log"
    | "plank";

type LogMeasure =
    | "diameter"
    | "girth";


type Props = {
    open: boolean;
    onClose: () => void;
};


const fieldSx = {
    "& .MuiOutlinedInput-root": {
        color: "#E2E8F0",
        background: "rgba(15,23,42,0.68)",
        "& fieldset": {
            borderColor: "rgba(148,163,184,0.24)",
        },
        "&:hover fieldset": {
            borderColor: "rgba(249,115,22,0.55)",
        },
        "&.Mui-focused fieldset": {
            borderColor: "#F97316",
        },
    },
    "& .MuiInputLabel-root": {
        color: "#94A3B8",
    },
    "& .MuiFormHelperText-root": {
        color: "#718096",
    },
};


function numberValue(
    value: string
): number {

    const parsed =
        Number(value);


    return Number.isFinite(parsed) && parsed > 0
        ? parsed
        : 0;
}


function format(
    value: number,
    digits = 4
): string {

    return value.toLocaleString(
        "en-US",
        {
            minimumFractionDigits: digits,
            maximumFractionDigits: digits,
        }
    );
}


function ResultCard({
    label,
    value,
    accent,
}: {
    label: string;
    value: string;
    accent: string;
}) {

    return (
        <Paper
            variant="outlined"
            sx={{
                p: 1.5,
                borderColor: `${accent}55`,
                background: `linear-gradient(145deg,${accent}16,rgba(8,15,27,0.88))`,
            }}
        >
            <Typography sx={{ color: "#94A3B8", fontSize: 10, fontWeight: 800 }}>
                {label}
            </Typography>
            <Typography
                sx={{
                    color: accent,
                    fontSize: 22,
                    lineHeight: 1.25,
                    fontWeight: 900,
                    mt: 0.4,
                }}
            >
                {value}
            </Typography>
        </Paper>
    );
}


export default function WoodCalculatorDialog({
    open,
    onClose,
}: Props) {

    const [mode, setMode] =
        useState<WoodMode>("log");

    const [logMeasure, setLogMeasure] =
        useState<LogMeasure>("diameter");

    const [logLength, setLogLength] =
        useState("");

    const [logThickness, setLogThickness] =
        useState("");

    const [logQuantity, setLogQuantity] =
        useState("1");

    const [plankLength, setPlankLength] =
        useState("");

    const [plankWidth, setPlankWidth] =
        useState("");

    const [plankThickness, setPlankThickness] =
        useState("");

    const [plankQuantity, setPlankQuantity] =
        useState("1");

    const [ratePerCft, setRatePerCft] =
        useState("");


    const calculation =
        useMemo(
            () => {
                const rate =
                    numberValue(ratePerCft);

                if (mode === "log") {
                    const lengthFeet =
                        numberValue(logLength);

                    const measurementInches =
                        numberValue(logThickness);

                    const quantity =
                        numberValue(logQuantity);

                    const girthInches =
                        logMeasure === "diameter"
                            ? Math.PI * measurementInches
                            : measurementInches;

                    const diameterInches =
                        logMeasure === "diameter"
                            ? measurementInches
                            : girthInches / Math.PI;

                    const cft =
                        girthInches > 0
                        &&
                        lengthFeet > 0
                        &&
                        quantity > 0
                            ? (
                                girthInches
                                * girthInches
                                * lengthFeet
                                * quantity
                            ) / 2304
                            : 0;

                    const boardFeet =
                        cft * 12;


                    return {
                        valid: cft > 0,
                        cft,
                        boardFeet,
                        kbf: boardFeet / 1000,
                        rate,
                        totalPrice: cft * rate,
                        detail: `Girth ${format(girthInches, 2)} in · Diameter ${format(diameterInches, 2)} in · Quantity ${quantity || 0}`,
                        formula: "Hoppus trade CFT = Girth(in)² × Length(ft) × Quantity ÷ 2304",
                    };
                }


                const lengthFeet =
                    numberValue(plankLength);

                const widthInches =
                    numberValue(plankWidth);

                const thicknessInches =
                    numberValue(plankThickness);

                const quantity =
                    numberValue(plankQuantity);

                const cft =
                    lengthFeet > 0
                    &&
                    widthInches > 0
                    &&
                    thicknessInches > 0
                    &&
                    quantity > 0
                        ? (
                            lengthFeet
                            * widthInches
                            * thicknessInches
                            * quantity
                        ) / 144
                        : 0;

                const boardFeet =
                    cft * 12;


                return {
                    valid: cft > 0,
                    cft,
                    boardFeet,
                    kbf: boardFeet / 1000,
                    rate,
                    totalPrice: cft * rate,
                    detail: `Length ${lengthFeet || 0} ft · Width ${widthInches || 0} in · Thickness ${thicknessInches || 0} in · Quantity ${quantity || 0}`,
                    formula: "Plank CFT = Length(ft) × Width(in) × Thickness(in) × Quantity ÷ 144",
                };
            },
            [
                mode,
                logMeasure,
                logLength,
                logThickness,
                logQuantity,
                plankLength,
                plankWidth,
                plankThickness,
                plankQuantity,
                ratePerCft,
            ]
        );


    const reset =
        () => {
            setLogLength("");
            setLogThickness("");
            setLogQuantity("1");
            setPlankLength("");
            setPlankWidth("");
            setPlankThickness("");
            setPlankQuantity("1");
            setRatePerCft("");
        };


    return (
        <Dialog
            open={open}
            onClose={onClose}
            fullWidth
            maxWidth="md"
            PaperProps={{
                sx: {
                    border: "1px solid rgba(249,115,22,0.36)",
                    borderRadius: 3,
                    color: "#E2E8F0",
                    background: "linear-gradient(145deg,#151C27,#07101C)",
                },
            }}
        >
            <DialogTitle
                sx={{
                    display: "flex",
                    alignItems: "center",
                    gap: 1,
                    fontWeight: 900,
                }}
            >
                <ForestOutlined sx={{ color: "#F97316" }} />
                Wood Measurement Calculator
            </DialogTitle>

            <DialogContent dividers>
                <Typography sx={{ color: "#94A3B8", fontSize: 12, mb: 1.5 }}>
                    গোল লগ ও তক্তার CFT, Board Feet এবং KBF হিসাব
                </Typography>

                <Box
                    sx={{
                        display: "grid",
                        gridTemplateColumns: {
                            xs: "1fr",
                            sm: "repeat(2,minmax(0,1fr))",
                        },
                        gap: 1.2,
                        mb: 2,
                    }}
                >
                    <Paper
                        component="label"
                        variant="outlined"
                        onClick={() => setMode("log")}
                        sx={{
                            p: 1.3,
                            cursor: "pointer",
                            borderColor: mode === "log" ? "#F97316" : "rgba(148,163,184,0.2)",
                            background: mode === "log" ? "rgba(249,115,22,0.12)" : "rgba(15,23,42,0.45)",
                        }}
                    >
                        <FormControlLabel
                            control={<Checkbox checked={mode === "log"} />}
                            label="Round Log / গোল কাঠ"
                            sx={{ pointerEvents: "none", m: 0 }}
                        />
                        <Typography sx={{ color: "#718096", fontSize: 10, ml: 4 }}>
                            Length + Diameter অথবা Girth
                        </Typography>
                    </Paper>

                    <Paper
                        component="label"
                        variant="outlined"
                        onClick={() => setMode("plank")}
                        sx={{
                            p: 1.3,
                            cursor: "pointer",
                            borderColor: mode === "plank" ? "#38E8FF" : "rgba(148,163,184,0.2)",
                            background: mode === "plank" ? "rgba(56,232,255,0.1)" : "rgba(15,23,42,0.45)",
                        }}
                    >
                        <FormControlLabel
                            control={<Checkbox checked={mode === "plank"} />}
                            label="Plank / তক্তা"
                            sx={{ pointerEvents: "none", m: 0 }}
                        />
                        <Typography sx={{ color: "#718096", fontSize: 10, ml: 4 }}>
                            Length + Width + Thickness
                        </Typography>
                    </Paper>
                </Box>

                {mode === "log" ? (
                    <Stack spacing={1.4}>
                        <Alert severity="info" variant="outlined">
                            বাংলাদেশে প্রচলিত Hoppus trade formula ব্যবহার করা হচ্ছে। Diameter দিলে calculator স্বয়ংক্রিয়ভাবে Girth বের করবে।
                        </Alert>

                        <Stack direction={{ xs: "column", sm: "row" }} spacing={1}>
                            <FormControlLabel
                                control={
                                    <Checkbox
                                        checked={logMeasure === "diameter"}
                                        onChange={() => setLogMeasure("diameter")}
                                    />
                                }
                                label="Thickness means Diameter"
                            />
                            <FormControlLabel
                                control={
                                    <Checkbox
                                        checked={logMeasure === "girth"}
                                        onChange={() => setLogMeasure("girth")}
                                    />
                                }
                                label="Enter Girth directly"
                            />
                        </Stack>

                        <Box
                            sx={{
                                display: "grid",
                                gridTemplateColumns: {
                                    xs: "1fr",
                                    sm: "repeat(3,minmax(0,1fr))",
                                },
                                gap: 1.2,
                            }}
                        >
                            <TextField
                                label="Length / Height (ft)"
                                type="number"
                                value={logLength}
                                onChange={event => setLogLength(event.target.value)}
                                inputProps={{ min: 0, step: "any" }}
                                size="small"
                                sx={fieldSx}
                            />
                            <TextField
                                label={logMeasure === "diameter"
                                    ? "Diameter / Thickness (in)"
                                    : "Girth / Circumference (in)"}
                                type="number"
                                value={logThickness}
                                onChange={event => setLogThickness(event.target.value)}
                                inputProps={{ min: 0, step: "any" }}
                                size="small"
                                sx={fieldSx}
                            />
                            <TextField
                                label="Quantity"
                                type="number"
                                value={logQuantity}
                                onChange={event => setLogQuantity(event.target.value)}
                                inputProps={{ min: 1, step: 1 }}
                                size="small"
                                sx={fieldSx}
                            />
                        </Box>
                    </Stack>
                ) : (
                    <Stack spacing={1.4}>
                        <Alert severity="info" variant="outlined">
                            Width ও Thickness ইঞ্চিতে এবং Length ফুটে দিন। একাধিক তক্তার জন্য Quantity ব্যবহার করুন।
                        </Alert>
                        <Box
                            sx={{
                                display: "grid",
                                gridTemplateColumns: {
                                    xs: "1fr",
                                    sm: "repeat(2,minmax(0,1fr))",
                                },
                                gap: 1.2,
                            }}
                        >
                            <TextField
                                label="Length / Height (ft)"
                                type="number"
                                value={plankLength}
                                onChange={event => setPlankLength(event.target.value)}
                                inputProps={{ min: 0, step: "any" }}
                                size="small"
                                sx={fieldSx}
                            />
                            <TextField
                                label="Width (in)"
                                type="number"
                                value={plankWidth}
                                onChange={event => setPlankWidth(event.target.value)}
                                inputProps={{ min: 0, step: "any" }}
                                size="small"
                                sx={fieldSx}
                            />
                            <TextField
                                label="Thickness (in)"
                                type="number"
                                value={plankThickness}
                                onChange={event => setPlankThickness(event.target.value)}
                                inputProps={{ min: 0, step: "any" }}
                                size="small"
                                sx={fieldSx}
                            />
                            <TextField
                                label="Quantity"
                                type="number"
                                value={plankQuantity}
                                onChange={event => setPlankQuantity(event.target.value)}
                                inputProps={{ min: 1, step: 1 }}
                                size="small"
                                sx={fieldSx}
                            />
                        </Box>
                    </Stack>
                )}

                <Paper
                    variant="outlined"
                    sx={{
                        mt: 1.5,
                        p: 1.4,
                        borderRadius: 2,
                        borderColor: "rgba(34,197,94,0.3)",
                        background:
                            "linear-gradient(135deg,rgba(34,197,94,0.09),rgba(15,23,42,0.5))",
                    }}
                >
                    <Box
                        sx={{
                            display: "grid",
                            gridTemplateColumns: {
                                xs: "1fr",
                                sm: "minmax(220px,0.8fr) minmax(0,1.2fr)",
                            },
                            alignItems: "center",
                            gap: 1.4,
                        }}
                    >
                        <TextField
                            label="Rate per CFT (৳)"
                            type="number"
                            value={ratePerCft}
                            onChange={event => setRatePerCft(event.target.value)}
                            inputProps={{ min: 0, step: "any" }}
                            helperText="প্রতি CFT কাঠের দাম"
                            size="small"
                            sx={fieldSx}
                        />

                        <Box>
                            <Typography
                                sx={{
                                    color: "#86EFAC",
                                    fontSize: 11,
                                    fontWeight: 900,
                                    letterSpacing: 0.6,
                                    textTransform: "uppercase",
                                }}
                            >
                                Price Calculation
                            </Typography>
                            <Typography
                                sx={{
                                    color: "#E2E8F0",
                                    fontSize: { xs: 12.5, sm: 13.5 },
                                    lineHeight: 1.5,
                                    fontWeight: 700,
                                    mt: 0.25,
                                }}
                            >
                                Total Price = Total CFT × Rate per CFT
                            </Typography>
                        </Box>
                    </Box>
                </Paper>

                <Divider sx={{ my: 2, borderColor: "rgba(148,163,184,0.15)" }} />

                <Box
                    sx={{
                        display: "grid",
                        gridTemplateColumns: {
                            xs: "1fr",
                            sm: "repeat(2,minmax(0,1fr))",
                            md: "repeat(4,minmax(0,1fr))",
                        },
                        gap: 1.2,
                    }}
                >
                    <ResultCard
                        label={mode === "log" ? "HOPPUS TRADE CFT" : "CUBIC FEET (CFT)"}
                        value={calculation.valid ? format(calculation.cft) : "0.0000"}
                        accent="#F97316"
                    />
                    <ResultCard
                        label="BOARD FEET (BF)"
                        value={calculation.valid ? format(calculation.boardFeet, 2) : "0.00"}
                        accent="#38E8FF"
                    />
                    <ResultCard
                        label="KBF · 1,000 BOARD FEET"
                        value={calculation.valid ? format(calculation.kbf, 6) : "0.000000"}
                        accent="#A78BFA"
                    />
                    <ResultCard
                        label="TOTAL PRICE · CFT × RATE"
                        value={`৳ ${format(calculation.totalPrice, 2)}`}
                        accent="#4ADE80"
                    />
                </Box>

                <Paper
                    variant="outlined"
                    sx={{
                        mt: 2,
                        overflow: "hidden",
                        borderRadius: 2.5,
                        borderColor: "rgba(56,232,255,0.2)",
                        background:
                            "linear-gradient(145deg,rgba(18,29,48,0.96),rgba(8,16,29,0.94))",
                        boxShadow:
                            "0 14px 34px rgba(0,0,0,0.24), inset 0 1px 0 rgba(255,255,255,0.025)",
                    }}
                >
                    <Box
                        sx={{
                            display: "flex",
                            alignItems: "center",
                            gap: 1.15,
                            px: { xs: 1.6, sm: 2 },
                            py: 1.55,
                            background:
                                "linear-gradient(90deg,rgba(249,115,22,0.13),rgba(56,232,255,0.035))",
                        }}
                    >
                        <Box
                            sx={{
                                display: "grid",
                                placeItems: "center",
                                width: 34,
                                height: 34,
                                flex: "0 0 34px",
                                borderRadius: 1.5,
                                color: "#FDBA74",
                                border: "1px solid rgba(249,115,22,0.38)",
                                background: "rgba(249,115,22,0.12)",
                            }}
                        >
                            <FunctionsRounded sx={{ fontSize: 20 }} />
                        </Box>

                        <Box sx={{ minWidth: 0 }}>
                            <Typography
                                sx={{
                                    color: "#94A3B8",
                                    fontSize: 10.5,
                                    fontWeight: 900,
                                    letterSpacing: 0.8,
                                    textTransform: "uppercase",
                                    mb: 0.25,
                                }}
                            >
                                Calculation Formula
                            </Typography>
                            <Typography
                                sx={{
                                    color: "#F8FAFC",
                                    fontSize: { xs: 13.5, sm: 15 },
                                    lineHeight: 1.5,
                                    fontWeight: 900,
                                    letterSpacing: 0.05,
                                    wordBreak: "break-word",
                                }}
                            >
                                {calculation.formula}
                            </Typography>
                        </Box>
                    </Box>

                    <Divider sx={{ borderColor: "rgba(148,163,184,0.12)" }} />

                    <Box sx={{ px: { xs: 1.6, sm: 2 }, py: 1.45 }}>
                        <Typography
                            sx={{
                                color: "#64748B",
                                fontSize: 10.5,
                                fontWeight: 900,
                                letterSpacing: 0.75,
                                textTransform: "uppercase",
                                mb: 0.35,
                            }}
                        >
                            Measurement Summary
                        </Typography>
                        <Typography
                            sx={{
                                color: "#C7D2FE",
                                fontSize: { xs: 12.5, sm: 13.5 },
                                lineHeight: 1.55,
                                fontWeight: 750,
                            }}
                        >
                            {calculation.detail}
                        </Typography>

                        <Box
                            sx={{
                                display: "flex",
                                alignItems: "flex-start",
                                gap: 1,
                                mt: 1.25,
                                px: 1.25,
                                py: 1.05,
                                borderRadius: 1.5,
                                color: "#FDE68A",
                                border: "1px solid rgba(251,191,36,0.22)",
                                borderLeft: "3px solid #FBBF24",
                                background: "rgba(251,191,36,0.065)",
                            }}
                        >
                            <WarningAmberRounded
                                sx={{
                                    color: "#FBBF24",
                                    fontSize: 19,
                                    mt: 0.05,
                                    flex: "0 0 auto",
                                }}
                            />
                            <Typography
                                sx={{
                                    color: "#FDE68A",
                                    fontSize: { xs: 12, sm: 13 },
                                    lineHeight: 1.55,
                                    fontWeight: 750,
                                }}
                            >
                                Contract বা সরকারি নথিতে ভিন্ন log rule উল্লেখ থাকলে সেই নির্দিষ্ট rule অনুসরণ করুন।
                            </Typography>
                        </Box>
                    </Box>
                </Paper>
            </DialogContent>

            <DialogActions sx={{ px: 3, py: 2 }}>
                <Button
                    startIcon={<RestartAltRounded />}
                    onClick={reset}
                    sx={{ mr: "auto", textTransform: "none" }}
                >
                    Reset
                </Button>
                <Button
                    startIcon={<StraightenOutlined />}
                    variant="contained"
                    onClick={onClose}
                    sx={{ fontWeight: 850, textTransform: "none" }}
                >
                    Done
                </Button>
            </DialogActions>
        </Dialog>
    );
}
