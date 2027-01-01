import {
    useEffect,
    useState,
} from "react";

import {
    Box,
    Button,
    Dialog,
    IconButton,
    Typography,
} from "@mui/material";

import {
    CloseRounded,
    RemoveRounded,
} from "@mui/icons-material";


type Operation =
    | "+"
    | "-"
    | "*"
    | "/";


interface CalculatorDialogProps {
    open: boolean;
    onClose: () => void;
}


const operatorSymbols:
    Record<Operation, string> = {

    "+": "+",

    "-": "\u2212",

    "*": "\u00D7",

    "/": "\u00F7",
};


function calculate(
    left: number,
    right: number,
    operation: Operation
): number {

    switch (operation) {

        case "+":
            return left + right;

        case "-":
            return left - right;

        case "*":
            return left * right;

        case "/":
            return right === 0
                ? Number.NaN
                : left / right;
    }
}


function cleanResult(
    value: number
): string {

    if (!Number.isFinite(value)) {
        return "Error";
    }

    const rounded =
        Number(
            value.toPrecision(12)
        );

    return String(rounded);
}


function displayNumber(
    value: string
): string {

    if (
        value === "Error" ||
        value === ""
    ) {
        return value || "0";
    }

    const negative =
        value.startsWith("-");

    const unsigned =
        negative
            ? value.slice(1)
            : value;

    const parts =
        unsigned.split(".");

    const integer =
        parts[0] || "0";

    const formattedInteger =
        Number(integer || 0)
            .toLocaleString(
                "en-US",
                {
                    maximumFractionDigits: 0,
                }
            );

    const decimal =
        parts.length > 1
            ? "." + parts[1]
            : "";

    return (
        negative
            ? "-"
            : ""
    ) +
        formattedInteger +
        decimal;
}


