/* ============================================================
   SPECTRA AI PHASE 1B
   COMMAND CENTER UI
============================================================ */

import {
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react";

import {
    Alert,
    Box,
    Button,
    Chip,
    CircularProgress,
    IconButton,
    Paper,
    TextField,
    Tooltip,
    Typography,
} from "@mui/material";

import {
    AutoAwesomeRounded,
    DeleteSweepRounded,
    LockOutlined,
    SendRounded,
    SmartToyOutlined,
} from "@mui/icons-material";

import DashboardLayout
    from "../../components/layout/DashboardLayout";

import DashboardHeader
    from "../dashboard/DashboardHeader";

import DashboardSidebar
    from "../dashboard/DashboardSidebar";

import SpectraAIService
    from "../../services/SpectraAIService";

import type {
    SpectraAIHistoryItem,
    SpectraAIStatus,
} from "../../services/SpectraAIService";

import "../../styles/spectra-ai.css";


interface ChatMessage {

    id:
        string;

    role:
        "user" |
        "assistant";

    content:
        string;

    warning?:
        string;
}


const quickPrompts =
    [
        "আজ আমার business-এর গুরুত্বপূর্ণ অবস্থা summarize করো",

        "কোন customer-এর due সবচেয়ে বেশি?",

        "Mizan Furnitures-এর account position দেখাও",

        "Customer outstanding summary দাও",
    ];


function messageId() {

    return (
        Date.now()
            .toString(36)
        +
        "-"
        +
        Math.random()
            .toString(36)
            .slice(
                2,
                9
            )
    );
}


const welcomeMessage:
    ChatMessage = {

    id:
        "spectra-ai-welcome",

    role:
        "assistant",

    content:
        [
            "আমি Spectra AI।",
            "",
            "ERP-এর verified data read করে business analysis, customer position, outstanding এবং operational summary দিতে পারি।",
            "",
            "বর্তমানে আমি Read-Only mode-এ আছি — কোনো ERP record নিজে পরিবর্তন করি না।",
        ].join(
            "\n"
        ),
};


export default function SpectraAIPage() {

    const [
        status,
        setStatus,
    ] =
        useState<SpectraAIStatus | null>(
            null
        );


    const [
        statusError,
        setStatusError,
    ] =
        useState(
            ""
        );


    const [
        messages,
        setMessages,
    ] =
        useState<ChatMessage[]>([
            welcomeMessage,
        ]);


    const [
        input,
        setInput,
    ] =
        useState(
            ""
        );


    const [
        sending,
        setSending,
    ] =
        useState(
            false
        );


    const [
        error,
        setError,
    ] =
        useState(
            ""
        );


    const bottomRef =
        useRef<HTMLDivElement | null>(
            null
        );


    useEffect(
        () => {

            let active =
                true;


            const load =
                async () => {

                    try {

                        const result =
                            await SpectraAIService
                                .status();


                        if (active) {

                            setStatus(
                                result
                            );

                            setStatusError(
                                ""
                            );
                        }

                    }
                    catch (
                        statusLoadError:
                            any
                    ) {

                        if (active) {

                            setStatusError(
                                statusLoadError?.message
                                ??
                                "Spectra AI status could not be loaded."
                            );
                        }
                    }
                };


            void load();


            return () => {

                active =
                    false;
            };

        },
        []
    );


    useEffect(
        () => {

            bottomRef.current
                ?.scrollIntoView({
                    behavior:
                        "smooth",
                });

        },
        [
            messages,
            sending,
        ]
    );


    const history =
        useMemo(
            () => {

                return messages
                    .filter(
                        row =>
                            row.id !==
                            "spectra-ai-welcome"
                    )
                    .slice(
                        -8
                    )
                    .map(
                        row => ({

                            role:
                                row.role,

                            content:
                                row.content,
                        })
                    ) as
                        SpectraAIHistoryItem[];

            },
            [
                messages,
            ]
        );


    const sendQuestion =
        async (
            rawQuestion?:
                string
        ) => {

            if (sending) {

                return;
            }


            const question =
                String(
                    rawQuestion
                    ??
                    input
                ).trim();


            if (!question) {

                return;
            }


            const userMessage:
                ChatMessage = {

                id:
                    messageId(),

                role:
                    "user",

                content:
                    question,
            };


            const priorHistory =
                history;


            setMessages(
                current => [
                    ...current,
                    userMessage,
                ]
            );

            setInput(
                ""
            );

            setError(
                ""
            );

            setSending(
                true
            );


            try {

                const result =
                    await SpectraAIService
                        .ask(
                            question,
                            priorHistory
                        );


                if (
                    result?.success ===
                    false
                ) {

                    throw new Error(
                        result?.message
                        ??
                        "Spectra AI could not answer."
                    );
                }


                const answer =
                    String(
                        result?.answer
                        ??
                        ""
                    ).trim();


                if (!answer) {

                    throw new Error(
                        "Spectra AI returned an empty response."
                    );
                }


                const assistantMessage:
                    ChatMessage = {

                    id:
                        messageId(),

                    role:
                        "assistant",

                    content:
                        answer,

                    warning:
                        result?.warning
                        ??
                        "",
                };


                setMessages(
                    current => [
                        ...current,
                        assistantMessage,
                    ]
                );


                if (
                    result?.mode
                    &&
                    status
                ) {

                    setStatus(
                        current =>
                            current
                                ? {
                                    ...current,

                                    mode:
                                        result.mode
                                        ??
                                        current.mode,

                                    provider:
                                        result.provider
                                        ??
                                        current.provider,

                                    model:
                                        result.model
                                        ??
                                        current.model,
                                }
                                : current
                    );
                }

            }
            catch (
                askError:
                    any
            ) {

                setError(
                    askError?.message
                    ??
                    "Spectra AI request failed."
                );
            }
            finally {

                setSending(
                    false
                );
            }
        };


    const clearChat =
        () => {

            if (sending) {

                return;
            }


            setMessages([
                welcomeMessage,
            ]);

            setInput(
                ""
            );

            setError(
                ""
            );
        };


    return (

        <DashboardLayout
            sidebar={
                <DashboardSidebar />
            }
            header={
                <DashboardHeader />
            }
        >

            <Box className="spectra-ai-page-v1">

                <Box className="spectra-ai-header-v1">

                    <Box>

                        <Box className="spectra-ai-title-row-v1">

                            <Box className="spectra-ai-logo-v1">
                                <SmartToyOutlined />
                            </Box>


                            <Box>

                                <Typography className="spectra-ai-eyebrow-v1">
                                    SPECTRA INTELLIGENCE
                                </Typography>

                                <Typography className="spectra-ai-title-v1">
                                    Spectra AI
                                </Typography>

                            </Box>

                        </Box>


                        <Typography className="spectra-ai-subtitle-v1">
                            Ask questions about verified ERP data in Bangla or English
                        </Typography>

                    </Box>


                    <Box className="spectra-ai-status-row-v1">

                        <Chip
                            icon={
                                <LockOutlined />
                            }
                            label="Read Only"
                            className="spectra-ai-readonly-chip-v1"
                        />


                        <Chip
                            icon={
                                <AutoAwesomeRounded />
                            }
                            label={
                                status?.mode
                                ??
                                "Checking AI..."
                            }
                            className="spectra-ai-provider-chip-v1"
                        />


                        <Tooltip title="Clear this local conversation">

                            <span>

                                <IconButton
                                    className="spectra-ai-clear-v1"
                                    disabled={
                                        sending
                                    }
                                    onClick={
                                        clearChat
                                    }
                                >
                                    <DeleteSweepRounded />
                                </IconButton>

                            </span>

                        </Tooltip>

                    </Box>

                </Box>


                {
                    statusError
                        ? (
                            <Alert
                                severity="warning"
                                sx={{
                                    mt:
                                        2,
                                }}
                            >
                                {statusError}
                            </Alert>
                        )
                        : null
                }


                {
                    error
                        ? (
                            <Alert
                                severity="error"
                                sx={{
                                    mt:
                                        2,
                                }}
                                onClose={
                                    () =>
                                        setError(
                                            ""
                                        )
                                }
                            >
                                {error}
                            </Alert>
                        )
                        : null
                }


                <Box className="spectra-ai-layout-v1">

                    <Paper
                        elevation={0}
                        className="spectra-ai-chat-card-v1"
                    >

                        <Box className="spectra-ai-chat-scroll-v1">

                            {
                                messages.map(
                                    message => (

                                        <Box
                                            key={
                                                message.id
                                            }
                                            className={
                                                message.role ===
                                                "user"
                                                    ? "spectra-ai-message-v1 user"
                                                    : "spectra-ai-message-v1 assistant"
                                            }
                                        >

                                            <Box className="spectra-ai-message-avatar-v1">

                                                {
                                                    message.role ===
                                                    "assistant"
                                                        ? (
                                                            <SmartToyOutlined />
                                                        )
                                                        : (
                                                            <span>
                                                                YOU
                                                            </span>
                                                        )
                                                }

                                            </Box>


                                            <Box className="spectra-ai-message-content-v1">

                                                <Typography
                                                    component="div"
                                                    className="spectra-ai-message-text-v1"
                                                >
                                                    {
                                                        message.content
                                                    }
                                                </Typography>


                                                {
                                                    message.warning
                                                        ? (

                                                            <Typography className="spectra-ai-warning-v1">
                                                                {
                                                                    message.warning
                                                                }
                                                            </Typography>

                                                        )
                                                        : null
                                                }

                                            </Box>

                                        </Box>
                                    )
                                )
                            }


                            {
                                sending
                                    ? (

                                        <Box className="spectra-ai-message-v1 assistant">

                                            <Box className="spectra-ai-message-avatar-v1">
                                                <SmartToyOutlined />
                                            </Box>


                                            <Box className="spectra-ai-thinking-v1">

                                                <CircularProgress
                                                    size={16}
                                                />

                                                <span>
                                                    Spectra AI is analysing ERP data...
                                                </span>

                                            </Box>

                                        </Box>

                                    )
                                    : null
                            }


                            <div ref={bottomRef} />

                        </Box>


                        <Box className="spectra-ai-input-zone-v1">

                            <TextField
                                fullWidth
                                multiline
                                minRows={2}
                                maxRows={6}
                                placeholder="Ask Spectra AI..."
                                value={
                                    input
                                }
                                disabled={
                                    sending
                                }
                                onChange={
                                    event =>
                                        setInput(
                                            event.target.value
                                        )
                                }
                                onKeyDown={
                                    event => {

                                        if (
                                            event.key ===
                                                "Enter"
                                            &&
                                            !event.shiftKey
                                        ) {

                                            event.preventDefault();

                                            void sendQuestion();
                                        }
                                    }
                                }
                            />


                            <Button
                                variant="contained"
                                className="spectra-ai-send-v1"
                                startIcon={
                                    sending
                                        ? (
                                            <CircularProgress
                                                size={14}
                                                color="inherit"
                                            />
                                        )
                                        : (
                                            <SendRounded />
                                        )
                                }
                                disabled={
                                    sending ||
                                    !input.trim()
                                }
                                onClick={
                                    () =>
                                        void sendQuestion()
                                }
                            >
                                {
                                    sending
                                        ? "Analysing"
                                        : "Send"
                                }
                            </Button>

                        </Box>


                        <Typography className="spectra-ai-input-note-v1">
                            Enter to send • Shift+Enter for a new line • AI cannot modify ERP records
                        </Typography>

                    </Paper>


                    <Box className="spectra-ai-side-v1">

                        <Paper
                            elevation={0}
                            className="spectra-ai-panel-v1"
                        >

                            <Typography className="spectra-ai-panel-label-v1">
                                AI STATUS
                            </Typography>


                            <Box className="spectra-ai-status-item-v1">

                                <span>
                                    Mode
                                </span>

                                <strong>
                                    {
                                        status?.mode
                                        ??
                                        "Checking..."
                                    }
                                </strong>

                            </Box>


                            <Box className="spectra-ai-status-item-v1">

                                <span>
                                    Provider
                                </span>

                                <strong>
                                    {
                                        status?.provider
                                        ??
                                        "-"
                                    }
                                </strong>

                            </Box>


                            <Box className="spectra-ai-status-item-v1">

                                <span>
                                    Model
                                </span>

                                <strong>
                                    {
                                        status?.configured
                                            ? (
                                                status?.model
                                                ??
                                                "-"
                                            )
                                            : "Local"
                                    }
                                </strong>

                            </Box>


                            <Box className="spectra-ai-status-item-v1">

                                <span>
                                    ERP Writes
                                </span>

                                <strong className="safe">
                                    BLOCKED
                                </strong>

                            </Box>


                            <Box className="spectra-ai-status-item-v1">

                                <span>
                                    Chat Storage
                                </span>

                                <strong className="safe">
                                    OFF
                                </strong>

                            </Box>

                        </Paper>


                        <Paper
                            elevation={0}
                            className="spectra-ai-panel-v1"
                        >

                            <Typography className="spectra-ai-panel-label-v1">
                                QUICK QUESTIONS
                            </Typography>


                            <Box className="spectra-ai-quick-list-v1">

                                {
                                    quickPrompts.map(
                                        prompt => (

                                            <Button
                                                key={
                                                    prompt
                                                }
                                                variant="outlined"
                                                disabled={
                                                    sending
                                                }
                                                onClick={
                                                    () =>
                                                        void sendQuestion(
                                                            prompt
                                                        )
                                                }
                                            >
                                                {prompt}
                                            </Button>

                                        )
                                    )
                                }

                            </Box>

                        </Paper>


                        <Paper
                            elevation={0}
                            className="spectra-ai-panel-v1 spectra-ai-security-v1"
                        >

                            <LockOutlined />

                            <Box>

                                <Typography className="spectra-ai-security-title-v1">
                                    Secure Read-Only Mode
                                </Typography>

                                <Typography className="spectra-ai-security-text-v1">
                                    Spectra AI may analyse authorised ERP data, but cannot create, edit, delete, approve, pay or post transactions.
                                </Typography>

                            </Box>

                        </Paper>

                    </Box>

                </Box>

            </Box>

        </DashboardLayout>
    );
}