export default function CalculatorDialog({
    open,
    onClose,
}: CalculatorDialogProps) {

    const [
        display,
        setDisplay,
    ] =
        useState("0");


    const [
        expression,
        setExpression,
    ] =
        useState("");


    const [
        storedValue,
        setStoredValue,
    ] =
        useState<number | null>(
            null
        );


    const [
        pendingOperation,
        setPendingOperation,
    ] =
        useState<Operation | null>(
            null
        );


    const [
        waitingForOperand,
        setWaitingForOperand,
    ] =
        useState(false);


    const [
        memory,
        setMemory,
    ] =
        useState(0);


    const currentNumber =
        () => {

            const value =
                Number(display);

            return Number.isFinite(value)
                ? value
                : 0;
        };


    const clearAll =
        () => {

            setDisplay("0");

            setExpression("");

            setStoredValue(null);

            setPendingOperation(null);

            setWaitingForOperand(false);
        };


    const inputDigit =
        (digit: string) => {

            if (
                display === "Error" ||
                waitingForOperand
            ) {

                setDisplay(digit);

                setWaitingForOperand(false);

                return;
            }


            const plainLength =
                display
                    .replace(
                        /[-.]/g,
                        ""
                    )
                    .length;


            if (plainLength >= 15) {
                return;
            }


            if (display === "0") {

                setDisplay(digit);

            } else {

                setDisplay(
                    display + digit
                );
            }
        };


    const inputDecimal =
        () => {

            if (
                display === "Error" ||
                waitingForOperand
            ) {

                setDisplay("0.");

                setWaitingForOperand(false);

                return;
            }


            if (
                !display.includes(".")
            ) {

                setDisplay(
                    display + "."
                );
            }
        };


    const backspace =
        () => {

            if (
                waitingForOperand ||
                display === "Error"
            ) {
                return;
            }


            if (
                display.length <= 1
            ) {

                setDisplay("0");

                return;
            }


            setDisplay(
                display.slice(
                    0,
                    -1
                )
            );
        };


    const chooseOperation =
        (
            operation: Operation
        ) => {

            if (display === "Error") {

                clearAll();

                return;
            }


            const current =
                currentNumber();


            if (
                storedValue === null
            ) {

                setStoredValue(
                    current
                );

            } else if (
                pendingOperation &&
                !waitingForOperand
            ) {

                const result =
                    calculate(
                        storedValue,
                        current,
                        pendingOperation
                    );


                if (
                    !Number.isFinite(
                        result
                    )
                ) {

                    setDisplay(
                        "Error"
                    );

                    setExpression("");

                    setStoredValue(null);

                    setPendingOperation(null);

                    return;
                }


                const resultText =
                    cleanResult(
                        result
                    );


                setDisplay(
                    resultText
                );

                setStoredValue(
                    result
                );

            }


            const baseValue =
                storedValue === null
                    ? current
                    : (
                        pendingOperation &&
                        !waitingForOperand
                    )
                        ? Number(
                            cleanResult(
                                calculate(
                                    storedValue,
                                    current,
                                    pendingOperation
                                )
                            )
                        )
                        : storedValue;


            setExpression(
                `${displayNumber(String(baseValue))} ${operatorSymbols[operation]}`
            );

            setPendingOperation(
                operation
            );

            setWaitingForOperand(
                true
            );
        };


    const equals =
        () => {

            if (
                storedValue === null ||
                pendingOperation === null ||
                display === "Error"
            ) {
                return;
            }


            const current =
                currentNumber();


            const result =
                calculate(
                    storedValue,
                    current,
                    pendingOperation
                );


            setExpression(
                `${displayNumber(String(storedValue))} ${operatorSymbols[pendingOperation]} ${displayNumber(String(current))} =`
            );


            if (
                !Number.isFinite(
                    result
                )
            ) {

                setDisplay(
                    "Error"
                );

            } else {

                setDisplay(
                    cleanResult(
                        result
                    )
                );
            }


            setStoredValue(
                null
            );

            setPendingOperation(
                null
            );

            setWaitingForOperand(
                true
            );
        };


    const unary =
        (
            action:
                | "percent"
                | "sqrt"
                | "square"
                | "reciprocal"
        ) => {

            if (display === "Error") {
                return;
            }


            const current =
                currentNumber();


            let result =
                current;


            let label =
                "";


            switch (action) {

                case "percent":

                    result =
                        current / 100;

                    label =
                        `${displayNumber(String(current))}%`;

                    break;


                case "sqrt":

                    result =
                        current < 0
                            ? Number.NaN
                            : Math.sqrt(
                                current
                            );

                    label =
                        `sqrt(${displayNumber(String(current))})`;

                    break;


                case "square":

                    result =
                        current *
                        current;

                    label =
                        `sqr(${displayNumber(String(current))})`;

                    break;


                case "reciprocal":

                    result =
                        current === 0
                            ? Number.NaN
                            : 1 / current;

                    label =
                        `1/(${displayNumber(String(current))})`;

                    break;
            }


            setExpression(
                label
            );


            if (
                !Number.isFinite(
                    result
                )
            ) {

                setDisplay(
                    "Error"
                );

            } else {

                setDisplay(
                    cleanResult(
                        result
                    )
                );
            }


            setWaitingForOperand(
                true
            );
        };


    const memoryClear =
        () => {
            setMemory(0);
        };


    const memoryRecall =
        () => {

            setDisplay(
                cleanResult(
                    memory
                )
            );

            setWaitingForOperand(
                true
            );
        };


    const memoryAdd =
        () => {

            setMemory(
                memory +
                currentNumber()
            );
        };


    const memorySubtract =
        () => {

            setMemory(
                memory -
                currentNumber()
            );
        };


    const memoryStore =
        () => {

            setMemory(
                currentNumber()
            );
        };


    useEffect(() => {

        if (!open) {
            return;
        }


        const handleKeyDown =
            (
                event:
                    KeyboardEvent
            ) => {

                const key =
                    event.key;


                if (
                    /^[0-9]$/.test(
                        key
                    )
                ) {

                    event.preventDefault();

                    inputDigit(
                        key
                    );

                    return;
                }


                if (
                    key === "."
                ) {

                    event.preventDefault();

                    inputDecimal();

                    return;
                }


                if (
                    key === "+" ||
                    key === "-" ||
                    key === "*" ||
                    key === "/"
                ) {

                    event.preventDefault();

                    chooseOperation(
                        key as Operation
                    );

                    return;
                }


                if (
                    key === "Enter" ||
                    key === "="
                ) {

                    event.preventDefault();

                    equals();

                    return;
                }


                if (
                    key === "Backspace"
                ) {

                    event.preventDefault();

                    backspace();

                    return;
                }


                if (
                    key === "Escape"
                ) {

                    event.preventDefault();

                    onClose();
                }
            };


        window.addEventListener(
            "keydown",
            handleKeyDown
        );


        return () => {

            window.removeEventListener(
                "keydown",
                handleKeyDown
            );
        };

    });


    return (

        <Dialog
            open={open}
            onClose={onClose}
            maxWidth={false}
            PaperProps={{
                className:
                    "spectra-win-calc",
            }}
        >

            <Box className="spectra-win-calc-titlebar">

                <Typography>
                    Calculator
                </Typography>


                <Box className="spectra-win-calc-window-actions">

                    <IconButton
                        aria-label="Minimize calculator"
                        onClick={onClose}
                    >
                        <RemoveRounded />
                    </IconButton>


                    <IconButton
                        aria-label="Close calculator"
                        onClick={onClose}
                    >
                        <CloseRounded />
                    </IconButton>

                </Box>

            </Box>


            <Box className="spectra-win-calc-display">

                <Typography className="spectra-win-calc-expression">
                    {expression || "\u00A0"}
                </Typography>


                <Typography className="spectra-win-calc-value">
                    {displayNumber(display)}
                </Typography>

            </Box>


            <Box className="spectra-win-calc-memory">

                <Button onClick={memoryClear}>
                    MC
                </Button>

                <Button onClick={memoryRecall}>
                    MR
                </Button>

                <Button onClick={memoryAdd}>
                    M+
                </Button>

                <Button onClick={memorySubtract}>
                    M-
                </Button>

                <Button onClick={memoryStore}>
                    MS
                </Button>

            </Box>


            <Box className="spectra-win-calc-functions">

                <Button
                    onClick={() =>
                        unary(
                            "percent"
                        )
                    }
                >
                    %
                </Button>


                <Button
                    onClick={() =>
                        unary(
                            "sqrt"
                        )
                    }
                >
                    {"\u221A"}
                </Button>


                <Button
                    onClick={() =>
                        unary(
                            "square"
                        )
                    }
                >
                    {"x\u00B2"}
                </Button>


                <Button
                    onClick={() =>
                        unary(
                            "reciprocal"
                        )
                    }
                >
                    1/x
                </Button>


                <Button
                    onClick={() =>
                        chooseOperation(
                            "/"
                        )
                    }
                >
                    {"\u00F7"}
                </Button>

            </Box>


            <Box className="spectra-win-calc-keypad">

                <Button
                    onClick={() =>
                        inputDigit("7")
                    }
                >
                    7
                </Button>

                <Button
                    onClick={() =>
                        inputDigit("8")
                    }
                >
                    8
                </Button>

                <Button
                    onClick={() =>
                        inputDigit("9")
                    }
                >
                    9
                </Button>

                <Button
                    className="operator"
                    onClick={() =>
                        chooseOperation(
                            "*"
                        )
                    }
                >
                    {"\u00D7"}
                </Button>


                <Button
                    onClick={() =>
                        inputDigit("4")
                    }
                >
                    4
                </Button>

                <Button
                    onClick={() =>
                        inputDigit("5")
                    }
                >
                    5
                </Button>

                <Button
                    onClick={() =>
                        inputDigit("6")
                    }
                >
                    6
                </Button>

                <Button
                    className="operator"
                    onClick={() =>
                        chooseOperation(
                            "-"
                        )
                    }
                >
                    {"\u2212"}
                </Button>


                <Button
                    onClick={() =>
                        inputDigit("1")
                    }
                >
                    1
                </Button>

                <Button
                    onClick={() =>
                        inputDigit("2")
                    }
                >
                    2
                </Button>

                <Button
                    onClick={() =>
                        inputDigit("3")
                    }
                >
                    3
                </Button>

                <Button
                    className="operator"
                    onClick={() =>
                        chooseOperation(
                            "+"
                        )
                    }
                >
                    +
                </Button>


                <Button
                    onClick={
                        clearAll
                    }
                >
                    C
                </Button>

                <Button
                    onClick={() =>
                        inputDigit("0")
                    }
                >
                    0
                </Button>

                <Button
                    onClick={
                        inputDecimal
                    }
                >
                    .
                </Button>

                <Button
                    className="equals"
                    onClick={
                        equals
                    }
                >
                    =
                </Button>

            </Box>

        </Dialog>
    );
}